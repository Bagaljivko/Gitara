// Rad bez interneta: cela aplikacija se čuva u kešu i služi iz njega (uvek ista, usklađena verzija).
// Nova verzija = novi broj u CACHE (scripts/update-sw.mjs). Aplikacija tada prikaže „Osveži“.
const CACHE = "gitara-v268";
const SHELL = [
  "./",
  "index.html",
  "privacy.html",
  "predaja.html",
  "manifest.webmanifest",
  "src/activity.js",
  "src/attendance.js",
  "src/audio.js",
  "src/backups.js",
  "src/chordChart.js",
  "src/chordCheck.js",
  "src/chordDict.js",
  "src/chordSeq.js",
  "src/chordnames.js",
  "src/chordrec.js",
  "src/chords.js",
  "src/classChallenge.js",
  "src/classDialog.js",
  "src/classLink.js",
  "src/classMine.js",
  "src/classParts.js",
  "src/classView.js",
  "src/collate.js",
  "src/collections.js",
  "src/courses.js",
  "src/coursesView.js",
  "src/db.js",
  "src/demo.js",
  "src/deskChords.js",
  "src/deskHeads.js",
  "src/deskLayout.js",
  "src/deskSearch.js",
  "src/deskShell.js",
  "src/deskTuner.js",
  "src/devices.js",
  "src/diag.js",
  "src/diagLog.js",
  "src/diagram.js",
  "src/dragList.js",
  "src/drive.js",
  "src/driveGate.js",
  "src/editorDesk.js",
  "src/feedback.js",
  "src/fingerLegend.js",
  "src/firstSteps.js",
  "src/freeplay.css",
  "src/freeplay.js",
  "src/freeplayListen.js",
  "src/freeplayMono.js",
  "src/freeplayPlace.js",
  "src/freeplayText.js",
  "src/gemini.js",
  "src/getReady.js",
  "src/guitarSamples.js",
  "src/handSvg.js",
  "src/handoff.js",
  "src/headstockKnobs.js",
  "src/hints.js",
  "src/i18n-en.js",
  "src/i18n.js",
  "src/install.js",
  "src/installNudge.js",
  "src/intonation.js",
  "src/keyWheel.js",
  "src/keys.js",
  "src/ks.js",
  "src/latencyCalib.js",
  "src/lessons.js",
  "src/libDesk.js",
  "src/libLists.js",
  "src/lyricsFit.js",
  "src/lyricsUI.js",
  "src/lzstring.js",
  "src/main.js",
  "src/migLinks.js",
  "src/migrate.js",
  "src/music.js",
  "src/myEx.js",
  "src/naming.js",
  "src/nastava.js",
  "src/navAcct.js",
  "src/notify.js",
  "src/oldAuth.js",
  "src/overview.js",
  "src/pBarre.js",
  "src/pChords.js",
  "src/pEar.js",
  "src/pHunter.js",
  "src/pRP.js",
  "src/pRhythm.js",
  "src/pScales.js",
  "src/pSing.js",
  "src/pSong.js",
  "src/pSpider.js",
  "src/pTab.js",
  "src/pdf.js",
  "src/pdfQueue.js",
  "src/pdfTab.js",
  "src/pitchtrack.js",
  "src/plan.js",
  "src/planView.js",
  "src/playAlong.js",
  "src/practice.css",
  "src/practice.js",
  "src/practiceBoard.js",
  "src/practiceCommon.js",
  "src/practiceListen.js",
  "src/practicePitch.js",
  "src/practiceText.js",
  "src/practiceTrack.js",
  "src/prefsSync.js",
  "src/prijem.js",
  "src/progress.js",
  "src/qr.js",
  "src/recComments.js",
  "src/recCompare.js",
  "src/recTools.js",
  "src/remind.js",
  "src/restore.js",
  "src/rhythm.js",
  "src/rhythmPicker.js",
  "src/rhythmView.js",
  "src/scales.js",
  "src/scanText.js",
  "src/schedule.js",
  "src/sectionLabel.js",
  "src/session.js",
  "src/setlistsView.js",
  "src/settingsView.js",
  "src/shareCode.js",
  "src/shareConfig.js",
  "src/shareImport.js",
  "src/shareService.js",
  "src/sharelink.js",
  "src/sheetExtras.js",
  "src/skalePath.js",
  "src/skaleTheory.js",
  "src/songChrome.js",
  "src/songDup.js",
  "src/songEditor.js",
  "src/songIdentity.js",
  "src/songMerge.js",
  "src/songParts.js",
  "src/songPath.js",
  "src/songPlay.js",
  "src/songPlayer.js",
  "src/songPlayerCore.js",
  "src/songPracticeCard.js",
  "src/songPracticeUI.js",
  "src/songQuick.js",
  "src/songReview.js",
  "src/songSync.js",
  "src/songTips.js",
  "src/songTouchEdit.js",
  "src/songformat.js",
  "src/songmodel.js",
  "src/songs.js",
  "src/stage.js",
  "src/statsView.js",
  "src/streak.js",
  "src/streamRead.js",
  "src/strings.js",
  "src/studentProfile.js",
  "src/styles.css",
  "src/suggest.js",
  "src/sync.js",
  "src/syncClock.js",
  "src/syncDrive.js",
  "src/syncEngine.js",
  "src/syncLocal.js",
  "src/syncMerge.js",
  "src/syncRunner.js",
  "src/syncWorker.js",
  "src/synth.js",
  "src/tab.css",
  "src/tabData.js",
  "src/tabEditor.js",
  "src/tabScanText.js",
  "src/tabSong.js",
  "src/tabText.js",
  "src/tabView.js",
  "src/tabs.js",
  "src/teach.js",
  "src/teachBox.js",
  "src/teachReport.js",
  "src/teachTour.js",
  "src/teachView.js",
  "src/textCase.js",
  "src/tour2.js",
  "src/tourSteps.js",
  "src/tuner.js",
  "src/tunerSettings.js",
  "src/tunerWave.js",
  "src/tunings.js",
  "src/ui.js",
  "src/update.js",
  "src/version.js",
  "src/versionsView.js",
  "src/wakelock.js",
  "src/welcome.js",
  "src/whatsnew.js",
  "src/ytPick.js",
  "src/ytShare.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-192.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/marli-192.png",
  "assets/headstock.webp"
];
// Retko korišćeni veliki fajlovi (PDF): preuzimaju se u pozadini, posle instalacije, da ne usporavaju prvo otvaranje.
const LAZY = ["courses/index.json", "vendor/jspdf.umd.min.js", "vendor/pdfjs/pdf.min.mjs", "vendor/pdfjs/pdf.worker.min.mjs", "fonts/DejaVuSansMono.ttf", "fonts/DejaVuSansMono-Bold.ttf", "assets/guitar/40.mp3", "assets/guitar/41.mp3", "assets/guitar/42.mp3", "assets/guitar/43.mp3", "assets/guitar/44.mp3", "assets/guitar/45.mp3", "assets/guitar/46.mp3", "assets/guitar/47.mp3", "assets/guitar/48.mp3", "assets/guitar/49.mp3", "assets/guitar/50.mp3", "assets/guitar/51.mp3", "assets/guitar/52.mp3", "assets/guitar/53.mp3", "assets/guitar/54.mp3", "assets/guitar/55.mp3", "assets/guitar/56.mp3", "assets/guitar/57.mp3", "assets/guitar/58.mp3", "assets/guitar/59.mp3", "assets/guitar/60.mp3", "assets/guitar/61.mp3", "assets/guitar/62.mp3", "assets/guitar/63.mp3", "assets/guitar/64.mp3", "assets/guitar/65.mp3", "assets/guitar/66.mp3", "assets/guitar/67.mp3", "assets/guitar/68.mp3", "assets/guitar/69.mp3", "assets/guitar/70.mp3", "assets/guitar/71.mp3", "assets/guitar/72.mp3", "assets/guitar/73.mp3", "assets/guitar/74.mp3", "assets/guitar/75.mp3", "assets/guitar/76.mp3", "assets/guitar/77.mp3", "assets/guitar/78.mp3", "assets/guitar/79.mp3", "assets/guitar/80.mp3", "assets/guitar/81.mp3", "assets/guitar/82.mp3", "assets/guitar/83.mp3", "assets/guitar/84.mp3", "assets/guitar/85.mp3", "assets/guitar/86.mp3"];
const fresh = (u) => new Request(u, { cache: "reload" }); // zaobiđi HTTP keš da se verzije ne pomešaju

let bgSwap = false; // v2.5.66: nova verzija preuzeta dok je aplikacija bila u pozadini
self.addEventListener("install", e => {
  // Početna strana direktno iz keša, bez buđenja service worker-a (Chrome 123+): posle dužeg nekorišćenja telefon
  // ugasi service worker, a njegovo ponovno pokretanje je bio beli ekran sa kružićem pre prvog prikaza.
  // Samo tačna adresa aplikacije bez ?… (deljeni linkovi, „Popravi“ i sl. idu kroz fetch ispod).
  try {
    if (e.addRoutes && self.URLPattern) {
      const scope = new URL(self.registration.scope);
      e.addRoutes({ condition: { requestMode: "navigate", urlPattern: new URLPattern({ protocol: scope.protocol.slice(0, -1), hostname: scope.hostname, pathname: scope.pathname, search: "" }) }, source: { cacheName: CACHE } });
    }
  } catch (_) {}
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(fresh));
    // Prvo instaliranje, ili prelaz sa starih verzija (≤ v24, bez dugmeta „Osveži“): aktiviraj odmah.
    const legacy = (await caches.keys()).some(k => { const m = /^gitara-v(\d+)$/.exec(k); return m && +m[1] <= 24; });
    if (!self.registration.active || legacy) { self.skipWaiting(); return; }
    // v2.5.66: aplikacija je u pozadini (nijedan prozor nije na ekranu) — nova verzija preuzima odmah, a skriveni prozori
    // se tiho ponovo učitaju (aktivacija ispod), pa se korisnik vraća u novu verziju. Prozor na ekranu: traka „Osveži“.
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (wins.length && !wins.some(c => c.visibilityState === "visible" || /#\/(uredi|uvoz)/.test(c.url))) { bgSwap = true; self.skipWaiting(); } // usred uređivanja pesme: čeka „Osveži“
  })());
});
self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });
// Prenos velikih fajlova iz starog keša i brisanje starijih verzija — jednom, u pozadini, nikad ispred zahteva.
let cleaning = null;
const cleanup = () => cleaning || (cleaning = (async () => {
  const keys = await caches.keys();
  const c = await caches.open(CACHE);
  for (const u of LAZY) {
    if (await c.match(u)) continue;
    for (const k of keys) { if (k === CACHE) continue; const r = await (await caches.open(k)).match(u); if (r) { await c.put(u, r); break; } }
  }
  // samo STARIJE verzije (novija koja se upravo instalira ostaje!)
  const ver = (k) => { const m = /^gitara-v(\d+)$/.exec(k); return m ? +m[1] : -1; }, mine = ver(CACHE);
  await Promise.all(keys.filter(k => k.startsWith("gitara-") && ver(k) < mine).map(k => caches.delete(k)));
  await Promise.all(LAZY.map(async u => { if (!(await c.match(u))) await c.add(fresh(u)); })).catch(() => {});
})().catch(() => {}));
self.addEventListener("activate", e => {
  // Aktivacija mora biti trenutna: dok traje, pregledač drži sve zahteve (i ponovno učitavanje posle „Osveži“) —
  // to je bio beli ekran sa kružićem posle ažuriranja. Zato ovde SAMO preuzimanje stranice; ostalo posle (fetch).
  const claimed = self.clients.claim();
  e.waitUntil(claimed);
  // posle aktivacije (ne unutar nje — ponovno učitavanje bi čekalo samo sebe): skriveni prozori → nova verzija
  if (bgSwap) { bgSwap = false; claimed.then(async () => { for (const c of await self.clients.matchAll({ type: "window" })) if (c.visibilityState === "hidden") c.navigate(c.url).catch(() => {}); }); }
});
// v1.95: dodir na obaveštenje → otvori MARLI (ili već otvoren prozor) na tom mestu
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const href = (e.notification.data && e.notification.data.href) || "";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = all[0];
    if (c) { await c.focus(); c.postMessage({ type: "marli-open", href }); return; }
    await self.clients.openWindow("./" + href);
  })());
});
// v2.4.3: podsetnik za vežbanje i kad je aplikacija zatvorena (instalirana, Android/Chrome — periodična sinhronizacija)
self.addEventListener("periodicsync", e => {
  if (e.tag !== "marli-remind") return;
  e.waitUntil((async () => {
    const c = await caches.open("marli-meta"); const r = await c.match("./__remind"); if (!r) return;
    const cfg = await r.json(); if (!cfg.on) return;
    const now = new Date(), day = now.toISOString().slice(0, 10);
    if (now.getHours() * 60 + now.getMinutes() < cfg.h * 60 + cfg.m || cfg.practiced === day || cfg.shown === day) return;
    await self.registration.showNotification(cfg.t || "MARLI", { body: cfg.s || "", tag: "remind", icon: "icons/icon-192.png", data: { href: "#/vezbe" } });
    await c.put("./__remind", new Response(JSON.stringify({ ...cfg, shown: day }), { headers: { "content-type": "application/json" } }));
  })());
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // npr. Gemini API ide direktno na mrežu
  if (url.pathname.includes("/docs/")) return; // predlozi/dokumentacija (npr. docs/marli/) — ne aplikacija, uvek sa mreže
  if (!cleaning) e.waitUntil(new Promise(r => setTimeout(r, 2000)).then(cleanup)); // posle prvog prikaza, ne pre
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Navigacija na samu aplikaciju → keširana početna strana; ostale stranice (npr. privacy.html) → svoj fajl
    const isPage = e.request.mode === "navigate" && !/\/(privacy|predaja)\.html$/.test(url.pathname); // v2.5.90: predaja.html (prelazak na novu adresu)
    // ?v=… u adresi (dodaje se pri objavi) samo sprečava mešanje verzija u kešu pregledača — ovde je svejedno
    const cached = await cache.match(isPage ? "./" : e.request, { ignoreSearch: true })
      || (LAZY.some(u => url.pathname.endsWith("/" + u)) ? await caches.match(e.request, { ignoreSearch: true }) : null); // još u starom kešu
    if (cached) return cached;
    try {
      const res = await fetch(e.request);
      if (res && res.ok && LAZY.some(u => url.pathname.endsWith("/" + u))) cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      if (e.request.mode === "navigate") { const home = await cache.match("./"); if (home) return home; }
      throw err;
    }
  })());
});
