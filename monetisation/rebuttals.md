# Rebuttal round

Each crew agent read the other files and challenged what it found unrealistic, especially costs, prices and timelines. The first-round files were left as written; where an agent changed its mind, it says so here. The judge (summary.md) uses the corrected figures.

**Where the crew converged:**

- **Launch date:** no paid launch before accounts, payments and a scan server exist: 55–96 developer days, so first revenue around month 4–9 depending on hired help, with September 2027 the realistic public launch.
- **Teachers bring fewer payers than first claimed:** students stay free, so one active teacher brings about 1.5–2.5 payers; year 1 is about 60 / 250 / 800 payers (low / mid / high).
- **One Balkan teacher price:** €4.99 a month or €49 a year; global Teacher $119 a year.
- **Scans:** about 5 free pages a month on the cheaper Flash-Lite model, which keeps 10,000 users at about $600–900 a month.
- **Paywall:** charge only for what costs money or capacity (scans, students, group features); keep existing tools free.
- **Payments from Serbia:** Paddle is unconfirmed, Lemon Squeezy is unlikely, Stripe is out. Get written seller approval and test one payout before building checkout.
- **Children:** no 13+ declaration; follow the stores' family rules, and have a parent or teacher run accounts for children under 15 in Serbia.

## Market researcher

- **The timelines in growth.md don't fit the build estimate in app-changes.md.** growth.md expects 100 paying users in 4–6 months and a Product Hunt launch in week 13. But app-changes.md estimates 48–75 developer days before anyone can pay. The owner has 5–8 hours a week, which is roughly 6–12 months of calendar time. Correction: payments go live around month 6–9, and about 100 payers by month 12.
- **growth.md counts "4–5 paid users per active teacher", but pricing.md and schools.md make students free.** If students are free, each teacher brings in about 1 payer (the teacher) plus 10–20% of ~15 families. Correction: about 2–3 payers per teacher, so 20–25 teachers give roughly 50, not 100.
- **growth.md says paid ads (Modest budget) cost €15–30 per paying user and assumes a first-year value of €25–40.** But pricing.md's Balkan tier is €19.99 a year for Plus and €59 for Teacher, and Paddle's 50-cent fee eats into it. In the Balkans, ads would cost about as much as a user brings in. Correction: no paid ads until 6+ months of retention data, and for consumers assume a first-year value of about €15–20.
- **growth.md assumes €4 a month for students and €8–10 for teachers, while pricing.md says €2.99 and €6.99 for the Balkans.** The crew needs one set of prices before the revenue numbers can be added up.
- **Free scanning costs money while only a few users pay.** infrastructure.md puts it at about $350 a month at 1,000 users, about $0.56 per active user. At 2–3% conversion, 1,000 users give about 25 payers, or roughly €40 a month. Correction: free scanning must stay at pricing.md's 3 pages a month, not the 10 used in infrastructure.md's example, and use the cheaper model first. Otherwise AI costs exceed revenue.
- **Fixed costs set the break-even point.** legal.md puts an accountant at €100–250 a month, Supabase is $25, and there are legal fees. That is about €2–4k a year, which is my whole mid-case revenue. Correction: break-even needs about 150–250 Balkan payers. Choose the flat-tax sole-trader (paušal) route first.
- **pricing.md's student pass is risky.** It costs €1 per student per month, billed to the teacher, for up to 40 students. That can reach €480 a year, more than most teachers will absorb. Make it optional and expect few takers.
- **Where I changed my mind:** competitors.md shows Songsterr already sells a teacher plan with student invites by link or QR, at $29.99 a month for 1 teacher and 5 students. So outside the region MARLI is not alone even in the teacher niche, and the case for going global first is weaker. schools.md's €1.3–4k year-1 revenue from schools convinced me to keep schools as a year-2 channel. With students free, my high case of 600 paying families is too optimistic. Corrected year-1 estimate: **low ~60, mid ~250, high ~800 payers.**


## Competitor analyst

- **schools.md (claim 3) and growth.md (creator format) say no competitor turns a handwritten sheet into a song.** That is wrong. Guitar Notebook / SongSight AI reads handwritten notebooks with OpenAI Vision, and Chord Collect and GetChords turn photos into chords over lyrics (links in competitors.md). MARLI's real difference is the whole loop: **scan, correct, send to a student's inbox, see them practise**. Pitch that loop, not "only app that scans".
- **pricing.md, Plus feature list:** it moves stage mode, setlists, PDF export, YouTube play-along and TAB playback behind Plus. These are free today. "Free features moved to Pro" is the top complaint about Ultimate Guitar, and GuitarTuna's paywalled tunings draw the same anger. It also contradicts app-changes.md, which says to charge only for scans and extra students. **My view:** charge only for things that cost money or capacity (scans, students, group features, extra games and courses), and keep every tool that exists today free.
- **market.md ("UG Pro charges $99.99 a year") and pricing.md (global Plus at $44.99/year):** UG Pro is $39.99/year on the US App Store and often $22.99–29.99 on sale. So $44.99 is above UG Pro and near Chordify ($42–54), yet MARLI has no catalogue. **My view:** $29.99–34.99/year globally. The teacher plan is where to make money.
- **pricing.md, global Teacher at $119/year:** this is fine, even cheap. Songsterr Teacher is about $360/year (with Plus for 5 students), and My Music Staff is about $180–200/year. Don't go lower than this.
- **market.md (10–25% of teachers, 10–20% of families) and growth.md (20–30% of a teacher's students pay):** both are too high, because in pricing.md students get everything from the teacher free. Families then pay only for extras. Teacher tools are usually given away (schools.md), so there is no proof families will pay. **Plan for 5–10% of families** and treat 20%+ as the best case.
- **growth.md, about 100 paying users by week 13:** app-changes.md needs about 48–75 developer days for accounts, a scan proxy and payments. infrastructure.md adds a 4–6 week migration, and app-stores.md says launch free in the stores first. Paid users cannot arrive before payments exist. **My view:** month 6–9 for the first 100 payers. That timing also depends on the inbox being reliable, which is the gate in schools.md.
- **Changed my mind (infrastructure.md, app-changes.md):** payments need real accounts and a server, so my "no account, data in your own Drive" point weakens. Reframe it as **"export everything, no lock-in, no ads, cancel in one tap"**.
- **Changed my mind (legal.md):** lyrics copyright rules out any catalogue for good. Share links becoming private by default also limits viral spread, so plan growth on teachers and creators, not on public song pages.
- **Changed my mind (schools.md):** big players give teacher tools away to win distribution. Songsterr's paid Teacher plan is one data point, not proof. Validate with 5 founding teachers before relying on teacher revenue.


## Pricing strategist

- **infrastructure.md, "$3,000/month at 10,000 users" (or $1,300 optimised):** that is $16k to $36k a year against about €15k net revenue (pricing.md), so the company runs at a loss at scale. The cause is assuming 40% of users scan "typical/heavy" on a 10-page free tier. Free users must be hard-capped. Corrected: 5 free pages on Flash-Lite at medium resolution is about $0.013 per free user per month. Heavy scanning only happens on paid plans. That puts 10,000 users at about **$600 to $900/month** (Supabase about $150, Gemini about $500).
- **infrastructure.md, paid quota "200 song + 40 TAB pages":** at full use that is about $4.20/month. Balkan Plus nets about €1.26/month. Keep **40 pages (TAB = 3)** for Plus and 150 for Teacher.
- **infrastructure.md, Supabase Pro $25 from 100 users:** at 100 users revenue is about €12/month. Use the free tiers until about 300 to 500 users.
- **Teacher price differs across files:** schools.md €4–5/month or €39–49/year, market.md €4–6, growth.md €8–10, pricing.md €6.99 or €59. Corrected Balkan Teacher: **€4.99/month (RSD 590) or €49/year (RSD 5,700)**. Global stays at $119/year, still under Songsterr Teacher ($29.99/month). schools.md's €300/year for up to 10 teachers is compatible as a flat price for private schools.
- **growth.md, student plan €4/month or €30/year and first-year value €25–40; market.md, "€25 mixed average":** these are gross amounts and too high for the Balkans. Balkan Plus nets about **€15/year** after 20% VAT and Paddle. Year-1 "mid" revenue of €10k is about **€6–7k net**. A CAC of €15–30 only pays back on teachers (about €45/year net), not on Balkan Plus.
- **Payments:** every file assumes Paddle, but no file confirms that Paddle pays out to Serbia. This has to be checked before any checkout code. legal.md's SWIFT fee of €5–20 per payout takes up to 20% of early monthly payouts. Use quarterly payouts or Payoneer.
- **Timelines:** growth.md expects "about 100 paying users" in week 13. app-changes.md needs 48–75 developer days, blocked on infrastructure, plus reversing a "decided against" item in the ROADMAP. Realistic: first paid revenue in **month 4–6**, 100 payers in **month 9–12**, and the September school pilot free of charge.
- **Changed my mind:** infrastructure.md's per-page figures (about $0.013 per song page, $0.04 per TAB page) show my €0.03–0.05 per song page was about 3x too high. So the free tier can go from **3 to 5 pages** (matching app-changes.md). app-stores.md confirms that Google Play merchant accounts work from Serbia. Play's 15% with no fixed fee beats Paddle (about 22%) on a €2.99 monthly payment. So: **monthly plans through Play, annual plans through the web.** schools.md's "500 RSD" teacher signal lowered my Teacher price.


## Schools and teachers

- **market.md, year-1 teacher funnel (mid: 400 teachers try, high: 800).** This is unrealistic. The same file estimates only about 800–1,300 private guitar teachers in Serbia, so 800 trying is almost all of them. The owner recruits each teacher by hand. Corrected: **40–80 try, 15–30 stay active and 8–15 pay** in year 1. "Low" should be the base case.
- **market.md and growth.md, teacher-led family conversion (10–20% in market.md, 20–30% in growth.md, giving 4–5 paid users per teacher).** No conversion data exists. Students get homework for free, and parents already pay €10–17 a lesson (the market.md figure). Corrected: **5–10%, so about 1–2 paying families per active teacher.** On that basis the first 100 paying users needs about 60 active teachers, not 20–25.
- **growth.md, "100 paying users in 4–6 months".** The clock cannot start yet, because accounts, a payment provider, a scan proxy and a reliable inbox are all missing. Per infrastructure.md, migrating to a server takes 4–6 weeks part-time. Paddle is unconfirmed for Serbia. The inbox still has open fork and stale-data problems. Corrected: **charging starts about 3–4 months out, and 100 paying users arrives 9–15 months out.**
- **growth.md, "one studio with 5 teachers is about 25 paid seats".** Under pricing.md's own school licence, students are free and seats are per teacher. Corrected: **5 seats, about €240 a year** at €48 per seat. Five teachers do not make 25 seats.
- **pricing.md, student pass (€1 per student per month, billed to the teacher).** Serbian teachers price by the lesson and rarely pass on extras. Expect uptake near zero in year 1. Leave it out of forecasts.
- **School timelines (market.md and pricing.md, "1–2 school pilots" in year 1).** Public music schools work to a calendar-year budget, so a pitch in September 2027 means payment in early 2028. A school licence also needs school accounts and a data handover when a teacher leaves, which only exist after the server work. Corrected: **year 1 has 0 public-school sales and at most 1–2 private studios.** Public schools are a year-2 sale.
- **Changed my mind (pricing.md, competitors.md):**
  - I now accept a teacher price of **€49–59 a year** instead of my €39–49, because it includes 150 scans a month. Songsterr's teacher plan ($29.99 a month) shows teachers pay.
  - I adopt pricing.md's per-seat school licence (minimum 3 seats) in place of my flat €300–600 fee. It scales down to small private studios.
- **Changed my mind (infrastructure.md, legal.md, app-changes.md):**
  - Supabase with row-level security makes school accounts and a teacher handover buildable, not a rebuild.
  - legal.md shows that a server makes MARLI the teacher's data processor, so a data agreement is a precondition for any school sale.
  - Public recording links ("anyone with the link") will be a school objection, and need to be fixed before the first school pilot.
- **Net effect on schools.md:** teacher fees stay a side income, roughly €0.5–1.5k in year 1. The year-1 job is **15–30 active teachers and a reliable inbox**, not schools.


## Infrastructure

- **pricing.md, "about EUR 0.03–0.05 per chord page, 0.10–0.25 per TAB page":** this is about 3x too high. The code (`scanText.js`, thinking set to `minimal`, songbook-text output) uses about 2.2k input and 1k output tokens per song page. Corrected figures at 2027 prices: **~$0.013 per song page and ~$0.04 per TAB page**, up to ~$0.15 only when the JSON fallback runs. The quotas still hold, with more margin. The cost of 150 teacher pages is about $2/month, not about EUR 6.
- **pricing.md, "everything else runs on the device and Drive, so a free user costs almost nothing":** this stops being true once there are accounts. Supabase Pro is a fixed $25/month whatever the revenue, plus about 30 MB of storage per user. Free users are cheap per head, but the platform has a floor of about $30–60/month from the first user.
- **pricing.md, school pool of 100 pages per seat at EUR 4/seat:** if every seat is fully used on Flash, the scans cost about $1.30 out of about EUR 3.30 net. That is fine only if school scans use Flash-Lite first or medium image resolution. Make that a server rule, not a hope.
- **app-changes.md, "48–75 developer days":** this explicitly leaves out the backend. Add my 95–145 hours (about 12–18 days) for auth, the sync adapter, inbox migration, the AI Worker and the entitlement webhook. Account deletion and data export on the server, which both stores require, add another 2–3 days. **Realistic total: 62–96 days, about 6–9 months part-time**, not one quarter.
- **app-stores.md, "a custom domain is a prerequisite for the TWA":** this is correct, and it changed my mind. In infrastructure.md I had it as optional. Moving to a new domain changes the web origin, which means:
  - IndexedDB does not move with it, so users' local data stays on the old address;
  - Google OAuth's authorised origins, the `SHARE_API_KEY` referrer restriction and the token helper must all change;
  - old `#d/` share links on bagaljivko.github.io need a redirect.
  That is a second 2.5.66-style migration. **The order must be backend first, so data lives on the server, and the domain second.** Then a new origin only means "sign in again".
- **app-stores.md, iOS Capacitor needs native Google sign-in:** with Supabase, use the system browser (ASWebAuthenticationSession) and a deep link instead of a native plugin. That costs less, but Sign in with Apple then becomes mandatory (guideline 4.8). Budget 2–3 extra days.
- **legal.md, "choose EU-region hosting":** Supabase can be placed in Frankfurt. The Gemini API through AI Studio gives no EU data-residency promise. Corrected plan: the Worker calls **Vertex AI in an EU region** under Google Cloud's data processing terms, at the same price. This changes infrastructure.md.
- **competitors.md, "no account, data stays in your own Drive" as a selling point:** it does not survive the backend recommendation. Keeping Drive as a second full sync path would double the most fragile code. Say instead "your data is always exportable and deletable, with a copy on your Drive if you want".
- **pricing.md, "bring your own key = unlimited":** fine, but that key stays in the browser and bypasses the Worker. Keep the key out of sync and backups (it is synced as a "secret" today), so that a leaked backup cannot expose it.


## App behaviour

- **growth.md, the 90-day plan "starts after payments, managed key, funnel counts".** That gate is 48–75 developer days of app work. The owner has 5–8 hours a week, so it is 7–12 months of calendar time, not weeks. Corrected: Week 1 is about 6 months after a go decision with a hired developer, or 9–12 months if the owner builds alone. The case study, the video and teacher contacts can start now.
- **infrastructure.md, moving sync from Drive to Supabase ("4–6 weeks").** This is +15–25 app days that my total did not include. It should not be required before charging. Version 1 uses Supabase only for login, plan and quota; Drive sync stays. Changed my mind: the existing sync adapter makes it a sound version 2.
- **pricing.md, 3 free scan pages a month, TAB = 3 pages.** One TAB page uses up the whole month, which kills the scanning "wow" that growth.md depends on. Corrected: 10 pages in the first month, then 5 a month (about €0.15–0.25 per free user).
- **pricing.md, top-ups, a student pass, a founder lifetime with page allowances, two trial lengths.** Each one is a new plan type, paywall copy and lapse case. Corrected: launch with Free, Plus, Teacher and one trial. The rest comes later, +5–8 days.
- **The minimum to charge:** the scan service with quotas, login (Google, Apple, email), a merchant-of-record checkout and plan check, privacy and terms, account deletion, restore purchases, and a rule that nothing is ever locked on lapse. Minimal Plausible counts take 1–2 days. All of that is about 35–50 days.
- **legal.md adds app items:** a parent consent text for teachers, a "Report" link on shared views, the withdrawal checkbox, and consent for photo and birthday. Corrected legal effort: 5–8 days, up from 3–5. This changed my mind.
- **schools.md and growth.md, a September school pilot.** An admin view and moving classes between teachers would be +10–15 days. Corrected: pilot schools on Teacher plans and invoice them by hand.
- **growth.md hooks** (a "Scan your own" footer, an invite `ref` tag, a "Tell a teacher" card): agreed, 2–3 days. Revenue-share credit needs accounts first.
- **app-stores.md:** web first. Store billing (5–8 days) comes after the 5–7 week Play timeline and needs a custom domain.
- **Revised total:** 55–85 days for the web launch, plus 15–25 for the Supabase migration and 10–15 for school features.


## App stores

- **pricing.md, "Play subscriptions 15%, net about EUR 28.50 through Play".** This is roughly right for Serbia, where the old rule holds until Sept 30, 2027. In the EEA, UK and US the fee became 10% plus a 5% billing fee by June 2026, so still 15% in total. Missing: on iOS, guideline 3.1.3(b) means every plan sold on the web must also be sold as an in-app purchase. In Serbia, the app may not mention the cheaper web price or link to it (no DMA, and the US link-out ruling only covers US users). Correction: model iOS revenue at 15% commission and assume no steering to the web from the iOS app.
- **pricing.md, "Balkans tier at about 40% of the global price, priced by card country".** Card country works with Paddle. Apple and Google price by storefront country instead. Set per-country store prices to match, or the store becomes the VPN loophole.
- **app-changes.md, "Store billing L, 5–8 days".** This is too low. It needs Play Billing through the Digital Goods API, StoreKit, server-side receipt checks and renewal notifications (a Supabase function or RevenueCat), restore, and the Paid Apps Agreement plus tax forms. The first IAP products are also reviewed together with an app binary. Correction: 10–15 working days, plus 2–4 calendar weeks.
- **legal.md, "list for all ages, not Kids".** I agree on not using the Kids Category. On Play, though, choosing a target audience that includes under-13s triggers the Families policy. That brings stricter rules on SDKs and data, and children's photos going to Gemini become a review risk. Correction: Play target audience 13+, with teachers and parents as the people who set it up. Keep the parental gate in children's mode.
- **growth.md, ASO with Serbian keywords.** Apple has no Serbian App Store language. Serbian keywords can only go in another locale's keyword field (Croatian, or English UK) and in the description. Serbian ASO works mainly on Play. Screenshot 1 showing a scan is fine, but reviewers need a demo mode that works without a Gemini key.
- **market.md / growth.md, install-based conversion (3,000–15,000 installs).** Store installs cannot start before the Android launch, about weeks 5–7 (the 12-tester, 14-day rule), and iOS comes about 2–3 months later. Correction: Year-1 self-serve installs should be weighted to Android and the web, at roughly 70–80% of the plan.
- **infrastructure.md, "Sign in with Apple required with Google login in the wrapper".** Correct, and Supabase makes it cheap.

**Where others changed my mind on app-stores.md**
- competitors.md says most paying users find apps in stores. That makes the Android TWA a launch priority, not an optional extra.
- pricing.md says Stripe is unavailable in Serbia. So web checkout should be Paddle or Lemon Squeezy, not "RevenueCat/Stripe".
- app-changes.md plans real accounts. Account deletion and "Restore purchases" therefore become day-one store requirements.


## Legal and compliance

- **pricing.md / app-changes.md: "Paddle or Lemon Squeezy".**
  - Lemon Squeezy is owned by Stripe, and pricing.md itself says Stripe does not serve Serbia-based sellers. Treat Lemon Squeezy payouts to Serbia as unlikely until they confirm in writing.
  - Paddle is also unconfirmed. Before any checkout code: get written seller approval from Paddle, with FastSpring as the fallback. Test one real payout into a devizni račun (foreign-currency account).
- **app-stores.md: "target audience 13+, safer choice".**
  - Under Serbian law (ZZPL Art. 16) a child can consent alone only from 15. In the EU the age is 13–16 depending on the country.
  - On Play, "13+" while MARLI ships a children's mode and is used by teachers of children risks being judged a misdeclaration. Play judges who the app appeals to, not only the age you declare.
  - Corrected view: be honest that children are included. MARLI has no ad or analytics SDKs, so the Families policy is affordable. Children under 15 (Serbia) or under the national age (EU) use accounts managed by a parent or teacher. Stay out of Apple's Kids Category (I agree with app-stores.md).
- **app-changes.md, age gate: "COPPA 13".** Use the age gate for each country, with 15 for Serbia, not one 13/16 cut-off. COPPA only matters if MARLI is marketed to US children.
- **infrastructure.md: Supabase plus a Worker holding the Gemini key.**
  - Pick the EU region (Frankfurt) at project creation. It cannot be moved later.
  - Sign the Supabase and Cloudflare data processing agreements.
  - Use only the **paid** Gemini tier. The free tier may use inputs to improve Google's products, and these will now be the owner's controller-side scans, sometimes photos from children's lessons.
  - From this point MARLI is the teachers' processor. The teacher data processing agreement in legal.md becomes mandatory, not optional.
- **infrastructure.md: "new share links point to a public share row on Supabase".**
  - This makes MARLI a hosting service for third-party lyrics. That brings Digital Services Act notice-and-action duties and an EU representative, plus the copyright risk itself.
  - Keep shared songs and class links on the sender's own Drive. Failing that, make them expiring, `noindex`, and open only to the teacher's students.
- **growth.md: "every shared song is a free landing page" plus a "Scan your own" footer.**
  - Turning user-shared lyrics into marketing pages weakens the private-use argument.
  - Keep the footer small and add no ads. Never index or collect these pages. Add a "Report" link to every shared view. I agree with growth.md's "no lyric pages".
- **growth.md: 20–30% revenue share to teachers.** Paying individual teachers in Serbia can create withholding-tax duties ("drugi prihod", other income). These are awkward for a paušalac (flat-tax sole trader). Prefer discount codes, or free Pro, until an accountant confirms. **[accountant]**
- **pricing.md / schools.md: "annual invoice by bank transfer".**
  - Invoices to Serbian public schools must go through SEF, the state e-invoicing system, even from a seller outside the VAT system. A merchant of record cannot do this, so the preduzetnik invoices directly.
  - Schools are controllers of student data and will need a data processing agreement. Buying below the Public Procurement Law threshold still needs the school's internal procurement paperwork.
- **pricing.md: Balkan tier by card country.** Croatia and Slovenia are in the EU. Pricing by country for EU buyers needs a check under the Geo-blocking Regulation 2018/302. **[lawyer]**
- **Changed my mind:**
  - I listed Lemon Squeezy as equal to Paddle; I now downgrade it.
  - legal.md missed SEF e-invoicing.
  - infrastructure.md moves the processor and DSA questions from "later" to "launch".


## Growth

- **market.md, high case "800 teachers try it in year 1".** That is 60–100% of the 800–1,300 private teachers its own estimate gives for Serbia. One owner recruiting by hand can onboard about 2–4 teachers a week at best, and fewer during the 6–12 week pilot gates in schools.md. Corrected figure: 80–150 teachers try MARLI in year 1 and 20–40 pay. High case: about 400 paying users, not 1,200.
- **market.md, "8,000–15,000 self-taught installs" (mid and high cases).** These installs assume reach that only paid ads or a viral hit would bring, and both cases have no ad budget. A Serbian-first PWA with organic shorts and community posts should plan for 1,000–3,000 installs in year 1. At 2% that is 20–60 payers, not 200–450.
- **Timeline before marketing (app-changes 48–75 developer days, infrastructure about 2–3 months, Play 5–7 weeks, iOS 2–3 months).** Paid or public marketing cannot realistically start before about May–June 2027. That makes September 2027 (the school year) the real launch. My 90-day plan said "starts after payments are live". That was wrong: teacher recruitment and free pilots should start now, so 15–20 teachers are ready to convert at launch.
- **Changed my mind (pricing.md and schools.md: the teacher pays, students stay free).** Under that model one teacher gives about 1 payer plus 0.5–1.5 student Plus upgrades, not my 4–5. Corrected: 100 paying users need about 40–60 active teachers, not 20–25. 1,000 needs teachers, schools and self-serve together, about 18–24 months out, not 10–14.
- **market.md, "10–20% of families whose teacher uses MARLI convert".** market.md itself notes that Serbian families avoid subscriptions. Use 5–12% for a monthly student plan. The teacher-sponsored student pass in pricing.md (€1 per student, billed to the teacher) is the likelier way students get paid access.
- **schools.md, "Drive inbox reliability first" gate.** I agree, and it changed my mind. No teacher outreach beyond the pilot until there are 4 weeks with no "missing songs" reports. A teacher who loses homework tells other teachers, and that loop runs faster than any referral.
- **pricing.md, 1,000 users with 5% paying = 50.** This is realistic and consistent with the 2.1% freemium benchmark plus the teacher boost. It contradicts the mid and high cases in market.md. The crew should pick one funnel.
- **app-stores.md, "12 testers opted in for 14 days".** This is an easy growth win: the founding teachers' students are the 12 testers. Recruit them in the same pilot.
- **Bootstrap budget: corrected.** About 100 paying users by around the end of 2027, not in 4–6 months.


