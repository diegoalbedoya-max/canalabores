/* Programación de riegos · conexión con la base de datos (Supabase «canalabores», la misma del Inventario y de APS).
   Copiado y adaptado de aps-app/nube.js (apps independientes: no se comparten archivos).
   - Usuarios y contraseñas: los del Inventario (Supabase Auth). Desde el 9-dic-2026 Riegos usa LA MISMA sesión
     del menú de inicio (llave canalabores-nube-sesion): con la primera contraseña no se vuelve a pedir otra.
     Para no dañarse la sesión al renovarla, Riegos y el Inventario releen la llave antes de renovar.
   - Datos: tablas riegos_* (ver supabase/riegos-esquema.sql). Quién modifica lo decide la base (riegos_editores).
   - Sin internet la app sigue con la copia del equipo y sube los cambios cuando vuelve la señal. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KB='canalabores-riegos-nube-base', KL='canalabores-riegos-nube-lista';
try{ localStorage.removeItem('canalabores-riegos-nube-sesion'); }catch(e){} /* sesión aparte de la versión anterior */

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

/* ---------------- Sesión ---------------- */
function ponerSesion(j){ S={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:j.user&&j.user.id}; escribir(KS,S); }
/* La sesión es compartida con el menú/Inventario: siempre se toma la más reciente guardada en el equipo */
function sincronizarS(){ var o=leer(KS,null); if(!o){ S=null; return; } if(!S||o.access_token!==S.access_token&&(o.expires_at||0)>=(S.expires_at||0)||o.uid!==S.uid)S=o; }
var refrescando=null;
function refrescar(){
  if(!S)return Promise.reject(error(401,null,'Sin sesión'));
  if(refrescando)return refrescando;
  var otra=leer(KS,null); /* el Inventario u otra pestaña pudo renovarla ya */
  if(!otra){ S=null; return Promise.reject(Object.assign(error(401,null,'Sin sesión'),{sesionVencida:true})); }
  if(otra.refresh_token!==S.refresh_token&&otra.expires_at*1000-Date.now()>90000){ S=otra; return Promise.resolve(); }
  S=otra;
  refrescando=pedir('POST','/auth/v1/token?grant_type=refresh_token',{refresh_token:S.refresh_token},{anon:true})
    .then(function(j){ ponerSesion(j); refrescando=null; },
          function(e){ refrescando=null;
            var o=leer(KS,null); if(o&&S&&o.refresh_token!==S.refresh_token){ S=o; return; } /* la renovó otra app al mismo tiempo */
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
function salir(){ var s=S; S=null; escribir(KS,null); escribir(KB,null);
  if(s&&s.access_token){ fetch(URL_+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:LLAVE,Authorization:'Bearer '+s.access_token}}).catch(function(){}); } }
function usuariosLogin(){ return pedir('POST','/rest/v1/rpc/usuarios_login',{},{anon:true}).then(function(l){ escribir(KL,l||[]); return l||[]; }); }
/* Quién es y qué puede hacer en Riegos */
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('riegos_mi_permiso'),rpc('tecnicos_lotes_mapa').catch(function(){ return null; })]).then(function(x){ var e=x[0]||{}; e.riegos=x[1]||{}; e.tecLista=Array.isArray(x[2])?x[2]:null; return e; }); }

/* ---------------- Datos de Riegos: subir cambios y bajar lo del servidor ----------------
   Dos documentos en riegos_general: 'base' (el Inicial y los técnicos del Excel) y 'estado' (riegos registrados,
   notas, correcciones, técnicos asignados en la app e historial de riegos ya incluidos). El historial de cambios va en riegos_log.
   "base" del equipo = lo último que se sabe que está en el servidor; lo que en el equipo difiere son cambios pendientes. */
function baseVacia(){ return {g:{},log:{},lista:false}; }
function base(){ return leer(KB,null)||baseVacia(); }
function js(v){ return v===undefined?'':JSON.stringify(v); }
function hash(t){ var h=5381; for(var i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0; return (h>>>0).toString(36)+'.'+t.length; }
function idLog(x){ return (x.t||'')+'|'+(x.k==null?'':x.k)+'|'+(x.campo||''); }
function docBase(ST){ return {base:ST.base||{cols:[],rows:[]},tecnicos:ST.tecnicos||{}}; }
function docEstado(ST){ return {edits:ST.edits||{},riegos:ST.riegos||{},notas:ST.notas||{},tecApp:ST.tecApp||{},historial:ST.historial||[]}; }

function pendientes(ST){
  var B=base(), ops=[];
  var db=docBase(ST), hb=hash(js(db)); if(B.g.base!==hb)ops.push({t:'g',k:'base',d:db,h:hb});
  var de=docEstado(ST), he=hash(js(de)); if(B.g.estado!==he)ops.push({t:'g',k:'estado',d:de,h:he});
  (ST.log||[]).forEach(function(x){ var id=idLog(x); if(!B.log[id])ops.push({t:'log',id:id,d:x}); });
  return ops;
}
function marcar(B,op){ if(op.t==='g')B.g[op.k]=op.h; else if(op.t==='log')B.log[op.id]=1; }
function enviarLote(t,ops){
  if(t==='g')return api('POST','/rest/v1/riegos_general?on_conflict=clave',ops.map(function(o){return {clave:o.k,datos:o.d};}),'resolution=merge-duplicates,return=minimal');
  return api('POST','/rest/v1/riegos_log?on_conflict=id',ops.map(function(o){ return {id:o.id,datos:o.d,t:o.d.t||new Date().toISOString()}; }),'resolution=ignore-duplicates,return=minimal');
}
/* Sube los pendientes por tipo (un envío por tabla; si la base rechaza el lote, uno por uno).
   Sin señal se detiene y los deja para después. Lo rechazado (sin permiso) se descarta: al bajar vuelve lo del servidor. */
function subir(ST){
  var ops=pendientes(ST), B=base(), rech=0, porTipo={}, orden=[];
  ops.forEach(function(op){ if(!porTipo[op.t]){ porTipo[op.t]=[]; orden.push(op.t); } porTipo[op.t].push(op); });
  function fallo(e){ if(sinRed(e)||e.status===401||e.status>=500){ escribir(KB,B); throw e; } }
  function unoAUno(t,lista){ var j=0;
    function sig(){ if(j>=lista.length)return Promise.resolve(); var op=lista[j++];
      return enviarLote(t,[op]).then(function(){ marcar(B,op); return sig(); },function(e){ fallo(e); rech++; marcar(B,op); return sig(); }); }
    return sig(); }
  var i=0;
  function sigT(){ if(i>=orden.length){ escribir(KB,B); return Promise.resolve({subidos:ops.length-rech,rechazados:rech}); }
    var t=orden[i++], g=porTipo[t];
    return enviarLote(t,g).then(function(){ g.forEach(function(op){ marcar(B,op); }); return sigT(); },
      function(e){ fallo(e); if(g.length>1)return unoAUno(t,g).then(sigT); rech++; marcar(B,g[0]); return sigT(); }); }
  return sigT();
}
function bajar(){
  var R={};
  return Promise.all([
    api('GET','/rest/v1/riegos_general?select=clave,datos'),
    api('GET','/rest/v1/riegos_log?select=id,datos,t,usuario&order=t.desc&limit=800')
  ]).then(function(x){
    R.general={}; (x[0]||[]).forEach(function(r){ R.general[r.clave]=r.datos; });
    R.log=(x[1]||[]).map(function(r){ var d=r.datos||{}; d.t=d.t||new Date(r.t).toISOString(); return d; });
    R.logIds=(x[1]||[]).map(function(r){ return r.id; });
    R.vacia=!R.general.base;
    return R;
  });
}
/* Junta lo bajado con lo que sigue pendiente en el equipo y deja la nueva base */
function combinar(ST,R,soloServidor){
  var pend=soloServidor?[]:pendientes(ST), B=baseVacia(), gb=R.general.base, ge=R.general.estado;
  if(gb)B.g.base=hash(js({base:gb.base||{cols:[],rows:[]},tecnicos:gb.tecnicos||{}}));
  if(ge)B.g.estado=hash(js({edits:ge.edits||{},riegos:ge.riegos||{},notas:ge.notas||{},tecApp:ge.tecApp||{},historial:ge.historial||[]}));
  R.logIds.forEach(function(id){ B.log[id]=1; }); R.log.forEach(function(x){ B.log[idLog(x)]=1; });
  var N={base:gb?gb.base:ST.base,tecnicos:gb?gb.tecnicos||{}:ST.tecnicos,
    edits:ge?ge.edits||{}:ST.edits,riegos:ge?ge.riegos||{}:ST.riegos,notas:ge?ge.notas||{}:ST.notas,tecApp:ge?ge.tecApp||{}:ST.tecApp,historial:ge?ge.historial||[]:ST.historial,
    log:R.log.slice()};
  pend.forEach(function(op){
    if(op.t==='g'){ if(op.k==='base'){ N.base=op.d.base; N.tecnicos=op.d.tecnicos; } else { N.edits=op.d.edits; N.riegos=op.d.riegos; N.notas=op.d.notas; N.tecApp=op.d.tecApp; N.historial=op.d.historial; } }
    else if(op.t==='log')N.log.push(op.d);
  });
  N.log.sort(function(a,b){ return String(b.t).localeCompare(String(a.t)); });
  if(N.log.length>800)N.log.length=800;
  escribir(KB,B);
  return N;
}

/* ---------------- Coordinación con riegos.js ---------------- */
var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e); }catch(x){} }
function sincronizar(){
  if(!APc||!S)return Promise.resolve();
  if(ocupado){ otraVez=true; return Promise.resolve(); }
  ocupado=true; avisar('sincronizando');
  var B0=base(), primera=!B0.lista, ESPERA={espera:true};
  /* Primera vez en este equipo: se baja antes de subir, para no subir como «nuevo» lo que ya está en la base.
     - La base tiene datos: el equipo toma los de la base (lo del equipo que no estaba en la base se descarta).
     - La base está vacía y la persona puede modificar: sus datos del equipo pasan a ser los de la base.
     - La base está vacía y la persona solo consulta: se queda con la copia del equipo y vuelve a mirar más tarde. */
  var paso=primera?bajar().then(function(R){
      if(R.vacia){ if(APc.puedeEditar&&APc.puedeEditar()){ var B=baseVacia(); B.lista=true; escribir(KB,B); return subir(APc.leer()); } return ESPERA; }
      var N=combinar(APc.leer(),R,true); var B2=base(); B2.lista=true; escribir(KB,B2); APc.reemplazar(N); return {subidos:0,rechazados:0};
    }):subir(APc.leer());
  return paso.then(function(res){
    if(res===ESPERA)return ESPERA;
    if(res&&res.rechazados&&APc.aviso)APc.aviso(res.rechazados+(res.rechazados===1?' cambio no se guardó':' cambios no se guardaron')+' en la base (sin permiso).');
    return bajar();
  }).then(function(R){
    if(R===ESPERA){ ocupado=false; avisar('base vacía'); return; }
    var N=combinar(APc.leer(),R); var B=base(); B.lista=true; escribir(KB,B);
    APc.reemplazar(N);
    ocupado=false; avisar('al día');
    if(otraVez||pendientes(APc.leer()).length){ otraVez=false; programar(); }
  }).catch(function(e){
    ocupado=false;
    if(e&&e.sesionVencida){ avisar('sesión vencida'); if(APc.sesionVencida)APc.sesionVencida(); return; }
    avisar(sinRed(e)?'sin señal':'error');
    if(!sinRed(e)&&APc.aviso)APc.aviso('No se pudo sincronizar: '+e.message);
  });
}
function programar(ms){ clearTimeout(temporizador); temporizador=setTimeout(sincronizar,ms==null?1200:ms); }
function cuantosPendientes(){ try{ return APc&&base().lista?pendientes(APc.leer()).length:0; }catch(e){ return 0; } }
window.addEventListener('online',function(){ programar(300); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden)programar(500); });
setInterval(function(){ if(!document.hidden)sincronizar(); },120000);

/* Inventario de hoy (solo lectura): último OSA, cosechas digitadas y correcciones. Lo compara balance.js (31-dic-2026) */
function inventario(){
  function todas(ruta){ var out=[]; function pag(o){ return api('GET',ruta+(ruta.indexOf('?')<0?'?':'&')+'limit=1000&offset='+o).then(function(l){ l=l||[]; out=out.concat(l); return l.length===1000?pag(o+1000):out; }); } return pag(0); }
  return Promise.all([api('GET','/rest/v1/osa_cargas?actual=eq.true&select=id,nombre,cols&limit=1'),todas('/rest/v1/cosechas?select=k,datos&order=k'),todas('/rest/v1/correcciones?select=k,campo,datos&order=k,campo')]).then(function(x){
    var c=x[0]&&x[0][0], R={cosechas:{},edits:{}}; if(!c)throw new Error('El Inventario no tiene un OSA cargado.');
    x[1].forEach(function(r){ R.cosechas[r.k]=r.datos; }); x[2].forEach(function(r){ (R.edits[r.k]=R.edits[r.k]||{})[r.campo]=r.datos; });
    return todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=i,fila&order=i').then(function(f){ if(!f.length)throw new Error('El Inventario llegó vacío.'); R.nombre=c.nombre; R.cols=c.cols; R.rows=f.map(function(r){return r.fila;}); return R; }); });
}
window.NUBE={
  activa:true, inventario:inventario,
  haySesion:function(){ sincronizarS(); return !!S; }, sesionUid:function(){ sincronizarS(); return S&&S.uid; },
  olvidarBase:function(){ escribir(KB,null); },
  entrar:entrar, salir:salir, cambiarClave:cambiarClave, usuariosLogin:usuariosLogin, miEstado:miEstado,
  listaGuardada:function(){ return leer(KL,[]); },
  rpc:rpc, sinRed:sinRed,
  conectar:function(c){ APc=c; },
  sincronizar:sincronizar, programar:programar, pendientes:cuantosPendientes,
  estadoRed:function(){ return estadoRed; },
  _base:base, _pendientes:pendientes, _combinar:combinar, _idLog:idLog
};
})();
