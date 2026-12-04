package gateway_test

import (
	"bytes"
	"context"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/coder/websocket"
	"github.com/tech4bharat/tola/services/gateway-go/internal/crypto"
	"github.com/tech4bharat/tola/services/gateway-go/internal/server"
	"github.com/tech4bharat/tola/services/gateway-go/internal/store"
	"github.com/tech4bharat/tola/services/gateway-go/internal/ws"
)

func setupSecurityHarness(t *testing.T, demoMode bool) (*store.LedgerStore, *server.GatewayServer, *httptest.Server, []byte, []byte) {
	t.Helper()
	st := store.NewLedgerStore(nil, nil)
	jPubHex, jSeed := testKeyPairHex(t, 0x11)
	kPubHex, kSeed := testKeyPairHex(t, 0x22)
	oldTime := time.Now().UTC().Add(-100 * time.Hour)
	st.RegisterDeviceKey("KEY-SURESH", "p-suresh", jPubHex, oldTime)
	st.RegisterDeviceKey("KEY-MEHTA", "p-mehta", jPubHex, oldTime)
	st.RegisterDeviceKey("KEY-RAFIQ", "p-rafiq", kPubHex, oldTime)

	hub := ws.NewHub()
	gw := server.NewGatewayServer(st, hub, "")
	gw.DemoMode = demoMode
	ts := httptest.NewServer(gw.Handler())
	t.Cleanup(ts.Close)
	return st, gw, ts, jSeed, kSeed
}

func TestSessionTokenAndDemoPersonaAuthEnforcement(t *testing.T) {
	_, gw, ts, _, _ := setupSecurityHarness(t, false)

	item := makeSignedSyncItem(t, "EV-AUTH-1", "shop-shetty:p-rafiq", "shop-shetty", "p-rafiq", "ISSUE", 15_000)
	bodyBytes, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{item}})

	// 1. Missing auth -> 401 (must never default to p-suresh)
	resp, err := http.Post(ts.URL+"/v1/sync", "application/json", bytes.NewReader(bodyBytes))
	if err != nil {
		t.Fatalf("unauth post: %v", err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on missing auth, got %d", resp.StatusCode)
	}

	evResp, err := http.Get(ts.URL + "/v1/sync/events?shopId=shop-shetty")
	if err != nil {
		t.Fatalf("unauth get: %v", err)
	}
	evResp.Body.Close()
	if evResp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on unauth GET /v1/sync/events, got %d", evResp.StatusCode)
	}

	// 2. Spoofed raw Bearer <id> -> 401
	spoofReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(bodyBytes))
	spoofReq.Header.Set("Authorization", "Bearer p-suresh")
	spoofResp, err := http.DefaultClient.Do(spoofReq)
	if err != nil {
		t.Fatalf("spoof bearer req: %v", err)
	}
	spoofResp.Body.Close()
	if spoofResp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on raw spoofed bearer token, got %d", spoofResp.StatusCode)
	}

	// 3. Tampered signed token -> 401
	validTok, err := gw.IssueSessionToken("p-suresh")
	if err != nil {
		t.Fatalf("IssueSessionToken: %v", err)
	}
	tamperedTok := validTok[:len(validTok)-2] + "XX"
	tamperReq, _ := http.NewRequest(http.MethodGet, ts.URL+"/v1/sync/events", nil)
	tamperReq.Header.Set("Authorization", "Bearer "+tamperedTok)
	tamperResp, _ := http.DefaultClient.Do(tamperReq)
	tamperResp.Body.Close()
	if tamperResp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on tampered token, got %d", tamperResp.StatusCode)
	}

	// 4. Expired token -> 401
	expiredTok, err := crypto.IssueSessionToken(gw.AuthSecret, "p-suresh", 1*time.Second)
	if err != nil {
		t.Fatalf("IssueSessionToken expired: %v", err)
	}
	if _, err := crypto.VerifySessionToken(gw.AuthSecret, expiredTok, time.Now().UTC().Add(5*time.Second)); err == nil {
		t.Fatalf("expected expired token to fail verification")
	}

	// 5. X-Tola-Persona rejected (403) when DemoMode is disabled
	personaReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(bodyBytes))
	personaReq.Header.Set("X-Tola-Persona", "p-suresh")
	personaResp, _ := http.DefaultClient.Do(personaReq)
	personaResp.Body.Close()
	if personaResp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 for X-Tola-Persona outside demo mode, got %d", personaResp.StatusCode)
	}

	// 6. OTP Verify mints a valid HMAC-SHA256 access_token that grants access
	otpPayload := []byte(`{"phone":"9876543210","otp":"123456","person_id":"p-suresh"}`)
	otpResp, err := http.Post(ts.URL+"/v1/auth/otp/verify", "application/json", bytes.NewReader(otpPayload))
	if err != nil {
		t.Fatalf("otp verify: %v", err)
	}
	var otpBody struct {
		AccessToken string `json:"access_token"`
		PersonID    string `json:"person_id"`
	}
	_ = json.NewDecoder(otpResp.Body).Decode(&otpBody)
	otpResp.Body.Close()
	if otpResp.StatusCode != http.StatusOK || otpBody.AccessToken == "" || otpBody.AccessToken == "p-suresh" {
		t.Fatalf("expected signed access_token from otp/verify, got status=%d body=%+v", otpResp.StatusCode, otpBody)
	}

	okReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(bodyBytes))
	okReq.Header.Set("Authorization", "Bearer "+otpBody.AccessToken)
	okResp, err := http.DefaultClient.Do(okReq)
	if err != nil {
		t.Fatalf("signed bearer sync: %v", err)
	}
	okResp.Body.Close()
	if okResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 with OTP-issued signed token, got %d", okResp.StatusCode)
	}
}

func TestDemoPersonaScopedStrictlyToShopShetty(t *testing.T) {
	_, gw, ts, _, _ := setupSecurityHarness(t, true)

	shettyItem := makeSignedSyncItem(t, "EV-DEMO-SHETTY", "shop-shetty:p-rafiq", "shop-shetty", "p-rafiq", "ISSUE", 20_000)
	shettyBody, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{shettyItem}})
	zaveriItem := makeSignedSyncItem(t, "EV-DEMO-ZAVERI", "shop-zaveri:p-rafiq", "shop-zaveri", "p-rafiq", "ISSUE", 22_000)
	zaveriBody, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{zaveriItem}})

	// Seed a real shop-zaveri event using a valid signed token for p-mehta
	mehtaTok, _ := gw.IssueSessionToken("p-mehta")
	seedReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(zaveriBody))
	seedReq.Header.Set("Authorization", "Bearer "+mehtaTok)
	seedResp, _ := http.DefaultClient.Do(seedReq)
	seedResp.Body.Close()
	if seedResp.StatusCode != http.StatusOK {
		t.Fatalf("seed zaveri failed: %d", seedResp.StatusCode)
	}

	// Demo persona p-suresh allowed on shop-shetty
	okReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(shettyBody))
	okReq.Header.Set("X-Tola-Persona", "p-suresh")
	okResp, _ := http.DefaultClient.Do(okReq)
	okResp.Body.Close()
	if okResp.StatusCode != http.StatusOK {
		t.Fatalf("expected 200 for demo persona p-suresh on shop-shetty, got %d", okResp.StatusCode)
	}

	// Demo persona p-mehta or p-rafiq targeting shop-zaveri MUST be rejected with 403!
	for _, persona := range []string{"p-mehta", "p-rafiq", "p-suresh"} {
		badReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(zaveriBody))
		badReq.Header.Set("X-Tola-Persona", persona)
		badResp, _ := http.DefaultClient.Do(badReq)
		badResp.Body.Close()
		if badResp.StatusCode != http.StatusForbidden {
			t.Fatalf("expected 403 for demo persona %s targeting shop-zaveri, got %d", persona, badResp.StatusCode)
		}
	}

	// Demo persona p-rafiq querying GET /v1/sync/events without shopId MUST only see shop-shetty (never shop-zaveri)
	qReq, _ := http.NewRequest(http.MethodGet, ts.URL+"/v1/sync/events", nil)
	qReq.Header.Set("X-Tola-Persona", "p-rafiq")
	qResp, _ := http.DefaultClient.Do(qReq)
	var qBody struct {
		Events []store.CommittedEvent `json:"events"`
	}
	_ = json.NewDecoder(qResp.Body).Decode(&qBody)
	qResp.Body.Close()
	if qResp.StatusCode != http.StatusOK || len(qBody.Events) != 1 || qBody.Events[0].ShopID != "shop-shetty" {
		t.Fatalf("expected only shop-shetty events in demo mode, got status=%d events=%+v", qResp.StatusCode, qBody.Events)
	}

	// Demo persona querying shop-zaveri explicitly -> 403
	qBadReq, _ := http.NewRequest(http.MethodGet, ts.URL+"/v1/sync/events?shopId=shop-zaveri", nil)
	qBadReq.Header.Set("X-Tola-Persona", "p-rafiq")
	qBadResp, _ := http.DefaultClient.Do(qBadReq)
	qBadResp.Body.Close()
	if qBadResp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 for demo persona querying shop-zaveri, got %d", qBadResp.StatusCode)
	}
}

func TestTenantScopedIdempotencyAndCrossTenantLeakPrevention(t *testing.T) {
	st, gw, ts, _, _ := setupSecurityHarness(t, false)
	now := time.Now().UTC()

	// Tenant A (p-suresh) commits with Idempotency-Key "SHARED-IDEM-KEY"
	itemA := makeSignedSyncItem(t, "EV-IDEM-A", "shop-shetty:p-rafiq", "shop-shetty", "p-rafiq", "ISSUE", 30_000)
	resA, err := st.SyncBatch("p-suresh", "SHARED-IDEM-KEY", []store.SyncItemInput{itemA}, now)
	if err != nil || len(resA) != 1 {
		t.Fatalf("tenant A sync failed: %v", err)
	}

	// Tenant B (p-mehta) reuses "SHARED-IDEM-KEY" with Tenant A's pair -> MUST fail ErrCrossShopForbidden (never leak resA!)
	resLeak, err := st.SyncBatch("p-mehta", "SHARED-IDEM-KEY", []store.SyncItemInput{itemA}, now)
	if !errors.Is(err, store.ErrCrossShopForbidden) || len(resLeak) != 0 {
		t.Fatalf("IDEMPOTENCY LEAK: expected ErrCrossShopForbidden for Tenant B, got res=%v err=%v", resLeak, err)
	}

	// Same check via HTTP POST /v1/sync -> 403 Forbidden
	mehtaTok, _ := gw.IssueSessionToken("p-mehta")
	leakPayload, _ := json.Marshal(map[string]any{"items": []store.SyncItemInput{itemA}})
	leakReq, _ := http.NewRequest(http.MethodPost, ts.URL+"/v1/sync", bytes.NewReader(leakPayload))
	leakReq.Header.Set("Authorization", "Bearer "+mehtaTok)
	leakReq.Header.Set("Idempotency-Key", "SHARED-IDEM-KEY")
	leakResp, err := http.DefaultClient.Do(leakReq)
	if err != nil {
		t.Fatalf("http leak req: %v", err)
	}
	leakResp.Body.Close()
	if leakResp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 on cross-tenant idempotency replay via HTTP, got %d", leakResp.StatusCode)
	}

	// Tenant B (p-mehta) reuses "SHARED-IDEM-KEY" with an empty items slice -> must NOT return Tenant A's batch!
	resEmptyLeak, err := st.SyncBatch("p-mehta", "SHARED-IDEM-KEY", nil, now)
	if err != nil || len(resEmptyLeak) != 0 {
		t.Fatalf("expected empty result for Tenant B with own idempotency namespace, got res=%v err=%v", resEmptyLeak, err)
	}

	// Tenant B (p-mehta) reuses "SHARED-IDEM-KEY" with Tenant B's own pair -> commits Tenant B's own event
	itemB := makeSignedSyncItem(t, "EV-IDEM-B", "shop-zaveri:p-rafiq", "shop-zaveri", "p-rafiq", "ISSUE", 45_000)
	resB, err := st.SyncBatch("p-mehta", "SHARED-IDEM-KEY", []store.SyncItemInput{itemB}, now)
	if err != nil || len(resB) != 1 || resB[0].EventID != "EV-IDEM-B" {
		t.Fatalf("expected Tenant B to commit EV-IDEM-B under its own idempotency scope, got res=%+v err=%v", resB, err)
	}

	// Cross-tenant EventID collision check: Tenant B tries to reuse EV-IDEM-A on shop-zaveri -> rejected!
	collideItem := makeSignedSyncItem(t, "EV-IDEM-A", "shop-zaveri:p-rafiq", "shop-zaveri", "p-rafiq", "ISSUE", 50_000)
	if _, err := st.SyncBatch("p-mehta", "", []store.SyncItemInput{collideItem}, now); err == nil {
		t.Fatalf("expected error on cross-tenant EventID collision")
	}
}

func TestKeyBindingAndCoolingOffWithoutSignerKeyID(t *testing.T) {
	st := store.NewLedgerStore(nil, nil)
	jPubHex, _ := testKeyPairHex(t, 0x11)
	kPubHex, kSeed := testKeyPairHex(t, 0x22)
	otherPubHex, otherSeed := testKeyPairHex(t, 0x33)
	now := time.Now().UTC()

	// Register only p-suresh's key (aged >72h) and p-manju's key (wrong karigar), NOT p-rafiq yet
	st.RegisterDeviceKey("KEY-SURESH", "p-suresh", jPubHex, now.Add(-100*time.Hour))
	st.RegisterDeviceKey("KEY-MANJU", "p-manju", otherPubHex, now.Add(-100*time.Hour))

	// 1. Unregistered karigar key -> MUST be rejected!
	unregItem := makeSignedSyncItem(t, "EV-UNREG-1", "shop-shetty:p-rafiq", "shop-shetty", "p-rafiq", "ISSUE", 10_000)
	if _, err := st.SyncBatch("p-suresh", "", []store.SyncItemInput{unregItem}, now); !errors.Is(err, store.ErrUnregisteredSignerKey) {
		t.Fatalf("expected ErrUnregisteredSignerKey for unregistered karigar key, got %v", err)
	}

	// 2. Mismatched key: event for p-rafiq signed with p-manju's registered key -> MUST be rejected!
	bh, _ := crypto.ComputeBodyHash(unregItem.Body)
	var rb [32]byte
	pre := crypto.BuildSigningPreimage(unregItem.PairID, bh, rb)
	_, mSig, _ := crypto.SignFromSeed(otherSeed, pre)
	mismatchedItem := unregItem
	mismatchedItem.EventID = "EV-MISMATCH-1"
	mismatchedItem.KarigarPubHex = otherPubHex
	mismatchedItem.KarigarSigHex = hex.EncodeToString(mSig)
	if _, err := st.SyncBatch("p-suresh", "", []store.SyncItemInput{mismatchedItem}, now); !errors.Is(err, store.ErrUnregisteredSignerKey) {
		t.Fatalf("expected ErrUnregisteredSignerKey for mismatched person key, got %v", err)
	}

	// 3. Register p-rafiq's key NOW -> SignerKeyID OMITTED ("") on SETTLEMENT at +2h MUST trigger ErrDeviceCoolingOff!
	st.RegisterDeviceKey("KEY-RAFIQ-FRESH", "p-rafiq", kPubHex, now)
	settleNoKeyID := makeSignedSyncItem(t, "EV-COOL-NO-KID", "shop-shetty:p-rafiq", "shop-shetty", "p-rafiq", "SETTLEMENT", 0)
	settleNoKeyID.SignerKeyID = "" // explicitly omitted!
	_, err := st.SyncBatch("p-suresh", "", []store.SyncItemInput{settleNoKeyID}, now.Add(2*time.Hour))
	if !errors.Is(err, store.ErrDeviceCoolingOff) {
		t.Fatalf("expected ErrDeviceCoolingOff when SignerKeyID omitted at +2h, got %v", err)
	}

	// 4. At +73h with SignerKeyID omitted -> succeeds!
	_, err = st.SyncBatch("p-suresh", "", []store.SyncItemInput{settleNoKeyID}, now.Add(73*time.Hour))
	if err != nil {
		t.Fatalf("expected settlement at +73h to succeed, got %v", err)
	}
	_ = kSeed
}

func TestWebSocketUpgradeAuthAndSignatureVerification(t *testing.T) {
	_, gw, ts, jSeed, kSeed := setupSecurityHarness(t, false)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	wsBase := "ws" + ts.URL[len("http"):]
	pairURL := wsBase + "/v1/rooms/shop-shetty/p-rafiq/ws"

	// 1. Unauthenticated WS upgrade -> rejected (401)
	if _, resp, err := websocket.Dial(ctx, pairURL, nil); err == nil {
		t.Fatalf("expected unauthenticated WS dial to fail")
	} else if resp != nil && resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on unauth WS dial, got %d", resp.StatusCode)
	}

	// 2. Spoofed Bearer on WS upgrade -> rejected (401)
	if _, resp, err := websocket.Dial(ctx, pairURL, &websocket.DialOptions{
		HTTPHeader: http.Header{"Authorization": []string{"Bearer p-suresh"}},
	}); err == nil {
		t.Fatalf("expected spoofed bearer WS dial to fail")
	} else if resp != nil && resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("expected 401 on spoofed bearer WS dial, got %d", resp.StatusCode)
	}

	// 3. Cross-tenant authorized user (p-mehta) dialing shop-shetty:p-rafiq -> rejected (403)
	mehtaTok, _ := gw.IssueSessionToken("p-mehta")
	if _, resp, err := websocket.Dial(ctx, pairURL, &websocket.DialOptions{
		HTTPHeader: http.Header{"Authorization": []string{"Bearer " + mehtaTok}},
	}); err == nil {
		t.Fatalf("expected cross-tenant WS dial to fail")
	} else if resp != nil && resp.StatusCode != http.StatusForbidden {
		t.Fatalf("expected 403 on cross-tenant WS dial, got %d", resp.StatusCode)
	}

	// 4. Valid signed tokens connect counter (p-suresh) and karigar (p-rafiq)
	sureshTok, _ := gw.IssueSessionToken("p-suresh")
	rafiqTok, _ := gw.IssueSessionToken("p-rafiq")

	counterConn, _, err := websocket.Dial(ctx, pairURL, &websocket.DialOptions{
		HTTPHeader: http.Header{"Authorization": []string{"Bearer " + sureshTok}},
	})
	if err != nil {
		t.Fatalf("counter dial: %v", err)
	}
	defer counterConn.CloseNow()

	// Connect karigar via ?token= query parameter (browser WS pattern)
	karigarConn, _, err := websocket.Dial(ctx, pairURL+"?token="+rafiqTok, nil)
	if err != nil {
		t.Fatalf("karigar dial: %v", err)
	}
	defer karigarConn.CloseNow()

	// 5. Missing signature on KARIGAR_SIGNED -> sender gets ERROR frame; counter does NOT get TWO_TICK_SEALED
	missingSigMsg, _ := json.Marshal(ws.RoomMessage{
		Type:     "KARIGAR_SIGNED",
		PairID:   "shop-shetty:p-rafiq",
		EventID:  "EV-WS-BAD-1",
		WeightMg: 40_000,
	})
	if err := karigarConn.Write(ctx, websocket.MessageText, missingSigMsg); err != nil {
		t.Fatalf("write missing sig: %v", err)
	}
	_, errBytes, err := karigarConn.Read(ctx)
	if err != nil {
		t.Fatalf("read error frame: %v", err)
	}
	var errFrame ws.RoomMessage
	_ = json.Unmarshal(errBytes, &errFrame)
	if errFrame.Type != "ERROR" || errFrame.Code != "MISSING_SIGNATURE" {
		t.Fatalf("expected ERROR MISSING_SIGNATURE frame, got %+v", errFrame)
	}

	// 6. Forged/wrong-key signature on KARIGAR_SIGNED -> sender gets ERROR INVALID_SIGNATURE
	forgedMsg := ws.RoomMessage{
		Type:     "KARIGAR_SIGNED",
		PairID:   "shop-shetty:p-rafiq",
		EventID:  "EV-WS-BAD-2",
		WeightMg: 40_000,
	}
	pre, _ := ws.CanonicalRoomSigningPreimage("shop-shetty:p-rafiq", forgedMsg)
	_, wrongSig, _ := crypto.SignFromSeed(jSeed, pre) // signed by jeweller seed, not karigar!
	forgedMsg.SignatureHex = hex.EncodeToString(wrongSig)
	forgedPayload, _ := json.Marshal(forgedMsg)
	if err := karigarConn.Write(ctx, websocket.MessageText, forgedPayload); err != nil {
		t.Fatalf("write forged sig: %v", err)
	}
	_, errBytes2, err := karigarConn.Read(ctx)
	if err != nil {
		t.Fatalf("read error frame 2: %v", err)
	}
	var errFrame2 ws.RoomMessage
	_ = json.Unmarshal(errBytes2, &errFrame2)
	if errFrame2.Type != "ERROR" || errFrame2.Code != "INVALID_SIGNATURE" {
		t.Fatalf("expected ERROR INVALID_SIGNATURE frame, got %+v", errFrame2)
	}

	// 7. Valid Ed25519 signature by karigar -> promoted to TWO_TICK_SEALED and received by counterConn!
	validMsg := ws.RoomMessage{
		Type:        "KARIGAR_SIGNED",
		PairID:      "shop-shetty:p-rafiq",
		EventID:     "EV-WS-GOOD-1",
		WeightMg:    40_000,
		FinenessPpt: 916,
		Role:        "karigar",
	}
	validPre, err := ws.CanonicalRoomSigningPreimage("shop-shetty:p-rafiq", validMsg)
	if err != nil {
		t.Fatalf("CanonicalRoomSigningPreimage: %v", err)
	}
	_, validSig, _ := crypto.SignFromSeed(kSeed, validPre)
	validMsg.SignatureHex = hex.EncodeToString(validSig)
	validPayload, _ := json.Marshal(validMsg)
	if err := karigarConn.Write(ctx, websocket.MessageText, validPayload); err != nil {
		t.Fatalf("write valid sig: %v", err)
	}

	_, sealedBytes, err := counterConn.Read(ctx)
	if err != nil {
		t.Fatalf("counter read sealed: %v", err)
	}
	var sealed ws.RoomMessage
	_ = json.Unmarshal(sealedBytes, &sealed)
	if sealed.Type != "TWO_TICK_SEALED" || sealed.Decision != "APPROVED" || sealed.EventID != "EV-WS-GOOD-1" {
		t.Fatalf("expected TWO_TICK_SEALED APPROVED for EV-WS-GOOD-1, got %+v", sealed)
	}

	// Verify counterConn did NOT receive any of the rejected frames earlier (first frame it read was EV-WS-GOOD-1)
	_ = fmt.Sprintf("verified %s", sealed.EventID)
}
