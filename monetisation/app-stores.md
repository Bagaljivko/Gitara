# MARLI in the App Store and Google Play

Research date: 2026-12-03. Checked against the code of release 2.5.87. Rules change often, so each claim below gives
its source. Where there is no source, the line says "estimate" and why.

## Recommendation

- **Android first, as a Trusted Web Activity (TWA).** Build it with Bubblewrap or PWABuilder. A TWA runs the
  existing PWA in real Chrome, so the mic, Web Audio, Google sign-in popup, service worker, IndexedDB, wake lock and
  YouTube all keep working with almost no code change. Cost: $25 once. Realistic time: 3–6 weeks, most of it Google's
  12-testers-for-14-days rule for new personal accounts.
- **iOS second, with Capacitor, and only once there is a reason to pay for it.** The reason would be paying users or a
  school that asks for it. iOS PWA install already works (`src/install.js` detects iOS standalone). In a WKWebView, Google
  Drive login breaks and needs a native plugin. The mic needs native permission strings. Apple guideline 4.2 is a real
  rejection risk for a wrapped website. Cost: $99/yr plus Mac access. Realistic time: 2–3 months part-time.
- **Do not go fully native.** That means ~47k lines of JS rewritten twice, for features that already work on the web.
- **Keep payments on the web** (see "Payments" below). The store apps unlock what the user already bought. Store
  in-app purchase is added only where the rules force it.

## What the app depends on, and what happens inside a wrapper

From the code:

- **Microphone.** `src/audio.js` calls `getUserMedia` with echo cancellation, noise suppression and AGC turned off,
  then runs YIN pitch detection in Web Audio. The tuner, chord recognition, rhythm scoring (`practicePitch.js`) and
  latency calibration (`latencyCalib.js`) all rely on it.
  - TWA: works as it does in Chrome.
  - Capacitor Android: WebView `onPermissionRequest` must be granted, plus the `RECORD_AUDIO` permission.
  - Capacitor iOS: `getUserMedia` works in WKWebView since iOS 14.3, but it needs `NSMicrophoneUsageDescription`.
    It also needs the media-capture permission delegate, otherwise the user gets asked twice.
  - Latency on iOS is similar to Safari's. Android WebView latency depends on the device, so keep `latencyCalib.js`
    as the fix for that. Estimate: no big change from today's PWA, because it is the same audio engine.
- **Google Drive sync.** `src/drive.js` uses the Google Identity Services popup (`initCodeClient`, `ux_mode: 'popup'`).
  A code exchange then runs through an Apps Script helper that holds the web client secret
  (`TOKEN_HELPER` in `src/shareConfig.js`).
  - Google blocks OAuth inside embedded webviews ("disallowed_useragent").
    Source: https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html
  - TWA: fine, because it is real Chrome.
  - Capacitor: needs native Google Sign-In, or the system browser (ASWebAuthenticationSession / Custom Tabs) with
    PKCE. That also means new iOS and Android OAuth client IDs in the Google project. Refresh tokens from the web client
    cannot be reused there. This touches the area the brief calls "known pain" (the 2.5.66 migration), so budget for it.
- **Scanning input.** This uses `<input type="file" accept="image/*" capture>` (for example `studentProfile.js`)
  and PDF files.
  - TWA: fine.
  - Capacitor: file inputs work, but iOS needs `NSCameraUsageDescription` and `NSPhotoLibraryUsageDescription`.
    Android needs a `WebChromeClient.onShowFileChooser` setup. Capacitor's default handles this, but test it.
- **Gemini calls from the browser** with a key the user pastes in. Store reviewers will not have a key. Give them a
  demo mode, or a review note with a temporary key.
- **Service worker / offline (`sw.js`).**
  - TWA: works.
  - Capacitor: files are bundled in the app, so the SW is not needed. Updates then go through the store, unless a
    live-update service is used. Apple allows code changes that come as interpreted JS, as long as they do not change
    the app's main purpose (guideline 3.3.1(b) / 2.5.2).
- **Wake lock (`wakelock.js`).** Works in Chrome/TWA. Works in WKWebView on iOS 16.4+. A native keep-awake plugin is a
  safe fallback.
- **YouTube play-along (`playAlong.js`, IFrame API).**
  - TWA: works.
  - Capacitor iOS: needs `allowsInlineMediaPlayback`. Some videos refuse embedding from a `capacitor://` origin
    (error 152/153), so test it. Using a custom `https` hostname in Capacitor usually solves it.
- **Bluetooth page-turn pedals** (`stage.js` keydown). Pedals act as keyboards, so this works everywhere.
- **Notifications (`notify.js`, `remind.js`).**
  - TWA: these become Android notifications ("notification delegation").
  - Capacitor: needs the Local Notifications plugin. iOS web push only works for installed PWAs, not in WKWebView.
- **.ics export, PDF export (jsPDF), share links/QR.** Downloads from a webview need the Share/Filesystem plugins on
  Capacitor. In a TWA they work like in Chrome.
- **Deep links** (student/class links, share links).
  - TWA: Digital Asset Links on `bagaljivko.github.io` handle this. Hosting on a user subpath of GitHub Pages makes
    `/.well-known/assetlinks.json` impossible, because it must sit at the domain root. **Prerequisite: a custom
    domain.** Source: https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs
  - iOS Universal Links have the same root-file need (`apple-app-site-association`).
- **IndexedDB size.**
  - TWA: shares Chrome's quota, same as today.
  - Capacitor: app storage is large and not removed by Safari's 7-day eviction. This is actually an improvement on the
    iOS PWA.

## Apple guideline 4.2 (minimum functionality)

Apple rejects apps that are "not sufficiently different from a mobile web browsing experience". Sources:
https://developer.apple.com/app-store/review/guidelines/ (4.2), and rejection reports such as
https://developer.apple.com/forums/thread/835422.

MARLI has a real argument on its side. It is an offline tool that uses the mic, a tuner, games and recordings, not a
website.

What lowers the risk:
- native mic permission prompts;
- local notifications;
- the native share sheet;
- haptics on the tuner;
- working fully offline;
- no visible browser UI or external links on the first screen.

Estimate: a 30–50% chance of at least one 4.2 or 2.1 rejection on the first submission. That is based on public
developer reports about Capacitor apps. Each round costs 1–7 days.

## Accounts and fees

- **Apple Developer Program: $99/year.** Source: https://developer.apple.com/programs/
  - Individuals are allowed.
  - Organisations need a D-U-N-S number (free, takes a few days to 2 weeks).
  - Serbia is a supported country, but forum reports show enrolment errors and identity-document requests for Serbian
    applicants. Allow 1–3 weeks. Sources: https://developer.apple.com/forums/thread/839108,
    https://developer.apple.com/forums/thread/842061
  - To be paid, the Paid Apps Agreement needs a bank account in the developer's own name and US tax forms (W-8BEN for an
    individual). Serbia has no US tax treaty, so 30% US withholding applies on US sales only. Estimate, because it rests
    on the general IRS treaty list; check with the accountant (legal.md).
- **Google Play: $25 once.** Source: https://support.google.com/googleplay/android-developer/answer/6112435
  - Serbia supports both developer and merchant registration. Payouts are in USD by default.
    Source: https://support.google.com/googleplay/android-developer/answer/9306917
  - New **personal** accounts must run a closed test with **12 testers opted in for 14 days in a row** before they can
    publish. Source: https://support.google.com/googleplay/android-developer/answer/14151465
  - **Organisation** accounts skip that rule, but they need a D-U-N-S number. Mile's students and the owner's circle
    could be the 12 testers.
  - Android developer verification (identity checks, even for sideloaded apps) is rolling out from Sept 2026. The Play
    account covers it. Source: https://developer.android.com/developer-verification/guides/faq
- **Individual vs. company.**
  - The store shows the developer's legal name as the seller, which is fine for "Ilija Milutinović".
  - A Serbian company (preduzetnik or d.o.o.) makes tax and invoicing cleaner. It also unlocks organisation accounts
    (which skip the 12-tester rule), but it needs D-U-N-S. Decide this together with legal.md.

## Commissions and payment rules (status December 2026)

- **Apple**
  - 30% standard.
  - 15% in the Small Business Program (under $1M/yr; you have to apply).
  - Subscriptions drop to 15% after a subscriber's first year.
  - Source: https://developer.apple.com/app-store/small-business-program/
- **Apple, US storefront.** Since the Epic contempt order (April 2025), apps may link to web checkout.
  - The Ninth Circuit (Dec 2025) upheld the order. It also said Apple may later charge a "reasonable" commission, once
    the district court approves one.
  - In 2026 Apple asked the Supreme Court for a stay. No final fee had been set as of the latest reports found.
  - Sources: https://www.iclarified.com/99335/appeals-court-reverses-zero-commission-ban-on-apple-says-27-fee-is-too-high,
    https://appleinsider.com/articles/26/04/29/app-store-policy-must-change-as-epic-convinces-us-circuit-court-to-reverse-stay
  - Treat US link-outs as allowed but unstable.
- **Apple, EU storefront (DMA).** Alternative payments and link-outs are allowed, with Apple's own fees.
  Source: https://developer.apple.com/support/payment-options-on-the-app-store-in-the-eu
  - **Serbia is not in the EU**, so Serbian users get the standard rules: no link-out to web checkout, no "buy cheaper
    on our site" text.
- **Apple exceptions that matter for MARLI.** The section numbers are from guideline 3.1.3:
  - **3.1.3(b) multiplatform:** someone who bought on the web can unlock the iOS app, as long as the same item is also
    sold as an in-app purchase in the app.
  - **3.1.3(c) enterprise:** schools or music schools that pay MARLI directly for their teachers and students can be
    billed outside the App Store.
  - **3.1.3(d) person-to-person services:** a teacher's live lessons can be paid outside the App Store. The
    teacher's software subscription cannot.
  - "Reader app" rules do not apply. MARLI is an interactive tool, not a content reader.
- **Google Play.**
  - Old model: 15% on the first $1M/yr, 15% on subscriptions.
  - After the March 2026 Epic settlement: 20% on IAP for new installs, 10% on subscriptions, plus a 5% billing fee if
    Play Billing is used. Link-outs to own checkout and alternative billing are allowed.
  - This rolls out to the EEA/UK/US by June 30, 2026, and to the **rest of the world (Serbia) by Sept 30, 2027**.
    Source: https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html
  - Program fee details: https://support.google.com/googleplay/android-developer/answer/15582165
  - Content bought outside the app can always be used inside it.
  - In a TWA, a digital purchase made inside the app must use Play Billing (through the Digital Goods API), unless
    the user is in a region or program that allows alternatives.
- **Practical model.**
  - Free download on both stores.
  - The subscription is sold on the web (see pricing.md).
  - The apps restore the entitlement after login.
  - Add store in-app purchase on iOS (required by 3.1.3(b)) and on Android (required in most regions until 2027). Price
    it ~15–20% higher, or accept the lower margin.
  - This needs a small entitlement server (RevenueCat's free tier, or the backend from infrastructure.md). Today there are
    no accounts, so this is the real blocker, not the stores.

## Review requirements

- **Privacy labels / Data safety.**
  - Data the developer collects today is close to "none": data stays on the device and in the user's own Drive.
  - Even so, declare that images and text are sent to Google Gemini when scanning, and Drive use with the user's
    permission.
  - Link `privacy.html` from both listings.
  - Sources: https://developer.apple.com/app-store/app-privacy-details/,
    https://support.google.com/googleplay/android-developer/answer/10787469
- **Account deletion.** Apple 5.1.1(v) and Google's policy both require in-app account deletion (plus a web link on
  Play) once the app lets people create an account. No accounts exist today. When accounts arrive, build deletion at
  the same time. "Disconnect Drive" should also offer to delete MARLI data from Drive.
- **Sign in with Apple (4.8).** This applies only if a third-party login (Google) becomes the **primary account**. Then
  an equivalent privacy-preserving option, such as Sign in with Apple, must be offered too. Connecting Drive only as
  backup storage is not a primary login.
- **Children.**
  - Do **not** enter Apple's Kids Category. It brings strict limits on links, purchases and third-party services,
    plus parental gates.
  - Choose Music or Education, age rating 4+.
  - On Play, if the "target audience" includes under-13s, the Families policy applies. It requires certified SDKs
    only, a privacy policy aimed at children, and care with sending children's photos to Gemini.
  - Safer choice: target audience 13+, with teachers and parents as the users who set things up. Children's mode is
    mentioned in the listing but not marketed as "for kids". This should be cross-checked in legal.md, because
    teachers do have minors as students.
  - Sources: https://developer.apple.com/app-store/review/guidelines/ (1.3),
    https://support.google.com/googleplay/android-developer/answer/9893335
- **Screenshots.**
  - Apple: 6.9" iPhone (1320×2868) is mandatory, and iPad 13" (2064×2752) is mandatory if iPad is supported.
    Source: https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications
  - Play: 2–8 phone screenshots, a 512px icon and a 1024×500 feature graphic.
  - The existing `tests/e2e` screenshot harness can produce these.
- **Listing text in English and Serbian.**
  - Apple has no Serbian App Store language. Serbian storefront users see English (or Croatian, which is
    available). So the Serbian text matters mainly on Play.
  - ASO basics:
    - Name plus subtitle, for example "MARLI – Guitar tuner & songbook".
    - Keywords: tuner, chords, guitar lessons, teacher, songbook.
    - Use "štimer" and "akordi" on Play in Serbian.
    - The first three screenshots should show the tuner, a song with chords and the teacher inbox.
    - Ask happy users (Mile's students) for early ratings.
- **Build machines for iOS.**
  - Xcode needs macOS. Options:
    - a used Mac mini M1 (~€350–450, estimate from local listings);
    - MacinCloud (~$25–50/month);
    - Codemagic (free tier of 500 build minutes/month on macOS) or GitHub Actions macOS runners to build and upload to
      TestFlight from the cloud.
  - Sources: https://codemagic.io/pricing/, https://www.macincloud.com/pricing
  - Cloud builds are enough for releases. A real iPhone is needed to test the mic and latency (any iPhone that runs
    iOS 17+).
  - TestFlight: up to 10,000 external testers. The first external build goes through a short review.

## Timeline and cost

**Android (TWA)**
- Best case, 3 weeks:
  - custom domain + `assetlinks.json` + Bubblewrap build;
  - Play account on day 1;
  - 14-day closed test;
  - review in 1–3 days.
  - Cost: $25 + domain (~€15/yr).
- Likely, 5–7 weeks: identity verification delays, finding 12 active testers, one policy fix (Data safety or target
  audience). Cost: $25 + domain + ~20–30 hours of work (estimate).
- Bad case, 3 months: a rejection or suspension on Families or Gemini data grounds, a tester clock reset, and
  payments-profile trouble.

**iOS (Capacitor)**
- Best case, 6 weeks:
  - enrolment;
  - Capacitor shell;
  - native Google sign-in;
  - mic and camera strings;
  - local notifications;
  - TestFlight with Mile's students;
  - approved first time.
  - Cost: $99 + Codemagic free + a borrowed iPhone.
- Likely, 2–3 months: one or two 4.2/2.1 rejections, and the Drive OAuth rework plus testing on real devices. Cost:
  $99 + ~€400 used Mac or ~$100 cloud Mac + ~60–100 hours (estimate).
- Bad case, 4–6 months or abandoned: repeated 4.2 rejections, which would force more native features. Add Apple
  enrolment stalls for a Serbian applicant and in-app purchase/entitlement work if paid features exist at launch.

**Why Android first**
- Same code, almost no risk to the PWA.
- Most guitar students in Serbia use Android (estimate based on StatCounter's regional share, about 75–80% Android).
- The 12 testers already exist.
- It proves the listing, privacy declarations and screenshots before paying Apple and buying a Mac.

## Prerequisites before either store

- A custom domain (needed for asset links and universal links, and better for trust than github.io).
- A demo/reviewer mode that works without a Gemini key or a Google account.
- A decision on individual vs. company (legal.md), and on whether paid features launch at the same time. Recommended:
  launch the store apps free first, add payments after.
