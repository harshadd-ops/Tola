package ws

import (
	"context"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/coder/websocket"
	"github.com/tech4bharat/tola/services/gateway-go/internal/crypto"
)

type RoomMessage struct {
	Type            string `json:"type"` // DRAFT_PROPOSED | KARIGAR_SIGNED | KARIGAR_REJECTED | TWO_TICK_SEALED | COUNTER_REJECT_ALERT | ERROR
	PairID          string `json:"pair_id"`
	EventID         string `json:"event_id,omitempty"`
	WeightMg        int64  `json:"weight_mg,omitempty"`
	FinenessPpt     int    `json:"fineness_ppt,omitempty"`
	Role            string `json:"role,omitempty"`
	Decision        string `json:"decision,omitempty"`
	RejectReason    string `json:"reject_reason,omitempty"`
	SignatureHex    string `json:"signature_hex,omitempty"`
	PublicKeyHex    string `json:"public_key_hex,omitempty"`
	BodyHashHex     string `json:"body_hash_hex,omitempty"`
	ReadbackHashHex string `json:"readback_sha256_hex,omitempty"`
	Code            string `json:"code,omitempty"`
	Error           string `json:"error,omitempty"`
	ServerSentNs    int64  `json:"server_sent_ns"`
}

// AuthorizeUpgradeFunc authenticates and authorizes a WS upgrade for pairID.
type AuthorizeUpgradeFunc func(r *http.Request, pairID string) (callerPersonID string, karigarID string, status int, errMsg string)

// RegisteredKeysFunc returns registered Ed25519 hex public keys for a personID.
type RegisteredKeysFunc func(personID string) []string

type clientConn struct {
	send chan []byte
}

// Hub manages ultra-low-latency (<15 ms) per-pair WebSocket dual-signature rooms.
type Hub struct {
	mu        sync.RWMutex
	rooms     map[string]map[*clientConn]struct{}
	authFn    AuthorizeUpgradeFunc
	keyLookup RegisteredKeysFunc
}

func NewHub() *Hub {
	return &Hub{
		rooms: make(map[string]map[*clientConn]struct{}),
	}
}

// Configure attaches upgrade authorization and registered key lookup callbacks to the Hub.
func (h *Hub) Configure(authFn AuthorizeUpgradeFunc, keyLookup RegisteredKeysFunc) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.authFn = authFn
	h.keyLookup = keyLookup
}

// CanonicalRoomSigningPreimage builds the canonical TOLA-EVENT-V1 preimage for a WS dual-sign message.
func CanonicalRoomSigningPreimage(pairID string, msg RoomMessage) ([]byte, error) {
	var bodyHash [32]byte
	if strings.TrimSpace(msg.BodyHashHex) != "" {
		b, err := hex.DecodeString(strings.TrimSpace(msg.BodyHashHex))
		if err != nil || len(b) != 32 {
			return nil, errors.New("invalid 32-byte body_hash_hex")
		}
		copy(bodyHash[:], b)
	} else {
		payload, err := json.Marshal(struct {
			EventID     string `json:"event_id"`
			FinenessPpt int    `json:"fineness_ppt"`
			PairID      string `json:"pair_id"`
			WeightMg    int64  `json:"weight_mg"`
		}{
			EventID:     msg.EventID,
			FinenessPpt: msg.FinenessPpt,
			PairID:      pairID,
			WeightMg:    msg.WeightMg,
		})
		if err != nil {
			return nil, err
		}
		bh, err := crypto.ComputeBodyHash(payload)
		if err != nil {
			return nil, err
		}
		bodyHash = bh
	}

	var readbackHash [32]byte
	if strings.TrimSpace(msg.ReadbackHashHex) != "" {
		rb, err := hex.DecodeString(strings.TrimSpace(msg.ReadbackHashHex))
		if err != nil || len(rb) != 32 {
			return nil, errors.New("invalid 32-byte readback_sha256_hex")
		}
		copy(readbackHash[:], rb)
	}
	return crypto.BuildSigningPreimage(pairID, bodyHash, readbackHash), nil
}

func sendErrorFrame(cl *clientConn, pairID, eventID, code, detail string) {
	errMsg := RoomMessage{
		Type:         "ERROR",
		PairID:       pairID,
		EventID:      eventID,
		Code:         code,
		Error:        detail,
		ServerSentNs: time.Now().UnixNano(),
	}
	if payload, err := json.Marshal(errMsg); err == nil {
		select {
		case cl.send <- payload:
		default:
		}
	}
}

func (h *Hub) verifyKarigarSignature(karigarID, pairID string, msg RoomMessage, keyLookup RegisteredKeysFunc) (string, string) {
	if msg.PairID != "" && msg.PairID != pairID {
		return "PAIR_MISMATCH", "message pair_id does not match room pair_id"
	}
	if strings.TrimSpace(msg.EventID) == "" {
		return "MISSING_EVENT_ID", "event_id is required for KARIGAR_SIGNED"
	}
	if strings.TrimSpace(msg.SignatureHex) == "" {
		return "MISSING_SIGNATURE", "signature_hex is required for KARIGAR_SIGNED"
	}
	sigBytes, err := hex.DecodeString(strings.TrimSpace(msg.SignatureHex))
	if err != nil {
		return "INVALID_SIGNATURE", "malformed signature_hex"
	}
	preimage, err := CanonicalRoomSigningPreimage(pairID, msg)
	if err != nil {
		return "INVALID_MESSAGE_HASH", err.Error()
	}
	if keyLookup == nil {
		return "UNREGISTERED_KARIGAR_KEY", "key resolver not configured"
	}
	regKeys := keyLookup(karigarID)
	if len(regKeys) == 0 {
		return "UNREGISTERED_KARIGAR_KEY", "no registered public key for karigar"
	}
	requestedPub := strings.ToLower(strings.TrimSpace(msg.PublicKeyHex))
	for _, pubHex := range regKeys {
		if requestedPub != "" && !strings.EqualFold(pubHex, requestedPub) {
			continue
		}
		pubBytes, err := hex.DecodeString(pubHex)
		if err != nil {
			continue
		}
		if crypto.VerifyEd25519Strict(pubBytes, preimage, sigBytes) {
			return "", ""
		}
	}
	return "INVALID_SIGNATURE", "karigar Ed25519 signature verification failed"
}

func (h *Hub) Broadcast(pairID string, msg RoomMessage) {
	msg.PairID = pairID
	msg.ServerSentNs = time.Now().UnixNano()
	payload, err := json.Marshal(msg)
	if err != nil {
		return
	}

	h.mu.RLock()
	clients := h.rooms[pairID]
	for cl := range clients {
		select {
		case cl.send <- payload:
		default:
		}
	}
	h.mu.RUnlock()
}

func (h *Hub) ServePairRoom(w http.ResponseWriter, r *http.Request, pairID string) {
	h.mu.RLock()
	authFn := h.authFn
	keyLookup := h.keyLookup
	h.mu.RUnlock()

	if authFn == nil {
		http.Error(w, "unauthorized: room authorizer not configured", http.StatusUnauthorized)
		return
	}
	callerPersonID, karigarID, status, errMsg := authFn(r, pairID)
	if status != http.StatusOK || callerPersonID == "" {
		if status == 0 {
			status = http.StatusForbidden
		}
		http.Error(w, errMsg, status)
		return
	}

	conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{
		InsecureSkipVerify: true, // CORS handled at HTTP router layer
	})
	if err != nil {
		return
	}
	defer conn.CloseNow()

	cl := &clientConn{send: make(chan []byte, 32)}
	h.mu.Lock()
	if h.rooms[pairID] == nil {
		h.rooms[pairID] = make(map[*clientConn]struct{})
	}
	h.rooms[pairID][cl] = struct{}{}
	h.mu.Unlock()

	defer func() {
		h.mu.Lock()
		delete(h.rooms[pairID], cl)
		if len(h.rooms[pairID]) == 0 {
			delete(h.rooms, pairID)
		}
		h.mu.Unlock()
	}()

	ctx, cancel := context.WithCancel(r.Context())
	defer cancel()

	// Dedicated non-blocking writer goroutine for sub-millisecond fan-out
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case data := <-cl.send:
				writeCtx, wCancel := context.WithTimeout(ctx, 3*time.Second)
				_ = conn.Write(writeCtx, websocket.MessageText, data)
				wCancel()
			}
		}
	}()

	for {
		_, raw, err := conn.Read(ctx)
		if err != nil {
			return
		}
		var incoming RoomMessage
		if err := json.Unmarshal(raw, &incoming); err != nil {
			sendErrorFrame(cl, pairID, "", "MALFORMED_FRAME", "invalid JSON room frame")
			continue
		}

		// Synchronize state transitions across both Jeweller Counter & Karigar Phone frames
		switch incoming.Type {
		case "KARIGAR_SIGNED":
			if code, detail := h.verifyKarigarSignature(karigarID, pairID, incoming, keyLookup); code != "" {
				sendErrorFrame(cl, pairID, incoming.EventID, code, detail)
				continue
			}
			incoming.Type = "TWO_TICK_SEALED"
			incoming.Decision = "APPROVED"
		case "KARIGAR_REJECTED":
			incoming.Type = "COUNTER_REJECT_ALERT"
			incoming.Decision = "REJECTED"
		}
		h.Broadcast(pairID, incoming)
	}
}
