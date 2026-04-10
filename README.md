# Cloudflare Worker — Microsite Router

Routes `alkemeins.com/trucking/`, `/towing/`, `/hospitality/`, `/construction/`, `/cannabis/` to their respective static site origins while keeping the browser URL on `alkemeins.com`.

## Why This Matters for SEO
- All 5 microsites inherit alkemeins.com's domain authority
- Google sees them as part of the main site, not separate domains
- Backlinks to alkemeins.com benefit all microsites
- No duplicate content issues from separate domains

## Setup Steps for Tech Team

### 1. Add alkemeins.com to Cloudflare
- Move DNS to Cloudflare (or use CNAME setup if staying on existing DNS)
- Make sure Webflow traffic still works for non-microsite paths

### 2. Host the static builds
Pick ONE of these approaches:

**Option A: Cloudflare Pages (recommended)**
- Create 5 Cloudflare Pages projects
- Connect each to its GitHub repo
- Pages auto-builds on push
- Update SITE_ORIGINS in worker.js with the .pages.dev URLs

**Option B: Cloudflare R2 (object storage)**
- Create an R2 bucket per site
- Upload each site's `/out/` folder
- Set up public access or use Worker bindings

**Option C: Keep Vercel, proxy through Cloudflare**
- Keep current Vercel deployments
- Update SITE_ORIGINS with the Vercel URLs
- Worker proxies Vercel responses through alkemeins.com

### 3. Deploy the Worker
```bash
npm install -g wrangler
wrangler login
# Edit wrangler.toml routes
wrangler deploy
```

### 4. Test
- Visit alkemeins.com/trucking/ — should show trucking site
- Visit alkemeins.com/hospitality/ — should show hospitality site
- Visit alkemeins.com/ — should show normal Webflow site
- Check Google Search Console to verify indexing

## Files
- `worker.js` — The Cloudflare Worker script
- `wrangler.toml` — Wrangler config for deployment
