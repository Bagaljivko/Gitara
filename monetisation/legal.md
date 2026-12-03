# Legal and compliance — selling MARLI from Serbia

Research only, not legal or tax advice. Items marked **[lawyer]** or **[accountant]** must be confirmed by one before money is taken. "From memory — verify" means I could not open an official source.

## The 5 must-dos before the first paid user

1. **Pick a merchant of record (MoR).** Use Paddle, Lemon Squeezy or FastSpring on the web, or Apple/Google in the stores. They collect and pay EU VAT, handle refunds and chargebacks, and pay you one payout into a Serbian foreign-currency (devizni) account. This removes most VAT and consumer-law work for one person.
2. **Register a business before the first sale.** A preduzetnik (sole trader) is enough to start. Choose paušal vs knjigaš with an accountant. Paušal stops at RSD 6 million a year. **[accountant]**
3. **Write Terms of Service and a paid-era privacy policy.** Base them on the current `privacy.html`, which is honest and good. Add who the seller is, the teacher-as-controller model, children's data, refunds, and a takedown address.
4. **Make shared songs private by default.** Add a copyright and takedown process for share links, class links and public box files. Lyrics are the biggest legal exposure in the product.
5. **Children: get a parent's consent under 15 (Serbia) or 13–16 (EU).** Give teachers a short "what you may record about a minor" rule. Keep student photos and voice comments out of anything public.

## What personal data MARLI holds today (checked in code)

- **Teacher side** (`src/studentProfile.js`, `attendance.js`, `teach*.js`): student name, contact (email or phone), photo (256 px JPEG), birthday, a free-text memo (600 characters), "together since", attendance per lesson, lesson notes, homework and plans. All of it stays on the teacher's device and the teacher's own Google Drive sync and backup.
- **Recordings** (`recComments.js`, `shareService.js`): students send audio recordings. Teachers reply with text and voice comments (up to 60 s). These are stored as Drive files with an **"anyone with the link: reader"** permission (`shareService.js` ~line 276, `allowFileDiscovery: false`). They are unlisted, not private.
- **Student progress file:** practice minutes, streaks, game scores, song titles and requests. It sits on the student's Drive and is publicly readable by link. Only the teacher has that link.
- **Public by design:** song share links (`#d/<fileId>`), class links (`classLink.js`: a permanent public link to a set list, no sign-in), and box files read with the public browser key.
- **Sent to Google:** Gemini receives scan photos, called with the user's own key. Drive holds data under the `drive.file` and `drive.appdata` scopes.
- **Sent to the owner:** feedback and diagnostics go to a Google Sheet through Apps Script (`feedback.js`). This includes email, a device ID, device type and the message. The owner is the controller for this data today.

## Privacy policy and Terms of Service (paid product)

**The privacy policy must add:**
- The legal seller's identity: business name, PIB/MB and address.
- The legal basis for each type of data.
- The MoR and payment data. The MoR sees name, email, country and card data; MARLI should never see card data.
- Any future server (Supabase or Cloudflare), with where it is hosted and how long data is kept.
- Data-subject rights and how to complain to the Poverenik (Serbia) or an EU authority.
- A children's section.
- The "teacher is the controller" explanation.

**The ToS/EULA must cover:**
- The licence to use the app (the LICENSE already reserves all rights).
- What each plan includes, renewal and cancellation, and price changes.
- Acceptable use: no uploading of copyrighted songbooks for public sharing.
- Takedown and repeat-infringer rules.
- AI scanning accuracy disclaimers.
- Liability caps (limited by consumer law).
- Governing law: Serbia, but EU consumers keep the mandatory protection of their home country.
- For teachers: a data-processing addendum (see below).

**Refunds and withdrawal:**
- Serbia's new Consumer Protection Act (Sl. glasnik RS 35/2026) gives 14 days to withdraw from distance contracts (Art. 29). Art. 38(13) removes that right for digital content not on a durable medium. This applies only if the consumer gave prior express consent to start at once and confirmed they lose the right (Arts. 32(2), 38(13)). The law applies with a deferred start; check the date. [paragraf.rs](https://www.paragraf.rs/propisi/zakon-o-zastiti-potrosaca-2026.html)
- The EU rule is the same idea: Consumer Rights Directive 2011/83, Art. 16(m), as amended by 2019/2161. [eur-lex](https://eur-lex.europa.eu/eli/dir/2011/83/oj)
- A **subscription is usually a "digital service", not "content".** The consumer can still withdraw within 14 days but pays for the part already used. A simple "full refund within 14 days" is cleaner and builds more trust. **[lawyer]**
- The checkout needs a checkbox: "Start now; I understand I lose the right of withdrawal." Paddle and the app stores apply their own refund policies. Your ToS must not contradict them.

## GDPR and ZZPL (Serbia's GDPR copy)

**Which law applies:**
- ZZPL (Sl. glasnik RS 87/2018) applies because the seller is in Serbia. [paragraf.rs](https://www.paragraf.rs/propisi/zakon_o_zastiti_podataka_o_licnosti.html)
- GDPR applies too once MARLI is offered to people in the EU (GDPR Art. 3(2)). [eur-lex](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

**Controller vs processor:**
- A teacher who keeps student profiles for paid lessons is the **controller**. That is professional activity, not household use. Today MARLI never sees that data, so MARLI is neither controller nor processor for it. This is a strong position worth keeping.
- If MARLI adds its own sync or server, MARLI becomes the teacher's **processor**. It then needs an Art. 28 GDPR / Art. 45 ZZPL data processing agreement, which can be built into the teacher ToS.
- For schools, the school is the controller and will ask for a DPA.
- MARLI is the controller for accounts, billing and feedback.

**DPAs with processors:**
- Google Workspace / Cloud data-processing terms cover Sheets, Apps Script and Gemini on paid tiers. The **free Gemini API tier may use inputs to improve Google's products; verify the current Gemini API terms** before paying users' photos go through an owner-paid key.
- Supabase and Cloudflare publish standard DPAs.
- The MoR is its own controller for payment data.

**Transfers:**
- Serbia has no EU adequacy decision (from memory — verify). The EU data stays on users' own Google accounts. But data from EU users that reaches the owner in Serbia (feedback, accounts) is a transfer the EU user's side relies on, through Art. 49 or the contract.
- Choose EU-region hosting for any server. **[lawyer]**

**Other duties:**
- Keep records of processing (Art. 30 GDPR / Art. 47 ZZPL).
- Breach duty: tell the Poverenik within 72 h where possible (ZZPL Art. 52), and tell affected users without undue delay if the risk is high (Art. 53).
- A DPO is optional for a small private business (ZZPL Art. 56). It is mandatory only for public authorities or large-scale monitoring or special data.

**EU representative (GDPR Art. 27):**
- Required for a non-EU controller offering services to EU people.
- There is an exemption for "occasional" low-risk processing that does not include large-scale special data or children. With paid EU accounts, MARLI probably does not qualify.
- Budget for a representative service. **[lawyer]**

## Children

**Consent ages:**
- Serbia: a minor aged **15** may consent alone to information-society services. Under 15, the parent consents (ZZPL Art. 16).
- EU default is 16 (GDPR Art. 8). Member states may lower it to 13–15. Examples: Croatia 16, Germany 16, France 15, Austria 14, Ireland 16 (from memory — verify per country).

**Who must get consent:**
- When the teacher enrols a child, the **teacher** must have the parent's consent (a paper or app form) for the profile, photo and voice comments. MARLI should provide a parent consent text the teacher can send.
- For a child's own account or purchase, the parent consents and pays.
- Google already asks a parent's approval for under-13 Google accounts (Family Link). This helps but does not replace MARLI's own consent.

**What teachers may record about a minor:** only what the lesson needs.
- Name, contact of the parent, attendance, lesson notes, and recordings sent for feedback are fine.
- A **photo and birthday are optional extras** and should need explicit parent consent.
- The free-text memo must not hold health, family or behaviour data (special categories, GDPR Art. 9).
- Suggested product fixes: a one-line warning under the memo field, and "delete student" removes everything, including Drive files.

**Public links:** student recordings and voice comments are "anyone with link". Short-term, keep them unlisted and delete them when the connection ends. Long-term, use owner-only Drive sharing or private storage.

**COPPA (US):** applies only if MARLI targets US children under 13 or knowingly collects their data. The amended Rule took effect June 2025, with compliance by April 2026 (from memory — verify at [ftc.gov](https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa)). Avoid this by not marketing to US kids.

**Store rules:**
- Apple's Kids Category (Guidelines 1.3 and 5.1.4) bans third-party analytics and ads, and requires parental gates before links or purchases. [Apple guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Google Play's Families Policy applies if children are a target audience. [Google Play policy](https://support.google.com/googleplay/android-developer/answer/9893335)
- Recommendation: list MARLI as a general/education app for all ages, not in the Kids category, and put a parental gate before purchase in "children's mode".

## Copyright: scanned songs, lyrics and share links

**The risk sits in lyrics, not in the app:**
- Chords alone are weakly protected. Lyrics and transcriptions are protected works.
- Serbian copyright law (Zakon o autorskom i srodnim pravima) allows copies for personal, non-commercial use. It has a narrow teaching exception. Making a work available to the public is not covered (from memory — verify articles on paragraf.rs).
- Scanning your own songbook for yourself is defensible. A **public class link with full lyrics** or a shared scanned songbook is "making available".

**Precedents:**
- Around 2006–2009, US music publishers (NMPA) forced tab and lyrics sites to close or license.
- Ultimate Guitar now operates under publisher licences.
- Lyrics apps license through LyricFind or Musixmatch.
- SOKOJ licenses public performance and communication of music in Serbia, but not printed lyrics in apps. Publishers do that. **[lawyer]**

**Where MARLI stands:**
- MARLI does not host anything. The files live on users' Google Drive, and Google is the host.
- If MARLI ever stores or serves shared songs, it becomes a **hosting service** under the EU Digital Services Act (Reg. 2022/2065). It then needs notice and action (Art. 16), a statement of reasons, and an EU legal representative (Art. 13). [eur-lex](https://eur-lex.europa.eu/eli/reg/2022/2065/oj)

**Safe design:**
- Private by default.
- Share only with your own students, or with people who have the link and the app.
- Class links that expire, show the "noindex" tag, and can show chords only.
- No public catalogue or search of user songs.
- A "Report" link on every shared view, and a takedown email answered within days.
- Remove repeat offenders.
- Never sell or advertise "get any song's lyrics".

## Payments, VAT, money in

**Serbian VAT:**
- Registration is mandatory above RSD 8 million turnover in any 12 months, counting only supplies in Serbia ([biznis.rs](https://biznis.rs/vesti/srbija/kada-prekoracenje-limita-menja-poreski-status-preduzetnika/)).
- The VAT amendments adopted 31 Aug 2026 apply from 1 Jan 2027 and do not change the threshold ([KPMG](https://kpmg.com/us/en/taxnewsflash/news/2026/09/tnf-serbia-amendments-to-vat-law-adopted-by-parliament.html)).
- Selling directly to Serbian consumers is fine below the threshold.

**EU VAT:**
- A non-EU seller of e-services to EU consumers owes VAT from the **first euro**. The €10,000 threshold applies only to EU sellers.
- Selling directly means registering in the non-Union OSS scheme in one EU state and filing quarterly. [EU OSS](https://vat-one-stop-shop.ec.europa.eu/index_en)
- Many other countries (UK, Norway, Switzerland and others) have their own rules.
- **Recommendation: an MoR from day one.** Paddle (about 5% + $0.50) and Lemon Squeezy (similar) are the legal sellers and remit VAT. You invoice them once, as an export of services. Check their payout-country lists for Serbia and their eligibility rules.

**App stores:**
- Apple and Google are the merchant for in-app purchases. Commission is 15% under the Apple Small Business Program and Google's first-$1M tier.
- Their payouts to a Serbian business account are export income. **[accountant]** for how to invoice and declare.

**Money in:**
- Open a **devizni račun** (foreign-currency account) for the preduzetnik or DOO at the same bank.
- The NBS has confirmed online collection in foreign currency from non-residents ([biznis.rs](https://biznis.rs/novac/naled-nbs-potvrdila-mogucnost-online-naplate-u-devizama-od-nerezidenata/)).
- Bank fees for incoming SWIFT payments are about €5–20 each (bank fee sheets, e.g. Erste). Payoneer is an alternative.

## Business form in Serbia

**Preduzetnik paušalac:**
- Tax and contributions are a fixed monthly amount set by the Tax Administration. Low admin.
- Annual limit RSD 6 million ([biznis.rs](https://biznis.rs/vesti/srbija/preduzetnicima-rok-do-kraja-oktobra-za-prelazak-na-pausalno-oporezivanje/)).
- The application for the next year is due by **31 October**. A new business can choose paušal at registration.
- The **independence test** (Income Tax Act, Art. 85; in force since March 2023) looks at whether a preduzetnik really works for one client like an employee. Selling an app to many users or through an MoR should pass. A single school contract or Paddle as the only payer is worth an accountant's look.

**Knjigaš (bookkeeping preduzetnik):** taxed on real profit, needs an accountant. Better once costs (servers, AI, MoR fees) are large or income is above about RSD 6 million.

**DOO (company):**
- Limited liability, which matters more with children's data and copyright claims.
- 15% profit tax plus 15% dividend tax.
- Accountant about €100–250 a month (estimate).
- Switch when revenue nears the paušal limit, when a school or partner wants a company, or when liability risk grows.

**Trademark "MARLI":**
- First search TMview, EUIPO and WIPO Global Brand Database for classes 9 (software), 41 (education) and 15 (musical instruments).
- Short names like Marli are probably already used somewhere. **Check before spending on the brand.**
- Register in Serbia (Zavod za intelektualnu svojinu, [zis.gov.rs](https://www.zis.gov.rs)). Then file an EUIPO mark (€850 for one class online, +€50 for the second, +€150 for each further class: [EUIPO fees](https://www.euipo.europa.eu/en/trade-marks/before-applying/fees-payable)), or file through the Madrid system from the Serbian filing.

## Checklist and costs (estimates, verify)

**Documents:**
- ToS/EULA (sr/en)
- Privacy policy v2 (sr/en)
- Refund/withdrawal clause and checkout waiver
- Teacher data-processing addendum
- Parent consent template
- Copyright and takedown policy with a contact
- Records of processing
- Breach procedure (one page)
- Cookie/storage notice (only if analytics arrive)
- MoR seller agreement
- Store developer agreements

**One-time:**
- APR registration for a preduzetnik: small fee (DOO about €50–100)
- Lawyer review of ToS, privacy policy and DPA: about €400–1,200
- Trademark: RS about €150–300 plus EUIPO €850+
- Apple developer: $99 a year; Google: $25 once

**Annual:**
- Paušal taxes, or an accountant (€600–3,000)
- EU Art. 27 representative: about €300–1,500
- Trademark renewals (10-year cycle)
- Bank account fees
- A yearly legal refresh of the policies
