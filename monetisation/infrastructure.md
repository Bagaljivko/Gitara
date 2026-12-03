# Infrastructure: from personal app to multi-user product

Research date: 2026-12-03. Prices are from vendor pages fetched that day unless marked "estimate". Nothing in the app was changed.

## Recommendation

- **Accounts and data: Supabase (Pro plan, $25/month).** It gives login with Google, Apple and email magic links, a Postgres database with per-user access rules, file storage and daily backups, with no server for the owner to run. Do not build login yourself.
- **AI: a small Cloudflare Worker as the only holder of the Gemini key.** The Worker checks the Supabase login token, the user's plan and monthly quota, then calls Gemini and streams the answer back. Users stop pasting their own keys (keep "use my own key" as an advanced option).
- **Google Drive becomes optional:** "save a copy to my Drive" (`drive.file` only), not the sync channel. This removes the most fragile part of the app.
- **Hosting:** stay on GitHub Pages for now, or move to Cloudflare Pages (free) when you add a custom domain.
- **Expected running cost** (assumptions below): about **$60/month at 100 users, $350 at 1,000, $3,000 at 10,000**. Gemini is 50–90% of it. With a cheaper model first and quotas, the 10,000-user figure drops to about $1,300.

The good news from the code: the sync engine is already written against an adapter. `src/syncEngine.js` takes a `remote` object with `startToken, changes, list, get, put, del`, and `src/syncDrive.js` (91 lines) is just one implementation. A Supabase adapter is a new file of similar size, and the merge logic, conflict rules and tests stay as they are.

## What the code does today (relevant to cost)

- `src/gemini.js` calls Gemini from the browser with the user's key, default `gemini-3.8-flash`, with an "auto" fallback across models and "hedging" (`HEDGE_MS`, 10 s: a second model is asked if the first is silent, which can double cost under load).
- Images: max 1600 px JPEG (`prepareImage`, line 659). Song scans use the default resolution (1,120 tokens per image on Gemini 3); TAB asks for `MEDIA_RESOLUTION_HIGH` (also 1,120). Thinking is set to `minimal`.
- Song prompt (`src/scanText.js`) is 3,185 characters, ~1,050 tokens (estimate: Serbian runs ~3 characters per token); the JSON fallback (~2,000 tokens) runs only when the text answer fails.
- PDFs (`src/pdfQueue.js`): up to 10 pages in one request; text PDFs are read locally for free.
- TAB (`scanTab`): one request per page, output cap 1,500 + 160 tokens per bar, at most one top-up request, and a JSON fallback with a much larger cap.

## Accounts and login

- **Google Sign-In:** most users already have it, and Mile's students use it today. Supabase supports it out of the box.
- **Email magic link:** needed for parents, children's accounts managed by parents, and people who avoid Google. Supabase's built-in email sender is rate-limited and meant for testing, so connect your own sender (Resend: 3,000 emails/month free, 100/day; Pro $20/month for 50,000 — [resend.com/pricing](https://resend.com/pricing)).
- **Apple Sign-In:** not required for a PWA in Safari. It becomes required if you ship a native iOS wrapper that offers Google login (App Store guideline 4.8), and then the Apple Developer Program ($99/year) applies anyway. Supabase supports it, so turn it on when the App Store wrapper happens (see app-stores.md).
- **Children:** keep the current pattern. The child uses a device or profile under a parent's or teacher's account rather than having their own email login.

## Where data lives: Drive vs a backend

**Keep Drive as the main store.**
- Pros: zero storage cost, the user owns the data, and it fits a "no server" story.
- `drive.file` and `drive.appdata` are non-sensitive scopes, so they need only brand verification (logo, domain, privacy page, a few days) and have no 100-user cap ([Google: Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [sensitive scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)).
- Cons, all already seen in this repo:
  - Token refresh needs a server-side secret (the Apps Script helper).
  - Moving to a new Google project in 2.5.66 broke links and logins and needed `migrate.js`, `migLinks.js` and `oldAuth.js` to recover.
  - Writes are limited to about 3 per second per account (`syncEngine.js` line 25 deliberately slows writes).
  - The teacher↔student inbox is a JSON file polled through a public key, with "moved box" chains.
  - There is no server-side place to check a paid plan or count scans. You still need a backend for billing, so Drive alone cannot carry a paid product.

**Backend options**
- **Supabase (recommended):**
  - Free plan: 50,000 monthly active users, 500 MB database, 1 GB files, but the project pauses after a week without activity, so it is not for production.
  - Pro: $25/month with 100,000 MAU, 8 GB database, 100 GB files, 250 GB egress and daily backups kept 7 days ([supabase.com/pricing](https://supabase.com/pricing)).
  - Row-level security fits "a teacher sees only their students' inbox".
  - Standard Postgres means no lock-in.
- **Firebase:** auth is free and strong, App Check is built in. Cons: Firestore bills per document read and write, which the per-item sync model would multiply, and everything is tied to Google again.
- **Cloudflare D1 + R2 + Workers:** the cheapest. Workers Paid is $5/month with 10M requests; D1 includes 5 GB and 50M row writes; R2 storage is $0.015/GB with free egress ([Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/)). But there is no managed login, so the owner would build and secure auth, which is the riskiest piece for a one-person team.
- **PocketBase:** a single binary on a ~$5 VPS with auth included. The owner then runs a server, updates and backups personally. That is too much operational load for this team.

**Migration path for existing users (estimate: 4–6 weeks part-time)**
1. Add the Supabase adapter next to the Drive one, behind a setting. Run both against `tests/sim/multidevice.mjs`.
2. On first sign-in, the device uploads its IndexedDB (already the source of truth) as a snapshot. Other devices then sign in and merge exactly as they do today with Drive.
3. Keep Drive sync read-only for about 3 months, so a device that has not been opened in weeks can still catch up. Then switch it off and keep "copy to Drive" and daily backups as an export.
4. **Teacher↔student inbox:** a table `inbox_items (from_user, to_user, kind, payload, at, seen_at)` replaces the box files. Teacher–student pairs re-link once with the existing link/QR flow, now creating a server-side "connection" row. During the transition the teacher's app writes to both the table and the old box file, and the student's app reads both. `mergeItems` in `teachBox.js` already de-duplicates by key.
5. Share links: keep resolving old `#d/<fileId>` links through Drive. New links point to a public share row or file on Supabase.

## Protecting the Gemini key and controlling spend

- **Cloudflare Worker as an AI gateway.** The free plan has 100,000 requests/day, which covers years of scans; $5/month on the paid plan. For each request the Worker:
  - verifies the Supabase JWT;
  - reads the user's plan;
  - checks the monthly counter (Durable Object or a row in Supabase);
  - forwards to Gemini with the server key, streaming;
  - records tokens used, taken from Gemini's `usageMetadata`.
- **Quotas:** count pages, not requests. Example: free plan 10 song pages/month, paid 200 song pages + 40 TAB pages, teacher plan higher. A daily burst limit (e.g. 30 pages/day) stops a stolen account from draining the budget.
- **Abuse protection:**
  - Cloudflare Turnstile (free) on sign-up and on the first scan of a session.
  - The Worker's rate-limiting binding per user and IP.
  - A hard global daily spend ceiling that switches all scans to Flash-Lite, then to "try again tomorrow".
  - Set a budget alert in Google Cloud billing.
  - Signed requests from the browser add little once the JWT is checked, so skip them.
- **Entitlements:** the payment provider (see pricing.md) sends a webhook to a Supabase function that sets `plan` and `plan_until` on the profile. The Worker trusts only that row, never the client.
- **Must-do:** use the paid tier of the Gemini API. On the free tier Google uses the content to improve its products ([AI Studio pricing](https://aistudio.google.com/docs/pricing)), which is not acceptable for a paid product with children's material. Disable "hedging" on the server (or allow it only on paid plans), because it can double cost.

## Gemini cost per scan and per user

Prices from [aistudio.google.com/docs/pricing](https://aistudio.google.com/docs/pricing), fetched 2026-12-03:
- `gemini-3.8-flash`: $0.75 input / $3.75 output per 1M tokens until 2026-12-31, then **$1.50 / $7.50 from 2027-01-01**. Batch is half price.
- `gemini-3.1-flash-lite`: $0.25 / $1.50.
- `gemini-2.5-flash-lite`: $0.10 / $0.40.

Image tokens for Gemini 3 are 1,120 at the default or high resolution, 560 at medium, 280 at low ([media resolution](https://aistudio.google.com/docs/media-resolution)). Thinking tokens bill as output. All figures below use 2027 prices and add 20% for retries and hedging (estimate).

**Per scan**
- **Handwritten or printed song sheet, one photo:** ~2,150 input tokens (1,120 image + ~1,050 prompt) and ~1,000 output tokens. About **$0.013** per page; $0.0025 on 3.1 Flash-Lite.
- **Multi-page PDF song (3 scanned pages in one request):** ~4,500 input, ~2,000 output. About **$0.022 per song, ~$0.008 per page**. A text PDF costs $0.
- **TAB page (24 bars):** ~1,900 input × ~1.5 requests and ~4,000 output. About **$0.04** per page. In the worst case, when the JSON fallback runs with its large cap, up to ~$0.15. TAB is the expensive item because the answer is long, not the image.

**Per user per month**
- **Light** (5 song photos): about **$0.07**.
- **Typical** (20 song photos, one 5-page PDF, 2 TAB pages): about **$0.40**.
- **Heavy** (a teacher digitising a songbook: 150 song pages, 50 TAB pages): about **$4**. With no cap this is unbounded.

**How to cap it**
- Try `gemini-3.1-flash-lite` first for clean printed sheets and screenshots, and escalate to Flash only if parsing fails or the user taps "read again carefully". This alone saves 60–80% on song scans (estimate, needs an accuracy test on the existing e2e scan fixtures).
- Send song photos at `MEDIA_RESOLUTION_MEDIUM` (560 tokens) and keep HIGH for TAB.
- Cache by image hash, so the same page scanned twice costs nothing.
- Run PDF queue jobs through the Batch API at half price, since they are already asynchronous in `pdfQueue.js`.
- Keep reading text PDFs locally.
- Per-plan page quotas plus the global daily ceiling above.

## Hosting, storage, backups, monitoring

- **Hosting:** GitHub Pages is free and fine. Cloudflare Pages is also free and gives a custom domain and headers (CSP) more easily. A domain is ~$12/year (estimate).
- **Storage per user** (estimate): songs, setlists and practice data ~2 MB. Scan photos and recordings 20–40 MB for active users. Assume 30 MB on average: 3 GB at 100 users, 30 GB at 1,000, 300 GB at 10,000. Supabase Pro includes 100 GB, then $0.0213/GB. Move recordings to R2 ($0.015/GB, free egress) if they grow.
- **Backups:**
  - Supabase Pro keeps daily backups for 7 days. Point-in-time recovery costs $100/month, which is not needed early.
  - Add a weekly `pg_dump` to R2 from a GitHub Action (free).
  - Keep the user-side "copy to my Drive" as a second safety net.
  - The CLAUDE.md rule "everything new syncs and is in backup and restore" carries over: the restore test must run against the new adapter.
- **Error reporting:** Sentry's free Developer plan has 5,000 errors/month for one user; Team is $26/month. Hosted GlitchTip is free for 1,000 events/month and $15 for 100,000, and accepts Sentry's SDK ([sentry.io/pricing](https://sentry.io/pricing/), [free tier comparison](https://freetier.co/articles/free-error-tracking-monitoring-tiers-2026)). Strip song text and names from reports. The app's existing `diag` log is a good source of breadcrumbs.
- **Logs and usage:**
  - Worker logs (Cloudflare dashboard) for AI calls.
  - Supabase logs for auth and database.
  - A small `usage` table (user, day, pages, tokens, model) is enough for billing questions and cost dashboards.
- **Uptime:** a free monitor (UptimeRobot or Better Stack free tier) on the app, the Worker and Supabase health.
- **Email:** Resend for magic links and receipts, as above.

## Monthly cost at 100, 1,000 and 10,000 users

Assumptions (estimates): 50% of registered users are active in a month. Active users split 60% light, 30% typical and 10% heavy scanners, about $0.56 per active user on `gemini-3.8-flash` at 2027 prices with no model routing. Storage is 30 MB per user. The figures exclude payment fees (pricing.md) and the $99/year Apple fee if a store app ships.

- **100 users (~$60/month):**
  - Gemini ~$28.
  - Supabase Pro $25.
  - Cloudflare $0–5, Sentry, Resend and uptime $0, domain ~$1.
- **1,000 users (~$350/month):**
  - Gemini ~$280.
  - Supabase ~$25–40.
  - Workers $5, Resend $0–20, Sentry $0.
- **10,000 users (~$3,000/month):**
  - Gemini ~$2,800.
  - Supabase ~$110–150: Pro plus a larger compute add-on, ~200 GB extra storage and some egress (estimate).
  - Workers ~$10, Resend $20, Sentry Team $26, uptime $0–20.
  - With Flash-Lite first, medium resolution and quotas, Gemini falls to roughly $1,100 and the total to about **$1,300**.

At today's (December 2026) Gemini prices every Gemini figure is half. The 2027-01-01 price doubling is the single biggest cost risk, so build the model choice as server-side configuration in the Worker.

## One-time setup and the owner's time

- **Money:**
  - Domain ~$12/year.
  - Google brand verification is free.
  - Apple Developer $99/year, only for an App Store wrapper.
  - Optional: a few hours of a security review by a freelancer (~$300–600, estimate).
- **Owner's time** (estimate, with Claude doing most of the coding):
  - Supabase project, auth providers and access rules: 15–25 h.
  - Sync adapter and simulation tests: 25–40 h.
  - Inbox table and dual-write transition: 15–25 h.
  - Gemini Worker with quotas, Turnstile and usage table: 15–20 h.
  - Entitlement webhook: 8–12 h.
  - Monitoring and backups: 5–8 h.
  - Migration support for existing users and the teacher: 10–15 h.
  - **Total about 95–145 hours**, roughly 2–3 months part-time.
- **Ongoing:** 2–4 h/month for updates, cost checks and support at 1,000 users. More at 10,000, mostly support rather than infrastructure.

## Risks to watch

- Gemini price changes and model retirements: move the existing retired-model handling into the Worker.
- A Supabase outage stops sync; keep the local-first design so the app works offline.
- Children's data moves from users' Drives to a server you control: privacy policy, deletion and processor agreements (see legal.md). No secret ever goes into the public repo.
