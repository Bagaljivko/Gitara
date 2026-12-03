# MARLI monetisation research — crew brief

Research and planning only. Nothing in the app is changed by this work. Every file in this folder is written in
English, short paragraphs and bullets, no tables. Figures must say where they come from (link or "estimate, because …").

## What MARLI is today (checked in the code, release 2.5.87, 2026-12-02)

- **Product:** a guitar app for students, children (with parents) and teachers. Serbian (default) and English UI.
  Brand "MARLI" (repo name Gitara). Copyright Ilija Milutinović, all rights reserved (LICENSE); repo is public on GitHub.
- **Tech:** buildless static PWA (vanilla ES modules, ~47k lines of JS in `src/`, ~195 files), service worker,
  IndexedDB on the device, hosted free on GitHub Pages (https://bagaljivko.github.io/Gitara/). No server of its own.
- **Data:** stays on the device; optional sync + daily backups to the user's own Google Drive
  (`drive.file` + `drive.appdata` scopes, Google OAuth in the browser). Teacher↔student exchange goes through small
  JSON "box" files on the teacher's/student's Drive, read publicly with a restricted browser API key.
- **AI:** song scanning uses Google Gemini (default model `gemini-3.8-flash`, user can pick another) called directly from
  the browser. Each user pastes their own Gemini API key in Settings (stored on device, synced as a "secret").
  In practice the owner's key is what the owner and the people he set up use. There is no proxy, no rate limit, no billing.
- **Main features:** tuner (many tunings, chromatic, harmonic/intonation check); chord recognition, chord dictionary,
  metronome with drums and strum patterns; song library (chords over lyrics, transpose, capo, key wheel, autoscroll,
  sections, lists/folders, setlists, full-screen "Sviraj"/stage mode with pedal page turn, PDF export, sharing via link/QR);
  **scanning** of handwritten/printed sheets, screenshots, PDFs and guitar TAB into editable songs (Gemini) with a
  "check and correct" step; TAB songs with playback; YouTube play-along; practice games (Spider, chord changes,
  rhythm/strum with mic scoring, ear training, scales, barré, song practice hub with steps, streaks, children's mode);
  courses ("MARLI put" 30-song path, Level 0, own courses); progress/statistics.
- **Teacher side (big and unusual):** connect students by link/QR, send songs/setlists/plans/homework/exercises to a
  student's inbox, lesson notes, attendance, schedule with regular slots and .ics, group lessons (class link, parts in a
  song per student, weekly challenge, warm-up), student practice summaries, parent report text, recordings with comments.
- **Users today:** a small circle in Serbia — the owner, a guitar teacher (Mile) using it with real students on several
  devices, and those students. Feedback goes to a private Google Sheet. Do not use or quote any personal data.
- **Known pain:** Google Drive / OAuth fragility across devices (a migration to a new Google project in 2.5.66 needed a
  lot of work), a public browser key, no accounts, no payments, no analytics.

## Where to look in the repo

- `README.md`, `ROADMAP.md` (shipped, decided-against), `src/whatsnew.js` (release notes), `privacy.html`, `LICENSE`.
- `src/gemini.js` (scanning prompts and calls), `src/drive.js` + `src/sync*.js` (sync), `src/teach*.js`, `src/class*.js`,
  `src/schedule.js` (teacher), `src/practice*.js` + `src/p*.js` (games), `src/tuner.js`, `src/audio.js` (mic).
- Existing agent briefs worth reusing: `.claude/agents/marli-konkurencija.md` (competition), `marli-nastavnik.md`
  (pedagogy/teachers), `marli-sinhronizacija.md` (sync/data), `marli-ideje.md`; from the owner's TOMA repo:
  `toma-skeptic`, `toma-integrations-legal`, `toma-tech-privacy` (copies in `/home/user/bagaljivko/toma/.claude/agents/`).

## Files

market.md · competitors.md · pricing.md · schools.md · infrastructure.md · app-changes.md · app-stores.md · legal.md ·
growth.md · gaps.md · rebuttals.md · summary.md
