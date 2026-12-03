# Gaps: what the crew did not cover, or covered inconsistently

Written from the skeptic's side (TOMA `toma-skeptic` stance): the strongest honest case for what is missing, with the cheapest fix. Every figure is an estimate unless it is quoted from another file in this folder. Items marked "verify" come from memory.

## The 5 biggest gaps

1. **No file checks break-even, and every modelled scale loses money.** infrastructure.md puts running costs at ~$60/month at 100 users (~$720/year). pricing.md puts net revenue at 100 users at ~€150/year. At 1,000 users the figures are ~$4,200/year against ~€1,400. At 10,000 they are $15.6–36k against ~€15k. None of this counts the fixed costs of a business (see Costs). Infra assumes 50% of users are active scanners at $0.56 a month each, while pricing caps free users at 3 pages a month. The two files describe different products. **Owner: pricing + infrastructure, jointly. Effort: one shared spreadsheet, 0.5 day.**
2. **Nobody added up the owner's hours.** Infra needs 95–145 h. app-changes.md needs 48–75 developer days, which is 380–600 h at 8 h a day. Android TWA is 20–30 h and iOS 60–100 h. Legal paperwork, support and growth (5–8 h a week) come on top. That is **roughly 600–900 hours before steady revenue**. The infra file calls its share "2–3 months part-time" and app-changes calls its share "2.5–4 months", but those are not parallel tracks for one person. If the owner has a day job and works ~10–15 h a week, expect **9–15 months to launch**, which means September 2027 at the earliest. **Owner: the owner. Decision needed: weekly hours available.**
3. **The crew assumes the owner's own decision will be reversed.** ROADMAP.md "Decided against" lists **paid services, a Play Store listing, scanning through a server** and **invoicing/payments**: "Everything stays free: own Google Drive, own Gemini key." Only app-changes.md mentions this. app-stores.md, pricing.md and growth.md plan around it without saying so. **Owner: the owner. Cost: none, but nothing should start until it is decided.**
4. **Trust of existing users is at risk, and nobody owns it.** pricing.md moves things that are **free today** behind the Plus paywall: stage mode with pedal, setlists, PDF export, YouTube play-along, TAB playback, all games and full "MARLI put". competitors.md names "free features moved to Pro" as UG's top complaint and tells MARLI to promise the opposite. The grandfathering offers also disagree. pricing.md gives existing users 1 year free, then 50% off. schools.md gives the pilot teacher "free for life". Mile's students are children whose parents never agreed to pay. **Owner: pricing, with the owner deciding. Fix: say "nothing free today becomes paid" and gate only new things: scan quota, more students, new teacher tools.**
5. **The brand and the code are exposed.** The user writes "Marley". "Marley" is a heavily enforced name in music and audio (the Bob Marley estate; House of Marley sells headphones and speakers, class 9; verify). "MARLI" may be judged confusingly similar in classes 9, 15 and 41. legal.md suggests a search but not this conflict. The repo is public: ~47k lines of code, ROADMAP, and now this monetisation strategy with prices and plans. "All rights reserved" does not stop a fork that removes the paywall. Client-side entitlement checks are readable, and only the scan quota is protected on the server. **Owner: legal + infrastructure. Cost: trademark search with an attorney ~€150–300; a private repo with Pages needs GitHub Pro (~$4/month), or Cloudflare Pages from a private repo (free).**

## Costs nobody budgeted

- **Fixed taxes and contributions as a preduzetnik.** A paušalac pays a set monthly amount even in months with no sales: a few hundred euros a month for software activity (estimate, verify with an accountant). The rules differ if the owner is also employed. That alone exceeds pricing.md's year-1 revenue in its 100- and 1,000-user cases. **Owner: legal / accountant.**
- **An accountant even on paušal** (~€30–60/month, estimate). A knjigaš costs €600–3,000/year per legal.md. pricing.md's net revenue ignores income tax entirely.
- **AI coding tools.** The plan assumes "Claude doing most of the coding". That subscription (~$100–200/month, estimate) is a real monthly cost that is not in infrastructure.md.
- **Bank and FX costs.** Incoming SWIFT is €5–20 per payout (legal.md), plus a 0.5–2% conversion spread. Monthly payouts from the MoR, Apple and Google each pay that fee. Apple withholds 30% US tax on US sales (app-stores.md), so the first year in English has a lower margin than modelled.
- **Chargeback fees** (~$15–20 each at most MoRs, verify) and possible payout reserves for a new seller.
- **Paying out teacher revenue share** (growth.md: 20–30%). This means paying private individuals in Serbia, Croatia and BiH. It needs contracts, possible tax withholding, and fees for each transfer. Nobody covered it. **Owner: legal + growth. A cheaper option: a parent discount code instead of cash.**
- **EU Art. 27 representative** (€300–1,500/year, legal.md). It is missing from both infra and pricing totals.
- **Marketing assets.** Store screenshots in two languages and several sizes, a feature graphic, a 20-second scan video in sr and en, a landing page on the custom domain, and printed QR cards. Allow 15–30 h plus ~€50–100.
- **Security review.** Infra lists it as optional at €300–600. Supabase row-level-security mistakes are the classic way data leaks, and this data belongs to children, so treat the review as required before launch.

## Risks

- **The Gemini price doubles in 4 weeks (2027-01-01), before any revenue.** The owner's key pays for everyone today, with no budget alert and no quota. Set a Google Cloud budget alert now. Check whether the key is on the free tier, which uses inputs for training, for children's sheets (legal.md says verify). **Owner: infrastructure, this month.**
- **Models get retired.** `gemini-3.8-flash` will be retired too. The cost per scan, TAB accuracy and the e2e scan fixtures all depend on the model. Every model change needs a re-test, and nobody budgeted that time.
- **Google platform risk.** Google could change the rules on `drive.file`, OAuth verification, "anyone with link" files or browser-key quotas. The 2.5.66 move showed the cost. Running two migrations in a few months is risky: the cleanup of the old Drive connection is due late January 2027, and infra then proposes moving everyone to Supabase.
- **The sync and inbox reliability gate has no owner.** It has no single metric and no date. schools.md says "no missing songs for 4 weeks". ROADMAP still lists 10 failing simulations and the 9-vs-95 songs report. Nobody should be charged until the multidevice simulation runs clean.
- **No confirmed way to take money.** Paddle's support for Serbia is unconfirmed. Lemon Squeezy is now owned by Stripe, and Stripe does not serve Serbia (verify whether that affects payouts). If no MoR accepts a Serbian sole trader, the web plan fails and only store billing is left. Test before building the paywall.
- **Summer churn.** Lessons stop in July and August, so monthly teacher plans will lapse then. Market data says 90% of beginners quit in year one. No file models renewal rates.
- **Price leakage.** pricing.md puts Croatia in the global tier, while Bosnian cards and diaspora relatives get Balkan prices for the same language. A Croatian teacher pays about twice as much as a Serbian one.
- **Key-person risk.** One developer runs it, with AI sessions. If the owner is ill, paying teachers lose support and fixes. Write a one-page runbook and give a trusted person emergency access.
- **Accessibility.** The EU Accessibility Act exempts micro-enterprises from service obligations (verify), but schools and public buyers may ask for WCAG. The app has never been audited.
- **Support load and languages.** Infra budgets 2–4 h/month at 1,000 users, which is too low. At 1–3% of users per month that is 10–30 requests, plus teacher onboarding calls. Requests will come in sr, hr, bs and en during term time.

## Tasks nobody owns

- An **exit and shutdown plan**. Decide what users keep if MARLI stops: a full export, Drive copies, offline use without the server. Founder "lifetime" deals need wording for this case. Put it in the ToS.
- A **written incident response**: breach within 72 h (legal.md), a Supabase outage, a leaked Gemini key, cost runaway.
- **Migrating existing children** under the new age-gate and consent rules. Mile's students are already using the app.
- Applying the **CLAUDE.md sync/backup rule to new data**. Plan, entitlement cache, consent, age answer, referral code and analytics opt-out each need a "synced" or "only on this device" label, plus a restore test.
- **Refund handling in practice**. When Apple or Google refund a purchase, a webhook must revoke access. Refunds of teacher annual plans need a rule.
- **Rotating the owner's Gemini key**, which is synced today as a secret to people he set up. Do it before launch.
- **Deciding whether this folder stays in the public repo.**

## Decisions for the owner

- Reverse "no paid services": yes, no, or only part of it?
- Weekly hours, and the most money the owner will put in before break-even. Add a kill rule, for example "if fewer than X paying teachers by date Y, stop".
- The brand name and spelling (MARLI or Marley), decided before the domain, stores and trademark.
- Keep Drive as the store, or move to Supabase. Moving costs the strong "MARLI never sees student data" position (legal.md) and adds a DPA, a processor role and breach duties.
- Whether anything free today becomes paid, and the single grandfathering offer for current users.
- Teacher-first in the Balkans only, or English too in year 1.
- The tuner stays entirely free. Any tuner change for stores or a paywall needs the owner's approval (CLAUDE.md).

## Contradictions between files

- **Teacher price.** market.md: €4–6/month. schools.md: €4–5/month or €39–49/year (500 RSD). pricing.md: €6.99/month or €59/year Balkan, €109/year global. growth.md: €8–10/month.
- **Student or parent price.** growth.md: €4/month or €30/year. pricing.md: Plus €2.99/month or €19.99/year Balkan.
- **Who pays.** pricing.md and schools.md keep students free and charge the teacher. growth.md's model needs 3–4 paying students per teacher and gives the teacher Pro free.
- **School licence.** pricing.md: €48 per seat a year, minimum 3 seats. schools.md: about €300 a year for up to 10 teachers (~€30 a seat).
- **Free scans.** pricing.md: 3 pages a month. infrastructure.md: 10. app-changes.md example: 5. Paid quota: pricing.md 40 pages, infrastructure.md 200 + 40 TAB.
- **Cost per scan.** pricing.md: €0.03–0.05 a lyric page and €0.10–0.25 a TAB page. infrastructure.md: $0.013 and $0.04. These differ by about 3x, and pricing.md's ARPU uses the higher figure.
- **Year-1 payers.** market.md: ~100–1,200 (~€2.5–30k). pricing.md: 50 payers at 1,000 users (~€1.4k). schools.md: €1.3–4k. growth.md: 100 in 4–6 months.
- **Effort.** Infra's "2–3 months part-time" and app-changes' "2.5–4 months" are presented as if they were separate tracks.
- **Play Store.** app-stores.md recommends it first. ROADMAP lists it as decided against.
