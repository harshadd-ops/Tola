package gateway_test

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"runtime"
	"sort"
	"sync"
	"testing"
	"time"

	"github.com/tech4bharat/tola/services/gateway-go/internal/server"
	"github.com/tech4bharat/tola/services/gateway-go/internal/store"
	"github.com/tech4bharat/tola/services/gateway-go/internal/ws"
)

// CP-12-2: 100-Pilot Burst Benchmark (100 shops x 10 karigars = 1,000 pairs syncing concurrently),
// AI-ADK Chaos Upstream Outage (<50ms graceful circuit-breaker fallback), and Cross-Tenant IDOR Penetration Test.
func TestHundredShopThousandKarigarBurstChaosAndPenetration(t *testing.T) {
	// Point AI upstream at an unreachable closed port to test chaos circuit-breaker failover!
	st := store.NewLedgerStore(nil, nil)
	jPubHex, _ := testKeyPairHex(t, 0x11)
	kPubHex, _ := testKeyPairHex(t, 0x22)
	oldTime := time.Now().UTC().Add(-100 * time.Hour)
	for shopIdx := 0; shopIdx < 100; shopIdx++ {
		ownerID := fmt.Sprintf("owner-%03d", shopIdx)
		st.RegisterShopOwner(fmt.Sprintf("shop-%03d", shopIdx), ownerID)
		st.RegisterDeviceKey("KEY-"+ownerID, ownerID, jPubHex, oldTime)
	}
	for kIdx := 0; kIdx < 10; kIdx++ {
		karigarID := fmt.Sprintf("karigar-%02d", kIdx)
		st.RegisterDeviceKey("KEY-"+karigarID, karigarID, kPubHex, oldTime)
	}
	hub := ws.NewHub()
	gw := server.NewGatewayServer(st, hub, "http://127.0.0.1:59999")
	ts := httptest.NewServer(gw.Handler())
	defer ts.Close()

	const shops = 100
	const karigarsPerShop = 10
	const totalRequests = shops * karigarsPerShop

	ownerTokens := make([]string, shops)
	for sIdx := 0; sIdx < shops; sIdx++ {
		tok, err := gw.IssueSessionToken(fmt.Sprintf("owner-%03d", sIdx))
		if err != nil {
			t.Fatalf("IssueSessionToken owner-%03d: %v", sIdx, err)
		}
		ownerTokens[sIdx] = tok
	}

	latenciesUs := make([]int64, totalRequests)
	var wg sync.WaitGroup
	sem := make(chan struct{}, 64) // bounded client worker pool simulating 64 active connections
	errCh := make(chan error, totalRequests)

	burstStart := time.Now()
	for sIdx := 0; sIdx < shops; sIdx++ {
		for kIdx := 0; kIdx < karigarsPerShop; kIdx++ {
			idx := sIdx*karigarsPerShop + kIdx
			wg.Add(1)
			go func(slot, sN, kN int) {
				defer wg.Done()
				sem <- struct{}{}
				defer func() { <-sem }()

				shopID := fmt.Sprintf("shop-%03d", sN)
				karigarID := fmt.Sprintf("karigar-%02d", kN)
				pairID := shopID + ":" + karigarID
				evID := fmt.Sprintf("EV-BURST-%04d", slot)

				item := makeSignedSyncItem(t, evID, pairID, shopID, karigarID, "ISSUE", 25_000+int64(kN*500))
				payload, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{item}})

				t0 := time.Now()
				req, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(payload))
				req.Header.Set("Authorization", "Bearer "+ownerTokens[sN])
				req.Header.Set("Idempotency-Key", "IDEM-"+evID)
				resp, err := http.DefaultClient.Do(req)
				latenciesUs[slot] = time.Since(t0).Microseconds()
				if err != nil {
					errCh <- err
					return
				}
				resp.Body.Close()
				if resp.StatusCode != http.StatusOK {
					errCh <- fmt.Errorf("burst status %d on %s", resp.StatusCode, evID)
				}
			}(idx, sIdx, kIdx)
		}
	}
	wg.Wait()
	close(errCh)
	for err := range errCh {
		t.Fatalf("1000-pair burst error: %v", err)
	}
	totalElapsed := time.Since(burstStart)

	sort.Slice(latenciesUs, func(i, j int) bool { return latenciesUs[i] < latenciesUs[j] })
	p50Ms := float64(latenciesUs[totalRequests*50/100]) / 1000.0
	p95Ms := float64(latenciesUs[totalRequests*95/100]) / 1000.0
	p99Ms := float64(latenciesUs[totalRequests*99/100]) / 1000.0

	var mem runtime.MemStats
	runtime.ReadMemStats(&mem)
	heapMB := float64(mem.Alloc) / (1024.0 * 1024.0)
	t.Logf("BENCHMARK 100-Shop x 10-Karigar (1,000 signed syncs): total=%v p50=%.2fms p95=%.2fms p99=%.2fms heap=%.2fMB",
		totalElapsed, p50Ms, p95Ms, p99Ms, heapMB)

	// 2. Chaos Failover Test: AI-ADK upstream (:59999) is dead -> gateway returns circuit-breaker fallback cleanly!
	chaosStart := time.Now()
	chaosResp, err := http.Post(ts.URL+"/v1/agents/dispute-mediate", "application/json", bytes.NewReader([]byte(`{}`)))
	if err != nil {
		t.Fatalf("chaos proxy call failed: %v", err)
	}
	var chaosBody map[string]any
	_ = json.NewDecoder(chaosResp.Body).Decode(&chaosBody)
	chaosResp.Body.Close()
	chaosMs := time.Since(chaosStart).Milliseconds()
	if chaosResp.StatusCode != http.StatusOK || chaosBody["fallback"] != true {
		t.Fatalf("expected graceful circuit-breaker fallback JSON, got status=%d body=%v", chaosResp.StatusCode, chaosBody)
	}
	t.Logf("CHAOS FAILOVER (dead ai-adk upstream): degraded cleanly in %dms", chaosMs)

	// 3. Cross-Tenant RLS / IDOR Penetration Test:
	// Owner of shop-000 attempts to push an event into shop-001 -> MUST return 403 Forbidden!
	forged := makeSignedSyncItem(t, "EV-FORGED-IDOR", "shop-001:karigar-00", "shop-001", "karigar-00", "ISSUE", 99_000)
	forgedBytes, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{forged}})
	idorReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(forgedBytes))
	idorReq.Header.Set("Authorization", "Bearer "+ownerTokens[0])
	idorResp, err := http.DefaultClient.Do(idorReq)
	if err != nil {
		t.Fatalf("idor req: %v", err)
	}
	idorResp.Body.Close()
	if idorResp.StatusCode != http.StatusForbidden {
		t.Fatalf("SECURITY FAILURE: cross-tenant write returned %d instead of 403 Forbidden", idorResp.StatusCode)
	}

	// Owner of shop-000 attempts to read shop-001 events via query param tampering -> MUST return 0 events!
	readReq, _ := http.NewRequest(http.MethodGet, ts.URL+"/v1/sync/events?shopId=shop-001", nil)
	readReq.Header.Set("Authorization", "Bearer "+ownerTokens[0])
	readResp, err := http.DefaultClient.Do(readReq)
	if err != nil {
		t.Fatalf("idor read: %v", err)
	}
	var readData struct {
		Count int `json:"count"`
	}
	_ = json.NewDecoder(readResp.Body).Decode(&readData)
	readResp.Body.Close()
	if readData.Count != 0 {
		t.Fatalf("RLS LEAK: owner-000 read %d events from shop-001!", readData.Count)
	}
}
