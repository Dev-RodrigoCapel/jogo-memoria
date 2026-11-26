/* Service worker — cache do app shell + assets para funcionar offline */
const CACHE = 'memoria-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './scripts.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png',
  './musica.mp3',
  './pokemon-theme.mp3',
  // Frozen
  './images/olaf.jpg','./images/anna.jpg','./images/frozen.jpg','./images/kristoff.jpg',
  './images/amigo.jpg','./images/bruni.jpg','./images/general.jpg','./images/guarda.jpg',
  './images/sven.jpg','./images/verso.jpg',
  // Pokémon
  './images/pikachu.png','./images/bubasaur.png','./images/charmander.png','./images/squardou.png',
  './images/gengar.png','./images/mew.png','./images/miau.png','./images/pidioto.png',
  './images/puffy.png','./images/verso3.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
