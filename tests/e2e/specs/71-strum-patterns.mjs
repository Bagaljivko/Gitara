// v2.5.79 (vlasnik: „uradi sve tri“, agenti za konkurenciju, gitaru, nastavnika i dizajn): jedan prikaz ritma svuda
// (grupe po dobi, „1 e i a“, pauza kao bleda strelica, šafl oznaka, ritam i na „Sviraj“), tiha provera obrasca,
// upisan ritam „D D U U D U“ se prepoznaje; nastavnik zadaje ritam i tempo uz pesmu → učenik vežba baš to.
import { open, boot, addSong, expect, eq, overflowCheck } from '../lib.mjs';
export const name = 'Ritam: jedan prikaz, provera obrasca, ritam i tempo od nastavnika';
export const timeout = 150;
const SHOT = process.env.MARLI_SHOTS ? process.env.MARLI_SHOTS + '71-strum-patterns-' : ''; // svaka specifikacija svoje ime (paralelno)
export async function run(ctx) {
  for (const dev of ['phone', 'desk']) {
    const p = await open(ctx, dev); if (dev === 'desk') await p.setViewportSize({ width: 1366, height: 768 });
    const shot = async (n) => { if (SHOT) { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}${dev}-${n}.png` }); } };
    await boot(p, ctx, '#/pesme', 900);
    const bossa = await addSong(p, { title: 'Garota', chords: ['Am', 'Dm', 'E'], bpm: 120, strum: { id: 'bossa', sig: '4/4', steps: 'B--UB-D-B--UB-D-' } });
    const odd = await addSong(p, { title: 'Čudan ritam', chords: ['G', 'C'], bpm: 90, strum: { sig: '4/4', steps: 'DUUDDUDU' } });
    // pesma: grupe po dobi, „1 e i a“, napomena za brze šesnaestine
    await p.go('#/pesma/' + bossa, 1500);
    await p.evaluate(() => { const d = document.querySelector('#sDet'); if (d && !d.open) d.querySelector('summary').click(); }); await p.waitForTimeout(500);
    const a = await p.evaluate(() => { const b = document.querySelector('#sDetBody .strum-box'); return { beats: b.querySelectorAll('.pattern > .pbeat').length, counts: [...b.querySelectorAll('.pbeat:first-child .pstep i')].map((i) => i.textContent), rest: getComputedStyle(b.querySelector('.pstep.s-rest b')).opacity, note: b.querySelector('.pat-note')?.textContent || '', head: b.querySelector('.strum-head').textContent.replace(/\s+/g, ' ') }; });
    eq([a.beats, a.counts], [4, ['1', 'e', 'i', 'a']], dev + ': bosa — 4 doba, brojanje 1 e i a');
    expect(Number(a.rest) < 0.6 && /120 BPM/.test(a.head) && /Šesnaestine na 120/.test(a.note), dev + ': bleda pauza, tempo uz ritam, napomena za brzinu', a);
    await shot('1-pesma-bosa');
    // čudan obrazac: napomena o ruci; izbor ritma: „D D U U D U“ → Folk
    await p.go('#/pesma/' + odd, 1500);
    await p.evaluate(() => { const d = document.querySelector('#sDet'); if (d && !d.open) d.querySelector('summary').click(); }); await p.waitForTimeout(500);
    expect(await p.evaluate(() => /protiv pokreta ruke/.test(document.querySelector('#sDetBody .pat-note')?.textContent || '')), dev + ': napomena za strelicu protiv ruke');
    await p.evaluate(() => document.querySelector('#sStrumEdit').click()); await p.waitForSelector('.rp-backdrop'); await p.waitForTimeout(300); await p.evaluate(() => document.querySelector('.rp-backdrop [data-act="build"]').click()); await p.waitForSelector('#rpText');
    await p.fill('#rpText', 'D D U U D U'); await p.waitForTimeout(300);
    const b = await p.evaluate(() => ({ steps: [...document.querySelectorAll('.rp-cells .pstep')].map((c) => (c.classList.contains('s-rest') ? '-' : c.className.match(/s-(\w)/)[1])).join(''), fit: document.querySelector('#rpFit').textContent, note: !!document.querySelector('.rp-backdrop .pat-note') }));
    eq([b.steps, /Folk|Narodni|Prepoznat/.test(b.fit), b.note], ['D-DU-UDU', true, false], dev + ': upisan redosled udaraca → Folk');
    await shot('2-izbor-ritma');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    // Sviraj: ritam iznad teksta
    await p.go('#/nastup/' + encodeURIComponent('pesma:' + bossa) + '?i=0', 1800);
    const st = await p.evaluate(() => ({ pat: document.querySelectorAll('.st-pat .pbeat').length }));
    eq(st.pat, 4, dev + ': ritam na „Sviraj“');
    const o = await overflowCheck(p); expect(!o.page && !o.items.length, dev + ': Sviraj izlazi van ekrana', o);
    await shot('3-sviraj');
    // učenik: zadatak pesme sa ritmom i tempom od nastavnika
    const planFile = JSON.stringify({ app: 'marli', type: 'plan', v: 1, tid: 'TID12345', sid: 'SID12345', at: Date.now(), name: 'Mile',
      tasks: [{ id: 'r1', k: 'p', song: { t: 'Čudan ritam', a: 'Izvođač' }, rh: { id: 'folk', sig: '4/4', steps: 'D-DU-UDU' }, bpm: 80, goal: { t: 'r', n: 3 }, at: Date.now() }] });
    await p.context().route(/googleapis\.com\/drive\/v3\/files\/([^?]+)\?alt=media/, (r) => (/PLANFILE1/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: planFile }) : r.fulfill({ status: 404, body: '' })));
    const ok = await p.evaluate(async () => { const tm = await import('./src/teach.js'); await tm.setMyTeacher({ tid: 'TID12345', sid: 'SID12345', name: 'Mile' }); const P = await import('./src/plan.js'); return P.acceptPlanFile('PLANFILE1'); });
    expect(ok, dev + ': plan nije primljen');
    await p.goto(ctx.base + '#/vezbe?t=n'); await p.reload(); await p.waitForTimeout(1800);
    const row = await p.evaluate(() => { const r = [...document.querySelectorAll('#plCard .pl-tk, #plCardV .pl-tk')].find((x) => /Čudan ritam/.test(x.textContent)); const h = r && r.querySelector('.pl-rh'); if (h) h.scrollIntoView({ block: 'center' }); return h ? { beats: h.querySelectorAll('.pbeat').length, text: h.textContent } : 'nema reda ritma'; });
    expect(row.beats === 4 && /80 BPM/.test(row.text), dev + ': zadatak pokazuje ritam i tempo', row);
    await shot('4-zadatak');
    await p.evaluate(() => { const r = [...document.querySelectorAll('#plCard .pl-tk, #plCardV .pl-tk')].find((x) => /Čudan ritam/.test(x.textContent)); r.querySelector('[data-go]').click(); });
    await p.waitForTimeout(2500);
    const ex = await p.evaluate(async (sid) => { const { settings } = await import('./src/db.js'); const l = (await settings.get('rpList', [])) || []; const x = l.find((y) => y.id && ('song-' + sid).startsWith(y.id)); return { hash: location.hash, ids: l.map((y) => y.id), body: document.querySelector('.view')?.innerText.slice(0, 200), x: x ? { rhythm: x.rhythm, target: x.target, tr: x.tr } : null }; }, odd);
    expect(/#\/vezbe\/rp\?/.test(ex.hash) && /rh=D-DU-UDU/.test(ex.hash), dev + ': zadatak otvara vežbu ritma pesme', ex);
    expect(JSON.stringify(ex.x) === JSON.stringify({ rhythm: 'folk', target: 80, tr: 1 }), dev + ': vežba ima ritam i tempo nastavnika', ex);
    await shot('5-vezba-ritma');
    await p.close();
  }
}
