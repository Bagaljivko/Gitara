# Growth: the first 100 and first 1,000 paying users

## Takeaway

- **Teachers are the channel.** MARLI already has the strongest built-in loop in this market: a teacher invites students by link or QR, sends songs and homework to their inbox, and runs group lessons from a class link. One teacher who makes MARLI part of lessons brings 10–20 students. No ad budget beats that in Serbia.
- **The first 100 paying users come from about 20–25 teachers, recruited by hand.** That needs no money, only time and a teacher offer (free Pro for the teacher, revenue share on students).
- **The first 1,000 come from teachers plus the scanning "wow" video**, which is the one feature that sells itself in 15 seconds. Paid ads only make sense after you have measured conversion and retention. Global paid acquisition is too expensive for a €3–5/month app (see the budget options below).
- **Before any of this:** payments, a managed scanning key (users cannot be asked to paste a Gemini key) and basic anonymous funnel counts. You cannot run growth you cannot measure.

Assumptions used below (estimates, because pricing is still being decided in `pricing.md`): student/parent plan about €4/month or €30/year, teacher plan about €8–10/month, and a realistic first-year value per paying user of €25–40.

## Viral loops already in the app

Checked in the code:

- **Song link** (`src/sharelink.js`): the whole song is packed into the URL (`#pesma=…`) and opens without an account. Every shared song is a free landing page. Today it does not say "made with MARLI — scan your own".
- **Teacher invite** (`#poziv/…`, `teachView.js`): name, then QR or "copy link". There is also a printable A4 sheet with four A6 QR cards for the classroom.
- **Class link** (`src/classLink.js`): one permanent public link per weekly lesson, so students see the setlist without logging in.
- **App QR** (Share button): app link for a second phone.
- **Parent report text and student summaries**: each one reaches a parent, who is the person who pays.

Cheap growth changes for `app-changes.md`: a small "Open in MARLI / Scan your own song" footer on shared song and class pages, a `?ref=teacherId` tag on invites so revenue share can be credited, and a "Tell another teacher" card after a teacher's tenth sent item.

## Teacher partnerships: the multiplier

Rough model (estimate, because there is no conversion data yet):

- A private teacher has 10–20 active students. Assume 15, of whom 12 install because the teacher sends homework through MARLI.
- Self-serve freemium apps convert about **2.1%** of installs to paid by day 35 ([RevenueCat, State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/)). Teacher-assigned use should do much better, because the teacher creates the habit and the parent sees a reason to pay. Plan for 20–30% of a teacher's students (3–4) paying, plus the teacher.
- **About 4–5 paid users per active teacher.** 20–25 teachers is roughly 100 paying users. 150–200 teachers plus direct sign-ups is roughly 1,000.
- Teacher offer: free Pro while the teacher has 3 or more paying students, plus a 20–30% revenue share on their students' first year (or a parent discount code). For comparison, consumer guitar brands keep their affiliate terms vague or small, such as about a $5 CPA reported for Fender Play ([Partnerize](https://partnerize.com/resources/blog/fender-affiliate-program-spotlight-and-sign-up-information), [Fender affiliate](https://fender.com/affiliate)). A teacher revenue share is more generous and more targeted.
- Do not lean on one teacher. Recruit 3–5 "founding teachers" in different cities, and give them a feedback channel and their name in the guide (`docs/vodic/`).

## Music schools

- Serbia has about 70 primary and 30 secondary music schools ([Wikipedia](https://en.wikipedia.org/wiki/Music_schools_in_Serbia)). An older count puts 20,000+ pupils in 72 schools ([AEC overview](https://aec-music.eu/members/national-overviews/serbia/)). Classical guitar departments mostly use notation, so MARLI fits their tuner, practice tracking and homework parts best, and fits less well for sheet music.
- The better targets are **private schools and studios** (rock and pop guitar, "škola gitare"). They are faster to decide, teach chords over lyrics, and run group lessons, which are already in MARLI.
- Pitch: a school licence (for example, per teacher per month, details in `schools.md`) and a free September pilot. One studio with 5 teachers is about 25 paid seats.

## Creators

- **Serbia and Balkans:** my search did not find a dominant Serbian guitar-lesson YouTube channel. The space is fragmented: tutors on Preply and Lessonface, and regional sellers of chord sheets such as [Hatunić's €10 tabs](https://payhip.com/hatunicguitar). That is good news, because small creators are reachable and cheap. Types to target: teacher-YouTubers, "ex-YU rock covers" accounts on TikTok and Instagram, and church or school band leaders. Expect a few hundred euros per sponsored post or less locally (estimate, because local rates are not published). Offer a revenue-share code first.
- **Global:** published micro-creator rates (10k–100k followers) are roughly $100–1,000 per Instagram or TikTok post and $200–2,500+ per YouTube integration ([Influencer Marketing Hub](https://influencermarketinghub.com/micro-influencer-rates/), [Later 2026](https://later.com/blog/influencer-pricing-benchmarks-the-complete-2026-guide/), [Shopify](https://shopify.com/blog/influencer-pricing)). The vendors disagree widely. Use creators only with a code and a revenue share, or a flat fee capped at about €150 until one converts.
- The best creator format is the scanning demo: photograph a handwritten song, MARLI turns it into chords over lyrics, then transpose and play along. That is 15–30 seconds, works without words in any language, and no competitor shows it this way.

## Communities

- **Reddit (r/guitar, r/guitarlessons, r/Guitar_Teachers):** strict self-promotion rules apply, and accounts must be at least 2 days old with positive karma ([r/Guitar rules mirror](https://axebps-redlib.hf.space/r/Guitar/wiki/welcome)). Be useful first. Post a "I built a free tool for teachers to send homework" story only where the rules allow it, and ask the mods.
- **JustinGuitar forum and similar:** a developer's app post was removed under the rule against outside commercial links. Ask the admins first ([thread](https://community.justinguitar.com/t/split-topic-discussing-new-users-app-admins-awaiting-further-info/411328)).
- **Local:** Facebook groups for guitarists, music teachers and parents in Serbia and the region, Serbian music forums, and Viber groups of school parents (through teachers, not cold).

## SEO and ASO

- **No lyric pages.** Publishing song lyrics or full chord sheets creates copyright exposure (see `legal.md`). Build tool pages instead: chord diagrams, "capo calculator", "transpose chords", "guitar tuner online", "how to read TAB", and "scan a handwritten song", in Serbian and English. Serbian-language search competition is thin.
- Shared song links are user content under `#` fragments. They are not indexed, which is safer.
- **ASO, once MARLI is in the stores:** Serbian keywords (gitara, štimer, akordi, tabulature) have little competition. In English, "guitar tuner" is crowded, so lead with "scan songs" and "guitar teacher". Screenshot 1 should be the scan before and after. Apple Ads US education installs cost a median of about $2.91 ([AppTweak](https://www.apptweak.com/aso-blog/apple-ads-benchmarks)). At 2–5% install-to-paid, that is $60–150 per paying user, above the value of a €30/year user. Use Apple Ads only in cheap markets or on brand keywords.

## Launch moments

- **January** (new-year "learn guitar" resolutions) and **September** (school year, new students, teachers setting up their year) are the two big windows. September matters most for teachers and schools.
- **Product Hunt:** self-reported indie results for a top-10 day range from about 150 to about 1,900 sign-ups, often with very few payments ([Indie Hackers: 400 sign-ups, 1 paying](https://www.indiehackers.com/post/400-signups-from-product-hunt-1-paying-customer-what-4-days-taught-me-about-launch-vs-traction-7c0aacf745), [own.page: 1,900 sign-ups](https://www.producthunt.com/p/own-page/1-900-signups-15-800-unique-website-visits-and-own-page-s-product-hunt-launch)). Treat it as backlinks and credibility, not revenue. Launch the English version with the scanning video.
- **Local press and fairs:** a "Serbian developer builds guitar app for teachers" story for tech portals (Netokracija, Startit) and music media. Demo at music fairs and school concerts, with the A6 QR cards already built into the app.

## Budget options

**Bootstrap (€0–100/month).** This buys hosting and domain, printed QR cards, one or two boosted posts, and the owner's time (5–8 hours a week).
- Channels: founding teachers, communities, and the owner's own scanning shorts (one or two a week).
- Expected result: 100 paying users in 4–6 months. Cash CAC is about €0–5. The real cost is time.

**Modest (€300–500/month).** Bootstrap, plus:
- 2–3 Balkan micro-creators a month on revenue share with a small fee (about €100–200 each, estimate).
- About €150 a month of Meta ads in Serbia and the region, targeting teachers and parents. Serbia CPM is low, about $2.8 ([Lebesgue](https://lebesgue.io/?p=305)) versus about $16 globally ([Shopify](https://shopify.com/blog/facebook-ads-cost)).
- Expected CAC is €15–30 per paying user. That is 15–30 extra paying users a month, which together with teachers reaches about 1,000 in 10–14 months.

**Push (€1,500+/month).** Modest, plus:
- English-language YouTube integrations, Apple Ads, and a part-time community or teacher-success person.
- CAC in English-speaking markets is likely €50–120. That beats first-year value only with strong retention and annual plans.
- Expected result: 60–120 paying users a month. Only do this after 3 months of data show at least 4% install-to-paid and at least 60% month-2 retention for teacher-led users.

**Referral note.** Typical app referral rates are 2–10% of users ([Alexander Jarvis](https://www.alexanderjarvis.com/what-is-app-referral-rate-in-ecommerce/)), and a K-factor above 1 is rare ([Adjust](https://adjust.com/glossary/k-factor/)). Teacher invites are not optional referrals. Students have to join, which is why the teacher channel is so efficient.

## First 90 days, week by week

Starts after payments, the managed scanning key and funnel counts are live.

- **Week 1:** Set up anonymous funnel counts (install, first song, first scan, invite sent, trial, paid). Write the teacher offer and a one-page Serbian PDF. Add a `ref` tag to invites.
- **Week 2:** Turn Mile into case study #1: what changed for his students (anonymous, with consent). Record the 20-second scanning demo in Serbian and English.
- **Week 3:** Personally contact 30 private teachers and studios (contacts, Facebook groups, Preply-style tutors in Serbia). Goal: 10 demos.
- **Week 4:** Onboard the first 5 founding teachers on a call. Send them printed QR cards. Fix every point where they get stuck.
- **Week 5:** Turn on the footer on shared song and class pages. Make scanning shorts #1–3 (TikTok, Instagram Reels, YouTube Shorts).
- **Week 6:** Second teacher wave: 30 more contacts, using referrals from the founding teachers. Goal: 12 active teachers.
- **Week 7:** Post useful material in communities (Reddit teacher threads, Balkan Facebook groups) after asking the mods.
- **Week 8:** Review the funnel. Compare the teacher-led conversion rate to the self-serve rate, then fix the biggest drop.
- **Week 9:** Contact 10 Balkan creators with a revenue-share code, and run 1–2 paid tests (modest budget only).
- **Week 10:** Publish the SEO tool pages (capo, transpose, tuner, scanning) in Serbian and English.
- **Week 11:** Pitch 3 private music schools for a September pilot. Pitch the story to Startit and Netokracija.
- **Week 12:** Prepare the English Product Hunt launch (video, gallery, first comment, list of supporters).
- **Week 13:** Launch on Product Hunt. Then report against the goals: about 20 teachers, about 100 paying users, measured CAC per channel. Choose the budget level for the next quarter, and plan the September school push.
