package model

import (
	"errors"
	"regexp"
	"strings"
	"unicode/utf8"
)

type ThemeID string

const (
	ThemeLanterns ThemeID = "lanterns"
	ThemeReceipt  ThemeID = "receipt"
	ThemePaper    ThemeID = "paper"
	ThemeMixtape  ThemeID = "mixtape"
)

func ValidTheme(t ThemeID) bool {
	switch t {
	case ThemeLanterns, ThemeReceipt, ThemePaper, ThemeMixtape:
		return true
	default:
		return false
	}
}

const (
	MaxMessageChars      = 500
	MaxClueChars         = 100
	MaxCluePromptChars   = 60
	MaxSenderNameChars   = 48
	MaxPlaylistTitle     = 100
	MaxPlaylistNoteChars = 180
	MaxDisplayNameChars  = 36
	MinHandleChars       = 3
	MaxHandleChars       = 24
)

var ReservedHandles = map[string]bool{
	"claim":    true,
	"recover":  true,
	"inbox":    true,
	"share":    true,
	"story":    true,
	"api":      true,
	"og":       true,
	"assets":   true,
	"admin":    true,
	"login":    true,
	"auth":     true,
	"settings": true,
	"explore":  true,
	"trove":    true,
	"about":    true,
	"privacy":  true,
	"terms":    true,
	"favicon":  true,
}

var handleCleanRe = regexp.MustCompile(`[^a-z0-9-_]+`)

func SanitizeHandle(raw string) string {
	s := strings.ToLower(strings.TrimSpace(raw))
	s = handleCleanRe.ReplaceAllString(s, "")
	s = strings.Trim(s, "-_")
	if len(s) > MaxHandleChars {
		s = s[:MaxHandleChars]
	}
	return s
}

type Activity struct {
	Total     int `json:"total"`
	Unopened  int `json:"unopened"`
	Memories  int `json:"memories"`
	Wishes    int `json:"wishes"`
	Notes     int `json:"notes"`
	Playlists int `json:"playlists"`
}

type SpacePublic struct {
	Handle      string   `json:"handle"`
	DisplayName string   `json:"displayName"`
	Theme       ThemeID  `json:"theme"`
	SignedOnly  bool     `json:"signedOnly"`
	Activity    Activity `json:"activity"`
	IsDemo      bool     `json:"isDemo,omitempty"`
	CreatedAt   int64    `json:"createdAt"`
}

type SpaceOwner struct {
	SpacePublic
	Email       string `json:"email,omitempty"`
	HasEmail    bool   `json:"hasEmail"`
	HasPassword bool   `json:"hasPassword"`
}

type HandleCheckResponse struct {
	Handle      string   `json:"handle"`
	Status      string   `json:"status"` // "free" | "taken" | "reserved" | "short"
	IsDemo      bool     `json:"isDemo,omitempty"`
	Suggestions []string `json:"suggestions"`
}

type ClaimRequest struct {
	Handle      string  `json:"handle"`
	DisplayName string  `json:"displayName"`
	Theme       ThemeID `json:"theme"`
	Password    string  `json:"password,omitempty"`
	Email       string  `json:"email,omitempty"`
}

type LoginRequest struct {
	Handle   string `json:"handle"`
	Password string `json:"password"`
}

type ClaimResponse struct {
	Space        SpaceOwner `json:"space"`
	OwnerKey     string     `json:"ownerKey"`
	RecoveryPath string     `json:"recoveryPath"`
}

type UpdateSpaceRequest struct {
	DisplayName *string  `json:"displayName,omitempty"`
	Theme       *ThemeID `json:"theme,omitempty"`
	SignedOnly  *bool    `json:"signedOnly,omitempty"`
	Email       *string  `json:"email,omitempty"`
	Password    *string  `json:"password,omitempty"`
}

type Message struct {
	ID           string `json:"id"`
	Handle       string `json:"handle"`
	Kind         string `json:"kind"` // "wish" | "memory" | "note"
	Body         string `json:"body"`
	SenderMode   string `json:"senderMode"` // "anonymous" | "signed" | "clue"
	SenderName   string `json:"senderName,omitempty"`
	CluePrompt   string `json:"cluePrompt,omitempty"`
	ClueText     string `json:"clueText,omitempty"`
	Variant      int    `json:"variant"` // 1..6
	Doodle       string `json:"doodle,omitempty"`
	SongTitle    string `json:"songTitle,omitempty"`
	Opened       bool   `json:"opened"`
	ClueRevealed bool   `json:"clueRevealed"`
	KeptClose    bool   `json:"keptClose"`
	Pinned       bool   `json:"pinned"`
	Archived     bool   `json:"archived"`
	Reactions    int    `json:"reactions"`
	CreatedAt    int64  `json:"createdAt"`
}

type CreateMessageRequest struct {
	Kind       string `json:"kind"`
	Body       string `json:"body"`
	SenderMode string `json:"senderMode"`
	SenderName string `json:"senderName,omitempty"`
	CluePrompt string `json:"cluePrompt,omitempty"`
	ClueText   string `json:"clueText,omitempty"`
	Variant    int    `json:"variant"`
	Doodle     string `json:"doodle,omitempty"`
	SongTitle  string `json:"songTitle,omitempty"`
	Website    string `json:"website,omitempty"` // Honeypot
}

func (r *CreateMessageRequest) Validate(signedOnly bool) error {
	if r.Website != "" {
		return errors.New("spam rejected")
	}
	switch r.Kind {
	case "wish", "memory", "note":
	default:
		r.Kind = "wish"
	}
	r.Body = strings.TrimSpace(r.Body)
	if utf8.RuneCountInString(r.Body) < 2 {
		return errors.New("message is too short")
	}
	if utf8.RuneCountInString(r.Body) > MaxMessageChars {
		return errors.New("message exceeds 500 characters")
	}
	switch r.SenderMode {
	case "anonymous", "signed", "clue":
	default:
		r.SenderMode = "anonymous"
	}
	if signedOnly && r.SenderMode != "signed" {
		return errors.New("this link only accepts signed messages")
	}
	r.SenderName = strings.TrimSpace(r.SenderName)
	r.ClueText = strings.TrimSpace(r.ClueText)
	r.CluePrompt = strings.TrimSpace(r.CluePrompt)
	r.SongTitle = strings.TrimSpace(r.SongTitle)
	if r.SenderMode == "signed" && utf8.RuneCountInString(r.SenderName) < 1 {
		return errors.New("please add your name")
	}
	if utf8.RuneCountInString(r.SenderName) > MaxSenderNameChars {
		r.SenderName = truncateRunes(r.SenderName, MaxSenderNameChars)
	}
	if r.SenderMode == "clue" && utf8.RuneCountInString(r.ClueText) < 1 {
		return errors.New("please add a clue, nickname, or emoji")
	}
	if utf8.RuneCountInString(r.ClueText) > MaxClueChars {
		r.ClueText = truncateRunes(r.ClueText, MaxClueChars)
	}
	if utf8.RuneCountInString(r.CluePrompt) > MaxCluePromptChars {
		r.CluePrompt = truncateRunes(r.CluePrompt, MaxCluePromptChars)
	}
	if utf8.RuneCountInString(r.SongTitle) > 80 {
		r.SongTitle = truncateRunes(r.SongTitle, 80)
	}
	if r.Variant < 1 || r.Variant > 6 {
		r.Variant = 1
	}
	return nil
}

type PatchMessageRequest struct {
	Opened       *bool `json:"opened,omitempty"`
	ClueRevealed *bool `json:"clueRevealed,omitempty"`
	KeptClose    *bool `json:"keptClose,omitempty"`
	Pinned       *bool `json:"pinned,omitempty"`
	Archived     *bool `json:"archived,omitempty"`
	ReactDelta   int   `json:"reactDelta,omitempty"`
}

type ReportRequest struct {
	Reason string `json:"reason"`
}

type PlaylistDrop struct {
	ID           string `json:"id"`
	Handle       string `json:"handle"`
	Title        string `json:"title"`
	SpotifyURL   string `json:"spotifyUrl"`
	SpotifyKind  string `json:"spotifyKind"` // "playlist" | "album" | "track"
	SpotifyID    string `json:"spotifyId"`
	EmbedURL     string `json:"embedUrl"`
	ThumbnailURL string `json:"thumbnailUrl,omitempty"`
	Note         string `json:"note"`
	Vibe         string `json:"vibe"`
	TrackCount   int    `json:"trackCount"`
	SenderMode   string `json:"senderMode"` // "anonymous" | "signed" | "clue"
	SenderName   string `json:"senderName,omitempty"`
	ClueText     string `json:"clueText,omitempty"`
	Variant      int    `json:"variant"` // 1..6
	Likes        int    `json:"likes"`
	CreatedAt    int64  `json:"createdAt"`
}

type CreatePlaylistRequest struct {
	Title        string `json:"title"`
	SpotifyURL   string `json:"spotifyUrl"`
	ThumbnailURL string `json:"thumbnailUrl,omitempty"`
	Note         string `json:"note"`
	Vibe         string `json:"vibe"`
	TrackCount   int    `json:"trackCount"`
	SenderMode   string `json:"senderMode"`
	SenderName   string `json:"senderName,omitempty"`
	ClueText     string `json:"clueText,omitempty"`
	Variant      int    `json:"variant"`
	Website      string `json:"website,omitempty"` // Honeypot
}

type InboxResponse struct {
	Space     SpaceOwner     `json:"space"`
	Messages  []Message      `json:"messages"`
	Archived  []Message      `json:"archived"`
	Playlists []PlaylistDrop `json:"playlists"`
}

type SpotifyMeta struct {
	SpotifyID    string `json:"spotifyId"`
	SpotifyKind  string `json:"spotifyKind"`
	CanonicalURL string `json:"canonicalUrl"`
	EmbedURL     string `json:"embedUrl"`
	Title        string `json:"title,omitempty"`
	ThumbnailURL string `json:"thumbnailUrl,omitempty"`
}

type AdminUserCounts struct {
	TotalReal    int `json:"totalReal"`
	DemoCount    int `json:"demoCount"`
	Last24h      int `json:"last24h"`
	Last7d       int `json:"last7d"`
	WithPassword int `json:"withPassword"`
	QuickOnly    int `json:"quickOnly"`
}

type AdminNoteKindCounts struct {
	Wish   int `json:"wish"`
	Memory int `json:"memory"`
	Note   int `json:"note"`
}

type AdminSenderModeCounts struct {
	Anonymous int `json:"anonymous"`
	Clue      int `json:"clue"`
	Signed    int `json:"signed"`
}

type AdminNoteCounts struct {
	TotalReal         int                   `json:"totalReal"`
	IncludingDemos    int                   `json:"includingDemos"`
	Last24h           int                   `json:"last24h"`
	Last7d            int                   `json:"last7d"`
	OpenedReal        int                   `json:"openedReal"`
	CluesRevealedReal int                   `json:"cluesRevealedReal"`
	ReportedTotal     int                   `json:"reportedTotal"`
	ByKind            AdminNoteKindCounts   `json:"byKind"`
	BySenderMode      AdminSenderModeCounts `json:"bySenderMode"`
}

type AdminPlaylistCounts struct {
	TotalReal      int `json:"totalReal"`
	IncludingDemos int `json:"includingDemos"`
	Last24h        int `json:"last24h"`
	Last7d         int `json:"last7d"`
	TotalLikesReal int `json:"totalLikesReal"`
}

type AdminThemeCounts struct {
	Lanterns int `json:"lanterns"`
	Receipt  int `json:"receipt"`
	Paper    int `json:"paper"`
	Mixtape  int `json:"mixtape"`
}

type AdminDailyPoint struct {
	Date      string `json:"date"`
	Users     int    `json:"users"`
	Notes     int    `json:"notes"`
	Playlists int    `json:"playlists"`
}

type AdminSpaceSummary struct {
	Handle         string  `json:"handle"`
	DisplayName    string  `json:"displayName"`
	Theme          ThemeID `json:"theme"`
	HasPassword    bool    `json:"hasPassword"`
	NotesCount     int     `json:"notesCount"`
	UnopenedCount  int     `json:"unopenedCount"`
	PlaylistsCount int     `json:"playlistsCount"`
	CreatedAt      int64   `json:"createdAt"`
}

type AdminStatsResponse struct {
	GeneratedAt  int64               `json:"generatedAt"`
	Users        AdminUserCounts     `json:"users"`
	Notes        AdminNoteCounts     `json:"notes"`
	Playlists    AdminPlaylistCounts `json:"playlists"`
	Themes       AdminThemeCounts    `json:"themes"`
	Daily        []AdminDailyPoint   `json:"daily"`
	RecentSpaces []AdminSpaceSummary `json:"recentSpaces"`
}

var spotifyURIRe = regexp.MustCompile(`^spotify:(playlist|track|album):([a-zA-Z0-9]+)$`)
var spotifyURLRe = regexp.MustCompile(`(?i)open\.spotify\.com/(?:intl-[a-z]{2}(?:-[a-z]{2})?/)?(playlist|track|album)/([a-zA-Z0-9]+)`)

func ParseSpotifyURL(raw string) (kind, id, canonical, embed string, ok bool) {
	s := strings.TrimSpace(raw)
	if s == "" {
		return "", "", "", "", false
	}
	if m := spotifyURIRe.FindStringSubmatch(s); len(m) == 3 {
		kind = strings.ToLower(m[1])
		id = m[2]
	} else if m := spotifyURLRe.FindStringSubmatch(s); len(m) == 3 {
		kind = strings.ToLower(m[1])
		id = m[2]
	} else {
		return "", "", "", "", false
	}
	canonical = "https://open.spotify.com/" + kind + "/" + id
	embed = "https://open.spotify.com/embed/" + kind + "/" + id + "?utm_source=generator&theme=0"
	return kind, id, canonical, embed, true
}

func (r *CreatePlaylistRequest) Validate() (kind, id, canonical, embed string, err error) {
	if r.Website != "" {
		return "", "", "", "", errors.New("spam rejected")
	}
	var ok bool
	kind, id, canonical, embed, ok = ParseSpotifyURL(r.SpotifyURL)
	if !ok {
		return "", "", "", "", errors.New("please paste a valid Spotify playlist, album, or track link")
	}
	r.Title = strings.TrimSpace(r.Title)
	if r.Title == "" {
		r.Title = "Soundtrack Drop"
	}
	r.Title = truncateRunes(r.Title, MaxPlaylistTitle)
	r.Note = truncateRunes(strings.TrimSpace(r.Note), MaxPlaylistNoteChars)
	if r.Note == "" {
		r.Note = "Queued up for your heavy rotation."
	}
	r.Vibe = truncateRunes(strings.TrimSpace(r.Vibe), 40)
	if r.Vibe == "" {
		r.Vibe = "Good vibes only"
	}
	if r.TrackCount < 1 || r.TrackCount > 250 {
		r.TrackCount = 12
	}
	switch r.SenderMode {
	case "signed", "anonymous", "clue":
	default:
		r.SenderMode = "anonymous"
	}
	r.SenderName = truncateRunes(strings.TrimSpace(r.SenderName), MaxSenderNameChars)
	r.ClueText = truncateRunes(strings.TrimSpace(r.ClueText), MaxClueChars)
	if r.SenderMode == "signed" && r.SenderName == "" {
		r.SenderName = "A friend"
	}
	if r.Variant < 1 || r.Variant > 6 {
		r.Variant = 1
	}
	return kind, id, canonical, embed, nil
}

func truncateRunes(s string, max int) string {
	if utf8.RuneCountInString(s) <= max {
		return s
	}
	runes := []rune(s)
	return string(runes[:max])
}
