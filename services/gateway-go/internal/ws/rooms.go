package ws

import (
	"context"
	"encoding/json"
	"net/http"
	"sync"
	"time"

	"github.com/coder/websocket"
)

type RoomMessage struct {
	Type           string `json:"type"` // DRAFT_PROPOSED | KARIGAR_SIGNED | KARIGAR_REJECTED | TWO_TICK_SEALED | COUNTER_REJECT_ALERT
	PairID         string `json:"pair_id"`
	EventID        string `json:"event_id,omitempty"`
	WeightMg       int64  `json:"weight_mg,omitempty"`
	FinenessPpt    int    `json:"fineness_ppt,omitempty"`
	Role           string `json:"role,omitempty"`
	Decision       string `json:"decision,omitempty"`
	RejectReason   string `json:"reject_reason,omitempty"`
	SignatureHex   string `json:"signature_hex,omitempty"`
	ServerSentNs   int64  `json:"server_sent_ns"`
}

type clientConn struct {
	send chan []byte
}

// Hub manages ultra-low-latency (<15 ms) per-pair WebSocket dual-signature rooms.
type Hub struct {
	mu    sync.RWMutex
	rooms map[string]map[*clientConn]struct{}
}

func NewHub() *Hub {
	return &Hub{
		rooms: make(map[string]map[*clientConn]struct{}),
	}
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
			continue
		}

		// Synchronize state transitions across both Jeweller Counter & Karigar Phone frames
		switch incoming.Type {
		case "KARIGAR_SIGNED":
			incoming.Type = "TWO_TICK_SEALED"
			incoming.Decision = "APPROVED"
		case "KARIGAR_REJECTED":
			incoming.Type = "COUNTER_REJECT_ALERT"
			incoming.Decision = "REJECTED"
		}
		h.Broadcast(pairID, incoming)
	}
}
