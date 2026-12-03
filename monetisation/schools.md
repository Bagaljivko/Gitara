# Schools and teachers (B2B)

## Takeaway

- **Teachers are MARLI's best channel, not its best revenue line.** One teacher brings 15–25 students (and their parents) into the app. Charge teachers little, and use them to fill the student side.
- **Charge for the teacher, keep students free.** That is the norm in the market. Fender Play EDU and Musicca are free for schools. Practice Space's teacher app is free. Studio tools charge the teacher about $15–20 a month.
- **Independent teachers can pay today. Schools cannot, yet.** MARLI has no school account, no admin view, no way to move a class to another teacher, and sends everything through each teacher's private Google Drive. A school cannot rely on that.
- **Year-1 revenue is realistic at about €1–4k** (estimate, worked out below). The real prize is 300–800 students reached through teachers.

## What exists today (checked in the code)

The teacher side is real and unusually deep for a free app.

- **Connect a student:** invite by link or QR (`src/teach.js`). A child connects with a parent's Google account (`docs/vodic/index.html`).
- **Send things, with no messaging app needed:** songs, setlists, plans, homework and replies to requests go into a per-student "box" file on the teacher's Drive (`src/teachBox.js`, up to 300 songs per send). There is a fallback of sending as a link over Viber or WhatsApp.
- **Lessons:** a lesson note ("what we covered" plus homework), a practice goal, next-lesson reminders, and student replies (OK / Will practise / Don't understand) with "seen" status (`src/lessons.js`).
- **Learning plans:** ready templates and week-by-week tasks (a game, a chord pair, a song part with rhythm and tempo, a scale). Tasks tick themselves from the student's practice results (`src/plan.js`, `src/planView.js`).
- **Schedule:** regular slots (weekly or every two weeks), a second slot, one-off lessons, move or cancel with a notice to the student, and export to `.ics` or Google Calendar (`src/schedule.js`).
- **Attendance:** filled in automatically from the schedule and lesson notes, with one-tap corrections and monthly summaries (`src/attendance.js`).
- **Group lessons:**
  - a group forms by itself when students share the same slot;
  - a permanent public "class link" with no names (`src/classLink.js`);
  - parts in a song per student (`src/classParts.js`);
  - a weekly challenge that shows the teacher only counts, never names (`src/classChallenge.js`);
  - a warm-up and a group note.
- **Visibility:** practice days, streak, time per song, games and homework. Students opt in with "Share progress", so it is not a default. Recordings come with text or voice comments. A desktop dashboard shows "Needs attention" and idle students (`src/teachView.js`).
- **Parent report:** a short weekly text that the teacher copies or sends. Nothing is sent or stored automatically (`src/teachReport.js`).
- **Scanning handwritten material** into editable songs, using Gemini. This is a strong teacher hook: in Serbia, teachers' own song sheets are mostly paper.

## What teachers and schools would pay for

In order of willingness to pay (judgement, based on what studio tools charge for):

1. **Less admin time.** Schedule, attendance and reminders. This is what My Music Staff sells.
2. **Seeing who practised.** Progress and homework that ticks itself are the strongest argument to parents that lessons are working.
3. **Scanning and sending their own material.** No competitor turns a handwritten chord sheet into a playable song in the student's app.
4. **Parent communication.** The report text exists. A parent-facing view does not.
5. **Group lesson tools.** These are niche but distinctive (parts per student, a challenge with no ranking).

## What is missing before a teacher or school can rely on it

- **Reliability of the Drive inbox.** It depends on OAuth, a public browser key and file pointers across devices. Release 2.5.86 had to fix inbox "forks", and `ROADMAP.md` still lists 10 open simulation failures and a teacher's PC that showed 9 songs instead of 95. A paying teacher will judge the product on "did my homework arrive?". This needs to be fixed first.
- **Data ownership.** Student records, notes and boxes live on the teacher's personal Drive. If a teacher leaves a school, the school loses everything, and nothing hands a class over to another teacher. Schools will ask about this first.
- **School structure.** There is no school or organisation account, no admin dashboard, and no multiple teachers sharing students (e.g. guitar plus music theory). Students cannot be imported from a list (CSV or a school register), and there is no term or year rollover.
- **Billing parents.** There are no invoices or lesson-fee tracking, though attendance already exists. This is the core of My Music Staff ($16.95 a month, plus $4.95 per extra teacher, with unlimited students) ([mymusicstaff.com/pricing](https://www.mymusicstaff.com/pricing/)).
- **Scanning for a school.** Scanning uses each user's own Gemini key. A school cannot buy scanning for 5 teachers without a proxy and quota (see `infrastructure.md`).
- **Privacy paperwork for children.** Schools will need a written statement of what data is held and where: Serbia's ZZPL, and GDPR for EU schools. A data-processing agreement is a likely request. The design is privacy-friendly (no student names in public links, progress only by opt-in), but it is not written up for a school (see `legal.md`).
- **Support.** A named contact, a guide (`docs/vodic` exists, in both languages), and a response promise during term time.

## Licence models

- **Free students, paid teacher (recommended first).** Students and parents stay free. The teacher pays for "Teacher Pro": more than about 3 students, plans, attendance, reports, group tools and a scanning quota. Suggested price: **€4–5 a month or €39–49 a year**. In Serbia, quote it in dinars, about 500 RSD a month. This is below My Music Staff and MakeMusic Studio ($19.95 a month list) ([studio.makemusic.com/pricing](https://www.studio.makemusic.com/pricing)), because MARLI does not do billing. Keep a free tier of about 3 students so every teacher can start.
- **Per seat.** Flat for Education charges $99 per teacher per year plus $6 per student per year. MakeMusic Cloud lists $39.99 per teacher per year and $13.99 per student per year ([search summary, flat.io/edu/pricing](https://flat.io/edu/pricing), [makemusic.com/pricing](https://www.makemusic.com/pricing/)). Per-student fees suit US districts. In Serbia they would push the cost onto families, so avoid them.
- **Per-school flat fee.** One price per school per year (for example €300–600) covers all teachers and students in a department, plus the admin view and data handover. Only offer it once the missing pieces above are built.
- **Free with a paid student upgrade.** This is the Yousician route: its teacher programme has ended ([yousician.com/schools](https://yousician.com/schools), summarised by search; the page blocks fetching). Fender Play EDU is completely free for schools, to win students into consumer plans ([education-support.fender.com](https://education-support.fender.com/hc/en-us/articles/47462668665243-FAQs)). Musicca is free for schools ([musicca.com/schools](https://musicca.com/schools/introduction)). The Practice Space teacher app is free ([App Store](https://apps.apple.com/app/id1477106977)). Lesson: **big players treat teachers as distribution**. MARLI cannot win on content price, so it should win on fit: the Serbian language, the teacher's own scanned songs, and a whole lesson week in one app.
- Tonara's current pricing could not be confirmed. A third-party tracker lists "from $9.99 a month" ([subger.com](https://subger.com/en/service/tonara)).

## Serbia and the Balkans

- **Public music schools.** Serbia has roughly 70 primary and 30 secondary music schools, many with satellite branches ([Wikipedia, unverified figure](https://en.wikipedia.com/wiki/Music_schools_in_Serbia)). Guitar is a standard department. A guess for a typical guitar department is 3–6 teachers and 60–150 students (estimate: about 15–25 students per teacher in classical one-to-one teaching). The curriculum is classical guitar from notation, so the fit is homework, attendance, practice visibility, the metronome and the tuner, more than chords-over-lyrics.
- **How public schools buy.** Purchases of goods and services below 1,000,000 RSD (about €8.5k) are outside the Public Procurement Law's procedures (ZJN, Article 27) ([pravniportal.com](https://www.pravniportal.com/?p=32035)). A €300–600 licence is therefore a director's decision on a quote ("predračun") followed by an invoice. Invoices to the public sector must go through SEF e-invoicing, mandatory since 1 May 2022 ([KPMG](https://kpmg.com/rs/en/home/insights/2022/06/podsetnik-obaveza-prijema-e-fakture-od-1-jula.html)). This needs a registered seller with a tax number (PIB), at least a sole trader ("preduzetnik"). Budgets are tight and fixed per calendar year, so pitch in September–October for the following January, or ask for a donation-funded pilot (parents' council, municipality, a local sponsor).
- **Private schools** (rock and pop schools and music centres; Belgrade directories list dozens, [planplus.rs](https://www.planplus.rs/beograd/muzicke-skole)). They have 2–8 teachers, decide quickly, pay by invoice or card, and care about retention and parent communication. This is the **best first school segment**.
- **Independent teachers** are the largest group and the quickest to reach (word of mouth, Facebook groups, guitar shops). They pay by card or bank transfer. They are price-sensitive: a €5-a-month tool must save more than one lost lesson a month. The same language covers Croatia, Bosnia and Herzegovina, and Montenegro with small text changes. Montenegro publishes student counts for its music schools ([data.gov.me](https://data.gov.me/dataset/broj-ucenika-osnovne-muzicke-skole-skolska-2024-25)).
- **Global English markets.** The English UI already exists. In the US there are about 17,000 members of the Music Teachers National Association, and the Bureau of Labor Statistics gives an upper bound of about 253,000 private music teachers ([Wikipedia, MTNA](https://en.wikipedia.org/wiki/Music_Teachers_National_Association), [pianoeducation.org](https://www.pianoeducation.org/pnotomem.html)). Teachers there already pay $15–20 a month for studio tools. They would need card billing, app stores and support in their time zones. Treat this as later, through content marketing, not sales.

## Sales plan

**Stage 1: the pilot teacher (now).**

- Offer: free for life, and the pilot teacher's name in the credits if they agree.
- Measure for 8 weeks:
  - share of sends that arrive within 1 hour;
  - share of students with "Share progress" on;
  - homework tasks completed;
  - teacher minutes saved a week (ask);
  - weekly active students;
  - anything that made the teacher fall back to Viber.
- Gate: no Drive "missing songs" report for 4 weeks before moving on.

**Stage 2: 5 teachers (next term).**

- Mix: 2 independent teachers, 2 from one private school, and 1 from a public music school.
- Offer: 6 months free Teacher Pro, a 30-minute setup together, and a Viber support group.
- Measure:
  - teachers still active in week 8;
  - students per teacher connected (target 10 or more);
  - parent reports sent;
  - "Would you pay 500 RSD a month?" plus the price they name;
  - student-side upgrades if a student plan exists.
- Success: 3 of 5 active at week 8, and 2 saying yes to paying.

**Stage 3: the first school.**

- Target: a private school whose teacher is already in stage 2.
- Offer: a one-term pilot at €0, then about €300 a year for up to 10 teachers. Include a written privacy summary and a promise to export data when a teacher leaves (build that first).
- Measure: lessons logged per teacher, attendance completeness, parent feedback, and whether the director renews.

**Outreach script outline** (Viber or a call, about 2 minutes):

1. Who you are: a guitar app made in Serbia and already used by a working teacher.
2. Their pain: "Where do you keep homework, the schedule, and who practised?"
3. Show one thing live: scan their own handwritten sheet and send it to a test student on a second phone.
4. Ask: "Try it with 3 students for a month, free. I'll set it up with you."
5. Follow up at week 2 and week 4 with their own numbers.

## Rough numbers (estimates)

- Year-1 assumptions:
  - teachers reached: 60;
  - teachers active: 25;
  - teachers paying: 15 × €45 a year ≈ **€675**;
  - private schools paying: 2–3 × €300 ≈ **€600–900**;
  - public schools paying: 0–1.
- Total year 1: about **€1.3–1.6k direct revenue**, or €3–4k with good conversion.
- Students reached through teachers: 25 teachers × 15–25 students ≈ **400–600 students**. Their conversion to any student plan (see `pricing.md`) matters more than teacher fees.
- Year 2, if the inbox is reliable and school accounts exist: 60 paying teachers and 10 schools ≈ €6–8k. This is still a side income. B2B pays off mainly as distribution and credibility ("used in music schools").
