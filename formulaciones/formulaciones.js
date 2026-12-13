/* Formulaciones CAVI · pantalla (app independiente, creada 2026-12-12). Diseño: DISENO.md. Cálculos: motor.js. Base: nube.js.
   Qué hace: registra las formulaciones de herbicida, abono y paquetes de semilla de siembra por suerte (una o varias), con la
   FECHA DE FORMULACIÓN arriba de cada recomendación, calcula el total de cada insumo a sacar (dosis/ha × área del OSA vigente),
   guarda el historial y descarga cada recomendación como imagen (para WhatsApp) o PDF, con el estilo del reporte de Madurantes. */
(function(){
"use strict";
var M=window.MOTOR, NB=window.NUBE, app=document.getElementById('app');
var MESES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
var MESESL=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
var DIAS=['dom','lun','mar','mié','jue','vie','sáb'], DIASL=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
var TIPOS={herbicida:{t:'Herbicida',pl:'Herbicidas',ayuda:'Mezcla para controlar malezas',col:'#0B5E8A',claro:'#E3F1FA'},
  abono:{t:'Abono',pl:'Abonos',ayuda:'Bultos por hectárea',col:'#8A5A00',claro:'#FDF0D0'},
  siembra:{t:'Siembra',pl:'Siembra',ayuda:'Paquetes de semilla',col:'#13692A',claro:'#E3F4E6'}};
var KU='canalabores-formulaciones-ui', KB='canalabores-formulaciones-borrador';

/* ---------------- Utilidades ---------------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d,max){ if(v==null||v===''||isNaN(v))return '—'; return Number(v).toLocaleString('es-CO',{minimumFractionDigits:d||0,maximumFractionDigits:max==null?(d||0):max}); }
function nfx(v){ return nf(v,0,3); } /* dosis: tal cual se escribió */
function fechaIso(iso){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||''); return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3])):null; }
function fdc(iso){ var d=fechaIso(iso); return d?d.getUTCDate()+' '+MESES[d.getUTCMonth()]+' '+d.getUTCFullYear():'Sin fecha'; }
function fdl(iso){ var d=fechaIso(iso); return d?DIAS[d.getUTCDay()]+' '+fdc(iso):'Sin fecha'; }
function fdLarga(iso){ var d=fechaIso(iso); return d?DIASL[d.getUTCDay()]+' '+fdc(iso):'Sin fecha'; }
function hoyISO(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function ahora(){ var d=new Date(); return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function fechaHora(iso){ if(!iso)return ''; var d=new Date(iso); if(isNaN(d))return ''; var h=d.getHours(), ap=h<12?'a. m.':'p. m.'; h=h%12||12; return d.getDate()+' '+MESES[d.getMonth()]+' '+d.getFullYear()+', '+h+':'+('0'+d.getMinutes()).slice(-2)+' '+ap; }
function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ if(v==null)localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function puede(){ try{ return !!(window.CLAPP&&window.CLAPP.puede&&window.CLAPP.puede('editar')); }catch(e){ return false; } }
function quien(){ var u=window.CLAPP&&window.CLAPP.me&&window.CLAPP.me(); return u?u.nombre:''; }
function clon(o){ return JSON.parse(JSON.stringify(o)); }
function y_(l){ l=l.filter(Boolean); return l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1]; }
function I(n,c){ var P={
  bajar:'<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', nube:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>',
  mas:'<circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>', cerrar:'<path d="M6 6l12 12M18 6L6 18"/>',
  lupa:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  ojo:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', copiar:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  lapiz:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', borrar:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  pdf:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 14h6M9 18h4"/>', img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
  mas2:'<path d="M12 5v14M5 12h14"/>', reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>', alerta:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  compartir:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  herbicida:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M12 17c0-3 2-5 4-6"/>', abono:'<path d="M6 7l2-3h8l2 3v13H6z"/><path d="M6 7h12M10 12h4"/>',
  siembra:'<path d="M12 21V8M12 8c0-3 2-5 5-5 0 3-2 5-5 5zM12 12c0-3-2-5-5-5 0 3 2 5 5 5z"/>', agua:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  ok:'<path d="M5 12l5 5L20 7"/>', atras:'<path d="M15 6l-6 6 6 6"/>', sig:'<path d="M9 6l6 6-6 6"/>'
  }; return '<svg class="i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||'')+'</svg>'; }
var tst=null;
function toast(m,accion,fn){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='toast'; tst.setAttribute('role','status');
  tst.innerHTML='<span>'+esc(m)+'</span>'+(accion?'<button>'+esc(accion)+'</button>':''); document.body.appendChild(tst); var t=tst;
  if(accion)t.querySelector('button').onclick=function(){ t.remove(); fn(); }; setTimeout(function(){ if(t.parentNode)t.remove(); },accion?6500:3500); }
function velo(html,clase,alCerrar){ var v=document.createElement('div'); v.className='velo'+(clase==='centro'?' c':'');
  v.innerHTML='<div class="hoja'+(clase?' '+clase:'')+'" role="dialog">'+html+'</div>'; document.body.appendChild(v);
  v.addEventListener('click',function(ev){ if(ev.target===v||ev.target.closest('[data-cerrar]')){ v.remove(); if(alCerrar)alCerrar(); } }); return v; }
function cab(t,s){ return '<header><div><h2>'+t+'</h2>'+(s?'<div class="ayuda">'+s+'</div>':'')+'</div><button class="x" data-cerrar aria-label="Cerrar">'+I('cerrar')+'</button></header>'; }
function preguntar(tit,txt,si,no,fnSi,fnNo,peligro){ var v=velo('<h2>'+esc(tit)+'</h2>'+(txt?'<p style="margin:0">'+esc(txt)+'</p>':'')+
  '<div class="fila-b" style="justify-content:flex-end"><button class="btn" data-r="no">'+esc(no)+'</button><button class="btn '+(peligro?'malf':'pri')+'" data-r="si">'+esc(si)+'</button></div>','centro');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-r]'); if(!b)return; v.remove(); if(b.getAttribute('data-r')==='si'){ if(fnSi)fnSi(); } else if(fnNo)fnNo(); }); }
function menu(ancla,html,fn){ var m=document.createElement('div'); m.className='menu'; m.innerHTML=html; document.body.appendChild(m);
  var r=ancla.getBoundingClientRect(); m.style.top=Math.min(r.bottom+6,window.innerHeight-m.offsetHeight-8)+'px'; m.style.left=Math.max(8,Math.min(r.right-m.offsetWidth,window.innerWidth-m.offsetWidth-8))+'px';
  function fuera(ev){ if(!m.contains(ev.target)){ m.remove(); document.removeEventListener('click',fuera,true); } }
  setTimeout(function(){ document.addEventListener('click',fuera,true); },0);
  m.addEventListener('click',function(ev){ var b=ev.target.closest('[data-m]'); if(!b)return; m.remove(); document.removeEventListener('click',fuera,true); fn(b.getAttribute('data-m')); }); }

/* ---------------- Estado ---------------- */
var E=null, CFG=M.config(null), SU=[], SUK={}, ABIERTO=false, SEL=null;
var U=Object.assign({tab:'todas',q:'',orden:'recientes'},leer(KU,{}));
function guardarU(){ escribir(KU,{tab:U.tab,q:U.q,orden:U.orden}); }
function recalcular(){ E=NB.estado(); CFG=M.config(E&&E.config); SU=M.suertes(E); SUK={}; SU.forEach(function(s){ SUK[s.k]=s; }); }
function registros(){ var o=E&&E.reg||{}; return Object.keys(o).map(function(id){ var r=o[id]; return {id:id,tipo:r.tipo,d:r.datos||{},pend:!!r.pend,por:r.por,act:r.act}; }).filter(function(r){ return TIPOS[r.tipo]; }); }
function regDe(id){ var r=E&&E.reg&&E.reg[id]; return r?{id:id,tipo:r.tipo,d:r.datos||{},pend:!!r.pend,por:r.por,act:r.act}:null; }
function calc(tipo,d){ return tipo==='herbicida'?M.calcHerbicida(d):tipo==='abono'?M.calcAbono(d,CFG):M.calcSiembra(d,CFG); }
function suertesDe(tipo,d){ if(tipo==='siembra')return (d.filas||[]).map(function(f){ return {hdaCorta:f.finca,lote:f.suerte,tablon:f.tablon,area:f.area,variedad:f.variedad}; }); return d.suertes||[]; }
function lotesTxt(tipo,d){ var l=suertesDe(tipo,d).map(function(s){ return s.lote; }); if(!l.length&&d.lotes)l=d.lotes; var u=[]; l.forEach(function(x){ if(u.indexOf(x)<0)u.push(x); }); return u; }
function nombreDe(r){ var d=r.d; if(d.nombre)return d.nombre; var l=lotesTxt(r.tipo,d); return (r.tipo==='siembra'?'Siembra ':'Fórmula ')+(l.length?y_(l.map(String)):'sin suertes'); }
function metodoTxt(d){ var m=d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual'; return m+(d.metodo==='manual'?' · bomba de espalda':''); }
function comoTxt(r){ var d=r.d;
  if(r.tipo==='herbicida')return (d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' · '+nf(d.agua,0)+' L de agua por ha';
  if(r.tipo==='abono')return '1ra Mecánica'+(d.apl2?' · 2da Manual':'');
  var f=d.filas||[], s={}, b={}; f.forEach(function(x){ s[x.surco]=1; b[x.bandereo]=1; }); var ks=Object.keys(s), kb=Object.keys(b);
  return (ks.length===1?'Surco '+nf(+ks[0],2)+' m':'Surco varía')+' · '+(kb.length===1?'bandereo '+nf(+kb[0],0)+' m':'bandereo varía'); }
function queTxt(r,c){ c=c||calc(r.tipo,r.d);
  if(r.tipo==='siembra')return nf(c.tot.total,0)+' paquetes'+(c.trat&&!c.trat.falta?' · '+c.trat.n+' '+(c.trat.mayor?nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:nf(c.trat.total,0)+' '+c.trat.u):'');
  return (r.d.productos||[]).map(function(p){ return p.n; }).filter(Boolean).join(', '); }
function dondeTxt(r){ var s=suertesDe(r.tipo,r.d), por={}; s.forEach(function(x){ var h=x.hdaCorta||'(sin hacienda)'; (por[h]=por[h]||[]).push(x.lote+(x.tablon?' '+x.tablon:'')); });
  return Object.keys(por).map(function(h){ return h+' '+por[h].join(', '); }).join(' · '); }
function areaTxt(r,c){ c=c||calc(r.tipo,r.d); var n=suertesDe(r.tipo,r.d).length, a=r.tipo==='siembra'?c.tot.area:c.area;
  return n+(n===1?(r.tipo==='siembra'?' lote':' suerte'):(r.tipo==='siembra'?' lotes':' suertes'))+' · '+nf(a,2)+' ha'; }
function totU(v,u,dec){ if(v==null)return '—'; var my=M.mayor(v,u); return nf(v,dec==null?0:dec,dec==null?1:dec)+' '+u+(my&&v>=1000?' ('+nf(my.v,0,2)+' '+my.u+')':''); }
function gradoTxt(g){ g=g||[0,0,0,0]; var s=g.slice(0,3).map(function(x){ return nf(x,0,2); }).join('-'); return s+(g[3]?'-'+nf(g[3],0,2):''); }

/* ---------------- Inicio / historial ---------------- */
function filtrados(){
  var q=M.norm(U.q), l=registros();
  if(U.tab!=='todas')l=l.filter(function(r){ return r.tipo===U.tab; });
  if(q)l=l.filter(function(r){ var d=r.d, t=[nombreDe(r),d.nota,d.formulo].concat(lotesTxt(r.tipo,d)).concat(suertesDe(r.tipo,d).map(function(s){ return [s.hdaCorta,s.suerte,s.variedad].join(' '); }))
    .concat((d.productos||[]).map(function(p){ return p.n; })).concat(d.trat?[d.trat.n]:[]).join(' '); return M.norm(t).indexOf(q)>=0; });
  l.sort(function(a,b){ if(U.orden==='nombre')return nombreDe(a).localeCompare(nombreDe(b),'es',{numeric:true});
    var fa=a.d.fecha||'', fb=b.d.fecha||''; var c=fa<fb?-1:fa>fb?1:0; if(!c)c=String(a.d.t||'')<String(b.d.t||'')?-1:1; return U.orden==='antiguas'?c:-c; });
  return l; }
function render(){
  if(!ABIERTO)return;
  var ed=puede(), who=window.CLAPP&&window.CLAPP.etiqueta?window.CLAPP.etiqueta():'', todos=registros(), l=filtrados(), cuentas={todas:todos.length,herbicida:0,abono:0,siembra:0};
  todos.forEach(function(r){ cuentas[r.tipo]++; });
  var h='<header class="top"><h1>🧪 Formulaciones<small><span class="solo-c">Herbicidas, abonos y semilla · </span>Zona Norte<span class="solo-c">'+(E&&E.osa&&E.osa.fecha?' · OSA '+esc(fdc(M.isoDe(E.osa.fecha))):'')+(who?' · '+esc(who):'')+'</span> · <button class="red" data-a="red" id="red"></button></small></h1>'+
    (ed?'<button class="hb pri solo-desk" data-a="nueva">＋ Nueva</button>':'')+
    '<button class="hb solo-desk" data-a="descargar" title="Elegir fórmulas para la imagen o el PDF">⬇ Descargar</button>'+
    '<button class="hb" data-a="menu" title="Volver al menú de aplicaciones">⎋ Salir</button>'+
    '<button class="hb" data-a="mas" aria-label="Más opciones">☰ Más</button></header>';
  if(NB.prueba)h+='<div class="banda" style="background:#fdecea;border-color:#b3261e">'+I('alerta')+' Copia de prueba: datos simulados, no se guarda nada en la base.</div>';
  if(E&&E.sinTabla)h+='<div class="banda">'+I('alerta')+'<span>La base de datos todavía no tiene las tablas de Formulaciones. Lo que guarde queda <b>solo en este equipo</b> hasta que se creen.</span></div>';
  if(!ed)h+='<div class="banda gris">'+I('ojo')+' Modo consulta: puede ver y descargar las fórmulas. Las crea el jefe de zona.</div>';
  var bor=leer(KB,null); if(ed&&bor&&bor.d)h+='<div class="banda">'+I('lapiz')+'<span style="flex:1">Tiene un borrador de '+esc(TIPOS[bor.tipo]?TIPOS[bor.tipo].t.toLowerCase():'fórmula')+(bor.d.nombre?' «'+esc(bor.d.nombre)+'»':'')+'.</span><button class="btn sec" data-a="borrador">Continuar</button><button class="lnk" data-a="sinborrador">Descartar</button></div>';
  h+='<main class="wrap">';
  if(SEL)h+='<div class="banda" style="margin:0 0 12px;background:var(--verde-claro);border-color:var(--verde)"><b style="flex:1">'+SEL.length+(SEL.length===1?' elegida':' elegidas')+' para el reporte · toque las tarjetas</b><button class="btn" data-a="selno">Cancelar</button><button class="btn" data-a="selpdf"'+(SEL.length?'':' disabled')+'>'+I('pdf')+' PDF</button><button class="btn pri" data-a="selimg"'+(SEL.length?'':' disabled')+'>'+I('img')+' Imagen</button></div>';
  h+='<div class="tabs" role="group" aria-label="Tipo">'+[['todas','Todas'],['herbicida','Herbicidas'],['abono','Abonos'],['siembra','Siembra']].map(function(t){
    return '<button class="'+(t[0]!=='todas'?'tipo-'+t[0]:'')+'" data-tab="'+t[0]+'" aria-pressed="'+(U.tab===t[0])+'">'+(t[0]!=='todas'?I(t[0]):'')+t[1]+' <span>'+cuentas[t[0]]+'</span></button>'; }).join('')+'</div>';
  h+='<div class="busca"><label class="campo-q">'+I('lupa')+'<input id="f-q" type="search" placeholder="Buscar por suerte, hacienda, fórmula o producto" value="'+esc(U.q)+'" aria-label="Buscar">'+(U.q?'<button data-a="qno" aria-label="Borrar búsqueda">'+I('cerrar','s')+'</button>':'')+'</label>'+
    '<select class="sel" id="f-orden" aria-label="Ordenar"><option value="recientes"'+(U.orden==='recientes'?' selected':'')+'>Más recientes</option><option value="antiguas"'+(U.orden==='antiguas'?' selected':'')+'>Más antiguas</option><option value="nombre"'+(U.orden==='nombre'?' selected':'')+'>Por nombre</option></select></div>';
  if(!E){ h+='<div class="vacio card"><b>Cargando formulaciones…</b><span>Si no hay señal, conéctese una vez a internet para bajar el OSA.</span></div>'; }
  else if(!todos.length){ h+='<div class="vacio card">'+I('herbicida')+'<b>Todavía no hay fórmulas</b><span>'+(ed?'Cree la primera con el botón Nueva, o cargue el historial del Excel en ☰ Más.':'El jefe de zona aún no ha guardado fórmulas.')+'</span>'+(ed?'<button class="btn pri" data-a="nueva">'+I('mas2')+' Nueva formulación</button>':'')+'</div>'; }
  else if(!l.length){ h+='<div class="vacio card"><b>Ninguna fórmula'+(U.q?' tiene «'+esc(U.q)+'»':' de este tipo')+'</b>'+(U.q?'<button class="lnk" data-a="qno">Borrar búsqueda</button>':'')+'</div>'; }
  else {
    var t=U.tab==='todas'?'fórmulas':TIPOS[U.tab].pl.toLowerCase(), rec=l.filter(function(r){return r.d.fecha;}).map(function(r){return r.d.fecha;}).sort().pop();
    h+='<p class="cuenta">'+l.length+' '+t+(rec?' · la más reciente formulada el '+fdc(rec):'')+'</p>';
    var mes=null, abierto=false;
    l.forEach(function(r){ var k=U.orden==='nombre'?'':(r.d.fecha?r.d.fecha.slice(0,7):'sin');
      if(k!==mes){ if(abierto)h+='</div>'; mes=k; if(k)h+='<div class="mes-g">'+(k==='sin'?'Sin fecha (tomadas del Excel)':MESESL[+k.slice(5,7)-1]+' '+k.slice(0,4))+'</div>'; h+='<div class="lista">'; abierto=true; }
      h+=tarjeta(r); });
    if(abierto)h+='</div>';
  }
  h+='</main>';
  h+='<nav class="barra-inf">'+(SEL?'<button data-a="selno">'+I('cerrar')+'Cancelar</button><button data-a="selpdf">'+I('pdf')+'PDF ('+SEL.length+')</button><button class="pri" data-a="selimg">'+I('img')+'Imagen ('+SEL.length+')</button>':
    (ed?'<button class="pri" data-a="nueva">'+I('mas2')+'Nueva</button>':'')+'<button data-a="buscar">'+I('lupa')+'Buscar</button><button data-a="descargar">'+I('bajar')+'Descargar</button>')+'</nav>';
  app.innerHTML=h; pintarRed();
}
function tarjeta(r){ var c=calc(r.tipo,r.d), ed=puede(), sel=SEL&&SEL.indexOf(r.id)>=0;
  return '<article class="rc tipo-'+r.tipo+(sel?' sel':'')+'" data-ver="'+esc(r.id)+'">'+
    (SEL?'<input type="checkbox" class="ck-rc" tabindex="-1" aria-label="Elegir para el reporte"'+(sel?' checked':'')+'>':'')+
    '<div class="fecha-f">'+I('cal')+'<div class="tx"><small>Formulada'+(r.pend?' · <span class="pend">'+I('reloj','s')+' Por subir</span>':'')+'</small><b>'+esc(fdl(r.d.fecha))+'</b></div>'+(SEL?'':'<span class="chip-t">'+I(r.tipo,'s')+TIPOS[r.tipo].t.toUpperCase()+'</span>')+'</div>'+
    '<h3>'+esc(nombreDe(r))+'</h3>'+
    '<div class="como">'+I(r.tipo==='herbicida'?'agua':r.tipo,'s')+esc(comoTxt(r))+'</div>'+
    '<div class="donde"><b>'+esc(areaTxt(r,c))+'</b><small>'+esc(dondeTxt(r))+'</small></div>'+
    '<div class="que">'+esc(queTxt(r,c))+'</div>'+
    '<div class="pie-rc"><span class="quien">'+(r.d.origen==='excel'?'Tomada del Excel 2026':'Formuló: '+esc(r.d.formulo||r.por||'—'))+'</span>'+
    (SEL?'':'<button class="ibt" data-ver2="'+esc(r.id)+'" aria-label="Ver">'+I('ojo')+'</button>'+(ed?'<button class="ibt" data-copiar="'+esc(r.id)+'" aria-label="Copiar" title="Copiar como nueva">'+I('copiar')+'</button><button class="ibt" data-opc="'+esc(r.id)+'" aria-label="Más">'+I('mas')+'</button>':'<button class="ibt" data-img="'+esc(r.id)+'" aria-label="Descargar imagen">'+I('bajar')+'</button>'))+'</div></article>'; }
function pintarRed(){ var b=document.getElementById('red'); if(!b)return; var e=NB.estadoRed&&NB.estadoRed(), n=NB.pendientes();
  if(e==='sin señal'){ b.className='red aviso'; b.textContent=n?'Sin señal · '+n:'Sin señal'; }
  else if(e==='sincronizando'){ b.className='red'; b.textContent='Subiendo…'; }
  else if(n){ b.className='red aviso'; b.textContent=n+' por subir'; }
  else { b.className='red'; b.innerHTML=I('nube')+'<span>Guardado</span>'; b.title='Todo guardado en la base'; } }

/* ---------------- Detalle (lo mismo que va en el reporte) ---------------- */
function tablaSuertes(tipo,d){ var s=suertesDe(tipo,d); if(tipo==='siembra')return '';
  return '<div class="tw"><table class="t"><thead><tr><th scope="col">Hacienda</th><th scope="col">Lote</th><th scope="col">Suerte</th><th scope="col">Variedad</th><th scope="col" class="r">Área (ha)</th></tr></thead><tbody>'+
    s.map(function(x){ return '<tr><td>'+esc(x.hdaCorta||'—')+'</td><td><b>'+esc(x.lote)+'</b></td><td>'+esc(x.suerte||'')+'</td><td>'+esc(x.variedad||'')+(x.fuera?' <small class="ayuda">(no está en el OSA vigente)</small>':'')+'</td><td class="r">'+nf(x.area,2)+'</td></tr>'; }).join('')+
    '<tr class="suma"><td colspan="4">Total · '+s.length+(s.length===1?' suerte':' suertes')+'</td><td class="r">'+nf(M.areaDe(s),2)+'</td></tr></tbody></table></div>'; }
function detHTML(r){ var d=r.d, c=calc(r.tipo,d), T=TIPOS[r.tipo], h='';
  h+='<div class="det tipo-'+r.tipo+'"><div class="fecha-f">'+I('cal')+'<div class="tx"><small>Fecha de formulación</small><b>'+esc(fdLarga(d.fecha))+'</b></div><span class="chip-t">'+I(r.tipo,'s')+T.t.toUpperCase()+'</span></div>'+
    '<p class="nom">'+esc(nombreDe(r))+'</p>';
  if(r.tipo==='herbicida'){
    h+='<div class="caja-t">'+I('agua','s')+' '+esc(metodoTxt(d))+' · '+nf(d.agua,0)+' L de agua por ha → '+nf(c.aguaTotal,0)+' L para '+nf(c.area,2)+' ha</div>';
    h+='<h3>Suertes</h3>'+tablaSuertes(r.tipo,d);
    h+='<h3>Productos · total a sacar</h3><div class="tw"><table class="t"><thead><tr><th scope="col">Producto</th><th scope="col" class="r">Dosis/ha</th><th scope="col">Unidad</th><th scope="col" class="r">TOTAL A SACAR</th></tr></thead><tbody>'+
      c.productos.map(function(p){ return '<tr><td><b>'+esc(p.n)+'</b>'+(p.acond?' <small class="ayuda">(acondicionador)</small>':'')+'</td><td class="r">'+nfx(p.dosis)+'</td><td>'+esc(p.u)+'</td><td class="r tot">'+esc(totU(p.total,p.u))+'</td></tr>'; }).join('')+
      '<tr class="agua"><td>Agua</td><td class="r">'+nf(d.agua,0)+'</td><td>L</td><td class="r">'+nf(c.aguaTotal,0)+' L</td></tr></tbody></table></div>';
    if(c.suertes.length>1)h+='<h3>Por suerte</h3><div class="tw"><table class="t"><thead><tr><th>Suerte</th><th class="r">ha</th>'+c.productos.map(function(p){ return '<th class="r">'+esc(p.n)+' ('+esc(p.u)+')</th>'; }).join('')+'</tr></thead><tbody>'+
      c.suertes.map(function(s,i){ return '<tr><td><b>'+esc(s.lote)+'</b> '+esc(s.hdaCorta||'')+'</td><td class="r">'+nf(s.area,2)+'</td>'+c.productos.map(function(p){ return '<td class="r">'+nf(p.por[i],1)+'</td>'; }).join('')+'</tr>'; }).join('')+
      '<tr class="suma"><td>Total</td><td class="r">'+nf(c.area,2)+'</td>'+c.productos.map(function(p){ return '<td class="r">'+nf(p.total,1)+'</td>'; }).join('')+'</tr></tbody></table></div><p class="ayuda">Los totales por suerte están redondeados; el total general se calcula con el área completa.</p>';
  } else if(r.tipo==='abono'){
    h+='<div class="caja-t">'+I('abono','s')+' Aplicaciones: '+esc(comoTxt(r))+' · bultos de '+nf(CFG.bulto,0)+' kg</div>';
    h+='<h3>Suertes</h3>'+tablaSuertes(r.tipo,d);
    [['b1','tot1','1ra Mecánica']].concat(d.apl2?[['b2','tot2','2da Manual']]:[]).forEach(function(a){
      var ps=c.productos.filter(function(p){ return p[a[0]]!=null; });
      h+='<h3>'+a[2]+' · total a sacar</h3><div class="tw"><table class="t"><thead><tr><th>Producto</th><th>Grado</th><th class="r">Bultos/ha</th><th class="r">TOTAL BULTOS</th><th class="r">kg</th></tr></thead><tbody>'+
        ps.map(function(p){ return '<tr><td><b>'+esc(p.n)+'</b></td><td>'+esc(gradoTxt(p.g))+'</td><td class="r">'+nfx(p[a[0]])+'</td><td class="r tot">'+nf(p[a[1]],0)+'</td><td class="r">'+nf(p[a[1]]*CFG.bulto,0)+'</td></tr>'; }).join('')+
        '<tr class="suma"><td colspan="2">Total</td><td class="r">'+nf(a[0]==='b1'?c.bh1:c.bh2,0,2)+'</td><td class="r">'+nf(a[0]==='b1'?c.tot1:c.tot2,0)+'</td><td class="r">'+nf((a[0]==='b1'?c.tot1:c.tot2)*CFG.bulto,0)+'</td></tr></tbody></table></div>'; });
    h+='<h3>Nutrientes por hectárea (kg/ha)</h3><div class="nut">'+['N','P₂O₅','K₂O','S'].map(function(n,i){ return '<div><b>'+nf(c.nut[i],1)+'</b><small>'+n+'</small></div>'; }).join('')+'</div>'+
      '<div class="tw"><table class="t"><thead><tr><th>Producto</th><th class="r">Bultos/ha</th><th class="r">N</th><th class="r">P₂O₅</th><th class="r">K₂O</th><th class="r">S</th></tr></thead><tbody>'+
      c.productos.map(function(p){ return '<tr><td>'+esc(p.n)+' <small class="ayuda">'+esc(gradoTxt(p.g))+'</small></td><td class="r">'+nf(p.bh,0,2)+'</td>'+p.g.map(function(x){ return '<td class="r">'+nf(p.bh*CFG.bulto*x/100,1)+'</td>'; }).join('')+'</tr>'; }).join('')+
      '<tr class="suma"><td>Total por ha</td><td class="r">'+nf(c.bh1+c.bh2,0,2)+'</td>'+c.nut.map(function(x){ return '<td class="r">'+nf(x,1)+'</td>'; }).join('')+'</tr></tbody></table></div><p class="ayuda">Nutriente = bultos × '+nf(CFG.bulto,0)+' kg × grado ÷ 100. N = nitrógeno, P₂O₅ = fósforo, K₂O = potasio, S = azufre.</p>';
    if(c.suertes.length>1)h+='<h3>Por suerte (bultos)</h3><div class="tw"><table class="t"><thead><tr><th>Suerte</th><th class="r">ha</th>'+c.productos.map(function(p){ return '<th class="r">'+esc(p.n)+'</th>'; }).join('')+'</tr></thead><tbody>'+
      c.suertes.map(function(s,i){ return '<tr><td><b>'+esc(s.lote)+'</b> '+esc(s.hdaCorta||'')+'</td><td class="r">'+nf(s.area,2)+'</td>'+c.productos.map(function(p){ var x=p.por[i]; return '<td class="r">'+(x?(x.t1!=null?nf(x.t1,0):'')+(x.t2!=null?' + '+nf(x.t2,0):''):'—')+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>';
  } else {
    h+='<div class="caja-t">'+I('siembra','s')+' '+esc(comoTxt(r))+' · voluntarios '+nf(c.volunt,0,1)+' %</div>';
    h+='<h3>Paquetes de semilla</h3><div class="tw"><table class="t"><thead><tr><th>Finca</th><th>Lote</th><th class="r">Área</th><th>Variedad</th><th>Origen semilla</th><th class="r">Surco</th><th class="r">Bandereo</th><th class="r">Paq/ha</th><th class="r">Paquetes</th><th class="r">Volunt.</th><th class="r">TOTAL</th></tr></thead><tbody>'+
      c.filas.map(function(f){ return '<tr><td>'+esc(f.finca||'')+'</td><td><b>'+esc(f.suerte)+'</b>'+(f.tablon?' '+esc(f.tablon):'')+'</td><td class="r">'+nf(f.area,2)+'</td><td>'+esc(f.variedad||'')+'</td><td>'+esc(f.origen||'—')+'</td><td class="r">'+nf(f.surco,2)+' m</td><td class="r">'+nf(f.bandereo,0)+' m</td><td class="r">'+nf(f.paqHa,1)+'</td><td class="r">'+nf(f.paqSuerte,0)+'</td><td class="r">'+nf(f.volunt,0)+'</td><td class="r tot">'+nf(f.total,0)+'</td></tr>'; }).join('')+
      '<tr class="suma"><td colspan="2">Total</td><td class="r">'+nf(c.tot.area,2)+'</td><td colspan="5"></td><td class="r">'+nf(c.tot.suerte,0)+'</td><td class="r">'+nf(c.tot.volunt,0)+'</td><td class="r">'+nf(c.tot.total,0)+'</td></tr></tbody></table></div>';
    h+='<h3>Tratamiento de semilla</h3>'+(c.trat&&!c.trat.falta?'<div class="trat">Para '+nf(c.tot.total,0)+' paquetes: <b>'+nf(c.trat.total,0,2)+' '+esc(c.trat.u)+' de '+esc(c.trat.n)+'</b>'+(c.trat.mayor?' = <b>'+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u+'</b>':'')+'<br><span class="ayuda">'+nf(c.trat.bombas,1)+' bombas de 20 L · '+nf(c.trat.cant,0,2)+' '+esc(c.trat.u)+' por bomba · una bomba alcanza para '+nf(c.trat.paq,0)+' paquetes</span></div>':'<p class="ayuda">Sin tratamiento de semilla.</p>');
  }
  if(d.nota)h+='<h3>Observaciones</h3><p style="margin:0;white-space:pre-wrap">'+esc(d.nota)+'</p>';
  h+='<div class="firma">'+(d.origen==='excel'?'Tomada del Excel de formulaciones 2026 · área del OSA vigente':'Formuló: <b>'+esc(d.formulo||r.por||'—')+'</b>'+(d.t?' · guardada el '+esc(fechaHora(d.t)):''))+'</div></div>';
  return h; }
function detalle(id){ var r=regDe(id); if(!r)return; var ed=puede();
  var v=velo(cab(esc(TIPOS[r.tipo].t),'')+detHTML(r)+'<div class="acc"><button class="btn pri" data-d="img">'+I('img')+' Descargar imagen</button><button class="btn" data-d="pdf">'+I('pdf')+' PDF</button>'+
    (ed?'<button class="btn" data-d="copiar">'+I('copiar')+' Copiar</button><button class="btn" data-d="editar">'+I('lapiz')+' Editar</button><button class="btn mal" data-d="borrar">'+I('borrar')+' Borrar</button>':'')+'</div>','ancha');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-d]'); if(!b)return; var a=b.getAttribute('data-d');
    if(a==='img'||a==='pdf'){ vistaPrevia([id],a); return; }
    v.remove(); if(a==='copiar')abrirEditor({copiaDe:id}); if(a==='editar')abrirEditor({id:id}); if(a==='borrar')borrar(id); }); }
function borrar(id){ var r=regDe(id); if(!r)return;
  preguntar('¿Borrar la '+nombreDe(r)+'?','Formulada el '+fdc(r.d.fecha)+'. Se quita del historial.','Borrar','Cancelar',function(){
    var copia=clon(r.d); NB.borrarRegistro(id,r.tipo); recalcular(); render();
    toast('Fórmula borrada','Deshacer',function(){ NB.guardarRegistro(id,r.tipo,copia); recalcular(); render(); }); },null,true); }

/* ---------------- Editor paso a paso ---------------- */
var ED=null, edEl=null;
function pasosDe(t){ return t==='siembra'?['Tipo','Suertes','Datos de siembra','Tratamiento','Revisar']:['Tipo','Suertes',t==='abono'?'Aplicaciones':'¿Cómo se aplica?','Productos','Revisar']; }
function dVacio(t){ var d={fecha:hoyISO(),nombre:'',formulo:quien(),nota:'',suertes:[]};
  if(t==='herbicida'){ d.metodo='dron'; d.agua=30; d.productos=[]; }
  if(t==='abono'){ d.apl2=false; d.productos=[]; }
  if(t==='siembra'){ d.filas=[]; d.volunt=CFG.volunt; d.trat=clon(CFG.trat[0]); }
  return d; }
function abrirEditor(o){ o=o||{};
  if(o.borrador){ ED=leer(KB,null); if(!ED){ render(); return; } }
  else if(o.id){ var r=regDe(o.id); if(!r)return; ED={id:o.id,tipo:r.tipo,d:clon(r.d),paso:4,orig:JSON.stringify([r.d.productos,r.d.filas,r.d.trat,r.d.agua,r.d.suertes])}; }
  else if(o.copiaDe){ var c=regDe(o.copiaDe); if(!c)return; var d=clon(c.d); d.fecha=hoyISO(); d.nombre=d.nombre?d.nombre+' (copia)':''; d.formulo=quien(); delete d.t; delete d.u; delete d.origen; delete d.lotes;
    ED={tipo:c.tipo,d:d,paso:1,copia:{nombre:nombreDe(c),fecha:c.d.fecha}}; }
  else ED={tipo:o.tipo||null,d:o.tipo?dVacio(o.tipo):null,paso:0};
  if(!edEl){ edEl=document.createElement('div'); edEl.className='ed'; document.body.appendChild(edEl); enlazarEd(); }
  edEl.hidden=false; document.body.style.overflow='hidden'; renderEd(); }
function cerrarEd(){ if(edEl){ edEl.hidden=true; edEl.innerHTML=''; } document.body.style.overflow=''; ED=null; render(); }
function guardarBorrador(){ if(ED&&ED.d&&!ED.id)escribir(KB,ED); }
function salirEd(){ if(!ED||!ED.d||(ED.paso===0&&!ED.d.nombre)){ escribir(KB,null); cerrarEd(); return; }
  preguntar('¿Salir sin guardar?',ED.id?'Los cambios de esta fórmula se pierden.':'El borrador queda en este equipo para continuarlo después.','Salir sin guardar','Seguir editando',function(){ if(ED.id)escribir(KB,null); else guardarBorrador(); cerrarEd(); }); }
function renderEd(){
  var t=ED.tipo, d=ED.d, P=pasosDe(t||'herbicida'), h='';
  h+='<div class="ed-top"><button class="hb" data-e="salir">'+I('atras')+' <span class="solo-c">Salir</span></button><h1>'+(ED.id?'Editar':'Nueva')+(t?' · '+TIPOS[t].t.toLowerCase():' formulación')+'</h1></div>';
  if(d)h+='<div class="ed-fecha">'+I('cal')+'<span class="tx">Fecha de formulación: <b>'+esc(fdl(d.fecha))+'</b></span><label class="sr" for="e-fecha">Cambiar fecha</label><input type="date" id="e-fecha" value="'+esc(d.fecha||'')+'" max="'+hoyISO()+'"></div>';
  if(ED.copia)h+='<div class="banda" style="background:var(--herb-claro);border-color:var(--herb);margin:10px auto 0;max-width:1192px">'+I('copiar')+'<span>Copia de «'+esc(ED.copia.nombre)+'» (formulada el '+esc(fdc(ED.copia.fecha))+'). La nueva queda con fecha de hoy, '+esc(fdc(hoyISO()))+'.</span></div>';
  h+='<nav class="pasos" aria-label="Pasos">'+P.map(function(n,i){ return '<button data-paso="'+i+'"'+(i===ED.paso?' aria-current="step"':'')+(i<ED.paso?' class="hecho"':'')+(t||i===0?'':' disabled')+'><i>'+(i+1)+'</i><span>'+n+'</span></button>'; }).join('')+'</nav>';
  h+='<div class="ed-cuerpo'+(t?' tipo-'+t:'')+'"><section class="paso">'+pasoHTML()+'</section>'+(t&&d?'<aside class="resumen card">'+resumenHTML()+'</aside>':'')+'</div>';
  var ult=ED.paso===P.length-1;
  h+='<div class="ed-acc">'+(ED.paso>0?'<button class="btn" data-e="atras">'+I('atras')+' Atrás</button>':'')+(ult?(puede()?'<button class="btn pri" data-e="guardar">'+I('ok')+' Guardar formulación</button>':''):(t?'<button class="btn pri" data-e="sig">Siguiente '+I('sig')+'</button>':''))+'</div>';
  h+='<datalist id="dl-prod">'+CFG.productos.filter(function(p){ return p.t===(t==='abono'?'a':'h')&&!p.inactivo; }).map(function(p){ return '<option value="'+esc(p.n)+'">'; }).join('')+'</datalist>';
  var y=edEl.scrollTop; edEl.innerHTML=h; edEl.scrollTop=y; guardarBorrador(); }
function resumenHTML(){ var t=ED.tipo, d=ED.d, c=calc(t,d), h='<h2>Resumen</h2>';
  var rr=function(a,b){ return '<div class="rr"><span>'+a+'</span><b>'+b+'</b></div>'; };
  h+=rr('Formulada',esc(fdc(d.fecha)));
  if(t==='siembra'){ h+=rr('Lotes',(d.filas||[]).length)+rr('Área',nf(c.tot.area,2)+' ha')+rr('Paquetes',nf(c.tot.total,0)); if(c.trat&&!c.trat.falta)h+=rr(esc(c.trat.n),nf(c.trat.total,0,2)+' '+esc(c.trat.u)+(c.trat.mayor?' = '+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:'')); return h; }
  h+=rr('Suertes',(d.suertes||[]).length)+rr('Área',nf(c.area,2)+' ha');
  if(t==='herbicida'){ h+=rr('Agua',(d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' '+nf(d.agua,0)+' L/ha'); c.productos.forEach(function(p){ h+=rr(esc(p.n),esc(totU(p.total,p.u))); }); h+=rr('Agua total',nf(c.aguaTotal,0)+' L'); }
  else { c.productos.forEach(function(p){ h+=rr(esc(p.n),nf(p.total,0)+' bultos'); }); h+=rr('N · P₂O₅ · K₂O · S (kg/ha)',c.nut.map(function(x){ return nf(x,0); }).join(' · ')); }
  return h; }
function pasoHTML(){ var t=ED.tipo, d=ED.d, p=ED.paso;
  if(p===0){ var h='<h2>¿Qué va a formular?</h2><div class="ops">'+Object.keys(TIPOS).map(function(k){ return '<button class="op tipo tipo-'+k+'" data-tipo="'+k+'" aria-pressed="'+(t===k)+'"'+(ED.id&&t!==k?' disabled':'')+'><b>'+I(k)+TIPOS[k].t+'</b><small>'+TIPOS[k].ayuda+'</small></button>'; }).join('')+'</div>';
    if(t)h+='<label class="fl"><span>Nombre de la fórmula</span><input class="in" id="e-nombre" value="'+esc(d.nombre)+'" placeholder="'+(t==='siembra'?'Ej.: Siembra Lucerna 607':'Ej.: Fórmula 247, 264 y 265')+'"><span class="ayuda">Si lo deja vacío se pone solo con los lotes: «'+esc(nombreDe({tipo:t,d:Object.assign({},d,{nombre:''})}))+'».</span></label>'+
      '<label class="fl"><span>Formuló</span><input class="in" id="e-formulo" value="'+esc(d.formulo)+'"></label>'+
      '<label class="fl"><span>Observaciones (opcional)</span><textarea class="in" id="e-nota" placeholder="Ej.: malezas de hoja ancha, altura 20 cm">'+esc(d.nota||'')+'</textarea></label>';
    return h; }
  if(p===1)return selectorHTML();
  if(p===2&&t==='herbicida')return metodoHTML();
  if(p===2&&t==='abono')return '<h2>Aplicaciones</h2><p class="ayuda" style="margin:0">Bultos de '+nf(CFG.bulto,0)+' kg por hectárea.</p><label class="sw"><input type="checkbox" checked disabled> 1ra Mecánica</label><label class="sw"><input type="checkbox" id="e-apl2"'+(d.apl2?' checked':'')+'> 2da Manual</label>';
  if(p===2&&t==='siembra')return siembraHTML();
  if(p===3&&t==='siembra')return tratHTML();
  if(p===3)return productosHTML();
  if(p===4){ var falt=faltantes(), r={id:ED.id,tipo:t,d:d};
    return '<h2>Revisar</h2>'+(falt.length?'<div class="banda" style="margin:0">'+I('alerta')+'<div>'+falt.map(esc).join('<br>')+'</div></div>':'<p class="ayuda" style="margin:0">Así queda la recomendación (y así sale en la imagen y el PDF).</p>')+'<div class="card">'+detHTML(r)+'</div>'; }
  return ''; }
function faltantes(){ var t=ED.tipo, d=ED.d, f=[];
  if(!d.fecha)f.push('Falta la fecha de formulación');
  if(t==='siembra'){ if(!(d.filas||[]).length)f.push('Elija al menos un lote para sembrar'); (d.filas||[]).forEach(function(x){ if(!(M.num(x.area)>0))f.push('Falta el área del lote '+x.suerte); }); return f; }
  if(!(d.suertes||[]).length)f.push('Elija al menos una suerte');
  (d.suertes||[]).forEach(function(s){ if(!(M.num(s.area)>0))f.push('Falta el área de la suerte '+s.lote); });
  var ps=(d.productos||[]).filter(function(x){ return String(x.n||'').trim(); }); if(!ps.length)f.push('Agregue al menos un producto');
  ps.forEach(function(x){ if(t==='herbicida'&&!(M.num(x.dosis)>0))f.push('Falta la dosis de '+x.n); if(t==='abono'&&!(M.num(x.b1)>=0)&&!(d.apl2&&M.num(x.b2)>=0))f.push('Faltan los bultos de '+x.n); });
  if(t==='herbicida'&&!(M.num(d.agua)>0))f.push('Falta el agua por hectárea');
  return f; }

/* Paso 2: suertes del OSA */
var SQ={q:'',hda:''};
function selectorHTML(){ var d=ED.d, t=ED.tipo, elegidas=t==='siembra'?selSiembra():d.suertes, ks={}; elegidas.forEach(function(s){ ks[s.k]=1; });
  var hdas={}; SU.forEach(function(s){ hdas[s.hdaCorta]=(hdas[s.hdaCorta]||0)+1; });
  var q=M.norm(SQ.q), l=SU.filter(function(s){ return (!SQ.hda||s.hdaCorta===SQ.hda)&&(!q||M.norm([s.lote,s.suerte,s.hdaCorta,s.variedad].join(' ')).indexOf(q)>=0); });
  var h='<h2>¿A qué suertes va?</h2><div class="sel-s">';
  if(!SU.length)h+='<div class="banda" style="margin:0">'+I('alerta')+' Todavía no hay un OSA cargado en este equipo (se carga desde la app Inventario). Puede escribir las suertes a mano.</div>';
  else h+='<p class="ayuda" style="margin:0">OSA vigente'+(E.osa.fecha?' del '+esc(fdc(M.isoDe(E.osa.fecha))):'')+' · '+nf(SU.length,0)+' suertes de Zona Norte</p>'+
    '<div class="fila-b"><label class="campo-q" style="flex:1 1 220px">'+I('lupa')+'<input id="s-q" type="search" placeholder="Buscar lote o suerte" value="'+esc(SQ.q)+'"></label>'+
    '<select class="sel" id="s-hda"><option value="">Todas las haciendas</option>'+Object.keys(hdas).sort().map(function(x){ return '<option'+(SQ.hda===x?' selected':'')+'>'+esc(x)+'</option>'; }).join('')+'</select></div>'+
    (SQ.hda?'<button class="lnk" data-e="todashda">Marcar todas las de '+esc(SQ.hda)+' ('+l.length+')</button>':'')+
    '<div class="lst">'+(l.length?l.slice(0,300).map(function(s){ var on=!!ks[s.k]; return '<label class="s'+(on?' on':'')+'"><input type="checkbox" data-sk="'+esc(s.k)+'"'+(on?' checked':'')+'><span><b>Lote '+esc(s.lote)+(s.suerte?' · Suerte '+esc(s.suerte):'')+'</b><small>'+esc(s.hdaCorta)+' · '+nf(s.area,2)+' ha · '+esc(s.variedad||'')+'</small></span></label>'; }).join('')+(l.length>300?'<p class="ayuda" style="padding:8px">Hay '+l.length+' suertes: busque para ver menos.</p>':''):'<p class="ayuda" style="padding:12px">Ninguna suerte con «'+esc(SQ.q)+'».</p>')+'</div>';
  h+='<div class="suma-s"><span>'+elegidas.length+(elegidas.length===1?' suerte':' suertes')+' · '+nf(M.areaDe(elegidas),2)+' ha</span></div>';
  if(t!=='siembra'&&elegidas.length)h+='<div class="elegidas">'+elegidas.map(function(s,i){ var o=SUK[s.k];
    return '<div class="eleg"><span><b>Lote '+esc(s.lote)+' · '+esc(s.hdaCorta||'')+'</b><small>'+(o&&Math.abs(o.area-M.num(s.area))>0.001?'OSA: '+nf(o.area,2)+' ha · <button class="lnk" data-e="areaosa" data-i="'+i+'">Usar la del OSA</button>':(s.fuera?'No está en el OSA vigente':'Área a aplicar'))+'</small></span><input class="in num" inputmode="decimal" data-sarea="'+i+'" value="'+esc(s.area==null?'':String(s.area).replace('.',','))+'" aria-label="Área a aplicar en ha"><button class="ibt" data-e="squitar" data-i="'+i+'" aria-label="Quitar">'+I('cerrar')+'</button></div>'; }).join('')+'</div>';
  h+='<button class="btn" data-e="amano">'+I('mas2')+' Escribir una suerte a mano</button></div>';
  return h; }
function selSiembra(){ var v={}, out=[]; (ED.d.filas||[]).forEach(function(f){ if(!v[f.k]){ v[f.k]=1; out.push({k:f.k,lote:f.suerte,hdaCorta:f.finca,area:f.area}); } }); return out; }
function sDe(o){ return {k:o.k,hda:o.hda,hdaCorta:o.hdaCorta,lote:o.lote,suerte:o.suerte,variedad:o.variedad,area:o.area}; }
function filaDe(s){ var u=(ED.d.filas||[]).slice(-1)[0]; return {k:s.k,finca:s.hdaCorta,suerte:s.lote,tablon:'',area:s.area,variedad:s.variedad||'',origen:u?u.origen:'',surco:u?u.surco:1.65,bandereo:u?u.bandereo:10}; }
function marcar(k,si){ var d=ED.d, o=SUK[k]; if(!o)return;
  if(ED.tipo==='siembra'){ d.filas=d.filas||[]; if(si){ if(!d.filas.some(function(f){return f.k===k;}))d.filas.push(filaDe(o)); } else d.filas=d.filas.filter(function(f){ return f.k!==k; }); return; }
  if(si){ if(!d.suertes.some(function(s){return s.k===k;}))d.suertes.push(sDe(o)); } else d.suertes=d.suertes.filter(function(s){ return s.k!==k; }); }
function aMano(){ var v=velo(cab('Suerte escrita a mano','Para una suerte que no está en el OSA vigente')+
  '<label class="fl"><span>Hacienda</span><input class="in" id="m-h"></label><label class="fl"><span>Lote</span><input class="in" id="m-l"></label><label class="fl"><span>Área (ha)</span><input class="in num" id="m-a" inputmode="decimal"></label><label class="fl"><span>Variedad (opcional)</span><input class="in" id="m-v"></label>'+
  '<p class="err" id="m-e"></p><div class="fila-b" style="justify-content:flex-end"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" id="m-ok">Agregar</button></div>','centro');
  v.querySelector('#m-ok').onclick=function(){ var g=function(i){ return v.querySelector('#'+i).value.trim(); }, a=M.num(g('m-a'));
    if(!g('m-l')||!(a>0)){ v.querySelector('#m-e').textContent='Escriba el lote y un área mayor que 0.'; return; }
    var s={k:'man-'+M.nuevoId(),hda:g('m-h'),hdaCorta:g('m-h'),lote:M.nlote(g('m-l')),area:M.red(a,2),variedad:g('m-v'),manual:true};
    if(ED.tipo==='siembra')ED.d.filas.push(filaDe(s)); else ED.d.suertes.push(s); v.remove(); renderEd(); }; }

/* Paso 3 herbicida: método y agua */
function metodoHTML(){ var d=ED.d, c=calc('herbicida',d), otro=!(d.metodo==='manual'&&d.agua==200)&&!(d.metodo==='dron'&&(d.agua==30||d.agua==40));
  var op=function(m,a,tit,sub){ var on=!otro&&d.metodo===m&&d.agua==a; return '<button class="op" data-met="'+m+'" data-agua="'+a+'" aria-pressed="'+on+'"><b>'+tit+'</b><small>'+sub+'</small></button>'; };
  var h='<h2>¿Cómo se va a aplicar?</h2><div class="ops">'+op('manual',200,'Manual · bomba de espalda','200 L de agua por ha')+op('dron',30,'Dron','30 L de agua por ha')+op('dron',40,'Dron','40 L de agua por ha')+
    '<button class="op" data-met="otro" aria-pressed="'+otro+'"><b>Otro volumen</b><small>Manual, dron o tractor con otro volumen de agua</small></button></div>';
  if(otro||ED.otro)h+='<div class="fila-b"><div class="seg" role="group" aria-label="Método">'+[['manual','Manual'],['dron','Dron'],['tractor','Tractor']].map(function(m){ return '<button data-met2="'+m[0]+'" aria-pressed="'+(d.metodo===m[0])+'">'+m[1]+'</button>'; }).join('')+'</div>'+
    '<label class="fl" style="flex:0 0 200px"><span>Litros de agua por ha</span><input class="in num" id="e-agua" inputmode="decimal" value="'+esc(d.agua==null?'':d.agua)+'"></label></div>';
  h+='<div class="caja-t">'+esc(metodoTxt(d))+' · '+nf(d.agua,0)+' L/ha → '+nf(c.aguaTotal,0)+' L de agua para '+nf(c.area,2)+' ha</div><p class="ayuda" style="margin:0">El acondicionador de agua (Trionex) se ajusta solo a este volumen: '+CFG.acond.map(function(a){ return nf(a.agua,0)+' L → '+nf(a.dosis,0)+' cc/ha'; }).join(' · ')+'.</p>';
  return h; }
function ponerAgua(m,a){ var d=ED.d, antes=M.acondPara(CFG,d.agua); d.metodo=m; d.agua=a; var sug=M.acondPara(CFG,a);
  (d.productos||[]).forEach(function(p){ if(!p.acond||sug==null)return;
    if(p.dosis==null||M.num(p.dosis)===antes||M.num(p.dosis)===M.num(p.sug)){ p.dosis=sug; p.sug=sug; }
    else { var pp=p; toast('Cambió el agua a '+nf(a,0)+' L/ha. ¿Poner '+pp.n+' en '+nf(sug,0)+' cc/ha?','Sí, cambiar',function(){ pp.dosis=sug; pp.sug=sug; renderEd(); }); } }); }

/* Paso 4: productos */
function productosHTML(){ var t=ED.tipo, d=ED.d, c=calc(t,d);
  if(t==='herbicida'){ if(!ED.acondPuesto&&!(d.productos||[]).some(function(p){return p.acond;})){ var a=CFG.productos.filter(function(p){ return p.acond&&!p.inactivo; })[0], sug=M.acondPara(CFG,d.agua);
      if(a&&sug!=null)d.productos.push({n:a.n,dosis:sug,u:a.u||'cc',acond:true,sug:sug}); } ED.acondPuesto=true;
    if(!d.productos.length)d.productos.push({n:'',dosis:null,u:'L'});
    return '<h2>Productos y dosis por hectárea</h2><div class="caja-t">'+esc(metodoTxt(d))+' · '+nf(d.agua,0)+' L de agua por ha · '+nf(c.area,2)+' ha</div><div class="prods">'+d.productos.map(function(p,i){ var cp=c.productos.filter(function(x){ return x.n===p.n; })[0];
      return '<div class="pr"><input class="in pn" list="dl-prod" data-pn="'+i+'" value="'+esc(p.n)+'" placeholder="Producto" aria-label="Producto"><input class="in num" inputmode="decimal" data-pd="'+i+'" value="'+esc(p.dosis==null?'':String(p.dosis).replace('.',','))+'" placeholder="Dosis/ha" aria-label="Dosis por ha">'+
        '<div class="seg" role="group" aria-label="Unidad">'+M.UNIDADES.map(function(u){ return '<button data-pu="'+i+'" data-u="'+u+'" aria-pressed="'+(p.u===u)+'">'+u+'</button>'; }).join('')+'</div>'+
        '<div class="tot">'+(cp&&cp.total!=null?esc(totU(cp.total,p.u)):'—')+'<small>total a sacar</small></div><button class="ibt" data-e="pquitar" data-i="'+i+'" aria-label="Quitar producto">'+I('cerrar')+'</button>'+
        (p.acond?'<div class="ins">'+(p.sug!=null&&M.num(p.dosis)!==M.num(p.sug)?'<span class="badge paja">Cambiado a mano · sugerido '+nf(p.sug,0)+' cc</span><button class="lnk" data-e="usarsug" data-i="'+i+'">Usar sugerido</button>':'<span class="badge">Acondicionador sugerido para '+esc(d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' '+nf(d.agua,0)+' L</span>')+'</div>':'')+'</div>'; }).join('')+'</div>'+
      '<button class="btn sec ancho" data-e="pmas">'+I('mas2')+' Agregar producto</button>'; }
  if(!d.productos.length)d.productos.push({n:'',g:[0,0,0,0],b1:null,b2:null});
  var fila=function(p,i){ var cp=c.productos.filter(function(x){ return x.n===p.n; })[0], cat=M.producto(CFG,p.n), dif=cat&&cat.g&&gradoTxt(cat.g)!==gradoTxt(p.g);
    return '<div class="pr pra"><input class="in pn" list="dl-prod" data-pn="'+i+'" value="'+esc(p.n)+'" placeholder="Producto" aria-label="Producto">'+
      '<button class="grado" data-e="grado" data-i="'+i+'" title="Grado N-P₂O₅-K₂O-S">'+esc(gradoTxt(p.g))+' ✎</button>'+
      '<input class="in num" inputmode="decimal" data-pb1="'+i+'" value="'+esc(p.b1==null?'':String(p.b1).replace('.',','))+'" placeholder="1ra" aria-label="Bultos por ha 1ra Mecánica">'+
      (d.apl2?'<input class="in num" inputmode="decimal" data-pb2="'+i+'" value="'+esc(p.b2==null?'':String(p.b2).replace('.',','))+'" placeholder="2da" aria-label="Bultos por ha 2da Manual">':'<span></span>')+
      '<div class="tot">'+(cp?nf(cp.total,0)+' bultos':'—')+'<small>'+(cp&&d.apl2?nf(cp.tot1,0)+' + '+nf(cp.tot2,0):'total a sacar')+'</small></div><button class="ibt" data-e="pquitar" data-i="'+i+'" aria-label="Quitar producto">'+I('cerrar')+'</button>'+
      (dif?'<div class="ins"><span class="badge paja">Grado cambiado: '+esc(gradoTxt(p.g))+' (catálogo '+esc(gradoTxt(cat.g))+')</span></div>':'')+'</div>'; };
  return '<h2>Productos · bultos por hectárea</h2><p class="ayuda" style="margin:0">Columnas: producto · grado · bultos/ha 1ra Mecánica'+(d.apl2?' · bultos/ha 2da Manual':'')+' · total.</p><div class="apl"><h3>'+(d.apl2?'1ra Mecánica y 2da Manual':'1ra Mecánica')+'</h3><div class="prods">'+d.productos.map(fila).join('')+'</div></div>'+
    '<button class="btn sec ancho" data-e="pmas">'+I('mas2')+' Agregar producto</button>'+
    '<div class="nut">'+['N','P₂O₅','K₂O','S'].map(function(n,i){ return '<div><b>'+nf(c.nut[i],1)+'</b><small>'+n+' kg/ha</small></div>'; }).join('')+'</div>'; }
function confirmarGrado(i,nuevo){ var p=ED.d.productos[i]; if(!p)return; var cat=M.producto(CFG,p.n); if(nuevo&&cat&&cat.g)p.g=cat.g.slice();
  var sin=!(p.g||[]).some(function(x){ return x>0; }), editar=!cat||nuevo===false;
  var v=velo('',' centro'), pintar=function(ed){ v.querySelector('.hoja').innerHTML='<h2>'+(sin&&!ed?'¿'+esc(p.n)+' no tiene grado N-P-K?':'¿Este es el grado de '+esc(p.n||'este producto')+'?')+'</h2>'+
    '<div class="nut">'+['N','P₂O₅','K₂O','S'].map(function(n,k){ return '<div>'+(ed?'<input class="in num" data-g="'+k+'" inputmode="decimal" value="'+esc(String((p.g||[])[k]||0).replace('.',','))+'" aria-label="'+n+'">':'<b>'+nf((p.g||[])[k]||0,0,2)+'</b>')+'<small>'+n+'</small></div>'; }).join('')+'</div>'+
    '<p class="ayuda" style="margin:0">N = nitrógeno · P₂O₅ = fósforo · K₂O = potasio · S = azufre (el 4.º número, como en SAM 21-0-0-24).</p>'+
    (ed?'<label class="sw"><input type="checkbox" id="g-cat"> Guardar este grado en el catálogo</label><button class="btn pri ancho" data-g2="listo">Listo</button>':
      '<button class="btn pri ancho" data-g2="si">'+(sin?'Sí, está bien':'Sí, es '+esc(gradoTxt(p.g)))+'</button><button class="btn ancho" data-g2="cambiar">'+(sin?'Ponerle grado':'Cambiar grado')+'</button>'); };
  v.querySelector('.hoja').className='hoja centro'; v.className='velo c'; pintar(editar);
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-g2]'); if(!b)return; var a=b.getAttribute('data-g2');
    if(a==='si'){ v.remove(); renderEd(); return; }
    if(a==='cambiar'){ pintar(true); return; }
    if(a==='listo'){ p.g=[0,1,2,3].map(function(k){ var n=M.num(v.querySelector('[data-g="'+k+'"]').value); return isNaN(n)?0:n; });
      if(v.querySelector('#g-cat').checked&&puede()){ var cfg=M.config(E&&E.config), l=cfg.productos.slice(), j=-1; l.forEach(function(x,ix){ if(M.norm(x.n)===M.norm(p.n))j=ix; });
        if(j>=0)l[j]=Object.assign({},l[j],{g:p.g.slice()}); else l.push({n:p.n,t:'a',g:p.g.slice()}); cfg.productos=l; NB.guardarConfig(cfg); recalcular(); toast('Grado guardado en el catálogo'); }
      v.remove(); renderEd(); } }); }

/* Paso 3 siembra: datos por lote */
function opt(l,v,fmt){ return l.map(function(x){ return '<option value="'+x+'"'+(M.num(v)===x?' selected':'')+'>'+fmt(x)+'</option>'; }).join(''); }
function siembraHTML(){ var d=ED.d, c=calc('siembra',d);
  if(!d.filas.length)return '<h2>Datos de la siembra</h2><p>Primero elija en el paso 2 los lotes que se van a sembrar.</p>';
  var vars={}; SU.forEach(function(s){ if(s.variedad)vars[s.variedad]=1; });
  var h='<h2>Datos de la siembra</h2><datalist id="dl-var">'+Object.keys(vars).sort().map(function(v){ return '<option value="'+esc(v)+'">'; }).join('')+'</datalist>';
  h+=d.filas.map(function(f,i){ var cf=c.filas[i];
    return '<div class="sb"><div class="fila-b" style="justify-content:space-between"><b style="font-size:18px">'+esc(f.finca||'')+' · Lote '+esc(f.suerte)+(f.tablon?' · '+esc(f.tablon):'')+'</b><span><button class="lnk" data-e="tablon" data-i="'+i+'">Dividir en tablones</button>'+(d.filas.length>1?'<button class="ibt" data-e="fquitar" data-i="'+i+'" aria-label="Quitar">'+I('cerrar')+'</button>':'')+'</span></div><div class="g">'+
      (f.tablon!=null&&f.tablon!==''?'<label class="fl"><span>Tablón</span><input class="in" data-f="tablon" data-i="'+i+'" value="'+esc(f.tablon)+'"></label>':'')+
      '<label class="fl"><span>Área (ha)</span><input class="in num" inputmode="decimal" data-f="area" data-i="'+i+'" value="'+esc(f.area==null?'':String(f.area).replace('.',','))+'"></label>'+
      '<label class="fl"><span>Variedad</span><input class="in" list="dl-var" data-f="variedad" data-i="'+i+'" value="'+esc(f.variedad||'')+'"></label>'+
      '<label class="fl"><span>Origen de la semilla</span><input class="in" data-f="origen" data-i="'+i+'" value="'+esc(f.origen||'')+'" placeholder="Ej.: 316 Media Luna"></label>'+
      '<label class="fl"><span>Distancia entre surcos</span><select class="in" data-f="surco" data-i="'+i+'">'+opt([1.65,1.75],f.surco,function(x){ return nf(x,2)+' m'; })+'</select></label>'+
      '<label class="fl"><span>Bandereo</span><select class="in" data-f="bandereo" data-i="'+i+'">'+opt([9,10],f.bandereo,function(x){ return x+' m'; })+'</select></label></div>'+
      '<div class="calc">'+nf(cf.paqHa,1)+' paquetes/ha × '+nf(f.area,2)+' ha = '+nf(cf.paqSuerte,0)+' + '+nf(c.volunt,0,1)+' % voluntarios '+nf(cf.volunt,0)+' = <b>'+nf(cf.total,0)+' paquetes</b></div></div>'; }).join('');
  h+=(d.filas.length>1?'<button class="btn" data-e="copiatodas">Copiar surco, bandereo y origen del primero a todos</button>':'')+
    '<label class="fl" style="max-width:240px"><span>Voluntarios (%)</span><input class="in num" id="e-volunt" inputmode="decimal" value="'+esc(String(d.volunt==null?CFG.volunt:d.volunt).replace('.',','))+'"></label>'+
    '<div class="suma-s"><span>Total: '+nf(c.tot.area,2)+' ha · '+nf(c.tot.total,0)+' paquetes</span></div>';
  return h; }
function tratHTML(){ var d=ED.d, c=calc('siembra',d), t=d.trat, esCat=t&&CFG.trat.some(function(x){ return M.norm(x.n)===M.norm(t.n); }), otro=t&&(!esCat||ED.tratOtro);
  var h='<h2>¿Con qué va a tratar la semilla?</h2><div class="ops">'+CFG.trat.map(function(x,i){ return '<button class="op" data-trat="'+i+'" aria-pressed="'+(!!t&&!otro&&M.norm(t.n)===M.norm(x.n))+'"><b>'+esc(x.n)+'</b><small>'+nf(x.cant,0,2)+' '+esc(x.u)+' en bomba de 20 L para '+nf(x.paq,0)+' paquetes</small></button>'; }).join('')+
    '<button class="op" data-trat="otro" aria-pressed="'+!!otro+'"><b>Otro producto</b><small>Escriba el nombre y la dosis</small></button></div><button class="lnk" data-trat="no">'+(t?'Sin tratamiento':'✓ Sin tratamiento')+'</button>';
  if(otro)h+='<div class="sb"><div class="g"><label class="fl"><span>Nombre del producto</span><input class="in" data-t="n" value="'+esc(t.n)+'"></label>'+
    '<label class="fl"><span>Cantidad por bomba de 20 L</span><input class="in num" inputmode="decimal" data-t="cant" value="'+esc(t.cant==null?'':String(t.cant).replace('.',','))+'"></label>'+
    '<label class="fl"><span>Unidad</span><select class="in" data-t="u">'+['g','kg','cc','L'].map(function(u){ return '<option'+(t.u===u?' selected':'')+'>'+u+'</option>'; }).join('')+'</select></label>'+
    '<label class="fl"><span>Paquetes que alcanza una bomba</span><input class="in num" inputmode="decimal" data-t="paq" value="'+esc(t.paq==null?'':t.paq)+'"></label></div></div>';
  if(c.trat&&!c.trat.falta)h+='<div class="trat">Para '+nf(c.tot.total,0)+' paquetes: <b>'+nf(c.trat.total,0,2)+' '+esc(c.trat.u)+' de '+esc(c.trat.n)+'</b>'+(c.trat.mayor?' = <b>'+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u+'</b>':'')+'<br><span class="ayuda">'+nf(c.trat.bombas,1)+' bombas de 20 L</span></div>';
  else if(t)h+='<p class="err">Escriba la cantidad por bomba y los paquetes que alcanza una bomba.</p>';
  return h; }

function irPaso(p){ var t=ED.tipo; if(!t)return; ED.paso=Math.max(0,Math.min(pasosDe(t).length-1,p)); renderEd(); edEl.scrollTop=0; }
function guardarEd(){ var f=faltantes(); if(f.length){ toast(f[0]); return; }
  var d=ED.d, t=ED.tipo; d.productos&&(d.productos=d.productos.filter(function(p){ return String(p.n||'').trim(); }));
  if(t==='siembra')delete d.suertes;
  var fin=function(){ var id=ED.id||M.nuevoId(); d.t=new Date().toISOString(); d.u=quien(); NB.guardarRegistro(id,t,clon(d)); escribir(KB,null); recalcular(); var nuevo=!ED.id; cerrarEd();
    var v=velo('<div style="text-align:center;display:grid;gap:10px;justify-items:center"><span style="color:var(--ok)">'+I('ok')+'</span><h2>Formulación guardada</h2><p style="margin:0">'+esc(nombreDe({tipo:t,d:d}))+' · formulada el '+esc(fdc(d.fecha))+'</p>'+
      '<button class="btn pri ancho" data-s="img">'+I('img')+' Descargar imagen para WhatsApp</button><button class="btn ancho" data-s="ver">Ver en el historial</button></div>','centro');
    v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-s]'); if(!b)return; v.remove(); if(b.getAttribute('data-s')==='img')vistaPrevia([id],'img'); else { U.tab=t; U.q=''; render(); } }); };
  var ahoraK=JSON.stringify([d.productos,d.filas,d.trat,d.agua,d.suertes]);
  if(ED.id&&ED.orig!==ahoraK&&d.fecha!==hoyISO())preguntar('¿Actualizar la fecha de formulación a hoy?','Cambió productos, dosis o suertes. La fecha guardada es '+fdc(d.fecha)+'.','Sí, poner hoy','Dejar '+fdc(d.fecha),function(){ d.fecha=hoyISO(); fin(); },fin);
  else fin(); }
function num0(v){ var n=M.num(v); return isNaN(n)?null:n; }
function enlazarEd(){
  edEl.addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b||b.disabled||!ED)return; var d=ED.d, i=+b.getAttribute('data-i'), e=b.getAttribute('data-e');
    if(b.hasAttribute('data-tipo')){ var t=b.getAttribute('data-tipo'); if(ED.tipo!==t){ var viejo=ED.d; ED.tipo=t; ED.d=dVacio(t); if(viejo){ ED.d.fecha=viejo.fecha; ED.d.nombre=viejo.nombre; ED.d.nota=viejo.nota; ED.d.formulo=viejo.formulo; } } irPaso(1); return; }
    if(b.hasAttribute('data-paso')){ irPaso(+b.getAttribute('data-paso')); return; }
    if(b.hasAttribute('data-met')){ var m=b.getAttribute('data-met'); if(m==='otro'){ ED.otro=true; if(d.metodo==='manual'&&d.agua==200||d.metodo==='dron'&&(d.agua==30||d.agua==40))ponerAgua(d.metodo,25); } else { ED.otro=false; ponerAgua(m,+b.getAttribute('data-agua')); } renderEd(); return; }
    if(b.hasAttribute('data-met2')){ d.metodo=b.getAttribute('data-met2'); renderEd(); return; }
    if(b.hasAttribute('data-pu')){ d.productos[+b.getAttribute('data-pu')].u=b.getAttribute('data-u'); renderEd(); return; }
    if(b.hasAttribute('data-trat')){ var k=b.getAttribute('data-trat'); if(k==='no'){ d.trat=null; ED.tratOtro=false; } else if(k==='otro'){ ED.tratOtro=true; d.trat={n:'',cant:null,u:'g',paq:null}; } else { ED.tratOtro=false; d.trat=clon(CFG.trat[+k]); } renderEd(); return; }
    if(e==='salir'){ salirEd(); return; } if(e==='sig'){ irPaso(ED.paso+1); return; } if(e==='atras'){ irPaso(ED.paso-1); return; } if(e==='guardar'){ guardarEd(); return; }
    if(e==='todashda'){ SU.filter(function(s){ return s.hdaCorta===SQ.hda; }).forEach(function(s){ marcar(s.k,true); }); renderEd(); return; }
    if(e==='squitar'){ d.suertes.splice(i,1); renderEd(); return; }
    if(e==='areaosa'){ var s=d.suertes[i], o=SUK[s.k]; if(o)s.area=o.area; renderEd(); return; }
    if(e==='amano'){ aMano(); return; }
    if(e==='pmas'){ d.productos.push(ED.tipo==='abono'?{n:'',g:[0,0,0,0],b1:null,b2:null}:{n:'',dosis:null,u:'L'}); renderEd(); var x=edEl.querySelectorAll('[data-pn]'); if(x.length)x[x.length-1].focus(); return; }
    if(e==='pquitar'){ var q=d.productos.splice(i,1)[0]; renderEd(); if(q&&q.n)toast(q.n+' quitado','Deshacer',function(){ d.productos.splice(i,0,q); renderEd(); }); return; }
    if(e==='usarsug'){ d.productos[i].dosis=d.productos[i].sug; renderEd(); return; }
    if(e==='grado'){ confirmarGrado(i,false); return; }
    if(e==='tablon'){ var f=d.filas[i], a=M.num(f.area), n=d.filas.filter(function(x){ return x.k===f.k; }).length;
      if(!f.tablon)f.tablon='Tablón 1'; var nf_=Object.assign({},f,{tablon:'Tablón '+(n+1),area:isNaN(a)?null:M.red(a/2,2)}); if(!isNaN(a))f.area=M.red(a-nf_.area,2); d.filas.splice(i+1,0,nf_);
      var o=SUK[f.k]; if(o){ var sum=M.areaDe(d.filas.filter(function(x){ return x.k===f.k; })); if(Math.abs(sum-o.area)>0.01)toast('Los tablones suman '+nf(sum,2)+' ha; el OSA dice '+nf(o.area,2)+' ha.'); } renderEd(); return; }
    if(e==='fquitar'){ d.filas.splice(i,1); renderEd(); return; }
    if(e==='copiatodas'){ var p0=d.filas[0]; d.filas.forEach(function(f){ f.surco=p0.surco; f.bandereo=p0.bandereo; f.origen=p0.origen; }); renderEd(); return; }
  });
  edEl.addEventListener('change',function(ev){ var x=ev.target; if(!ED)return; var d=ED.d, i=+x.getAttribute('data-i');
    if(x.id==='e-fecha'){ if(x.value&&x.value>hoyISO()){ toast('La fecha de formulación no puede ser futura.'); x.value=d.fecha; return; } d.fecha=x.value||d.fecha; renderEd(); return; }
    if(x.hasAttribute('data-sk')){ marcar(x.getAttribute('data-sk'),x.checked); renderEd(); return; }
    if(x.id==='s-hda'){ SQ.hda=x.value; renderEd(); return; }
    if(x.id==='e-apl2'){ d.apl2=x.checked; renderEd(); return; }
    if(x.id==='e-agua'){ ponerAgua(d.metodo,num0(x.value)); renderEd(); return; }
    if(x.id==='e-volunt'){ d.volunt=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-sarea')){ d.suertes[+x.getAttribute('data-sarea')].area=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-pn')){ var k=+x.getAttribute('data-pn'), p=d.productos[k], cat=M.producto(CFG,x.value); p.n=cat?cat.n:x.value.trim();
      if(ED.tipo==='herbicida'){ if(cat){ p.u=cat.u||p.u; p.acond=!!cat.acond; if(cat.acond){ p.sug=M.acondPara(CFG,d.agua); if(p.dosis==null)p.dosis=p.sug; } } renderEd(); }
      else { p.g=cat&&cat.g?cat.g.slice():[0,0,0,0]; renderEd(); if(p.n)confirmarGrado(k,cat?true:false); } return; }
    if(x.hasAttribute('data-pd')){ d.productos[+x.getAttribute('data-pd')].dosis=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-pb1')){ d.productos[+x.getAttribute('data-pb1')].b1=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-pb2')){ d.productos[+x.getAttribute('data-pb2')].b2=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-f')){ var c=x.getAttribute('data-f'), f=d.filas[i]; f[c]=c==='area'?num0(x.value):(c==='surco'||c==='bandereo')?M.num(x.value):x.value; renderEd(); return; }
    if(x.hasAttribute('data-t')){ var tc=x.getAttribute('data-t'); d.trat[tc]=tc==='cant'||tc==='paq'?num0(x.value):x.value; renderEd(); return; }
  });
  var tq=null;
  edEl.addEventListener('input',function(ev){ var x=ev.target; if(!ED)return;
    if(x.id==='s-q'){ SQ.q=x.value; clearTimeout(tq); tq=setTimeout(function(){ renderEd(); var n=edEl.querySelector('#s-q'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); } },250); return; }
    if(x.id==='e-nombre'){ ED.d.nombre=x.value; guardarBorrador(); } if(x.id==='e-formulo'){ ED.d.formulo=x.value; guardarBorrador(); } if(x.id==='e-nota'){ ED.d.nota=x.value; guardarBorrador(); } });
  edEl.addEventListener('keydown',function(ev){ if(ev.key==='Enter'&&ev.target.matches('input.in'))ev.target.blur(); });
}

/* ---------------- Catálogo y tablas ---------------- */
function catalogo(tab){ tab=tab||'h'; var ed=puede(), cfg=M.config(E&&E.config), l=clon(cfg.productos), ac=clon(cfg.acond), tr=clon(cfg.trat);
  var v=velo('','ancha'), pintar=function(){ var h=cab('Catálogo de productos',ed?'Lo que cambie aquí no altera las fórmulas ya guardadas.':'Solo el jefe de zona puede cambiar el catálogo.')+
    '<div class="tabs">'+[['h','Herbicidas'],['a','Abonos'],['t','Tratamiento de semilla'],['c','Acondicionador']].map(function(x){ return '<button data-ct="'+x[0]+'" aria-pressed="'+(tab===x[0])+'">'+x[1]+'</button>'; }).join('')+'</div>';
    var dis=ed?'':' disabled';
    if(tab==='h')h+='<div class="tw"><table class="t"><thead><tr><th>Producto</th><th>Unidad de la dosis</th><th>Acondicionador de agua</th><th>Activo</th></tr></thead><tbody>'+l.map(function(p,i){ if(p.t!=='h')return '';
      return '<tr><td><input class="in" data-c="n" data-i="'+i+'" value="'+esc(p.n)+'"'+dis+'></td><td><select class="in" data-c="u" data-i="'+i+'"'+dis+'>'+M.UNIDADES.map(function(u){ return '<option'+(p.u===u?' selected':'')+'>'+u+'</option>'; }).join('')+'</select></td><td><input type="checkbox" data-c="acond" data-i="'+i+'"'+(p.acond?' checked':'')+dis+'></td><td><input type="checkbox" data-c="act" data-i="'+i+'"'+(p.inactivo?'':' checked')+dis+'></td></tr>'; }).join('')+'</tbody></table></div>';
    if(tab==='a')h+='<div class="tw"><table class="t"><thead><tr><th>Producto</th><th>N</th><th>P₂O₅</th><th>K₂O</th><th>S</th><th>Activo</th></tr></thead><tbody>'+l.map(function(p,i){ if(p.t!=='a')return '';
      return '<tr><td><input class="in" data-c="n" data-i="'+i+'" value="'+esc(p.n)+'"'+dis+'></td>'+[0,1,2,3].map(function(k){ return '<td><input class="in num" style="width:76px" inputmode="decimal" data-c="g'+k+'" data-i="'+i+'" value="'+esc(String((p.g||[])[k]||0).replace('.',','))+'"'+dis+'></td>'; }).join('')+'<td><input type="checkbox" data-c="act" data-i="'+i+'"'+(p.inactivo?'':' checked')+dis+'></td></tr>'; }).join('')+'</tbody></table></div><p class="ayuda">Bultos de '+nf(cfg.bulto,0)+' kg.</p>';
    if(tab==='t')h+='<div class="tw"><table class="t"><thead><tr><th>Producto</th><th>Cantidad por bomba de 20 L</th><th>Unidad</th><th>Paquetes por bomba</th></tr></thead><tbody>'+tr.map(function(p,i){
      return '<tr><td><input class="in" data-tc="n" data-i="'+i+'" value="'+esc(p.n)+'"'+dis+'></td><td><input class="in num" data-tc="cant" data-i="'+i+'" value="'+esc(String(p.cant).replace('.',','))+'"'+dis+'></td><td><select class="in" data-tc="u" data-i="'+i+'"'+dis+'>'+['g','kg','cc','L'].map(function(u){ return '<option'+(p.u===u?' selected':'')+'>'+u+'</option>'; }).join('')+'</select></td><td><input class="in num" data-tc="paq" data-i="'+i+'" value="'+esc(p.paq)+'"'+dis+'></td></tr>'; }).join('')+'</tbody></table></div>';
    if(tab==='c')h+='<div class="tw"><table class="t"><thead><tr><th>Agua (L/ha)</th><th>Acondicionador (cc/ha)</th></tr></thead><tbody>'+ac.map(function(a,i){
      return '<tr><td><input class="in num" data-ac="agua" data-i="'+i+'" value="'+esc(a.agua)+'"'+dis+'></td><td><input class="in num" data-ac="dosis" data-i="'+i+'" value="'+esc(a.dosis)+'"'+dis+'></td></tr>'; }).join('')+'</tbody></table></div><p class="ayuda">Otro volumen que no esté en la tabla: 1,7 cc por litro de agua (se puede cambiar en cada fórmula).</p>';
    if(ed)h+='<div class="acc">'+(tab!=='c'||true?'<button class="btn" data-cc="mas">'+I('mas2')+' Agregar '+(tab==='c'?'volumen':'producto')+'</button>':'')+'<button class="btn pri" data-cc="guardar">Guardar catálogo</button></div>';
    v.querySelector('.hoja').innerHTML=h; };
  pintar();
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-ct],[data-cc]'); if(!b)return;
    if(b.hasAttribute('data-ct')){ tab=b.getAttribute('data-ct'); pintar(); return; }
    if(b.getAttribute('data-cc')==='mas'){ if(tab==='h')l.push({n:'',t:'h',u:'L'}); if(tab==='a')l.push({n:'',t:'a',g:[0,0,0,0]}); if(tab==='t')tr.push({n:'',cant:null,u:'g',paq:null}); if(tab==='c')ac.push({agua:null,dosis:null}); pintar(); return; }
    if(b.getAttribute('data-cc')==='guardar'){ var c2=M.config(E&&E.config); c2.productos=l.filter(function(p){ return String(p.n||'').trim(); }); c2.trat=tr.filter(function(p){ return String(p.n||'').trim()&&p.cant>0&&p.paq>0; });
      c2.acond=ac.filter(function(a){ return a.agua>0&&a.dosis>0; }); NB.guardarConfig(c2); recalcular(); v.remove(); toast('Catálogo guardado'); } });
  v.addEventListener('change',function(ev){ var x=ev.target, i=+x.getAttribute('data-i'), c=x.getAttribute('data-c'), tc=x.getAttribute('data-tc'), a=x.getAttribute('data-ac');
    if(c){ var p=l[i]; if(c==='n')p.n=x.value.trim(); else if(c==='u')p.u=x.value; else if(c==='acond')p.acond=x.checked; else if(c==='act'){ if(x.checked)delete p.inactivo; else p.inactivo=true; } else { p.g=p.g||[0,0,0,0]; var n=M.num(x.value); p.g[+c.slice(1)]=isNaN(n)?0:n; } }
    if(tc){ tr[i][tc]=tc==='cant'||tc==='paq'?num0(x.value):x.value.trim(); }
    if(a){ ac[i][a]=num0(x.value); } }); }
function comoSeCalcula(){ velo(cab('Cómo se calcula','Las mismas reglas del Excel de formulaciones')+
  '<div class="card"><h2>Herbicida</h2><p>Total a sacar = dosis por ha × área de las suertes, redondeado a 1 decimal (como REDONDEAR de Excel). Agua total = litros de agua por ha × área. El acondicionador de agua depende del volumen: '+CFG.acond.map(function(a){ return nf(a.agua,0)+' L → '+nf(a.dosis,0)+' cc/ha'; }).join(', ')+'.</p></div>'+
  '<div class="card"><h2>Abono</h2><p>Total de bultos = bultos por ha × área, redondeado sin decimales, por cada aplicación (1ra Mecánica y 2da Manual). Bulto de '+nf(CFG.bulto,0)+' kg. Nutriente (kg/ha) = bultos × '+nf(CFG.bulto,0)+' × grado ÷ 100 (grados N-P₂O₅-K₂O-S, p. ej. UREA 46-0-0, SAM 21-0-0-24).</p></div>'+
  '<div class="card"><h2>Siembra</h2><p>Paquetes por ha = 10.000 ÷ distancia entre surcos (1,65 o 1,75 m) ÷ bandereo (9 o 10 m). Paquetes = paquetes por ha × área; voluntarios = '+nf(CFG.volunt,0)+' %; total redondeado sin decimales. Tratamiento: Vitavax 100 g en bomba de 20 L alcanza para 600 paquetes → gramos = paquetes ÷ 600 × 100.</p></div>'+
  '<div class="card"><h2>Área</h2><p>El área sale del OSA vigente del Inventario (Zona Norte) y se puede cambiar en cada fórmula.</p></div>','ancha'); }

/* ---------------- Historial del Excel ---------------- */
function importarHistorial(){ var H=window.HISTORIAL||[]; if(!H.length){ toast('No se encontró el historial.'); return; }
  var ya=Object.keys(E&&E.reg||{}).filter(function(k){ return /^excel-/.test(k); }).length, porLote={};
  SU.forEach(function(s){ (porLote[s.lote]=porLote[s.lote]||[]).push(s); });
  var nH=H.filter(function(x){ return x.tipo==='herbicida'; }).length, nA=H.filter(function(x){ return x.tipo==='abono'; }).length, nS=H.length-nH-nA;
  preguntar('¿Cargar el historial del Excel?',nH+' herbicidas, '+nA+' abonos y '+nS+' siembras de 2026, con su fecha de formulación. Las suertes se buscan en el OSA vigente por el lote.'+(ya?' Ya se habían cargado: se vuelven a escribir (no se duplican).':''),'Sí, cargar','Cancelar',function(){
    var sinOsa=0, l=H.map(function(x,i){ var d=clon(x.d);
      if(x.tipo!=='siembra'){ d.suertes=(d.lotes||[]).map(function(lt){ var n=M.nlote(lt), m=porLote[n]||[]; if(m.length===1)return sDe(m[0]);
          if(m.length>1){ var s=sDe(m[0]); s.amb=true; return s; } sinOsa++; return {k:'man-'+n,lote:n,hdaCorta:'',area:null,fuera:true}; }); }
      else { d.filas=d.filas.map(function(f){ var m=(porLote[M.nlote(f.suerte)]||[])[0]; return Object.assign({k:m?m.k:'man-'+f.suerte},f); }); }
      d.formulo=''; d.t=new Date().toISOString(); d.u=quien(); return {id:'excel-'+x.tipo+'-'+i,tipo:x.tipo,d:d}; });
    NB.guardarRegistros(l); recalcular(); render(); toast(l.length+' fórmulas cargadas'+(sinOsa?' · '+sinOsa+' lotes no están en el OSA vigente (quedan sin área)':'')); }); }

/* ---------------- Reporte (imagen vertical y PDF), estilo del reporte de Madurantes ---------------- */
var RV={green:'#1F5C3A',lime:'#B9E58A',ink:'#17201B',mute:'#56625B',line:'#E1E6E2',soft:'#E8F1EA',red:'#B3261E',paja:'#F2B705',pajaC:'#FFF6D6',
  font:'"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'};
var PW=1080, ML=48, MR=1032, CW=984, PIE=104;
function rvTools(g){ var o={};
  o.F=function(sz,w){ g.font=(w||400)+' '+sz+'px '+RV.font; };
  o.W=function(s){ return g.measureText(String(s)).width; };
  o.fit=function(s,w){ s=String(s); if(o.W(s)<=w)return s; while(s.length>1&&o.W(s+'…')>w)s=s.slice(0,-1); return s+'…'; };
  o.T=function(s,x,y,col,al,w){ g.fillStyle=col||RV.ink; g.textAlign=al||'left'; g.fillText(w?o.fit(s,w):String(s),x,y); };
  o.RR=function(x,y,w,h,r,fill,stroke,lw){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); if(fill){g.fillStyle=fill; g.fill();} if(stroke){g.strokeStyle=stroke; g.lineWidth=lw||2; g.stroke();} };
  o.HL=function(x,y,w){ g.fillStyle=RV.line; g.fillRect(x,y,w,2); };
  o.wrap=function(s,w){ var out=[], cur=''; String(s).split(/\s+/).forEach(function(p){ var t=cur?cur+' '+p:p; if(o.W(t)>w&&cur){ out.push(cur); cur=p; } else cur=t; }); if(cur)out.push(cur); return out.length?out:['']; };
  return o; }
var MED=(function(){ var c=document.createElement('canvas').getContext('2d'); return rvTools(c); })();
/* Bloques del reporte de una recomendación: {h, d(t,g,y)} */
function bloques(r){ var d=r.d, c=calc(r.tipo,d), T=TIPOS[r.tipo], B=[], add=function(h,fn,keep){ B.push({h:h,d:fn,keep:keep}); };
  var sec=function(tit,sub){ add(84,function(t,g,y){ t.RR(ML,y+14,CW,58,14,RV.green); t.F(30,800); t.T(tit,ML+24,y+54,'#fff'); t.F(23,700); t.T(sub||'',MR-24,y+54,RV.lime,'right'); },true); };
  var fila=function(cols,y,t,o){ o=o||{}; cols.forEach(function(k){ t.F(k.sz||26,k.w||400); t.T(k.s,k.r?k.x+k.ww-8:k.x+8,y,k.col||RV.ink,k.r?'right':'left',k.ww-14); }); };
  /* Tipo + zona */
  add(84,function(t,g,y){ t.F(26,800); var w=t.W(T.t.toUpperCase())+60; t.RR(ML,y+16,w,52,26,T.col); t.T(T.t.toUpperCase(),ML+w/2,y+51,'#fff','center'); t.F(24,400); t.T('Zona Norte',MR,y+50,RV.mute,'right'); });
  /* FECHA DE FORMULACIÓN */
  add(176,function(t,g,y){ t.RR(ML,y+10,CW,152,18,RV.pajaC,RV.paja,3); t.F(24,700); t.T('FECHA DE FORMULACIÓN',ML+30,y+56,RV.mute); t.F(64,800); t.T(fdLarga(d.fecha),ML+30,y+132,RV.ink,'left',CW-60); });
  /* Nombre */
  MED.F(44,800); var nl=MED.wrap(nombreDe(r),CW).slice(0,3); add(nl.length*54+24,function(t,g,y){ t.F(44,800); nl.forEach(function(s,i){ t.T(s,ML,y+58+i*54,RV.ink); }); });
  /* Método */
  if(r.tipo==='herbicida')add(136,function(t,g,y){ t.RR(ML,y+10,CW,114,14,'#E3F1FA'); g.fillStyle='#0B5E8A'; g.fillRect(ML,y+10,10,114); t.F(36,800); var m=d.metodo==='dron'?'DRON':d.metodo==='tractor'?'TRACTOR':'MANUAL · BOMBA DE ESPALDA'; t.T(m,ML+34,y+58,'#0B5E8A');
    t.F(28,700); t.T(nf(d.agua,0)+' L de agua por hectárea · '+nf(c.aguaTotal,0)+' L en total',ML+34,y+102,RV.ink,'left',CW-60); });
  else add(110,function(t,g,y){ t.RR(ML,y+10,CW,88,14,T.claro); g.fillStyle=T.col; g.fillRect(ML,y+10,10,88); t.F(30,800);
    t.T(r.tipo==='abono'?'Aplicaciones: '+comoTxt(r):comoTxt(r)+' · voluntarios '+nf(c.volunt,0,1)+' %',ML+34,y+66,T.col,'left',CW-60); });
  /* Cifras */
  var cif=r.tipo==='herbicida'?[[nf(c.area,2),'hectáreas'],[String(c.suertes.length),c.suertes.length===1?'suerte':'suertes'],[String(c.productos.length),'productos']]:
    r.tipo==='abono'?[[nf(c.area,2),'hectáreas'],[nf(c.total,0),'bultos en total'],[nf(c.nut[0],0),'kg N por ha']]:
    [[nf(c.tot.area,2),'hectáreas'],[nf(c.tot.total,0),'paquetes'],[c.trat&&!c.trat.falta?(c.trat.mayor?nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:nf(c.trat.total,0)+' '+c.trat.u):'—',c.trat&&!c.trat.falta?c.trat.n:'sin tratamiento']];
  add(156,function(t,g,y){ var w=(CW-2*20)/3; cif.forEach(function(x,i){ var X=ML+i*(w+20); t.RR(X,y+14,w,128,18,RV.soft); t.F(48,800); t.T(x[0],X+w/2,y+80,RV.green,'center',w-20); t.F(22,400); t.T(x[1],X+w/2,y+118,RV.mute,'center',w-20); }); });
  /* Suertes */
  if(r.tipo!=='siembra'){ sec('Suertes',c.suertes.length+' · '+nf(c.area,2)+' ha');
    c.suertes.forEach(function(s){ add(56,function(t,g,y){ t.RR(ML,y+10,8,36,4,T.col); fila([{s:s.hdaCorta||'—',x:ML+20,ww:300},{s:'Lote '+s.lote+(s.suerte?' · '+s.suerte:''),x:ML+320,ww:300,w:700},{s:s.variedad||'',x:ML+620,ww:220,sz:22,col:RV.mute},{s:nf(s.area,2)+' ha',x:ML+840,ww:144,r:true,w:700}],y+38,t); t.HL(ML+20,y+54,CW-20); }); }); }
  /* Productos */
  var cabP=function(cols){ add(60,function(t,g,y){ t.RR(ML,y+6,CW,48,12,RV.soft); cols.forEach(function(k){ t.F(21,700); t.T(k.s,k.r?k.x+k.ww-8:k.x+8,y+38,RV.green,k.r?'right':'left',k.ww-14); }); },true); };
  if(r.tipo==='herbicida'){ sec('Productos · total a sacar',nf(c.area,2)+' ha');
    var X=[ML+10,ML+420,ML+580,ML+680], WW=[410,160,100,304];
    cabP([{s:'Producto',x:X[0],ww:WW[0]},{s:'Dosis/ha',x:X[1],ww:WW[1],r:true},{s:'Unidad',x:X[2],ww:WW[2]},{s:'TOTAL A SACAR',x:X[3],ww:WW[3],r:true}]);
    c.productos.forEach(function(p){ add(70,function(t,g,y){ t.RR(X[3],y+8,WW[3],54,12,RV.soft); fila([{s:p.n+(p.acond?' (acond.)':''),x:X[0],ww:WW[0],sz:30,w:700},{s:nfx(p.dosis),x:X[1],ww:WW[1],r:true,sz:28},{s:p.u,x:X[2],ww:WW[2],sz:28},{s:totU(p.total,p.u),x:X[3],ww:WW[3],r:true,sz:32,w:800,col:RV.green}],y+46,t); t.HL(ML,y+68,CW); }); });
    add(66,function(t,g,y){ g.font='italic 700 28px '+RV.font; g.fillStyle='#0B5E8A'; g.textAlign='left'; g.fillText('Agua',X[0]+8,y+44); g.textAlign='right'; g.fillText(nf(d.agua,0),X[1]+WW[1]-8,y+44); g.textAlign='left'; g.fillText('L',X[2]+8,y+44); g.textAlign='right'; g.fillText(nf(c.aguaTotal,0)+' L',X[3]+WW[3]-8,y+44); });
  }
  if(r.tipo==='abono'){ var XA=[ML+10,ML+330,ML+520,ML+690], WA=[320,190,170,294];
    [['b1','tot1','1ra Mecánica',c.tot1]].concat(d.apl2?[['b2','tot2','2da Manual',c.tot2]]:[]).forEach(function(a){ sec(a[2]+' · total a sacar',nf(a[3],0)+' bultos');
      cabP([{s:'Producto',x:XA[0],ww:WA[0]},{s:'Grado',x:XA[1],ww:WA[1]},{s:'Bultos/ha',x:XA[2],ww:WA[2],r:true},{s:'TOTAL BULTOS',x:XA[3],ww:WA[3],r:true}]);
      c.productos.filter(function(p){ return p[a[0]]!=null; }).forEach(function(p){ add(70,function(t,g,y){ t.RR(XA[3],y+8,WA[3],54,12,RV.soft); fila([{s:p.n,x:XA[0],ww:WA[0],sz:30,w:700},{s:gradoTxt(p.g),x:XA[1],ww:WA[1],sz:24,col:RV.mute},{s:nfx(p[a[0]]),x:XA[2],ww:WA[2],r:true,sz:28},{s:nf(p[a[1]],0)+' bultos',x:XA[3],ww:WA[3],r:true,sz:32,w:800,col:RV.green}],y+46,t); t.HL(ML,y+68,CW); }); }); });
    sec('Nutrientes por hectárea','kg/ha');
    add(150,function(t,g,y){ var w=(CW-3*16)/4; ['N','P₂O₅','K₂O','S'].forEach(function(n,i){ var X=ML+i*(w+16); t.RR(X,y+12,w,126,16,'#FDF0D0'); t.F(44,800); t.T(nf(c.nut[i],1),X+w/2,y+74,'#8A5A00','center',w-16); t.F(22,700); t.T(n+' kg/ha',X+w/2,y+114,RV.mute,'center'); }); });
    add(40,function(t,g,y){ t.F(20,400); t.T('Nutriente = bultos × '+nf(CFG.bulto,0)+' kg × grado ÷ 100 · N nitrógeno, P₂O₅ fósforo, K₂O potasio, S azufre',ML,y+28,RV.mute,'left',CW); });
  }
  if(r.tipo==='siembra'){ sec('Paquetes de semilla',nf(c.tot.total,0)+' paquetes');
    c.filas.forEach(function(f){ MED.F(22,400); add(132,function(t,g,y){ t.RR(ML,y+12,8,108,4,T.col); t.RR(MR-270,y+12,270,80,14,RV.soft);
      t.F(30,800); t.T((f.finca||'')+' · Lote '+f.suerte+(f.tablon?' · '+f.tablon:''),ML+22,y+48,RV.ink,'left',640);
      t.F(22,400); t.T(nf(f.area,2)+' ha'+(f.variedad?' · '+f.variedad:'')+(f.origen?' · semilla de '+f.origen:''),ML+22,y+84,RV.mute,'left',680);
      t.T('Surco '+nf(f.surco,2)+' m · bandereo '+nf(f.bandereo,0)+' m · '+nf(f.paqHa,1)+' paquetes/ha',ML+22,y+114,RV.mute,'left',680);
      t.F(34,800); t.T(nf(f.total,0),MR-20,y+56,RV.green,'right'); t.F(19,400); t.T(nf(f.paqSuerte,0)+' + '+nf(f.volunt,0)+' volunt.',MR-20,y+82,RV.mute,'right'); t.HL(ML+20,y+128,CW-20); }); });
    add(70,function(t,g,y){ t.RR(ML,y+8,CW,56,12,RV.green); t.F(28,800); t.T('Total · '+nf(c.tot.area,2)+' ha',ML+24,y+46,'#fff'); t.T(nf(c.tot.total,0)+' paquetes',MR-24,y+46,'#fff','right'); });
    sec('Tratamiento de semilla',c.trat&&!c.trat.falta?c.trat.n:'');
    add(c.trat&&!c.trat.falta?200:70,function(t,g,y){ if(!(c.trat&&!c.trat.falta)){ t.F(28,700); t.T('Sin tratamiento de semilla',ML+10,y+46,RV.mute); return; }
      t.RR(ML,y+12,CW,178,18,'#E3F4E6'); t.F(46,800); t.T(nf(c.trat.total,0,2)+' '+c.trat.u+(c.trat.mayor?' = '+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:'')+' de '+c.trat.n,ML+28,y+76,'#13692A','left',CW-56);
      t.F(24,400); t.T('Para '+nf(c.tot.total,0)+' paquetes · '+nf(c.trat.bombas,1)+' bombas de 20 L',ML+28,y+122,RV.mute,'left',CW-56);
      t.T(nf(c.trat.cant,0,2)+' '+c.trat.u+' en una bomba de 20 L alcanzan para '+nf(c.trat.paq,0)+' paquetes',ML+28,y+156,RV.mute,'left',CW-56); });
  }
  /* Por suerte */
  if(r.tipo!=='siembra'&&c.suertes.length>1){ sec('Por suerte','total a sacar');
    c.suertes.forEach(function(s,i){ var partes=c.productos.map(function(p){ var x=p.por[i]; if(r.tipo==='herbicida')return p.n+' '+(x==null?'—':nf(x,1)+' '+p.u); return x?p.n+' '+(x.t1!=null?nf(x.t1,0):'')+(x.t2!=null?' + '+nf(x.t2,0):'')+' bultos':p.n+' —'; });
      MED.F(22,400); var ls=MED.wrap(partes.join(' · '),CW-40);
      add(52+ls.length*30,function(t,g,y){ t.F(26,800); t.T('Lote '+s.lote+' · '+(s.hdaCorta||'')+' · '+nf(s.area,2)+' ha',ML+10,y+38,RV.ink,'left',CW-20); t.F(22,400); ls.forEach(function(l,k){ t.T(l,ML+30,y+70+k*30,RV.mute); }); t.HL(ML+10,y+52+ls.length*30-2,CW-10); }); });
    add(40,function(t,g,y){ t.F(19,400); t.T('Los totales por suerte están redondeados; el total general se calcula con el área completa.',ML,y+28,RV.mute,'left',CW); }); }
  /* Observaciones y firma */
  if(d.nota){ MED.F(24,400); var nn=MED.wrap(d.nota,CW-20).slice(0,8); add(60+nn.length*32,function(t,g,y){ t.F(24,800); t.T('Observaciones',ML,y+38,RV.green); t.F(24,400); nn.forEach(function(l,k){ t.T(l,ML,y+72+k*32,RV.ink); }); }); }
  add(120,function(t,g,y){ g.fillStyle=RV.ink; g.fillRect(ML,y+24,CW,2); t.F(28,700); t.T(d.origen==='excel'?'Tomada del Excel de formulaciones 2026':'Formuló: '+(d.formulo||r.por||'—'),ML,y+70,RV.ink,'left',CW);
    t.F(22,400); t.T(d.origen==='excel'?'Áreas del OSA vigente':(d.t?'Guardada el '+fechaHora(d.t):''),ML,y+104,RV.mute,'left',CW); });
  return B; }
function formulaPie(tipo){ return tipo==='herbicida'?'Total = dosis × área, redondeado a 1 decimal · Agua = L/ha × área':tipo==='abono'?'Bultos de '+nf(CFG.bulto,0)+' kg · total redondeado sin decimales':'Paquetes/ha = 10.000 ÷ surco ÷ bandereo · voluntarios '+nf(CFG.volunt,0)+' %'; }
function bandaRV(t,g,cont,r){ g.fillStyle=RV.green; g.fillRect(0,0,PW,96); t.F(26,700); t.T('PRODUCCIONES AGRÍCOLAS CAVI S.A.',ML,60,'#fff'); t.T('FORMULACIÓN',MR,60,RV.lime,'right');
  if(NB.prueba){ t.F(18,800); var w=t.W('DATOS DE PRUEBA')+28; t.RR(PW/2-w/2,122,w,34,17,'#FDECEA'); t.T('DATOS DE PRUEBA',PW/2,145,RV.red,'center'); }
  if(cont){ t.F(26,800); t.T(nombreDe(r)+' · continuación',ML,140,RV.ink,'left',640); t.F(24,700); t.T('Formulada: '+fdLarga(r.d.fecha),MR,140,RV.mute,'right',360); t.HL(ML,160,CW); } }
function pieRV(t,g,H,r,ip,np){ var fy=H-PIE; t.HL(ML,fy+6,CW); t.F(20,400); t.T(formulaPie(r.tipo),ML,fy+44,RV.mute,'left',640); t.T('Generado '+ahora(),ML,fy+76,RV.mute);
  t.F(21,700); t.T('Página '+(ip+1)+' de '+np,MR,fy+44,RV.ink,'right'); }
/* Paginación: alto fijo (PDF, carta 1080×1398) o variable (imagen para WhatsApp, máx. 2400 por imagen) */
function paginar(r,fijo){ var B=bloques(r), ini=104, iniC=176, pags=[], cur=null, H=fijo||2400;
  function nueva(){ cur={b:[],y:pags.length?iniC:ini}; pags.push(cur); }
  nueva();
  B.forEach(function(b,i){ var sig=B[i+1], need=b.h+(b.keep&&sig?sig.h:0); if(cur.y+need>H-PIE-10&&cur.b.length){ nueva(); } cur.b.push({b:b,y:cur.y}); cur.y+=b.h; });
  return pags.map(function(p,ip){ var h=fijo||Math.max(1350,p.y+PIE+16), S=fijo?1.6:1, cv=document.createElement('canvas'); cv.width=Math.round(PW*S); cv.height=Math.round(h*S);
    var g=cv.getContext('2d'); g.scale(S,S); g.fillStyle='#fff'; g.fillRect(0,0,PW,h); g.textBaseline='alphabetic'; var t=rvTools(g);
    bandaRV(t,g,ip>0,r); p.b.forEach(function(x){ x.b.d(t,g,x.y); }); pieRV(t,g,h,r,ip,pags.length); return cv; }); }
function cvJpeg(cv){ return new Promise(function(ok,ko){ cv.toBlob(function(b){ if(!b)return ko(new Error('imagen vacía')); b.arrayBuffer().then(function(buf){ ok({d:new Uint8Array(buf),w:cv.width,h:cv.height}); },ko); },'image/jpeg',0.9); }); }
function pdfTxt(s){ var h='FEFF'; for(var i=0;i<s.length;i++)h+=('000'+s.charCodeAt(i).toString(16).toUpperCase()).slice(-4); return '<'+h+'>'; }
function pdfArmar(imgs,titulo){ /* carta vertical, una imagen por página */
  var enc=new TextEncoder(), parts=[], off=0, xref=[], n=imgs.length, W=612, H=792;
  function put(x){ var b=typeof x==='string'?enc.encode(x):x; parts.push(b); off+=b.length; }
  function obj(k,fn){ xref[k]=off; put(k+' 0 obj\n'); fn(); put('\nendobj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>');});
  var kids=[]; for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
  obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
  obj(3,function(){put('<< /Title '+pdfTxt(titulo)+' /Producer (Formulaciones CAVI) >>');});
  imgs.forEach(function(im,i){ var pg=4+i*3, c=pg+1, x=pg+2, cs='q '+W+' 0 0 '+H+' 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 '+x+' 0 R >> >> /Contents '+c+' 0 R >>');});
    obj(c,function(){put('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');});
    obj(x,function(){put('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');put(im.d);put('\nendstream');}); });
  var tot=3+n*3, xo=off, s='xref\n0 '+(tot+1)+'\n0000000000 65535 f \n';
  for(var k=1;k<=tot;k++)s+=('000000000'+xref[k]).slice(-10)+' 00000 n \n';
  put(s+'trailer\n<< /Size '+(tot+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'}); }
function bajar(blob,nombre){ var url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); },8000); }
function slug(s){ return String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'formula'; }
function nombreImg(r,k,n){ return TIPOS[r.tipo].t+'_'+slug(nombreDe(r))+'_'+(r.d.fecha||'sin-fecha')+(n>1?'_'+(k+1)+'de'+n:'')+'.png'; }
function vistaPrevia(ids,fmt){ var rs=ids.map(regDe).filter(Boolean); if(!rs.length){ toast('Elija al menos una fórmula.'); return; }
  var pdf=fmt==='pdf', imgs=[]; rs.forEach(function(r){ var p=paginar(r,pdf?1398:0); p.forEach(function(cv,k){ imgs.push({cv:cv,r:r,k:k,n:p.length}); }); });
  var comparte=!pdf&&navigator.canShare&&window.File&&(function(){ try{ return navigator.canShare({files:[new File([new Blob(['x'])],'a.png',{type:'image/png'})]}); }catch(e){ return false; } })();
  var v=velo(cab('Vista previa',rs.length+(rs.length===1?' recomendación':' recomendaciones')+' · '+imgs.length+(pdf?(imgs.length===1?' página carta':' páginas carta'):(imgs.length===1?' imagen':' imágenes')))+
    '<div class="prev" style="display:grid;gap:12px">'+imgs.map(function(x,i){ return '<img alt="'+(pdf?'Página ':'Imagen ')+(i+1)+'" src="'+x.cv.toDataURL('image/jpeg',0.75)+'">'; }).join('')+'</div>'+
    '<div class="acc"><button class="btn" data-cerrar>Volver</button>'+(pdf?'<button class="btn pri" data-f="pdf">'+I('pdf')+' Descargar PDF</button>':(comparte?'<button class="btn" data-f="share">'+I('compartir')+' Compartir imagen</button>':'')+'<button class="btn pri" data-f="png">'+I('img')+' Descargar imagen'+(imgs.length>1?'es ('+imgs.length+')':'')+'</button>')+'</div>','ancha');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-f]'); if(!b)return; var f=b.getAttribute('data-f');
    if(f==='pdf'){ Promise.all(imgs.map(function(x){ return cvJpeg(x.cv); })).then(function(im){ var n=rs.length===1?TIPOS[rs[0].tipo].t+'_'+slug(nombreDe(rs[0]))+'_'+(rs[0].d.fecha||''):'Formulaciones_ZonaNorte_'+hoyISO(); bajar(pdfArmar(im,rs.length===1?nombreDe(rs[0]):'Formulaciones Zona Norte'),n+'.pdf'); toast('PDF descargado'); }); return; }
    if(f==='share'){ Promise.all(imgs.map(function(x){ return new Promise(function(ok){ x.cv.toBlob(function(bl){ ok(new File([bl],nombreImg(x.r,x.k,x.n),{type:'image/png'})); },'image/png'); }); })).then(function(files){
        navigator.share({files:files,title:rs.length===1?nombreDe(rs[0]):'Formulaciones'}).catch(function(){}); }); return; }
    var i=0; (function sig(){ if(i>=imgs.length){ toast(imgs.length>1?imgs.length+' imágenes descargadas':'Imagen descargada'); return; } var x=imgs[i++]; x.cv.toBlob(function(bl){ bajar(bl,nombreImg(x.r,x.k,x.n)); setTimeout(sig,400); },'image/png'); })(); }); }

/* ---------------- Menús y eventos del inicio ---------------- */
function menuMas(b){ var ed=puede(); menu(b,
  (ed?'<button data-m="nueva"><span><b>Nueva formulación</b><small>Herbicida, abono o siembra</small></span></button>':'')+
  '<button data-m="cat"><span><b>Catálogo de productos</b><small>Unidades, grados y acondicionador'+(ed?'':' (solo ver)')+'</small></span></button>'+
  '<button data-m="calc"><span><b>Cómo se calcula</b><small>Reglas de los totales</small></span></button>'+
  (ed?'<button data-m="hist"><span><b>Cargar historial del Excel</b><small>Fórmulas de 2026 del cuadro de formulaciones</small></span></button>':'')+
  '<button data-m="sync"><span><b>Actualizar ahora</b><small>Bajar el OSA y las fórmulas</small></span></button>'+
  (window.CLAPP&&window.CLAPP.cambiarClave?'<button data-m="clave"><span><b>Cambiar contraseña</b></span></button>':'')+
  '<button data-m="salir"><span><b>Cerrar sesión</b></span></button>',
  function(m){ if(m==='nueva')abrirEditor({}); if(m==='cat')catalogo(); if(m==='calc')comoSeCalcula(); if(m==='hist')importarHistorial(); if(m==='sync')NB.sincronizar();
    if(m==='clave')window.CLAPP.cambiarClave(); if(m==='salir')window.CLAPP.salir(); }); }
var tq2=null;
app.addEventListener('input',function(ev){ if(ev.target.id==='f-q'){ U.q=ev.target.value; clearTimeout(tq2); tq2=setTimeout(function(){ guardarU(); render(); var n=document.getElementById('f-q'); if(n){ n.focus(); n.setSelectionRange(n.value.length,n.value.length); } },250); } });
app.addEventListener('change',function(ev){ if(ev.target.id==='f-orden'){ U.orden=ev.target.value; guardarU(); render(); } });
app.addEventListener('click',function(ev){
  var t=ev.target.closest('button,[data-ver]'); if(!t||t.disabled)return; var a=t.getAttribute('data-a');
  if(t.hasAttribute('data-tab')){ U.tab=t.getAttribute('data-tab'); guardarU(); render(); return; }
  if(t.hasAttribute('data-copiar')){ abrirEditor({copiaDe:t.getAttribute('data-copiar')}); return; }
  if(t.hasAttribute('data-img')){ vistaPrevia([t.getAttribute('data-img')],'img'); return; }
  if(t.hasAttribute('data-ver2')){ detalle(t.getAttribute('data-ver2')); return; }
  if(t.hasAttribute('data-opc')){ var id=t.getAttribute('data-opc'); menu(t,'<button data-m="ver"><b>Ver</b></button><button data-m="img"><b>Descargar imagen</b></button><button data-m="pdf"><b>Descargar PDF</b></button><button data-m="editar"><b>Editar</b></button><button data-m="borrar" style="color:var(--error)"><b>Borrar</b></button>',
      function(m){ if(m==='ver')detalle(id); if(m==='img'||m==='pdf')vistaPrevia([id],m); if(m==='editar')abrirEditor({id:id}); if(m==='borrar')borrar(id); }); return; }
  if(t.hasAttribute('data-ver')){ var k=t.getAttribute('data-ver'); if(SEL){ var i=SEL.indexOf(k); if(i>=0)SEL.splice(i,1); else SEL.push(k); render(); } else detalle(k); return; }
  if(a==='nueva')abrirEditor({});
  else if(a==='menu'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; }
  else if(a==='mas')menuMas(t);
  else if(a==='red'){ toast(NB.pendientes()?'Las fórmulas se guardan en este equipo y se suben solas cuando haya señal.':'Todo guardado en la base de datos.'); NB.sincronizar(); }
  else if(a==='descargar'){ SEL=[]; render(); toast('Toque las fórmulas que van en el reporte.'); }
  else if(a==='selno'){ SEL=null; render(); }
  else if(a==='selimg'||a==='selpdf'){ if(!SEL||!SEL.length){ toast('Elija al menos una fórmula.'); return; } var l=SEL.slice(); vistaPrevia(l,a==='selpdf'?'pdf':'img'); }
  else if(a==='qno'){ U.q=''; guardarU(); render(); }
  else if(a==='buscar'){ var q=document.getElementById('f-q'); if(q){ q.scrollIntoView({block:'center'}); q.focus(); } }
  else if(a==='borrador')abrirEditor({borrador:true});
  else if(a==='sinborrador'){ escribir(KB,null); render(); }
});

/* ---------------- Conexión con acceso.js y nube.js ---------------- */
NB.conectar({
  estado:function(){ pintarRed(); },
  cambio:function(){ recalcular(); if(!ED&&!document.querySelector('.velo'))render(); },
  aviso:function(m){ toast(m); },
  sesionVencida:function(){ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }
});
window.FOR={
  open:function(){ ABIERTO=true; app.hidden=false; recalcular(); render(); NB.sincronizar(); },
  refrescar:function(){ recalcular(); if(!ED)render(); },
  ocultar:function(){ ABIERTO=false; app.hidden=true; }
};
})();
