/* CañaLabores · Programación de riegos · Acceso con la base de datos (desde el 8-dic-2026, adaptado de aps-app/acceso.js).
   Usuarios y contraseñas: los mismos del Inventario (Supabase Auth, se administran en el Inventario).
   Quién ve: todo usuario activo; el tecnólogo solo sus suertes. Quién modifica: lo dice la base (tabla riegos_editores = Jefe de zona Norte).
   La versión anterior (claves de 4 números en el equipo) quedó en antes-base-de-datos/. */
(function(){
"use strict";
var NB=window.NUBE;
var ROLN={admin:'Administrador',jefe:'Jefe de zona',tec:'Tecnólogo',cons:'Consulta',perm:'Solo permisos'};
/* Lo que sale debajo del nombre (él, 2026-12-10): los jefes con su zona; los demás, el rol */
function cargoDe(u){ var C={u1:'Jefe de zona Norte',u6:'Jefe de zona Sur'}; return (u&&C[u.id])||(u&&ROLN[u.rol])||''; }
var KEY='canalabores-riegos-acceso-nube', A;
function leerA(){ try{ A=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ A=null; } if(!A)A={yo:null,riegos:{},grupos:[],lista:[]}; if(!A.lista||!A.lista.length)A.lista=NB.listaGuardada(); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(A)); }catch(e){} }
leerA(); if(!NB.haySesion()){ A.yo=null; }
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function ini(n){return String(n).split(/\s+/).map(function(w){return w.charAt(0);}).join('').slice(0,2).toUpperCase();}
function me(){ return (NB.haySesion()&&A.yo&&A.yo.activo)?A.yo:null; }
var EDITA={registrar_riego:1,notas:1,cambiar_tecnico:1,corregir_datos:1,cargar_inicial:1};
function permiso(p){ var u=me(), a=A.riegos||{}; if(!u||!a.ve)return false;
  if(p==='ver_riegos'||p==='descargar_excel'||p==='ver_historial')return true;
  if(EDITA[p])return !!a.edita; return false; } /* usuarios y contraseñas se administran en el Inventario */
function nh(s){ return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/^\s*\d+\s+/,'').replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim(); }
function cod3(c){ var s=String(c==null?'':c).trim(); return /^\d+$/.test(s)?('000'+parseInt(s,10)).slice(-3):s; }
/* Qué suertes ve: quien modifica y quien tiene «todo», todas; el tecnólogo, las que tiene asignadas en Riegos;
   los demás, las haciendas o suertes de sus grupos del Inventario («001  El Cairo (Base 1)» ↔ «El Cairo»). */
function alcanceDe(u,v,k){ if(!u)return false; if(u.todo||(A.riegos&&A.riegos.edita))return true;
  var hda=nh(v&&v.Hda), tec=v&&v.Sector;
  if(u.rol==='tec')return !!tec&&nh(tec)===nh(u.nombre);
  if(tec&&(u.sectores||[]).some(function(x){return nh(x)===nh(tec);}))return true;
  var ks=String(k||'').split('|');
  return (A.grupos||[]).some(function(g){ if((u.grupos||[]).indexOf(g.id)<0)return false;
    if((g.haciendas||[]).some(function(h){return nh(h)===hda;}))return true;
    return (g.suertes||[]).some(function(x){ var p=String(x).split('|'); return nh(p[0])===hda&&String(p[1]||'').trim().toUpperCase()===(ks[1]||''); }); }); }
function aplicarEstado(e){ e=e||{}; A.yo=e.yo||null; A.uid=NB.sesionUid(); A.riegos=e.riegos||{}; A.grupos=e.grupos||[]; save();
  /* Lista «Técnicos por lote» del Inventario (2026-12-16): manda sobre el técnico del Excel y el puesto en Riegos */
  if(e.tecLista){ try{ localStorage.setItem('riegos-tecnicos-lista',JSON.stringify({uid:A.uid,l:e.tecLista})); }catch(x){} } }
function cargarEstado(){ return NB.miEstado().then(aplicarEstado); }
function reglas(c){ return [[c.length>=8,'Mínimo 8 caracteres'],[/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(c),'Al menos una letra'],[/\d/.test(c),'Al menos un número']]; }

window.CLAPP={
  requiereLogin:true, nube:true,
  me:function(){var u=me();return u?{nombre:u.nombre,rol:u.rol}:null;},
  puede:function(p){ return permiso(p); },
  alcance:function(v,k){ return alcanceDe(me(),v,k); },
  /* «Salir» dentro de la app (2026-12-09, regla de él): vuelve al menú de aplicaciones sin cerrar la sesión.
     Antes sube lo pendiente; si no hay señal, avisa y se queda (para no perder cambios si luego se cierra la sesión en el menú). */
  alMenu:function(){
    var ir=function(){ location.href='../'; }, p=NB.pendientes(); if(!p){ ir(); return; }
    toast('Subiendo cambios a la base de datos…');
    Promise.race([Promise.resolve().then(function(){ return NB.sincronizar(); }).catch(function(){}),new Promise(function(r){ setTimeout(r,6000); })]).then(function(){
      var q=NB.pendientes(); if(!q){ ir(); return; }
      toast('Hay '+q+(q===1?' cambio':' cambios')+' sin subir a la base de datos. Conéctese a internet y espere a que diga «Guardado» antes de salir.'); }); },
    salir:function(){
    var p=NB.pendientes(); if(p){ toast('Hay '+p+(p===1?' cambio':' cambios')+' sin subir a la base de datos. Conéctese a internet y espere a que diga «Guardado» antes de salir.'); NB.sincronizar(); return; }
    /* La sesión es la del menú: «Salir» la cierra allá (con sus propias revisiones) */
    NB.olvidarBase(); A.yo=null; A.riegos={}; save(); if(window.RIE&&window.RIE.ocultar)window.RIE.ocultar(); location.href="../?salir=1"; },
  sesionVencida:function(){ A.yo=null; save(); if(window.RIE&&window.RIE.ocultar)window.RIE.ocultar(); abrirLogin(); toast('Su sesión se cerró. Entre de nuevo con su contraseña.'); },
  actualizar:function(){ return cargarEstado(); },
  etiqueta:function(){var u=me();return u?u.nombre+' · '+(cargoDe(u)||u.rol)+(A.riegos&&A.riegos.edita?'':' · solo consulta'):'';},
  cambiarClave:function(){ var u=me(); if(!u)return; if(window.RIE&&window.RIE.ocultar)window.RIE.ocultar(); L={paso:'cambiar',u:u.id,err:'',voluntario:true}; login.hidden=false; renderLogin(); }
};

/* ================= Estilos ================= */
var css=
'.acc{position:fixed;inset:0;z-index:100;background:var(--bg);color:var(--ink);font-family:var(--f-body);overflow-y:auto;padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(24px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}'+
'.acc[hidden]{display:none}'+
'.acc-card{max-width:460px;margin:6vh auto 0;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:22px;display:grid;gap:14px}'+
'.acc h1{font-family:var(--f-head);font-size:28px;margin:0;line-height:1.1}.acc h1 small{display:block;font:15px var(--f-body);color:var(--ink-3);margin-top:4px}'+
'.acc-u{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:14px;padding:10px 12px;cursor:pointer;min-height:64px}'+
'.acc-u:hover{border-color:var(--brand)}.acc-u b{display:block;font-size:17px}.acc-u small{color:var(--ink-3)}'+
'.acc-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font-family:var(--f-head);font-weight:700;font-size:18px;flex:none}'+
'.acc-pin{display:flex;justify-content:center;gap:14px}.acc-pin i{width:18px;height:18px;border-radius:50%;border:2px solid var(--brand)}.acc-pin i.on{background:var(--brand)}'+
'.acc-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.acc-keys button{height:60px;border-radius:12px;border:1px solid var(--line);background:var(--surface-2);font:700 26px var(--f-head);color:var(--ink);cursor:pointer}'+
'.acc-err{color:var(--bad);font-weight:700;text-align:center;min-height:22px}'+
'.acc-note{font-size:13px;color:var(--ink-3)}'+
'.acc-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:700 15px var(--f-body);cursor:pointer}'+
'.acc-btn.pri{background:var(--ok);border-color:var(--ok);color:#fff}.acc-btn.bad{color:var(--bad)}.acc-btn:disabled{opacity:.45;cursor:not-allowed}'+
'.acc-adm{padding:0}.acc-head{background:var(--dhead);color:var(--dhead-ink);padding:12px max(16px,env(safe-area-inset-right,0px)) 0 max(16px,env(safe-area-inset-left,0px));display:grid;gap:10px}'+
'.acc-head .top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}'+
'.acc-head h1 small{color:inherit;opacity:.75}'+
'.acc-head .acc-btn{background:transparent;color:inherit;border-color:rgba(255,255,255,.35)}'+
'.acc-tabs{display:flex;gap:4px;flex-wrap:wrap}.acc-tabs button{border:0;background:transparent;color:inherit;opacity:.75;font:700 15px var(--f-body);padding:10px 14px;border-radius:10px 10px 0 0;cursor:pointer;min-height:44px}'+
'.acc-tabs button[aria-pressed="true"]{background:var(--bg);color:var(--ink);opacity:1}'+
'.acc-body{padding:16px max(16px,env(safe-area-inset-right,0px)) 32px max(16px,env(safe-area-inset-left,0px));display:grid;grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:16px;align-items:start;max-width:1200px;margin:0 auto}'+
'.acc-body.full{grid-template-columns:minmax(0,1fr)}'+
'.acc-list{display:grid;gap:8px}.acc-li{display:flex;gap:10px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:10px 12px;cursor:pointer;color:var(--ink);font:inherit;width:100%}'+
'.acc-li[aria-pressed="true"]{outline:3px solid var(--brand);outline-offset:-2px}.acc-li b{display:block}.acc-li small{color:var(--ink-3);font-size:13px}.acc-li.off{opacity:.55}'+
'.acc-chip{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;background:var(--brand-soft);color:var(--brand);margin-left:6px;vertical-align:1px}'+
'.acc-panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px;display:grid;gap:14px;min-width:0}'+
'.acc-panel h2{margin:0;font-family:var(--f-head);font-size:22px}.acc-panel h3{margin:0;font-family:var(--f-head);font-size:18px}'+
'.acc-f{display:grid;gap:4px}.acc-f label{font-weight:700;font-size:14px}.acc-f input,.acc-f select{min-height:46px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:16px var(--f-body);background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box}'+
'.acc-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}'+
'.acc-ck{display:flex;gap:8px;align-items:center;font-size:15px;min-height:34px;cursor:pointer}.acc-ck input{width:20px;height:20px;flex:none}.acc-ck small{color:var(--ink-3)}'+
'.acc-cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 16px}'+
'.acc-hda{border:1px solid var(--line);border-radius:10px;padding:8px 12px;display:grid;gap:2px}.acc-hda > .acc-ck{font-weight:700}.acc-hda .acc-cols{padding-left:26px}'+
'.acc-seg{display:inline-flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden}.acc-seg button{border:0;background:var(--surface);color:var(--ink-2);font:700 14px var(--f-body);padding:0 14px;min-height:42px;cursor:pointer}.acc-seg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink)}'+
'.acc-sum{background:var(--brand-soft);color:var(--brand);border-radius:10px;padding:10px 12px;font-weight:700}'+
'.acc-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'+
'.acc-tw{overflow-x:auto}.acc table{border-collapse:collapse;width:100%;font-size:14px}.acc th,.acc td{padding:10px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle}.acc th.c,.acc td.c{text-align:center}.acc td small{display:block;color:var(--ink-3);font-size:12.5px}'+
'.acc td.c input{width:22px;height:22px}'+
'.acc-tags{display:flex;flex-wrap:wrap;gap:6px}.acc-tag{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:4px 6px 4px 10px;font-size:13px;background:var(--surface-2)}.acc-tag button{border:0;background:transparent;color:var(--bad);font-weight:700;cursor:pointer;min-width:24px;min-height:24px}'+
'.acc-res{max-height:200px;overflow:auto;border:1px solid var(--line);border-radius:10px}.acc-res button{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:var(--surface);color:var(--ink);padding:8px 10px;cursor:pointer;font:inherit}'+
'.acc-warn{background:var(--warn-bg);color:var(--warn);border-radius:10px;padding:10px 12px;font-size:14px}'+
'.acc-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--surface);padding:12px 18px;border-radius:12px;font-weight:700;z-index:120;max-width:90vw}'+
'@media (max-width:760px){.acc-body{grid-template-columns:minmax(0,1fr)}.acc-g2{grid-template-columns:1fr}}';
var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

/* ================= Entrada ================= */
var L={paso:'lista',u:null,err:''}, OCUP=false, cargandoLista=false;
var login=document.createElement('div'); login.className='acc'; login.hidden=true; login.setAttribute('role','dialog'); login.setAttribute('aria-label','Entrar');
document.body.appendChild(login);
var tst=null;
function toast(m){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='acc-toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var t=tst; setTimeout(function(){if(t.parentNode)t.remove();},3600); }
function uLista(id){ return (A.lista||[]).filter(function(x){return x.id===id;})[0]||(A.yo&&A.yo.id===id?A.yo:null); }
function cabU(u){ return '<div style="display:grid;justify-items:center;gap:6px"><span class="acc-av" style="background:'+esc(u.color||'#17324D')+';width:64px;height:64px;font-size:24px">'+esc(ini(u.nombre))+'</span><b style="font-size:20px">'+esc(u.nombre)+'</b><span class="acc-note">'+esc(cargoDe(u)||u.rol||'')+'</span></div>'; }
function renderLogin(){
  if(login.hidden)return;
  var h='<div class="acc-card">';
  if(L.paso==='lista'){
    var l=A.lista||[];
    h+='<h1>💧 Programación de riegos<small>¿Quién va a entrar? Toque su nombre.</small></h1>';
    if(!l.length)h+='<p class="acc-note">'+(cargandoLista?'Cargando usuarios…':'No se pudo traer la lista de usuarios. Revise la conexión a internet.')+'</p>';
    h+='<div style="display:grid;gap:8px">'+l.map(function(u){ return '<button class="acc-u" data-l="'+esc(u.id)+'"><span class="acc-av" style="background:'+esc(u.color||'#4A574E')+'">'+esc(ini(u.nombre))+'</span><span><b>'+esc(u.nombre)+'</b><small>'+esc(cargoDe(u)||u.rol||'')+'</small></span></button>'; }).join('')+'</div>'+
      '<p class="acc-note">Los mismos usuarios y contraseñas del Inventario. Si olvidó su contraseña, pídale al Administrador que la restablezca en el Inventario.</p>';
  } else if(L.paso==='clave'){
    var u=uLista(L.u)||{nombre:L.u};
    h+='<div class="acc-row"><button class="acc-btn" data-l="atras">← Atrás</button></div>'+cabU(u)+
      '<form class="acc-f" data-form="clave" autocomplete="on"><label for="accC">Contraseña</label><input id="accC" type="password" autocomplete="current-password" required>'+
      '<div class="acc-err" role="alert">'+esc(L.err)+'</div><button class="acc-btn pri" type="submit"'+(OCUP?' disabled':'')+'>'+(OCUP?'Entrando…':'Entrar')+'</button></form>';
  } else if(L.paso==='cambiar'){
    var u2=uLista(L.u)||me()||{nombre:''};
    h+=cabU(u2)+'<p>'+(L.voluntario?'Cambie su contraseña.':'Antes de seguir, cambie la contraseña temporal por una suya.')+'</p>'+
      '<form class="acc-f" data-form="cambiar" style="gap:10px">'+(L.voluntario?'<label for="accA">Contraseña actual</label><input id="accA" type="password" autocomplete="current-password" required>':'')+
      '<label for="accN">Contraseña nueva</label><input id="accN" type="password" autocomplete="new-password" required>'+
      '<label for="accN2">Repita la contraseña nueva</label><input id="accN2" type="password" autocomplete="new-password" required>'+
      '<p class="acc-note">Mínimo 8 caracteres, con letras y números. Es la misma contraseña del Inventario.</p>'+
      '<div class="acc-err" role="alert">'+esc(L.err)+'</div><div class="acc-row">'+(L.voluntario?'<button class="acc-btn" type="button" data-l="volver">Cancelar</button>':'')+
      '<button class="acc-btn pri" type="submit" style="flex:1"'+(OCUP?' disabled':'')+'>'+(OCUP?'Guardando…':'Guardar contraseña')+'</button></div></form>';
  }
  login.innerHTML=h+'<p class="acc-note" style="text-align:center">CAVI · datos guardados en la base de datos</p></div>';
  var f=login.querySelector('input'); if(f)f.focus();
}
function errTxt(e,def){ if(NB.sinRed(e))return 'Sin conexión a internet. Para entrar se necesita señal (después la app funciona sin internet).';
  if(e&&(e.status===400||e.code==='invalid_credentials'))return 'Contraseña incorrecta.'; return def||(e&&e.message)||'No se pudo entrar.'; }
login.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-l]'); if(!t)return; var l=t.getAttribute('data-l');
  if(l==='atras'){ L={paso:'lista',u:null,err:''}; renderLogin(); return; }
  if(l==='volver'){ login.hidden=true; entrar(); return; }
  L={paso:'clave',u:l,err:''}; renderLogin();
});
login.addEventListener('submit',function(ev){
  ev.preventDefault(); if(OCUP)return; var f=ev.target.getAttribute('data-form'), g=function(id){var x=login.querySelector('#'+id);return x?x.value:'';};
  if(f==='clave'){ var c=g('accC'); if(!c){ L.err='Escriba su contraseña.'; renderLogin(); return; }
    OCUP=true; L.err=''; renderLogin();
    NB.entrar(L.u,c).then(cargarEstado).then(function(){ OCUP=false;
      if(!A.yo){ NB.salir(); L.err='Su usuario no tiene perfil en la base de datos. Hable con el Administrador.'; renderLogin(); return; }
      if(!A.yo.activo){ NB.salir(); A.yo=null; save(); L.err='Su usuario está desactivado. Hable con el Administrador.'; renderLogin(); return; }
      if(A.yo.debe_cambiar){ L={paso:'cambiar',u:A.yo.id,err:''}; renderLogin(); return; }
      L={paso:'lista',u:null,err:''}; login.hidden=true; entrar();
    },function(e){ OCUP=false; if(NB.haySesion()&&!A.yo)NB.salir(); L.err=errTxt(e); renderLogin(); });
    return; }
  if(f==='cambiar'){ var n=g('accN'), n2=g('accN2'), act=g('accA'), mal=reglas(n).filter(function(r){return !r[0];});
    if(mal.length){ L.err=mal.map(function(r){return r[1];}).join(' · '); renderLogin(); return; }
    if(n!==n2){ L.err='Las dos contraseñas nuevas no coinciden.'; renderLogin(); return; }
    OCUP=true; L.err=''; renderLogin();
    var p=L.voluntario?NB.entrar(A.yo.id,act).catch(function(e){ if(e&&(e.status===400||e.code==='invalid_credentials'))e.claveMala=true; throw e; }):Promise.resolve();
    p.then(function(){ return NB.cambiarClave(n); }).then(cargarEstado).then(function(){ OCUP=false; L={paso:'lista',u:null,err:''}; login.hidden=true; toast('Contraseña cambiada. Úsela también en el Inventario.'); entrar(); },
      function(e){ OCUP=false; L.err=e&&e.claveMala?'La contraseña actual no es correcta.':e&&e.code==='weak_password'?'La contraseña nueva es muy débil. Use al menos 8 caracteres con letras y números.':errTxt(e,'No se pudo cambiar la contraseña: '+(e&&e.message)); renderLogin(); });
  }
});
function abrirLogin(){ login.hidden=false; if(L.paso!=='cambiar')L={paso:'lista',u:null,err:''}; renderLogin();
  if(!cargandoLista){ cargandoLista=!(A.lista&&A.lista.length); NB.usuariosLogin().then(function(l){ A.lista=l; save(); cargandoLista=false; if(L.paso==='lista')renderLogin(); },function(){ cargandoLista=false; if(L.paso==='lista')renderLogin(); }); } }
function entrar(){
  var u=me(); if(!u){ abrirLogin(); return; }
  if(u.debe_cambiar){ login.hidden=false; L={paso:'cambiar',u:u.id,err:''}; renderLogin(); return; }
  if(!permiso('ver_riegos')){ toast('Su usuario no tiene permiso para ver la programación de riegos.'); NB.salir(); A.yo=null; save(); abrirLogin(); return; }
  if(window.RIE){ window.RIE.open(); }
}
/* Al abrir: si ya hay sesión en este equipo, entra directo (también sin internet) y actualiza permisos en segundo plano */
window.RIE_LOGIN=true;
window.RIE_MENU=true; /* el menú de inicio (raíz del sitio) lleva a Inventario, APS o Riegos; Salir cierra también la sesión del menú */
function arrancar(){
  if(A.yo&&(!NB.haySesion()||NB.sesionUid()!==A.uid)){ A.yo=null; save(); NB.olvidarBase(); } /* la sesión del menú es de otro usuario (o se cerró) */
  if(me()){ entrar(); cargarEstado().then(function(){ if(!permiso('ver_riegos')){ window.CLAPP.salir(); return; } if(window.RIE&&window.RIE.refrescar)window.RIE.refrescar(); },function(e){ if(e&&e.sesionVencida)window.CLAPP.sesionVencida(); }); }
  else if(NB.haySesion()){ cargarEstado().then(function(){ if(me())entrar(); else abrirLogin(); },function(){ abrirLogin(); }); } /* viene del menú de inicio: sesión ya abierta con la contraseña */
  else abrirLogin();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar); else arrancar();
})();
