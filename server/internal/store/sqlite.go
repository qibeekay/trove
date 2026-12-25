package store

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite"
	"trove-server/internal/model"
)

var (
	ErrNotFound     = errors.New("not found")
	ErrUnauthorized = errors.New("unauthorized")
	ErrHandleTaken  = errors.New("handle already claimed")
)

// DemoOwnerKeys lets visitors one-click preview demo owner inboxes in the UI.
var DemoOwnerKeys = map[string]string{
	"mara":   "demo-key-mara-trove",
	"amara":  "demo-key-amara-trove",
	"gerald": "demo-key-gerald-trove",
	"devon":  "demo-key-devon-trove",
}

type Store struct {
	db *sql.DB
}

func Open(dbPath string) (*Store, error) {
	if err := os.MkdirAll(filepath.Dir(dbPath), 0o755); err != nil {
		return nil, err
	}
	dsn := fmt.Sprintf("file:%s?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_pragma=foreign_keys(ON)", filepath.ToSlash(dbPath))
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	s := &Store{db: db}
	if err := s.migrate(); err != nil {
		_ = db.Close()
		return nil, err
	}
	if err := s.seedDemos(); err != nil {
		_ = db.Close()
		return nil, err
	}
	return s, nil
}

func (s *Store) Close() error {
	return s.db.Close()
}

func (s *Store) migrate() error {
	schema := `
CREATE TABLE IF NOT EXISTS spaces (
	handle TEXT PRIMARY KEY,
	display_name TEXT NOT NULL,
	theme TEXT NOT NULL DEFAULT 'lanterns',
	owner_key_hash TEXT NOT NULL,
	password_hash TEXT NOT NULL DEFAULT '',
	email TEXT NOT NULL DEFAULT '',
	signed_only INTEGER NOT NULL DEFAULT 0,
	is_demo INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
	token_hash TEXT PRIMARY KEY,
	handle TEXT NOT NULL,
	created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_handle ON sessions(handle);

CREATE TABLE IF NOT EXISTS messages (
	id TEXT PRIMARY KEY,
	handle TEXT NOT NULL REFERENCES spaces(handle) ON DELETE CASCADE,
	kind TEXT NOT NULL,
	body TEXT NOT NULL,
	sender_mode TEXT NOT NULL,
	sender_name TEXT NOT NULL DEFAULT '',
	clue_prompt TEXT NOT NULL DEFAULT '',
	clue_text TEXT NOT NULL DEFAULT '',
	variant INTEGER NOT NULL DEFAULT 1,
	doodle TEXT NOT NULL DEFAULT 'arc',
	song_title TEXT NOT NULL DEFAULT '',
	opened INTEGER NOT NULL DEFAULT 0,
	clue_revealed INTEGER NOT NULL DEFAULT 0,
	kept_close INTEGER NOT NULL DEFAULT 0,
	pinned INTEGER NOT NULL DEFAULT 0,
	archived INTEGER NOT NULL DEFAULT 0,
	reported INTEGER NOT NULL DEFAULT 0,
	report_reason TEXT NOT NULL DEFAULT '',
	reactions INTEGER NOT NULL DEFAULT 0,
	ip_hash TEXT NOT NULL DEFAULT '',
	created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_handle ON messages(handle, created_at DESC);

CREATE TABLE IF NOT EXISTS playlists (
	id TEXT PRIMARY KEY,
	handle TEXT NOT NULL REFERENCES spaces(handle) ON DELETE CASCADE,
	title TEXT NOT NULL,
	spotify_url TEXT NOT NULL,
	spotify_kind TEXT NOT NULL,
	spotify_id TEXT NOT NULL,
	embed_url TEXT NOT NULL,
	thumbnail_url TEXT NOT NULL DEFAULT '',
	note TEXT NOT NULL,
	vibe TEXT NOT NULL,
	track_count INTEGER NOT NULL DEFAULT 10,
	sender_mode TEXT NOT NULL,
	sender_name TEXT NOT NULL DEFAULT '',
	clue_text TEXT NOT NULL DEFAULT '',
	variant INTEGER NOT NULL DEFAULT 1,
	likes INTEGER NOT NULL DEFAULT 1,
	reported INTEGER NOT NULL DEFAULT 0,
	report_reason TEXT NOT NULL DEFAULT '',
	ip_hash TEXT NOT NULL DEFAULT '',
	created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_playlists_handle ON playlists(handle, created_at DESC);
`
	_, err := s.db.Exec(schema)
	if err != nil {
		return err
	}
	// Backfill password_hash column on existing SQLite DBs created before password login was added
	_, _ = s.db.Exec(`ALTER TABLE spaces ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''`)
	return nil
}

func hashPassword(password string) string {
	salt := randomHex(12)
	sum := sha256.Sum256([]byte(salt + ":" + password))
	return salt + "$" + hex.EncodeToString(sum[:])
}

func verifyPasswordHash(stored, password string) bool {
	parts := strings.SplitN(stored, "$", 2)
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return false
	}
	sum := sha256.Sum256([]byte(parts[0] + ":" + password))
	return hex.EncodeToString(sum[:]) == parts[1]
}

func hashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

func randomHex(nBytes int) string {
	buf := make([]byte, nBytes)
	_, _ = rand.Read(buf)
	return hex.EncodeToString(buf)
}

func formatDisplayName(handle string) string {
	parts := strings.FieldsFunc(handle, func(r rune) bool { return r == '-' || r == '_' })
	if len(parts) == 0 {
		return "Friend"
	}
	for i, p := range parts {
		if len(p) > 0 {
			parts[i] = strings.ToUpper(p[:1]) + p[1:]
		}
	}
	return strings.Join(parts, " ")
}

func (s *Store) CheckHandle(raw string) model.HandleCheckResponse {
	h := model.SanitizeHandle(raw)
	if len(h) < model.MinHandleChars {
		return model.HandleCheckResponse{Handle: h, Status: "short", Suggestions: []string{}}
	}
	if model.ReservedHandles[h] {
		return model.HandleCheckResponse{
			Handle:      h,
			Status:      "reserved",
			Suggestions: s.suggestHandles(h),
		}
	}
	var isDemo int
	err := s.db.QueryRow(`SELECT is_demo FROM spaces WHERE handle = ?`, h).Scan(&isDemo)
	if errors.Is(err, sql.ErrNoRows) {
		return model.HandleCheckResponse{Handle: h, Status: "free", Suggestions: []string{}}
	}
	return model.HandleCheckResponse{
		Handle:      h,
		Status:      "taken",
		IsDemo:      isDemo == 1,
		Suggestions: s.suggestHandles(h),
	}
}

func (s *Store) suggestHandles(base string) []string {
	candidates := []string{
		base + "-box",
		"hey" + base,
		base + "-sky",
		base + "-trove",
		"real-" + base,
	}
	out := make([]string, 0, 3)
	for _, c := range candidates {
		c = model.SanitizeHandle(c)
		if len(c) < model.MinHandleChars || model.ReservedHandles[c] {
			continue
		}
		var exists int
		if err := s.db.QueryRow(`SELECT 1 FROM spaces WHERE handle = ?`, c).Scan(&exists); errors.Is(err, sql.ErrNoRows) {
			out = append(out, c)
			if len(out) == 3 {
				break
			}
		}
	}
	return out
}

func (s *Store) ClaimSpace(req model.ClaimRequest) (model.ClaimResponse, error) {
	handle := model.SanitizeHandle(req.Handle)
	if len(handle) < model.MinHandleChars {
		return model.ClaimResponse{}, errors.New("handle must be at least 3 characters")
	}
	if model.ReservedHandles[handle] {
		return model.ClaimResponse{}, ErrHandleTaken
	}
	theme := req.Theme
	if !model.ValidTheme(theme) {
		theme = model.ThemeLanterns
	}
	displayName := strings.TrimSpace(req.DisplayName)
	if displayName == "" {
		displayName = formatDisplayName(handle)
	}
	if len([]rune(displayName)) > model.MaxDisplayNameChars {
		displayName = string([]rune(displayName)[:model.MaxDisplayNameChars])
	}
	email := strings.TrimSpace(req.Email)
	rawPass := strings.TrimSpace(req.Password)
	passwordHash := ""
	if rawPass != "" {
		if len([]rune(rawPass)) < 4 {
			return model.ClaimResponse{}, errors.New("password must be at least 4 characters")
		}
		passwordHash = hashPassword(rawPass)
	}

	ownerKey := "trv_" + randomHex(20)
	now := time.Now().UnixMilli()

	_, err := s.db.Exec(
		`INSERT INTO spaces (handle, display_name, theme, owner_key_hash, password_hash, email, signed_only, is_demo, created_at)
		 VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?)`,
		handle, displayName, string(theme), hashToken(ownerKey), passwordHash, email, now,
	)
	if err != nil {
		return model.ClaimResponse{}, ErrHandleTaken
	}

	space, err := s.GetSpaceOwner(handle)
	if err != nil {
		return model.ClaimResponse{}, err
	}
	return model.ClaimResponse{
		Space:        space,
		OwnerKey:     ownerKey,
		RecoveryPath: fmt.Sprintf("/recover?handle=%s&key=%s", handle, ownerKey),
	}, nil
}

func (s *Store) VerifyOwner(handle, ownerKey string) (model.SpaceOwner, error) {
	h := model.SanitizeHandle(handle)
	if h == "" || ownerKey == "" {
		return model.SpaceOwner{}, ErrUnauthorized
	}
	var storedHash string
	err := s.db.QueryRow(`SELECT owner_key_hash FROM spaces WHERE handle = ?`, h).Scan(&storedHash)
	if errors.Is(err, sql.ErrNoRows) {
		return model.SpaceOwner{}, ErrNotFound
	}
	if err != nil {
		return model.SpaceOwner{}, err
	}
	tokenHash := hashToken(ownerKey)
	if storedHash != tokenHash {
		var sessExists int
		sessErr := s.db.QueryRow(
			`SELECT 1 FROM sessions WHERE token_hash = ? AND handle = ?`,
			tokenHash, h,
		).Scan(&sessExists)
		if sessErr != nil {
			return model.SpaceOwner{}, ErrUnauthorized
		}
	}
	return s.GetSpaceOwner(h)
}

func (s *Store) LoginWithPassword(rawHandle, rawPassword string) (model.ClaimResponse, error) {
	h := model.SanitizeHandle(rawHandle)
	pass := strings.TrimSpace(rawPassword)
	if h == "" || pass == "" {
		return model.ClaimResponse{}, errors.New("enter both your username and password")
	}
	var passwordHash string
	err := s.db.QueryRow(`SELECT password_hash FROM spaces WHERE handle = ?`, h).Scan(&passwordHash)
	if errors.Is(err, sql.ErrNoRows) {
		return model.ClaimResponse{}, errors.New("username not found — check spelling or claim it first")
	}
	if err != nil {
		return model.ClaimResponse{}, err
	}
	if passwordHash == "" {
		return model.ClaimResponse{}, errors.New("this link was opened without a password — use your private recovery link instead")
	}
	if !verifyPasswordHash(passwordHash, pass) {
		return model.ClaimResponse{}, ErrUnauthorized
	}
	sessionKey := "trv_s_" + randomHex(20)
	_, err = s.db.Exec(
		`INSERT INTO sessions (token_hash, handle, created_at) VALUES (?, ?, ?)`,
		hashToken(sessionKey), h, time.Now().UnixMilli(),
	)
	if err != nil {
		return model.ClaimResponse{}, err
	}
	space, err := s.GetSpaceOwner(h)
	if err != nil {
		return model.ClaimResponse{}, err
	}
	return model.ClaimResponse{
		Space:        space,
		OwnerKey:     sessionKey,
		RecoveryPath: fmt.Sprintf("/recover?handle=%s&key=%s", h, sessionKey),
	}, nil
}

func (s *Store) GetDemoKey(handle string) (string, bool) {
	h := model.SanitizeHandle(handle)
	k, ok := DemoOwnerKeys[h]
	return k, ok
}

func (s *Store) GetSpacePublic(rawHandle string) (model.SpacePublic, error) {
	h := model.SanitizeHandle(rawHandle)
	var sp model.SpacePublic
	var theme string
	var signedOnly, isDemo int
	err := s.db.QueryRow(
		`SELECT handle, display_name, theme, signed_only, is_demo, created_at FROM spaces WHERE handle = ?`, h,
	).Scan(&sp.Handle, &sp.DisplayName, &theme, &signedOnly, &isDemo, &sp.CreatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return model.SpacePublic{}, ErrNotFound
	}
	if err != nil {
		return model.SpacePublic{}, err
	}
	sp.Theme = model.ThemeID(theme)
	sp.SignedOnly = signedOnly == 1
	sp.IsDemo = isDemo == 1
	sp.Activity, _ = s.countActivity(h)
	return sp, nil
}

func (s *Store) GetSpaceOwner(rawHandle string) (model.SpaceOwner, error) {
	pub, err := s.GetSpacePublic(rawHandle)
	if err != nil {
		return model.SpaceOwner{}, err
	}
	var email, passwordHash string
	_ = s.db.QueryRow(`SELECT email, password_hash FROM spaces WHERE handle = ?`, pub.Handle).Scan(&email, &passwordHash)
	return model.SpaceOwner{
		SpacePublic: pub,
		Email:       email,
		HasEmail:    email != "",
		HasPassword: passwordHash != "",
	}, nil
}

func (s *Store) countActivity(handle string) (model.Activity, error) {
	var act model.Activity
	rows, err := s.db.Query(`SELECT kind, opened FROM messages WHERE handle = ? AND archived = 0 AND reported = 0`, handle)
	if err != nil {
		return act, err
	}
	defer rows.Close()
	for rows.Next() {
		var kind string
		var opened int
		if err := rows.Scan(&kind, &opened); err == nil {
			act.Total++
			if opened == 0 {
				act.Unopened++
			}
			switch kind {
			case "memory":
				act.Memories++
			case "wish":
				act.Wishes++
			default:
				act.Notes++
			}
		}
	}
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM playlists WHERE handle = ? AND reported = 0`, handle).Scan(&act.Playlists)
	return act, nil
}

func (s *Store) UpdateSpace(handle string, req model.UpdateSpaceRequest) (model.SpaceOwner, error) {
	h := model.SanitizeHandle(handle)
	if req.DisplayName != nil {
		dn := strings.TrimSpace(*req.DisplayName)
		if dn == "" {
			dn = formatDisplayName(h)
		}
		if len([]rune(dn)) > model.MaxDisplayNameChars {
			dn = string([]rune(dn)[:model.MaxDisplayNameChars])
		}
		_, _ = s.db.Exec(`UPDATE spaces SET display_name = ? WHERE handle = ?`, dn, h)
	}
	if req.Theme != nil && model.ValidTheme(*req.Theme) {
		_, _ = s.db.Exec(`UPDATE spaces SET theme = ? WHERE handle = ?`, string(*req.Theme), h)
	}
	if req.SignedOnly != nil {
		v := 0
		if *req.SignedOnly {
			v = 1
		}
		_, _ = s.db.Exec(`UPDATE spaces SET signed_only = ? WHERE handle = ?`, v, h)
	}
	if req.Email != nil {
		_, _ = s.db.Exec(`UPDATE spaces SET email = ? WHERE handle = ?`, strings.TrimSpace(*req.Email), h)
	}
	if req.Password != nil {
		pw := strings.TrimSpace(*req.Password)
		if len([]rune(pw)) >= 4 {
			_, _ = s.db.Exec(`UPDATE spaces SET password_hash = ? WHERE handle = ?`, hashPassword(pw), h)
		}
	}
	return s.GetSpaceOwner(h)
}

func (s *Store) CreateMessage(handle string, req model.CreateMessageRequest, clientIP string) (model.Message, error) {
	sp, err := s.GetSpacePublic(handle)
	if err != nil {
		return model.Message{}, err
	}
	if err := req.Validate(sp.SignedOnly); err != nil {
		return model.Message{}, err
	}
	doodle := req.Doodle
	if doodle == "" {
		doodle = "arc"
	}
	msg := model.Message{
		ID:         "msg_" + randomHex(8),
		Handle:     sp.Handle,
		Kind:       req.Kind,
		Body:       req.Body,
		SenderMode: req.SenderMode,
		SenderName: req.SenderName,
		CluePrompt: req.CluePrompt,
		ClueText:   req.ClueText,
		Variant:    req.Variant,
		Doodle:     doodle,
		SongTitle:  req.SongTitle,
		Reactions:  1,
		CreatedAt:  time.Now().UnixMilli(),
	}
	_, err = s.db.Exec(
		`INSERT INTO messages (
			id, handle, kind, body, sender_mode, sender_name, clue_prompt, clue_text,
			variant, doodle, song_title, opened, clue_revealed, kept_close, pinned,
			archived, reported, reactions, ip_hash, created_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 1, ?, ?)`,
		msg.ID, msg.Handle, msg.Kind, msg.Body, msg.SenderMode, msg.SenderName,
		msg.CluePrompt, msg.ClueText, msg.Variant, msg.Doodle, msg.SongTitle,
		hashToken(clientIP)[:16], msg.CreatedAt,
	)
	return msg, err
}

func (s *Store) CreatePlaylist(handle string, req model.CreatePlaylistRequest, clientIP string) (model.PlaylistDrop, error) {
	sp, err := s.GetSpacePublic(handle)
	if err != nil {
		return model.PlaylistDrop{}, err
	}
	kind, sid, canonical, embed, err := req.Validate()
	if err != nil {
		return model.PlaylistDrop{}, err
	}
	pl := model.PlaylistDrop{
		ID:           "pl_" + randomHex(8),
		Handle:       sp.Handle,
		Title:        req.Title,
		SpotifyURL:   canonical,
		SpotifyKind:  kind,
		SpotifyID:    sid,
		EmbedURL:     embed,
		ThumbnailURL: strings.TrimSpace(req.ThumbnailURL),
		Note:         req.Note,
		Vibe:         req.Vibe,
		TrackCount:   req.TrackCount,
		SenderMode:   req.SenderMode,
		SenderName:   req.SenderName,
		ClueText:     req.ClueText,
		Variant:      req.Variant,
		Likes:        1,
		CreatedAt:    time.Now().UnixMilli(),
	}
	_, err = s.db.Exec(
		`INSERT INTO playlists (
			id, handle, title, spotify_url, spotify_kind, spotify_id, embed_url, thumbnail_url,
			note, vibe, track_count, sender_mode, sender_name, clue_text, variant, likes,
			reported, ip_hash, created_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)`,
		pl.ID, pl.Handle, pl.Title, pl.SpotifyURL, pl.SpotifyKind, pl.SpotifyID, pl.EmbedURL,
		pl.ThumbnailURL, pl.Note, pl.Vibe, pl.TrackCount, pl.SenderMode, pl.SenderName,
		pl.ClueText, pl.Variant, hashToken(clientIP)[:16], pl.CreatedAt,
	)
	return pl, err
}

func (s *Store) GetInbox(handle string) (model.InboxResponse, error) {
	owner, err := s.GetSpaceOwner(handle)
	if err != nil {
		return model.InboxResponse{}, err
	}
	msgs, err := s.queryMessages(owner.Handle, false)
	if err != nil {
		return model.InboxResponse{}, err
	}
	archived, err := s.queryMessages(owner.Handle, true)
	if err != nil {
		return model.InboxResponse{}, err
	}
	playlists, err := s.queryPlaylists(owner.Handle)
	if err != nil {
		return model.InboxResponse{}, err
	}
	return model.InboxResponse{
		Space:     owner,
		Messages:  msgs,
		Archived:  archived,
		Playlists: playlists,
	}, nil
}

func (s *Store) queryMessages(handle string, archivedOnly bool) ([]model.Message, error) {
	archFlag := 0
	if archivedOnly {
		archFlag = 1
	}
	rows, err := s.db.Query(
		`SELECT id, handle, kind, body, sender_mode, sender_name, clue_prompt, clue_text,
		        variant, doodle, song_title, opened, clue_revealed, kept_close, pinned,
		        archived, reactions, created_at
		   FROM messages
		  WHERE handle = ? AND archived = ? AND reported = 0
		  ORDER BY pinned DESC, created_at DESC`,
		handle, archFlag,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.Message, 0)
	for rows.Next() {
		var m model.Message
		var opened, clueRev, kept, pinned, archived int
		if err := rows.Scan(
			&m.ID, &m.Handle, &m.Kind, &m.Body, &m.SenderMode, &m.SenderName,
			&m.CluePrompt, &m.ClueText, &m.Variant, &m.Doodle, &m.SongTitle,
			&opened, &clueRev, &kept, &pinned, &archived, &m.Reactions, &m.CreatedAt,
		); err != nil {
			return nil, err
		}
		m.Opened = opened == 1
		m.ClueRevealed = clueRev == 1
		m.KeptClose = kept == 1
		m.Pinned = pinned == 1
		m.Archived = archived == 1
		out = append(out, m)
	}
	return out, nil
}

func (s *Store) queryPlaylists(handle string) ([]model.PlaylistDrop, error) {
	rows, err := s.db.Query(
		`SELECT id, handle, title, spotify_url, spotify_kind, spotify_id, embed_url, thumbnail_url,
		        note, vibe, track_count, sender_mode, sender_name, clue_text, variant, likes, created_at
		   FROM playlists
		  WHERE handle = ? AND reported = 0
		  ORDER BY created_at DESC`,
		handle,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]model.PlaylistDrop, 0)
	for rows.Next() {
		var p model.PlaylistDrop
		if err := rows.Scan(
			&p.ID, &p.Handle, &p.Title, &p.SpotifyURL, &p.SpotifyKind, &p.SpotifyID,
			&p.EmbedURL, &p.ThumbnailURL, &p.Note, &p.Vibe, &p.TrackCount,
			&p.SenderMode, &p.SenderName, &p.ClueText, &p.Variant, &p.Likes, &p.CreatedAt,
		); err != nil {
			return nil, err
		}
		out = append(out, p)
	}
	return out, nil
}

func (s *Store) PatchMessage(handle, msgID string, req model.PatchMessageRequest) error {
	h := model.SanitizeHandle(handle)
	b2i := func(b bool) int {
		if b {
			return 1
		}
		return 0
	}
	if req.Opened != nil {
		_, _ = s.db.Exec(`UPDATE messages SET opened = ? WHERE id = ? AND handle = ?`, b2i(*req.Opened), msgID, h)
	}
	if req.ClueRevealed != nil {
		_, _ = s.db.Exec(`UPDATE messages SET clue_revealed = ? WHERE id = ? AND handle = ?`, b2i(*req.ClueRevealed), msgID, h)
	}
	if req.KeptClose != nil {
		_, _ = s.db.Exec(`UPDATE messages SET kept_close = ? WHERE id = ? AND handle = ?`, b2i(*req.KeptClose), msgID, h)
	}
	if req.Pinned != nil {
		_, _ = s.db.Exec(`UPDATE messages SET pinned = ? WHERE id = ? AND handle = ?`, b2i(*req.Pinned), msgID, h)
	}
	if req.Archived != nil {
		_, _ = s.db.Exec(`UPDATE messages SET archived = ? WHERE id = ? AND handle = ?`, b2i(*req.Archived), msgID, h)
	}
	if req.ReactDelta != 0 {
		_, _ = s.db.Exec(`UPDATE messages SET reactions = MAX(0, reactions + ?) WHERE id = ? AND handle = ?`, req.ReactDelta, msgID, h)
	}
	return nil
}

func (s *Store) DeleteMessage(handle, msgID string) error {
	_, err := s.db.Exec(`DELETE FROM messages WHERE id = ? AND handle = ?`, msgID, model.SanitizeHandle(handle))
	return err
}

func (s *Store) ReportMessage(handle, msgID, reason string) error {
	r := strings.TrimSpace(reason)
	if r == "" {
		r = "unspecified"
	}
	_, err := s.db.Exec(
		`UPDATE messages SET reported = 1, report_reason = ? WHERE id = ? AND handle = ?`,
		r, msgID, model.SanitizeHandle(handle),
	)
	return err
}

func (s *Store) LikePlaylist(handle, plID string) error {
	_, err := s.db.Exec(`UPDATE playlists SET likes = likes + 1 WHERE id = ? AND handle = ?`, plID, model.SanitizeHandle(handle))
	return err
}

func (s *Store) DeletePlaylist(handle, plID string) error {
	_, err := s.db.Exec(`DELETE FROM playlists WHERE id = ? AND handle = ?`, plID, model.SanitizeHandle(handle))
	return err
}

func (s *Store) ReportPlaylist(handle, plID, reason string) error {
	r := strings.TrimSpace(reason)
	if r == "" {
		r = "unspecified"
	}
	_, err := s.db.Exec(
		`UPDATE playlists SET reported = 1, report_reason = ? WHERE id = ? AND handle = ?`,
		r, plID, model.SanitizeHandle(handle),
	)
	return err
}

func (s *Store) SeedSampleForOwner(handle string) error {
	h := model.SanitizeHandle(handle)
	var count int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM messages WHERE handle = ?`, h).Scan(&count)
	if count > 0 {
		return nil
	}
	return s.insertSeedItems(h, time.Now().UnixMilli())
}

func (s *Store) seedDemos() error {
	demos := []struct {
		handle string
		name   string
		theme  model.ThemeID
	}{
		{"mara", "Mara", model.ThemeLanterns},
		{"gerald", "Gerald", model.ThemeReceipt},
		{"amara", "Amara", model.ThemePaper},
		{"devon", "Devon", model.ThemeMixtape},
	}
	now := time.Now().UnixMilli()
	for _, d := range demos {
		key := DemoOwnerKeys[d.handle]
		var exists int
		err := s.db.QueryRow(`SELECT 1 FROM spaces WHERE handle = ?`, d.handle).Scan(&exists)
		if err != nil {
			_, err = s.db.Exec(
				`INSERT INTO spaces (handle, display_name, theme, owner_key_hash, email, signed_only, is_demo, created_at)
				 VALUES (?, ?, ?, ?, '', 0, 1, ?)`,
				d.handle, d.name, string(d.theme), hashToken(key), now-86400000,
			)
			if err != nil {
				return err
			}
		} else {
			_, _ = s.db.Exec(`UPDATE spaces SET owner_key_hash = ?, is_demo = 1 WHERE handle = ? AND is_demo = 1`, hashToken(key), d.handle)
		}
		if err := s.insertSeedItems(d.handle, now); err != nil {
			return err
		}
	}
	return nil
}

func (s *Store) insertSeedItems(handle string, now int64) error {
	notes := []struct {
		suffix, kind, body, mode, name, prompt, clue, doodle, song string
		variant, opened, kept, pinned                              int
	}{
		{
			"priya", "memory",
			"You drove two hours with a broken heater to bring me soup, and then ate half of it. Best night of my whole March.",
			"signed", "Priya", "", "", "bounce", "Heater’s Broken",
			1, 0, 1, 1,
		},
		{
			"august", "wish",
			"I hope life gives you the balcony, slow Sunday mornings, and tomatoes that actually survive you.",
			"clue", "", "How we met", "We fought over the last iced latte in August ☕", "lantern", "",
			2, 0, 1, 1,
		},
		{
			"wedding", "memory",
			"You laughed so hard at Dev’s wedding speech that the microphone picked it up. It’s on the video. I have watched it eleven times.",
			"anonymous", "", "", "", "arc", "",
			4, 1, 0, 0,
		},
		{
			"dad", "wish",
			"Book the dentist. Call your grandmother on Sundays. And go to Lisbon, because I already told everyone you’re going.",
			"signed", "Dad", "", "", "burst", "",
			3, 0, 0, 0,
		},
		{
			"noor", "note",
			"Honestly you are the calmest person in every chaotic room. Finish that kitchen song — I still hum the half that exists.",
			"clue", "", "An inside joke only we get", "Kitchen hummer 🎹", "reel", "Kitchen, Unfinished",
			5, 0, 1, 0,
		},
		{
			"tomas", "memory",
			"The ferry was cancelled, so we slept in the terminal and you named all the vending machines. I still say good morning to Gerald.",
			"signed", "Tomás", "", "", "spiral", "Good Morning, Gerald",
			6, 1, 1, 0,
		},
	}

	for i, n := range notes {
		id := fmt.Sprintf("seed_%s_%s", handle, n.suffix)
		_, err := s.db.Exec(
			`INSERT INTO messages (
				id, handle, kind, body, sender_mode, sender_name, clue_prompt, clue_text,
				variant, doodle, song_title, opened, clue_revealed, kept_close, pinned,
				archived, reported, reactions, created_at
			) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, 0, ?, ?)
			ON CONFLICT(id) DO UPDATE SET body = excluded.body, clue_text = excluded.clue_text`,
			id, handle, n.kind, n.body, n.mode, n.name, n.prompt, n.clue,
			n.variant, n.doodle, n.song, n.opened, n.kept, n.pinned,
			8+(i*3), now-int64((i+1)*3600000*4),
		)
		if err != nil {
			return err
		}
	}

	playlists := []struct {
		suffix, title, sid, note, vibe, mode, name, clue string
		tracks, variant, likes                           int
	}{
		{
			"pl1", "Midnight Drive & Warm Synth", "37i9dQZF1DX4dyzvuaRJ0n",
			"Zero skips. Windows cracked, Third Mainland lights, pure reset energy.",
			"Late-night drive", "signed", "Maya", "",
			14, 1, 12,
		},
		{
			"pl2", "Lofi Beats for Slow Sundays", "37i9dQZF1DWWQRwui0ExPn",
			"Play from track 3 onward when your head needs peace and quiet.",
			"Rainy Sunday coffee", "clue", "", "We shared headphones on the March train 🎧",
			11, 4, 16,
		},
		{
			"pl3", "Main Character Energy Rotation", "37i9dQZF1DXcBWIGoYBM5M",
			"For stepping out like you already own the whole room.",
			"Main character walk", "signed", "Tobi", "",
			18, 2, 9,
		},
	}

	for i, p := range playlists {
		id := fmt.Sprintf("seed_%s_%s", handle, p.suffix)
		canonical := "https://open.spotify.com/playlist/" + p.sid
		embed := "https://open.spotify.com/embed/playlist/" + p.sid + "?utm_source=generator&theme=0"
		_, err := s.db.Exec(
			`INSERT INTO playlists (
				id, handle, title, spotify_url, spotify_kind, spotify_id, embed_url,
				note, vibe, track_count, sender_mode, sender_name, clue_text, variant, likes, created_at
			) VALUES (?, ?, ?, ?, 'playlist', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			ON CONFLICT(id) DO UPDATE SET title = excluded.title, note = excluded.note`,
			id, handle, p.title, canonical, p.sid, embed,
			p.note, p.vibe, p.tracks, p.mode, p.name, p.clue, p.variant, p.likes,
			now-int64((i+1)*3600000*6),
		)
		if err != nil {
			return err
		}
	}
	return nil
}

func utcDayKey(ts int64) string {
	return time.UnixMilli(ts).UTC().Format("2006-01-02")
}

func (s *Store) GetAdminStats() (model.AdminStatsResponse, error) {
	now := time.Now().UnixMilli()
	dayAgo := now - 24*3600*1000
	weekAgo := now - 7*24*3600*1000

	out := model.AdminStatsResponse{
		GeneratedAt:  now,
		Daily:        make([]model.AdminDailyPoint, 0, 14),
		RecentSpaces: make([]model.AdminSpaceSummary, 0, 25),
	}

	dailyMap := make(map[string]*model.AdminDailyPoint, 14)
	baseDay := time.Now().UTC().Truncate(24 * time.Hour)
	for i := 13; i >= 0; i-- {
		d := baseDay.AddDate(0, 0, -i).Format("2006-01-02")
		out.Daily = append(out.Daily, model.AdminDailyPoint{Date: d})
	}
	for i := range out.Daily {
		dailyMap[out.Daily[i].Date] = &out.Daily[i]
	}

	// 1. Spaces / Users breakdown
	spRows, err := s.db.Query(`SELECT handle, display_name, theme, password_hash, is_demo, created_at FROM spaces ORDER BY created_at DESC`)
	if err != nil {
		return out, err
	}
	defer spRows.Close()

	type rawSpace struct {
		handle      string
		displayName string
		theme       model.ThemeID
		hasPass     bool
		isDemo      bool
		createdAt   int64
	}
	allSpaces := make([]rawSpace, 0)
	demoSet := make(map[string]bool)

	for spRows.Next() {
		var h, dn, th, pw string
		var isDemo int
		var createdAt int64
		if err := spRows.Scan(&h, &dn, &th, &pw, &isDemo, &createdAt); err != nil {
			continue
		}
		if isDemo == 1 {
			out.Users.DemoCount++
			demoSet[h] = true
			continue
		}
		out.Users.TotalReal++
		if createdAt >= dayAgo {
			out.Users.Last24h++
		}
		if createdAt >= weekAgo {
			out.Users.Last7d++
		}
		if pw != "" {
			out.Users.WithPassword++
		} else {
			out.Users.QuickOnly++
		}
		switch model.ThemeID(th) {
		case model.ThemeReceipt:
			out.Themes.Receipt++
		case model.ThemePaper:
			out.Themes.Paper++
		case model.ThemeMixtape:
			out.Themes.Mixtape++
		default:
			out.Themes.Lanterns++
		}
		if pt, ok := dailyMap[utcDayKey(createdAt)]; ok {
			pt.Users++
		}
		allSpaces = append(allSpaces, rawSpace{
			handle:      h,
			displayName: dn,
			theme:       model.ThemeID(th),
			hasPass:     pw != "",
			isDemo:      false,
			createdAt:   createdAt,
		})
	}

	// 2. Messages / Notes breakdown
	noteCountsPerHandle := make(map[string]int)
	unopenedPerHandle := make(map[string]int)

	msgRows, err := s.db.Query(`SELECT id, handle, kind, sender_mode, opened, clue_revealed, reported, created_at FROM messages`)
	if err != nil {
		return out, err
	}
	defer msgRows.Close()

	for msgRows.Next() {
		var id, h, kind, mode string
		var opened, clueRev, reported int
		var createdAt int64
		if err := msgRows.Scan(&id, &h, &kind, &mode, &opened, &clueRev, &reported, &createdAt); err != nil {
			continue
		}
		if reported == 1 {
			out.Notes.ReportedTotal++
			continue
		}
		out.Notes.IncludingDemos++
		isSeed := strings.HasPrefix(id, "seed_")
		if demoSet[h] || isSeed {
			continue
		}
		out.Notes.TotalReal++
		noteCountsPerHandle[h]++
		if opened == 0 {
			unopenedPerHandle[h]++
		} else {
			out.Notes.OpenedReal++
		}
		if clueRev == 1 {
			out.Notes.CluesRevealedReal++
		}
		if createdAt >= dayAgo {
			out.Notes.Last24h++
		}
		if createdAt >= weekAgo {
			out.Notes.Last7d++
		}
		switch kind {
		case "memory":
			out.Notes.ByKind.Memory++
		case "note":
			out.Notes.ByKind.Note++
		default:
			out.Notes.ByKind.Wish++
		}
		switch mode {
		case "signed":
			out.Notes.BySenderMode.Signed++
		case "clue":
			out.Notes.BySenderMode.Clue++
		default:
			out.Notes.BySenderMode.Anonymous++
		}
		if pt, ok := dailyMap[utcDayKey(createdAt)]; ok {
			pt.Notes++
		}
	}

	// 3. Playlists breakdown
	plCountsPerHandle := make(map[string]int)
	plRows, err := s.db.Query(`SELECT id, handle, likes, reported, created_at FROM playlists`)
	if err == nil {
		defer plRows.Close()
		for plRows.Next() {
			var id, h string
			var likes, reported int
			var createdAt int64
			if err := plRows.Scan(&id, &h, &likes, &reported, &createdAt); err != nil {
				continue
			}
			if reported == 1 {
				continue
			}
			out.Playlists.IncludingDemos++
			if demoSet[h] || strings.HasPrefix(id, "seed_") {
				continue
			}
			out.Playlists.TotalReal++
			out.Playlists.TotalLikesReal += likes
			plCountsPerHandle[h]++
			if createdAt >= dayAgo {
				out.Playlists.Last24h++
			}
			if createdAt >= weekAgo {
				out.Playlists.Last7d++
			}
			if pt, ok := dailyMap[utcDayKey(createdAt)]; ok {
				pt.Playlists++
			}
		}
	}

	// 4. Recent 25 real spaces
	limit := 25
	if len(allSpaces) < limit {
		limit = len(allSpaces)
	}
	for i := 0; i < limit; i++ {
		sp := allSpaces[i]
		out.RecentSpaces = append(out.RecentSpaces, model.AdminSpaceSummary{
			Handle:         sp.handle,
			DisplayName:    sp.displayName,
			Theme:          sp.theme,
			HasPassword:    sp.hasPass,
			NotesCount:     noteCountsPerHandle[sp.handle],
			UnopenedCount:  unopenedPerHandle[sp.handle],
			PlaylistsCount: plCountsPerHandle[sp.handle],
			CreatedAt:      sp.createdAt,
		})
	}

	return out, nil
}

func (s *Store) ListSitemapHandles(limit int) []string {
	if limit <= 0 {
		limit = 100
	}
	rows, err := s.db.Query(`SELECT handle FROM spaces ORDER BY is_demo DESC, created_at DESC LIMIT ?`, limit)
	if err != nil {
		return []string{"mara", "gerald", "amara", "devon"}
	}
	defer rows.Close()
	out := make([]string, 0, limit)
	for rows.Next() {
		var h string
		if err := rows.Scan(&h); err == nil && h != "" {
			out = append(out, h)
		}
	}
	return out
}
