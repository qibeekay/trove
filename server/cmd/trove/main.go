package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"

	"trove-server/internal/api"
	"trove-server/internal/store"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	dbPath := os.Getenv("TROVE_DB_PATH")
	if dbPath == "" {
		dbPath = filepath.Join("data", "trove.db")
	}
	distDir := os.Getenv("TROVE_DIST_DIR")
	if distDir == "" {
		candidate := filepath.Join("..", "dist")
		if info, err := os.Stat(candidate); err == nil && info.IsDir() {
			distDir = candidate
		}
	}

	st, err := store.Open(dbPath)
	if err != nil {
		log.Fatalf("failed to open sqlite store: %v", err)
	}
	defer st.Close()

	srv := api.NewServer(st, distDir)
	log.Printf("Trove Go server listening on http://localhost:%s (db=%s, dist=%s)", port, dbPath, distDir)
	if err := http.ListenAndServe(":"+port, srv); err != nil {
		log.Fatalf("server stopped: %v", err)
	}
}
