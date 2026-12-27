/* Service worker: guarda la app en el equipo para que abra sin internet. Cambie VERSION al publicar cambios. */
var VERSION = 'aps-v37';
var ARCHIVOS = ['./', './index.html', './aps.js', './informe.js', './dibujos.js', './estilo.js', './mapa.js', './mapa-geo.js', './acceso.js', './aps-datos.js', './aps-estado.js', './nube.js', './manifest.webmanifest', './icono-192.png', './icono-512.png', './icono-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS.map(function (u) { return new Request(u, { cache: 'reload' }); })); /* sin la caché HTTP del navegador: GitHub Pages guarda 10 min */ }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION && k.indexOf('aps-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return; /* la base de datos va siempre a la red */
  e.respondWith(caches.match(e.request).then(function (r) {
    return r || fetch(e.request).then(function (res) {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        var copia = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copia); });
      }
      return res;
    }).catch(function () { return caches.match('./index.html'); });
  }));
});
