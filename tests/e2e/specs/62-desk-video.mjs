// v2.5.71 (Mile, računar 1366×768): dugme „Uz video“ mora da se vidi na ekranu pesme i na računaru (mirno zaglavlje
// skraćuje traku, pa je čip ispod naslova jedino mesto) — sa povezanim snimkom i bez njega (Poveži video).
import { open, boot, expect } from '../lib.mjs';
export const name = 'Računar: „Uz video“ vidljiv na pesmi (1366 i 1440)';
export const timeout = 90;
export async function run(ctx) {
  for (const [w, h] of [[1366, 657], [1440, 900]]) {
    const p = await open(ctx, 'desk'); await p.setViewportSize({ width: w, height: h });
    await boot(p, ctx, '#/pesme', 900);
    const ids = await p.evaluate(async () => {
      const db = await import('./src/db.js');
      const mk = (title, yt) => db.songs.save({ title, artist: 'A', ...(yt ? { yt } : {}), sections: [{ name: 'S', lines: [{ text: 'tekst pesme', chords: [{ chord: 'G', position: 0 }] }] }] });
      return [(await mk('Sa videom', { listen: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' })).id, (await mk('Bez videa')).id];
    });
    for (const [id, on] of [[ids[0], true], [ids[1], false]]) {
      await p.goto(ctx.base + '#/pesma/' + id); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => {
        const vis = (e) => !!e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
        const chip = document.querySelector('.sc-pa'), tb = document.querySelector('#sTb [data-tb="video"]');
        return { chip: vis(chip), tb: vis(tb), on: !!chip && chip.classList.contains('on') };
      });
      expect(r.chip || r.tb, `${w}px: „Uz video“ se ne vidi (${on ? 'sa snimkom' : 'bez snimka'})`, r);
      if (r.chip) expect(r.on === on, `${w}px: čip pokazuje pogrešno stanje`, r);
    }
    await p.close();
  }
}
