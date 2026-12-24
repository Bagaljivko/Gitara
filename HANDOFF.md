# Handoff: Gitara (old address of MARLI)

This repo is only a forwarder. The app lives in the private `Bagaljivko/marli-app` repo; start with its
`docs/HANDOFF.md`. Last checked: 2026-12-24.

## What it does
Every old link (`bagaljivko.github.io/Gitara/...`: shared songs, teacher and class links, printed QR codes) opens the
same place at https://marli-3jc.pages.dev. A device that still has data at the old address moves it first.

## Rules
- **Never delete this repo or turn off its GitHub Pages.** Old links and printed QR codes stop working for good.
- **Never put app code here.** The pages are generated: change `tools/forwarder/` or `scripts/build-forwarder.mjs` in
  `marli-app`, and test it there. Don't edit the generated files here by hand.
- The build empties this folder first (all but `.git`). After it, bring back what it doesn't make:
  `git checkout -- .claude HANDOFF.md README.md`.
- Moving someone's data is the risky part (`predaja.html`, `src/handoff.js`). A mistake can lose their songs.
- A push to `main` publishes at once (`.github/workflows/pages.yml`). Work on a branch and open a PR.
- The repo is public: no personal data, no secrets.
- `.claude/hooks/guard.mjs` blocks force pushes and asks before work is thrown away.

## Working on it together
Claim a GitHub issue first (assign yourself, label `in-progress`), use your own branch, and check the other open PRs.
