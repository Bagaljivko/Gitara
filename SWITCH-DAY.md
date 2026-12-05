# Switch day (2.5.91) — runbook

Old address `https://bagaljivko.github.io/Gitara/` → new address `https://marli-3jc.pages.dev/`.
**Hard stop:** nothing here runs until the owner says "go". The owner's own move worked on 2026-12-05 (Android, via Chrome). No separate pilot: Mile moves on switch day like everyone else (owner, 2026-12-05).

## Before switch day
| Step | Who | Notes |
|---|---|---|
| ~~Owner's own move~~ (done 2026-12-05) — other devices any time; on Android the installed app hands the move to Chrome (2.5.90, hidden: Settings → About → tap the version 5×, then Settings → Data → "Nova adresa aplikacije"; or open `…/Gitara/predaja.html`) | owner | Phone, computer, iPhone if used. Check songs, students, lists, sync, sign-in at the new address. |
| Create public repo **`gitara-forwarder`** (empty), give the Claude GitHub app access to it | owner (3 min) | |
| Push `node scripts/build-forwarder.mjs` output to it (incl. `.github/workflows/pages.yml`), Pages → Source: GitHub Actions | Claude (owner only if GitHub refuses) | Live test at `bagaljivko.github.io/gitara-forwarder/` — sends no real users anywhere. |
| Forwarder check on the live test address (list below) | Claude | |
| GitHub Billing → Actions spending limit = $0 | owner (2 min) | Private repo uses free minutes (~800 of 2,000/month). |
| Decide: own domain (paid, ~€10–15/yr) instead of `pages.dev`? | owner | Must be decided before switch day — changing the address later means another full move. |

## Switch day (late evening, ~15 min)
1. **Claude:** push 2.5.91 to `main` (green `verify --release`): share links / QR / docs / README / privacy / manifest / nightly / verify → new address; GitHub Pages deploy removed from the app repo (the last github.io deployment stays up until step 2).
2. **Owner:** rename `Gitara` → `marli-app`, then immediately `gitara-forwarder` → `Gitara`. (The "not found" window starts with the first rename.)
3. **Claude:** re-run the forwarder Pages deploy; measure how long github.io/Gitara returned "not found"; run the checks below.
4. **Claude:** confirm Cloudflare still builds `marli-app` (Cloudflare's GitHub app must have the app repo selected — on 2026-12-05 it only had TOMISLAV, so Gitara pushes were never built) (push a no-op docs change only if needed — never an empty commit).
5. **Owner (after Claude's OK):** make `marli-app` private.

**Rollback (before step 5):** rename back (`Gitara` → `gitara-forwarder`, `marli-app` → `Gitara`) — the old app is served again within minutes. Nothing on users' devices is deleted at any point.

## Checks (before and after the renames)
- Fresh browser, never used MARLI: `/Gitara/#d/…`, `#pesma=…`, `#g=…`, `#c/…`, `?d=…`, `#/cas/…`, `/Gitara/` and an unknown path (`/Gitara/docs/novosti/`) → same place on the new address, full `?…#…` kept.
- `/Gitara/privacy.html` and `/Gitara/` (readable without JavaScript) load on the old address — Google's consent screen links them.
- Browser with old data: a shared song link → one tap moves the data → that exact song opens on the new address; afterwards old links go straight through.
- Installed old app (Android/desktop): opens → service worker retires → forwarder → move.
- Google sign-in (connect Drive) works at the new address — needs the new address under Authorized JavaScript origins of the OAuth client(s).
- New share links from the app point to the new address.
- Prelazak sheet: "nova adresa" rows arrive (counts only).

## Forever
- Never delete the public `Gitara` repo or turn off its Pages — old share links and printed QR codes depend on it.
- Later (owner's yes): remove the old app copy from github.io; the forwarder stays.
