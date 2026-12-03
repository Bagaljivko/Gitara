# Summary: the judge's verdict

## 1. Recommended path

**A+B, staged: a teacher-led paid plan for Serbia and the Balkans on the web, paid for by a metered scan quota on a minimal backend.** Validate first at no cost. Then build a lean v1: Supabase (EU) only for login, plan and quota, a Worker calling Gemini, and a merchant-of-record checkout. Drive sync stays. Launch in September 2027 and keep everything that is free today free [rebuttals, app-changes].

This reverses the owner's ROADMAP "Decided against" items: paid services, scanning through a server, and payments. If the owner won't reverse them, only path E fits.

- **Runner-up E (stay free, own key, maybe a donation link):** no reversal, no fixed costs. Best choice if fewer than 3 of 5 teachers commit to pay.
- **Runner-up C (Android TWA, 2028):** after the backend and custom domain exist [app-stores, rebuttals].
- **D loses:** Songsterr already sells a teacher plan with student invites, and MARLI has no budget for English marketing [competitors, rebuttals]. **C first loses:** it needs a domain migration first, its billing takes 10–15 days, and its Families-policy risk is high [rebuttals].

**Resolved figures:**
- Teacher: €4.99/month or **€49/year**. Global: $119/year.
- Plus: €19.99/year (about €15 net).
- Scan cost: **$0.013 per song page and $0.04 per TAB page**.
- Free scans: **10 pages in the first month, then 5 a month** (a TAB page counts as 3). Plus gets 40 pages, Teacher 150.
- School licence: **€48 per seat a year, minimum 3 seats**. Private studios only in year 1. Public schools come in year 2, invoiced through SEF.

[rebuttals, infrastructure, legal]

## 2. One-time cost

**Cash: about €1,000–2,400.**
- Preduzetnik registration: about €50–100.
- Lawyer for ToS, privacy policy and teacher DPA: €400–1,200.
- Serbian trademark: €150–300.
- Security review: $300–600.
- Domain: about €15.
- Assets and QR cards: €50–100.
- Later: EUIPO mark €850+, Play $25, Apple $99/year.

[legal, infrastructure, gaps]

**Owner time:**
- Lean v1: about 45–60 developer days (≈360–480 h). The full plan takes 62–96 days.
- Growth and support: 5–8 h/week on top.
- At 10–15 h/week, payments go live in **month 6–9** [rebuttals, gaps].

## 3. Monthly running cost (estimates)

Fixed business costs come to about €350/month:
- Paušal tax and contributions: about €250, verify with an accountant (lower if the owner is employed).
- Accountant: €50.
- EU Art. 27 representative: about €40.
- Payout fees: about €5.

[gaps, legal]

Totals:
- **100 users:** about €360 (infrastructure about €10 on free tiers).
- **1,000 users:** about €480 (Supabase $25 plus Gemini about $80).
- **10,000 users:** about €1,200–1,500 (infrastructure $600–900).

[rebuttals, infrastructure]

Not included: AI coding tools ($100–200) and the owner's hours.

## 4. Expected net revenue (after VAT and fees)

Paid share is 8% at 100 users, 5% at 1,000 and 4% at 10,000 [pricing, growth]. A teacher nets about €40/year, Balkan Plus about €15.
- **100 users:** 8 payers, about €16/month.
- **1,000 users:** 50 payers plus one studio, about €105/month.
- **10,000 users:** 400 payers (40% global) plus schools, about €1,000–1,250/month.

[pricing, rebuttals]

## 5. Break-even

About **170–250 payers**, mostly teachers. That is roughly 4,000–6,000 users. Realistically this arrives in **late 2028 (month 18–30)**, if at all [rebuttals]. Even at 10,000 users it is only break-even, before counting the owner's hours. **This is side income that validates demand, not a business.**

## 6. Top 5 risks

1. No merchant of record accepts a Serbian seller. Paddle is unconfirmed and Lemon Squeezy and Stripe are out [legal, rebuttals].
2. Fixed paušal costs exceed revenue for 1–2 years [gaps].
3. Unreliable sync or the inbox loses homework, and teachers churn and tell others. Summer adds churn too [schools, gaps].
4. Gemini runs on the owner's key with no cap, and its price doubles on 2027-01-01 [gaps, infrastructure].
5. Name conflict (MARLI vs Marley) and a public repo, plus children's data under the processor role [gaps, legal].

## 7. First 10 steps

1. Owner decides: reverse "no paid services" only for scans and payments, or not. Set weekly hours, a cash cap and a kill rule.
2. Set a Google Cloud budget alert today. Confirm the key is on the paid tier, and plan to rotate it before 1 January.
3. Get the inbox reliable: the 10 multidevice simulations run clean, then 4 weeks with no "missing songs" reports.
4. Ask 5 teachers to commit in writing to €49/year. If fewer than 3 say yes, take path E.
5. Ask Paddle and FastSpring in writing to approve a Serbian preduzetnik, and check the payout to a devizni account.
6. One accountant session: paušal costs, the employed-owner case, revenue share and SEF.
7. Trademark search for MARLI in classes 9 and 41. Decide whether the repo and this folder stay public.
8. Recruit 15–20 teachers for a free pilot from September 2027. Their students double as future Play testers.
9. Build lean v1: Supabase in Frankfurt, a Worker calling Vertex AI in the EU, quotas, checkout, export and deletion. Then a security review.
10. Register the preduzetnik, get the legal texts reviewed, and launch the annual Teacher and Plus plans on the web in September 2027.

**Decisions only the owner can make:** reversing "Decided against"; weekly hours, cash cap and kill rule; the name; Drive vs Supabase; one grandfathering offer for current users; Balkans-only in year 1; the tuner stays free.

*Estimates by the judge, not in the crew files: paušal contributions (~€250/month, gaps.md only says "a few hundred euros"); revenue at each scale (recomputed with the corrected prices); break-even (€350/month fixed ÷ ~€2.5 net per payer per month, matching the market researcher's 150–250 in rebuttals.md).*
