# Market: who would pay for MARLI, and how many

## Takeaway

- **Start with private guitar teachers in Serbia and the ex-YU region, and charge the teacher.** The teacher side is what makes MARLI different (student inbox, homework, practice summaries, group lessons, parent report). One teacher brings 10–30 students and their parents, so the teacher is both the customer and the way to reach everyone else.
- **Parents of children taking lessons come second.** They already pay for lessons and want to see progress. Reach them through the teacher, not with ads.
- **Self-taught beginners and returning players who speak Serbian/Croatian/Bosnian come third.** They pay for **scanning** (it costs Gemini money) and ex-YU songs. Each one pays little and converts rarely.
- **Music schools and a global English launch belong in year 2 or later.** Schools buy slowly and with public money. The global market is crowded and MARLI has no marketing budget.
- **Year-1 paying users (estimate): low ~100, mid ~400, high ~1,200.** At a mixed average of about €25 a year, that is roughly €2.5k / €10k / €30k a year. It is enough to cover hosting and AI costs and to show whether people will pay. It is not a living yet.

## Base numbers

- **Region:** Serbia 6.59M ([RZS via N1](https://n1info.rs/vesti/u-srbiji-u-2024-godini-37000-stanovnika-manje-nego-prethodne/)), Croatia ~3.85M, Bosnia and Herzegovina ~3.2M, Montenegro ~0.62M. That is about **14.3M residents**. The ~20M figure in the brief includes the diaspora, who are easier to reach online and earn more.
- **How many people play guitar:** Fender's survey-based figure is ~10% of people saying they "can play". It is self-reported and disputed ([JustinGuitar forum discussion](https://community.justinguitar.com/t/how-many-people-around-the-globe-play-the-guitar/313968)). Fender/YouGov counted 16M new US players in two years during the pandemic, about 2.4% of the population a year ([Fender newsroom](https://www.fender.com/newsroom/272096-16-million-americans-learned-to-play-guitar-in-the-last-two-years-why-and-who-are-they/)). Fender's CEO says 90% of beginners quit in the first year ([MusicRadar](https://www.musicradar.com/news/90-of-beginner-guitar-players-give-up-within-a-year-says-fender)).
- **What I assume for the region (estimate):** 3% play at least occasionally, which is **~430k people**. About 0.5% of the population starts learning each year, which is **~70k new learners a year**. I use far less than the US figure because the US numbers come from a pandemic boom and local incomes are lower.
- **Incomes:** Serbia's average net salary is about €1,000 a month and the median about €800 ([N1/RZS, Sept 2026](https://n1info.rs/english/news/statistics-office-says-average-salaries-in-september-1000-euro)). BiH is lower and Croatia higher (it uses the euro).
- **Paying online:** Serbia has 12.2M payment cards. Online card purchases grew from 82M in 2024 to 110M in 2025, up 34% ([NBS 2024](https://nbs.rs/export/sites/NBS_site/documents-eng/platni-sistem/pregled-pu-ien/pu-ien_e_IV_24.pdf), [NBS 2025](https://www.nbs.rs/export/sites/NBS_site/documents-eng/platni-sistem/pregled-pu-ien/pu-ien_e_IV_25.pdf)). Cards are not the obstacle. Habit is: people are used to paying once, not to subscriptions. Annual plans and one-time packs will sell better than monthly plans. Payment providers are covered in infrastructure.md.
- **What a lesson costs:** I found no guitar-specific price list. School-subject tutoring in Serbia costs 1,200–2,000 RSD (€10–17) an hour ([021.rs/N1](https://www.021.rs/info/srbija/437084/pocinju-pripreme-za-malu-i-veliku-maturu-za-privatne-casove-se-izdvaja-i-do-80000-dinara)), and guitar lessons are probably similar (estimate). The same article says families spend up to 80,000 RSD preparing a child for exams, so parents do pay for education.

## Segment 1: Private guitar teachers (best first segment)

- **Size (estimate):** about 1 private guitar teacher per 5,000–8,000 people. This includes music-school teachers who also teach privately, and the small academies attached to guitar shops. That gives **~800–1,300 in Serbia and ~1,800–2,900 in the region**. I found no registry, so this is a guess anchored on the school numbers below and on Belgrade directories ([planplus.rs](https://www.planplus.rs/beograd/muzicke-skole)).
- **Willingness to pay:** high relative to income if MARLI saves time or keeps students. A teacher with 15 students at ~€12 a lesson, once a week, earns about €720 a month. A €4–6 monthly plan is under 1% of that. For comparison, the admin tool My Music Staff charges about $16.95 a month ([Capterra](https://www.capterra.com/p/148451/My-Music-Staff/pricing/)). It handles admin only and has no guitar teaching tools.
- **What they would pay for (checked in `src/teach*.js`, `src/class*.js`, `src/schedule.js`):**
  - sending songs, setlists, plans and homework to a student's inbox;
  - seeing students' practice summaries and recordings with comments;
  - attendance, the schedule with .ics export, and group lessons (parts of a song per student, the weekly challenge);
  - the parent report;
  - scanning their own handwritten or printed song sheets into editable songs. Many local teachers keep paper songbooks of ex-YU songs.
- **How to reach them:** directly. Contact music-school guitar departments, guitar shops (for example [GuitarSalon](https://www.halooglasi.com/oglasi/GuitarSalon-Beograd)), local Facebook and Viber groups for guitarists, and word of mouth. The current teacher using MARLI with real students is the proof case.
- **Conversion (estimate):** 10–25% of teachers who try it for a month, because the product is shown to them and their students stay on it. Expect ~1–3% for a cold ad.

## Segment 2: Parents of children taking lessons

- **Size (estimate):** take ~15–25 children per private teacher, plus ~5k guitar pupils in Serbian music schools (see below). That gives **~20–35k children in Serbia and ~50–80k in the region** learning guitar formally.
- **Willingness to pay:** moderate, €15–30 a year. They pay when they can see progress and the child keeps practising.
- **What they would pay for:** children's mode, streaks and games (Spider, chord changes, ear training), the parent report, and seeing homework from the teacher at home.
- **How to reach them:** through the teacher. The teacher invites the student by link or QR, and the parent sees the paid tier there. A school or teacher plan that already covers the student is simpler still.
- **Conversion (estimate):** 10–20% of families whose teacher uses MARLI. Close to 0% through ads.

## Segment 3: Self-taught beginners

- **Size (estimate):** about 60% of ~70k yearly starters learn on their own from YouTube and chord sites, so **~40k a year**. The local chord site pesmarica.rs gets about 0.35–0.5M visits a month, 64% of them from Google search ([Semrush](https://tr.semrush.com/website/pesmarica.rs/overview)). That shows the demand for ex-YU chords.
- **Willingness to pay:** low, about €10–20 a year or a one-time pack. Ultimate Guitar Pro charges $99.99 a year ([UG help](https://help.ultimate-guitar.com/en/articles/6741579-how-much-does-the-subscription-cost)), which is far above local habits.
- **What they would pay for:** scanning (screenshots of chord sites, handwritten sheets, TAB) and the "MARLI put" 30-song path. The tuner and the dictionary should stay free.
- **How to reach them:** short guitar videos in Serbian (TikTok/Instagram/YouTube), search pages for "akordi + song", and the share links and QR codes the app already makes.
- **Conversion (estimate):** 1.5–3% of installs. RevenueCat's median download-to-trial rate is 6.2% across apps ([RevenueCat 2025](https://www.revenuecat.com/state-of-subscription-apps-2025)). Education is among the hardest categories ([9to5Mac on the 2026 report](https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/)), and most trials do not convert.

## Segment 4: Returning players

- **Size (estimate):** about 10% of the ~430k occasional players try to get back to it each year, so **~40k**. They are often 30–50 and have more money than beginners.
- **What they would pay for:** scanning their old songbooks, setlists and the full-screen "Sviraj" mode for evenings with friends, PDF export, and the tuner with alternate tunings.
- **Reach and conversion (estimate):** the same channels as beginners, plus "bring your old songbook back to life" messages. About 2–4% of installs, a bit higher than beginners because they have more money and a clear need.

## Segment 5: Music schools

- **Size:** Serbia has ~70 primary and ~30 secondary music schools ([Wikipedia](https://en.wikipedia.org/wiki/Music_schools_in_Serbia); undated, should be checked with the Ministry). Croatia has about 125–137 music schools with ~18k pupils ([DZS](https://podaci.dzs.hr/2024/en/76964)). For BiH and Montenegro I assume ~60 (estimate; Montenegro publishes enrolment on [data.gov.me](https://data.gov.me/dataset/broj-ucenika-osnovne-muzicke-skole-skolska-2024-25)). That is **~300 schools in the region**.
- **Guitar inside them (estimate):** about 10–15% of pupils study guitar, with 2–4 guitar teachers per school. In Serbia that is ~5k guitar pupils and ~200–400 teachers.
- **Willingness to pay:** real but slow. Public schools need invoices in local currency, a procurement process and a principal's approval. Teachers there are better reached one at a time, as Segment 1.
- **Conversion (estimate):** 1–3 paid pilots in year 1. Treat this as a year-2 channel. Details are in schools.md.

## Serbia and the Balkans versus a global English launch

- **Balkans:** small and poorer, but MARLI is close to alone here. It has a Serbian interface, Serbian note names (H, Fis), ex-YU songs from scanning, and a teacher who uses it. The owner can reach people personally. Prices have to be low, about €2–5 a month or €15–40 a year, but competition is weak and word of mouth works.
- **Global English:** huge, but the players are well funded. Yousician had $50M revenue in 2020 ([TechCrunch](https://techcrunch.com/?p=2144906)). Fender Play reportedly has ~200k paying subscribers ([Peter Fisk, secondary source](https://www.peterfisk.com/?p=26587)). Ultimate Guitar has ~11M registered users ([Wikipedia](https://en.wikipedia.org/wiki/Ultimate_Guitar)). With no ad budget, MARLI's only real way in is the **teacher niche**: English-speaking private guitar teachers who want homework and practice tracking. Even there, without paid marketing, expect tens to low hundreds of payers in year 1 (estimate).
- **Diaspora:** Serbian and Croatian speakers in Germany, Austria, Switzerland and the Nordics. They have higher incomes, the same songs and pay by card. Cheap to reach through the same local channels.

## Ranking and year-1 estimate

1. **Private guitar teachers (Serbia, then the region and diaspora):** paid teacher plan, students free or cheap.
2. **Parents of their students:** a family/child upgrade sold through the teacher's invitation.
3. **Serbian-speaking self-taught and returning players:** scanning packs or an annual plan, found through ex-YU chord search and short videos.

**Year-1 reachable paying users (estimates, with the arithmetic):**

- **Low (~100):** 150 teachers try it and 10% pay (15). Their ~200 active students' families convert at 10% (20). 3,000 self-taught installs convert at 2% (60). Global: a handful.
- **Mid (~400):** 400 teachers try it and 15% pay (60). ~900 student families convert at 15% (135). 8,000 installs convert at 2.5% (200). No school pilot. About 405 paying users in all.
- **High (~1,200):** 800 teachers try it and 25% pay (200). ~3,000 student families convert at 20% (600). 15,000 installs convert at 3% (450). 2 school pilots. Global: ~50.

**What has to be true:** sync and teacher boxes must be reliable before charging anyone (Drive/OAuth fragility is the main risk to trust). Scanning should be the clearest paid feature, because the owner's Gemini key currently pays for everyone.
