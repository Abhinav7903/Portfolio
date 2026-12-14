/* Offline shell for the portfolio. Network-first for navigation, cache-first for static assets. */
'use strict';
const CACHE = 'portfolio-v2';
const SHELL = [
  './', './index.html', './css/style.css', './css/magic.css', './css/night.css',
  './css/easter-egg.css', './css/extras.css', './css/fontawesome-subset.css',
  './js/script.js', './js/magic.js', './js/night.js', './js/easter-egg.js',
  './js/extras.js', './asset/logo.svg', './asset/icon-192.png',
  './asset/fa/solid.woff2', './asset/fa/brands.woff2', './asset/fa/regular.woff2',
  './manifest.webmanifest'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy));
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
      }
      return res;
    }))
  );
});
