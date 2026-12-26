/* Resumen APS · conexión con la base de datos (Supabase «canalabores», la misma del Inventario).
   Copiado y adaptado de inventario-app/nube.js (apps independientes: no se comparten archivos).
   - Usuarios y contraseñas: los del Inventario (Supabase Auth). Desde el 25-dic-2026 usa LA MISMA sesión
     del menú de inicio (llave canalabores-nube-sesion), como Labores y Riegos: se entra una sola vez.
   - Datos: tablas aps_* (ver supabase/aps-esquema.sql). Quién modifica lo decide la base (aps_editores).
   - Sin internet la app sigue con la copia del equipo y sube los cambios cuando vuelve la señal. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KS_VIEJA='canalabores-aps-nube-sesion', KB='canalabores-aps-nube-base', KL='canalabores-aps-nube-lista';

function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ if(v==null)localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
var S=leer(KS,null);
var UID0=S&&S.uid; /* con quién se abrió esta pestaña */
function correo(id){ return String(id).toLowerCase()+'@'+DOMINIO_CORREO; }
function error(status,j,txt){ var m=(j&&(j.msg||j.message||j.error_description||j.error))||txt||('Error '+status); var e=new Error(m); e.status=status; e.code=j&&(j.code||j.error_code); return e; }
function sinRed(e){ return !e||!e.status; }
function cabeceras(conSesion,prefer){ var h={'apikey':LLAVE,'Content-Type':'application/json'}; if(conSesion&&S&&S.access_token)h.Authorization='Bearer '+S.access_token; if(prefer)h.Prefer=prefer; return h; }
function pedir(metodo,ruta,cuerpo,op){ op=op||{};
  return fetch(URL_+ruta,{method:metodo,headers:cabeceras(!op.anon,op.prefer),body:cuerpo==null?undefined:JSON.stringify(cuerpo),cache:'no-store'})
    .then(function(r){ return r.text().then(function(t){ var j=null; try{ j=t?JSON.parse(t):null; }catch(e){} if(!r.ok)throw error(r.status,j,t); return j; }); }); }

/* ---------------- Sesión ---------------- */
function ponerSesion(j){ S={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:j.user&&j.user.id}; UID0=S.uid; escribir(KS,S); }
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
function salir(){ var s=S; S=null; escribir(KS,null); escribir(KB,null);
  if(s&&s.access_token){ fetch(URL_+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:LLAVE,Authorization:'Bearer '+s.access_token}}).catch(function(){}); } }
function usuariosLogin(){ return pedir('POST','/rest/v1/rpc/usuarios_login',{},{anon:true}).then(function(l){ escribir(KL,l||[]); return l||[]; }); }
/* Quién es y qué puede hacer en APS */
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('aps_mi_permiso')]).then(function(x){ var e=x[0]||{}; e.aps=x[1]||{}; return e; }); }

/* ---------------- Datos de APS: subir cambios y bajar lo del servidor ----------------
   "base" = lo último que se sabe que está en el servidor; lo que en el equipo difiere son cambios pendientes. */
function baseVacia(){ return {s:{},g:{},log:{},c:{},lista:false}; }
function base(){ return leer(KB,null)||baseVacia(); }
function js(v){ return v===undefined?'':JSON.stringify(v); }
function hash(t){ var h=5381; for(var i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0; return (h>>>0).toString(36)+'.'+t.length; }
function idLog(x){ return (x.t||'')+'|'+(x.lote==null?'':x.lote)+'|'+(x.campo||''); }
function estadoGeneral(ST){ return {act:ST.act||null,anio:ST.anio||null,mig:ST.mig||{},logDesde:ST.logDesde||null}; }

function pendientes(ST){
  var B=base(), ops=[], ids={};
  (ST.suertes||[]).forEach(function(s){ ids[s.id]=1; var h=hash(js(s)); if(B.s[s.id]!==h)ops.push({t:'s',id:s.id,d:s,h:h}); });
  Object.keys(B.s).forEach(function(id){ if(!ids[id])ops.push({t:'sX',id:id}); });
  var ge=estadoGeneral(ST), hg=hash(js(ge)); if(B.g.estado!==hg)ops.push({t:'g',k:'estado',d:ge,h:hg});
  if(ST.maestro&&ST.maestro.rows){ var hm=hash(js(ST.maestro)); if(B.g.maestro!==hm)ops.push({t:'g',k:'maestro',d:ST.maestro,h:hm}); }
  (ST.log||[]).forEach(function(x){ var id=idLog(x); if(!B.log[id])ops.push({t:'log',id:id,d:x}); });
  (ST.cierres||[]).forEach(function(c){ var h=hash(js(c)); if(B.c[c.anio]!==h)ops.push({t:'c',anio:c.anio,d:c,h:h}); });
  return ops;
}
function marcar(B,op){
  if(op.t==='s')B.s[op.id]=op.h; else if(op.t==='sX')delete B.s[op.id];
  else if(op.t==='g')B.g[op.k]=op.h; else if(op.t==='log')B.log[op.id]=1; else if(op.t==='c')B.c[op.anio]=op.h;
}
function enviarLote(t,ops){
  if(t==='s')return api('POST','/rest/v1/aps_suertes?on_conflict=id',ops.map(function(o){return {id:o.id,datos:o.d,borrada:false};}),'resolution=merge-duplicates,return=minimal');
  if(t==='sX')return api('POST','/rest/v1/aps_suertes?on_conflict=id',ops.map(function(o){return {id:o.id,datos:{id:o.id},borrada:true};}),'resolution=merge-duplicates,return=minimal');
  if(t==='g')return api('POST','/rest/v1/aps_general?on_conflict=clave',ops.map(function(o){return {clave:o.k,datos:o.d};}),'resolution=merge-duplicates,return=minimal');
  if(t==='c')return api('POST','/rest/v1/aps_cierres?on_conflict=anio',ops.map(function(o){return {anio:o.anio,datos:o.d};}),'resolution=merge-duplicates,return=minimal');
  return api('POST','/rest/v1/aps_log?on_conflict=id',ops.map(function(o){ return {id:o.id,datos:o.d,t:o.d.t||new Date().toISOString()}; }),'resolution=ignore-duplicates,return=minimal');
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
function todas(ruta,paso){ paso=paso||1000; var out=[];
  function pag(desde){ return api('GET',ruta+'&limit='+paso+'&offset='+desde).then(function(l){ out=out.concat(l||[]); return l&&l.length===paso?pag(desde+paso):out; }); }
  return pag(0); }
function bajar(){
  var R={};
  return api('GET','/rest/v1/aps_general?select=clave,datos').then(function(gs){
    R.general={}; (gs||[]).forEach(function(r){ R.general[r.clave]=r.datos; });
    var desde=R.general.estado&&R.general.estado.logDesde;
    return Promise.all([
      todas('/rest/v1/aps_suertes?select=id,datos&borrada=eq.false&order=id'),
      api('GET','/rest/v1/aps_log?select=id,datos,t,usuario&order=t.desc&limit=1500'+(desde?'&t=gte.'+encodeURIComponent(desde):'')),
      api('GET','/rest/v1/aps_cierres?select=anio,datos&order=anio'),
      /* Áreas de campo del Inventario (solo lectura). Si el usuario no las puede ver, APS sigue igual */
      todas('/rest/v1/correcciones?select=k,datos&campo=eq.Area&order=k').catch(function(e){ if(sinRed(e)||(e&&(e.sesionVencida||e.status===401)))throw e; return null; })
    ]);
  }).then(function(x){
    R.suertes=x[0].map(function(r){ return r.datos; });
    R.log=(x[1]||[]).map(function(r){ var d=r.datos||{}; d.t=d.t||new Date(r.t).toISOString(); return d; });
    R.logIds=(x[1]||[]).map(function(r){ return r.id; });
    R.cierres=(x[2]||[]).map(function(r){ return r.datos; });
    R.campo=x[3];
    R.vacia=!R.general.estado&&!R.suertes.length;
    return R;
  });
}
/* Junta lo bajado con lo que sigue pendiente en el equipo y deja la nueva base */
function combinar(ST,R,soloServidor){
  var pend=soloServidor?[]:pendientes(ST), B=baseVacia();
  R.suertes.forEach(function(s){ B.s[s.id]=hash(js(s)); });
  var ge=R.general.estado||{};
  if(R.general.estado)B.g.estado=hash(js({act:ge.act||null,anio:ge.anio||null,mig:ge.mig||{},logDesde:ge.logDesde||null}));
  if(R.general.maestro)B.g.maestro=hash(js(R.general.maestro));
  R.logIds.forEach(function(id){ B.log[id]=1; }); R.log.forEach(function(x){ B.log[idLog(x)]=1; });
  R.cierres.forEach(function(c){ B.c[c.anio]=hash(js(c)); });
  var N={maestro:R.general.maestro||ST.maestro,suertes:R.suertes.slice(),log:R.log.slice(),act:ge.act||ST.act,anio:ge.anio||ST.anio,mig:ge.mig||ST.mig||{},logDesde:ge.logDesde||null,cierres:R.cierres.slice()};
  pend.forEach(function(op){
    if(op.t==='s'){ var i=-1; N.suertes.forEach(function(s,j){ if(s.id===op.id)i=j; }); if(i>=0)N.suertes[i]=op.d; else N.suertes.push(op.d); }
    else if(op.t==='sX')N.suertes=N.suertes.filter(function(s){ return s.id!==op.id; });
    else if(op.t==='g'){ if(op.k==='maestro')N.maestro=op.d; else { N.act=op.d.act; N.anio=op.d.anio; N.mig=op.d.mig; N.logDesde=op.d.logDesde; } }
    else if(op.t==='log')N.log.push(op.d);
    else if(op.t==='c'){ N.cierres=N.cierres.filter(function(c){ return c.anio!==op.anio; }); N.cierres.push(op.d); }
  });
  N.campo=R.campo||ST.campo||[];
  N.log.sort(function(a,b){ return String(b.t).localeCompare(String(a.t)); });
  N.cierres.sort(function(a,b){ return a.anio-b.anio; });
  escribir(KB,B);
  return N;
}

/* ---------------- Coordinación con aps.js ---------------- */
var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e); }catch(x){} }
function sincronizar(){
  sincronizarS();
  if(S&&UID0&&S.uid!==UID0){ location.reload(); return Promise.resolve(); } /* en otra pestaña entró otra persona: se abre de nuevo con sus permisos, antes de subir nada */
  if(!APc)return Promise.resolve();
  if(!S){ if(UID0){ UID0=null; avisar('sesión vencida'); if(APc.sesionVencida)APc.sesionVencida(); } return Promise.resolve(); } /* se cerró la sesión en el menú */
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
    if(e&&e.sesionVencida){ UID0=null; avisar('sesión vencida'); if(APc.sesionVencida)APc.sesionVencida(); return; }
    avisar(sinRed(e)?'sin señal':'error');
    if(!sinRed(e)&&APc.aviso)APc.aviso('No se pudo sincronizar: '+e.message);
  });
}
function programar(ms){ clearTimeout(temporizador); temporizador=setTimeout(sincronizar,ms==null?1200:ms); }
function cuantosPendientes(){ try{ return APc&&base().lista?pendientes(APc.leer()).length:0; }catch(e){ return 0; } }
window.addEventListener('online',function(){ programar(300); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden)programar(500); });
setInterval(function(){ if(!document.hidden)sincronizar(); },120000);

window.NUBE={
  activa:true,
  haySesion:function(){ return !!S; }, sesionUid:function(){ return S&&S.uid; }, uidViejo:function(){ var v=leer(KS_VIEJA,null); return v&&v.uid; },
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
