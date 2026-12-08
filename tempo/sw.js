// Only Tempo's own offline shell is managed by this worker.
const CACHE = 'pwa-tempo-v1';
const assets = ['./', './index.html', './manifest.webmanifest',
  '../icons/tempo-192.png', '../icons/tempo-512.png', '../icons/tempo-512-maskable.png'];
const shell = new URL('./', self.location.href).href;
const urls = new Set(assets.map(path => new URL(path, self.location.href).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('pwa-tempo-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  if (!urls.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === 'navigate') {
      try { return await fetch(event.request); }
      catch { return await cache.match(shell); }
    }
    return await cache.match(url.href) || await fetch(event.request);
  }));
});
