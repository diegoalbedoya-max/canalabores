/* Labores CAVI · conexión con la base de datos (Supabase «canalabores», la misma del Inventario y demás apps).
   Adaptado de suelos-app/nube.js (apps independientes: no se comparten archivos).
   - Usuarios y contraseñas: los del Inventario. Usa LA MISMA sesión del menú de inicio (llave canalabores-nube-sesion).
   - Escribe solo en labores_datos (supabase/labores-esquema.sql): un documento por clave (items, eventos, rules, lluvia, prog).
   - En el equipo: copia en localStorage para abrir sin señal; lo digitado sin señal queda en cola y sube al volver. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KL='canalabores-labores-nube-lista', KE='canalabores-labores-estado', KC='canalabores-labores-cola', KUID='canalabores-labores-uid';

function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ if(v==null)localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } }
var S=leer(KS,null);
function correo(id){ return String(id).toLowerCase()+'@'+DOMINIO_CORREO; }
function error(status,j,txt){ var m=(j&&(j.msg||j.message||j.error_description||j.error))||txt||('Error '+status); var e=new Error(m); e.status=status; e.code=j&&(j.code||j.error_code); return e; }
function sinRed(e){ return !e||!e.status; }
function sinTabla(e){ return e&&(e.status===404||e.code==='42P01'||e.code==='PGRST205'||e.code==='PGRST202'); }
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
/* Permiso: si la función de esta app aún no está en la base, se usa el de editar PPTO del Inventario (mismo criterio) */
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('labores_mi_permiso').catch(function(e){ if(sinTabla(e))return null; throw e; })]).then(function(x){
  var e=x[0]||{}, yo=e.yo||{}; e.labores=x[1]||{ve:!!(yo&&yo.activo),edita:!!(yo&&yo.edita),sinTabla:true}; return e; }); }

/* Trae todas las filas (la API entrega de a 1000) */
function todas(ruta){ var out=[]; function pag(o){ return api('GET',ruta+(ruta.indexOf('?')<0?'?':'&')+'limit=1000&offset='+o).then(function(l){ l=l||[]; out=out.concat(l); return l.length===1000?pag(o+1000):out; }); } return pag(0); }
function opcional(p){ return p.catch(function(e){ if(sinTabla(e))return {_sinTabla:true}; throw e; }); }

/* ---------------- Estado guardado en el equipo ---------------- */
/* E = {docs:{k:datos}, sinTabla, bajado}. La cola guarda solo el último valor de cada documento. */
var E=leer(KE,null);
function cola(){ return leer(KC,[]); }
function revisarDueno(){ sincronizarS(); var u=S&&S.uid, a=leer(KUID,null);
  if(u&&a&&a!==u){ escribir(KC,[]); escribir(KE,null); escribir(KF,null); E=null; } if(u)escribir(KUID,u); }

function bajar(){
  return opcional(todas('/rest/v1/labores_datos?select=k,datos')).then(function(x){
    var R={docs:{},bajado:new Date().toISOString()};
    if(x&&x._sinTabla){ R.sinTabla=true; R.docs=(E&&E.docs)||{}; return R; }
    x.forEach(function(r){ R.docs[r.k]=r.datos; }); return R; });
}
/* Lo pendiente en el equipo manda sobre lo bajado */
function aplicarCola(R){ cola().forEach(function(op){ R.docs[op.k]=op.d; }); return R; }

function subir(){
  var q=cola(), rech=0;
  if(!q.length||(E&&E.sinTabla))return Promise.resolve(0);
  var filas=q.map(function(o){ return {k:o.k,datos:o.d}; });
  return api('POST','/rest/v1/labores_datos?on_conflict=k',filas,'resolution=merge-duplicates,return=minimal').then(function(){
      var n=q.length; escribir(KC,cola().slice(n)); return rech; },
    function(e){ if(sinRed(e)||e.status===401||e.status>=500)throw e;
      if(sinTabla(e)){ if(E)E.sinTabla=true; throw e; }
      var n=q.length; escribir(KC,cola().slice(n)); rech=n; return rech; });
}

/* De dónde nacen las labores (solo lectura): Cosechas preliminares y OSA del Inventario, y suertes del Resumen APS */
/* Fórmulas de abono de la app Formulaciones (solo lectura); se guardan en el equipo para verlas sin señal */
var KF='canalabores-labores-formulas';
function formulas(){ return todas('/rest/v1/formulaciones_registros?select=datos&tipo=eq.abono&borrado=eq.false&order=id').then(function(l){ l=l.map(function(r){ var d=r.datos||{}; return {fecha:d.fecha,t:d.t,apl2:d.apl2,parte:d.parte?{g:d.parte.g}:undefined,suertes:(d.suertes||[]).map(function(s){return {lote:s.lote,area:s.area};}),productos:(d.productos||[]).map(function(p){return {n:p.n,b1:p.b1,b2:p.b2};})}; }); escribir(KF,l); return l; }); }
/* Abono y herbicidas completos, solo para el Excel de Programación (no se guardan en el celular) */
function formulasTodas(){ return todas('/rest/v1/formulaciones_registros?select=tipo,datos&tipo=in.(abono,herbicida)&borrado=eq.false&order=id').then(function(l){ return l.map(function(r){ return Object.assign({},r.datos,{tipo:r.tipo}); }); }); }
function formulasGuardadas(){ return leer(KF,null); }
function fuentes(){ return api('GET','/rest/v1/osa_cargas?actual=eq.true&select=id,cols&limit=1').then(function(c){ c=c&&c[0]; if(!c)throw error(404,null,'Sin OSA');
  return Promise.all([todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=k,fila&order=i'),todas('/rest/v1/cosechas?select=k,datos&order=k'),todas('/rest/v1/historial?select=k,datos&order=id.desc'),
    todas('/rest/v1/correcciones?select=k,campo,datos&order=k,campo'),todas('/rest/v1/aps_suertes?select=datos&borrada=eq.false&order=id')]).then(function(x){
      return {cols:c.cols,filas:x[0],cosechas:x[1],historial:x[2],edits:x[3],aps:x[4].map(function(r){return r.datos;})}; }); }); }

/* Moldes de los tres Excel (supabase/02-moldes.sql): depósito privado, solo para quien edita */
var DEP='labores-moldes';
function depo(metodo,ruta,cuerpo,cab,sale){ return vigente().then(function(){ return fetch(URL_+'/storage/v1/'+ruta,{method:metodo,headers:Object.assign({apikey:LLAVE,Authorization:'Bearer '+S.access_token},cab||{}),body:cuerpo,cache:'no-store'}); })
  .then(function(r){ if(r.ok)return sale==='blob'?r.blob():r.json(); return r.text().then(function(t){ var j=null; try{ j=JSON.parse(t); }catch(e){} throw error(r.status,j,t); }); }); }
function moldes(){ return depo('POST','object/list/'+DEP,JSON.stringify({prefix:'',limit:20}),{'Content-Type':'application/json'}).then(function(l){ var o={}; (l||[]).forEach(function(x){ o[x.name]=x.updated_at||x.created_at||'1'; }); return o; }); }
function moldeBajar(n){ return depo('GET','object/authenticated/'+DEP+'/'+n,undefined,null,'blob'); }
function moldeSubir(n,f){ return depo('POST','object/'+DEP+'/'+n,f,{'Content-Type':f.type||'application/octet-stream','x-upsert':'true'}); }

var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e,cola().length); }catch(x){} }
function guardarE(){ escribir(KE,E); }
function sincronizar(){
  if(!APc||!S)return Promise.resolve();
  if(ocupado){ otraVez=true; return Promise.resolve(); }
  ocupado=true; avisar('sincronizando'); revisarDueno();
  var rech=0;
  return subir().catch(function(e){ if(sinTabla(e))return 0; throw e; }).then(function(r){ rech=r; return bajar(); }).then(function(R){
    ocupado=false; aplicarCola(R); E=R; guardarE();
    avisar(cola().length?(E.sinTabla?'sin tabla':'pendiente'):(E.sinTabla?'sin tabla':'al día'));
    if(rech&&APc.aviso)APc.aviso(rech+(rech===1?' cambio no se guardó':' cambios no se guardaron')+' en la base (sin permiso).');
    if(APc.cambio)APc.cambio(E);
    if(otraVez){ otraVez=false; programar(); }
  }).catch(function(e){
    ocupado=false;
    if(e&&e.sesionVencida){ avisar('sesión vencida'); if(APc.sesionVencida)APc.sesionVencida(); return; }
    avisar(sinRed(e)?'sin señal':'error');
    if(!sinRed(e)&&APc.aviso)APc.aviso('No se pudo sincronizar: '+e.message);
  });
}
function programar(ms){ clearTimeout(temporizador); temporizador=setTimeout(sincronizar,ms==null?1200:ms); }
window.addEventListener('online',function(){ programar(300); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden)programar(500); });
setInterval(function(){ if(!document.hidden)sincronizar(); },300000);

/* Guardar documentos: o = {k: datos}. Queda en la cola (un solo valor por clave) y se sube. */
function guardar(o){ var q=cola().filter(function(x){ return !(x.k in o); });
  Object.keys(o).forEach(function(k){ q.push({k:k,d:o[k]}); });
  if(!escribir(KC,q)){ if(APc&&APc.aviso)APc.aviso('No cabe en la memoria del equipo: conéctese a internet para subir los cambios.'); }
  if(!E)E={docs:{}}; E.docs=E.docs||{}; Object.keys(o).forEach(function(k){ E.docs[k]=o[k]; }); guardarE();
  avisar('pendiente'); programar(300); }

window.NUBE={
  activa:true,
  haySesion:function(){ sincronizarS(); return !!S; }, sesionUid:function(){ sincronizarS(); return S&&S.uid; },
  entrar:entrar, salir:salir, cambiarClave:cambiarClave, usuariosLogin:usuariosLogin, miEstado:miEstado,
  listaGuardada:function(){ return leer(KL,[]); },
  rpc:rpc, sinRed:sinRed,
  conectar:function(c){ APc=c; },
  sincronizar:sincronizar, programar:programar,
  pendientes:function(){ return cola().length; },
  estadoRed:function(){ return estadoRed; },
  estado:function(){ return E; },
  guardar:guardar, formulas:formulas,formulasGuardadas:formulasGuardadas,formulasTodas:formulasTodas,fuentes:fuentes, moldes:moldes,moldeBajar:moldeBajar,moldeSubir:moldeSubir,
  olvidar:function(){ escribir(KE,null); escribir(KC,[]); E=null; }
};
})();
