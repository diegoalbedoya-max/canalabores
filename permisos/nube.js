/* Permisos (DTH-P3-069) · conexión con la base de datos (Supabase «canalabores», la misma del Inventario, APS y Riegos).
   Adaptado de riegos-app/nube.js (apps independientes: no se comparten archivos).
   - Usuarios y contraseñas: los del Inventario. Usa LA MISMA sesión del menú de inicio (llave canalabores-nube-sesion).
   - Datos: tabla permisos_solicitudes (ver supabase/permisos-esquema.sql). Cada uno ve los que llenó; el Jefe Norte, todos.
   - En el equipo: IndexedDB (las fotos y firmas no caben en localStorage). Sin señal se guarda aquí y sube al volver. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KL='canalabores-permisos-nube-lista', KBORRAR='canalabores-permisos-borrar', KUID='canalabores-permisos-uid';
var TABLA='/rest/v1/permisos_solicitudes';
var LIGERO='id,numero,estado,datos,creado_por,creado_nombre,creado,por,actualizado';

function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ if(v==null)localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
var S=leer(KS,null);
function correo(id){ return String(id).toLowerCase()+'@'+DOMINIO_CORREO; }
function error(status,j,txt){ var m=(j&&(j.msg||j.message||j.error_description||j.error))||txt||('Error '+status); var e=new Error(m); e.status=status; e.code=j&&(j.code||j.error_code); return e; }
function sinRed(e){ return !e||!e.status; }
function cabeceras(conSesion,prefer){ var h={'apikey':LLAVE,'Content-Type':'application/json'}; if(conSesion&&S&&S.access_token)h.Authorization='Bearer '+S.access_token; if(prefer)h.Prefer=prefer; return h; }
function pedir(metodo,ruta,cuerpo,op){ op=op||{};
  return fetch(URL_+ruta,{method:metodo,headers:cabeceras(!op.anon,op.prefer),body:cuerpo==null?undefined:JSON.stringify(cuerpo),cache:'no-store'})
    .then(function(r){ return r.text().then(function(t){ var j=null; try{ j=t?JSON.parse(t):null; }catch(e){} if(!r.ok)throw error(r.status,j,t); return j; }); }); }

/* ---------------- Sesión (compartida con el menú/Inventario) ---------------- */
function ponerSesion(j){ S={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:j.user&&j.user.id}; escribir(KS,S); }
function sincronizarS(){ var o=leer(KS,null); if(!o){ S=null; return; } if(!S||o.access_token!==S.access_token&&(o.expires_at||0)>=(S.expires_at||0)||o.uid!==S.uid)S=o; }
var refrescando=null;
function refrescar(){
  if(!S)return Promise.reject(error(401,null,'Sin sesión'));
  if(refrescando)return refrescando;
  var otra=leer(KS,null);
  if(!otra){ S=null; return Promise.reject(Object.assign(error(401,null,'Sin sesión'),{sesionVencida:true})); }
  if(otra.refresh_token!==S.refresh_token&&otra.expires_at*1000-Date.now()>90000){ S=otra; return Promise.resolve(); }
  S=otra;
  refrescando=pedir('POST','/auth/v1/token?grant_type=refresh_token',{refresh_token:S.refresh_token},{anon:true})
    .then(function(j){ ponerSesion(j); refrescando=null; },
          function(e){ refrescando=null;
            var o=leer(KS,null); if(o&&S&&o.refresh_token!==S.refresh_token){ S=o; return; }
            if(e.status===400||e.status===401||e.status===403){ S=null; escribir(KS,null); e.sesionVencida=true; } throw e; });
  return refrescando;
}
function vigente(){ sincronizarS(); if(!S)return Promise.reject(Object.assign(error(401,null,'Sin sesión'),{sesionVencida:true})); if((S.expires_at*1000)-Date.now()>90000)return Promise.resolve(); return refrescar(); }
function api(metodo,ruta,cuerpo,prefer){
  return vigente().then(function(){ return pedir(metodo,ruta,cuerpo,{prefer:prefer}); })
    .catch(function(e){ if(e.status===401&&!e.sesionVencida&&S){ return refrescar().then(function(){ return pedir(metodo,ruta,cuerpo,{prefer:prefer}); }); } throw e; });
}
function rpc(fn,args){ return api('POST','/rest/v1/rpc/'+fn,args||{}); }
function entrar(id,clave){ return pedir('POST','/auth/v1/token?grant_type=password',{email:correo(id),password:clave},{anon:true}).then(function(j){ ponerSesion(j); return true; }); }
function cambiarClave(nueva){ return vigente().then(function(){ return pedir('PUT','/auth/v1/user',{password:nueva}); }).then(function(){ return rpc('clave_cambiada'); }); }
function salir(){ var s=S; S=null; escribir(KS,null);
  if(s&&s.access_token){ fetch(URL_+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:LLAVE,Authorization:'Bearer '+s.access_token}}).catch(function(){}); } }
function usuariosLogin(){ return pedir('POST','/rest/v1/rpc/usuarios_login',{},{anon:true}).then(function(l){ escribir(KL,l||[]); return l||[]; }); }
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('permisos_mi_permiso')]).then(function(x){ var e=x[0]||{}; e.permisos=x[1]||{}; return e; }); }

/* ---------------- Copia en el equipo (IndexedDB) ---------------- */
var dbP=null;
function db(){ if(dbP)return dbP;
  dbP=new Promise(function(ok,ko){ var r=indexedDB.open('canalabores-permisos',1);
    r.onupgradeneeded=function(){ r.result.createObjectStore('p',{keyPath:'id'}); };
    r.onsuccess=function(){ ok(r.result); }; r.onerror=function(){ ko(r.error); }; });
  return dbP; }
function tx(modo,f){ return db().then(function(d){ return new Promise(function(ok,ko){ var t=d.transaction('p',modo), st=t.objectStore('p'), res; res=f(st); t.oncomplete=function(){ ok(res&&res.result!==undefined&&res.readyState?res.result:res); }; t.onerror=function(){ ko(t.error); }; }); }); }
function todos(){ return tx('readonly',function(st){ return st.getAll(); }); }
function uno(id){ return tx('readonly',function(st){ return st.get(id); }); }
function poner(rec){ return tx('readwrite',function(st){ st.put(rec); }); }
function quitar(id){ return tx('readwrite',function(st){ st.delete(id); }); }
function vaciar(){ return tx('readwrite',function(st){ st.clear(); }); }
/* Si en el equipo entra otra persona, se borra la copia del anterior (cada uno ve solo los suyos) */
function revisarDueno(){ sincronizarS(); var u=S&&S.uid, a=leer(KUID,null);
  if(u&&a&&a!==u){ escribir(KBORRAR,[]); return vaciar().then(function(){ escribir(KUID,u); }); }
  if(u&&!a)escribir(KUID,u); return Promise.resolve(); }

/* ---------------- Guardar, borrar y sincronizar ---------------- */
var CAMPOS=['id','datos','estado','foto','firma_empleado','firma_supervisor'];
function guardar(rec){ return uno(rec.id).then(function(prev){ if(prev)['numero','creado_por','creado_nombre','creado','por','actualizado'].forEach(function(k){ if(rec[k]==null&&prev[k]!=null)rec[k]=prev[k]; }); rec._pend=true; rec._local=new Date().toISOString(); return poner(rec); }).then(function(){ programar(400); return rec; }); }
function borrar(id){ return uno(id).then(function(r){ if(r&&r.numero!=null){ var l=leer(KBORRAR,[]); if(l.indexOf(id)<0)l.push(id); escribir(KBORRAR,l); } return quitar(id); }).then(function(){ programar(300); }); }

var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='', nPend=0;
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e,nPend); }catch(x){} }
function contar(){ return todos().then(function(l){ nPend=l.filter(function(r){return r._pend;}).length+leer(KBORRAR,[]).length; return nPend; }); }
function crearUno(cuerpo){ return api('POST',TABLA+'?on_conflict=id&select='+LIGERO,[cuerpo],'resolution=merge-duplicates,return=representation'); }
function subir(){
  var rech=0;
  var borr=leer(KBORRAR,[]);
  var p=Promise.resolve();
  borr.forEach(function(id){ p=p.then(function(){ return api('DELETE',TABLA+'?id=eq.'+encodeURIComponent(id),null,'return=minimal').then(function(){
      escribir(KBORRAR,leer(KBORRAR,[]).filter(function(x){return x!==id;})); },
    function(e){ if(sinRed(e)||e.status===401||e.status>=500)throw e; rech++; escribir(KBORRAR,leer(KBORRAR,[]).filter(function(x){return x!==id;})); }); }); });
  return p.then(todos).then(function(l){
    var q=Promise.resolve();
    l.filter(function(r){return r._pend;}).forEach(function(r){ q=q.then(function(){
      var cuerpo={}; CAMPOS.forEach(function(k){ cuerpo[k]=r[k]==null?null:r[k]; });
      var marca=r._local;
      /* El que ya tiene número solo se actualiza (PATCH): el «crear o actualizar» gastaba un número del consecutivo en cada guardado (él, 2026-12-10). */
      var envio=r.numero!=null
        ? api('PATCH',TABLA+'?id=eq.'+encodeURIComponent(r.id)+'&select='+LIGERO,cuerpo,'return=representation').then(function(j){ return (j&&j.length)?j:crearUno(cuerpo); })
        : crearUno(cuerpo);
      return envio.then(function(j){
        var s=(j&&j[0])||{};
        return uno(r.id).then(function(act){ if(!act)return; Object.keys(s).forEach(function(k){ if(k!=='datos'&&k!=='estado')act[k]=s[k]; });
          if(act._local===marca)act._pend=false; return poner(act); });
      },function(e){ if(sinRed(e)||e.status===401||e.status>=500)throw e; rech++; r._error=e.message; return poner(r); }); }); });
    return q;
  }).then(function(){ return rech; });
}
function bajar(){
  return api('GET',TABLA+'?select='+LIGERO+'&order=actualizado.desc&limit=1000').then(function(srv){
    srv=srv||[];
    return todos().then(function(loc){
      var L={}; loc.forEach(function(r){ L[r.id]=r; });
      var S2={}; srv.forEach(function(r){ S2[r.id]=r; });
      var traer=[], ops=[];
      srv.forEach(function(s){ var l=L[s.id]; if(l&&l._pend)return; if(!l||l.actualizado!==s.actualizado)traer.push(s.id); });
      loc.forEach(function(l){ if(!S2[l.id]&&!l._pend&&l.numero!=null)ops.push(quitar(l.id)); }); /* lo borraron en la base */
      var p=Promise.all(ops), i=0;
      function lote(){ if(i>=traer.length)return Promise.resolve(); var ids=traer.slice(i,i+8); i+=8;
        return api('GET',TABLA+'?select=*&id=in.('+ids.map(function(x){return '"'+String(x).replace(/"/g,'')+'"';}).join(',')+')').then(function(rs){
          return Promise.all((rs||[]).map(function(r){ r._pend=false; delete r.auth_id; return poner(r); })); }).then(lote); }
      return p.then(lote).then(function(){ return traer.length; });
    });
  });
}
function sincronizar(){
  if(!APc||!S)return Promise.resolve();
  if(ocupado){ otraVez=true; return Promise.resolve(); }
  ocupado=true; avisar('sincronizando');
  var rech=0;
  return revisarDueno().then(subir).then(function(r){ rech=r; return bajar(); }).then(function(nuevos){
    ocupado=false;
    return contar().then(function(){
      avisar(nPend?'pendiente':'al día');
      if(rech&&APc.aviso)APc.aviso(rech+(rech===1?' cambio no se guardó':' cambios no se guardaron')+' en la base (sin permiso).');
      if(APc.cambio)APc.cambio(nuevos);
      if(otraVez){ otraVez=false; programar(); }
    });
  }).catch(function(e){
    ocupado=false;
    contar().then(function(){
      if(e&&e.sesionVencida){ avisar('sesión vencida'); if(APc.sesionVencida)APc.sesionVencida(); return; }
      avisar(sinRed(e)?'sin señal':'error');
      if(!sinRed(e)&&APc.aviso)APc.aviso('No se pudo sincronizar: '+e.message);
    });
  });
}
function programar(ms){ clearTimeout(temporizador); temporizador=setTimeout(sincronizar,ms==null?1200:ms); }
window.addEventListener('online',function(){ programar(300); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden)programar(500); });
setInterval(function(){ if(!document.hidden)sincronizar(); },120000);

window.NUBE={
  activa:true,
  haySesion:function(){ sincronizarS(); return !!S; }, sesionUid:function(){ sincronizarS(); return S&&S.uid; },
  entrar:entrar, salir:salir, cambiarClave:cambiarClave, usuariosLogin:usuariosLogin, miEstado:miEstado,
  listaGuardada:function(){ return leer(KL,[]); },
  rpc:rpc, sinRed:sinRed,
  conectar:function(c){ APc=c; },
  sincronizar:sincronizar, programar:programar,
  pendientes:function(){ return nPend; }, contar:contar,
  estadoRed:function(){ return estadoRed; },
  todos:todos, uno:uno, guardar:guardar, borrar:borrar, revisarDueno:revisarDueno
};
})();
