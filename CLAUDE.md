# MARLI (Gitara) — pravila rada

## Pravilo dizajna (važi za svaku promenu)
- Sve što se gradi mora da radi **sve funkcije efikasno** i da **izgleda i deluje kao ostatak aplikacije**, na telefonu i na računaru.
- Koristi postojeće delove aplikacije, ne nove stilove:
  - naslov stranice (`.view h1`) i `‹ Nazad` (`.back`);
  - male sekcije (`.tch-sec`);
  - grupe redova (`.set-grp` + `.tch-row` sa `.sr-ic` pločicom, naslovom, sivim podnaslovom i `›`);
  - dugmad (`.btn`, `.btn.primary`, `.btn.wide`, `.btn.small`);
  - čipovi (`.chip`), segmenti (`.seg-tabs`), kartice (`.card`), prozori (`dialog()` iz `ui.js`);
  - boje i mere iz `:root` (`--accent`, `--surface`, `--line`, `--muted`, `--radius`, `--mono`).
- Akordi iznad teksta izgledaju kao na ekranu pesme (narandžasti akordi u redu iznad teksta, monospace).
- **Ako zahtev ne može da stane u to** — nešto bi radilo lošije, ne bi se uklopilo u izgled, ili bi se dupliralo sa postojećim — **ne gradi odmah: prvo se javi i predloži bolje rešenje.**
- **Sinhronizacija i rezervna kopija (važi za svaku promenu):** sve što nova funkcija čuva odmah ide u sinhronizaciju i rezervnu kopiju (i vraćanje) — ili je izričito označeno kao „samo na ovom uređaju“ (npr. poslednja otvorena kartica). Test vraćanja to proverava.
- Vidljive promene: prvo maketa iz prave aplikacije (privremeni `tests/e2e/specs/99-shot.mjs`, posle obrisati), pa gradnja.
- **Probno (dok korisnik ne odluči da li postaje pravilo):** uz svaku maketu ide i mišljenje agenta `marli-dizajn` (telefon i računar, srpski i engleski). Agent ne odobrava i ništa se ne menja po njegovom mišljenju unapred — korisnik dobija maketu **i** ono što je agent rekao, pa sam odlučuje.

## Izdanje
- Verzija u `src/version.js`, zatim `node scripts/update-sw.mjs`.
- „Šta je novo“ (sr/en) na vrh `NOTES` u `src/whatsnew.js`.
- Odeljak u `docs/novosti/index.html` (id `v{verzija}`) sa slikom u `docs/novosti/img/` (pola veličine, 128 boja).
- `ROADMAP.md` (plan razvoja, na engleskom): posle svakog izdanja prebaci urađeno u „Recently shipped“ i upiši nove ideje i odluke.
- Tekst: srpski (ekavica, latinica — bez ćirilice) i engleski. Novi ključevi u `src/i18n.js` i `src/i18n-en.js` posle `'room.title'` (vežbe: `src/practiceText.js`); bez duplih ključeva.

## Testovi (po Cookbook-u, claude-code/testing.md)
- **Tokom rada:** `node scripts/affected.mjs` (ili `--run`) — bira testove za izmenjeni deo po zavisnostima: jedinični po
  uvozima, browser po `tests/e2e/coverage-map.json` (upisuje ga pun prolaz). Zajednički kod (lista `SHARED` u skripti:
  `db.js`, `sync*.js`, `ui.js`, `i18n*.js`, `main.js`, `sw.js`, `index.html`, test pomoćnici…) ili nepoznat fajl → sve.
- **Pre svakog spajanja u `main`:** `node scripts/verify.mjs` — ceo paket zelen (provera sintakse i verzije, jedinični, browser).
  **Pri izdanju:** `node scripts/verify.mjs --release` (+ objavljena kopija, jednom). Ništa ne ide u `main` bez zelenog prolaza.
- **Noću:** `.github/workflows/nightly.yml` (02:41 UTC, besplatno) — ceo paket sa objavljenom kopijom. Crven noćni prolaz se popravlja pre novog posla.
- **Browser testovi paralelno** — to je i kapija za `main` (od 4. 12. 2026: 3 paralelna prolaza = isti rezultati po imenu kao
  pojedinačni). Ako se paralelni i pojedinačni ikad razlikuju: kapija se vraća na `--serial` dok se razlika ne objasni.
  3 radnika, od najduže specifikacije; specifikacije osetljive na vreme ili zvuk imaju
  `export const serial = true` i idu same, posle. `--serial` = jedan po jedan. Nikad dva pokretanja paketa odjednom
  (`verify` se zaključava); ako se fajl menja tokom testa — `verify` pada, ispočetka.
- **Bezbednost na prvom mestu:** nikad ne briši i ne slabi test bez odobrenja korisnika.
- **Testira se ono što ide u `main`:** grana je uvek `main` + novi komiti (posle `git fetch` i spajanja ako je `main` odmakao),
  pa `verify` proverava baš kandidata za spajanje. Ako se `main` promeni posle prolaza — ponovo.
- **Paralelni testovi moraju da budu izolovani:** bez fiksnih portova, zajedničkih profila pregledača i fiksnih putanja
  fajlova (npr. slike ekrana sa istim imenom). Test izolacije to proverava.
- **Mapa pokrivenosti ne sme da zastari:** noćni prolaz je prepravlja; ako je starija od poslednje izmene `src/`,
  `affected.mjs` bira sve.
- **Logika u jedinične testove:** pravila i proračuni (sinhronizacija, spajanje, formati, rezervne kopije) testiraju se
  jediničnim testovima; browser testovi samo za ono što se vidi i klikće.
- **Uklonjen ili spojen test** navodi koji test ga pokriva, a **namerno ubačena greška** u pokriveni kod i dalje mora da
  obori bar jedan test (proveri se pre nego što se test ukloni).
- **Svaka ispravka greške počinje testom koji pada na starom kodu** (po `PRINCIPLES.md`), pa tek onda popravka.
- Jedna specifikacija: `--only NN`. Simulacija više uređaja: `node tests/sim/multidevice.mjs [--only ime]` (pre izmena
  sinhronizacije i prelaska; nije u noćnom prolazu jer traži staru verziju u radnom stablu).
- **Posle push-a:** GitHub ponekad kasni sa pokretanjem objave i do ~15 min (2.5.88: 13 min). Ručno pokretanje
  (`workflow_dispatch`) tek ako ni posle 15 min nema pokretanja — inače se objavljuje dvaput.

## Ostalo
- Push samo na `main`. Poruke komita na srpskom.
- Nikad tajne u repozitorijumu; Gemini ključ ostaje na uređaju / Drive-u korisnika. `SHARE_API_KEY` je namerno javan i ograničen.
- Kod štimera se ne menja bez odobrenja (test 02, `--approve-tuner` samo uz odobrenje).

## Cookbook (Bagaljivko/Cookbook)
- At the start of every session, check the Cookbook's CHANGELOG.md for anything new since your last check, and tell me if something applies here before starting work.
- **Poslednja provera Cookbook-a:** `d0a3ee3` · 4. 12. 2026 (posle toga i `2ea5771`, `1ab79c9` — services-keeper, predloženo).
  Posle svake provere ovde upiši novi komit i datum.
- After every compaction, re-read Cookbook's CHANGELOG.md and apply new rules.
- Before building, check the Cookbook repo for relevant recipes and follow its PRINCIPLES.md and claude-code/ practices. Use the right defaults from PRINCIPLES.md: personal/single-user apps (no server, user's own Drive, user's own key) vs multi-user business tools (cheapest managed server, logins, roles). When something new works well, add it to the Cookbook using its template and update INDEX.md.
- MARLI je lična aplikacija (personal/single-user): bez servera, korisnikov Drive, korisnikov Gemini ključ.
- Cookbook se priključuje samo za čitanje; u njega se piše samo kad se dodaje novi unos (TEMPLATE.md + red u INDEX.md). Cookbook ne menja pravila ovog projekta.
- Whenever you add something to the Cookbook, tell me in your report what you added and why.
- Činjenične greške u postojećim unosima Cookbook-a smeju da se isprave — ništa drugo (bez preformulisanja i preuređivanja). Za svaku ispravku red u CHANGELOG.md, a u izveštaju: šta je ispravljeno i zašto.

## Agenti (samo na zahtev)
- U `.claude/agents/`: `marli-ideje` (proizvod + akustika: predlozi poboljšanja i novih funkcija), `marli-uklapanje`
  (da li se nova funkcija uklapa u aplikaciju), `marli-dizajn` (izgled i doslednost), `marli-qa` (pokušava da pokvari, pa predlaže), `marli-igre` (igre i vežbe: zarazne i korisne, zajedno sa `marli-ideje`).
  Još: `marli-konkurencija` (poređenje sa sličnim aplikacijama), `marli-sinhronizacija` (sinhronizacija i sigurnost podataka,
  simulacija više uređaja), `marli-nastavnik` (pedagogija i strana nastavnik–učenik), `marli-utisci` (tabela „MARLI utisci“ —
  samo ID korisnika, bez imejlova), `marli-tekst` (tekstovi, srpski i engleski).
  `marli-ux` (UX vođa: prođe aplikaciju kao učenik, dete i nastavnik, pa napravi zadatke za `marli-qa` i opis za `marli-dizajn`;
  glavna sesija im ih prosleđuje, a sve se vraća korisniku na odluku). Izuzetak: `marli-ux` se pokreće kad korisnik traži **ili kad je
  potrebno** (nov tok ili veća vidljiva promena kroz više ekrana) — uz kratku najavu korisniku zašto; ne za sitne izmene.
  `marli-plan` vodi `ROADMAP.md` (plan razvoja i ideje) — jedini agent koji sme da menja fajl, i to samo taj.
- Pokreću se **samo kad korisnik izričito traži agente / provere** — nikad sami. Samo čitaju i izveštavaju; ništa ne menjaju.
  Probni izuzetak: `marli-dizajn` daje mišljenje o svakoj maketi vidljive promene; korisnik ga dobija zajedno sa maketom (vidi „Pravilo dizajna“).
- Štimer, igre i vežbe su agentima u potpunosti u opsegu kao i sve ostalo: čitaju kod, pokreću testove, mere i predlažu izmene. Same izmene koda štimera i dalje idu tek uz odobrenje korisnika.
