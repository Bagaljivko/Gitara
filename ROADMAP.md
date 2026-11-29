# MARLI — roadmap

Where the app is going: what is being built now, what comes next, ideas under consideration, and what was decided against.
Kept by the `marli-plan` agent (on request) and updated with every release. The owner decides order and scope.

- **Status:** `building` · `mockup` (waiting for the owner's decision on a mockup) · `planned` · `idea` · `needs input` · `blocked`
- **Size:** S (a day) · M (a few days) · L (a week or more)
- **Source:** which agent or person raised it. Agent findings are unverified until marked *verified*.
- No personal data here (no emails, user IDs or student names) — this file is public.

Last updated: 2026-11-29 · current release: 2.5.76 · in testing: 2.5.77

---

## Now

| Item | Status | Size | Source | Notes |
|---|---|---|---|---|
| **Rhythm styles: check on a real guitar; score the palm slap (×)** | needs input | M | owner; teacher, QA, acoustics, design agents | Compact plan card at the top of Vežbe (next task, note, homework), notification names the plan, "plan opened" for the teacher; track handles 3/4, 6/8 and swing; three more styles. Needs a check on a real guitar. |
| **2.5.77 — song navigation** | building (in testing) | L | owner; product, QA, design agents | Learning a song belongs to the song (Pesme tab, "‹ song title", song row on every step, one "next step" after a result), "what now" after import, back to "Od nastavnika", list keeps its place, dead-link screen fixed, no back loops. Left for later: course screen under two sections, typed text lost on reload in the editor, "korak N od M" on the step row. |

## Next (agreed direction, not started)

| Item | Status | Size | Source | Notes |
|---|---|---|---|---|
| **Tuner: wrong string / wrong octave shown as in tune** | planned (owner approved tuner changes) | M | acoustics + QA agents, found independently | A string two semitones flat, or a full octave off, gets a green tick as another string. Add a "far too low ↑" hint. Confirm on a real guitar before release. |
| **Listening accuracy in games** | planned | M | QA + acoustics agents | Spider accepts a note a fifth off; the chord check accepts Dm for D (68 of 306 wrong chords in simulation). Chord switch is already reliable. |
| **Games: one-tap start** | mockup | S | game-design + design agents | Big "Play" with last/recommended settings; settings behind one row. Start button already made sticky on phones (2.5.72). |
| **Games: rewards and a visible ladder** | mockup | M | game-design agent | Milestones, "beat your best", miss sound, badges tied to real skills. New data must sync and back up. |
| **Daily session from weak spots ("Today's 3")** | mockup | M | game-design + acoustics agents | Warm-up, weakest change, song part; feeds the streak. Store slowest changes and missed notes. |
| **Teacher: "start the lesson here" card** | mockup | M | teacher agent | Weakest chord change, tempo reached, skipped steps, homework. The app already computes most of it but does not send it to the teacher. |
| **Wording pass 2** | planned | M | wording agent | "folder" vs "lista", "set lista" spelling, gendered forms, "samo/by itself" (~250 strings). 30 most visible fixes shipped in 2.5.72. |

## Later

| Item | Size | Source | Notes |
|---|---|---|---|
| **Parts per student in a class song** (Bas / Lako / Ritam / Melodija) | M | owner; teacher + game-design agents | The teacher assigns all parts. For connected students the part arrives privately; never names in a public link. After the class link. |
| **Class link from home** | S | owner | The link already works anywhere. Cannot carry sound or keep people in time; useful beside a video call. Do not call it a "virtual classroom". |
| **Saved groups, group attendance, group note** | M | teacher + product-fit agents | Owner: not in V1. One-tap attendance for everyone in a slot is the first piece to add if needed. |
| **"Level 0" before the MARLI put course** | M | teacher agent | Song 1 needs a full G, capo and a syncopated strum — too hard for a child's first week. |
| **One homework instead of two** (lesson note + tasks) | M | teacher agent | |
| **Weekly overview on the phone; parent weekly summary** | S / M | teacher agent | |
| **More tunings + custom tuning; chromatic mode** | M | acoustics + competition agents | 5 tunings today; Fender Tune has 26 for free. Tuner code — owner approval. |
| **Slow-down and A–B loop in "Uz video"** | S–M | acoustics agent | |
| **Ear training that trains the ear** (higher/lower, major/minor, intervals) | M | acoustics + game-design agents | Tap-to-answer, no microphone. |
| **Latency calibration offered before timed games** | S | acoustics agent | Bluetooth headphones make every hit "late". |
| **"Clean chord" check** (per-string, reuse Barré listening) | S–M | acoustics + game-design agents | |
| **Left-handed mode** | M | acoustics + teacher agents | No trace in the code today. |
| **Metronome: triplets, sixteenths, "silent bars"** | S | acoustics agent | |
| **Settings that should sync** (pinned chips, game difficulty, chord-change setup) | M | product-fit agent | ~60 values go into backup but never sync. |
| **Design consistency** | S each | design agent | Small tap targets, chord-check page scrolls sideways on phone, two segment styles in game setup, title colour on computers, crowded Učenici header. |
| **One pitch detector** (tuner and games use two copies) | M | product-fit agent | Tuner code — owner approval. |
| **Clean up after the move** | S | product-fit agent | Pre-move safety copy stays on devices forever; "Get songs from the old connection" row is permanent; unused texts. Cleanup release planned ~60 days after 2.5.66. |

## Ideas (not decided)

- New games: One-minute changes (S), Play-it-back melody (M), Riff of the day (M), Strum-along groove (M), teacher/class weekly challenge — completion only, no ranking of children (L). *Game-design agent.*
- Shared warm-up on the teacher's device only; anonymous class goal ("5 of 8 parts ready for Sunday"). *Game-design agent.*
- Intonation check, string-change assistant, backing drums, spaced review of learned songs. *Acoustics agent.*
- Play Store listing; starter content for new users; scanning without a personal Gemini key. *Competition agent.*
- Capo suggestion ("easier shapes with capo 2"). *Acoustics agent.*

## Decided against (and why)

| Item | Why |
|---|---|
| **Live "follow the teacher"** over Google Drive | No server. With a full class it could pause students' own sync and backup for up to 15 minutes. Needs a real server — a separate decision. *All agents.* |
| **Students seeing each other** (member lists, rankings, class streaks, group chat) | The app promises "ne vide jedni druge"; many users are children. |
| **Licensed song catalogue, video courses, invoicing/payments** | Cost and legal burden far from the app's core. *Competition agent.* |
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
| 2.5.76 | Plan card at the top of Vežbe, notification names the plan, "plan opened" for the teacher; Valcer, 6/8 ballad, Šafl (track handles 3/4, 6/8, swing) |
| 2.5.75 | Rhythm by style in the Ritam game: Um-pa, Dvojka, Rege, Rumba, Bosa nova; style card, 4 steps, result per style; a strum in a rest costs points |
| 2.5.74 | Class link ("Link za čas"): one permanent link per class from the schedule, visitor plays without sign-in, "Your class" on the device; shared links no longer deleted by another device; teacher notifications (plan, tasks, exercise, goal) open School → Progress |
| 2.5.73 | Group lesson in the schedule: one card on computers, one time with students under it on phones; counted as one lesson |
| 2.5.72 | Safer sync (failed downloads retried, student list merged, repair fixes), hidden buttons on computers, game Start on phones, plurals and wording |
| 2.5.71 | "Uz video" visible on computers; devices send what is missing after the move |
| 2.5.70 | Songbook-style scanning, parallel second model, scan reports, one-time repair after the move |
| 2.5.66–2.5.69 | Move to MARLI's own Google connection, multi-device auto-switch |
