/* CañaLabores · Inventario · conexión con la base de datos (Supabase).
   Sin librerías: entrada (Auth) y datos (REST) con fetch.
   Sin internet la app sigue con la copia guardada en el equipo y sube los cambios cuando vuelve la señal.
   Solo lleva la llave pública: lo que cada persona puede ver y editar lo decide la base (RLS). */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KB='canalabores-nube-base', KL='canalabores-nube-lista';

function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ if(v==null)localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
var S=leer(KS,null);   /* sesión: {access_token, refresh_token, expires_at, uid} */

function correo(id){ return String(id).toLowerCase()+'@'+DOMINIO_CORREO; }
function error(status,j,txt){
  var m=(j&&(j.msg||j.message||j.error_description||j.error))||txt||('Error '+status);
  var e=new Error(m); e.status=status; e.code=j&&(j.code||j.error_code); return e;
}
function sinRed(e){ return !e||!e.status; }   /* fetch falló: no hay internet o no responde el servidor */
function cabeceras(conSesion,prefer){
  var h={'apikey':LLAVE,'Content-Type':'application/json'};
  if(conSesion&&S&&S.access_token)h.Authorization='Bearer '+S.access_token;
  if(prefer)h.Prefer=prefer;
  return h;
}
function pedir(metodo,ruta,cuerpo,op){
  op=op||{};
  return fetch(URL_+ruta,{method:metodo,headers:cabeceras(!op.anon,op.prefer),body:cuerpo==null?undefined:JSON.stringify(cuerpo),cache:'no-store'})
    .then(function(r){ return r.text().then(function(t){ var j=null; try{ j=t?JSON.parse(t):null; }catch(e){} if(!r.ok)throw error(r.status,j,t); return j; }); });
}

/* ---------------- Sesión ---------------- */
function ponerSesion(j){
  S={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:j.user&&j.user.id};
  escribir(KS,S);
}
var refrescando=null;
/* La sesión se comparte con Programación de riegos (/riegos/, 2026-12-09): antes de usarla o renovarla
   se relee la guardada en el equipo, por si la otra app ya la renovó (así no se dañan una a la otra). */
function sincronizarS(){ var o=leer(KS,null); if(!o||!S)return; if(o.uid===S.uid&&o.access_token!==S.access_token&&(o.expires_at||0)>=(S.expires_at||0))S=o; }
function refrescar(){
  var antes=S&&S.refresh_token; sincronizarS();
  if(!S)return Promise.reject(error(401,null,'Sin sesión'));
  if(refrescando)return refrescando;
  if(S.refresh_token!==antes&&(S.expires_at*1000)-Date.now()>90000)return Promise.resolve(); /* ya la renovó la otra app */
  var usado=S.refresh_token;
  refrescando=pedir('POST','/auth/v1/token?grant_type=refresh_token',{refresh_token:usado},{anon:true})
    .then(function(j){ ponerSesion(j); refrescando=null; },
          function(e){ refrescando=null;
            var o=leer(KS,null); if(o&&o.refresh_token!==usado&&o.uid===(S&&S.uid)){ S=o; return; } /* la renovó la otra app al mismo tiempo */
            if(e.status===400||e.status===401||e.status===403){ S=null; escribir(KS,null); e.sesionVencida=true; } throw e; });
  return refrescando;
}
function vigente(){
  sincronizarS();
  if(!S)return Promise.reject(error(401,null,'Sin sesión'));
  if((S.expires_at*1000)-Date.now()>90000)return Promise.resolve();
  return refrescar();
}
/* Pedido con la sesión de la persona; si el token venció, lo renueva y repite una vez */
function api(metodo,ruta,cuerpo,prefer){
  return vigente().then(function(){ return pedir(metodo,ruta,cuerpo,{prefer:prefer}); })
    .catch(function(e){ if(e.status===401&&!e.sesionVencida&&S){ return refrescar().then(function(){ return pedir(metodo,ruta,cuerpo,{prefer:prefer}); }); } throw e; });
}
function rpc(fn,args){ return api('POST','/rest/v1/rpc/'+fn,args||{}); }
function q(v){ return encodeURIComponent(v); }

function entrar(id,clave){
  return pedir('POST','/auth/v1/token?grant_type=password',{email:correo(id),password:clave},{anon:true})
    .then(function(j){ ponerSesion(j); return true; });
}
function cambiarClave(nueva){
  return vigente().then(function(){ return pedir('PUT','/auth/v1/user',{password:nueva}); })
    .then(function(){ return rpc('clave_cambiada'); });
}
/* Menú de inicio → Resumen APS (/aps/): al entrar con la contraseña se abre también una sesión APARTE para APS
   (con su propia llave, la que lee aps-app/nube.js), así APS entra sin pedir otra vez la contraseña y
   las dos apps no se dañan la sesión una a la otra al renovarla. */
var KS_APS='canalabores-aps-nube-sesion';
function sesionAps(id,clave){
  return pedir('POST','/auth/v1/token?grant_type=password',{email:correo(id),password:clave},{anon:true})
    .then(function(j){ escribir(KS_APS,{access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:j.user&&j.user.id,id:id}); return true; })
    .catch(function(){ return false; });
}
var KS_RIE='canalabores-riegos-nube-sesion'; /* sesión aparte de la primera versión de /riegos/: ya no se usa (Riegos comparte la sesión del menú); se borra al salir */
function salir(){
  var s=S; S=null; escribir(KS,null); escribir(KB,null); escribir(KS_APS,null); escribir(KS_RIE,null);
  if(s&&s.access_token){ fetch(URL_+'/auth/v1/logout',{method:'POST',headers:{apikey:LLAVE,Authorization:'Bearer '+s.access_token}}).catch(function(){}); }
}
/* Lista de nombres para la pantalla de entrada (se guarda para abrir sin internet) */
function usuariosLogin(){
  return pedir('POST','/rest/v1/rpc/usuarios_login',{},{anon:true})
    .then(function(l){ escribir(KL,l||[]); return l||[]; });
}

/* ---------------- Inventario: subir cambios y bajar lo del servidor ---------------- */
/* "base" = lo último que se sabe que está en el servidor. Lo que en el equipo difiere de la base
   son cambios pendientes por subir. Así no se pierde nada si se registra algo sin señal. */
function baseVacia(){ return {cos:{},ed:{},p27:{},log:{},ind:'',osa:''}; }
function base(){ return leer(KB,null)||baseVacia(); }
function idLog(x){ return (x.t||'')+'|'+(x.k||'')+'|'+(x.campo||''); }
function firmaInd(i){ return i?[i.fuente,i.fecha,i.cargado].join('|'):''; }
function hash(t){ var h=5381; for(var i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0; return (h>>>0).toString(36)+'.'+t.length; }
function js(v){ return v===undefined?'':JSON.stringify(v); }

function pendientes(ST){
  var B=base(), ops=[];
  var cos=ST.cosechas||{}, ed=ST.edits||{}, p27=ST.ppto27||{};
  /* Solo se borra en la base lo que el usuario borró a propósito (ST.borrar). Si a este equipo le «falta» algo
     (pestaña vieja, datos de antes), no se borra: la base lo devuelve al bajar. (2026-12-20, cosecha 601) */
  var br=ST.borrar||{}, bc=br.cos||{}, be=br.ed||{}, bp=br.p27||{};
  Object.keys(cos).forEach(function(k){ if(B.cos[k]!==js(cos[k]))ops.push({t:'cos',k:k,d:cos[k]}); });
  Object.keys(B.cos).forEach(function(k){ if(!(k in cos)&&bc[k])ops.push({t:'cosX',k:k}); });
  var vistos={};
  Object.keys(ed).forEach(function(k){ Object.keys(ed[k]||{}).forEach(function(f){ var id=k+'\u0001'+f; vistos[id]=1; if(B.ed[id]!==js(ed[k][f]))ops.push({t:'ed',k:k,f:f,d:ed[k][f]}); }); });
  Object.keys(B.ed).forEach(function(id){ if(!vistos[id]&&be[id]){ var p=id.split('\u0001'); ops.push({t:'edX',k:p[0],f:p[1]}); } });
  Object.keys(p27).forEach(function(k){ if(B.p27[k]!==js(p27[k]))ops.push({t:'p27',k:k,d:p27[k]}); });
  Object.keys(B.p27).forEach(function(k){ if(!(k in p27)&&bp[k])ops.push({t:'p27X',k:k}); });
  (ST.log||[]).forEach(function(x){ var id=idLog(x); if(!B.log[id])ops.push({t:'log',id:id,d:x}); });
  if(ST.ind&&firmaInd(ST.ind)!==B.ind)ops.push({t:'ind',d:ST.ind});
  return ops;
}
function marcar(B,op){
  if(op.t==='cos')B.cos[op.k]=js(op.d); else if(op.t==='cosX')delete B.cos[op.k];
  else if(op.t==='ed')B.ed[op.k+'\u0001'+op.f]=js(op.d); else if(op.t==='edX')delete B.ed[op.k+'\u0001'+op.f];
  else if(op.t==='p27')B.p27[op.k]=js(op.d); else if(op.t==='p27X')delete B.p27[op.k];
  else if(op.t==='log')B.log[op.id]=1; else if(op.t==='ind')B.ind=firmaInd(op.d);
}
function enviar(op){
  var k=q(op.k);
  switch(op.t){
    case 'cos':  return api('POST','/rest/v1/cosechas?on_conflict=k',[{k:op.k,datos:op.d}],'resolution=merge-duplicates,return=minimal');
    case 'cosX': return api('DELETE','/rest/v1/cosechas?k=eq.'+k,null,'return=minimal');
    case 'ed':   return api('POST','/rest/v1/correcciones?on_conflict=k,campo',[{k:op.k,campo:op.f,datos:op.d}],'resolution=merge-duplicates,return=minimal');
    case 'edX':  return api('DELETE','/rest/v1/correcciones?k=eq.'+k+'&campo=eq.'+q(op.f),null,'return=minimal');
    case 'p27':  return api('POST','/rest/v1/ppto27?on_conflict=k',[{k:op.k,valor:op.d}],'resolution=merge-duplicates,return=minimal');
    case 'p27X': return api('DELETE','/rest/v1/ppto27?k=eq.'+k,null,'return=minimal');
    case 'log':  return api('POST','/rest/v1/bitacora?on_conflict=id',[filaLog(op)],'resolution=ignore-duplicates,return=minimal');
    case 'ind':  return api('POST','/rest/v1/indicadores?on_conflict=id',[{id:1,datos:op.d}],'resolution=merge-duplicates,return=minimal');
  }
  return Promise.resolve();
}
/* Sube los pendientes: altas y cambios en un solo envío por tabla; si la base rechaza el lote,
   se prueba uno por uno. Sin señal se detiene y los deja para después.
   Lo que la base rechaza (sin permiso) se descarta: al bajar vuelve el valor del servidor. */
var LOTE={cos:1,ed:1,p27:1,log:1};
function filaLog(o){ var d=o.d; return {id:o.id,k:d.k,campo:d.campo,antes:d.antes==null?null:d.antes,despues:d.despues==null?null:d.despues,usuario:d.u,t:d.t}; }
function enviarLote(t,ops){
  if(t==='cos')return api('POST','/rest/v1/cosechas?on_conflict=k',ops.map(function(o){return {k:o.k,datos:o.d};}),'resolution=merge-duplicates,return=minimal');
  if(t==='ed')return api('POST','/rest/v1/correcciones?on_conflict=k,campo',ops.map(function(o){return {k:o.k,campo:o.f,datos:o.d};}),'resolution=merge-duplicates,return=minimal');
  if(t==='p27')return api('POST','/rest/v1/ppto27?on_conflict=k',ops.map(function(o){return {k:o.k,valor:o.d};}),'resolution=merge-duplicates,return=minimal');
  return api('POST','/rest/v1/bitacora?on_conflict=id',ops.map(filaLog),'resolution=ignore-duplicates,return=minimal');
}
function subir(ST){
  var ops=pendientes(ST), B=base(), rech=0, grupos=[], porTipo={}, i=0;
  ops.forEach(function(op){ if(LOTE[op.t]){ if(!porTipo[op.t]){ porTipo[op.t]=[]; grupos.push(porTipo[op.t]); } porTipo[op.t].push(op); } else grupos.push([op]); });
  function fallo(e){ if(sinRed(e)||e.status===401||e.status>=500){ escribir(KB,B); throw e; } }
  function unoAUno(lista){
    var j=0;
    function sig(){ if(j>=lista.length)return Promise.resolve(); var op=lista[j++];
      return enviar(op).then(function(){ marcar(B,op); return sig(); },function(e){ fallo(e); rech++; marcar(B,op); return sig(); }); }
    return sig();
  }
  function sigGrupo(){
    if(i>=grupos.length){ escribir(KB,B); return Promise.resolve({subidos:ops.length-rech,rechazados:rech}); }
    var g=grupos[i++];
    var p=LOTE[g[0].t]?enviarLote(g[0].t,g):enviar(g[0]);
    return p.then(function(){ g.forEach(function(op){ marcar(B,op); }); return sigGrupo(); },
      function(e){ fallo(e); if(g.length>1)return unoAUno(g).then(sigGrupo); rech++; marcar(B,g[0]); return sigGrupo(); });
  }
  return sigGrupo();
}
function todas(ruta,paso){
  paso=paso||1000; var out=[];
  function pag(desde){ return api('GET',ruta+'&limit='+paso+'&offset='+desde).then(function(l){ out=out.concat(l||[]); return l&&l.length===paso?pag(desde+paso):out; }); }
  return pag(0);
}
/* Baja el estado del servidor (solo las suertes que la persona puede ver) */
function bajar(osaFirmaLocal,indFirmaLocal){
  var R={};
  return Promise.all([
    api('GET','/rest/v1/osa_cargas?actual=eq.true&select=id,nombre,fecha,cargado,hoja,cols&limit=1'),
    todas('/rest/v1/cosechas?select=k,datos'),
    todas('/rest/v1/correcciones?select=k,campo,datos'),
    todas('/rest/v1/ppto27?select=k,valor'),
    api('GET','/rest/v1/historial?select=k,datos,cerrada&order=id.desc&limit=300'),
    api('GET','/rest/v1/bitacora?select=id,k,campo,antes,despues,usuario,t&order=t.desc&limit=500'),
    api('GET','/rest/v1/indicadores?select=actualizado&id=eq.1'),
    rpc('mi_estado')
  ]).then(function(x){
    var c=x[0]&&x[0][0];
    R.carga=c||null; R.estado=x[7];
    R.cosechas={}; x[1].forEach(function(r){ R.cosechas[r.k]=r.datos; });
    R.edits={}; x[2].forEach(function(r){ (R.edits[r.k]=R.edits[r.k]||{})[r.campo]=r.datos; });
    R.ppto27={}; x[3].forEach(function(r){ R.ppto27[r.k]=r.valor; });
    R.historial=(x[4]||[]).map(function(r){ var d=r.datos||{}; d.k=d.k||r.k; d.cerrada=d.cerrada||r.cerrada; return d; });
    R.log=(x[5]||[]).map(function(r){ return {k:r.k,campo:r.campo,antes:r.antes,despues:r.despues,u:r.usuario,t:new Date(r.t).toISOString(),id:r.id}; });
    var indAct=x[6]&&x[6][0]&&x[6][0].actualizado||'';
    var yo=(R.estado&&R.estado.yo)||{}, firma=c?(c.id+'|'+hash(JSON.stringify([yo.id,yo.todo,yo.grupos,yo.sectores,R.estado&&R.estado.grupos]))):'';
    R.osaFirma=firma;
    var tareas=[];
    if(c&&firma!==osaFirmaLocal){
      tareas.push(todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=i,fila&order=i').then(function(f){
        R.osa={id:c.id,nombre:c.nombre,fecha:c.fecha==null?null:Number(c.fecha),cargado:c.cargado,hoja:c.hoja,cols:c.cols,rows:f.map(function(r){return r.fila;})};
      }));
    }
    R.indFirma=indAct;
    if(indAct&&indAct!==indFirmaLocal){
      tareas.push(api('GET','/rest/v1/indicadores?select=datos&id=eq.1').then(function(l){ R.ind=l&&l[0]?l[0].datos:null; }));
    }
    return Promise.all(tareas).then(function(){ return R; });
  });
}
/* Junta lo bajado con lo que sigue pendiente en el equipo y deja la nueva base */
function combinar(ST,R){
  var pend=pendientes(ST), B0=base();
  var B=baseVacia();
  Object.keys(R.cosechas).forEach(function(k){ B.cos[k]=js(R.cosechas[k]); });
  Object.keys(R.edits).forEach(function(k){ Object.keys(R.edits[k]).forEach(function(f){ B.ed[k+'\u0001'+f]=js(R.edits[k][f]); }); });
  Object.keys(R.ppto27).forEach(function(k){ B.p27[k]=js(R.ppto27[k]); });
  R.log.forEach(function(x){ B.log[x.id||idLog(x)]=1; B.log[idLog(x)]=1; });
  B.osa=R.osaFirma||''; B.indAct=R.indFirma||'';
  var N={osa:R.osa||ST.osa,cosechas:R.cosechas,edits:R.edits,ppto27:R.ppto27,historial:R.historial,log:R.log.map(function(x){ return {k:x.k,campo:x.campo,antes:x.antes,despues:x.despues,u:x.u,t:x.t}; }),ind:R.ind||ST.ind};
  B.ind=R.ind?firmaInd(R.ind):(R.indFirma?B0.ind:'');
  pend.forEach(function(op){
    if(op.t==='cos')N.cosechas[op.k]=op.d; else if(op.t==='cosX')delete N.cosechas[op.k];
    else if(op.t==='ed'){ (N.edits[op.k]=N.edits[op.k]||{})[op.f]=op.d; }
    else if(op.t==='edX'){ if(N.edits[op.k]){ delete N.edits[op.k][op.f]; if(!Object.keys(N.edits[op.k]).length)delete N.edits[op.k]; } }
    else if(op.t==='p27')N.ppto27[op.k]=op.d; else if(op.t==='p27X')delete N.ppto27[op.k];
    else if(op.t==='log')N.log.push(op.d); else if(op.t==='ind')N.ind=op.d;
  });
  /* Las intenciones de borrar que siguen pendientes se conservan; las ya cumplidas se olvidan */
  N.borrar={cos:{},ed:{},p27:{}}; var br0=ST.borrar||{};
  pend.forEach(function(op){ if(op.t==='cosX')N.borrar.cos[op.k]=(br0.cos||{})[op.k]; else if(op.t==='edX'){ var id=op.k+'\u0001'+op.f; N.borrar.ed[id]=(br0.ed||{})[id]; } else if(op.t==='p27X')N.borrar.p27[op.k]=(br0.p27||{})[op.k]; });
  N.log.sort(function(a,b){ return String(b.t).localeCompare(String(a.t)); });
  escribir(KB,B);
  return N;
}

/* ---------------- Coordinación con inventario.js ---------------- */
var INVc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(INVc&&INVc.estado)INVc.estado(e); }catch(x){} }
function sincronizar(){
  if(!INVc||!S)return Promise.resolve();
  if(ocupado){ otraVez=true; return Promise.resolve(); }
  ocupado=true; avisar('sincronizando');
  var B=base();
  return subir(INVc.leer()).then(function(res){
    if(res.rechazados&&INVc.aviso)INVc.aviso(res.rechazados+(res.rechazados===1?' cambio no se guardó':' cambios no se guardaron')+' en la base (sin permiso).');
    return bajar(B.osa,B.indAct);
  }).then(function(R){
    if(R.estado&&INVc.perfil)INVc.perfil(R.estado);
    var N=combinar(INVc.leer(),R);
    INVc.reemplazar(N);
    ocupado=false; avisar('al día');
    var pend=pendientes(INVc.leer()).length;
    if(otraVez||pend){ otraVez=false; programar(); }
  }).catch(function(e){
    ocupado=false;
    if(e&&e.sesionVencida){ avisar('sesión vencida'); if(INVc.sesionVencida)INVc.sesionVencida(); return; }
    avisar(sinRed(e)?'sin señal':'error');
    if(!sinRed(e)&&INVc.aviso)INVc.aviso('No se pudo sincronizar: '+e.message);
  });
}
function programar(ms){ clearTimeout(temporizador); temporizador=setTimeout(sincronizar,ms==null?1200:ms); }
function cuantosPendientes(){ try{ return INVc?pendientes(INVc.leer()).length:0; }catch(e){ return 0; } }
window.addEventListener('online',function(){ programar(300); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden)programar(500); });
setInterval(function(){ if(!document.hidden)sincronizar(); },120000);

/* Cargar OSA: va directo a la base (necesita internet) */
function cargarOSA(nuevo,plan){
  return rpc('cargar_osa',{p:{nombre:nuevo.nombre,fecha:nuevo.fecha,cargado:nuevo.cargado,hoja:nuevo.hoja,cols:nuevo.cols,rows:nuevo.rows,
    absorbidas:plan.absorbidas,vencidas:plan.vencidas.map(function(x){return [x[0],x[1]];})}});
}

window.NUBE={
  activa:true,
  haySesion:function(){ return !!S; },
  entrar:entrar, salir:salir, cambiarClave:cambiarClave, usuariosLogin:usuariosLogin, sesionAps:sesionAps,
  listaGuardada:function(){ return leer(KL,[]); },
  rpc:rpc, sinRed:sinRed,
  conectar:function(c){ INVc=c; },
  sincronizar:sincronizar, programar:programar, pendientes:cuantosPendientes,
  estadoRed:function(){ return estadoRed; },
  cargarOSA:cargarOSA,
  _base:base, _pendientes:pendientes, _combinar:combinar
};
})();
