/* Offline-capable Service Worker (network-first so updates always load fresh, cache fallback when offline). */
const CACHE = 'ust-v10';
const ASSETS = [
  './', './index.html', './style.css', './manifest.json', './icon.svg',
  './shaders.js', './engine.js', './scenes.js', './sim.js', './content.js',
  './maps.js', './body.js', './marks.js', './relief.js', './coach.js', './patient.js', './anime.min.js', './anim.js', './app.js',
  './anat.js', './anat2.js', './anat3.js', './anat4.js', './anat5.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r && r.ok) { const cl = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cl)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
