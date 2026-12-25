package main

import (
	"bufio"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"trove-server/internal/api"
	"trove-server/internal/store"
)

func loadDotEnv(candidates ...string) {
	for _, p := range candidates {
		f, err := os.Open(p)
		if err != nil {
			continue
		}
		sc := bufio.NewScanner(f)
		for sc.Scan() {
			line := strings.TrimSpace(sc.Text())
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			idx := strings.IndexByte(line, '=')
			if idx <= 0 {
				continue
			}
			key := strings.TrimSpace(line[:idx])
			val := strings.Trim(strings.TrimSpace(line[idx+1:]), `"'`)
			if key != "" && os.Getenv(key) == "" {
				_ = os.Setenv(key, val)
			}
		}
		_ = f.Close()
	}
}

func main() {
	loadDotEnv(".env", filepath.Join("..", ".env"))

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
