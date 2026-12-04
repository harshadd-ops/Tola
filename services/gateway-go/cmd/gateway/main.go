package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/tech4bharat/tola/services/gateway-go/internal/server"
	"github.com/tech4bharat/tola/services/gateway-go/internal/store"
	"github.com/tech4bharat/tola/services/gateway-go/internal/ws"
)

func main() {
	addr := os.Getenv("GATEWAY_ADDR")
	if addr == "" {
		addr = ":8080"
	}
	aiUpstream := os.Getenv("AI_ADK_UPSTREAM")
	if aiUpstream == "" {
		aiUpstream = "http://127.0.0.1:8000"
	}

	var pgPool *pgxpool.Pool
	if dbURL := os.Getenv("DATABASE_URL"); dbURL != "" {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		if pool, err := pgxpool.New(ctx, dbURL); err == nil {
			if pingErr := pool.Ping(ctx); pingErr == nil {
				pgPool = pool
				log.Printf("tola-gateway-go connected to PostgreSQL 16 pool")
			}
		}
		cancel()
	}

	st := store.NewLedgerStore(pgPool, nil)
	hub := ws.NewHub()
	gw := server.NewGatewayServer(st, hub, aiUpstream)

	srv := &http.Server{
		Addr:              addr,
		Handler:           gw.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("tola-gateway-go listening on %s (AI_ADK_UPSTREAM=%s)", addr, aiUpstream)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatal(err)
	}
}
