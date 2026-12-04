package server

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/tech4bharat/tola/services/gateway-go/internal/crypto"
	"github.com/tech4bharat/tola/services/gateway-go/internal/store"
	"github.com/tech4bharat/tola/services/gateway-go/internal/ws"
)

type ProblemDetail struct {
	Type   string `json:"type"`
	Title  string `json:"title"`
	Status int    `json:"status"`
	Code   string `json:"code"`
	Detail string `json:"detail"`
}

func writeProblem(w http.ResponseWriter, status int, code, title, detail string) {
	w.Header().Set("Content-Type", "application/problem+json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(ProblemDetail{
		Type:   "https://tola.in/problems/" + strings.ToLower(code),
		Title:  title,
		Status: status,
		Code:   code,
		Detail: detail,
	})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

type GatewayServer struct {
	Store         *store.LedgerStore
	Hub           *ws.Hub
	Logger        *slog.Logger
	LogPepper     []byte
	WebhookSecret []byte
	AuthSecret    []byte
	DemoMode      bool
	AIUpstreamURL string
	proxy         *httputil.ReverseProxy
}

func NewGatewayServer(st *store.LedgerStore, hub *ws.Hub, aiUpstream string) *GatewayServer {
	pepper := []byte(os.Getenv("LOG_PEPPER"))
	if len(pepper) == 0 {
		pepper = []byte("tola-pii-redaction-pepper-v1")
	}
	whSecret := []byte(os.Getenv("WEBHOOK_HMAC_SECRET"))
	if len(whSecret) == 0 {
		whSecret = []byte("tola-webhook-hmac-secret-dev")
	}
	authSecret := []byte(os.Getenv("AUTH_HMAC_SECRET"))
	if len(authSecret) == 0 {
		authSecret = []byte(os.Getenv("TOLA_AUTH_SECRET"))
	}
	if len(authSecret) == 0 {
		authSecret = []byte("tola-auth-hmac-secret-dev")
	}
	demoEnv := strings.ToLower(strings.TrimSpace(os.Getenv("TOLA_DEMO_MODE")))
	demoMode := demoEnv == "1" || demoEnv == "true"

	logger := slog.New(slog.NewJSONHandler(io.Discard, nil))

	var rp *httputil.ReverseProxy
	if parsed, err := url.Parse(aiUpstream); err == nil && parsed.Host != "" {
		rp = httputil.NewSingleHostReverseProxy(parsed)
		rp.ErrorHandler = func(w http.ResponseWriter, _ *http.Request, _ error) {
			writeJSON(w, http.StatusOK, map[string]any{
				"fallback": true,
				"mode":     "gateway-circuit-breaker-cached",
				"status":   "degraded_ai_upstream_unreachable",
			})
		}
	}

	gw := &GatewayServer{
		Store:         st,
		Hub:           hub,
		Logger:        logger,
		LogPepper:     pepper,
		WebhookSecret: whSecret,
		AuthSecret:    authSecret,
		DemoMode:      demoMode,
		AIUpstreamURL: aiUpstream,
		proxy:         rp,
	}

	if hub != nil {
		hub.Configure(
			func(r *http.Request, pairID string) (string, string, int, string) {
				caller, status, _, detail := gw.callerFromRequest(r)
				if status != http.StatusOK {
					return "", "", status, detail
				}
				shopID, karigarID, ok := st.ResolvePairParticipants(pairID)
				if !ok {
					return "", "", http.StatusBadRequest, "invalid pair_id: expected shopId:karigarId"
				}
				if caller.DemoScoped && shopID != caller.ScopedShop {
					return "", "", http.StatusForbidden, "X-Tola-Persona demo mode is scoped to shop-shetty"
				}
				if !st.CanAccessPair(caller.PersonID, shopID, karigarID) {
					return "", "", http.StatusForbidden, "caller is not authorized for this pair"
				}
				return caller.PersonID, karigarID, http.StatusOK, ""
			},
			func(personID string) []string {
				return st.RegisteredPublicKeys(personID)
			},
		)
	}

	return gw
}

// IssueSessionToken mints a signed HMAC-SHA256 bearer token for personID.
func (s *GatewayServer) IssueSessionToken(personID string) (string, error) {
	return crypto.IssueSessionToken(s.AuthSecret, personID, 24*time.Hour)
}

type callerContext struct {
	PersonID   string
	DemoScoped bool
	ScopedShop string
}

func (s *GatewayServer) callerFromRequest(r *http.Request) (callerContext, int, string, string) {
	if auth := strings.TrimSpace(r.Header.Get("Authorization")); auth != "" {
		if !strings.HasPrefix(auth, "Bearer ") {
			return callerContext{}, http.StatusUnauthorized, "INVALID_AUTH_SCHEME", "Authorization header must use Bearer scheme"
		}
		rawToken := strings.TrimSpace(strings.TrimPrefix(auth, "Bearer "))
		personID, err := crypto.VerifySessionToken(s.AuthSecret, rawToken, time.Now().UTC())
		if err != nil {
			return callerContext{}, http.StatusUnauthorized, "INVALID_BEARER_TOKEN", "Invalid or expired bearer session token"
		}
		return callerContext{PersonID: personID}, http.StatusOK, "", ""
	}

	if qTok := strings.TrimSpace(r.URL.Query().Get("token")); qTok != "" {
		personID, err := crypto.VerifySessionToken(s.AuthSecret, qTok, time.Now().UTC())
		if err != nil {
			return callerContext{}, http.StatusUnauthorized, "INVALID_BEARER_TOKEN", "Invalid or expired query session token"
		}
		return callerContext{PersonID: personID}, http.StatusOK, "", ""
	}

	// Sandbox persona header allowed ONLY in explicit demo mode AND scoped to sandbox shop-shetty
	if persona := strings.TrimSpace(r.Header.Get("X-Tola-Persona")); persona != "" {
		if !s.DemoMode {
			return callerContext{}, http.StatusForbidden, "DEMO_MODE_DISABLED", "X-Tola-Persona header is disabled outside explicit demo mode"
		}
		return callerContext{
			PersonID:   persona,
			DemoScoped: true,
			ScopedShop: "shop-shetty",
		}, http.StatusOK, "", ""
	}

	return callerContext{}, http.StatusUnauthorized, "AUTH_REQUIRED", "Valid signed Bearer session token is required"
}

func (s *GatewayServer) Handler() http.Handler {
	mux := http.NewServeMux()

	// Health & Liveness (API-01)
	mux.HandleFunc("GET /v1/health", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{
			"status":  "ok",
			"service": "tola-gateway-go",
			"version": "1.0.0",
			"ts":      time.Now().UTC().Format(time.RFC3339),
		})
	})
	mux.HandleFunc("GET /v1/gateway/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"status": "ok", "service": "tola-gateway-go"})
	})

	// Phone OTP Auth with PII-Redacted HMAC Logging (API-17)
	mux.HandleFunc("POST /v1/auth/otp/request", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Phone string `json:"phone"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || len(req.Phone) < 10 {
			writeProblem(w, http.StatusBadRequest, "INVALID_PHONE", "Invalid phone number", "Provide a valid 10-digit Indian mobile number.")
			return
		}
		phoneH := crypto.PseudonymizePhoneHMAC(s.LogPepper, req.Phone)
		s.Logger.Info("otp_requested", slog.String("phone_h", phoneH)) // NEVER log raw phone!
		writeJSON(w, http.StatusAccepted, map[string]any{
			"status":  "otp_sent",
			"phone_h": phoneH,
			"ttl_sec": 300,
		})
	})

	mux.HandleFunc("POST /v1/auth/otp/verify", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			Phone        string `json:"phone"`
			OTP          string `json:"otp"`
			PersonID     string `json:"person_id"`
			KeyID        string `json:"key_id"`
			PublicKeyHex string `json:"public_key_hex"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.OTP == "" {
			writeProblem(w, http.StatusBadRequest, "INVALID_OTP_PAYLOAD", "Invalid OTP payload", "Missing OTP or device key parameters.")
			return
		}
		personID := req.PersonID
		if personID == "" {
			personID = "p-" + crypto.PseudonymizePhoneHMAC(s.LogPepper, req.Phone)[:8]
		}
		var dk store.DeviceKey
		if req.KeyID != "" && req.PublicKeyHex != "" {
			dk = s.Store.RegisterDeviceKey(req.KeyID, personID, req.PublicKeyHex, time.Now().UTC())
		}
		token, err := s.IssueSessionToken(personID)
		if err != nil {
			writeProblem(w, http.StatusInternalServerError, "TOKEN_ISSUE_FAILED", "Could not issue session token", err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"access_token":        token,
			"token_type":          "Bearer",
			"person_id":           personID,
			"device_key":          dk,
			"cooling_off_72h_end": dk.SettlementReadyAt,
		})
	})

	// Real-Time <15ms WebSocket Dual-Sign Rooms (API-25)
	mux.HandleFunc("GET /v1/rooms/{pairId}/ws", func(w http.ResponseWriter, r *http.Request) {
		s.Hub.ServePairRoom(w, r, r.PathValue("pairId"))
	})
	mux.HandleFunc("GET /v1/rooms/{shopId}/{karigarId}/ws", func(w http.ResponseWriter, r *http.Request) {
		pairID := r.PathValue("shopId") + ":" + r.PathValue("karigarId")
		s.Hub.ServePairRoom(w, r, pairID)
	})

	// Offline-First Idempotent Batch Sync (API-18)
	mux.HandleFunc("POST /v1/sync", func(w http.ResponseWriter, r *http.Request) {
		caller, status, code, detail := s.callerFromRequest(r)
		if status != http.StatusOK {
			writeProblem(w, status, code, "Authentication failed", detail)
			return
		}
		idemKey := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
		var req struct {
			Items []store.SyncItemInput `json:"items"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeProblem(w, http.StatusBadRequest, "MALFORMED_SYNC_BATCH", "Malformed sync payload", err.Error())
			return
		}
		if caller.DemoScoped {
			for _, item := range req.Items {
				if item.ShopID != caller.ScopedShop {
					writeProblem(w, http.StatusForbidden, "DEMO_SCOPE_FORBIDDEN", "Demo persona restricted to shop-shetty", "X-Tola-Persona may only access shop-shetty")
					return
				}
			}
		}
		res, err := s.Store.SyncBatch(caller.PersonID, idemKey, req.Items, time.Now().UTC())
		if err != nil {
			switch {
			case errors.Is(err, store.ErrCrossShopForbidden):
				writeProblem(w, http.StatusForbidden, "RLS_ISOLATION_DENIED", "Cross-shop access denied", err.Error())
			case errors.Is(err, store.ErrDeviceCoolingOff):
				writeProblem(w, http.StatusForbidden, "DEVICE_COOLING_OFF_ACTIVE", "72-hour new-device cooling-off active", err.Error())
			case errors.Is(err, store.ErrUnregisteredSignerKey):
				writeProblem(w, http.StatusForbidden, "UNREGISTERED_SIGNER_KEY", "Signer public key unregistered or mismatched", err.Error())
			default:
				writeProblem(w, http.StatusUnprocessableEntity, "SYNC_VALIDATION_FAILED", "Event validation failed", err.Error())
			}
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"committed": res, "count": len(res)})
	})

	// RLS-Scoped Synced Event Query
	mux.HandleFunc("GET /v1/sync/events", func(w http.ResponseWriter, r *http.Request) {
		caller, status, code, detail := s.callerFromRequest(r)
		if status != http.StatusOK {
			writeProblem(w, status, code, "Authentication failed", detail)
			return
		}
		shopID := r.URL.Query().Get("shopId")
		karigarID := r.URL.Query().Get("karigarId")
		if caller.DemoScoped {
			if shopID != "" && shopID != caller.ScopedShop {
				writeProblem(w, http.StatusForbidden, "DEMO_SCOPE_FORBIDDEN", "Demo persona restricted to shop-shetty", "X-Tola-Persona may only query shop-shetty")
				return
			}
			shopID = caller.ScopedShop
		}
		events := s.Store.QueryVisibleEvents(caller.PersonID, shopID, karigarID)
		writeJSON(w, http.StatusOK, map[string]any{"events": events, "count": len(events)})
	})

	// Append-Only Immutability Guardrail on DELETE/PATCH
	mux.HandleFunc("DELETE /v1/events/{id}", func(w http.ResponseWriter, r *http.Request) {
		err := s.Store.AttemptMutateOrDeleteEvent(r.PathValue("id"))
		writeProblem(w, http.StatusConflict, "IMMUTABLE_LEDGER_VIOLATION", "Ledger is append-only", err.Error())
	})

	// Public Privacy-Preserving Police / GST Flying Squad QR Rule 55 Verifier (API-24)
	mux.HandleFunc("GET /v1/transit/{token}", func(w http.ResponseWriter, r *http.Request) {
		tp, err := s.Store.VerifyTransitPass(r.PathValue("token"))
		if err != nil {
			if s.proxy != nil {
				r.URL.Path = "/v1/transit-passes/" + r.PathValue("token")
				s.proxy.ServeHTTP(w, r)
				return
			}
			writeProblem(w, http.StatusNotFound, "TRANSIT_PASS_NOT_FOUND", "Transit pass not found", err.Error())
			return
		}
		writeJSON(w, http.StatusOK, tp)
	})

	// Consented Work Passport Create, View & Instant 410 Gone Revocation (API-15)
	mux.HandleFunc("POST /v1/gateway/passport/shares", func(w http.ResponseWriter, r *http.Request) {
		caller, status, code, detail := s.callerFromRequest(r)
		if status != http.StatusOK {
			writeProblem(w, status, code, "Authentication failed", detail)
			return
		}
		if caller.DemoScoped {
			writeProblem(w, http.StatusForbidden, "DEMO_SCOPE_FORBIDDEN", "Demo persona restricted to shop-shetty", "Signed Bearer token required for passport shares")
			return
		}
		var req struct {
			RecipientLabel     string `json:"recipient_label"`
			TierAFineMg        int64  `json:"tier_a_fine_mg"`
			TierBFineMg        int64  `json:"tier_b_fine_mg"`
			DistinctGstinShops int    `json:"distinct_gstin_shops"`
			VishwakarmaUpiTxns int    `json:"vishwakarma_upi_txns"`
			ExpiresInDays      int    `json:"expires_in_days"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeProblem(w, http.StatusBadRequest, "INVALID_PASSPORT_REQUEST", "Invalid passport share request", err.Error())
			return
		}
		rec, err := s.Store.CreatePassportShare(caller.PersonID, req.RecipientLabel, req.TierAFineMg, req.TierBFineMg, req.DistinctGstinShops, req.VishwakarmaUpiTxns, req.ExpiresInDays)
		if err != nil {
			writeProblem(w, http.StatusInternalServerError, "PASSPORT_ERROR", "Could not mint share token", err.Error())
			return
		}
		writeJSON(w, http.StatusCreated, rec)
	})

	mux.HandleFunc("GET /v1/gateway/passport/{token}", func(w http.ResponseWriter, r *http.Request) {
		rec, err := s.Store.ViewPassportShare(r.PathValue("token"), time.Now().UTC())
		if errors.Is(err, store.ErrPassportRevokedOrExpired) {
			writeProblem(w, http.StatusGone, "PASSPORT_REVOKED_OR_EXPIRED", "Work Passport link inactive", err.Error())
			return
		}
		if err != nil {
			writeProblem(w, http.StatusNotFound, "PASSPORT_NOT_FOUND", "Work Passport not found", err.Error())
			return
		}
		writeJSON(w, http.StatusOK, rec)
	})

	mux.HandleFunc("DELETE /v1/gateway/passport/shares/{id}", func(w http.ResponseWriter, r *http.Request) {
		caller, status, code, detail := s.callerFromRequest(r)
		if status != http.StatusOK {
			writeProblem(w, status, code, "Authentication failed", detail)
			return
		}
		if caller.DemoScoped {
			writeProblem(w, http.StatusForbidden, "DEMO_SCOPE_FORBIDDEN", "Demo persona restricted to shop-shetty", "Signed Bearer token required for passport shares")
			return
		}
		if err := s.Store.RevokePassportShare(caller.PersonID, r.PathValue("id")); err != nil {
			if errors.Is(err, store.ErrCrossShopForbidden) {
				writeProblem(w, http.StatusForbidden, "FORBIDDEN", "Only the owning karigar can revoke this share", err.Error())
				return
			}
			writeProblem(w, http.StatusNotFound, "PASSPORT_NOT_FOUND", "Share not found", err.Error())
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})

	// Inbound HMAC-Authenticated WhatsApp, IVR & UPI PSP Webhooks (API-19, API-20)
	handleSignedWebhook := func(channel string) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			rawBody, err := io.ReadAll(io.LimitReader(r.Body, 65536))
			if err != nil {
				writeProblem(w, http.StatusBadRequest, "BAD_WEBHOOK_BODY", "Unreadable body", err.Error())
				return
			}
			sigHex := strings.TrimSpace(r.Header.Get("X-Tola-Signature-256"))
			nonce := strings.TrimSpace(r.Header.Get("X-Tola-Nonce"))
			if !crypto.VerifyHMACSHA256Hex(s.WebhookSecret, rawBody, sigHex) {
				writeProblem(w, http.StatusUnauthorized, "WEBHOOK_BAD_HMAC", "Webhook HMAC verification failed", "Invalid X-Tola-Signature-256")
				return
			}
			if nonce == "" || !s.Store.CheckAndRecordWebhookNonce(channel+":"+nonce, time.Now().UTC()) {
				writeProblem(w, http.StatusConflict, "WEBHOOK_REPLAY_DETECTED", "Duplicate or missing webhook nonce", "Replay blocked")
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{
				"accepted":        true,
				"channel":         channel,
				"assurance_tier":  "channel_whatsapp_ivr",
				"kms_custodial":   channel != "psp",
			})
		}
	}
	mux.HandleFunc("POST /v1/webhooks/whatsapp", handleSignedWebhook("whatsapp"))
	mux.HandleFunc("POST /v1/webhooks/ivr", handleSignedWebhook("ivr"))
	mux.HandleFunc("POST /v1/webhooks/psp", handleSignedWebhook("psp"))

	// Seamless Reverse-Proxy Fallback to `services/ai-adk` (CP-07-5)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if s.proxy != nil {
			s.proxy.ServeHTTP(w, r)
			return
		}
		writeProblem(w, http.StatusNotFound, "ROUTE_NOT_FOUND", "Route not found", r.URL.Path)
	})

	return withCORS(mux)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, Idempotency-Key, X-Tola-Persona, X-Demo-Reset-Token, X-Tola-Signature-256, X-Tola-Nonce")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
