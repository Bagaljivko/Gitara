# MARLI — roadmap

Where the app is going: what is being built now, what comes next, ideas under consideration, and what was decided against.
Kept by the `marli-plan` agent (on request) and updated with every release. The owner decides order and scope.

- **Status:** `building` · `mockup` (waiting for the owner's decision on a mockup) · `planned` · `idea` · `needs input` · `blocked`
- **Size:** S (a day) · M (a few days) · L (a week or more)
- **Source:** which agent or person raised it. Agent findings are unverified until marked *verified*.
- No personal data here (no emails, user IDs or student names) — this file is public.

Last updated: 2026-12-05 · current release: 2.5.89

---

## Now

| Item | Status | Size | Source | Notes |
|---|---|---|---|---|
| 2.5.88 | Inbox reliability: a half-moved box/plan id is stored on the synced student record (`box.nf`, `planNf`), so another teacher device reuses it instead of creating a second box. Multi-device sim: 10 failures → 0 (4 were test drift: handoff-note check, 30-min helper takeover not simulated). Remaining: occasional 3-tab duplicate sync file (flaky, 1 in 4). Watch for 4 weeks of no "missing songs" reports |
| 2.5.87 | Tab editor: fixing a note can change its string as well as the fret (teacher request); same-spot note on the target string is replaced; spec 78 |
| 2.5.86 | Teacher→student inbox fork fix: student remembers and reads all its boxes (follows `moved`, no loops, never switches to an abandoned box, 10-min scan throttle) and merges items; teacher devices don't create a new box when a read fails temporarily, check the previous box after writing and join instead of overwriting a pointer; sim scenarios fork + QA (q-oldlost, q-race, q-cycle, q-back, q-fix3, q-fix3gone). Open: 10 older sim problems in `stale`/`note` scenarios also fail before this change (sim drift, to check); a teacher's Windows PC reported 9 songs vs 95 days earlier (to check) |
| **Rhythm styles: check on a real guitar (palm slap scored since 2.5.85)** | needs input | M | owner; teacher, QA, acoustics, design agents | Styles shipped in 2.5.75–2.5.76 (Um-pa, Dvojka, Valcer, 6/8, Šafl, Rege, Rumba, Bosa nova). Needs a check on a real guitar; the palm slap (×) is not scored yet. |
| **2.5.79 — Strumming: one display, check, teacher rhythm** | shipped — needs a check with Mile | M | owner ("do all 3"); competition, guitar, teacher, design agents | Mic "Strum it" entry and replacing percentage scores for children were left for later.  |
| **2.5.78 — Today·3, quick start, tempo ladder, tuner, listening, teacher card** | shipped — needs a check on a real guitar | L | owner ("build it and we'll go from there"); game-design, acoustics, teacher, QA agents | Built without a mockup round at the owner's request. Tuner: far-off string no longer shown as another in-tune string (Auto mode cannot tell e an octave low from low E). Needs a check on a real guitar. |

## Next (agreed direction, not started)

| Item | Status | Size | Source | Notes |
|---|---|---|---|---|
| **Move hosting off public GitHub Pages → Cloudflare Pages (`marli-3jc.pages.dev`), repo private** | 2.5.90 shipped (hidden); owner's own move worked 2026-12-05; **no Mile pilot (owner: treat him like everyone)** — **2.5.91 switch day waits only for the owner's "go"** — see SWITCH-DAY.md | L | owner (2026-12-05) | Free. Old address `bagaljivko.github.io/Gitara` stays forever as a forwarder (new small public repo "Gitara"); the app repo is renamed and made private. Drive data and sync do not move — only the address. Steps: **2.5.90** backups first (required: confirmed full Drive copy, or a saved file for users without Drive; moving is locked until then) + both addresses work + handoff page (same-browser copy old → new, add-only by id, never overwrites, per-type count check, "backup OK"/"move OK" to the Prelazak sheet with device ID and counts only). Owner sets up Cloudflare project + Google console origin/key referrer. **2.5.91** switch day only when most active devices show "backup OK": share links/QR to the new address, docs, README, privacy, manifest, nightly; repo private; forwarder also retires the old service worker. Plus code protection: private repo, copyright line in Settings → About and short terms of use, tighter minification (bundle, inline `index.html` script). |
| **Move safeguards (lessons from the 2.5.66 Google move)** | planned | — | owner: "very likely we mess something up" | 1) stale device never wins — handoff only fills an empty/new address, sync rules unchanged; 2) lists merged by id, never replaced whole; 3) count per type (songs, deleted, students, lists, folders, practice, courses, key, device items) — mismatch stops, nothing switches; 4) "done" recorded only after the check passes; 5) no dialogs under the handoff screen (browser test, phone + computer); 6) teacher↔student links unchanged (same Drive files and boxes); 7) full backup first, required; 8) unclear answer = "not done", never "empty"; 9) staged rollout, watch the sheet; 10) copy, never move — old data kept forever, handoff can be redone. Tests: completeness (every field of every record survives backup → restore), multi-device sim (stale device after switch, two addresses on two devices, interrupted handoff), planted missing song/student must stop the handoff. |

## Later

| Item | Size | Source | Notes |
|---|---|---|---|
| **Live class: "follow the teacher"** (everyone sees the teacher's screen/song in real time) | L | owner (2026-12-05: "something we want to do in the future") | Needs a real server — Drive polling is too slow and could pause students' own sync and backup. When we get to it: run the services scout (free options, children's privacy, data region), keep it optional on top of the no-server base (offline and own-Drive keep working without it). |
| **One pitch detector** (tuner and games use two copies) | M | product-fit agent | Decided not to merge (2.5.82): the games' copy is deliberate so game changes can never affect the tuner; the core (yin) is already shared in audio.js. Chromatic mode reuses the games' any-note mode instead. |
| **Clean up after the move** | S | product-fit agent | Pre-move safety copy stays on devices forever; "Get songs from the old connection" row is permanent; unused texts. Cleanup release planned ~60 days after 2.5.66. | Not before late January 2027 (2.5.66 shipped 2026-11-27). |

## Ideas (not decided)

- **Android app without the Play Store** (after the move): a thin TWA shell around `marli.pages.dev`, APK downloaded from our site. Same data as the browser on that phone, updates itself; needs `/.well-known/assetlinks.json` (possible on the new host, not on github.io). iPhone stays a PWA (no free alternative).
- **Scan instructions on a server** (parked): a free Cloudflare Worker could hold the AI scan prompts so they are not in the app code. Only if the prompts are worth protecting; the user's Gemini key must not pass through us. Tuner, games and songs stay on the phone (real time, offline).
- **Test suite: sum of spec times vs. wall time** (parked by owner, 2026-12-05).

- **Show a song on a TV** (owner: "we need to think more about this" — nothing built). What we know: *Chromecast* — Chrome (Android, computer) can cast a page straight to a Chromecast; needs a real-device test. *Apple* — AirPlay Screen Mirroring to Apple TV / AirPlay TVs; a website cannot start it, the app could only show steps. *Samsung* — Smart View from Samsung phones; most Samsung TVs from 2018 also accept AirPlay. *TV browser* — a TV cannot scan a QR code and the song link is ~70 characters to type; a short code needs a paid server (out). Open questions: which TVs do teachers/students have; is a guide enough or is a real Cast button expected; class only or at home too. Today: Sviraj full screen + the phone's own screen mirroring already works.



## Decided against (and why)

| Item | Why |
|---|---|
| **Students seeing each other** (member lists, rankings, class streaks, group chat) | The app promises "ne vide jedni druge"; many users are children. |
| **Licensed song catalogue, video courses, invoicing/payments** | Cost and legal burden far from the app's core. *Competition agent.* |
| **Left-handed mode** | Owner: not needed. |
| **Paid services** (Play Store listing, scanning without a personal Gemini key via a server, short TV codes) | Owner: no paid services. Everything stays free: own Google Drive, own Gemini key. |
| **Microphone scoring in a room full of guitars** | It would credit a neighbour's playing. *Game-design agent.* |

## Known limits

- Class link: lessons on the same weekday and time share one link (a class = day + time). If two devices create a link for the same class in the same few seconds, the losing device removes its own file on its next background check.
- Class link: a visitor needs internet to open it (songs are not kept offline unless saved to their library).
- An item deleted more than 90 days ago can come back if a device slept through the whole period. Rare; documented in `tests/staleDevice.test.mjs`.
- If the first device to move to the new Google connection has no working old access, student mailboxes move later (another device takes over after 30 minutes).
- The Diagnostics report is partly Serbian for English users (it is a support report).

## Class link — agreed shape (V1)

- "Link za čas" row in the schedule's lesson dialog: copy / share / QR (full screen for a TV).
- Opens an "open and play" page: one "▶ Sviraj" button and a numbered song list; no import wording, no sign-in.
- Temporary class view: nothing is saved on the visitor's phone; "Sačuvaj u moje pesme" per song.
- Play view for visitors: large "3 / 6", "Kapo 2 · G" chip, no metronome or auto-scroll.
- One link across the teacher's devices (its own synced item), "Resetuj link"; songs only in the public file.
- Open questions for the teacher: what do the children look at in the room (own phone, TV, paper)? Do different children already get different jobs in one song?

## Recently shipped

| Version | What |
|---|---|
| 2.5.90 | Move to the new address, hidden until switch day: `predaja.html` (old address; backup first — Drive copy ≤3 days or a saved file), new window + exact-origin postMessage, receiver `#/prijem` before the app boots: empty address = exact copy as a NEW sync device (same data and sign-in; never writes into the old address's Drive files), otherwise add-only for what the new address never saw (nothing deleted comes back, its own sign-in and device stay); item-by-item check, undo on mismatch, "done" only after the check; old address locks (other tabs too); "Move again" adds only what's missing; iPhone file route (Restore from a file); Prelazak sheet events (counts only); a stuck move reports itself (device ID, type, version, timings); installed Android app hands the move to Chrome (the app is paused when it opens a window). Same page is the switch-day forwarder (`scripts/build-forwarder.mjs`): every old share link → same place on the new address, data moved first. Backup completeness test; single build script for GitHub/Cloudflare/tests; inline `index.html` scripts minified; copyright in About. Pilot unlock: 5 taps on the version in About (old address) |
| 2.5.89 | Diagnostics: optional note before sending, report folded under "What gets sent"; one shared log writer masks keys/tokens/emails; feedback same-millisecond loss fixed; browser tests never reach the real sheet; new unit tests (backups, migration resume, sync, feedback) |
| 2.5.85 | Weekly class challenge + optional group goal (teacher sees only counts, no names/ranking), "Warm-up for everyone" (G C D Em on the teacher's device), class-link note for remote lessons; spaced review of learned songs (7/14/30/60 days); strings (date, 90-day reminder, steps); intonation check (12th-fret harmonic vs fretted, games' detector, tuner untouched); One-minute changes, Ear → Melody, Riff of the day, mic "Strum it" from a song, palm slap scored; metronome drums + "I strum" mute; children's mode (stars + word). Capo suggestion and starter content already existed ("Lakša verzija", MARLI put + Level 0) |
| 2.5.84 | Short tour of what's new after an update (cards, "Show ›", once per version, also in What's new); group lessons card in the teacher tour |
| 2.5.83 | Wording pass 2: "lista" for song groups (folder only for Drive), "set lista" / "setlist" spelling, gender-neutral Serbian, "automatski" instead of "samo/sam", plural fixes (~240 strings) |
| 2.5.82 | Tuner: 6 more tunings, Custom tuning (per-string −/+, synced), Chromatic mode (any note, with octave; uses the games' any-note detector so string tuning is unchanged); parts per student in a class song (private, via inbox) |
| 2.5.81 | Level 0 before MARLI put; one homework (note + tasks); group lesson attendance + group note (phone too); saved groups; teacher weekly overview on phone; report for parent; practice settings sync; design consistency pass |
| 2.5.80 | Metronome subdivision + silent bars, ear training without mic (higher/lower, major/minor, interval), Clean chord (string by string), sound-delay offer after late rounds, Play-along slow-down + A–B loop, aligned part rhythms |
| 2.5.79 | Strumming: one pattern display everywhere (beats, 1 e & a, faint-arrow rests, swing label, on stage), quiet pattern check, typed stroke order recognized, rumba/bossa fixed; teacher sets rhythm + tempo in a song task, student practises it, teacher sees clean tempo |
| 2.5.78 | Danas · 3 vežbe, quick start, tempo ladder, tuner far-off string, game listening fixes, teacher lesson-start card |
| 2.5.77 | Song navigation: learning stays with the song, one back rule, "next step" after a result, "what now" after import, list keeps its place, dead-link screen fixed; Ritam "Učitavanje…" fix; palm-slap tip |
| 2.5.76 | Plan card at the top of Vežbe, notification names the plan, "plan opened" for the teacher; Valcer, 6/8 ballad, Šafl (track handles 3/4, 6/8, swing) |
| 2.5.75 | Rhythm by style in the Ritam game: Um-pa, Dvojka, Rege, Rumba, Bosa nova; style card, 4 steps, result per style; a strum in a rest costs points |
| 2.5.74 | Class link ("Link za čas"): one permanent link per class from the schedule, visitor plays without sign-in, "Your class" on the device; shared links no longer deleted by another device; teacher notifications (plan, tasks, exercise, goal) open School → Progress |
| 2.5.73 | Group lesson in the schedule: one card on computers, one time with students under it on phones; counted as one lesson |
| 2.5.72 | Safer sync (failed downloads retried, student list merged, repair fixes), hidden buttons on computers, game Start on phones, plurals and wording |
| 2.5.71 | "Uz video" visible on computers; devices send what is missing after the move |
| 2.5.70 | Songbook-style scanning, parallel second model, scan reports, one-time repair after the move |
| 2.5.66–2.5.69 | Move to MARLI's own Google connection, multi-device auto-switch |
