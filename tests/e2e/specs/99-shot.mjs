// PRIVREMENO: makete preostalih ideja (igre i nastavnik) iz prave aplikacije, telefon + računar. Obrisati posle odluke.
import { open, boot, addSong } from '../lib.mjs';
export const name = 'MAKETE: brzi start, lestvica, Danas 3, kartica za početak časa';
export const timeout = 240;
const OUT = '/tmp/claude-0/-home-user/5acc3b3c-c7ec-5fc4-b0ba-484df35f0a2c/scratchpad/m78/';
const chev = '<span class="chev" aria-hidden="true">›</span>';
export async function run(ctx) {
  for (const dev of ['phone', 'desk']) {
    const p = await open(ctx, dev, { init: () => { localStorage.setItem('marli-fb-url-test', '1'); } }); if (dev === 'desk') await p.setViewportSize({ width: 1366, height: 768 });
    await p.context().route('https://script.google.com/**', (r) => r.abort());
    await boot(p, ctx, '#/pesme', 900);
    const sid = await addSong(p, { title: 'Lane moje', artist: 'Ž. Joksimović', chords: ['Am', 'F', 'C', 'G'], lines: 3 });
    const shot = async (n) => { await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}${dev}-${n}.png` }); };
    // 1) brzi start: na vrhu igre jedna kartica „Igraj kao prošli put“, podešavanja ispod jednog reda
    await p.go('#/vezbe/promena', 1800);
    await p.evaluate((chev) => {
      const sec = document.querySelector('.pr-game'); const head = sec.querySelector('.topbar');
      head.insertAdjacentHTML('afterend', `<a class="pr-today" href="#" style="margin-top:4px"><span class="td-top"><span class="td-k">Brzi start</span><span class="td-streak">prošli put: 82 / 100</span></span>
        <span class="td-main"><span class="td-txt"><b>Em ⇄ G · Normalno · 70 BPM</b><small>isto kao prošli put — ili malo brže: 75 BPM</small></span><span class="td-go">Igraj ›</span></span></a>
        <div class="set-grp" style="margin:0 0 12px"><button type="button" class="tch-row"><span class="sr-ic" aria-hidden="true">⚙</span><span><b>Podešavanja igre</b><small>akordi, brzina, „Čekaj me“, odbrojavanje</small></span>${chev}</button></div>`);
      for (const el of sec.querySelectorAll('.pr-setup, .pr-ready, .pr-explain')) el.style.display = 'none';
      scrollTo(0, 0);
    }, chev);
    await shot('1-brzi-start');
    // 2) nagrade i lestvica: rezultat runde sa stepenikom i rekordom (ista kartica rezultata kao na stazi)
    await p.evaluate(() => {
      const sec = document.querySelector('.pr-game');
      sec.innerHTML = `<header class="topbar"><a class="back">‹ Škola</a><span class="pr-gtitle"><b>Promena akorda</b></span></header>
      <div class="card" style="text-align:center;padding:18px">
        <h2 style="margin:0 0 6px">Odlično!</h2>
        <div class="trk-stars" style="font-size:2rem;color:var(--accent)">★★★</div>
        <div class="pr-score"><b>91</b><small>/100</small></div>
        <p class="trk-res-note" style="margin:6px 0 12px">Novi rekord — 3 bolje nego prošli put</p>
        <div class="tch-sec" style="text-align:left">Lestvica · Em ⇄ G</div>
        <div class="set-grp" style="text-align:left">
          <div class="tch-row"><span class="sr-ic">✓</span><span><b>60 BPM čisto</b><small>pređeno 27. 11.</small></span></div>
          <div class="tch-row"><span class="sr-ic">✓</span><span><b>70 BPM čisto</b><small>pređeno danas</small></span></div>
          <div class="tch-row" style="border:1px solid rgba(245,158,11,.32);border-radius:var(--radius)"><span class="sr-ic">3</span><span><b>80 BPM čisto</b><small>sledeći stepenik</small></span></div>
          <div class="tch-row" style="opacity:.55"><span class="sr-ic">4</span><span><b>90 BPM — tempo pesme „Lane moje“</b><small>značka „Spremno za pesmu“</small></span></div>
        </div>
        <div class="row" style="gap:8px;margin-top:14px;justify-content:center"><button class="btn primary">Pokušaj 80 BPM ›</button><button class="btn">Ponovo</button></div>
      </div>`;
      scrollTo(0, 0);
    });
    await shot('2-lestvica');
    // 3) „Danas · 3 vežbe“ na Progresu: zagrevanje, najslabija promena, deo pesme — ulazi u niz dana
    await p.goto(ctx.base + '#/vezbe?t=n'); await p.reload(); await p.waitForTimeout(1600);
    await p.evaluate(({ chev, sid }) => {
      const td = document.querySelector('#prToday');
      td.outerHTML = `<div class="card" style="margin:6px 0 14px;padding:14px;border-color:rgba(245,158,11,.32)">
        <div class="td-top"><span class="td-k">Danas · 3 vežbe · oko 8 min</span><span class="td-streak on">🔥 Niz: 4 dana</span></div>
        <div class="set-grp" style="margin:8px 0 10px">
          <a class="tch-row" href="#"><span class="sr-ic">1</span><span><b>Zagrevanje: Pauk</b><small>2 minuta, polako</small></span>${chev}</a>
          <a class="tch-row" href="#"><span class="sr-ic">2</span><span><b>Najsporija promena: Am → F</b><small>prošli put 1,4 s — cilj ispod 1 s</small></span>${chev}</a>
          <a class="tch-row" href="#"><span class="sr-ic">3</span><span><b>Lane moje — refren</b><small>deo koji ti najslabije ide (64 / 100)</small></span>${chev}</a>
        </div>
        <button class="btn primary wide">▶ Kreni sa vežbom 1</button></div>`;
      scrollTo(0, 0);
    }, { chev, sid });
    await shot('3-danas-3');
    // 4) nastavnik: „Za početak časa“ na stranici učenika — iz napretka koji učenik već šalje
    const stid = await p.evaluate(async () => { const M = await import('./src/teach.js'); await M.setTeacher({ on: true, name: 'Mile' }); const a = await M.addStudent({ name: 'Ana' }); return a.id; });
    await p.go('#/ucenik/' + encodeURIComponent(stid), 1600);
    await p.evaluate(() => {
      const h = document.querySelector('.view h1') || document.querySelector('.view');
      h.insertAdjacentHTML('afterend', `<div class="card" style="margin:10px 0 14px;padding:14px">
        <div class="td-top"><span class="td-k">Za početak časa</span><span class="td-streak">od prošlog časa · 5 dana vežbala</span></div>
        <div class="set-grp" style="margin:8px 0 0">
          <div class="tch-row"><span class="sr-ic">🐢</span><span><b>Najsporija promena: G → C</b><small>1,4 s (prošle nedelje 1,9 s)</small></span></div>
          <div class="tch-row"><span class="sr-ic">⏱</span><span><b>Lane moje: 70 od 90 BPM</b><small>refren 64 / 100, strofa 85 / 100</small></span></div>
          <div class="tch-row"><span class="sr-ic">⏭</span><span><b>Preskočeno: Pevaj uz tekst</b><small>nije otvarala ovaj korak</small></span></div>
          <div class="tch-row"><span class="sr-ic">✓</span><span><b>Domaći: 2 od 3 zadatka</b><small>plan otvoren juče</small></span></div>
        </div></div>`);
      scrollTo(0, 0);
    });
    await shot('4-za-pocetak-casa');
    await p.close();
  }
}
