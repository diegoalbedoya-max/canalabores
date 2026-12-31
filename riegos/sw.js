/* Service worker: guarda la app en el equipo para que abra sin internet. Cambie VERSION al publicar cambios.
   Publicada en labores.desarrolloscavi.com/riegos/ (mismo dominio que el Inventario y APS): solo borra cachés «riegos-*».
   2026-12-09: «red primero» — con señal siempre trae la versión publicada; sin señal (o si la red tarda más de 4 s) usa la copia guardada.
   Al instalar pide los archivos sin la caché HTTP del navegador (GitHub Pages la guarda 10 min y dejaba la versión anterior). */
var VERSION = 'riegos-v33';
var ARCHIVOS = ['./', './index.html', './riegos.js', './dibujos.js', './informe.js', './balance.js', './estilo.js', './acceso.js', './nube.js', './riegos-datos.js', './manifest.webmanifest', './icono.svg', './icono-192.png', './icono-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION && k.indexOf('riegos-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function deCache(req, nav) {
  return caches.open(VERSION).then(function (c) { return c.match(req, { ignoreSearch: true }).then(function (r) { return r || (nav ? c.match('./index.html') : r); }); });
}
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  var fuente = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !fuente) return; /* la base de datos va siempre a la red */
  if (fuente) {
    e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (res) { var c = res.clone(); caches.open(VERSION).then(function (k) { k.put(e.request, c); }); return res; }); }));
    return;
  }
  var nav = e.request.mode === 'navigate', clave = nav ? './index.html' : e.request;
  e.respondWith(new Promise(function (listo) {
    var hecho = false, fin = function (r) { if (!hecho && r) { hecho = true; listo(r); } };
    var red = fetch(e.request, { cache: 'no-cache' }).then(function (res) {
      if (res.ok) { var c = res.clone(); caches.open(VERSION).then(function (k) { k.put(clave, c); }); }
      return res;
    });
    red.then(fin, function () { deCache(clave, nav).then(function (r) { fin(r || Response.error()); }); });
    setTimeout(function () { deCache(clave, nav).then(function (r) { if (r) fin(r); }); }, 4000); /* señal muy lenta: abre con la copia */
  }));
});
