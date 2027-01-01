/* Control labores campo · conexión con la base de datos (Supabase «canalabores», la misma de las demás apps).
   Adaptado de suelos-app/nube.js (apps independientes: no se comparten archivos).
   - Misma sesión del menú de inicio (llave canalabores-nube-sesion).
   - Lee sin cambiar nada: OSA vigente, técnicos por lote y los avances de Labores de campo (labores_datos).
   - Escribe solo en las tablas control_* (supabase/control-esquema.sql).
   - En el equipo todo queda en IndexedDB; lo hecho sin señal sube al volver.
   - Mientras las tablas no existan (o en pruebas con ubicación simulada) lo registrado es «de prueba»: queda solo en este equipo y nunca sube. */
(function(){
"use strict";
var URL_='https://vvepotivptrdkveepagb.supabase.co';
var LLAVE='sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG';
var DOMINIO_CORREO='labores.desarrolloscavi.com';
var KS='canalabores-nube-sesion', KL='canalabores-control-nube-lista', KUID='canalabores-control-uid';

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
function miEstado(){ return Promise.all([rpc('mi_estado'),rpc('control_mi_permiso').catch(function(e){ if(sinTabla(e))return null; throw e; })]).then(function(x){
  var e=x[0]||{}, yo=e.yo||{}; e.control=x[1]||{ve:!!(yo&&yo.activo),edita:!!(yo&&yo.edita),sinTabla:true}; return e; }); }

/* Trae todas las filas (la API entrega de a 1000) */
function todas(ruta){ var out=[]; function pag(o){ return api('GET',ruta+(ruta.indexOf('?')<0?'?':'&')+'limit=1000&offset='+o).then(function(l){ l=l||[]; out=out.concat(l); return l.length===1000?pag(o+1000):out; }); } return pag(0); }
function opcional(p){ return p.catch(function(e){ if(sinTabla(e))return {_sinTabla:true}; throw e; }); }

/* ---------------- Guardado en el equipo (IndexedDB) ---------------- */
/* E = {osa:{id,fecha,suertes:[…]}, tec:{lote:técnico}, labores:{items,eventos,listas,rules}, evals:{id:ev}, prog:{id:p}, reglas, firmas:{id:{uid,nombre,png,cuando}}, usuarios, sinTabla, bajado} */
var E=null, Q=[], bd=null, MEM={};
function abrirBd(){ return new Promise(function(ok){ var p; try{ p=indexedDB.open('canalabores-control',1); }catch(e){ ok(null); return; }
  p.onupgradeneeded=function(){ p.result.createObjectStore('kv'); }; p.onsuccess=function(){ ok(p.result); }; p.onerror=function(){ ok(null); }; }); }
function kvLeer(k){ return new Promise(function(ok){ if(!bd){ ok(MEM[k]); return; } var r=bd.transaction('kv').objectStore('kv').get(k); r.onsuccess=function(){ ok(r.result); }; r.onerror=function(){ ok(undefined); }; }); }
function kvPoner(k,v){ return new Promise(function(ok,ko){ if(!bd){ MEM[k]=v; ok(); return; } var t=bd.transaction('kv','readwrite'); if(v==null)t.objectStore('kv').delete(k); else t.objectStore('kv').put(v,k); t.oncomplete=function(){ ok(); }; t.onerror=t.onabort=function(){ ko(t.error||new Error('No se pudo guardar en el equipo')); }; }); }
var escritura=Promise.resolve();
function guardarE(){ var e=E, q=Q.slice(); escritura=escritura.catch(function(){}).then(function(){ return Promise.all([kvPoner('estado',e),kvPoner('cola',q)]); }); escritura.catch(function(x){ if(APc&&APc.aviso)APc.aviso('No se pudo guardar en este equipo: '+(x&&x.message||x)+'. Libere espacio y no cierre la app.'); }); return escritura; }
function vacio(){ return {osa:null,tec:{},cos:{},labores:{},evals:{},prog:{},reglas:null,firmas:{},sinTabla:false}; }
var lista=abrirBd().then(function(b){ bd=b; return Promise.all([kvLeer('estado'),kvLeer('cola')]); }).then(function(x){ E=x[0]||null; Q=x[1]||[]; if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){}); });
function revisarDueno(){ sincronizarS(); var u=S&&S.uid, a=leer(KUID,null); if(u&&a&&a!==u){ Q=[]; E=null; guardarE(); } if(u)escribir(KUID,u); }
var LOCAL=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

function nCol(s){ return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,''); }
function reducirOsa(cols,rows){ var ix={}; (cols||[]).forEach(function(c,i){ var n=nCol(c); if(ix[n]==null)ix[n]=i; });
  function I(n){ n=nCol(n); return ix[n]==null?null:ix[n]; } function mayor(){ var k=Object.keys(ix).filter(function(n){ return n.indexOf('mayordom')===0; })[0]; return k?ix[k]:null; }
  var c={ing:I('Suerte Ing.'),hda:I('Hda'),sector:I('Sector'),lote:I('Lote'),area:I('Area'),zona:mayor(),za:I('Z. Agro'),variedad:I('Variedad'),cortes:I('Numero Cortes'),corte:I('Fecha Ult. Cosecha'),siembra:I('Fecha Siembra'),tch:I('TCH ant')};
  return (rows||[]).map(function(r){ var o={}; Object.keys(c).forEach(function(k){ o[k]=c[k]==null?null:r[c[k]]; }); return o; }).filter(function(o){ return o.lote!=null&&String(o.lote).trim()!==''; }); }

function bajar(){ var R=vacio(), v=E||vacio();
  return Promise.all([
    api('GET','/rest/v1/osa_cargas?actual=eq.true&select=id,nombre,fecha,cols&limit=1'),
    rpc('tecnicos_lotes_mapa').catch(function(e){ if(sinRed(e)||e.sesionVencida)throw e; return null; }),
    opcional(api('GET','/rest/v1/labores_datos?select=k,datos&k=in.(items,eventos,listas,rules)')),
    opcional(todas('/rest/v1/control_evaluaciones?select=datos&order=id')),
    opcional(todas('/rest/v1/control_puntos?select=evaluacion,n,datos&order=evaluacion,n')),
    opcional(todas('/rest/v1/control_programacion?select=datos&order=id')),
    opcional(api('GET','/rest/v1/control_config?select=datos&id=eq.1')),
    opcional(todas('/rest/v1/control_firmas?select=id,uid,nombre,png,creada&order=id')),
    /* Cosechas preliminares del Inventario, solo lectura: de ahí sale el TCH. Si no se pueden leer, el TCH se escribe a mano. */
    todas('/rest/v1/cosechas?select=k,datos&order=k').catch(function(e){ if(sinRed(e)||e.sesionVencida)throw e; return null; })
  ]).then(function(x){
    R.cos={}; if(x[8])x[8].forEach(function(c){ R.cos[CTM.nLote(String(c.k).split('|').pop())]=c.datos||{}; }); else R.cos=v.cos||{};
    R.sinTabla=x.slice(3,8).some(function(l){ return l&&l._sinTabla; });
    R.tec={}; if(x[1])x[1].forEach(function(t){ R.tec[CTM.nLote(t.lote)]=t.tecnico; }); else R.tec=v.tec;
    if(x[2]&&x[2]._sinTabla)R.labores=v.labores; else (x[2]||[]).forEach(function(d){ R.labores[d.k]=d.datos; });
    if(R.sinTabla){ R.evals=v.evals; R.prog=v.prog; R.reglas=v.reglas; R.firmas=v.firmas; }
    else { var P={}; x[4].forEach(function(p){ (P[p.evaluacion]=P[p.evaluacion]||[]).push(p.datos); });
      x[3].forEach(function(e){ var d=e.datos; d.puntos=P[d.id]||[]; R.evals[d.id]=d; }); x[5].forEach(function(p){ R.prog[p.datos.id]=p.datos; });
      R.reglas=x[6][0]?x[6][0].datos:null; x[7].forEach(function(f){ R.firmas[f.id]={id:f.id,uid:f.uid,nombre:f.nombre,png:f.png,cuando:f.creada}; });
      if(LOCAL){ ['evals','prog','firmas'].forEach(function(k){ Object.keys(v[k]||{}).forEach(function(i){ if(v[k][i].prueba&&!R[k][i])R[k][i]=v[k][i]; }); }); } }
    var c=x[0]&&x[0][0]; if(!c)return R;
    if(v.osa&&v.osa.id===c.id&&v.osa.suertes.length&&'tch' in v.osa.suertes[0]){ R.osa=v.osa; return R; }
    return todas('/rest/v1/osa_filas?carga=eq.'+c.id+'&select=i,fila&order=i').then(function(f){ R.osa={id:c.id,nombre:c.nombre,fecha:c.fecha==null?null:Number(c.fecha),suertes:reducirOsa(c.cols,f.map(function(r){return r.fila;}))}; return R; });
  }).then(function(R2){ R2.bajado=new Date().toISOString(); return R2; }); }
/* Lo pendiente en el equipo manda sobre lo bajado */
function aplicarCola(R){ Q.forEach(function(o){ if(o.t==='ev')R.evals[o.id]=Object.assign({},o.d,{pend:true}); if(o.t==='prog')R.prog[o.id]=o.d; if(o.t==='reglas')R.reglas=o.d; if(o.t==='firma')R.firmas[o.id]=o.d; }); return R; }

/* Fotos: depósito privado «control-fotos» */
function depo(metodo,ruta,cuerpo,cab,sale){ return vigente().then(function(){ return fetch(URL_+'/storage/v1/'+ruta,{method:metodo,headers:Object.assign({apikey:LLAVE,Authorization:'Bearer '+S.access_token},cab||{}),body:cuerpo,cache:'no-store'}); })
  .then(function(r){ if(r.ok)return sale==='blob'?r.blob():r.text(); return r.text().then(function(t){ var j=null; try{ j=JSON.parse(t); }catch(e){} throw error(r.status,j,t); }); }); }
function aBlob(u){ var p=u.split(','), b=atob(p[1]), a=new Uint8Array(b.length); for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i); return new Blob([a],{type:/:(.*?);/.exec(p[0])[1]}); }
function aUrl(b){ return new Promise(function(ok,ko){ var r=new FileReader(); r.onload=function(){ ok(r.result); }; r.onerror=ko; r.readAsDataURL(b); }); }
function subirUna(o){
  if(o.t==='ev'){ var d=Object.assign({},o.d); delete d.pend; return rpc('control_guardar',{p:d}); }
  if(o.t==='prog')return api('POST','/rest/v1/control_programacion?on_conflict=id',[{id:o.id,datos:o.d}],'resolution=merge-duplicates,return=minimal');
  if(o.t==='reglas')return api('POST','/rest/v1/control_config?on_conflict=id',[{id:1,datos:o.d}],'resolution=merge-duplicates,return=minimal');
  if(o.t==='firma')return api('POST','/rest/v1/control_firmas?on_conflict=id',[{id:o.id,nombre:o.d.nombre,png:o.d.png}],'resolution=ignore-duplicates,return=minimal');
  if(o.t==='foto')return kvLeer('foto:'+o.id).then(function(u){ if(!u)return; var b=aBlob(u); return depo('POST','object/control-fotos/'+o.id+'.jpg',b,{'Content-Type':b.type,'x-upsert':'true'}); });
  return Promise.resolve(); }
/* Sube de a uno, en orden. Lo que la base rechaza NO se borra: queda en el equipo y se avisa. */
function subir(){ var rech=0, l=Q.slice(), p=Promise.resolve(); if(E&&E.sinTabla)return Promise.resolve(0);
  l.forEach(function(o){ p=p.then(function(){ return subirUna(o).then(function(){ Q=Q.filter(function(x){return x!==o;}); if(o.t==='ev'&&E&&E.evals[o.id]&&!Q.some(function(x){return x.t==='ev'&&x.id===o.id;}))delete E.evals[o.id].pend; },function(e){ if(sinRed(e)||e.status===401||e.status>=500||sinTabla(e))throw e; rech++; o.rech=e.message; }); }); });
  return p.then(function(){ return rech; }); }

var APc=null, ocupado=false, otraVez=false, temporizador=null, estadoRed='';
function avisar(e){ estadoRed=e; try{ if(APc&&APc.estado)APc.estado(e,Q.length); }catch(x){} }
function sincronizar(){ sincronizarS(); if(!APc||!S)return Promise.resolve(); if(ocupado){ otraVez=true; return Promise.resolve(); }
  ocupado=true; avisar('sincronizando'); var rech=0;
  return lista.then(function(){ revisarDueno(); return subir().catch(function(e){ if(sinTabla(e))return 0; throw e; }); }).then(function(r){ rech=r; return bajar(); }).then(function(R){
    ocupado=false; E=aplicarCola(R); if(E.sinTabla)Q=[]; guardarE(); avisar(E.sinTabla?'sin tabla':Q.length?'pendiente':'al día');
    if(rech&&APc.aviso)APc.aviso((rech===1?'Un registro no se guardó':rech+' registros no se guardaron')+' en la base. Siguen en este equipo.');
    if(APc.cambio)APc.cambio(E); if(otraVez){ otraVez=false; programar(); }
  }).catch(function(e){ ocupado=false; if(e&&e.sesionVencida){ avisar('sesión vencida'); if(APc.sesionVencida)APc.sesionVencida(); return; } avisar(sinRed(e)?'sin señal':'error'); guardarE(); if(!sinRed(e)&&APc.aviso)APc.aviso('No se pudo sincronizar: '+e.message); }); }
function programar(ms){ clearTimeout(temporizador); temporizador=setTimeout(sincronizar,ms==null?1200:ms); }
window.addEventListener('online',function(){ programar(300); });
document.addEventListener('visibilitychange',function(){ if(!document.hidden)programar(800); });
setInterval(function(){ if(!document.hidden)sincronizar(); },300000);

/* Guarda en el equipo y, si se puede, deja en cola para subir */
var CAJA={ev:'evals',prog:'prog',firma:'firmas'};
function poner(t,id,d){ if(!E)E=vacio(); var pr=!!(E.sinTabla||d.prueba); if(pr)d.prueba=true; if(t==='reglas')E.reglas=d; else E[CAJA[t]][id]=d;
  if(!pr){ Q=Q.filter(function(o){return !(o.t===t&&o.id===id);}); if(t==='ev')d.pend=true; Q.push({t:t,id:id,d:d}); avisar('pendiente'); }
  var p=guardarE(); if(!pr)programar(300); return p; }

window.NUBE={
  activa:true, LOCAL:LOCAL, lista:lista, listo:function(){ return lista; },
  haySesion:function(){ sincronizarS(); return !!S; }, sesionUid:function(){ sincronizarS(); return S&&S.uid; },
  entrar:entrar, salir:salir, cambiarClave:cambiarClave, usuariosLogin:usuariosLogin, miEstado:miEstado, listaGuardada:function(){ return leer(KL,[]); }, rpc:rpc, sinRed:sinRed,
  conectar:function(c){ APc=c; }, sincronizar:sincronizar, programar:programar, pendientes:function(){ return Q.length; }, estadoRed:function(){ return estadoRed; }, estado:function(){ return E; },
  guardarEval:function(e){ return poner('ev',e.id,e); }, guardarProg:function(p){ return poner('prog',p.id,p); }, guardarReglas:function(r){ if(E&&E.sinTabla)r.prueba=true; else delete r.prueba; return poner('reglas',1,r); }, guardarFirma:function(f){ return poner('firma',f.id,f); },
  /* Solo en el sitio local: ejemplos inventados. Van directo al equipo, sin pasar por la cola que sube. */
  ponerPruebas:function(l){ if(!LOCAL||!E)return; l.forEach(function(e){ if(e.prueba)E.evals[e.id]=e; }); return guardarE(); },
  quitarPruebas:function(soloEj){ if(!LOCAL||!E)return; Object.keys(E.evals).forEach(function(i){ var e=E.evals[i]; if(e.prueba&&(!soloEj||e.ejemplo))delete E.evals[i]; }); return guardarE(); },
  /* La evaluación a medias vive en el equipo: si se cierra la app, sigue donde iba */
  borrador:function(){ return lista.then(function(){ return kvLeer('borrador:'+(S&&S.uid||'')); }); }, guardarBorrador:function(d){ return kvPoner('borrador:'+(S&&S.uid||''),d); },
  /* Evaluaciones en pausa de este equipo (pueden ser varias) */
  pausadas:function(){ return lista.then(function(){ return kvLeer('pausadas:'+(S&&S.uid||'')); }); }, guardarPausadas:function(l){ return kvPoner('pausadas:'+(S&&S.uid||''),l); },
  guardarFoto:function(id,url,prueba){ return kvPoner('foto:'+id,url).then(function(){ if(prueba||(E&&E.sinTabla))return; Q.push({t:'foto',id:id}); return guardarE(); }); },
  foto:function(id){ return kvLeer('foto:'+id).then(function(u){ return u||depo('GET','object/authenticated/control-fotos/'+id+'.jpg',undefined,null,'blob').then(aUrl); }); }
};
})();
