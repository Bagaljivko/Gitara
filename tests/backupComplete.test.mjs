// v2.5.90 (pre prelaska na novu adresu): rezervna kopija mora da nosi SVAKO polje pesme koje aplikacija čuva.
// Kopija bira polja po spisku (drive.js backupForm + songformat.js songExtras/songMeta), pa novo polje lako ostane
// van nje — i izgubi se pri vraćanju i pri prelasku. Dva dela:
//  1) pesma sa svim poljima sa spiska prođe kopiju → čitanje kopije bez gubitka;
//  2) pretraga koda: svako polje koje se upisuje u pesmu (song./sg./rec0.) je na spisku ili izričito privremeno.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { useStandins } from './helpers/standins.mjs';

useStandins(['db.js', 'ui.js']);
const db = await import('./helpers/standins/db.js');
const D = await import('../src/drive.js');

const sec = [{ name: 'Strofa', lines: [{ text: 'la la', chords: [{ chord: 'G', position: 0 }] }] }];
/** Pesma sa svakim poljem koje kopija nosi (ispravne vrednosti). */
const FULL = {
  id: 's1', title: 'Pesma', artist: 'Izvođač', key: 'G', sections: sec, transpose: 2, createdAt: 1000, updatedAt: 2000, folders: ['f1'],
  capo: 2, scrollSpeed: 4, strum: { sig: '4/4', steps: 'D-DU-UDU' }, bpm: 96, tuning: 'dropD',
  yt: { listen: 'https://youtu.be/abcdefghijk', tutorial: 'https://www.youtube.com/watch?v=bcdefghijkl' },
  ytSync: { v: 'abcdefghijk', a: [[1, 0], [30, 0.5]] },
  cv: 2, naming: 'sr', keyN: { root: 7, minor: false }, keyAsk: true, namingAsk: true, keyAlt: [{ root: 4, minor: true }],
  original: { title: 'Pesma', artist: 'Izvođač', key: 'A', sections: sec },
  zoom: 1.2, easyCapo: 3, skipped: { easy: true, strum: true },
  ytFound: { listen: { q: 'pesma', v: [{ id: 'abcdefghijk', t: 'Naslov', c: 'Kanal', d: '3:12' }] } },
  suggestStrum: { id: 'pop', reason: 'zato', lang: 'sr' },
  student: 'st1', fromStudent: 1, fromT: { tid: 't1', name: 'Nastavnik' }, src: 'izvor', chk: 'c1',
  shapes: { G: 3 }, marli: 'put-1', grips: { G: '320003/210003' },
  tips: { sr: { new: 'Nov akord', sub: '', watch: ['pazi'], practise: ['vežbaj'], other: [] } },
  cmts: [{ id: 'k1', at: 5, text: 'bravo', voice: 'v1', key: 'rec:1' }],
};
/** Polja koja kopija namerno ne nosi ili ih test pokriva posebno — sa razlogom. */
const NOT_IN_FULL = {
  demo: 'primer pesme ostaje samo na uređaju (ne ide u kopiju ni sinhronizaciju)',
  type: 'TAB pesma — poseban oblik (tab), pokriva tabsong test', tab: 'isto',
  uncertain: 'zavisi od mesta u tekstu pesme; pokriva songformat test', recording: '„Moji snimci“ — pokriva rectools test',
};
/** Privremena polja: postoje samo dok je pesma otvorena posle skeniranja, brišu se pre čuvanja (songEditor/tabEditor/pdfQueue). */
const TRANSIENT = {
  __newId: 'skeniranje', __original: 'skeniranje', __rescanOf: 'skeniranje', __series: 'PDF serija', importedFrom: 'skeniranje',
  scanModel: 'skeniranje', sheetKind: 'skeniranje', unplacedTabs: 'skeniranje (briše se u editoru)',
  a: 'planView: v.song.a je pesma u planu (naslov + izvođač), ne zapis pesme',
};

test('pesma sa svim poljima prođe rezervnu kopiju i čitanje kopije bez gubitka', async () => {
  db.reset(); db.songList.push(structuredClone(FULL));
  const bk = (await D.backupSongs())[0];
  const lost = Object.keys(FULL).filter((k) => !(k in bk));
  assert.deepEqual(lost, [], 'polja izgubljena u kopiji');
  const back = D.parseBackupData({ app: 'marli', type: 'full', version: 2, songs: [bk], settings: {} }).songs[0];
  assert.deepEqual(Object.keys(bk).filter((k) => !(k in back)), [], 'polja izgubljena pri čitanju kopije');
  for (const k of Object.keys(FULL)) assert.deepEqual(back[k], FULL[k], 'vrednost se promenila: ' + k);
});

test('svako polje koje aplikacija upisuje u pesmu je u kopiji ili izričito izuzeto', () => {
  const known = new Set([...Object.keys(FULL), ...Object.keys(NOT_IN_FULL), ...Object.keys(TRANSIENT)]);
  const found = new Map();
  for (const f of readdirSync(new URL('../src/', import.meta.url))) {
    if (!f.endsWith('.js')) continue;
    const src = readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    for (const m of src.matchAll(/\b(?:song|sg|rec0)\.([A-Za-z_]+)\s*=(?!=)/g)) found.set(m[1], f);
  }
  const missing = [...found].filter(([k]) => !known.has(k)).map(([k, f]) => `${k} (${f})`);
  assert.deepEqual(missing, [], 'novo polje pesme: dodaj ga u rezervnu kopiju (drive.js backupForm) i u FULL, ili u izuzetke sa razlogom');
});
