package api

import (
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"trove-server/internal/model"
	"trove-server/internal/og"
	"trove-server/internal/ratelimit"
	"trove-server/internal/spotify"
	"trove-server/internal/store"
)

type Server struct {
	store        *store.Store
	spotify      *spotify.Client
	claimLimiter *ratelimit.Limiter
	dropLimiter  *ratelimit.Limiter
	distDir      string
	mux          *http.ServeMux
}

func NewServer(st *store.Store, distDir string) *Server {
	s := &Server{
		store:        st,
		spotify:      spotify.NewClient(),
		claimLimiter: ratelimit.New(8, 10*time.Minute),
		dropLimiter:  ratelimit.New(20, 5*time.Minute),
		distDir:      distDir,
		mux:          http.NewServeMux(),
	}
	s.registerRoutes()
	return s
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	s.mux.ServeHTTP(w, r)
}

func (s *Server) registerRoutes() {
	s.mux.HandleFunc("GET /api/v1/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "service": "trove-go"})
	})

	s.mux.HandleFunc("GET /api/v1/handles/{handle}/check", s.handleCheck)
	s.mux.HandleFunc("POST /api/v1/spaces", s.handleClaimSpace)
	s.mux.HandleFunc("POST /api/v1/auth/login", s.handleLogin)
	s.mux.HandleFunc("GET /api/v1/spaces/{handle}", s.handleGetSpace)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/verify", s.handleVerifyOwner)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/demo-access", s.handleDemoAccess)
	s.mux.HandleFunc("PATCH /api/v1/spaces/{handle}", s.handleUpdateSpace)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/seed", s.handleSeedSpace)

	s.mux.HandleFunc("GET /api/v1/spaces/{handle}/inbox", s.handleGetInbox)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/messages", s.handleCreateMessage)
	s.mux.HandleFunc("PATCH /api/v1/spaces/{handle}/messages/{id}", s.handlePatchMessage)
	s.mux.HandleFunc("DELETE /api/v1/spaces/{handle}/messages/{id}", s.handleDeleteMessage)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/messages/{id}/report", s.handleReportMessage)

	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/playlists", s.handleCreatePlaylist)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/playlists/{id}/like", s.handleLikePlaylist)
	s.mux.HandleFunc("DELETE /api/v1/spaces/{handle}/playlists/{id}", s.handleDeletePlaylist)
	s.mux.HandleFunc("POST /api/v1/spaces/{handle}/playlists/{id}/report", s.handleReportPlaylist)

	s.mux.HandleFunc("GET /api/v1/spotify/oembed", s.handleSpotifyOEmbed)
	s.mux.HandleFunc("GET /api/v1/admin/stats", s.handleAdminStats)
	s.mux.HandleFunc("GET /sitemap.xml", s.handleSitemapXML)

	// Dynamic Open Graph PNG cards (distinct for message link vs mixtape link) & crawler meta preview
	s.mux.HandleFunc("GET /og/{handle}/mixtape.png", s.handleOGMixtapeImage)
	s.mux.HandleFunc("GET /og/{target}", s.handleOGImage)
	s.mux.HandleFunc("GET /api/v1/og/preview/{handle}", s.handleOGMetaJSON)

	// Static SPA + Server-injected Open Graph HTML per /:handle link
	s.mux.HandleFunc("GET /", s.handleSPAOrLinkPreview)
}

func (s *Server) handleCheck(w http.ResponseWriter, r *http.Request) {
	res := s.store.CheckHandle(r.PathValue("handle"))
	writeJSON(w, http.StatusOK, res)
}

func (s *Server) handleClaimSpace(w http.ResponseWriter, r *http.Request) {
	ip := ratelimit.ClientIP(r)
	if !s.claimLimiter.Allow("claim:" + ip) {
		writeError(w, http.StatusTooManyRequests, "Too many links claimed recently — please wait a few minutes.")
		return
	}
	var req model.ClaimRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid claim payload")
		return
	}
	res, err := s.store.ClaimSpace(req)
	if err != nil {
		if errors.Is(err, store.ErrHandleTaken) {
			writeError(w, http.StatusConflict, "That handle was just claimed — try another.")
			return
		}
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, res)
}

func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	ip := ratelimit.ClientIP(r)
	if !s.claimLimiter.Allow("login:" + ip) {
		writeError(w, http.StatusTooManyRequests, "Too many login attempts — please wait a minute.")
		return
	}
	var req model.LoginRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid login payload")
		return
	}
	res, err := s.store.LoginWithPassword(req.Handle, req.Password)
	if err != nil {
		if errors.Is(err, store.ErrUnauthorized) {
			writeError(w, http.StatusUnauthorized, "Wrong password — try again.")
			return
		}
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, res)
}

func (s *Server) handleGetSpace(w http.ResponseWriter, r *http.Request) {
	sp, err := s.store.GetSpacePublic(r.PathValue("handle"))
	if err != nil {
		writeError(w, http.StatusNotFound, "Link not claimed yet")
		return
	}
	writeJSON(w, http.StatusOK, sp)
}

func (s *Server) handleVerifyOwner(w http.ResponseWriter, r *http.Request) {
	handle := r.PathValue("handle")
	key := bearerToken(r)
	if key == "" {
		var body struct {
			Key string `json:"key"`
		}
		_ = decodeJSON(r, &body)
		key = body.Key
	}
	sp, err := s.store.VerifyOwner(handle, key)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Invalid recovery key for this link")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"space": sp, "ownerKey": key})
}

func (s *Server) handleDemoAccess(w http.ResponseWriter, r *http.Request) {
	handle := r.PathValue("handle")
	key, ok := s.store.GetDemoKey(handle)
	if !ok {
		writeError(w, http.StatusForbidden, "Not a demo profile")
		return
	}
	sp, err := s.store.VerifyOwner(handle, key)
	if err != nil {
		writeError(w, http.StatusNotFound, "Demo profile unavailable")
		return
	}
	writeJSON(w, http.StatusOK, model.ClaimResponse{
		Space:        sp,
		OwnerKey:     key,
		RecoveryPath: "/recover?handle=" + sp.Handle + "&key=" + key,
	})
}

func (s *Server) requireOwner(w http.ResponseWriter, r *http.Request) (string, bool) {
	handle := model.SanitizeHandle(r.PathValue("handle"))
	key := bearerToken(r)
	if _, err := s.store.VerifyOwner(handle, key); err != nil {
		writeError(w, http.StatusUnauthorized, "Owner private key required")
		return "", false
	}
	return handle, true
}

func (s *Server) handleUpdateSpace(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	var req model.UpdateSpaceRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid update payload")
		return
	}
	sp, err := s.store.UpdateSpace(handle, req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, sp)
}

func (s *Server) handleSeedSpace(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	if err := s.store.SeedSampleForOwner(handle); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	inbox, err := s.store.GetInbox(handle)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, inbox)
}

func (s *Server) handleGetInbox(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	inbox, err := s.store.GetInbox(handle)
	if err != nil {
		writeError(w, http.StatusNotFound, "Inbox not found")
		return
	}
	writeJSON(w, http.StatusOK, inbox)
}

func (s *Server) handleCreateMessage(w http.ResponseWriter, r *http.Request) {
	ip := ratelimit.ClientIP(r)
	handle := model.SanitizeHandle(r.PathValue("handle"))
	if !s.dropLimiter.Allow("msg:" + ip + ":" + handle) {
		writeError(w, http.StatusTooManyRequests, "Slow down — you’ve sent several notes in a row.")
		return
	}
	var req model.CreateMessageRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid message payload")
		return
	}
	msg, err := s.store.CreateMessage(handle, req, ip)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			writeError(w, http.StatusNotFound, "Link not found")
			return
		}
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, msg)
}

func (s *Server) handlePatchMessage(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	var req model.PatchMessageRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid patch payload")
		return
	}
	if err := s.store.PatchMessage(handle, r.PathValue("id"), req); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleDeleteMessage(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	if err := s.store.DeleteMessage(handle, r.PathValue("id")); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleReportMessage(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	var req model.ReportRequest
	_ = decodeJSON(r, &req)
	if err := s.store.ReportMessage(handle, r.PathValue("id"), req.Reason); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleCreatePlaylist(w http.ResponseWriter, r *http.Request) {
	ip := ratelimit.ClientIP(r)
	handle := model.SanitizeHandle(r.PathValue("handle"))
	if !s.dropLimiter.Allow("pl:" + ip + ":" + handle) {
		writeError(w, http.StatusTooManyRequests, "Slow down — too many playlist drops right now.")
		return
	}
	var req model.CreatePlaylistRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "Invalid playlist payload")
		return
	}
	if req.Title == "" || req.ThumbnailURL == "" {
		if meta, ok := s.spotify.Resolve(r.Context(), req.SpotifyURL); ok {
			if strings.TrimSpace(req.Title) == "" && meta.Title != "" {
				req.Title = meta.Title
			}
			if req.ThumbnailURL == "" && meta.ThumbnailURL != "" {
				req.ThumbnailURL = meta.ThumbnailURL
			}
		}
	}
	pl, err := s.store.CreatePlaylist(handle, req, ip)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			writeError(w, http.StatusNotFound, "Link not found")
			return
		}
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, pl)
}

func (s *Server) handleLikePlaylist(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	if err := s.store.LikePlaylist(handle, r.PathValue("id")); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleDeletePlaylist(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	if err := s.store.DeletePlaylist(handle, r.PathValue("id")); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleReportPlaylist(w http.ResponseWriter, r *http.Request) {
	handle, ok := s.requireOwner(w, r)
	if !ok {
		return
	}
	var req model.ReportRequest
	_ = decodeJSON(r, &req)
	if err := s.store.ReportPlaylist(handle, r.PathValue("id"), req.Reason); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (s *Server) handleSpotifyOEmbed(w http.ResponseWriter, r *http.Request) {
	rawURL := r.URL.Query().Get("url")
	meta, ok := s.spotify.Resolve(r.Context(), rawURL)
	if !ok {
		writeError(w, http.StatusBadRequest, "Unrecognized Spotify link")
		return
	}
	writeJSON(w, http.StatusOK, meta)
}

func (s *Server) handleAdminStats(w http.ResponseWriter, r *http.Request) {
	expected := strings.TrimSpace(os.Getenv("ADMIN_SECRET"))
	if expected == "" {
		writeError(w, http.StatusServiceUnavailable, "ADMIN_SECRET is not configured yet. Add ADMIN_SECRET to your .env or Vercel Environment Variables.")
		return
	}
	ip := ratelimit.ClientIP(r)
	token := bearerToken(r)
	if token == "" {
		writeError(w, http.StatusUnauthorized, "Admin secret required")
		return
	}
	if len(token) != len(expected) || subtle.ConstantTimeCompare([]byte(token), []byte(expected)) != 1 {
		if !s.claimLimiter.Allow("admin:" + ip) {
			writeError(w, http.StatusTooManyRequests, "Too many failed admin attempts — wait 10 minutes.")
			return
		}
		writeError(w, http.StatusUnauthorized, "Invalid admin secret")
		return
	}
	stats, err := s.store.GetAdminStats()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Could not load admin stats")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, stats)
}

func (s *Server) handleSitemapXML(w http.ResponseWriter, r *http.Request) {
	origin := strings.TrimSuffix(strings.TrimSpace(os.Getenv("PUBLIC_SITE_URL")), "/")
	if origin == "" {
		origin = requestOrigin(r)
	}
	today := time.Now().UTC().Format("2006-01-02")
	var b strings.Builder
	b.WriteString(`<?xml version="1.0" encoding="UTF-8"?>` + "\n")
	b.WriteString(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` + "\n")
	writeURL := func(loc, priority, freq string) {
		b.WriteString(fmt.Sprintf("  <url><loc>%s</loc><lastmod>%s</lastmod><changefreq>%s</changefreq><priority>%s</priority></url>\n", loc, today, freq, priority))
	}
	writeURL(origin+"/", "1.0", "daily")
	writeURL(origin+"/claim", "0.9", "weekly")
	for _, h := range s.store.ListSitemapHandles(100) {
		writeURL(origin+"/"+h, "0.7", "weekly")
		writeURL(origin+"/"+h+"/mixtape", "0.6", "weekly")
	}
	b.WriteString(`</urlset>`)
	w.Header().Set("Content-Type", "application/xml; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(b.String()))
}

func (s *Server) handleOGMixtapeImage(w http.ResponseWriter, r *http.Request) {
	handle := r.PathValue("handle")
	origin := requestOrigin(r)

	var spacePtr *model.SpacePublic
	if handle != "" && handle != "default" {
		if sp, err := s.store.GetSpacePublic(handle); err == nil {
			spacePtr = &sp
		}
	}

	pngBytes, err := og.RenderSpacePNG(spacePtr, origin, "mixtape")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Failed to render mixtape OG card")
		return
	}
	w.Header().Set("Content-Type", "image/png")
	w.Header().Set("Cache-Control", "public, max-age=60")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(pngBytes)
}

func (s *Server) handleOGImage(w http.ResponseWriter, r *http.Request) {
	target := strings.TrimSuffix(r.PathValue("target"), ".png")
	origin := requestOrigin(r)
	linkKind := r.URL.Query().Get("kind")
	if linkKind != "mixtape" {
		linkKind = "message"
	}

	var spacePtr *model.SpacePublic
	if target != "" && target != "default" {
		if sp, err := s.store.GetSpacePublic(target); err == nil {
			if override := model.ThemeID(r.URL.Query().Get("theme")); model.ValidTheme(override) {
				sp.Theme = override
			}
			spacePtr = &sp
		}
	}

	pngBytes, err := og.RenderSpacePNG(spacePtr, origin, linkKind)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Failed to render OG card")
		return
	}
	w.Header().Set("Content-Type", "image/png")
	w.Header().Set("Cache-Control", "public, max-age=60")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(pngBytes)
}

func (s *Server) handleOGMetaJSON(w http.ResponseWriter, r *http.Request) {
	handle := model.SanitizeHandle(r.PathValue("handle"))
	origin := requestOrigin(r)
	sp, err := s.store.GetSpacePublic(handle)
	if err != nil {
		writeError(w, http.StatusNotFound, "Link not found")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"title":       "Leave an honest note or playlist for " + sp.DisplayName + " — Trove",
		"description": "Talk am with full chest, drop a small clue, hide face, or recommend a Spotify playlist for " + sp.DisplayName + ".",
		"image":       origin + "/og/" + sp.Handle + ".png?theme=" + string(sp.Theme),
		"url":         origin + "/" + sp.Handle,
		"card":        "summary_large_image",
	})
}

func (s *Server) handleSPAOrLinkPreview(w http.ResponseWriter, r *http.Request) {
	cleanPath := filepath.Clean(strings.TrimPrefix(r.URL.Path, "/"))
	if s.distDir != "" && cleanPath != "." && cleanPath != "" {
		candidate := filepath.Join(s.distDir, cleanPath)
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			http.ServeFile(w, r, candidate)
			return
		}
	}

	baseHTML := fallbackCrawlerHTML
	if s.distDir != "" {
		if raw, err := os.ReadFile(filepath.Join(s.distDir, "index.html")); err == nil {
			baseHTML = string(raw)
		}
	}

	var spacePtr *model.SpacePublic
	linkKind := "message"
	segments := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
	if len(segments) >= 1 && segments[0] != "" && !model.ReservedHandles[strings.ToLower(segments[0])] {
		if sp, err := s.store.GetSpacePublic(segments[0]); err == nil {
			spacePtr = &sp
		}
		if len(segments) >= 2 && strings.EqualFold(segments[1], "mixtape") {
			linkKind = "mixtape"
		}
	}

	rendered := og.InjectMetaHTML(baseHTML, spacePtr, requestOrigin(r), linkKind)
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte(rendered))
}

const fallbackCrawlerHTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
  </head>
  <body><div id="root">Trove API &amp; Link Preview Server</div></body>
</html>`

func requestOrigin(r *http.Request) string {
	scheme := "http"
	if r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https") {
		scheme = "https"
	}
	host := r.Host
	if host == "" {
		host = "localhost:8080"
	}
	return scheme + "://" + host
}

func bearerToken(r *http.Request) string {
	auth := strings.TrimSpace(r.Header.Get("Authorization"))
	if strings.HasPrefix(strings.ToLower(auth), "bearer ") {
		return strings.TrimSpace(auth[7:])
	}
	return ""
}

func decodeJSON(r *http.Request, dst any) error {
	defer r.Body.Close()
	dec := json.NewDecoder(http.MaxBytesReader(nil, r.Body, 1<<20))
	return dec.Decode(dst)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}
