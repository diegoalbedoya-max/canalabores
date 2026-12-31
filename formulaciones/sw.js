/* Formulaciones CAVI · service worker: red primero (sin señal o si tarda más de 4 s, usa la copia guardada). */
var V='formulaciones-v38';
var ARCH=['./','index.html','formulaciones.css','estilo.css','dibujos.js','informe.js','cenicana.js','formulaciones.js','motor.js','historial.js','suertes-geo.js','nube.js','acceso.js','logo-cavi.png','manifest.webmanifest','icono-192.png','icono-512.png','apple-touch-icon.png'];
self.addEventListener('install',function(e){ e.waitUntil(caches.open(V).then(function(c){ return Promise.all(ARCH.map(function(u){ return fetch(u,{cache:'reload'}).then(function(r){ if(r.ok)return c.put(u,r); }).catch(function(){}); })); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(x){ return x!==V&&x.indexOf('formulaciones-')===0; }).map(function(x){ return caches.delete(x); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  /* letras del diseño: una vez bajadas, quedan guardadas para usarlas sin señal */
  if(e.request.method==='GET'&&/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){ e.respondWith(caches.match(e.request).then(function(r){ return r||fetch(e.request).then(function(x){ var c=x.clone(); caches.open(V).then(function(k){ k.put(e.request,c); }); return x; }); })); return; }
  if(e.request.method!=='GET'||u.origin!==location.origin)return; /* la base de datos va directo */
  e.respondWith(new Promise(function(ok){
    var listo=false, copia=function(){ return caches.match(e.request,{ignoreSearch:true}).then(function(r){ return r||caches.match('index.html'); }); };
    var t=setTimeout(function(){ copia().then(function(r){ if(r&&!listo){ listo=true; ok(r); } }); },4000);
    fetch(e.request,{cache:'no-cache'}).then(function(r){ clearTimeout(t); if(r.ok){ var c=r.clone(); caches.open(V).then(function(ca){ ca.put(e.request,c); }); } if(!listo){ listo=true; ok(r); } })
      .catch(function(){ clearTimeout(t); copia().then(function(r){ if(!listo){ listo=true; ok(r||Response.error()); } }); });
  }));
});
