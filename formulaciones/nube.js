/* Formulaciones CAVI · conexión con la base de datos (Supabase «canalabores», la misma del Inventario, APS, Riegos, Permisos y Madurantes).
   Adaptado de madurantes-app/nube.js (apps independientes: no se comparten archivos).
   - Usuarios y contraseñas: los del Inventario. Usa LA MISMA sesión del menú de inicio (llave canalabores-nube-sesion).
   - Lee (sin cambiar nada): OSA vigente (osa_cargas/osa_filas), las correcciones del Inventario y el técnico de cada suerte de Riegos (riegos_general).
   - Escribe solo en formulaciones_registros y formulaciones_config (supabase/formulaciones-esquema.sql).
   - En el equipo: copia en localStorage para abrir sin señal; lo digitado sin señal queda en cola y sube al volver. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KL='canalabores-formulaciones-nube-lista', KE='canalabores-formulaciones-estado', KC='canalabores-formulaciones-cola', KUID='canalabores-formulaciones-uid';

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
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('formulaciones_mi_permiso').catch(function(e){ if(sinTabla(e))return null; throw e; })]).then(function(x){
  var e=x[0]||{}, yo=e.yo||{}; e.formulaciones=x[1]||{ve:!!(yo&&yo.activo),edita:!!(yo&&yo.edita),sinTabla:true}; return e; }); }

/* Trae todas las filas (la API entrega de a 1000) */
function todas(ruta){ var out=[]; function pag(o){ return api('GET',ruta+(ruta.indexOf('?')<0?'?':'&')+'limit=1000&offset='+o).then(function(l){ l=l||[]; out=out.concat(l); return l.length===1000?pag(o+1000):out; }); } return pag(0); }
function opcional(p){ return p.catch(function(e){ if(sinTabla(e))return {_sinTabla:true}; throw e; }); }

/* ---------------- Estado guardado en el equipo ---------------- */
/* E = {osa:{id,nombre,fecha,cols,rows}, edits, reg:{id:{id,tipo,datos,por,act}}, config, sinTabla, bajado} */
var E=leer(KE,null);
function cola(){ return leer(KC,[]); }
function revisarDueno(){ sincronizarS(); var u=S&&S.uid, a=leer(KUID,null);
  if(u&&a&&a!==u){ escribir(KC,[]); escribir(KE,null); E=null; } if(u)escribir(KUID,u); }

function bajar(){
  var R={};
  return Promise.all([
    api('GET','/rest/v1/osa_cargas?actual=eq.true&select=id,nombre,fecha,cargado,hoja,cols&limit=1'),
    todas('/rest/v1/correcciones?select=k,campo,datos'),
    opcional(todas('/rest/v1/formulaciones_registros?select=id,tipo,datos,borrado,por,actualizado')),
    opcional(api('GET','/rest/v1/formulaciones_config?select=datos,por,actualizado&id=eq.1')),
    api('GET','/rest/v1/riegos_general?select=clave,tec:datos->tecnicos,app:datos->tecApp,cols:datos->base->cols,filas:datos->base->rows').catch(function(){ return null; }),
    rpc('tecnicos_lotes_mapa').catch(function(){ return null; }),
    rpc('tecnicos_lotes_listar').catch(function(){ return null; }),
    opcional(todas('/rest/v1/formulaciones_guias?borrado=eq.false&select=id,k,datos,pdf,por,actualizado')),
    api('GET','/rest/v1/cosechas?select=k,datos').catch(function(){ return null; }),
    todas('/rest/v1/ppto27?select=k,valor').catch(function(){ return null; })
  ]).then(function(x){
    /* Cambios de técnico por lote (31-dic-2026): solo los baja el Jefe de zona Norte. Se suman a los ya guardados, porque la base entrega los 200 últimos */
    var ya={}; R.tecAntes=(E&&E.tecAntes||[]).concat((x[6]&&x[6].log||[]).filter(function(l){ return l&&l.antes&&l.antes!==l.despues; }).map(function(l){ return {hda:l.hda,lote:l.lote,antes:l.antes,t:l.t}; }))
      .filter(function(l){ var k=[l.hda,l.lote,l.antes,l.t].join('|'); if(ya[k])return false; return ya[k]=true; });
    /* Lista «Técnicos por lote» del Inventario (2026-12-16): manda sobre Riegos y lo puesto a mano. Sin respuesta: se queda lo último bajado */
    R.tecLista=Array.isArray(x[5])?x[5]:(E&&E.tecLista||null);
    var c=x[0]&&x[0][0];
    /* Guías de Cenicaña (31-dic-2026) y cosechas digitadas (si una plantilla ya se cortó y su TCH preliminar) */
    R.sinGuias=!!(x[7]&&x[7]._sinTabla); R.guias={}; if(Array.isArray(x[7]))x[7].forEach(function(r){ R.guias[r.id]=Object.assign({},r.datos,{id:r.id,k:r.k,pdf:r.pdf,por:r.por,act:r.actualizado}); });
    R.cosechas=E&&E.cosechas||{}; if(Array.isArray(x[8])){ R.cosechas={}; x[8].forEach(function(r){ var d=r.datos||{}; if(d.ti!=='I'&&d.fecha)R.cosechas[r.k]={fecha:d.fecha,ton:d.ton}; }); }
    /* PPTO 2027 del Inventario: solo se lee, como referencia del TCH */
    R.ppto27=E&&E.ppto27||{}; if(Array.isArray(x[9])){ R.ppto27={}; x[9].forEach(function(r){ R.ppto27[r.k]=r.valor; }); }
    R.edits={}; x[1].forEach(function(r){ (R.edits[r.k]=R.edits[r.k]||{})[r.campo]=r.datos; });
    R.sinTabla=!!(x[2]&&x[2]._sinTabla)||!!(x[3]&&x[3]._sinTabla);
    R.reg={}; if(Array.isArray(x[2]))x[2].forEach(function(r){ if(r.borrado)return; R.reg[r.id]={id:r.id,tipo:r.tipo,datos:r.datos||{},por:r.por,act:r.actualizado}; });
    R.config=Array.isArray(x[3])&&x[3][0]?x[3][0].datos:null;
    /* Técnico por suerte desde Riegos (base = Excel, estado = cambios en la app). Sin respuesta: se queda lo último bajado */
    if(Array.isArray(x[4])){ var tb=null, ta=null, hd={}; x[4].forEach(function(r){ if(r.clave==='base'){ tb=r.tec;
        /* Código de hacienda de Riegos → nombre (Riegos tiene sus propios códigos) */
        var cs=r.cols||[], ic=-1, ih=cs.indexOf('Hacienda'); cs.forEach(function(c,i){ if(/^C.digo.*hacienda/i.test(c))ic=i; });
        if(ic>=0&&ih>=0)(r.filas||[]).forEach(function(f){ var c=f&&f[ic]; if(c==null||!f[ih])return; c=String(c).trim(); if(/^\d+$/.test(c))c=('000'+parseInt(c,10)).slice(-3); hd[c]=f[ih]; }); }
      if(r.clave==='estado')ta=r.app; }); R.tecRiegos={base:tb||{},app:ta||{},hdas:hd}; }
    else R.tecRiegos=E&&E.tecRiegos||null;
    /* Sin las tablas en la base: lo digitado se conserva en el equipo */
    if(R.sinTabla&&E&&E.reg)R.reg=E.reg;
    if(R.sinTabla&&E&&E.config)R.config=E.config;
    if(!c){ R.osa=null; return R; }
    if(E&&E.osa&&E.osa.id===c.id&&E.osa.rows&&E.osa.rows.length){ R.osa=E.osa; return R; }
    return todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=i,fila&order=i').then(function(f){
      R.osa={id:c.id,nombre:c.nombre,fecha:c.fecha==null?null:Number(c.fecha),cargado:c.cargado,hoja:c.hoja,cols:c.cols,rows:f.map(function(r){return r.fila;})};
      return R; });
  }).then(function(R2){ R2.bajado=new Date().toISOString(); return R2; });
}
/* Lo pendiente en el equipo manda sobre lo bajado */
function aplicarOp(R,op){
  R.reg=R.reg||{};
  if(op.t==='r'){ if(op.d==null)delete R.reg[op.id]; else R.reg[op.id]={id:op.id,tipo:op.tipo,datos:op.d,por:op.d&&op.d.u,act:op.d&&op.d.t,pend:true}; }
  if(op.t==='c')R.config=op.d; }
function aplicarCola(R){ cola().forEach(function(op){ aplicarOp(R,op); }); return R; }

function subir(){
  var q=cola(), rech=0, p=Promise.resolve();
  if(E&&E.sinTabla)return Promise.resolve(0);
  /* Junta los registros en un solo envío (el último cambio de cada uno manda); borrar = marca borrado */
  var ult={}; q.forEach(function(o){ if(o.t==='r')ult[o.id]=o; });
  var regs=Object.keys(ult).map(function(id){ var o=ult[id]; return o.d==null?{id:id,tipo:o.tipo||'',datos:{},borrado:true}:{id:id,tipo:o.tipo,datos:o.d,borrado:false}; });
  var cfg=q.filter(function(o){return o.t==='c';}).pop();
  for(var i=0;i<regs.length;i+=200)(function(l){ p=p.then(function(){ return api('POST','/rest/v1/formulaciones_registros?on_conflict=id',l,'resolution=merge-duplicates,return=minimal'); }); })(regs.slice(i,i+200));
  if(cfg)p=p.then(function(){ return api('POST','/rest/v1/formulaciones_config?on_conflict=id',[{id:1,datos:cfg.d}],'resolution=merge-duplicates,return=minimal'); });
  return p.then(function(){ var n=q.length; escribir(KC,cola().slice(n)); return rech; },
    function(e){ if(sinRed(e)||e.status===401||e.status>=500)throw e;
      if(sinTabla(e)){ if(E)E.sinTabla=true; throw e; }
      /* Rechazado por la base (sin permiso): se descarta para no trabar la cola */
      var n=q.length; escribir(KC,cola().slice(n)); rech=n; return rech; });
}

var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e,cola().length); }catch(x){} }
function sincronizar(){
  if(!APc||!S)return Promise.resolve();
  if(ocupado){ otraVez=true; return Promise.resolve(); }
  ocupado=true; avisar('sincronizando'); revisarDueno();
  var rech=0;
  return subir().catch(function(e){ if(sinTabla(e))return 0; throw e; }).then(function(r){ rech=r; return bajar(); }).then(function(R){
    ocupado=false; aplicarCola(R); E=R;
    if(!escribir(KE,E)){ var sinOsa=Object.assign({},E,{osa:null}); escribir(KE,sinOsa); }
    avisar(cola().length?(E.sinTabla?'sin tabla':'pendiente'):'al día');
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
setInterval(function(){ if(!document.hidden)sincronizar(); },180000);

/* Guardar (queda en la cola y se sube) */
function encolar(op){ var q=cola(); q.push(op); escribir(KC,q);
  if(E){ aplicarOp(E,op); escribir(KE,E); }
  avisar('pendiente'); programar(500); }
function encolarVarios(l){ var q=cola(); l.forEach(function(op){ q.push(op); if(E)aplicarOp(E,op); }); escribir(KC,q); if(E)escribir(KE,E); avisar('pendiente'); programar(300); }

/* Guía de Cenicaña: necesita señal. Primero sube el PDF al espacio privado y luego la fila; si algo falla no queda guía a medias */
var CUBO='guias-cenicana';
function guardarGuia(id,k,datos,bytes){ var ruta=id+'.pdf';
  return vigente().then(function(){ return fetch(URL_+'/storage/v1/object/'+CUBO+'/'+ruta,{method:'POST',headers:{apikey:LLAVE,Authorization:'Bearer '+S.access_token,'Content-Type':'application/pdf','x-upsert':'true'},body:new Blob([bytes],{type:'application/pdf'})}); })
    .then(function(r){ if(r.ok)return; return r.text().then(function(t){ var j=null; try{ j=JSON.parse(t); }catch(e){} throw error(r.status,j,t); }); })
    .then(function(){ return api('POST','/rest/v1/formulaciones_guias?on_conflict=id',[{id:id,k:k,datos:datos,pdf:ruta,borrado:false}],'resolution=merge-duplicates,return=minimal'); })
    .then(function(){ if(E){ E.guias=E.guias||{}; E.guias[id]=Object.assign({},datos,{id:id,k:k,pdf:ruta,act:new Date().toISOString()}); escribir(KE,E); } }); }
/* Enlace del PDF por 5 minutos */
function verGuia(ruta){ return api('POST','/storage/v1/object/sign/'+CUBO+'/'+ruta,{expiresIn:300}).then(function(j){ return URL_+'/storage/v1'+(j.signedURL||j.signedUrl); }); }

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
guardarRegistro:function(id,tipo,d){ encolar({t:'r',id:id,tipo:tipo,d:d}); },
borrarRegistro:function(id,tipo){ encolar({t:'r',id:id,tipo:tipo,d:null}); },
guardarRegistros:function(l){ encolarVarios(l.map(function(x){ return {t:'r',id:x.id,tipo:x.tipo,d:x.d}; })); },
guardarConfig:function(d){ encolar({t:'c',d:d}); },
  guardarGuia:guardarGuia, verGuia:verGuia,
  olvidar:function(){ escribir(KE,null); escribir(KC,[]); E=null; }
};
})();
