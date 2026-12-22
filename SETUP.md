# SaySo — $0 Setup & Deployment Guide

This guide walks you through running SaySo locally and deploying a live MVP at **$0/month** using stacked free tiers (verified against **SaySo Product Documentation v1.2, December 2026**).

> **Security rule:** Never prefix secret API keys with `VITE_`. Only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_ENABLE_DEMO_FALLBACK` belong in frontend env files (`.env.local` or your host's dashboard). Every third-party API key must be stored server-side via `supabase secrets set`.

---

## 0. Run immediately at $0 (no keys needed)

You can test the full SaySo interface right away in **Local Demo mode** without creating any accounts or API keys:

```bash
bun install && bun run dev
```

Open `http://localhost:5173/app` in your browser. With `VITE_ENABLE_DEMO_FALLBACK=true` (the default), SaySo runs with local sample data and persists changes in your browser.

---

## 1. Free-Tier Architecture Overview

| Service | Role | Free Monthly Allowance (Dec 2026) | Credit Card Required? | If Omitted / Fallback |
| --- | --- | --- | --- | --- |
| **Cloudflare Pages / Vercel Hobby / Netlify Free** | Hosts the React PWA | Generous free hobby/static tier | No | Run locally with `bun run dev` |
| **Supabase (Free Tier)** | Auth, Postgres, Edge Functions, Storage | Free tier (pause-on-idle after inactivity) | No | App runs in Local Demo mode |
| **Google Places API (New)** | Shop lookup (`place_id` lock) | **10,000** Essentials Autocomplete events/mo | Yes (GCP billing account) | Manual business entry / demo lookup |
| **Gemini (Google AI Studio)** | Batched sentiment + Layer 2 web summary | Free API tier + **5,000** free search grounding requests/mo (Gemini 3+) | No (free tier) | Skip AI enrichment / use demo insights |
| **Bright Data** | Layer 1 reviews quota #1 | **5,000** records/mo (shared pool) | **No** | Adapter falls through to next provider |
| **Apify** | Layer 1 reviews quota #2 | **$5/mo** renewing free credits (~$0.30/1K reviews on `compass/google-maps-reviews-scraper`) | No | Adapter falls through to next provider |
| **SerpApi** | Layer 1 reviews quota #3 | **250** searches/mo (50/hr throughput) | No | Adapter falls through to next provider |
| **Outscraper** | Layer 1 reviews quota #4 | **500** reviews free (resets every 30 days) | No | Adapter falls through to next provider |
| **Perplexity Search API** | Layer 2 web summary backup | Pay-per-request ($1/1K Fast Search, $5/1K standard) | Yes | Gemini handles Layer 2 alone |
| **DataForSEO** *(optional paid scale)* | Cheapest paid Layer 1 upgrade | $1 one-time trial credit + free Sandbox | Optional | Stay on stacked free quotas |
| **Google Business Profile API** *(Phase 2)* | Official owner OAuth + review replies | **Free forever** (300 QPM once approved) | No | Apply early while on Layer 1 |

---

## 2. Step 1: Set up Supabase (Free Tier)

1. Go to [supabase.com](https://supabase.com) and create a new free project.
2. Open **Project Settings → API** and copy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon public key**
3. Copy `.env.example` to `.env.local` and fill in your two client variables:
   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-public-key>
   VITE_ENABLE_DEMO_FALLBACK=true
   ```
4. Apply the database schema using **either** method:
   - **Option A (No CLI):** Open **SQL Editor** in the Supabase Dashboard, paste the contents of `supabase/migrations/0001_initial_schema.sql`, and click **Run**.
   - **Option B (CLI):**
     ```bash
     supabase link --project-ref <your-project-ref>
     supabase db push
     ```
5. Configure **Authentication**:
   - Under **Authentication → Providers**, enable **Email** (supports magic link sign-in).
   - *(Optional)* Enable **Google** OAuth by adding your Google OAuth Client ID and Client Secret.
   - Under **Authentication → URL Configuration**:
     - Set **Site URL** to your production URL (or `http://localhost:5173` during development).
     - Add **Redirect URLs** for both local and production environments:
       - `http://localhost:5173/**`
       - `https://your-app-domain.com/**`

---

## 3. Step 2: Deploy Edge Functions

Install the [Supabase CLI](https://supabase.com/docs/guides/cli) if you haven't already, then log in, link your project, and deploy your Edge Functions from the repo root:

```bash
supabase login
supabase link --project-ref <your-project-ref>
```

Deploy all functions present in `supabase/functions/`:

```bash
# Public shop autocomplete (called during onboarding before sign-in)
supabase functions deploy places-autocomplete --no-verify-jwt

# Deploy remaining authenticated Edge Functions
supabase functions deploy
```

> **Note:** `places-autocomplete` uses `--no-verify-jwt` so prospective business owners can search and confirm their shop during onboarding before signing in. If you deploy functions individually instead of running `supabase functions deploy`, keep `--no-verify-jwt` on `places-autocomplete`.

---

## 4. Step 3: API Keys (All Optional & Stacked for $0)

All keys below are **server-side Edge Function secrets**. Set only the ones you want to use — SaySo degrades gracefully and waterfalls across configured review providers automatically.

### A. Gemini (`GEMINI_API_KEY`) — Sentiment & "What the Web Says"
1. Open [Google AI Studio](https://aistudio.google.com/) and create a free API key.
2. Free tier covers batched sentiment analysis plus **5,000 free search grounding requests/month** (Gemini 3+) for the optional "What the Web Says" card.
3. Set the secret (and optional model override):
   ```bash
   supabase secrets set GEMINI_API_KEY=your_gemini_key
   supabase secrets set GEMINI_MODEL=your_preferred_gemini_model
   ```

### B. Google Places API (`GOOGLE_PLACES_API_KEY`) — Exact Shop Lookup
1. Open [Google Cloud Console](https://console.cloud.google.com/), select/create a project, and enable **Places API (New)**.
2. Create an API key and restrict it to **Places API (New)** (and your server/HTTP usage as appropriate).
3. Includes **10,000 free Essentials Autocomplete events/month** (then $2.83/1,000).
4. **Recommended safeguard:** Go to **Billing → Budgets & alerts** and set a **$1/month budget alert** so you're notified immediately if traffic spikes.
5. Set the secret:
   ```bash
   supabase secrets set GOOGLE_PLACES_API_KEY=your_places_key
   ```

### C. Stacked Layer 1 Review Quota Keys (Set Any Subset)
The review adapter cycles through whichever keys you configure:

- **Bright Data** (`5,000 records/mo free, no card`) — Sign up at [brightdata.com](https://brightdata.com), copy your API key and Google Maps dataset ID.
- **Apify** (`$5/mo renewing free credits`) — Sign up at [apify.com](https://apify.com) → Settings → API & Integrations → copy Personal API token.
- **SerpApi** (`250 searches/mo free`) — Sign up at [serpapi.com](https://serpapi.com) → Dashboard → copy Private API Key.
- **Outscraper** (`500 reviews/30 days free`) — Sign up at [outscraper.com](https://outscraper.com) → Profile → copy API Key.

```bash
supabase secrets set OUTSCRAPER_API_KEY=your_outscraper_key
supabase secrets set SERPAPI_API_KEY=your_serpapi_key
supabase secrets set APIFY_API_TOKEN=your_apify_token
supabase secrets set BRIGHTDATA_API_KEY=your_brightdata_key
supabase secrets set BRIGHTDATA_DATASET_ID=your_brightdata_dataset_id
```

### D. Optional Backup (`PERPLEXITY_API_KEY`)
If you want a paid backup for Layer 2 "What the Web Says" summaries ($1/1K Fast Search, $5/1K standard), grab a key from [perplexity.ai](https://www.perplexity.ai/settings/api):

```bash
supabase secrets set PERPLEXITY_API_KEY=your_perplexity_key
```

Verify stored secret names (values stay hidden) anytime with:
```bash
supabase secrets list
```

---

## 5. Step 4: Deploy Frontend at $0

SaySo ships with SPA rewrite configs already included:
- `public/_redirects` for **Cloudflare Pages** and **Netlify**
- `vercel.json` for **Vercel**
- `public/manifest.webmanifest` and `public/sw.js` for installable PWA support

Use these settings on **Cloudflare Pages**, **Vercel Hobby**, or **Netlify Free**:

- **Build command:** `bun run build` *(or `npm run build` if the host uses Node/npm)*
- **Output directory:** `dist`
- **Environment variables:**
  - `VITE_SUPABASE_URL` = your Supabase Project URL
  - `VITE_SUPABASE_ANON_KEY` = your Supabase anon public key
  - `VITE_ENABLE_DEMO_FALLBACK` = `true` (or `false` once Supabase is live)

After deploying, remember to add your live domain (e.g., `https://sayso.pages.dev/**` or your custom domain) to **Supabase → Authentication → URL Configuration → Redirect URLs**.

---

## 6. Phase 2 Roadmap Note

- **Apply for Google Business Profile (GBP) Basic API Access early:** Once approved, the official GBP API is **free forever at 300 QPM** and unlocks direct owner OAuth sync and in-app review replies. Approval requires a **verified Google Business Profile active for 60+ days**, a live website listed on the profile, a Google Cloud project, and an Organization account — quota stays at `0 QPM` while pending, so submit the application early while launching on Layer 1.
- **Local lead-gen tip (Doc v1.2):** For outreach ("Gift First" Story/insight cards sent via WhatsApp or Instagram DM), run open-source [`gosom/google-maps-scraper`](https://github.com/gosom/google-maps-scraper) (MIT license) **locally on your laptop/PC**. Do not host it on free cloud tiers (low RAM and datacenter IP blocks). Keep it strictly separate from live user onboarding.

---

## 7. Quick Troubleshooting

- **CORS errors calling Edge Functions:** Ensure the function returns CORS headers including `Access-Control-Allow-Origin` and handles `OPTIONS` preflight requests. If calling `places-autocomplete` before login, make sure it was deployed with `--no-verify-jwt`.
- **Auth magic link / Google login redirects to wrong URL or localhost:** Check **Supabase → Authentication → URL Configuration** and make sure your exact origin (`http://localhost:5173/**` or `https://your-domain.com/**`) is listed in **Redirect URLs** and **Site URL** matches your active environment.
- **Google Places API billing warning / `REQUEST_DENIED`:** Google Places API (New) requires an active billing account attached to the GCP project even to use the 10,000/mo free tier, and **Places API (New)** must be explicitly enabled in APIs & Services. Set a $1 budget alert to stay safe.
- **Resetting local demo data (or stale PWA cache):**
  1. Open browser DevTools → **Application**.
  2. Click **Storage → Clear site data** (clears `localStorage`, demo state, and the `sayso-shell-v1` service worker cache).
  3. Hard-reload the page (`Ctrl+Shift+R` / `Cmd+Shift+R`).
- **Stuck on old build after deploy:** Unregister the service worker under DevTools → **Application → Service Workers** or bump `CACHE_NAME` in `public/sw.js`.
