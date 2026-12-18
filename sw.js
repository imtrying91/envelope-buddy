/* Caches only the app's own files so it opens offline. Your addresses are never cached or sent anywhere. */
const CACHE = 'envelope-buddy-v4';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'parse.js', 'config.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest',
  'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'vendor/mammoth.browser.min.js', 'vendor/xlsx.full.min.js', 'vendor/docx.iife.js',
  'vendor/fonts/fredoka-latin-600-normal.woff2', 'vendor/fonts/fredoka-latin-700-normal.woff2', 'vendor/fonts/nunito-latin-400-normal.woff2',
  'vendor/fonts/nunito-latin-700-normal.woff2', 'vendor/fonts/nunito-latin-800-normal.woff2', 'vendor/fonts/patrick-hand-latin-400-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
