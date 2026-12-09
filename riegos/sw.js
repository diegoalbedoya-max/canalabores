/* Service worker: guarda la app en el equipo para que abra sin internet. Cambie VERSION al publicar cambios.
   Publicada en labores.desarrolloscavi.com/riegos/ (mismo dominio que el Inventario y APS): solo borra cachés «riegos-*». */
var VERSION = 'riegos-v25';
var ARCHIVOS = ['./', './index.html', './riegos.js', './acceso.js', './nube.js', './riegos-datos.js', './manifest.webmanifest', './icono.svg', './icono-192.png', './icono-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION && k.indexOf('riegos-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return; /* la base de datos va siempre a la red */
  e.respondWith(caches.match(e.request).then(function (r) {
    return r || fetch(e.request).then(function (res) {
      if (res.ok && u.origin === location.origin) {
        var copia = res.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, copia); });
      }
      return res;
    }).catch(function () { return caches.match('./index.html'); });
  }));
});
