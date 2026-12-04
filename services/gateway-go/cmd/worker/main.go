package main

import (
	"context"
	"log"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/tech4bharat/tola/services/gateway-go/internal/store"
)

// Transactional Outbox Relay Worker (`cmd/worker/main.go`).
func main() {
	st := store.NewLedgerStore(nil, nil)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()
	log.Printf("tola-outbox-worker started")
	for {
		select {
		case <-ctx.Done():
			log.Printf("tola-outbox-worker shutting down cleanly")
			return
		case <-ticker.C:
			_ = st.DrainOutboxBatch(50)
		}
	}
}
