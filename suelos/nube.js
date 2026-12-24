/* Suelos CAVI · conexión con la base de datos (Supabase «canalabores», la misma del Inventario y demás apps).
   Adaptado de madurantes-app/nube.js (apps independientes: no se comparten archivos).
   - Usuarios y contraseñas: los del Inventario. Usa LA MISMA sesión del menú de inicio (llave canalabores-nube-sesion).
   - Lee (sin cambiar nada): OSA vigente (osa_cargas/osa_filas) para área, hacienda y zona de cada suerte.
   - Escribe solo en suelos_muestras y suelos_config (supabase/suelos-esquema.sql).
   - En el equipo: copia en localStorage para abrir sin señal; lo digitado sin señal queda en cola y sube al volver. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KL='canalabores-suelos-nube-lista', KE='canalabores-suelos-estado', KC='canalabores-suelos-cola', KUID='canalabores-suelos-uid';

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
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('suelos_mi_permiso').catch(function(e){ if(sinTabla(e))return null; throw e; })]).then(function(x){
  var e=x[0]||{}, yo=e.yo||{}; e.suelos=x[1]||{ve:!!(yo&&yo.activo),edita:!!(yo&&yo.edita),sinTabla:true}; return e; }); }

/* Trae todas las filas (la API entrega de a 1000) */
function todas(ruta){ var out=[]; function pag(o){ return api('GET',ruta+(ruta.indexOf('?')<0?'?':'&')+'limit=1000&offset='+o).then(function(l){ l=l||[]; out=out.concat(l); return l.length===1000?pag(o+1000):out; }); } return pag(0); }
function opcional(p){ return p.catch(function(e){ if(sinTabla(e))return {_sinTabla:true}; throw e; }); }

/* ---------------- Estado guardado en el equipo ---------------- */
/* E = {osa:{id,nombre,fecha,suertes:[{ing,hda,sector,lote,area,zona,za,tec,variedad}]}, muestras:{k:datos}, config, sinTabla, bajado}
   Del OSA se guardan solo las columnas que usa Suelos (para no llenar la memoria del equipo). */
var E=leer(KE,null);
function cola(){ return leer(KC,[]); }
function revisarDueno(){ sincronizarS(); var u=S&&S.uid, a=leer(KUID,null);
  if(u&&a&&a!==u){ escribir(KC,[]); escribir(KE,null); E=null; } if(u)escribir(KUID,u); }

function nCol(s){ return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,''); }
function reducirOsa(cols,rows){
  var ix={}; (cols||[]).forEach(function(c,i){ var n=nCol(c); if(ix[n]==null)ix[n]=i; });
  function I(){ for(var i=0;i<arguments.length;i++){ var n=nCol(arguments[i]); if(ix[n]!=null)return ix[n]; } return null; }
  function mayor(){ var k=Object.keys(ix).filter(function(n){ return n.indexOf('mayordom')===0; })[0]; return k?ix[k]:null; }
  var c={ing:I('Suerte Ing.','Suerte Ing'),hda:I('Hda'),sector:I('Sector'),lote:I('Lote','Suerte'),area:I('Area','Área'),zona:mayor(),za:I('Z. Agro','Z.Agro','Zona Agroecologica'),tec:I('Tecnico','Técnico'),variedad:I('Variedad'),cortes:I('Numero Cortes')};
  return (rows||[]).map(function(r){ var o={}; Object.keys(c).forEach(function(k){ o[k]=c[k]==null?null:r[c[k]]; }); return o; }); }
/* Los lotes sin Suerte Ing. (111B, 113B, 141C) no entran a las cuentas; van aparte (osa.sinIng) solo para que el mapa los muestre sin análisis */
function conIng(o){ return o.ing!=null&&String(o.ing).trim()!==''; }
function partirOsa(l){ return {suertes:l.filter(conIng),sinIng:l.filter(function(o){ return !conIng(o)&&o.lote!=null&&String(o.lote).trim()!==''; })};
}
/* Suerte Ing. que tenía cada lote en los OSA anteriores: [[código, hacienda, lote]], primero el más reciente. Sirve para avisar si un código cambió */
function codigosViejos(id){ return api('GET','/rest/v1/osa_cargas?select=id,cols&id=lt.'+id+'&order=id.desc&limit=5').then(function(l){ var out=[], ya={}, p=Promise.resolve();
  (l||[]).forEach(function(c){ p=p.then(function(){ return todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=i,fila&order=i'); }).then(function(f){
    reducirOsa(c.cols,f.map(function(r){return r.fila;})).forEach(function(o){ if(!conIng(o)||o.lote==null)return; var k=String(o.ing).trim(); if(ya[k])return; ya[k]=1; out.push([k,o.hda,String(o.lote).trim()]); }); }); });
  return p.then(function(){ return out; }); }).catch(function(e){ if(sinRed(e)||(e&&(e.sesionVencida||e.status===401)))throw e; return []; }); }
function bajar(){
  var R={};
  return Promise.all([
    api('GET','/rest/v1/osa_cargas?actual=eq.true&select=id,nombre,fecha,cargado,hoja,cols&limit=1'),
    opcional(todas('/rest/v1/suelos_muestras?select=k,datos')),
    opcional(api('GET','/rest/v1/suelos_config?select=datos,por,actualizado&id=eq.1')),
    /* Áreas de campo del Inventario (solo lectura); sin permiso para verlas, Suelos sigue con el área del OSA */
    todas('/rest/v1/correcciones?select=k,datos&campo=eq.Area&order=k').catch(function(e){ if(sinRed(e)||(e&&(e.sesionVencida||e.status===401)))throw e; return null; })
  ]).then(function(x){
    var c=x[0]&&x[0][0];
    R.sinTabla=!!(x[1]&&x[1]._sinTabla)||!!(x[2]&&x[2]._sinTabla);
    if(R.sinTabla){ R.muestras=(E&&E.muestras)||{}; }
    else { R.muestras={}; x[1].forEach(function(r){ R.muestras[r.k]=r.datos; }); }
    R.config=Array.isArray(x[2])&&x[2][0]?x[2][0].datos:(E&&E.sinTabla?E.config:null);
    R.campo=x[3]||(E&&E.campo)||[];
    if(!c){ R.osa=null; return R; }
    if(E&&E.osa&&E.osa.id===c.id&&E.osa.suertes&&E.osa.suertes.length&&E.osa.sinIng&&E.osa.viejos){ R.osa=E.osa; return R; }
    return todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=i,fila&order=i').then(function(f){
      R.osa=Object.assign({id:c.id,nombre:c.nombre,fecha:c.fecha==null?null:Number(c.fecha),cargado:c.cargado},partirOsa(reducirOsa(c.cols,f.map(function(r){return r.fila;}))));
      return codigosViejos(c.id).then(function(v){ R.osa.viejos=v; return R; }); });
  }).then(function(R2){ R2.bajado=new Date().toISOString(); return R2; });
}
/* Lo pendiente en el equipo manda sobre lo bajado */
function aplicarCola(R){ cola().forEach(function(op){
  if(op.t==='m'){ op.l.forEach(function(x){ if(x.d==null)delete R.muestras[x.k]; else R.muestras[x.k]=Object.assign({},x.d,{pend:true}); }); }
  if(op.t==='c')R.config=op.d; }); return R; }

function subir(){
  var q=cola(), rech=0, p=Promise.resolve();
  if(E&&E.sinTabla)return Promise.resolve(0);
  var ult={}; q.forEach(function(o){ if(o.t==='m')o.l.forEach(function(x){ ult[x.k]=x.d; }); });
  var cfg=q.filter(function(o){return o.t==='c';}).pop();
  var poner=[], quitar=[]; Object.keys(ult).forEach(function(k){ if(ult[k]==null)quitar.push(k); else { var d=Object.assign({},ult[k]); delete d.pend; poner.push({k:k,datos:d}); } });
  for(var i=0;i<poner.length;i+=400)(function(lote){ p=p.then(function(){ return api('POST','/rest/v1/suelos_muestras?on_conflict=k',lote,'resolution=merge-duplicates,return=minimal'); }); })(poner.slice(i,i+400));
  for(var j=0;j<quitar.length;j+=100)(function(lote){ p=p.then(function(){ return api('DELETE','/rest/v1/suelos_muestras?k=in.('+lote.map(function(k){ return '"'+k.replace(/"/g,'\\"')+'"'; }).map(encodeURIComponent).join(',')+')',null,'return=minimal'); }); })(quitar.slice(j,j+100));
  if(cfg)p=p.then(function(){ return api('POST','/rest/v1/suelos_config?on_conflict=id',[{id:1,datos:cfg.d}],'resolution=merge-duplicates,return=minimal'); });
  return p.then(function(){ var n=q.length; escribir(KC,cola().slice(n)); return rech; },
    function(e){ if(sinRed(e)||e.status===401||e.status>=500)throw e;
      if(sinTabla(e)){ if(E)E.sinTabla=true; throw e; }
      var n=q.length; escribir(KC,cola().slice(n)); rech=n; return rech; });
}

var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e,cola().length); }catch(x){} }
function guardarE(){ if(!escribir(KE,E)){ escribir(KE,Object.assign({},E,{osa:null})); } }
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

/* Guardar muestras: l = [{k, d}] (d = null borra). Queda en la cola y se sube. */
function guardarMuestras(l){ if(!l.length)return; var q=cola(); q.push({t:'m',l:l}); 
  if(!escribir(KC,q)){ if(APc&&APc.aviso)APc.aviso('No cabe en la memoria del equipo: conéctese a internet para subir los análisis.'); }
  if(E){ E.muestras=E.muestras||{}; l.forEach(function(x){ if(x.d==null)delete E.muestras[x.k]; else E.muestras[x.k]=Object.assign({},x.d,{pend:true}); }); guardarE(); }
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
  guardarMuestras:guardarMuestras,
  guardarConfig:function(d){ var q=cola(); q.push({t:'c',d:d}); escribir(KC,q); if(E){ E.config=d; guardarE(); } avisar('pendiente'); programar(500); },
  olvidar:function(){ escribir(KE,null); escribir(KC,[]); E=null; }
};
})();
