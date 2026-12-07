/* Precache the shell + lessons so the app opens offline.
   Bump CACHE when lessons change. PDFs are cached on demand by the reader. */
const CACHE = 'propulsion-v24';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './reader.html',
  './lab.html',
  '../tools/lab-extensions.js',
  '../tools/shocks.js',
  '../tools/ramp2d.js',
  '../tools/intakes.js',
  '../tools/ramp2d-view.js',
  '../lessons/10-intakes-shocks/index.html',
  './vendor/pdfjs/pdf.min.js',
  './vendor/pdfjs/pdf.worker.min.js',
  './books/offsets.json',
  '../sources/rollsroyce.json',
  './books/books.json',
  '../tools/cite.js',
  '../tools/cite.css',
  '../lessons/00-thrust-equation/index.html',
  '../lessons/01-energy-laws/index.html',
  '../lessons/02-ideal-gas/index.html',
  '../lessons/03-compressible-flow/index.html',
  '../lessons/04-brayton-cycle/index.html',
  '../lessons/05-turbojet/index.html',
  '../lessons/06-components/index.html',
  '../lessons/07-turbofan/index.html',
  '../tools/turbofan.js',
  '../tools/turbofan-viz.js',
  '../lessons/08-turboprop/index.html',
  '../tools/turboprop.js',
  '../tools/turboprop-viz.js',
  '../tools/turbojet.js',
  '../tools/core.js',
  '../lessons/09-ramjet/index.html',
  '../tools/ramjet.js',
  '../tools/tech.css',
  '../tools/cycle.js',
  '../tools/flowpath.js',
  '../tools/quiz.js',
  '../tools/quizfigs.js',
  '../sources/index.json'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'propulsion-books').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  // PDFs: cache-first, then network, then let the reader show its fallback card.
  if (url.pathname.endsWith('.pdf')) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if (res.status === 200) { const copy = res.clone(); caches.open('propulsion-books').then(c => c.put(e.request, copy)); }
        return res;   // 206 range responses cannot be cached; only whole 200 responses are stored
      }).catch(() => new Response('', { status: 504 })))
    );
    return;
  }

  // Everything else: network-first with cache fallback (keeps lessons fresh, still offline-capable).
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
