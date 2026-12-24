# Trove (2026 → 2027)

Trove is an interactive year-end wishing, anonymous clue, core-memory, and Spotify playlist recommendation platform with slot-to-slot GSAP morphing across four tactile ritual worlds:

- **Lanterns** (`lanterns`): 9-rib procedural SVG paper lanterns floating over a woodblock night river with reflections and paper-boat switcher.
- **2026 Receipt** (`receipt`): Mechanical cash-register till and unrolling thermal receipt lines over a hot-pink flecked laminate counter.
- **Paper Desk** (`paper`): Warm washi graph desk, ink-wash plum blossoms, tabbed tactile folders, and peeled masking-taped sticky notes.
- **Mixtape** (`mixtape`): Obsidian listening room, Side A (2026 Memories) & Side B (2027 Wishes) C-90 cassettes, and a playable Spotify turntable.

## Quick Start

### 1. Start the Go API & Dynamic Open Graph Server (`:8080`)

```powershell
cd server
go run ./cmd/trove
```

### 2. Start the Vite Frontend (`:5173`, proxies `/api` & `/og` to `:8080`)

```powershell
npm run dev
```

*(If you run `npm run dev` without starting the Go server, the typed `TroveApi` client automatically falls back to an in-memory seeded mock so you can still preview every flow and theme.)*

### 3. Production Single-Binary Serve

Build the frontend into `dist/` and run the Go binary — it serves the SPA, REST API, SQLite persistence, dynamic `1200×630` `/og/:handle.png` images, and per-link Open Graph / X meta tags:

```powershell
npm run build
cd server
go build -o trove-server.exe ./cmd/trove
./trove-server.exe
```
