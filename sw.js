// MARLI je na novoj adresi (https://marli-3jc.pages.dev). Ovaj service worker zamenjuje stari na staroj adresi:
// briše samo keš stare aplikacije (podatke — pesme, podešavanja — ne dira), odjavljuje se i ponovo učitava otvorene
// prozore, koji tada dobijaju stranicu za prelazak (prenos podataka pa nova adresa).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {});
})()));
