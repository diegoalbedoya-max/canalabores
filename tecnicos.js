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

function ic(k,s,w){ return window.DIB&&window.DIB.ic?window.DIB.ic(k,s,w):''; }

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
/* Personas y pase masivo (2026-12-19) */
'.tec-tabs{display:flex;gap:6px;margin:2px 0 12px;border-bottom:1px solid var(--line)}'+
'.tec-tabs button{border:0;background:transparent;padding:10px 14px;font:700 16px var(--f-body);color:var(--ink-3);border-bottom:3px solid transparent;cursor:pointer;min-height:44px}'+
'.tec-tabs button[aria-pressed=true]{color:var(--brand);border-bottom-color:var(--brand)}'+
'.tec-row.sel{grid-template-columns:auto minmax(0,1fr) minmax(170px,240px)}.tec-row input[type=checkbox]{width:22px;height:22px;accent-color:var(--brand)}'+
'.tec-bulk{position:sticky;top:64px;z-index:1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--brand-soft);border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin-bottom:10px}'+
'.tec-bulk span{font-weight:700;flex:1 1 200px}.tec-bulk select{min-height:44px;border:1px solid var(--line);border-radius:10px;padding:6px 8px;background:var(--surface);color:var(--ink);font:inherit}'+
'.tec-btn.pri{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}.tec-btn.mal{color:var(--bad)}'+
'.tec-p{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center;margin-bottom:8px}'+
'.tec-p b{font-family:var(--f-head);font-size:19px}.tec-p small{display:block;color:var(--ink-3);font-size:14px}'+
'.tec-p .tec-acc{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.tec-p.ret{opacity:.75;background:var(--surface-2)}'+
'.tec-us{display:inline-block;margin-top:4px;font-size:13px;font-weight:700;padding:2px 8px;border-radius:999px}'+
'.tec-us.ok{background:var(--ok-bg);color:var(--ok)}.tec-us.no{background:var(--warn-bg);color:var(--warn)}.tec-us.off{background:var(--na-bg);color:var(--na)}'+
'.tec-m{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}'+
'.tec-m>div{background:var(--surface);color:var(--ink);border-radius:14px;max-width:460px;width:100%;padding:18px;max-height:90vh;overflow:auto}'+
'.tec-m h2{margin:0 0 10px;font-family:var(--f-head);font-size:22px}.tec-m label{display:block;font-weight:700;margin:10px 0 4px}'+
'.tec-m input[type=text],.tec-m input[type=tel],.tec-m select{width:100%;min-height:46px;border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface-2);color:var(--ink);font:inherit;box-sizing:border-box}'+
'.tec-m .chk{display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:12px}.tec-m .chk input{width:22px;height:22px;flex:none;accent-color:var(--brand)}'+
'.tec-m .bt{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}'+
'.tec-clave{font:700 26px ui-monospace,Menlo,monospace;letter-spacing:2px;background:var(--brand-soft);border-radius:10px;padding:10px;text-align:center;margin:8px 0}'+
'@media (max-width:560px){.tec-row{grid-template-columns:1fr}.tec-row.sel{grid-template-columns:auto minmax(0,1fr)}.tec-row.sel select{grid-column:1/-1}.tec-p{grid-template-columns:1fr}.tec-p .tec-acc{justify-content:flex-start}.tec-bulk{top:58px}}';
document.head.appendChild(css);
var el=document.createElement('div'); el.className='tec'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Técnicos por lote');
function montar(){ if(!el.parentNode)document.body.appendChild(el); }
if(document.body)montar(); else document.addEventListener('DOMContentLoaded',montar);

var D=leer(KD,null); /* {lotes:[…], log:[…]} última copia vista */
var U={q:'',hda:'',tec:'',verLog:false,estado:'',vista:'lotes',marc:{},modal:null};
var tst=null;
function toast(m){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='tec-toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var t=tst; setTimeout(function(){ if(t===tst){t.remove();tst=null;} },3500); }

/* Técnicos activos: de la lista de personas (SQL 10); si la base aún no la trae, los que tienen lotes */
function personas(){ return D&&Array.isArray(D.tecnicos)?D.tecnicos:null; }
function tecnicos(){ var s={}, P=personas(); if(P)P.forEach(function(t){ if(t.activo)s[t.nombre]=1; }); else (D&&D.lotes||[]).forEach(function(l){ if(l.tecnico)s[l.tecnico]=1; }); return Object.keys(s).sort(function(a,b){return a.localeCompare(b,'es');}); }
function lotesDe(t){ return (D&&D.lotes||[]).filter(function(x){ return norm(x.tecnico)===norm(t); }); }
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
    el.innerHTML='<div class="tec-head"><span class="inv-logo">'+ic('tec',36,2)+'</span><h1>Técnicos por lote<small>Solo usted lo ve<span class="lg"> · cambie el técnico y queda guardado</span></small></h1>'+(window.DIB&&window.DIB.pl||'')+
      '<button class="tec-btn" data-a="recargar" title="Traer la lista de la base de datos" aria-label="Actualizar la lista">'+ic('sync')+'</button>'+
      '<button class="tec-btn" data-a="salir" aria-label="Salir">'+ic('salir')+'<span class="lbl">Salir</span></button></div>'+
      '<div class="tec-tabs" role="group" aria-label="Vista">'+
      '<button data-vista="lotes" aria-pressed="'+(U.vista==='lotes')+'">Lotes</button><button data-vista="personas" aria-pressed="'+(U.vista==='personas')+'">Técnicos</button></div><div class="tec-wrap">'+
      (U.vista==='lotes'?'<div id="tecResumen"></div>'+
      '<div class="tec-fil"><div class="inv-search">'+ic('busca',24)+'<input id="tecQ" type="search" inputmode="search" placeholder="Buscar lote, suerte o hacienda" value="'+esc(U.q)+'" aria-label="Buscar lote"></div>'+
      '<select id="tecH" aria-label="Hacienda"></select></div><div id="tecBulk"></div>':'')+
      '<div id="tecLista"></div><div id="tecPie"></div></div><div id="tecModal"></div>';
  }
  pintarPartes(); pintarModal();
}
function opcTec(sel,excepto){ return tecnicos().filter(function(t){ return t!==excepto; }).map(function(t){ return '<option'+(t===sel?' selected':'')+'>'+esc(t)+'</option>'; }).join(''); }
/* Pase de varios lotes a la vez: los marcados o, si no hay marcados, todos los que se ven con el filtro */
function pintarBulk(f){ var bk=el.querySelector('#tecBulk'); if(!bk)return; f=f||filtrados();
  var s0=el.querySelector('#tecA'), v0=s0?s0.value:'', nm=Object.keys(U.marc).length, cuantos=nm||f.length, pl=cuantos===1?'':'s';
  var que=nm?'marcado'+pl:(U.tec||U.hda||U.q?'que se ven':'de la lista');
  bk.innerHTML=(f.length?'<div class="tec-bulk"><span><b>Pasar varios lotes a la vez</b>'+cuantos+' lote'+pl+' '+que+(U.tec&&!nm?' de '+esc(U.tec):'')+(U.hda&&!nm?' · '+esc(hdaCorta(U.hda)):'')+'</span>'+
    '<select id="tecA" aria-label="Pasar a"><option value="">Pasar a…</option>'+opcTec(v0,nm?'':U.tec)+'</select>'+
    '<button class="tec-btn pri" data-a="pasar">Pasar</button>'+(nm?'<button class="tec-btn" data-a="desmarcar">Quitar marcas</button>':'')+'</div>':''); }
function pintarPartes(){
  if(U.vista==='personas'){ pintarPersonas(); return; }
  var res=el.querySelector('#tecResumen'), sh=el.querySelector('#tecH'), lst=el.querySelector('#tecLista'), pie=el.querySelector('#tecPie'), bk=el.querySelector('#tecBulk');
  if(!res)return;
  if(!D){ res.innerHTML=''; bk.innerHTML=''; lst.innerHTML='<p class="tec-note">'+(U.estado==='cargando'?'Trayendo la lista de la base de datos…':esc(U.estado||'Sin datos.'))+'</p>'; pie.innerHTML=''; return; }
  var ts=tecnicos(), todos=D.lotes||[];
  /* resumen por técnico (toque para filtrar); también los que tienen lotes y ya no están activos */
  var conL={}; todos.forEach(function(x){ conL[x.tecnico]=1; }); var tr=ts.concat(Object.keys(conL).filter(function(t){ return ts.indexOf(t)<0; }));
  res.innerHTML='<div class="tec-res">'+tr.map(function(t){ var l=lotesDe(t), a=l.reduce(function(s,x){return s+Number(x.area||0);},0);
      return '<button class="tec-k" data-tec="'+esc(t)+'" aria-pressed="'+(U.tec===t)+'"><b>'+esc(t)+'</b><span>'+l.length+' lotes · '+nf(a,1)+' ha</span></button>'; }).join('')+'</div>';
  sh.innerHTML='<option value="">Todas las haciendas</option>'+haciendas().map(function(h){ return '<option value="'+esc(h)+'"'+(U.hda===h?' selected':'')+'>'+esc(hdaCorta(h))+'</option>'; }).join('');
  var f=filtrados(), html='', ult='';
  pintarBulk(f);
  f.forEach(function(l){
    if(l.hda!==ult){ html+=(ult?'</div>':''); ult=l.hda; html+='<div class="tec-grp">'+esc(hdaCorta(l.hda))+' <small style="font-weight:400;color:var(--ink-3)">('+esc(l.hda.slice(0,3))+')</small></div><div class="tec-gl">'; }
    var k=l.hda+'|'+l.lote, act=ts.indexOf(l.tecnico)>=0;
    html+='<div class="tec-row sel" data-k="'+esc(k)+'"><input type="checkbox" data-m="'+esc(k)+'" aria-label="Marcar lote '+esc(l.lote)+'"'+(U.marc[k]?' checked':'')+'>'+
      '<b>'+esc(l.lote)+'</b><small>'+esc([l.suerte,l.sector].filter(Boolean).join(' · '))+(l.area!=null?'<br>'+nf(l.area,2)+' ha':'')+'</small>'+
      '<select aria-label="Técnico del lote '+esc(l.lote)+'">'+(act?'':'<option selected>'+esc(l.tecnico)+' (retirado)</option>')+opcTec(l.tecnico)+'</select></div>';
  });
  lst.innerHTML=f.length?'<div class="tec-list">'+html+'</div></div>':'<p class="tec-note">Ningún lote coincide con la búsqueda.</p>';
  var log=D.log||[];
  pie.innerHTML='<p class="tec-note">'+f.length+' de '+todos.length+' lotes'+(U.tec?' · '+esc(U.tec)+' <button class="tec-btn" data-a="todos" style="min-height:32px;padding:4px 10px">Ver todos</button>':'')+'</p>'+
    (log.length?'<details'+(U.verLog?' open':'')+' id="tecLogD"><summary style="cursor:pointer;font-weight:700">Últimos cambios ('+log.length+')</summary><div class="tec-log">'+
      log.slice(0,60).map(function(c){ return '<div>'+esc(fecha(c.t))+' · '+esc(hdaCorta(c.hda))+' lote '+esc(c.lote)+': '+esc(c.antes||'—')+' → <b>'+esc(c.despues)+'</b> · '+esc(c.por||'')+'</div>'; }).join('')+'</div></details>':'');
}
/* Pestaña «Técnicos»: agregar, retirar, reactivar, corregir nombre y unir con su usuario */
function pintarPersonas(){
  var lst=el.querySelector('#tecLista'), pie=el.querySelector('#tecPie'); if(!lst)return;
  if(!D){ lst.innerHTML='<p class="tec-note">'+(U.estado==='cargando'?'Trayendo la lista de la base de datos…':esc(U.estado||'Sin datos.'))+'</p>'; pie.innerHTML=''; return; }
  var P=personas();
  if(!P){ lst.innerHTML='<p class="tec-note">La base de datos todavía no tiene la lista de técnicos. Falta correr el SQL «10-tecnicos-personas».</p>'; pie.innerHTML=''; return; }
  function us(t){ var u=t.usuario; if(!u)return '<span class="tec-us no">Sin usuario: no puede entrar a la app</span>';
    if(!u.activo)return '<span class="tec-us off">Usuario desactivado</span>'; if(u.rol!=='tec')return '<span class="tec-us no">Su usuario no es de Técnico</span>'; return '<span class="tec-us ok">Tiene usuario · ve sus suertes</span>'; }
  function fila(t){ var n=lotesDe(t.nombre), a=n.reduce(function(s,x){return s+Number(x.area||0);},0);
    return '<div class="tec-p'+(t.activo?'':' ret')+'"><div><b>'+esc(t.nombre)+(t.activo?'':' · retirado')+'</b><small>'+n.length+' lotes · '+nf(a,1)+' ha'+(t.celular?' · Celular '+esc(t.celular):'')+'</small>'+us(t)+'</div><div class="tec-acc">'+
      (t.activo?
        (!t.usuario?'<button class="tec-btn" data-p="usuario" data-n="'+esc(t.nombre)+'">Crear usuario</button>':'')+
        '<button class="tec-btn" data-p="editar" data-n="'+esc(t.nombre)+'">Editar</button>'+
        (n.length?'<button class="tec-btn" data-p="pasarTodo" data-n="'+esc(t.nombre)+'">Pasar sus lotes</button>':'')+
        '<button class="tec-btn mal" data-p="retirar" data-n="'+esc(t.nombre)+'">Retirar</button>'
      :'<button class="tec-btn" data-p="reactivar" data-n="'+esc(t.nombre)+'">Reactivar</button>')+'</div></div>'; }
  var act=P.filter(function(t){return t.activo;}), ret=P.filter(function(t){return !t.activo;});
  lst.innerHTML='<div class="tec-fil"><button class="tec-btn pri" data-p="agregar">Agregar técnico</button><span class="tec-note" style="margin:0">'+act.length+' activos'+(ret.length?' · '+ret.length+' retirados':'')+'</span></div>'+
    act.map(fila).join('')+(ret.length?'<h3 style="font-family:var(--f-head);margin:16px 0 8px">Retirados</h3>'+ret.map(fila).join(''):'');
  var cb=D.cambios||[];
  pie.innerHTML='<p class="tec-note">El técnico se une con su usuario por el nombre: deben escribirse igual. Los cambios se ven en Inventario, Riegos y Formulaciones la próxima vez que cada persona entre.</p>'+
    (cb.length?'<details><summary style="cursor:pointer;font-weight:700">Cambios de técnicos ('+cb.length+')</summary><div class="tec-log">'+cb.slice(0,60).map(function(c){ return '<div>'+esc(fecha(c.t))+' · '+esc({agregar:'Agregado',retirar:'Retirado',reactivar:'Reactivado',nombre:'Nombre',usuario:'Usuario',pasar:'Lotes pasados'}[c.accion]||c.accion)+': <b>'+esc(c.detalle||'')+'</b> · '+esc(c.por||'')+'</div>'; }).join('')+'</div></details>':'');
}
function pintarModal(){
  var m=el.querySelector('#tecModal'); if(!m)return; var M=U.modal; if(!M){ m.innerHTML=''; return; }
  var h='';
  if(M.tipo==='agregar')h='<h2>Agregar técnico</h2><label for="tmN">Nombre completo</label><input id="tmN" type="text" autocomplete="off" placeholder="Ej. Juan Pérez">'+
    '<label for="tmC">Celular (opcional)</label><input id="tmC" type="tel" inputmode="tel" autocomplete="off">'+
    '<label class="chk"><input id="tmU" type="checkbox" checked><span>Crear su usuario para que entre a la app y vea sus suertes (rol Técnico)</span></label>'+
    '<div class="bt"><button class="tec-btn" data-m="cerrar">Cancelar</button><button class="tec-btn pri" data-m="agregarOk">Agregar</button></div>';
  if(M.tipo==='editar'){ var t=(personas()||[]).filter(function(x){return x.nombre===M.n;})[0]||{};
    h='<h2>'+esc(M.n)+'</h2><label for="tmN">Nombre (corríjalo si está mal escrito)</label><input id="tmN" type="text" autocomplete="off" value="'+esc(M.n)+'">'+
    '<label for="tmC">Celular</label><input id="tmC" type="tel" inputmode="tel" autocomplete="off" value="'+esc(t.celular||'')+'">'+
    '<p class="tec-note">Si cambia el nombre, cambia en todos sus lotes'+(t.usuario?' y en su usuario':'')+'.</p>'+
    '<div class="bt"><button class="tec-btn" data-m="cerrar">Cancelar</button><button class="tec-btn pri" data-m="editarOk">Guardar</button></div>'; }
  if(M.tipo==='retirar'){ var nl0=lotesDe(M.n).length, t2=(personas()||[]).filter(function(x){return x.nombre===M.n;})[0]||{};
    h='<h2>Retirar a '+esc(M.n)+'</h2>'+(nl0?'<label for="tmA">Pasar sus '+nl0+' lotes a</label><select id="tmA"><option value="">Elija el técnico…</option>'+opcTec('',M.n)+'</select>':'<p class="tec-note">No tiene lotes asignados.</p>')+
    (t2.usuario&&t2.usuario.activo?'<label class="chk"><input id="tmU" type="checkbox" checked><span>Desactivar su usuario: ya no podrá entrar a la app</span></label>':'')+
    '<p class="tec-note">Queda en «Retirados» con su historial. Se puede reactivar.</p>'+
    '<div class="bt"><button class="tec-btn" data-m="cerrar">Cancelar</button><button class="tec-btn pri" data-m="retirarOk">Retirar</button></div>'; }
  if(M.tipo==='pasarTodo')h='<h2>Pasar los lotes de '+esc(M.n)+'</h2><p class="tec-note">'+lotesDe(M.n).length+' lotes. Él sigue en la lista, sin lotes.</p><label for="tmA">Pasarlos a</label><select id="tmA"><option value="">Elija el técnico…</option>'+opcTec('',M.n)+'</select>'+
    '<div class="bt"><button class="tec-btn" data-m="cerrar">Cancelar</button><button class="tec-btn pri" data-m="pasarTodoOk">Pasar</button></div>';
  if(M.tipo==='reactivar'){ var t3=(personas()||[]).filter(function(x){return x.nombre===M.n;})[0]||{};
    h='<h2>Reactivar a '+esc(M.n)+'</h2>'+(t3.usuario&&!t3.usuario.activo?'<label class="chk"><input id="tmU" type="checkbox" checked><span>Reactivar también su usuario</span></label>':'')+
    '<p class="tec-note">Vuelve a la lista para asignarle lotes.</p><div class="bt"><button class="tec-btn" data-m="cerrar">Cancelar</button><button class="tec-btn pri" data-m="reactivarOk">Reactivar</button></div>'; }
  if(M.tipo==='usuario')h='<h2>Crear usuario para '+esc(M.n)+'</h2><p class="tec-note">Podrá entrar a la app con el rol Técnico y verá solo sus suertes.</p><div class="bt"><button class="tec-btn" data-m="cerrar">Cancelar</button><button class="tec-btn pri" data-m="usuarioOk">Crear usuario</button></div>';
  if(M.tipo==='clave')h='<h2>Usuario creado</h2><p>'+esc(M.n)+' ya puede entrar: toca su nombre en la pantalla de entrada y escribe esta clave temporal. La app le pide cambiarla la primera vez.</p><div class="tec-clave">'+esc(M.clave)+'</div><p class="tec-note">Anótela ahora: no se vuelve a mostrar. Si se pierde, se restablece en Usuarios.</p><div class="bt"><button class="tec-btn pri" data-m="cerrar">Listo</button></div>';
  m.innerHTML='<div class="tec-m" data-m="fondo"><div role="dialog" aria-modal="true">'+h+'</div></div>';
  var f=m.querySelector('#tmN'); if(f)setTimeout(function(){ f.focus(); },30);
}
function cargar(){
  U.estado='cargando'; if(!D)pintar();
  return NB.rpc('tecnicos_lotes_listar').then(function(r){ D={lotes:r&&r.lotes||[],log:r&&r.log||[],tecnicos:r&&Array.isArray(r.tecnicos)?r.tecnicos:null,cambios:r&&r.cambios||[]}; escribir(KD,D); U.estado='';
      Object.keys(U.marc).forEach(function(k){ if(!(D.lotes||[]).some(function(l){ return l.hda+'|'+l.lote===k; }))delete U.marc[k]; }); pintar(); },
    function(e){ U.estado=NB.sinRed&&NB.sinRed(e)?'Sin señal: no se pudo traer la lista. Se muestra la última copia guardada en este equipo.':'No se pudo traer la lista: '+(e&&e.message||e);
      if(D)toast(U.estado); pintar(); });
}
function errTxt(e){ return NB.sinRed&&NB.sinRed(e)?'Sin señal: no se guardó. Intente de nuevo con señal.':'No se guardó: '+String(e&&e.message||e).replace(/^.*?:\s*(?=[A-ZÁÉÍÓÚ0-9«])/,''); }
/* Después de cada cambio: traer la lista de nuevo y avisar a las apps (mapa lote → técnico) */
function despues(msg){ if(window.TEC.bajarMapa)window.TEC.bajarMapa(); return cargar().then(function(){ if(msg)toast(msg); }); }
function guardar(hda,lote,tecnico,fila,sel,antes){
  fila.classList.remove('ok','mal'); sel.disabled=true;
  NB.rpc('tecnicos_lotes_guardar',{p:[{hda:hda,lote:lote,tecnico:tecnico}]}).then(function(){
    var l=(D.lotes||[]).filter(function(x){return x.hda===hda&&x.lote===lote;})[0];
    if(l){ (D.log=D.log||[]).unshift({hda:hda,lote:lote,antes:l.tecnico,despues:tecnico,por:'usted',t:new Date().toISOString()}); l.tecnico=tecnico; }
    escribir(KD,D); if(window.TEC.bajarMapa)window.TEC.bajarMapa(); sel.disabled=false; fila.classList.add('ok'); toast('Lote '+lote+' · '+hdaCorta(hda)+': '+tecnico);
    setTimeout(function(){ pintarPartes(); },900);
  },function(e){
    sel.disabled=false; sel.value=antes; fila.classList.add('mal'); toast(errTxt(e));
  });
}
var ocupado=false;
function llamar(fn,args,ok){ if(ocupado)return; ocupado=true;
  NB.rpc(fn,args).then(function(r){ ocupado=false; ok(r); },function(e){ ocupado=false; toast(errTxt(e)); }); }
function vModal(id){ var x=el.querySelector('#'+id); return x?(x.type==='checkbox'?x.checked:x.value.trim()):null; }

el.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-a],[data-tec],[data-vista],[data-p],[data-m]'); if(!b)return;
  if(b.hasAttribute('data-m')&&b.tagName!=='INPUT'){ var m=b.getAttribute('data-m'), M=U.modal;
    if(m==='fondo'){ if(ev.target===b&&M&&M.tipo!=='clave'){ U.modal=null; pintarModal(); } return; }
    if(m==='cerrar'){ U.modal=null; pintarModal(); return; }
    if(m==='agregarOk'){ var n=vModal('tmN'); if(!n){ toast('Escriba el nombre'); return; }
      if(tecnicos().some(function(t){ return norm(t)===norm(n); })){ toast('Ya existe el técnico '+n); return; }
      llamar('tecnicos_personas',{p:{accion:'agregar',nombre:n,celular:vModal('tmC')||'',usuario:!!vModal('tmU')}},function(r){
        U.modal=r&&r.clave?{tipo:'clave',n:n,clave:r.clave}:null; pintarModal(); despues(r&&r.existia?n+' agregado · ya tenía usuario':n+' agregado'); }); return; }
    if(m==='editarOk'){ var nn=vModal('tmN'); if(!nn){ toast('Escriba el nombre'); return; }
      llamar('tecnicos_personas',{p:{accion:'editar',nombre:M.n,nuevo:nn,celular:vModal('tmC')||''}},function(){ U.modal=null; if(U.tec===M.n)U.tec=nn; pintarModal(); despues('Guardado'); }); return; }
    if(m==='retirarOk'){ var a=vModal('tmA'); if(a===''){ toast('Elija a quién pasar sus lotes'); return; }
      llamar('tecnicos_personas',{p:{accion:'retirar',nombre:M.n,a:a||'',usuario:!!vModal('tmU')}},function(r){ U.modal=null; if(U.tec===M.n)U.tec=''; pintarModal(); despues(M.n+' retirado'+(r&&r.lotes?' · '+r.lotes+' lotes pasados a '+a:'')); }); return; }
    if(m==='pasarTodoOk'){ var a2=vModal('tmA'); if(!a2){ toast('Elija el técnico'); return; }
      llamar('tecnicos_lotes_pasar',{p:{a:a2,de:M.n}},function(n2){ U.modal=null; pintarModal(); despues(n2+' lotes pasados a '+a2); }); return; }
    if(m==='reactivarOk'){ llamar('tecnicos_personas',{p:{accion:'reactivar',nombre:M.n,usuario:!!vModal('tmU')}},function(){ U.modal=null; pintarModal(); despues(M.n+' reactivado'); }); return; }
    if(m==='usuarioOk'){ llamar('tecnicos_personas',{p:{accion:'usuario',nombre:M.n}},function(r){ U.modal=r&&r.clave?{tipo:'clave',n:M.n,clave:r.clave}:null; pintarModal(); despues(r&&r.existia?'Ya tenía usuario: quedó unido':'Usuario creado'); }); return; }
    return; }
  if(b.hasAttribute('data-vista')){ U.vista=b.getAttribute('data-vista'); pintar(); return; }
  if(b.hasAttribute('data-p')){ var p=b.getAttribute('data-p'); U.modal={tipo:p,n:b.getAttribute('data-n')||''}; pintarModal(); return; }
  if(b.hasAttribute('data-tec')){ var t=b.getAttribute('data-tec'); U.tec=U.tec===t?'':t; U.marc={}; pintarPartes(); return; }
  var a0=b.getAttribute('data-a');
  if(a0==='salir'){ cerrar(); if(window.CLAPP&&window.CLAPP.menu)window.CLAPP.menu(); return; }
  if(a0==='recargar'){ cargar().then(function(){ if(!U.estado)toast('Lista al día'); }); return; }
  if(a0==='todos'){ U.tec=''; U.marc={}; pintarPartes(); return; }
  if(a0==='desmarcar'){ U.marc={}; pintarPartes(); return; }
  if(a0==='pasar'){ var dest=vModal('tecA'); if(!dest){ toast('Elija a qué técnico pasar los lotes'); return; }
    var ks=Object.keys(U.marc), ls=ks.length?ks.map(function(k){ var i=k.indexOf('|'); return {hda:k.slice(0,i),lote:k.slice(i+1)}; }):filtrados().map(function(l){ return {hda:l.hda,lote:l.lote}; });
    if(!ls.length)return;
    if(!confirm('¿Pasar '+ls.length+' lote'+(ls.length===1?'':'s')+' a '+dest+'?'))return;
    llamar('tecnicos_lotes_pasar',{p:{a:dest,lotes:ls}},function(n){ U.marc={}; despues((n||0)+' lotes pasados a '+dest); }); return; }
});
el.addEventListener('input',function(ev){ if(ev.target.id==='tecQ'){ U.q=ev.target.value; U.marc={}; pintarPartes(); } });
el.addEventListener('toggle',function(ev){ if(ev.target.id==='tecLogD')U.verLog=ev.target.open; },true);
el.addEventListener('keydown',function(ev){ if(ev.key==='Escape'&&U.modal&&U.modal.tipo!=='clave'){ U.modal=null; pintarModal(); } });
el.addEventListener('change',function(ev){
  var t=ev.target;
  if(t.id==='tecH'){ U.hda=t.value; U.marc={}; pintarPartes(); return; }
  if(t.hasAttribute('data-m')&&t.type==='checkbox'){ var k0=t.getAttribute('data-m'); if(t.checked)U.marc[k0]=1; else delete U.marc[k0]; pintarBulk(); return; }
  var fila=t.closest('.tec-row'); if(!fila||t.tagName!=='SELECT')return;
  var k=fila.getAttribute('data-k'), i=k.indexOf('|'), hda=k.slice(0,i), lote=k.slice(i+1);
  var l=(D.lotes||[]).filter(function(x){return x.hda===hda&&x.lote===lote;})[0], antes=l?l.tecnico:'';
  var nuevo=t.value;
  if(nuevo===antes||/ \(retirado\)$/.test(nuevo))return;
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
