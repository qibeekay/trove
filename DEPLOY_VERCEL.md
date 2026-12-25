# Deploying Trove for $0/month (Vercel + Turso Free Tier)

Trove is configured to deploy for **$0/month** using **Vercel Hobby** (frontend CDN + serverless functions + dynamic Open Graph PNG social previews) and **Turso Free Tier** (hosted SQLite — 5 GB free storage, 500M row reads/month, no credit card required).

> Tables and the 4 demo profiles (`mara`, `gerald`, `amara`, `devon`) are created and seeded **automatically** on the first request — no manual SQL migrations needed.

---

## Step 1: Create Your Free Turso SQLite Database (1 minute)

1. Sign in for free at **https://app.turso.tech** (GitHub one-click sign-in, $0 Starter plan).
2. Click **Create Database**, name it `trove`, and choose your nearest region.
3. Click **Create Token** (Read & Write) and copy two values:
   - **`TURSO_DATABASE_URL`** — looks like `libsql://trove-yourname.turso.io`
   - **`TURSO_AUTH_TOKEN`** — starts with `eyJ...`

*(Or via Turso CLI: `turso db create trove`, `turso db show trove --url`, `turso db tokens create trove`)*

---

## Step 2: Deploy to Vercel ($0 Hobby Tier)

1. Push this folder (`trove-app`) to a GitHub repository (make sure `server/data/*.db*` and `server/trove-server.exe` are not committed — I added them to `.gitignore`).
2. Go to **https://vercel.com/new** and import your GitHub repository.
3. Leave the detected **Vite** build settings as-is (`npm run build`, output directory `dist`).
4. Expand **Environment Variables** and add:
   - `TURSO_DATABASE_URL` = `libsql://...`
   - `TURSO_AUTH_TOKEN` = `eyJ...`
   - `ADMIN_SECRET` = any private passcode only you know (unlocks `https://trovepal.vercel.app/admin`)
   - `PUBLIC_SITE_URL` = `https://trovepal.vercel.app`
5. Click **Deploy**.

---

## Step 3: Verify Your Live Deployment & Private Admin UI

Once Vercel finishes deploying (`https://trovepal.vercel.app`):
- **Private Owner Admin UI**: `https://trovepal.vercel.app/admin` → enter your `ADMIN_SECRET` to view live real user counts, notes created, 14-day growth, and export social traction cards + captions for LinkedIn, Instagram, TikTok, and Facebook.
- **SEO & AEO Endpoints**:
  - `https://trovepal.vercel.app/sitemap.xml` (Dynamic Google/Bing XML Sitemap)
  - `https://trovepal.vercel.app/robots.txt` (Search + AI crawler rules)
  - `https://trovepal.vercel.app/llms.txt` & `/llms-full.txt` (ChatGPT, Perplexity, Claude & Gemini AEO reference)
- **Health check**: `https://your-trove.vercel.app/api/v1/health` → `{"ok":true,"service":"trove-vercel","tursoConfigured":true}`
- **Message link & distinct social card**: Paste `https://your-trove.vercel.app/mara` on WhatsApp Status or X → renders the **3D Peeled Sticky-Note** Open Graph card (`/og/mara.png`).
- **Mixtape link & distinct social card**: Paste `https://your-trove.vercel.app/mara/mixtape` on WhatsApp Status or X → renders the **Record Mix Polaroid + Metallic Vinyl** Open Graph card (`/og/mara/mixtape.png`).
