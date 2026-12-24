package spotify

import (
	"context"
	"encoding/json"
	"net/http"
	"net/url"
	"sync"
	"time"

	"trove-server/internal/model"
)

type Client struct {
	httpClient *http.Client
	mu         sync.RWMutex
	cache      map[string]model.SpotifyMeta
}

func NewClient() *Client {
	return &Client{
		httpClient: &http.Client{Timeout: 4 * time.Second},
		cache:      make(map[string]model.SpotifyMeta),
	}
}

type oembedPayload struct {
	Title        string `json:"title"`
	ThumbnailURL string `json:"thumbnail_url"`
}

func (c *Client) Resolve(ctx context.Context, rawURL string) (model.SpotifyMeta, bool) {
	kind, id, canonical, embed, ok := model.ParseSpotifyURL(rawURL)
	if !ok {
		return model.SpotifyMeta{}, false
	}

	c.mu.RLock()
	cached, hit := c.cache[canonical]
	c.mu.RUnlock()
	if hit {
		return cached, true
	}

	meta := model.SpotifyMeta{
		SpotifyID:    id,
		SpotifyKind:  kind,
		CanonicalURL: canonical,
		EmbedURL:     embed,
	}

	endpoint := "https://open.spotify.com/oembed?url=" + url.QueryEscape(canonical)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err == nil {
		req.Header.Set("User-Agent", "Trove/1.0")
		resp, err := c.httpClient.Do(req)
		if err == nil {
			defer resp.Body.Close()
			if resp.StatusCode == http.StatusOK {
				var p oembedPayload
				if json.NewDecoder(resp.Body).Decode(&p) == nil {
					meta.Title = p.Title
					meta.ThumbnailURL = p.ThumbnailURL
				}
			}
		}
	}

	c.mu.Lock()
	c.cache[canonical] = meta
	c.mu.Unlock()
	return meta, true
}
