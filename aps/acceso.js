/* CañaLabores · Resumen APS (adecuación, preparación y siembra) · Acceso: usuarios, roles, permisos por objeto y grupos de datos (haciendas, sectores, suertes).
   Copiado de riegos-app/acceso.js y adaptado: la app es independiente (sus propios usuarios y datos).
   Prototipo: todo se guarda en este equipo. En la versión con servidor estas mismas reglas las aplica la base de datos. */
(function(){
"use strict";

/* ================= Catálogo ================= */
var ROLES=[['admin','Administrador'],['jefe','Jefe de zona'],['tec','Supervisor de campo'],['cons','Consulta']];
var ROLN={}; ROLES.forEach(function(r){ROLN[r[0]]=r[1];});
/* Objetos (funciones de la app) que se pueden permitir o negar por rol */
var OBJ=[
  ['ver_aps','Ver el Resumen APS','Entrar y consultar las suertes en adecuación, preparación y siembra.'],
  ['ingresar_suerte','Ingresar suerte nueva','Agregar una suerte al informe (lote, labor actual, fecha de corte).'],
  ['cambiar_labor','Cambiar la labor actual','Avanzar la suerte en la secuencia de labores, hasta Sembrada.'],
  ['corregir_datos','Corregir datos','Área, fecha de corte, sector, suerte, zona y notas.'],
  ['quitar_suerte','Quitar suertes del informe','Sacar una suerte del Resumen APS.'],
  ['cerrar_anio','Cerrar el año','Guarda la foto de fin de año y arranca el año nuevo (las sembradas salen del informe).'],
  ['cargar_osa','Cargar OSA nuevo (maestro)','Actualiza el maestro de lotes: sector, suerte y área.'],
  ['descargar_excel','Descargar Excel e imagen','Solo con las suertes que el usuario puede ver.'],
  ['ver_historial','Ver historial de cambios',''],
  ['administrar_usuarios','Administrar usuarios y permisos','Usuarios, roles, grupos de datos y asignaciones.']
];
/* Desde el 6-dic-2026 solo el Jefe de Zona Norte modifica datos; los demás roles solo ven (y descargan Excel e imagen). El Administrador solo maneja usuarios. */
var PERMV=2;
var PERM0={
  admin:{ver_aps:1,ingresar_suerte:0,cambiar_labor:0,corregir_datos:0,quitar_suerte:0,cargar_osa:0,descargar_excel:1,ver_historial:1,administrar_usuarios:1,cerrar_anio:0},
  jefe:{ver_aps:1,ingresar_suerte:1,cambiar_labor:1,corregir_datos:1,quitar_suerte:1,cargar_osa:1,descargar_excel:1,ver_historial:1,administrar_usuarios:0,cerrar_anio:1},
  tec:{ver_aps:1,ingresar_suerte:0,cambiar_labor:0,corregir_datos:0,quitar_suerte:0,cargar_osa:0,descargar_excel:1,ver_historial:1,administrar_usuarios:0,cerrar_anio:0},
  cons:{ver_aps:1,ingresar_suerte:0,cambiar_labor:0,corregir_datos:0,quitar_suerte:0,cargar_osa:0,descargar_excel:1,ver_historial:1,administrar_usuarios:0,cerrar_anio:0}
};
var FIJOS={admin:{ver_aps:1,administrar_usuarios:1}}; /* evita que el administrador se quede por fuera */
var COLORES=['#17324D','#3E7B3A','#8A5A12','#5B4B8A','#4A574E','#9B3D52','#1F6F78','#6B6B1E'];

function inicial(){
  return {
    roles:JSON.parse(JSON.stringify(PERM0)),
    grupos:[
      {id:'gN',nombre:'Zona Norte (La Floresta, Lucerna, Media Luna, Ukrania)',haciendas:['La Floresta','Lucerna','Media Luna','Ukrania'],sectores:[],suertes:[]},
      {id:'gS',nombre:'Zona Sur (El Cairo, La Rafaela)',haciendas:['El Cairo','La Rafaela'],sectores:[],suertes:[]}
    ],
    usuarios:[
      {id:'u5',nombre:'Administrador',rol:'admin',pin:'0000',activo:true,todo:true,grupos:[],sectores:[],color:COLORES[4]},
      {id:'u1',nombre:'Jefe de Zona Norte',rol:'jefe',pin:'1234',activo:true,todo:true,grupos:[],sectores:[],color:COLORES[0]},
      {id:'u4',nombre:'Gerencia',rol:'cons',pin:'3333',activo:true,todo:true,grupos:[],sectores:[],color:COLORES[3]}
    ],
    sesion:null, permV:2
  };
}

/* ================= Estado ================= */
var KEY='canalabores-aps-acceso-v1', A;
function load(){ try{var t=localStorage.getItem(KEY); if(t)A=JSON.parse(t);}catch(e){} if(!A||!A.usuarios)A=inicial();
  if((A.permV||1)<PERMV){ A.roles=JSON.parse(JSON.stringify(PERM0)); A.usuarios.forEach(function(u){ if(u.id==='u1'&&u.nombre==='Jefe de zona')u.nombre='Jefe de Zona Norte'; }); A.permV=PERMV; save(); }
  /* Permisos nuevos: se agregan con su valor de fábrica sin tocar lo que ya se haya ajustado */
  Object.keys(PERM0).forEach(function(r){ var x=A.roles[r]; if(!x)return; Object.keys(PERM0[r]).forEach(function(k){ if(x[k]==null){ x[k]=PERM0[r][k]; } }); }); }
function save(){ try{localStorage.setItem(KEY,JSON.stringify(A));}catch(e){} }
load();
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hdaCorta(h){return String(h||'').replace(/^\d+\s+/,'').replace(/\s*\(.*\)\s*$/,'');}
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);}
function user(id){for(var i=0;i<A.usuarios.length;i++)if(A.usuarios[i].id===id)return A.usuarios[i];return null;}
function grupo(id){for(var i=0;i<A.grupos.length;i++)if(A.grupos[i].id===id)return A.grupos[i];return null;}
function me(){var u=user(A.sesion);return u&&u.activo?u:null;}
function permiso(rol,p){ if(FIJOS[rol]&&FIJOS[rol][p])return true; return !!(A.roles[rol]&&A.roles[rol][p]); }
function enGrupo(g,v,k){ return g.haciendas.indexOf(v['Hda'])>=0 || g.sectores.indexOf(v['Sector'])>=0 || g.suertes.indexOf(k)>=0; }
function alcanceDe(u,v,k){
  if(!u)return false; if(u.todo)return true;
  if((u.sectores||[]).indexOf(v['Sector'])>=0)return true;
  return (u.grupos||[]).some(function(id){var g=grupo(id);return g&&enGrupo(g,v,k);});
}
function catalogo(){ try{return window.APS&&window.APS.catalogo?window.APS.catalogo():[];}catch(e){return [];} }
function cuenta(fn){ return catalogo().filter(function(r){return fn({'Hda':r.hda,'Sector':r.sector},r.k);}).length; }

/* ================= API para el Resumen APS ================= */
window.CLAPP={
  requiereLogin:true,
  me:function(){var u=me();return u?{nombre:u.nombre,rol:u.rol}:null;},
  puede:function(p){var u=me();return !!u&&permiso(u.rol,p);},
  alcance:function(v,k){return alcanceDe(me(),v,k);},
  abrirAdmin:function(){abrirAdmin();},
  salir:function(){A.sesion=null;save();if(window.APS&&window.APS.ocultar)window.APS.ocultar();abrirLogin();},
  etiqueta:function(){var u=me();return u?u.nombre+' · '+ROLN[u.rol]:'';}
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

/* ================= Login ================= */
var L={u:null,pin:'',err:''};
var login=document.createElement('div'); login.className='acc'; login.hidden=true; login.setAttribute('role','dialog'); login.setAttribute('aria-label','Entrar');
document.body.appendChild(login);
function ini(n){return String(n).split(/\s+/).map(function(w){return w.charAt(0);}).join('').slice(0,2).toUpperCase();}
function renderLogin(){
  if(login.hidden)return;
  var h='<div class="acc-card">';
  if(!L.u){
    h+='<h1>🚜 Resumen APS<small>¿Quién va a entrar? Toque su nombre.</small></h1><div style="display:grid;gap:8px">'+
      A.usuarios.filter(function(u){return u.activo;}).map(function(u){return '<button class="acc-u" data-l="'+u.id+'"><span class="acc-av" style="background:'+esc(u.color||'#4A574E')+'">'+esc(ini(u.nombre))+'</span><span><b>'+esc(u.nombre)+'</b><small>'+esc(ROLN[u.rol])+'</small></span></button>';}).join('')+
      '</div><p class="acc-note">Claves de prueba del prototipo: Administrador 0000 · Jefe de Zona Norte 1234 (único que modifica) · Gerencia 3333.</p>';
  } else {
    var u=user(L.u), dots=''; for(var i=0;i<4;i++)dots+='<i class="'+(i<L.pin.length?'on':'')+'"></i>';
    h+='<div class="acc-row"><button class="acc-btn" data-l="atras" aria-label="Cambiar de usuario">← Atrás</button></div>'+
      '<div style="display:grid;justify-items:center;gap:6px"><span class="acc-av" style="background:'+esc(u.color)+';width:64px;height:64px;font-size:24px">'+esc(ini(u.nombre))+'</span><b style="font-size:20px">'+esc(u.nombre)+'</b><span class="acc-note">'+esc(ROLN[u.rol])+'</span>'+
      '<b>Escriba su clave de 4 números</b><div class="acc-pin">'+dots+'</div><div class="acc-err" role="alert">'+esc(L.err)+'</div></div>'+
      '<div class="acc-keys">'+['1','2','3','4','5','6','7','8','9','','0','x'].map(function(k){return k===''?'<span></span>':'<button data-k="'+k+'" aria-label="'+(k==='x'?'Borrar':k)+'">'+(k==='x'?'⌫':k)+'</button>';}).join('')+'</div>';
  }
  login.innerHTML=h+'</div>';
}
login.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-l],[data-k]'); if(!t)return;
  var l=t.getAttribute('data-l'), k=t.getAttribute('data-k');
  if(l==='atras'){L={u:null,pin:'',err:''};renderLogin();return;}
  if(l){L={u:l,pin:'',err:''};renderLogin();return;}
  if(k==='x'){L.pin=L.pin.slice(0,-1);L.err='';renderLogin();return;}
  if(k&&L.pin.length<4){L.pin+=k;L.err='';
    if(L.pin.length===4){ var u=user(L.u);
      if(u&&u.pin===L.pin){ A.sesion=u.id; save(); L={u:null,pin:'',err:''}; login.hidden=true; entrar(); return; }
      L.pin=''; L.err='Clave incorrecta. Intente de nuevo.'; }
    renderLogin(); }
});
document.addEventListener('keydown',function(ev){ if(login.hidden||!L.u)return; if(/^[0-9]$/.test(ev.key)){var b=login.querySelector('[data-k="'+ev.key+'"]');if(b)b.click();} else if(ev.key==='Backspace'){var x=login.querySelector('[data-k="x"]');if(x)x.click();} });
function abrirLogin(){ adm.hidden=true; login.hidden=false; renderLogin(); }
function entrar(){
  var u=me(); if(!u){abrirLogin();return;}
  if(!permiso(u.rol,'ver_aps')){ if(permiso(u.rol,'administrar_usuarios')){abrirAdmin();return;} A.sesion=null;save();L.err='';abrirLogin();toast('Su rol no tiene permiso para ver el Resumen APS.');return; }
  if(window.APS){ window.APS.open(); }
}

/* ================= Administración ================= */
var M={tab:'usuarios',sel:null,borrador:null,q:'',confirm:null};
var adm=document.createElement('div'); adm.className='acc acc-adm'; adm.hidden=true; adm.setAttribute('role','dialog'); adm.setAttribute('aria-label','Usuarios y permisos');
document.body.appendChild(adm);
var tst=null;
function toast(m){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='acc-toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var me_=tst; setTimeout(function(){if(me_.parentNode)me_.remove();},3000); }
function abrirAdmin(){ var u=me(); if(!u||!permiso(u.rol,'administrar_usuarios'))return; adm.hidden=false; M.sel=null; M.borrador=null; renderAdmin(); adm.scrollTop=0; }
function cerrarAdmin(){ adm.hidden=true; var u=me(); if(u&&permiso(u.rol,'ver_aps')&&window.APS){window.APS.open();} else if(!u) abrirLogin(); }
function hdasSectores(){ var m={}; catalogo().forEach(function(r){ m[r.hda]=m[r.hda]||{}; if(r.sector)m[r.hda][r.sector]=(m[r.hda][r.sector]||0)+1; }); return m; }
function resumenAlcance(u){
  if(u.todo)return 'Todas las suertes';
  var p=[]; if(u.grupos.length)p.push(u.grupos.map(function(id){var g=grupo(id);return g?g.nombre:'';}).filter(Boolean).join(', '));
  if(u.sectores.length)p.push(u.sectores.length===1?'sector '+u.sectores[0]:u.sectores.length+' sectores');
  return (p.join(' · ')||'Sin datos asignados')+' · '+cuenta(function(v,k){return alcanceDe(u,v,k);})+' suertes';
}
function renderAdmin(){
  if(adm.hidden)return;
  var u=me(), sc=adm.scrollTop;
  var h='<div class="acc-head"><div class="top"><h1>Usuarios y permisos<small>'+esc(u.nombre)+' · '+esc(ROLN[u.rol])+'</small></h1>'+
    '<div class="acc-row">'+(permiso(u.rol,'ver_aps')?'<button class="acc-btn" data-a="cerrar">← Volver al Resumen APS</button>':'')+'<button class="acc-btn" data-a="salir">Salir</button></div></div>'+
    '<div class="acc-tabs" role="tablist">'+[['usuarios','Usuarios'],['roles','Roles y permisos'],['grupos','Grupos de datos']].map(function(t){return '<button data-tab="'+t[0]+'" aria-pressed="'+(M.tab===t[0])+'">'+t[1]+'</button>';}).join('')+'</div></div>';
  if(M.tab==='usuarios')h+=tabUsuarios(); else if(M.tab==='roles')h+=tabRoles(); else h+=tabGrupos();
  if(M.confirm)h+='<div class="acc" style="background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:110"><div class="acc-card" style="margin:0"><h1 style="font-size:22px">Confirmar</h1><p>'+esc(M.confirm.msg)+'</p><div class="acc-row"><button class="acc-btn" data-a="confNo">Cancelar</button><button class="acc-btn bad" data-a="'+M.confirm.act+'" style="flex:1">'+esc(M.confirm.ok)+'</button></div></div></div>';
  adm.innerHTML=h; adm.scrollTop=sc;
  if(M.irPanel){ M.irPanel=false; var pn=adm.querySelector('.acc-panel'); if(pn&&window.innerWidth<=760)pn.scrollIntoView({block:'start'}); }
}
/* ---- Usuarios ---- */
function tabUsuarios(){
  var lista='<div class="acc-list"><button class="acc-btn pri" data-a="nuevoU">+ Nuevo usuario</button>'+A.usuarios.map(function(x){
    return '<button class="acc-li'+(x.activo?'':' off')+'" data-u="'+x.id+'" aria-pressed="'+(M.sel===x.id)+'"><span class="acc-av" style="background:'+esc(x.color)+'">'+esc(ini(x.nombre))+'</span><span><b>'+esc(x.nombre)+'<span class="acc-chip">'+esc(ROLN[x.rol])+'</span></b><small>'+(x.activo?'':'Inactivo · ')+esc(resumenAlcance(x))+'</small></span></button>';}).join('')+'</div>';
  var d=M.borrador;
  if(!d)return '<div class="acc-body">'+lista+'<div class="acc-panel"><h2>Elija un usuario</h2><p class="acc-note">Toque un usuario para cambiar su rol, su clave y las suertes que puede ver, o cree uno nuevo.</p>'+notaPrototipo()+'</div></div>';
  var hs=hdasSectores();
  var p='<div class="acc-panel"><h2>'+(d.nuevo?'Nuevo usuario':esc(d.nombre))+'</h2>'+
    '<div class="acc-g2"><div class="acc-f"><label for="uNom">Nombre</label><input id="uNom" value="'+esc(d.nombre)+'" autocomplete="off"></div>'+
    '<div class="acc-f"><label for="uPin">Clave (4 números)</label><input id="uPin" value="'+esc(d.pin)+'" inputmode="numeric" maxlength="4" autocomplete="off"></div></div>'+
    '<div class="acc-g2"><div class="acc-f"><label for="uRol">Rol</label><select id="uRol">'+ROLES.map(function(r){return '<option value="'+r[0]+'"'+(d.rol===r[0]?' selected':'')+'>'+r[1]+'</option>';}).join('')+'</select></div>'+
    '<label class="acc-ck" style="align-self:end"><input type="checkbox" id="uAct"'+(d.activo?' checked':'')+'> Usuario activo (puede entrar)</label></div>'+
    '<h3>Datos que puede ver y editar</h3>'+
    '<div class="acc-seg" role="group" aria-label="Alcance"><button data-a="todoSi" aria-pressed="'+(!!d.todo)+'">Todas las suertes</button><button data-a="todoNo" aria-pressed="'+(!d.todo)+'">Solo lo asignado</button></div>';
  if(!d.todo){
    p+='<div><b>Grupos de datos</b><div class="acc-cols">'+A.grupos.map(function(g){return '<label class="acc-ck"><input type="checkbox" data-ug="'+g.id+'"'+(d.grupos.indexOf(g.id)>=0?' checked':'')+'> '+esc(g.nombre)+' <small>'+cuenta(function(v,k){return enGrupo(g,v,k);})+'</small></label>';}).join('')+'</div></div>'+
      '<div style="display:grid;gap:8px"><b>Sectores (sueltos)</b>'+Object.keys(hs).sort().map(function(hd){
        return '<div class="acc-hda"><span class="acc-note">'+esc(hdaCorta(hd))+'</span><div class="acc-cols" style="padding-left:0">'+Object.keys(hs[hd]).sort().map(function(s){return '<label class="acc-ck"><input type="checkbox" data-us="'+esc(s)+'"'+(d.sectores.indexOf(s)>=0?' checked':'')+'> '+esc(s)+' <small>'+hs[hd][s]+'</small></label>';}).join('')+'</div></div>';}).join('')+'</div>';
  }
  p+='<div class="acc-sum" id="uSum">Verá '+cuenta(function(v,k){return alcanceDe(d,v,k);})+' suertes · '+esc(ROLN[d.rol])+': '+OBJ.filter(function(o){return permiso(d.rol,o[0]);}).map(function(o){return o[1].toLowerCase();}).join(', ')+'</div>'+
    '<div class="acc-row"><button class="acc-btn pri" data-a="guardarU" style="flex:1">✓ Guardar usuario</button>'+(d.nuevo?'':'<button class="acc-btn bad" data-a="borrarU">Eliminar</button>')+'</div></div>';
  return '<div class="acc-body">'+lista+p+'</div>';
}
function leerU(){ var d=M.borrador; if(!d)return; var g=function(id){return document.getElementById(id);};
  if(g('uNom'))d.nombre=g('uNom').value.trim(); if(g('uPin'))d.pin=g('uPin').value.trim(); if(g('uRol'))d.rol=g('uRol').value; if(g('uAct'))d.activo=g('uAct').checked;
  if(!d.todo){ d.grupos=[].map.call(adm.querySelectorAll('[data-ug]:checked'),function(x){return x.getAttribute('data-ug');}); d.sectores=[].map.call(adm.querySelectorAll('[data-us]:checked'),function(x){return x.getAttribute('data-us');}); } }
function adminsActivos(excepto){return A.usuarios.filter(function(x){return x.activo&&x.rol==='admin'&&x.id!==excepto;}).length;}
function guardarU(){
  leerU(); var d=M.borrador;
  if(!d.nombre){toast('Escriba el nombre');return;}
  if(!/^\d{4}$/.test(d.pin)){toast('La clave debe tener 4 números');return;}
  if(A.usuarios.some(function(x){return x.id!==d.id&&x.activo&&d.activo&&x.pin===d.pin;})){toast('Esa clave ya la usa otro usuario; elija otra');return;}
  if(!d.nuevo&&(d.rol!=='admin'||!d.activo)&&user(d.id).rol==='admin'&&adminsActivos(d.id)===0){toast('Debe quedar al menos un Administrador activo');return;}
  var obj={id:d.id,nombre:d.nombre,pin:d.pin,rol:d.rol,activo:d.activo,todo:!!d.todo,grupos:d.todo?[]:d.grupos,sectores:d.todo?[]:d.sectores,color:d.color};
  if(d.nuevo)A.usuarios.push(obj); else A.usuarios[A.usuarios.indexOf(user(d.id))]=obj;
  save(); M.sel=obj.id; M.borrador=JSON.parse(JSON.stringify(obj)); toast('Usuario guardado'); renderAdmin(); refrescarInv();
}
/* ---- Roles ---- */
function tabRoles(){
  return '<div class="acc-body full"><div class="acc-panel"><h2>Permisos por rol</h2><p class="acc-note">Marque qué puede hacer cada rol. Los datos que ve cada persona se asignan en Usuarios. Los permisos en gris no se pueden quitar al Administrador.</p>'+
    '<div class="acc-tw"><table><thead><tr><th>Objeto (función)</th>'+ROLES.map(function(r){return '<th class="c">'+r[1]+'</th>';}).join('')+'</tr></thead><tbody>'+
    OBJ.map(function(o){return '<tr><td><b>'+o[1]+'</b>'+(o[2]?'<small>'+o[2]+'</small>':'')+'</td>'+ROLES.map(function(r){var fijo=FIJOS[r[0]]&&FIJOS[r[0]][o[0]];
      return '<td class="c"><input type="checkbox" aria-label="'+esc(r[1]+': '+o[1])+'" data-p="'+r[0]+'|'+o[0]+'"'+(permiso(r[0],o[0])?' checked':'')+(fijo?' disabled':'')+'></td>';}).join('')+'</tr>';}).join('')+
    '</tbody></table></div><div class="acc-row"><button class="acc-btn" data-a="rolesDef">Restaurar permisos por defecto</button></div>'+notaPrototipo()+'</div></div>';
}
/* ---- Grupos ---- */
function tabGrupos(){
  var lista='<div class="acc-list"><button class="acc-btn pri" data-a="nuevoG">+ Nuevo grupo</button>'+A.grupos.map(function(g){
    var us=A.usuarios.filter(function(x){return x.grupos.indexOf(g.id)>=0;}).map(function(x){return x.nombre;});
    return '<button class="acc-li" data-g="'+g.id+'" aria-pressed="'+(M.sel===g.id)+'"><span><b>'+esc(g.nombre)+'</b><small>'+cuenta(function(v,k){return enGrupo(g,v,k);})+' suertes · '+(us.length?esc(us.join(', ')):'sin usuarios')+'</small></span></button>';}).join('')+'</div>';
  var d=M.borrador;
  if(!d)return '<div class="acc-body">'+lista+'<div class="acc-panel"><h2>Elija un grupo</h2><p class="acc-note">Un grupo junta haciendas, sectores o suertes sueltas. Luego se asigna a uno o varios usuarios desde Usuarios.</p></div></div>';
  var hs=hdasSectores(), cat=catalogo(), w=String(M.q||'').toLowerCase().trim();
  var res=w?cat.filter(function(r){return d.suertes.indexOf(r.k)<0&&(String(r.suerte).toLowerCase().indexOf(w)>=0||String(r.lote).toLowerCase()===w||String(r.sector).toLowerCase().indexOf(w)>=0);}).slice(0,30):[];
  var p='<div class="acc-panel"><h2>'+(d.nuevo?'Nuevo grupo':esc(d.nombre))+'</h2>'+
    '<div class="acc-f"><label for="gNom">Nombre del grupo</label><input id="gNom" value="'+esc(d.nombre)+'" autocomplete="off" placeholder="Ej. Renovaciones Ukrania"></div>'+
    '<div style="display:grid;gap:8px"><b>Haciendas y sectores</b>'+Object.keys(hs).sort().map(function(hd){
      return '<div class="acc-hda"><label class="acc-ck"><input type="checkbox" data-gh="'+esc(hd)+'"'+(d.haciendas.indexOf(hd)>=0?' checked':'')+'> Toda la hacienda '+esc(hdaCorta(hd))+'</label><div class="acc-cols">'+
        Object.keys(hs[hd]).sort().map(function(s){return '<label class="acc-ck"><input type="checkbox" data-gs="'+esc(s)+'"'+(d.sectores.indexOf(s)>=0?' checked':'')+'> '+esc(s)+' <small>'+hs[hd][s]+'</small></label>';}).join('')+'</div></div>';}).join('')+'</div>'+
    '<div style="display:grid;gap:8px"><b>Suertes sueltas</b><div class="acc-tags">'+(d.suertes.length?d.suertes.map(function(k){var r=cat.filter(function(x){return x.k===k;})[0];return '<span class="acc-tag">'+esc(r?r.suerte:k)+'<button data-a="quitarS" data-s="'+esc(k)+'" aria-label="Quitar">✕</button></span>';}).join(''):'<span class="acc-note">Ninguna</span>')+'</div>'+
    '<div class="acc-f"><label for="gQ">Buscar lote, suerte o sector para agregar</label><input id="gQ" value="'+esc(M.q)+'" autocomplete="off" placeholder="Ej. 337 o 1582-330"></div>'+
    (res.length?'<div class="acc-res">'+res.map(function(r){return '<button data-a="agregarS" data-s="'+esc(r.k)+'">+ '+esc(r.suerte)+''+' · '+esc(hdaCorta(r.hda))+' · '+esc(r.sector)+'</button>';}).join('')+'</div>':(w?'<span class="acc-note">Sin resultados</span>':''))+'</div>'+
    '<div class="acc-sum">El grupo tiene '+cuenta(function(v,k){return enGrupo(d,v,k);})+' suertes</div>'+
    '<div class="acc-row"><button class="acc-btn pri" data-a="guardarG" style="flex:1">✓ Guardar grupo</button>'+(d.nuevo?'':'<button class="acc-btn bad" data-a="borrarG">Eliminar</button>')+'</div></div>';
  return '<div class="acc-body">'+lista+p+'</div>';
}
function leerG(){ var d=M.borrador; if(!d)return; var n=document.getElementById('gNom'); if(n)d.nombre=n.value.trim();
  d.haciendas=[].map.call(adm.querySelectorAll('[data-gh]:checked'),function(x){return x.getAttribute('data-gh');});
  d.sectores=[].map.call(adm.querySelectorAll('[data-gs]:checked'),function(x){return x.getAttribute('data-gs');}); }
function notaPrototipo(){return '<p class="acc-warn">Prototipo: los usuarios, claves y permisos se guardan en este equipo. En la versión con servidor cada persona entra con su cuenta y la base de datos aplica estas mismas reglas.</p>';}
function refrescarInv(){ try{ if(window.APS&&window.APS.refrescar)window.APS.refrescar(); }catch(e){} }

adm.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-a],[data-tab],[data-u],[data-g],[data-p]'); if(!t)return;
  var a=t.getAttribute('data-a'), x;
  if(t.hasAttribute('data-p')){ var pr=t.getAttribute('data-p').split('|'); A.roles[pr[0]]=A.roles[pr[0]]||{}; A.roles[pr[0]][pr[1]]=t.checked?1:0; save(); refrescarInv(); toast(ROLN[pr[0]]+': '+(t.checked?'puede':'ya no puede')+' '+OBJ.filter(function(o){return o[0]===pr[1];})[0][1].toLowerCase()); return; }
  if((x=t.getAttribute('data-tab'))){ M.tab=x; M.sel=null; M.borrador=null; M.q=''; renderAdmin(); return; }
  if((x=t.getAttribute('data-u'))){ M.irPanel=true; M.sel=x; M.borrador=JSON.parse(JSON.stringify(user(x))); renderAdmin(); return; }
  if((x=t.getAttribute('data-g'))&&!a){ M.irPanel=true; M.sel=x; M.q=''; M.borrador=JSON.parse(JSON.stringify(grupo(x))); renderAdmin(); return; }
  if(a==='cerrar'){ cerrarAdmin(); return; }
  if(a==='salir'){ window.CLAPP.salir(); return; }
  if(a==='confNo'){ M.confirm=null; renderAdmin(); return; }
  if(a==='nuevoU'){ M.irPanel=true; M.sel=null; M.borrador={id:uid('u'),nuevo:true,nombre:'',pin:'',rol:'tec',activo:true,todo:false,grupos:[],sectores:[],color:COLORES[A.usuarios.length%COLORES.length]}; renderAdmin(); var n=document.getElementById('uNom'); if(n)n.focus(); return; }
  if(a==='todoSi'||a==='todoNo'){ leerU(); M.borrador.todo=(a==='todoSi'); renderAdmin(); return; }
  if(a==='guardarU'){ guardarU(); return; }
  if(a==='borrarU'){ var d=M.borrador; if(d.id===A.sesion){toast('No puede eliminar el usuario con el que entró');return;} if(user(d.id).rol==='admin'&&adminsActivos(d.id)===0){toast('Debe quedar al menos un Administrador activo');return;}
    M.confirm={msg:'¿Eliminar a '+d.nombre+'? Ya no podrá entrar. Los cambios que registró se conservan en el historial.',ok:'Sí, eliminar',act:'borrarUOk'}; renderAdmin(); return; }
  if(a==='borrarUOk'){ A.usuarios=A.usuarios.filter(function(u){return u.id!==M.borrador.id;}); save(); M.confirm=null; M.sel=null; M.borrador=null; toast('Usuario eliminado'); renderAdmin(); return; }
  if(a==='rolesDef'){ M.confirm={msg:'¿Volver a los permisos por defecto de los cuatro roles?',ok:'Sí, restaurar',act:'rolesDefOk'}; renderAdmin(); return; }
  if(a==='rolesDefOk'){ A.roles=JSON.parse(JSON.stringify(PERM0)); save(); M.confirm=null; toast('Permisos restaurados'); renderAdmin(); refrescarInv(); return; }
  if(a==='nuevoG'){ M.irPanel=true; M.sel=null; M.q=''; M.borrador={id:uid('g'),nuevo:true,nombre:'',haciendas:[],sectores:[],suertes:[]}; renderAdmin(); var gn=document.getElementById('gNom'); if(gn)gn.focus(); return; }
  if(a==='agregarS'){ leerG(); M.borrador.suertes.push(t.getAttribute('data-s')); renderAdmin(); return; }
  if(a==='quitarS'){ leerG(); var s=t.getAttribute('data-s'); M.borrador.suertes=M.borrador.suertes.filter(function(k){return k!==s;}); renderAdmin(); return; }
  if(a==='guardarG'){ leerG(); var g=M.borrador; if(!g.nombre){toast('Escriba el nombre del grupo');return;}
    var obj={id:g.id,nombre:g.nombre,haciendas:g.haciendas,sectores:g.sectores,suertes:g.suertes};
    if(g.nuevo)A.grupos.push(obj); else A.grupos[A.grupos.indexOf(grupo(g.id))]=obj;
    save(); M.sel=obj.id; M.borrador=JSON.parse(JSON.stringify(obj)); toast('Grupo guardado'); renderAdmin(); refrescarInv(); return; }
  if(a==='borrarG'){ var us=A.usuarios.filter(function(u){return u.grupos.indexOf(M.borrador.id)>=0;}).map(function(u){return u.nombre;});
    M.confirm={msg:'¿Eliminar el grupo «'+M.borrador.nombre+'»?'+(us.length?' Se quitará a: '+us.join(', ')+'.':''),ok:'Sí, eliminar',act:'borrarGOk'}; renderAdmin(); return; }
  if(a==='borrarGOk'){ var id=M.borrador.id; A.grupos=A.grupos.filter(function(g){return g.id!==id;}); A.usuarios.forEach(function(u){u.grupos=u.grupos.filter(function(x){return x!==id;});}); save(); M.confirm=null; M.sel=null; M.borrador=null; toast('Grupo eliminado'); renderAdmin(); refrescarInv(); return; }
});
adm.addEventListener('change',function(ev){
  var t=ev.target;
  if(M.tab==='usuarios'&&M.borrador&&(t.id==='uRol'||t.hasAttribute('data-ug')||t.hasAttribute('data-us'))){ leerU(); var s=document.getElementById('uSum'); var d=M.borrador;
    if(s)s.textContent='Verá '+cuenta(function(v,k){return alcanceDe(d,v,k);})+' suertes · '+ROLN[d.rol]+': '+OBJ.filter(function(o){return permiso(d.rol,o[0]);}).map(function(o){return o[1].toLowerCase();}).join(', '); }
  if(M.tab==='grupos'&&M.borrador&&(t.hasAttribute('data-gh')||t.hasAttribute('data-gs'))){ leerG(); renderAdmin(); }
});
adm.addEventListener('input',function(ev){ if(ev.target.id==='gQ'){ leerG(); M.q=ev.target.value; clearTimeout(adm._q); adm._q=setTimeout(function(){ renderAdmin(); var q=document.getElementById('gQ'); if(q){q.focus(); q.setSelectionRange(q.value.length,q.value.length);} },200); } });
document.addEventListener('keydown',function(ev){ if(ev.key==='Escape'&&!adm.hidden){ if(M.confirm){M.confirm=null;renderAdmin();} else cerrarAdmin(); } });

/* ================= Arranque ================= */
function arrancar(){ if(me())entrar(); else abrirLogin(); }
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar); else setTimeout(arrancar,0);
window.ACCESO={_estado:function(){return A;},_reiniciar:function(){A=inicial();save();}};
})();
