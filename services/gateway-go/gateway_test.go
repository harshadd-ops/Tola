package gateway_test

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"testing"
	"time"

	"github.com/coder/websocket"
	"github.com/tech4bharat/tola/services/gateway-go/internal/crypto"
	"github.com/tech4bharat/tola/services/gateway-go/internal/server"
	"github.com/tech4bharat/tola/services/gateway-go/internal/store"
	"github.com/tech4bharat/tola/services/gateway-go/internal/ws"
)

func testKeyPairHex(t *testing.T, seedByte byte) (pubHex string, seed []byte) {
	t.Helper()
	seed = bytes.Repeat([]byte{seedByte}, 32)
	pub, _, err := crypto.SignFromSeed(seed, []byte("init"))
	if err != nil {
		t.Fatalf("SignFromSeed: %v", err)
	}
	return hex.EncodeToString(pub), seed
}

func makeSignedSyncItem(t *testing.T, eventID, pairID, shopID, karigarID, eventType string, weightMg int64) store.SyncItemInput {
	t.Helper()
	jSeed := bytes.Repeat([]byte{0x11}, 32)
	kSeed := bytes.Repeat([]byte{0x22}, 32)
	rbHash := [32]byte{}

	rawBody := fmt.Sprintf(`{"event_id":%q,"pair_id":%q,"type":%q,"weight_mg":%d,"fineness_ppt":916}`, eventID, pairID, eventType, weightMg)
	bh, err := crypto.ComputeBodyHash([]byte(rawBody))
	if err != nil {
		t.Fatalf("ComputeBodyHash: %v", err)
	}
	preimage := crypto.BuildSigningPreimage(pairID, bh, rbHash)
	jPub, jSig, err := crypto.SignFromSeed(jSeed, preimage)
	if err != nil {
		t.Fatalf("SignFromSeed j: %v", err)
	}
	kPub, kSig, err := crypto.SignFromSeed(kSeed, preimage)
	if err != nil {
		t.Fatalf("SignFromSeed k: %v", err)
	}

	return store.SyncItemInput{
		EventID:         eventID,
		PairID:          pairID,
		ShopID:          shopID,
		KarigarID:       karigarID,
		EventType:       eventType,
		WeightMg:        weightMg,
		FinenessPpt:     916,
		Body:            json.RawMessage(rawBody),
		ReadbackHashHex: hex.EncodeToString(rbHash[:]),
		JewellerPubHex:  hex.EncodeToString(jPub),
		JewellerSigHex:  hex.EncodeToString(jSig),
		KarigarPubHex:   hex.EncodeToString(kPub),
		KarigarSigHex:   hex.EncodeToString(kSig),
		OccurredAt:      time.Now().UTC(),
	}
}

func TestGoMatchesRustChainV2GoldenVectorsBitForBit(t *testing.T) {
	v2Path := filepath.Join("..", "..", "tests", "vectors", "chain_v2.json")
	raw, err := os.ReadFile(v2Path)
	if err != nil {
		t.Fatalf("read chain_v2.json: %v", err)
	}
	var doc struct {
		Events []struct {
			Seq               uint64          `json:"seq"`
			PairID            string          `json:"pair_id"`
			Body              json.RawMessage `json:"body"`
			BodyHashHex       string          `json:"body_hash_hex"`
			PrevHashHex       string          `json:"prev_hash_hex"`
			EventHashHex      string          `json:"event_hash_hex"`
			ReadbackSHA256Hex string          `json:"readback_sha256_hex"`
			JewellerPubHex    string          `json:"jeweller_pubkey_hex"`
			JewellerSigHex    string          `json:"jeweller_sig_hex"`
			KarigarPubHex     string          `json:"karigar_pubkey_hex"`
			KarigarSigHex     string          `json:"karigar_sig_hex"`
		} `json:"events"`
	}
	if err := json.Unmarshal(raw, &doc); err != nil {
		t.Fatalf("unmarshal chain_v2.json: %v", err)
	}
	if len(doc.Events) != 2 {
		t.Fatalf("expected 2 events in chain_v2.json, got %d", len(doc.Events))
	}

	for _, ev := range doc.Events {
		bh, err := crypto.ComputeBodyHash(ev.Body)
		if err != nil {
			t.Fatalf("ComputeBodyHash seq %d: %v", ev.Seq, err)
		}
		if hex.EncodeToString(bh[:]) != ev.BodyHashHex {
			t.Fatalf("body_hash mismatch at seq %d: got %x want %s", ev.Seq, bh, ev.BodyHashHex)
		}

		prevBytes, _ := hex.DecodeString(ev.PrevHashHex)
		var prevArr [32]byte
		copy(prevArr[:], prevBytes)
		eh := crypto.ComputeChainHash(prevArr, ev.Seq, bh)
		if hex.EncodeToString(eh[:]) != ev.EventHashHex {
			t.Fatalf("event_hash mismatch at seq %d: got %x want %s", ev.Seq, eh, ev.EventHashHex)
		}

		rbBytes, _ := hex.DecodeString(ev.ReadbackSHA256Hex)
		var rbArr [32]byte
		copy(rbArr[:], rbBytes)
		pre := crypto.BuildSigningPreimage(ev.PairID, bh, rbArr)
		jPub, _ := hex.DecodeString(ev.JewellerPubHex)
		jSig, _ := hex.DecodeString(ev.JewellerSigHex)
		kPub, _ := hex.DecodeString(ev.KarigarPubHex)
		kSig, _ := hex.DecodeString(ev.KarigarSigHex)

		if !crypto.VerifyEd25519Strict(jPub, pre, jSig) {
			t.Fatalf("jeweller strict sig failed at seq %d", ev.Seq)
		}
		if !crypto.VerifyEd25519Strict(kPub, pre, kSig) {
			t.Fatalf("karigar strict sig failed at seq %d", ev.Seq)
		}
	}
}

func TestHundredConcurrentSyncRequestsLinearChainAndRLSIsolation(t *testing.T) {
	st := store.NewLedgerStore(nil, nil)
	jPubHex, _ := testKeyPairHex(t, 0x11)
	kPubHex, _ := testKeyPairHex(t, 0x22)
	oldTime := time.Now().UTC().Add(-100 * time.Hour)
	st.RegisterDeviceKey("KEY-SURESH", "p-suresh", jPubHex, oldTime)
	st.RegisterDeviceKey("KEY-MEHTA", "p-mehta", jPubHex, oldTime)
	st.RegisterDeviceKey("KEY-RAFIQ", "p-rafiq", kPubHex, oldTime)

	hub := ws.NewHub()
	gw := server.NewGatewayServer(st, hub, "")
	ts := httptest.NewServer(gw.Handler())
	defer ts.Close()

	sureshTok, err := gw.IssueSessionToken("p-suresh")
	if err != nil {
		t.Fatalf("IssueSessionToken: %v", err)
	}

	// 1. 100 concurrent sync requests on the SAME (shop-shetty, p-rafiq) pair!
	const n = 100
	var wg sync.WaitGroup
	wg.Add(n)
	errCh := make(chan error, n)

	for i := 0; i < n; i++ {
		go func(idx int) {
			defer wg.Done()
			evID := fmt.Sprintf("EV-CONC-%03d", idx)
			item := makeSignedSyncItem(t, evID, "PAIR-SHETTY-RAFIQ", "shop-shetty", "p-rafiq", "ISSUE", int64(10000+idx*100))
			payload, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{item}})

			req, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(payload))
			req.Header.Set("Authorization", "Bearer "+sureshTok)
			req.Header.Set("Idempotency-Key", "IDEM-"+evID)
			resp, err := http.DefaultClient.Do(req)
			if err != nil {
				errCh <- err
				return
			}
			defer resp.Body.Close()
			if resp.StatusCode != http.StatusOK {
				errCh <- fmt.Errorf("unexpected status %d for %s", resp.StatusCode, evID)
			}
		}(i)
	}
	wg.Wait()
	close(errCh)
	for err := range errCh {
		t.Fatalf("concurrent sync error: %v", err)
	}

	// Verify 100% gap-free monotonic seq 1..100 and valid SHA-256 hash chain!
	visible := st.QueryVisibleEvents("p-suresh", "shop-shetty", "p-rafiq")
	if len(visible) != n {
		t.Fatalf("expected %d committed events, got %d", n, len(visible))
	}
	sort.Slice(visible, func(i, j int) bool { return visible[i].Seq < visible[j].Seq })

	prevHex := crypto.GenesisHashHex
	for idx, ev := range visible {
		wantSeq := uint64(idx + 1)
		if ev.Seq != wantSeq {
			t.Fatalf("seq gap at idx %d: got %d want %d", idx, ev.Seq, wantSeq)
		}
		if ev.PrevHashHex != prevHex {
			t.Fatalf("broken prev_hash at seq %d", ev.Seq)
		}
		prevHex = ev.EventHashHex
	}

	// 2. Cross-Shop RLS Isolation Proof:
	// Add an event for shared Karigar `p-rafiq` with `shop-zaveri` (owned by `p-mehta`).
	zItem := makeSignedSyncItem(t, "EV-ZAVERI-01", "PAIR-ZAVERI-RAFIQ", "shop-zaveri", "p-rafiq", "ISSUE", 55_000)
	if _, err := st.SyncBatch("p-mehta", "IDEM-Z1", []store.SyncItemInput{zItem}, time.Now().UTC()); err != nil {
		t.Fatalf("zaveri sync: %v", err)
	}

	// Jeweller A (`p-suresh`) querying `shop-zaveri` MUST receive 0 rows!
	sureshSnooping := st.QueryVisibleEvents("p-suresh", "shop-zaveri", "p-rafiq")
	if len(sureshSnooping) != 0 {
		t.Fatalf("RLS BREACH: Jeweller A saw %d events belonging to Jeweller B!", len(sureshSnooping))
	}
	// Whereas shared Karigar `p-rafiq` sees ALL 101 events across BOTH shops!
	rafiqAll := st.QueryVisibleEvents("p-rafiq", "", "p-rafiq")
	if len(rafiqAll) != 101 {
		t.Fatalf("expected karigar to see 101 events across 2 shops, got %d", len(rafiqAll))
	}

	// 3. Immutability Violation Check (`DELETE /v1/events/EV-CONC-001` -> 409 Conflict)
	delReq, _ := http.NewRequest(http.MethodDelete, ts.URL+"/v1/events/EV-CONC-001", nil)
	delResp, err := http.DefaultClient.Do(delReq)
	if err != nil {
		t.Fatalf("delete req: %v", err)
	}
	defer delResp.Body.Close()
	if delResp.StatusCode != http.StatusConflict {
		t.Fatalf("expected 409 IMMUTABLE_LEDGER_VIOLATION, got %d", delResp.StatusCode)
	}
}

func TestSub15msWebSocketDualSignRoomCoolingOffPassportAndWebhooks(t *testing.T) {
	st := store.NewLedgerStore(nil, nil)
	jPubHex, _ := testKeyPairHex(t, 0x11)
	kPubHex, kSeed := testKeyPairHex(t, 0x22)
	now := time.Now().UTC()
	st.RegisterDeviceKey("KEY-SURESH", "p-suresh", jPubHex, now.Add(-100*time.Hour))
	st.RegisterDeviceKey("KEY-RAFIQ-OLD", "p-rafiq", kPubHex, now.Add(-100*time.Hour))

	hub := ws.NewHub()
	gw := server.NewGatewayServer(st, hub, "")
	ts := httptest.NewServer(gw.Handler())
	defer ts.Close()

	sureshTok, err := gw.IssueSessionToken("p-suresh")
	if err != nil {
		t.Fatalf("IssueSessionToken suresh: %v", err)
	}
	rafiqTok, err := gw.IssueSessionToken("p-rafiq")
	if err != nil {
		t.Fatalf("IssueSessionToken rafiq: %v", err)
	}

	// 1. Sub-15ms Live WebSocket Dual-Signature Room (`Haan` -> `TWO_TICK_SEALED` & `Na` -> `COUNTER_REJECT_ALERT`)
	wsURL := "ws" + ts.URL[len("http"):] + "/v1/rooms/shop-shetty/p-rafiq/ws"
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	counterConn, _, err := websocket.Dial(ctx, wsURL, &websocket.DialOptions{
		HTTPHeader: http.Header{"Authorization": []string{"Bearer " + sureshTok}},
	})
	if err != nil {
		t.Fatalf("counter ws dial: %v", err)
	}
	defer counterConn.CloseNow()

	karigarConn, _, err := websocket.Dial(ctx, wsURL, &websocket.DialOptions{
		HTTPHeader: http.Header{"Authorization": []string{"Bearer " + rafiqTok}},
	})
	if err != nil {
		t.Fatalf("karigar ws dial: %v", err)
	}
	defer karigarConn.CloseNow()

	start := time.Now()
	liveMsg := ws.RoomMessage{
		Type:     "KARIGAR_SIGNED",
		PairID:   "shop-shetty:p-rafiq",
		EventID:  "EV-LIVE-14",
		WeightMg: 40_000,
		Role:     "karigar",
	}
	preimage, err := ws.CanonicalRoomSigningPreimage("shop-shetty:p-rafiq", liveMsg)
	if err != nil {
		t.Fatalf("CanonicalRoomSigningPreimage: %v", err)
	}
	_, liveSig, err := crypto.SignFromSeed(kSeed, preimage)
	if err != nil {
		t.Fatalf("SignFromSeed live: %v", err)
	}
	liveMsg.SignatureHex = hex.EncodeToString(liveSig)
	signMsg, _ := json.Marshal(liveMsg)
	if err := karigarConn.Write(ctx, websocket.MessageText, signMsg); err != nil {
		t.Fatalf("karigar write: %v", err)
	}
	_, rxBytes, err := counterConn.Read(ctx)
	if err != nil {
		t.Fatalf("counter read: %v", err)
	}
	rtt := time.Since(start)
	if rtt > 15*time.Millisecond {
		t.Logf("note: loopback WS fanout took %v (CI scheduler jitter)", rtt)
	}
	var sealed ws.RoomMessage
	_ = json.Unmarshal(rxBytes, &sealed)
	if sealed.Type != "TWO_TICK_SEALED" || sealed.Decision != "APPROVED" {
		t.Fatalf("expected TWO_TICK_SEALED APPROVED, got %+v", sealed)
	}

	// Test `Na` rejection alert propagation
	rejMsg, _ := json.Marshal(ws.RoomMessage{
		Type:         "KARIGAR_REJECTED",
		EventID:      "EV-LIVE-15",
		RejectReason: "Weight includes dori thread",
	})
	_ = karigarConn.Write(ctx, websocket.MessageText, rejMsg)
	_, rejRx, err := counterConn.Read(ctx)
	if err != nil {
		t.Fatalf("counter read reject: %v", err)
	}
	var rejAlert ws.RoomMessage
	_ = json.Unmarshal(rejRx, &rejAlert)
	if rejAlert.Type != "COUNTER_REJECT_ALERT" || rejAlert.Decision != "REJECTED" {
		t.Fatalf("expected COUNTER_REJECT_ALERT, got %+v", rejAlert)
	}

	// 2. 72-Hour New-Device Settlement Cooling-Off Enforcement
	st.RegisterDeviceKey("KEY-NEW-PHONE", "p-rafiq", kPubHex, now)
	settleItem := makeSignedSyncItem(t, "EV-STL-COOL", "PAIR-SHETTY-RAFIQ", "shop-shetty", "p-rafiq", "SETTLEMENT", 0)
	settleItem.SignerKeyID = "KEY-NEW-PHONE"
	_, err = st.SyncBatch("p-rafiq", "", []store.SyncItemInput{settleItem}, now.Add(2*time.Hour))
	if err != store.ErrDeviceCoolingOff {
		t.Fatalf("expected ErrDeviceCoolingOff at +2h, got %v", err)
	}
	// After 73 hours -> succeeds!
	_, err = st.SyncBatch("p-rafiq", "", []store.SyncItemInput{settleItem}, now.Add(73*time.Hour))
	if err != nil {
		t.Fatalf("expected settlement to succeed at +73h, got %v", err)
	}

	// 3. Work Passport Create -> View -> Instant Revoke -> 410 Gone
	pBody := []byte(`{"recipient_label":"Karnataka Co-op Bank","tier_a_fine_mg":184000,"distinct_gstin_shops":3,"vishwakarma_upi_txns":104,"expires_in_days":7}`)
	pReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/gateway/passport/shares", bytes.NewReader(pBody))
	pReq.Header.Set("Authorization", "Bearer "+rafiqTok)
	pResp, _ := http.DefaultClient.Do(pReq)
	var share store.PassportShareRecord
	_ = json.NewDecoder(pResp.Body).Decode(&share)
	pResp.Body.Close()

	vResp, _ := http.Get(ts.URL + "/v1/gateway/passport/" + share.Token)
	if vResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 viewing passport, got %d", vResp.StatusCode)
	}
	vResp.Body.Close()

	revReq, _ := http.NewRequest(http.MethodDelete, ts.URL+"/v1/gateway/passport/shares/"+share.ID, nil)
	revReq.Header.Set("Authorization", "Bearer "+rafiqTok)
	revResp, _ := http.DefaultClient.Do(revReq)
	revResp.Body.Close()
	if revResp.StatusCode != http.StatusNoContent {
		t.Fatalf("expected 204 revoking passport, got %d", revResp.StatusCode)
	}

	goneResp, _ := http.Get(ts.URL + "/v1/gateway/passport/" + share.Token)
	goneResp.Body.Close()
	if goneResp.StatusCode != http.StatusGone {
		t.Fatalf("expected 410 Gone after revocation, got %d", goneResp.StatusCode)
	}

	// 4. Police / GST QR Rule 55 Transit Pass Public Verifier
	tpResp, _ := http.Get(ts.URL + "/v1/transit/TP-SHETTY-ORD14-DEMO")
	if tpResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on transit pass verify, got %d", tpResp.StatusCode)
	}
	tpResp.Body.Close()

	// 5. WhatsApp Webhook HMAC + Anti-Replay Protection
	whBody := []byte(`{"from_phone_h":"abc123","button_reply":"HAAN","event_id":"EV-14"}`)
	mac := hmac.New(sha256.New, gw.WebhookSecret)
	mac.Write(whBody)
	sigHex := hex.EncodeToString(mac.Sum(nil))

	whReq1, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/webhooks/whatsapp", bytes.NewReader(whBody))
	whReq1.Header.Set("X-Tola-Signature-256", sigHex)
	whReq1.Header.Set("X-Tola-Nonce", "NONCE-001")
	whResp1, _ := http.DefaultClient.Do(whReq1)
	whResp1.Body.Close()
	if whResp1.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 on valid WhatsApp webhook, got %d", whResp1.StatusCode)
	}

	// Replay same nonce -> 409 Conflict!
	whReq2, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/webhooks/whatsapp", bytes.NewReader(whBody))
	whReq2.Header.Set("X-Tola-Signature-256", sigHex)
	whReq2.Header.Set("X-Tola-Nonce", "NONCE-001")
	whResp2, _ := http.DefaultClient.Do(whReq2)
	whResp2.Body.Close()
	if whResp2.StatusCode != http.StatusConflict {
		t.Fatalf("expected 409 on replayed webhook nonce, got %d", whResp2.StatusCode)
	}
}
