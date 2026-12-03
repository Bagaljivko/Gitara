# MARLI pricing

Pricing strategist, crew file. Research and planning only. Prices checked by web search on 2026-12-03; every competitor figure below varies by country and changes often, so recheck at checkout before launch.

## Recommendation

**Freemium with a metered scan quota, plus a Teacher plan where students are free, sold annual-first on the web through a merchant of record (Paddle).** Regional price tiers: a "Balkans" tier at roughly 40% of the global price. A school licence is a per-teacher annual invoice. Lifetime is offered once, as a limited "founder" deal, never as a standing product.

Why this model for MARLI specifically:

- **The only real variable cost is scanning.** Everything else runs on the user's device and their own Google Drive, so a free user costs almost nothing. That makes a generous free tier cheap, and makes scan pages the honest thing to meter.
- **Teachers are the growth engine.** One teacher brings 10 to 30 students. Charging students to receive homework would kill the loop; charging the teacher (who earns money from lessons) does not.
- **Serbian incomes are low** (average net pay about EUR 1,000/month, median about EUR 800, [N1](https://n1info.rs/english/news/average-net-salary-in-august-at-roughly-1000-euro)), so global prices would sell almost nothing there. Small monthly charges are eaten by fixed payment fees, so the Balkans tier is annual-first.
- **Pure subscription** (no free tier) fights Yousician and Fender Play head-on and loses the teacher loop. **Pure one-off** cannot cover a recurring AI cost. **Freemium + quota** covers both.

## What competitors charge (for anchoring)

- **Yousician Premium+:** USD 29.99/month or USD 139.99/year on its own US page ([yousician.com](https://yousician.com/lp/yousician-us)); third-party trackers show USD 19.99/month and USD 119.99/year in-app ([Adapty paywall library](https://adapty.io/paywall-library/yousician/)).
- **Fender Play:** USD 19.99/month or USD 149.99/year, 7-day/14-day trials ([fender.com](https://www.fender.com/en-US/digital-products/fender-play/fender-play-subscription/fender-play-annual-subscription.html), [Freedom251](https://freedom251.com/apps/fender-play/)).
- **Ultimate Guitar Pro:** list price up to USD/EUR 99.99/year, but usually sold at EUR 19.99 to 39.99/year on sales ([UG help](https://help.ultimate-guitar.com/en/articles/6741579-how-much-does-pro-cost), [mydealz](https://www.mydealz.de/deals/ultimate-guitar-pro-fur-gitarre-und-bass-jahresabo-2768176), [App Pricing Lab](https://apppricinglab.com/iap/apple/357828853)).
- **Teacher studio software, My Music Staff:** USD 14.95/month plus USD 4.95 per extra teacher, no free tier ([mymusicstaff.com](https://www.mymusicstaff.com/?p=75253)).

MARLI is not a video-lesson catalogue, so it should not price like Fender Play. Its closest single-user anchor is UG Pro (song tool), and its teacher anchor is My Music Staff.

## Cost of a scan (estimate)

- Gemini Flash paid tier is listed at about USD 0.75 input / 3.75 output per 1M tokens, with Vertex pages saying this is introductory until 2026-12-31 and **USD 1.50 / 7.50 from 2027-01-01** ([Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing), [Vertex pricing](https://cloud.google.com/vertex-ai/generative-ai/pricing)). Figures on mirrors conflict; verify.
- `src/gemini.js` sends each page at high media resolution with a long prompt; chord/lyrics answers are a few thousand tokens, TAB pages allow up to 32,768 output tokens and may retry per page.
- Estimate at 2027 prices: **about EUR 0.03 to 0.05 per chord/lyrics page, EUR 0.10 to 0.25 per TAB page** (estimate, because roughly 3 to 5k input + 3 to 6k output tokens per lyric page, 15 to 30k output per TAB page incl. retries). So TAB counts as 3 "scan pages" in the quota.
- Metering needs a scan proxy with accounts (see infrastructure.md); today there is none.

## Free vs Paid, feature by feature

**Free (forever, no card):**

- Tuner (all tunings), chord dictionary, chord recognition, metronome with drums.
- Song library unlimited, chords over lyrics, transpose, capo, key wheel, autoscroll, sections, lists.
- Sharing via link/QR, receiving anything from a teacher (inbox, homework, plans, recordings with comments).
- Sync and daily backup to own Google Drive. This must stay free: losing data is not a paid upsell, and project rules require all saved data to be in sync and backup.
- Core games (Spider, chord changes, ear training) and children's mode; "MARLI put" first 5 songs and Level 0.
- **3 scan pages per month** (enough to see the magic, not enough to digitise a songbook).

**MARLI Plus (paid):**

- **40 scan pages per month** (TAB page = 3), unused pages do not roll over; top-up packs of 50 pages.
- All games and rhythm/strum mic scoring, full "MARLI put" and own courses, full statistics and streak history.
- Stage mode with pedal page turn, setlists, PDF export, YouTube play-along, TAB playback.
- **Bring your own Gemini key = unlimited scans** (advanced setting, kept from today). Removes cost for power users and keeps the current owner workflow alive.

## Price points

Exchange rate used: EUR 1 = about RSD 117 (rate quoted by [N1](https://n1info.rs/english/news/statistics-office-serbias-average-net-salary-at-121650-dinars-in-march/)). All prices include VAT.

**Balkans tier (Serbia, BiH, Montenegro, North Macedonia, Albania; Croatia/Slovenia stay global):**

- Plus: EUR 2.99/month (RSD 349) or **EUR 19.99/year (RSD 2,390)**. Annual is the pushed option.
- Teacher: EUR 6.99/month (RSD 799) or **EUR 59/year (RSD 6,900)**, about the price of 4 to 5 private lessons in Serbia (estimate).
- Family (up to 5 learner profiles, one payer): EUR 29.99/year (RSD 3,490).
- Scan top-up, 50 pages: EUR 1.99 (RSD 239).

**Global tier (USD / EUR):**

- Plus: USD 6.99 / EUR 5.99 per month, or **USD 44.99 / EUR 39.99 per year**. A third of Yousician/Fender, close to UG Pro list.
- Teacher: USD 12.99 / EUR 11.99 per month, or **USD 119 / EUR 109 per year**. Below My Music Staff while also being a song and practice tool.
- Family: USD 69.99 / EUR 64.99 per year.
- Scan top-up, 50 pages: USD/EUR 3.99.

## Teacher plan

- Per teacher, **students free and unlimited**. Students keep the free tier plus everything the teacher sends.
- Includes Plus for the teacher, **150 scan pages per month** (teachers digitise songbooks for students), class links, group lessons, schedule and .ics, attendance, parent reports.
- **Student pass:** the teacher can sponsor Plus for their students at EUR 1/student/month Balkans (USD 2 global), billed to the teacher, who usually folds it into lesson fees. Capped at 40 students per teacher to limit abuse.
- Students of a paying teacher get 30% off their own Plus (the student discount, verified by the teacher link instead of student ID).

## School licence

- **Per active teacher seat, annual invoice:** EUR 4/teacher/month Balkans (EUR 48/year), USD 8 global. Minimum 3 seats. Students free; a shared school scan pool of 100 pages per seat per month.
- Paid by bank transfer against an invoice (public music schools in Serbia cannot pay by card); a 50% first-year pilot price for the first 5 schools. Details in schools.md.

## Lifetime and one-off

- **Founder lifetime, one time only, first 90 days after launch:** EUR 49 Balkans / USD 99 global for Plus features. Scans not lifetime: it includes 20 pages/month for 3 years, then top-ups or own key. Uncapped lifetime AI is a liability when Gemini prices double.
- No standing one-off purchase: the recurring scan cost and continuing development do not fit it.

## Trials and launch

- 14-day Plus trial without a card on the web; 30-day Teacher trial (teachers need a few lessons to see the value).
- Launch: current users and the existing teacher and his students get Teacher/Plus free for the first year, then 50% off; this keeps goodwill and makes them references.
- Seasonal sale (September, school start) at 30% off annual only; avoid UG-style permanent 80% sales that train users to wait.

## Fees and VAT

- **Stores:** Google Play subscriptions are 15% from day one; Apple is 15% under the Small Business Program (enrol first), otherwise 30% in year one ([Google Play help](https://support.google.com/googleplay/android-developer/answer/112622), [RevenueCat](https://www.revenuecat.com/blog/engineering/small-business-program)).
- **Web merchant of record:** Paddle and Lemon Squeezy both 5% + USD 0.50, Lemon Squeezy reportedly +1.5% international ([dev.to comparison](https://dev.to/jettfu/stripe-vs-paddle-vs-lemon-squeezy-fee-comparison-2026-2c77), [Paddle](https://www.paddle.com/pricing)). A MoR also collects and remits VAT in every country.
- **Stripe direct is cheaper but is not available to Serbia-based businesses** ([RevenueCat community](https://community.revenuecat.com/general-questions-7/rn-payment-3978?postid=12819), [Stripe Tax Serbia](https://docs.stripe.com/tax/supported-countries/europe/serbia)); it would need an EU company. Paddle's Serbia support must be confirmed ([Paddle countries](https://www.paddle.com/help/start/account-verification/which-countries-are-supported-by-paddle)).
- **The fixed 50 cents hurts small prices:** on EUR 2.99/month it is about 22% of the net price; on EUR 19.99/year about 9%. Hence annual-first in the Balkans.
- **VAT:** Serbia 20%, EU 17 to 27% by buyer country. Net to MARLI on Balkan Plus annual: 19.99 / 1.20 = 16.66, minus Paddle about 1.33 = **about EUR 15.30/year**. Global Plus annual EUR 39.99, after about 19% average VAT and Paddle fee: **about EUR 30/year**; through Play at 15%: about EUR 28.50.

## ARPU and a simple revenue model

Assumptions (estimates): 80% of payers on annual plans; average scan use 10 pages/month for Plus, 40 for teachers (EUR 0.40 and 1.60/month cost); net revenue per paying user per month after VAT, fees and scan cost:

- Balkan Plus about EUR 0.90, Balkan Teacher about EUR 2.20, global Plus about EUR 2.10, global Teacher about EUR 6.50.
- Blended ARPPU about EUR 1.60/month while mostly Balkan, rising to about EUR 2.60 when 40% of users are global.

Revenue (net, per year):

- **100 users** (almost all Serbia, teacher-led): 8% pay = 8 payers (2 teachers, 6 Plus) at about EUR 1.60 = **about EUR 150/year**. Validation only.
- **1,000 users** (80% Balkans): 5% pay = 50 payers at about EUR 1.80 = **about EUR 1,100/year**, plus 1 to 2 school pilots (EUR 300) = about EUR 1,400.
- **10,000 users** (60% Balkans, 40% global): 4% pay = 400 payers at about EUR 2.60 = **about EUR 12,500/year**, plus 10 schools (about EUR 3,000) = **about EUR 15,000/year**.
- Blended ARPU across all users: EUR 0.10 to 0.13/month. Free users cost about EUR 0.05/month each in scans (3 pages, mostly unused), so the free tier must keep that cap.

Read honestly: this is side income until the English market brings tens of thousands of users. Teachers and schools carry the margin; Balkan Plus mainly pays for its own scans.

## The 3 biggest pricing risks

1. **Payments in Serbia.** Stripe is unavailable, Paddle needs confirming, Dina cards and cash-first parents will fail at checkout, and fixed fees eat small Balkan payments. Mitigate: annual-first, invoice/bank transfer for teachers and schools, test checkout with real Serbian cards before launch.
2. **AI cost moves under fixed prices.** Gemini's introductory rate ends 2026-12-31 and the listed standard price doubles; TAB pages with retries can cost 5x a lyric page. Mitigate: quotas in pages (never "unlimited"), TAB = 3 pages, own-key option, model choice per page (Flash-Lite where good enough), review quotas every 6 months.
3. **Regional price leakage and teacher-pass abuse.** A VPN or a "teacher" with 200 fake students gets global value at Balkan prices. Mitigate: price by payment card country (Paddle does this), cap sponsored students, require a lesson-linked student account. A softer version of this risk: early Serbian users who had everything free may feel a paywall as a betrayal, so the launch gift above matters.
