# MARLI — services

Outside services the app uses, who owns them and what they cost. No secrets here (keys live in Script Properties,
GitHub secrets or on the user's device). Kept up to date with every change that adds or removes a service.

Last checked: 2026-12-05 (services scout: no database, login or storage service needed — data stays on the device
and in each user's own Google Drive, with backup and restore).

| Service | What for | Plan / cost | Limits that matter | Notes |
|---|---|---|---|---|
| Cloudflare Pages (`marli` → **https://marli-3jc.pages.dev**) | Hosting the app (from 2.5.90; switch day 2.5.91) | Free | 500 builds/month and 1 at a time **per account, shared with Tomislav**; 20,000 files, 25 MiB per file (MARLI: ~460 files, ~26 MB); static requests unlimited | Builds `node scripts/build-site.mjs` → `_site`, production branch `main` only. No Functions, no Access. Private repo works on Free. |
| GitHub Pages (`bagaljivko.github.io/Gitara`) | Old address; stays forever as a forwarder after switch day (**never delete the public `Gitara` repo or its Pages** — old share links and printed QR codes depend on it) | Free | Public repo | Until switch day: same build script (`deploy.yml`). After: `scripts/build-forwarder.mjs` output (forwarder page, privacy page, retiring service worker; no app code). |
| GitHub Actions | Tests on push, nightly full suite | Free | 2,000 min/month once the repo is private (nightly ≈ 360) | |
| Google Cloud project "MARLI" | Sign-in (OAuth client "MARLI web"), Drive API, YouTube Data API; public share key (`SHARE_API_KEY`, referrer-restricted) | Free | API quotas per project | Authorized origins / key referrers: github.io and the Cloudflare address. |
| Each user's Google Drive | Sync, backups, recordings, sharing, teacher–student boxes | User's own (free 15 GB) | User's storage | We never hold user data. |
| Gemini API | Scanning songs, suggestions | User's own key | User's own quota | Key stays on the device / user's Drive. |
| Apps Script "MARLI Pomoćnik" | Silent sign-in token refresh | Free | Apps Script quotas | Client secret only in Script Properties. |
| Apps Script feedback (sheet "MARLI utisci") | Feedback, diagnostics, Prelazak rows | Free | Apps Script quotas | Rows identify people only by ID. |

Not used, on purpose: Supabase (would hold teachers' and children's data centrally; one free slot left, used by
nothing yet), Cloudflare Access (would put a login wall in front of students; 50 users shared with Tomislav).
Future live class ("follow the teacher") would need a real server — see ROADMAP "Later".
