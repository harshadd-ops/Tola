package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"time"
)

// Tola Edge Sync Gateway & <15ms Dual-Sign WebSocket Relay (Expanded in Prompt 07).
func main() {
	addr := os.Getenv("GATEWAY_ADDR")
	if addr == "" {
		addr = ":8080"
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /v1/gateway/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"service": "tola-gateway-go",
			"ts":      time.Now().UTC().Format(time.RFC3339Nano),
		})
	})
	log.Printf("tola-gateway-go listening on %s", addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Fatal(err)
	}
}
