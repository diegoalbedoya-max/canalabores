/* CañaLabores · Técnicos por lote (él, 2026-12-15).
   «Un módulo que solo lo visualice yo, en el cual va a estar el lote y el técnico que le corresponda,
   pero que yo lo pueda editar en el momento que se requiera. Que sea una función dentro del inventario.»
   Datos en Supabase: tabla tecnicos_lotes (solo se llega a ella por las funciones tecnicos_*; la base revisa el permiso).
   Lo ve y lo modifica solo quien esté en tecnicos_editores (Jefe de zona Norte). Necesita señal para guardar. */
(function(){
"use strict";
var NB=window.NUBE;
var KP='canalabores-tecnicos-permiso', KD='canalabores-tecnicos-datos';
function leer(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } }
function escribir(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function norm(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(); }
function nf(n,d){ return Number(n||0).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d}); }
function hdaCorta(h){ return String(h||'').replace(/^\d+\s+/,'').replace(/\s*\(Base \d+\)\s*$/,''); }
function fecha(t){ if(!t)return ''; var d=new Date(t); return d.toLocaleDateString('es-CO',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}); }

/* ---------- Permiso: se pregunta a la base y se recuerda en el equipo ---------- */
var permiso=leer(KP,null); /* {uid, edita} */
function uid(){ try{ var s=JSON.parse(localStorage.getItem('canalabores-nube-sesion')||'null'); return s&&(s.uid||(s.user&&s.user.id))||''; }catch(e){ return ''; } }
function puede(){ return !!(permiso&&permiso.edita&&permiso.uid===uid()); }
function revisarPermiso(){
  if(!NB||!NB.haySesion())return Promise.resolve(false);
  return NB.rpc('tecnicos_mi_permiso').then(function(r){
    var antes=puede(); permiso={uid:uid(),edita:!!(r&&r.edita)}; escribir(KP,permiso);
    if(antes!==puede()&&window.CLAPP&&window.CLAPP.menu&&document.querySelector('.acc:not([hidden]) [data-m]'))window.CLAPP.menu();
    return puede();
  },function(){ return puede(); });
}

/* ---------- Pantalla ---------- */
var css=document.createElement('style');
css.textContent=
'.tec{position:fixed;inset:0;z-index:40;background:var(--bg);overflow:auto;padding:0 0 40px}'+
'.tec[hidden]{display:none}'+
'.tec-head{position:sticky;top:0;z-index:2;background:var(--dhead);color:var(--dhead-ink);padding:10px 14px calc(10px);display:flex;gap:10px;align-items:center;padding-top:max(10px,env(safe-area-inset-top))}'+
'.tec-head h1{margin:0;font-family:var(--f-head);font-size:22px;line-height:1.1;flex:1}.tec-head h1 small{display:block;font-family:var(--f-body);font-size:13px;font-weight:400;opacity:.8}'+
'.tec-btn{border:1px solid var(--line);background:var(--surface);border-radius:10px;padding:9px 14px;font-weight:700;cursor:pointer;min-height:44px}'+
'.tec-head .tec-btn{background:transparent;color:var(--dhead-ink);border-color:rgba(255,255,255,.35)}'+
'.tec-wrap{max-width:980px;margin:0 auto;padding:12px 14px}'+
'.tec-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:4px 0 12px}'+
'.tec-k{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 12px;text-align:left;cursor:pointer}'+
'.tec-k b{display:block;font-family:var(--f-head);font-size:17px}.tec-k span{font-size:13px;color:var(--ink-3)}'+
'.tec-k[aria-pressed=true]{border-color:var(--brand);box-shadow:inset 0 0 0 2px var(--brand)}'+
'.tec-fil{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}'+
'.tec-fil input,.tec-fil select{min-height:44px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface);color:var(--ink);font:inherit}'+
'.tec-fil input{flex:1 1 220px}'+
'.tec-list{background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden}'+
'.tec-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(170px,240px);gap:10px;align-items:center;padding:8px 12px;border-top:1px solid var(--line)}'+
'.tec-row:first-child{border-top:0}.tec-row b{font-family:var(--f-head);font-size:18px}.tec-row small{display:block;color:var(--ink-3);font-size:13px}'+
'.tec-row select{min-height:44px;width:100%;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface-2);color:var(--ink);font:inherit}'+
'.tec-row.ok select{border-color:var(--ok);background:var(--ok-bg)}.tec-row.mal select{border-color:var(--bad);background:var(--bad-bg)}'+
'.tec-grp{padding:8px 12px;background:var(--surface-2);font-family:var(--f-head);font-weight:700;border-top:1px solid var(--line)}'+
'.tec-note{color:var(--ink-3);font-size:14px;margin:8px 0}'+
'.tec-log{font-size:14px;color:var(--ink-2)}.tec-log div{padding:4px 0;border-bottom:1px dashed var(--line)}'+
'.tec-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--dhead);color:#fff;padding:10px 16px;border-radius:10px;z-index:60;max-width:90vw}'+
'@media (max-width:560px){.tec-row{grid-template-columns:1fr}}';
document.head.appendChild(css);
var el=document.createElement('div'); el.className='tec'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Técnicos por lote');
function montar(){ if(!el.parentNode)document.body.appendChild(el); }
if(document.body)montar(); else document.addEventListener('DOMContentLoaded',montar);

var D=leer(KD,null); /* {lotes:[…], log:[…]} última copia vista */
var U={q:'',hda:'',tec:'',verLog:false,estado:''};
var tst=null;
function toast(m){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='tec-toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var t=tst; setTimeout(function(){ if(t===tst){t.remove();tst=null;} },3500); }

function tecnicos(){ var s={}; (D&&D.lotes||[]).forEach(function(l){ if(l.tecnico)s[l.tecnico]=1; }); return Object.keys(s).sort(function(a,b){return a.localeCompare(b,'es');}); }
function haciendas(){ var s={}; (D&&D.lotes||[]).forEach(function(l){ s[l.hda]=1; }); return Object.keys(s).sort(); }
function filtrados(){
  var q=norm(U.q).trim();
  return (D&&D.lotes||[]).filter(function(l){
    if(U.hda&&l.hda!==U.hda)return false;
    if(U.tec&&l.tecnico!==U.tec)return false;
    if(q){ /* un número busca el lote (o la Suerte Ing.) que empieza así; un texto busca en hacienda, sector y técnico */
      if(/^\d/.test(q)){ if(norm(l.lote).indexOf(q)!==0&&norm(l.suerte).indexOf(q)!==0)return false; }
      else if(norm(l.lote+' '+l.suerte+' '+l.hda+' '+l.sector+' '+l.tecnico).indexOf(q)<0)return false; }
    return true;
  });
}

function pintar(){
  var foco=document.activeElement&&el.contains(document.activeElement)&&document.activeElement.id==='tecQ';
  if(!foco){
    el.innerHTML='<div class="tec-head"><h1>👷 Técnicos por lote<small>Solo usted lo ve · cambie el técnico y queda guardado</small></h1>'+
      '<button class="tec-btn" data-a="recargar" title="Traer la lista de la base de datos">↻</button>'+
      '<button class="tec-btn" data-a="salir">⎋ Salir</button></div>'+
      '<div class="tec-wrap"><div id="tecResumen"></div>'+
      '<div class="tec-fil"><input id="tecQ" type="search" inputmode="search" placeholder="Buscar lote, suerte o hacienda" value="'+esc(U.q)+'" aria-label="Buscar lote">'+
      '<select id="tecH" aria-label="Hacienda"></select></div>'+
      '<div id="tecLista"></div><div id="tecPie"></div></div>';
  }
  pintarPartes();
}
function pintarPartes(){
  var res=el.querySelector('#tecResumen'), sh=el.querySelector('#tecH'), lst=el.querySelector('#tecLista'), pie=el.querySelector('#tecPie');
  if(!D){ res.innerHTML=''; lst.innerHTML='<p class="tec-note">'+(U.estado==='cargando'?'Trayendo la lista de la base de datos…':esc(U.estado||'Sin datos.'))+'</p>'; pie.innerHTML=''; return; }
  var ts=tecnicos(), todos=D.lotes||[];
  /* resumen por técnico (toque para filtrar) */
  res.innerHTML='<div class="tec-res">'+ts.map(function(t){ var l=todos.filter(function(x){return x.tecnico===t;}), a=l.reduce(function(s,x){return s+Number(x.area||0);},0);
      return '<button class="tec-k" data-tec="'+esc(t)+'" aria-pressed="'+(U.tec===t)+'"><b>'+esc(t)+'</b><span>'+l.length+' lotes · '+nf(a,1)+' ha</span></button>'; }).join('')+'</div>';
  sh.innerHTML='<option value="">Todas las haciendas</option>'+haciendas().map(function(h){ return '<option value="'+esc(h)+'"'+(U.hda===h?' selected':'')+'>'+esc(hdaCorta(h))+'</option>'; }).join('');
  var f=filtrados(), html='', ult='';
  f.forEach(function(l){
    if(l.hda!==ult){ ult=l.hda; html+='<div class="tec-grp">'+esc(hdaCorta(l.hda))+' <small style="font-weight:400;color:var(--ink-3)">('+esc(l.hda.slice(0,3))+')</small></div>'; }
    html+='<div class="tec-row" data-k="'+esc(l.hda+'|'+l.lote)+'"><div><b>Lote '+esc(l.lote)+'</b><small>'+esc([l.suerte,l.sector,l.area!=null?nf(l.area,2)+' ha':''].filter(Boolean).join(' · '))+'</small></div>'+
      '<select aria-label="Técnico del lote '+esc(l.lote)+'">'+ts.map(function(t){ return '<option'+(t===l.tecnico?' selected':'')+'>'+esc(t)+'</option>'; }).join('')+'<option value="__otro">➕ Otro técnico…</option></select></div>';
  });
  lst.innerHTML=f.length?'<div class="tec-list">'+html+'</div>':'<p class="tec-note">Ningún lote coincide con la búsqueda.</p>';
  var log=D.log||[];
  pie.innerHTML='<p class="tec-note">'+f.length+' de '+todos.length+' lotes'+(U.tec?' · '+esc(U.tec)+' <button class="tec-btn" data-a="todos" style="min-height:32px;padding:4px 10px">Ver todos</button>':'')+'</p>'+
    (log.length?'<details'+(U.verLog?' open':'')+' id="tecLogD"><summary style="cursor:pointer;font-weight:700">Últimos cambios ('+log.length+')</summary><div class="tec-log">'+
      log.slice(0,60).map(function(c){ return '<div>'+esc(fecha(c.t))+' · '+esc(hdaCorta(c.hda))+' lote '+esc(c.lote)+': '+esc(c.antes||'—')+' → <b>'+esc(c.despues)+'</b> · '+esc(c.por||'')+'</div>'; }).join('')+'</div></details>':'');
}

function cargar(){
  U.estado='cargando'; if(!D)pintar();
  return NB.rpc('tecnicos_lotes_listar').then(function(r){ D={lotes:r&&r.lotes||[],log:r&&r.log||[]}; escribir(KD,D); U.estado=''; pintar(); },
    function(e){ U.estado=NB.sinRed&&NB.sinRed(e)?'Sin señal: no se pudo traer la lista. Se muestra la última copia guardada en este equipo.':'No se pudo traer la lista: '+(e&&e.message||e);
      if(D)toast(U.estado); pintar(); });
}
function guardar(hda,lote,tecnico,fila,sel,antes){
  fila.classList.remove('ok','mal'); sel.disabled=true;
  NB.rpc('tecnicos_lotes_guardar',{p:[{hda:hda,lote:lote,tecnico:tecnico}]}).then(function(){
    var l=(D.lotes||[]).filter(function(x){return x.hda===hda&&x.lote===lote;})[0];
    if(l){ (D.log=D.log||[]).unshift({hda:hda,lote:lote,antes:l.tecnico,despues:tecnico,por:'usted',t:new Date().toISOString()}); l.tecnico=tecnico; }
    escribir(KD,D); if(window.TEC.bajarMapa)window.TEC.bajarMapa(); sel.disabled=false; fila.classList.add('ok'); toast('Lote '+lote+' · '+hdaCorta(hda)+': '+tecnico);
    setTimeout(function(){ pintarPartes(); },900);
  },function(e){
    sel.disabled=false; sel.value=antes; fila.classList.add('mal');
    toast(NB.sinRed&&NB.sinRed(e)?'Sin señal: el cambio no se guardó. Intente de nuevo con señal.':'No se guardó: '+(e&&e.message||e));
  });
}

el.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-a],[data-tec]'); if(!b)return;
  if(b.hasAttribute('data-tec')){ var t=b.getAttribute('data-tec'); U.tec=U.tec===t?'':t; pintarPartes(); return; }
  var a=b.getAttribute('data-a');
  if(a==='salir'){ cerrar(); if(window.CLAPP&&window.CLAPP.menu)window.CLAPP.menu(); return; }
  if(a==='recargar'){ cargar().then(function(){ if(!U.estado)toast('Lista al día'); }); return; }
  if(a==='todos'){ U.tec=''; pintarPartes(); return; }
});
el.addEventListener('input',function(ev){ if(ev.target.id==='tecQ'){ U.q=ev.target.value; pintarPartes(); } });
el.addEventListener('toggle',function(ev){ if(ev.target.id==='tecLogD')U.verLog=ev.target.open; },true);
el.addEventListener('change',function(ev){
  var t=ev.target;
  if(t.id==='tecH'){ U.hda=t.value; pintarPartes(); return; }
  var fila=t.closest('.tec-row'); if(!fila||t.tagName!=='SELECT')return;
  var k=fila.getAttribute('data-k'), i=k.indexOf('|'), hda=k.slice(0,i), lote=k.slice(i+1);
  var l=(D.lotes||[]).filter(function(x){return x.hda===hda&&x.lote===lote;})[0], antes=l?l.tecnico:'';
  var nuevo=t.value;
  if(nuevo==='__otro'){ nuevo=(prompt('Nombre del técnico para el lote '+lote+':')||'').trim(); if(!nuevo){ t.value=antes; return; } }
  if(nuevo===antes)return;
  guardar(hda,lote,nuevo,fila,t,antes);
});

function abrir(){
  if(!puede()){ toast('Este módulo es solo para el Jefe de zona Norte.'); return; }
  el.hidden=false; document.body.style.overflow='hidden'; pintar(); cargar();
}
function cerrar(){ el.hidden=true; document.body.style.overflow=''; }

window.TEC={puede:puede, revisar:revisarPermiso, open:abrir, ocultar:cerrar};
if(NB&&NB.haySesion())revisarPermiso();
/* Lista para todas las apps (2026-12-16): cualquier usuario lee lote → técnico (tecnicos_lotes_mapa); se guarda en el equipo */
var KMAPA='canalabores-tecnicos-mapa', MAPA=null;
function nl(l){ l=String(l==null?'':l).trim().toUpperCase(); return /^\d+$/.test(l)?String(parseInt(l,10)):l; }
function leerMapa(){ if(MAPA)return MAPA; try{ var j=JSON.parse(localStorage.getItem(KMAPA)||'null'); if(j&&j.uid===uid())MAPA=j.m; }catch(e){} return MAPA; }
function armar(lista){ var m={}; (lista||[]).forEach(function(x){ m[x.hda+'|'+nl(x.lote)]=x.tecnico; }); return m; }
window.TEC.mapa=function(){ return leerMapa(); };
window.TEC.tecDe=function(hda,k){ var m=leerMapa(); if(!m)return null; var p=String(k||'').split('|'); return m[hda+'|'+nl(p[p.length-1])]||null; };
window.TEC.bajarMapa=function(){ if(!NB||!NB.rpc)return Promise.resolve(null);
  return NB.rpc('tecnicos_lotes_mapa').then(function(l){ if(!Array.isArray(l))return null; MAPA=armar(l);
    try{ localStorage.setItem(KMAPA,JSON.stringify({uid:uid(),m:MAPA})); }catch(e){} return MAPA; },function(){ return null; }); };
})();
