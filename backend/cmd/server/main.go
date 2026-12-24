package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"

	authclient "github.com/leoldding/auth-middleware/client"
	authmiddleware "github.com/leoldding/auth-middleware/middleware"

	"github.com/leoldding/coffee/internal/awsclients"
	"github.com/leoldding/coffee/internal/config"
	"github.com/leoldding/coffee/internal/handlers"
	"github.com/leoldding/coffee/internal/middlewares"
)

func main() {
	clients, err := awsclients.New()
	if err != nil {
		log.Fatalf("failed to initialize AWS clients: %v", err)
	}

	// Fail fast at boot instead of hanging if SSM is unreachable.
	loadCtx, cancelLoad := context.WithTimeout(context.Background(), 10*time.Second)
	cfg, err := config.Load(loadCtx, clients.SSM)
	cancelLoad()
	if err != nil {
		log.Fatal(err)
	}

	authClient := authclient.NewAuthClient(cfg.AuthServiceURL)

	coffeeHandler := handlers.NewCoffeeHandler(
		clients,
		cfg.DynamoDBTable,
	)

	server := &http.Server{
		Addr:              ":8081",
		Handler:           newRouter(coffeeHandler, authClient, cfg.DevOrigin),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	// systemctl restart sends SIGTERM; let in-flight requests finish first.
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	drained := make(chan struct{})
	go func() {
		defer close(drained)
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := server.Shutdown(shutdownCtx); err != nil {
			log.Printf("graceful shutdown failed: %v", err)
		}
	}()

	log.Printf("coffee service starting on %s", server.Addr)
	if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatalf("server startup failed: %v", err)
	}
	// ListenAndServe returns as soon as Shutdown starts; wait for it to drain.
	<-drained
	log.Printf("coffee service stopped")
}

func newRouter(coffeeHandler *handlers.CoffeeHandler, authClient *authclient.AuthClient, devOrigin string) http.Handler {
	r := chi.NewRouter()

	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(authmiddleware.RequestID)

	r.Get("/api/v1/coffee/health", healthcheck)

	r.Route("/api/v1/coffee", func(r chi.Router) {
		r.Use(middlewares.CORS(devOrigin))

		r.Get("/status", coffeeHandler.GetStatus)

		r.With(authmiddleware.AuthCheck(authClient)).
			Post("/status", coffeeHandler.PutStatus)
	})

	return r
}

func healthcheck(w http.ResponseWriter, _ *http.Request) {
	w.Write([]byte("coffee service is healthy"))
}
