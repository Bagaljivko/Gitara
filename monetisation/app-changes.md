# App changes needed to sell MARLI to strangers

**Takeaway.** Today MARLI quietly assumes the person already knows the owner. First run asks "already using MARLI? connect Google", scanning stops at "paste a Gemini API key", the language defaults to Serbian, and feedback goes to the owner's private Sheet with the user's email. Selling it needs about **48–75 developer days** (about 2.5–4 months for one developer) of app work. That figure includes the ~20% overhead CLAUDE.md requires for mockups, design review and three test runs. Almost all of it is **blocked on infrastructure** that does not exist yet: a small backend for accounts, entitlements and a Gemini proxy with quotas (see infrastructure.md). It is also blocked on an explicit owner decision. ROADMAP.md lists "Paid services (… scanning without a personal Gemini key via a server …)" under *decided against*, so that decision has to be reversed before any of this starts.

The browser walkthrough as a stranger was blocked in this session, so these findings come from the code. Estimates are mine, based on the size of comparable existing modules.

## 1. Onboarding for people with no teacher and no key

- **What and why.** `src/welcome.js` is written for *returning* users. Its body ("Already using MARLI on another phone…") and its list item "your Gemini key (no retyping)" mean nothing to a stranger, and the primary button is "Connect Google account". The first tour (`tourSteps.js`, `FIRST_PHONE` / `FIRST_DESK`) has a `S.gemini` step that sends people to Google AI Studio to create an API key. A stranger will not do that. `firstSteps.js` counts "Connect your Google account" as one of the four first steps.
- **Change.** Make the welcome screen offer "Start", "I have a teacher" (reuse `TEACH_CHOICES`) and a smaller "I already have an account". Drop the Gemini step from both tours and replace it with "You have N free scans", shown with a `.chip`. In First steps, swap "Connect Google" for "Scan your first song" and make the account step optional. Keep `dialog()` and the existing tour engine; no new screens.
- **Where.** `welcome.js`, `tourSteps.js` (`S.gemini`, `FIRST_*`), `firstSteps.js`, plus new `wel.*`, `fs.*` and `tour` keys in `i18n.js` and `i18n-en.js`.
- **Effort.** M, 3–4 days. Depends on the scan proxy (section 2).

## 2. Remove owner-specific bits (the pasted API key)

- **What and why.** `gemini.js` calls `generativelanguage.googleapis.com` directly with `getApiKey()` (stored as `geminiKey`). Settings has a full "Gemini key" card: input, AI Studio link, model picker, "sync the key" switch and delete (`settingsView.js` around lines 54–100 and 520–650). `songEditor.js` `scanReady()` and `pdfQueue.js` block on a missing key. `sync.js` syncs the key as a "secret". `diag.js` reports the key's shape. None of this can ship to paying users.
- **Change.** Point `generate()` at the backend proxy and send a session token instead of `x-goog-api-key`. Turn `scanReady()` into a quota check that opens the upgrade sheet when the user is out. Hide the model picker and the key card behind "Advanced → Use my own Gemini key". Keep that option for the owner and power users, who then skip the quota. Take the key out of the welcome text, the tour and the sync-done message (`sw.noKey`).
- **Where.** `gemini.js` (`generate`, `listModels`, `testKey`), `songEditor.js`, `pdfQueue.js`, `settingsView.js`, `sync.js`, `diag.js`.
- **Effort.** M–L, 5–8 days. Depends on the proxy, server-side quotas and server-side model choice.

## 3. Accounts and sign-in

- **What and why.** Today "account" means the Google Drive OAuth connection (`syncCfg`, `gitara-sync.email`). `navAcct.js` and the settings hero (`.set-hero`) only show Drive status. A paid plan needs an identity that has nothing to do with Drive scopes. The 2.5.66 migration showed how fragile the Drive scopes are. iOS also needs Sign in with Apple if Google sign-in is offered (App Store guideline 4.8).
- **Change.** Add a new `src/account.js` with Google, Apple and email magic-link sign-in through the auth provider chosen in infrastructure.md. Keep Drive sync as an optional "storage" switch under the account, not as the account itself. The hero shows the account plus the plan; Drive status moves to a row.
- **Where.** New `account.js`, `navAcct.js`, the `settingsView.js` hero and `drive` page, `welcome.js`.
- **Effort.** L, 6–10 days. Depends on the auth backend and on the Apple developer account (app-stores.md).

## 4. Paywall and upgrade screens

- **Change.** Add one "MARLI Plus" page built the same way as the other settings pages (`mkDet` + `.set-grp` / `.tch-row` rows): what you get, price, `.btn.primary.wide` "Start", the auto-renew text and links to Terms and Privacy. Open it from the places where a limit is hit (scan quota, Nth student) and from Settings. Never open it in the middle of a game, the tuner, stage mode or children's mode; reuse `busy()` from `installNudge.js`.
- **Purchase.** On the web, use a merchant-of-record checkout (Paddle or Lemon Squeezy, which handle EU VAT) in a new tab, then refresh the entitlement. In the stores, use Play Billing (TWA, Digital Goods API) and StoreKit (wrapper). A unifier such as RevenueCat keeps a single entitlement check in the app.
- **Effort.** M, 4–6 days for web. Store billing adds L, 5–8 days. Depends on the payment provider and the store listings.

## 5. Free-tier limits and how they're shown

- **Scans.** This is the natural limit, because every scan costs real money. The server enforces it and the app only displays it: "3 of 5 scans left this month" in the scan dialog and as the `.sr-v` value on the settings row.
- **Teacher students.** Allow a few free students (for example 3). Check the count in `teach.js` `addStudent()` and show "3/3" on the "Students" row (`#shTchN`). Students never pay to receive from a paying teacher.
- **Songs.** Do **not** limit songs. They live on the device, a limit cannot be enforced honestly, and it clashes with "never lose the user's songs".
- **Effort.** M, 3–5 days, including an entitlement cache (section 6).

## 6. Offline and lapsed subscriptions

- **Rule.** Everything the user created stays readable, editable, playable and exportable, always. A lapse only stops the paid *actions*: scans beyond the free quota, new students beyond the free limit, and possibly group-lesson features.
- **Offline.** Cache a signed entitlement with an expiry and a 7–14 day grace period, so a Plus user on a plane keeps Plus. Scanning already needs a network connection.
- **Teacher lapse.** Students keep everything already sent to them, because it sits in their own library. Existing students stay listed; only adding more is blocked.
- **Sync rule (CLAUDE.md).** The entitlement cache is marked "only on this device", because the server is the source of truth. Add it to the local-only list in `backups.js`. The analytics opt-out and the age answer go through `prefsSync.js`. The restore test must cover all of this.
- **Effort.** M, 2–4 days, plus a new e2e spec for the lapse case.

## 7. Settings: account, plan, restore, export, delete

- **Change.** Add an "Account" group at the top: account, plan (with renewal date), "Manage subscription" (provider portal or store page), "Restore purchases" (required by Apple), "Export my data" (reuses the existing backup-file row `bk`) and "Delete account". Both Apple and Google Play require in-app account deletion. Delete calls the backend and then the existing `syncLocal.wipeForAccount()`, after offering an export first.
- **Effort.** M, 3–4 days.

## 8. Support and feedback

- **What and why.** `feedback.js` posts to the owner's Apps Script Sheet and attaches the user's email and the diagnostics by default. That does not scale and is awkward under GDPR once strangers use it.
- **Change.** Send feedback to a support inbox or helpdesk through the backend. Make attaching the email opt-in and keep diagnostics opt-in. Add a "Help" row that links to a short FAQ in `docs/` covering scanning, sync, billing and cancelling.
- **Effort.** S–M, 2–3 days.

## 9. Analytics (privacy-friendly)

- **Tool.** Use Plausible (cookieless, EU-hosted) for the website and simple app events, or self-hosted or EU PostHog with person profiles off if funnels are needed. Identify only by the existing random `marli-dev` ID and send no song content. Add an opt-out switch in Settings, and send nothing in children's mode or for under-age accounts.
- **Code.** Add a new `src/analytics.js` that queues events like `feedback.js` `enqueue()` does, and hook it into existing places.
- **Key events.**
  - first_open
  - onboarding_choice
  - tuner_started
  - first_song_added (scan, import, typed or demo)
  - scan_started, scan_succeeded and scan_failed (duration bucket, quota left)
  - quota_hit
  - paywall_shown (trigger)
  - checkout_started, purchase_completed, restore, lapse
  - teacher_mode_on, student_connected, item_sent
  - game_round_done
  - install_accepted
  - account_created, sync_connected
- **Effort.** M, 3–4 days.

## 10. i18n

- **Change.** `i18n.js` `initialLang()` always falls back to `'sr'`. Strangers abroad would land in Serbian, so default from `navigator.language` (en unless sr/hr/bs/sh/me): S, 0.5–1 day. Show prices with the store or provider price strings, or with `Intl.NumberFormat`. Every new key goes into both language files after `'room.title'`.
- **Later.** Each extra language means roughly 3,400 strings plus the practice texts: L per language, not counted here.

## 11. Legal screens, age gate, parental consent

- **Privacy and terms.** `privacy.html` describes the owner's Sheet and the 2.5.66 migration notes. Rewrite it for the backend and its processors (Gemini, payments, analytics, auth). Add Terms of Service and subscription terms, linked from the paywall and Settings.
- **Age gate.** Ask a neutral age question at *account creation*, not at first open, because the app works without an account. Under the national threshold (GDPR Art. 8: 13–16 depending on country; COPPA: 13), switch to parent consent (a parent signs in or confirms by email). The child then gets children's mode (`marli-kid`), no analytics, and a parental gate before any purchase UI.
- **Teachers.** Teachers who add child students accept teacher-as-controller terms.
- **Effort.** M, 3–5 days for the app side. The texts themselves come from legal.md.

## Sequence

1. Owner reverses the "no paid services" decision. The backend gets built: auth, entitlements, scan proxy (not counted here).
2. Language detection plus the stranger onboarding without a key (sections 10 and 1), 3.5–5 days.
3. Scan through the proxy, key UI moved to Advanced (section 2), 5–8 days.
4. Accounts (section 3), 6–10 days.
5. Legal screens, age gate and analytics with opt-out (sections 11 and 9), 6–9 days. These have to be in place before charging anyone.
6. Limits, entitlement cache, offline and lapse behaviour (sections 5 and 6), 5–9 days.
7. Web paywall and checkout (section 4), 4–6 days.
8. Settings account, plan, restore and delete, plus support (sections 7 and 8), 5–7 days.
9. Store billing once the store listings exist (section 4), 5–8 days.

**Total.** 39–62 days of build, plus ~20% for mockups, design review and the three test runs per change: **about 48–75 developer days**. A web-only launch that skips step 9 comes to about 42–65 days.
