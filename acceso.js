/* CañaLabores · Acceso: usuarios, roles, permisos por objeto y grupos de datos (haciendas, sectores, suertes).
   Prototipo: todo se guarda en este equipo. En la versión con servidor estas mismas reglas las aplica la base de datos. */
(function(){
"use strict";

/* ================= Catálogo ================= */
var ROLES=[['admin','Administrador'],['jefe','Jefe de zona'],['tec','Tecnólogo'],['cons','Consulta'],['perm','Solo permisos']]; /* perm (2026-12-10): solo entra a la app Permisos */
var ROLN={}; ROLES.forEach(function(r){ROLN[r[0]]=r[1];});
/* Lo que sale debajo del nombre (él, 2026-12-10): los jefes con su zona; los demás, el rol */
function cargoDe(u){ var C={u1:'Jefe de zona Norte',u6:'Jefe de zona Sur'}; return (u&&C[u.id])||(u&&ROLN[u.rol])||''; }
/* Objetos (funciones de la app) que se pueden permitir o negar por rol */
var OBJ=[
  ['ver_inventario','Ver el inventario','Entrar y consultar las suertes asignadas.'],
  ['registrar_cosecha','Registrar cosechas','Toneladas, presupuesto y fecha de ingreso (suma un corte).'],
  ['corregir_datos','Corregir datos del OSA','Área, Suerte Ing., cortes, variedad, sector, fecha de cosecha.'],
  ['editar_ppto','Editar PPTO 2027','TCH presupuestado por suerte.'],
  ['cargar_osa','Cargar OSA nuevo','Reemplaza la base para todos los usuarios.'],
  ['cargar_indicadores','Cargar histórico de producción (PDF)','Indicadores Globales x Suerte: TCH, TCHM, edad y corte por año.'],
  ['descargar_excel','Descargar Excel Final','Solo con las suertes que el usuario puede ver.'],
  ['ver_historial','Ver historial de cambios',''],
  ['administrar_usuarios','Administrar usuarios y permisos','Usuarios, roles, grupos de datos y asignaciones.']
];
var PERM0={
  admin:{ver_inventario:1,registrar_cosecha:1,corregir_datos:1,editar_ppto:1,cargar_osa:1,cargar_indicadores:1,descargar_excel:1,ver_historial:1,administrar_usuarios:1},
  jefe:{ver_inventario:1,registrar_cosecha:1,corregir_datos:1,editar_ppto:1,cargar_osa:1,cargar_indicadores:1,descargar_excel:1,ver_historial:1,administrar_usuarios:0},
  tec:{ver_inventario:1,registrar_cosecha:0,corregir_datos:0,editar_ppto:0,cargar_osa:0,cargar_indicadores:0,descargar_excel:0,ver_historial:1,administrar_usuarios:0}, /* tecnólogo: solo visualización */
  cons:{ver_inventario:1,registrar_cosecha:0,corregir_datos:0,editar_ppto:0,cargar_osa:0,cargar_indicadores:0,descargar_excel:1,ver_historial:1,administrar_usuarios:0},
  perm:{ver_inventario:0,registrar_cosecha:0,corregir_datos:0,editar_ppto:0,cargar_osa:0,cargar_indicadores:0,descargar_excel:0,ver_historial:0,administrar_usuarios:0}
};
var MODIFICA={registrar_cosecha:1,corregir_datos:1,editar_ppto:1,cargar_osa:1,cargar_indicadores:1}; /* con base de datos, además del rol exigen «edita» en el perfil (solo Jefe de zona Norte) */
var FIJOS={admin:{ver_inventario:1,administrar_usuarios:1}}; /* evita que el administrador se quede por fuera */
var COLORES=['#17324D','#3E7B3A','#8A5A12','#5B4B8A','#4A574E','#9B3D52','#1F6F78','#6B6B1E'];
var NORTE=['002  La Floresta (Base 2)','006  Lucerna (Base 6)','033  Media Luna (Base 3)','088  Ukrania (Base 4)'];

/* Suertes de cada tecnólogo: tomadas de la asignación de técnicos de la app de riego (hacienda + suerte). */
var TEC_SUERTES={"Andrés Fernandez": ["001  El Cairo (Base 1)|104", "001  El Cairo (Base 1)|108", "001  El Cairo (Base 1)|109", "001  El Cairo (Base 1)|111", "001  El Cairo (Base 1)|112", "001  El Cairo (Base 1)|113A", "001  El Cairo (Base 1)|114A", "001  El Cairo (Base 1)|115", "001  El Cairo (Base 1)|116", "001  El Cairo (Base 1)|117", "001  El Cairo (Base 1)|117A", "001  El Cairo (Base 1)|118A", "001  El Cairo (Base 1)|122", "001  El Cairo (Base 1)|131", "001  El Cairo (Base 1)|135", "001  El Cairo (Base 1)|135A", "001  El Cairo (Base 1)|139", "001  El Cairo (Base 1)|140"], "Elisandro Ruiz": ["007  La Rafaela (Base 5)|124", "007  La Rafaela (Base 5)|125", "007  La Rafaela (Base 5)|126", "007  La Rafaela (Base 5)|127", "007  La Rafaela (Base 5)|142", "007  La Rafaela (Base 5)|143", "007  La Rafaela (Base 5)|143A", "007  La Rafaela (Base 5)|144", "007  La Rafaela (Base 5)|146", "007  La Rafaela (Base 5)|147", "007  La Rafaela (Base 5)|148", "007  La Rafaela (Base 5)|149", "007  La Rafaela (Base 5)|150", "007  La Rafaela (Base 5)|151", "007  La Rafaela (Base 5)|152", "007  La Rafaela (Base 5)|153", "007  La Rafaela (Base 5)|154", "007  La Rafaela (Base 5)|156", "007  La Rafaela (Base 5)|157", "007  La Rafaela (Base 5)|158", "007  La Rafaela (Base 5)|159", "007  La Rafaela (Base 5)|165", "007  La Rafaela (Base 5)|166", "007  La Rafaela (Base 5)|167", "007  La Rafaela (Base 5)|168", "007  La Rafaela (Base 5)|169", "007  La Rafaela (Base 5)|170"], "Gustavo Gonzalez": ["033  Media Luna (Base 3)|301", "033  Media Luna (Base 3)|303", "033  Media Luna (Base 3)|303A", "033  Media Luna (Base 3)|304", "033  Media Luna (Base 3)|305", "033  Media Luna (Base 3)|306", "033  Media Luna (Base 3)|307", "033  Media Luna (Base 3)|308", "033  Media Luna (Base 3)|308A", "033  Media Luna (Base 3)|309", "033  Media Luna (Base 3)|310", "033  Media Luna (Base 3)|310A", "033  Media Luna (Base 3)|311", "033  Media Luna (Base 3)|312", "033  Media Luna (Base 3)|312A", "033  Media Luna (Base 3)|313", "033  Media Luna (Base 3)|314", "033  Media Luna (Base 3)|316", "033  Media Luna (Base 3)|317", "033  Media Luna (Base 3)|342", "033  Media Luna (Base 3)|343", "088  Ukrania (Base 4)|317U", "088  Ukrania (Base 4)|318", "088  Ukrania (Base 4)|320", "088  Ukrania (Base 4)|320A", "088  Ukrania (Base 4)|321", "088  Ukrania (Base 4)|321A", "088  Ukrania (Base 4)|322", "088  Ukrania (Base 4)|322A", "088  Ukrania (Base 4)|323", "088  Ukrania (Base 4)|324", "088  Ukrania (Base 4)|325", "088  Ukrania (Base 4)|325A", "088  Ukrania (Base 4)|326", "088  Ukrania (Base 4)|327", "088  Ukrania (Base 4)|328", "088  Ukrania (Base 4)|328A", "088  Ukrania (Base 4)|329", "088  Ukrania (Base 4)|330", "088  Ukrania (Base 4)|331", "088  Ukrania (Base 4)|332", "088  Ukrania (Base 4)|332A", "088  Ukrania (Base 4)|333", "088  Ukrania (Base 4)|335", "088  Ukrania (Base 4)|336", "088  Ukrania (Base 4)|336A", "088  Ukrania (Base 4)|339", "088  Ukrania (Base 4)|339A", "088  Ukrania (Base 4)|340", "088  Ukrania (Base 4)|341", "088  Ukrania (Base 4)|341A"], "Jose Franco": ["002  La Floresta (Base 2)|244", "002  La Floresta (Base 2)|245A", "002  La Floresta (Base 2)|246", "002  La Floresta (Base 2)|247", "002  La Floresta (Base 2)|248", "002  La Floresta (Base 2)|248A", "002  La Floresta (Base 2)|250", "002  La Floresta (Base 2)|251A", "002  La Floresta (Base 2)|252", "002  La Floresta (Base 2)|252A", "002  La Floresta (Base 2)|252B", "002  La Floresta (Base 2)|253", "002  La Floresta (Base 2)|254", "002  La Floresta (Base 2)|255", "002  La Floresta (Base 2)|256", "002  La Floresta (Base 2)|257", "002  La Floresta (Base 2)|258", "002  La Floresta (Base 2)|259", "002  La Floresta (Base 2)|260", "002  La Floresta (Base 2)|261", "002  La Floresta (Base 2)|262", "002  La Floresta (Base 2)|264", "002  La Floresta (Base 2)|265", "002  La Floresta (Base 2)|266", "002  La Floresta (Base 2)|267", "002  La Floresta (Base 2)|267A", "002  La Floresta (Base 2)|268", "002  La Floresta (Base 2)|269", "002  La Floresta (Base 2)|270", "002  La Floresta (Base 2)|273", "002  La Floresta (Base 2)|274", "002  La Floresta (Base 2)|275", "002  La Floresta (Base 2)|276", "002  La Floresta (Base 2)|277", "002  La Floresta (Base 2)|278", "002  La Floresta (Base 2)|280", "002  La Floresta (Base 2)|283A", "002  La Floresta (Base 2)|284", "002  La Floresta (Base 2)|284A", "006  Lucerna (Base 6)|604", "006  Lucerna (Base 6)|605", "006  Lucerna (Base 6)|606", "006  Lucerna (Base 6)|607", "006  Lucerna (Base 6)|610", "006  Lucerna (Base 6)|611", "006  Lucerna (Base 6)|612", "006  Lucerna (Base 6)|613", "006  Lucerna (Base 6)|613A", "006  Lucerna (Base 6)|615", "006  Lucerna (Base 6)|616", "006  Lucerna (Base 6)|617", "006  Lucerna (Base 6)|618", "006  Lucerna (Base 6)|619", "006  Lucerna (Base 6)|620", "006  Lucerna (Base 6)|621", "006  Lucerna (Base 6)|622"], "Osler Ortiz": ["002  La Floresta (Base 2)|201", "002  La Floresta (Base 2)|202", "002  La Floresta (Base 2)|203", "002  La Floresta (Base 2)|204", "002  La Floresta (Base 2)|206", "002  La Floresta (Base 2)|207", "002  La Floresta (Base 2)|208", "002  La Floresta (Base 2)|209", "002  La Floresta (Base 2)|211", "002  La Floresta (Base 2)|212", "002  La Floresta (Base 2)|214", "002  La Floresta (Base 2)|218", "002  La Floresta (Base 2)|219", "002  La Floresta (Base 2)|220", "002  La Floresta (Base 2)|222", "002  La Floresta (Base 2)|223", "002  La Floresta (Base 2)|224", "002  La Floresta (Base 2)|225", "002  La Floresta (Base 2)|225A", "002  La Floresta (Base 2)|227", "002  La Floresta (Base 2)|228", "002  La Floresta (Base 2)|229", "002  La Floresta (Base 2)|230", "002  La Floresta (Base 2)|231", "002  La Floresta (Base 2)|232", "002  La Floresta (Base 2)|233", "002  La Floresta (Base 2)|234", "002  La Floresta (Base 2)|235", "002  La Floresta (Base 2)|238", "002  La Floresta (Base 2)|240", "002  La Floresta (Base 2)|241", "002  La Floresta (Base 2)|242", "002  La Floresta (Base 2)|242A", "002  La Floresta (Base 2)|243"]};
var CLAVE_INICIAL='Cavi2026'; /* temporal: cada persona la cambia en su primera entrada */
function inicial(){
  var tec=[['t1','Andrés Fernandez'],['t2','Elisandro Ruiz'],['t3','Gustavo Gonzalez'],['t4','Jose Franco'],['t5','Osler Ortiz']];
  var grupos=[
    {id:'g1',nombre:'Zona Norte',haciendas:NORTE.slice(),sectores:[],suertes:[]},
    {id:'g2',nombre:'Zona Sur',haciendas:['001  El Cairo (Base 1)','007  La Rafaela (Base 5)'],sectores:[],suertes:[]}
  ];
  var usuarios=[
    nuevoUsuario('u5','Administrador','admin',{todo:true},4),
    nuevoUsuario('u1','Jefe de zona Norte','jefe',{grupos:['g1','g2']},0),
    nuevoUsuario('u6','Jefe de zona Sur','jefe',{grupos:['g2']},6)
  ];
  tec.forEach(function(t,n){
    var gid='g'+t[0];
    grupos.push({id:gid,nombre:'Suertes de '+t[1],haciendas:[],sectores:[],suertes:(TEC_SUERTES[t[1]]||[]).slice()});
    usuarios.push(nuevoUsuario(t[0],t[1],'tec',{grupos:[gid]},[1,2,5,7,3][n]));
  });
  usuarios.push(nuevoUsuario('u4','Gerencia','cons',{todo:true},3));
  return {roles:JSON.parse(JSON.stringify(PERM0)),grupos:grupos,usuarios:usuarios,sesion:null,vPermisos:4};
}
function nuevoUsuario(id,nombre,rol,alc,color){
  var sal=salNueva();
  return {id:id,nombre:nombre,rol:rol,activo:true,todo:!!alc.todo,grupos:alc.grupos||[],sectores:alc.sectores||[],color:COLORES[color%COLORES.length],
    sal:sal,hash:sha256(sal+CLAVE_INICIAL),debeCambiar:true};
}

/* ================= Contraseñas (se guardan solo como huella SHA-256 con sal) ================= */
function sha256(ascii){
  function rr(v,a){return (v>>>a)|(v<<(32-a));}
  var mp=Math.pow, maxWord=mp(2,32), result='', words=[], bl, i, j;
  ascii=unescape(encodeURIComponent(ascii)); bl=ascii.length*8;
  var hash=[], k=[], pc=0, isC={};
  for(var c=2;pc<64;c++){ if(!isC[c]){ for(i=0;i<313;i+=c)isC[i]=c; hash[pc]=(mp(c,.5)*maxWord)|0; k[pc++]=(mp(c,1/3)*maxWord)|0; } }
  hash=hash.slice(0,8);
  ascii+='\x80'; while(ascii.length%64-56)ascii+='\x00';
  for(i=0;i<ascii.length;i++){ j=ascii.charCodeAt(i); words[i>>2]|=j<<((3-i)%4)*8; }
  words[words.length]=((bl/maxWord)|0); words[words.length]=(bl);
  for(j=0;j<words.length;){
    var w=words.slice(j,j+=16), oldHash=hash; hash=hash.slice(0,8);
    for(i=0;i<64;i++){
      var w15=w[i-15], w2=w[i-2], a=hash[0], e=hash[4];
      var t1=hash[7]+(rr(e,6)^rr(e,11)^rr(e,25))+((e&hash[5])^((~e)&hash[6]))+k[i]+(w[i]=(i<16)?w[i]:(w[i-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[i-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))|0);
      var t2=(rr(a,2)^rr(a,13)^rr(a,22))+((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
      hash=[(t1+t2)|0].concat(hash); hash[4]=(hash[4]+t1)|0;
    }
    for(i=0;i<8;i++)hash[i]=(hash[i]+oldHash[i])|0;
  }
  for(i=0;i<8;i++)for(j=3;j+1;j--){ var b=(hash[i]>>(j*8))&255; result+=((b<16)?0:'')+b.toString(16); }
  return result;
}
function salNueva(){ var a=new Uint8Array(12); try{crypto.getRandomValues(a);}catch(e){for(var i=0;i<12;i++)a[i]=Math.random()*256|0;} return [].map.call(a,function(b){return ('0'+b.toString(16)).slice(-2);}).join(''); }
function claveOk(u,clave){ return !!u&&u.hash===sha256(u.sal+clave); }
function ponerClave(u,clave,temporal){ u.sal=salNueva(); u.hash=sha256(u.sal+clave); u.debeCambiar=!!temporal; u.cambio=new Date().toISOString(); }
/* Reglas de contraseña: al menos 8 caracteres, con letras y números */
function reglas(c){ return [[c.length>=8,'Mínimo 8 caracteres'],[/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(c),'Al menos una letra'],[/\d/.test(c),'Al menos un número']]; }
function claveTemporal(){ var n=new Uint8Array(2); try{crypto.getRandomValues(n);}catch(e){n=[Math.random()*256|0,Math.random()*256|0];} return 'Cavi'+(1000+((n[0]<<8|n[1])%9000)); }

/* ================= Estado ================= */
/* Con base de datos (nube.js): usuarios, roles y grupos viven en Supabase; aquí solo queda una copia para abrir sin internet. */
var NB=(window.NUBE&&window.NUBE.activa)?window.NUBE:null;
var KEY=NB?'canalabores-acceso-nube':'canalabores-acceso-v2', A;
var VERSION_PERMISOS=4; /* 2: el tecnólogo pasa a solo visualización · 3: permiso para cargar el histórico PDF · 4: el Jefe de zona Norte también ve Zona Sur */
function load(){ try{var t=localStorage.getItem(KEY); if(t)A=JSON.parse(t);}catch(e){}
  if(NB){ if(!A||!A.roles)A={roles:JSON.parse(JSON.stringify(PERM0)),grupos:[],usuarios:[],lista:[],yo:null,sesion:null}; if(!A.lista||!A.lista.length)A.lista=NB.listaGuardada(); if(!NB.haySesion()){A.sesion=null;A.yo=null;} return; }
  if(!A||!A.usuarios)A=inicial();
  var vp=A.vPermisos||1;
  if(vp<2){ A.roles.tec=JSON.parse(JSON.stringify(PERM0.tec)); }
  if(vp<3){ Object.keys(PERM0).forEach(function(r){ A.roles[r]=A.roles[r]||{}; if(A.roles[r].cargar_indicadores==null)A.roles[r].cargar_indicadores=PERM0[r].cargar_indicadores; }); }
  if(vp<4){ var j=user('u1'); if(j&&!j.todo&&grupo('g2')&&j.grupos.indexOf('g2')<0)j.grupos.push('g2'); }
  if(vp<VERSION_PERMISOS){ A.vPermisos=VERSION_PERMISOS; save(); } }
function save(){ try{localStorage.setItem(KEY,JSON.stringify(A));}catch(e){} }
load();
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function hdaCorta(h){return String(h||'').replace(/^\d+\s+/,'').replace(/\s*\(.*\)\s*$/,'');}
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);}
function user(id){for(var i=0;i<A.usuarios.length;i++)if(A.usuarios[i].id===id)return A.usuarios[i];
  if(NB){ if(A.yo&&A.yo.id===id)return A.yo; var l=A.lista||[]; for(var j=0;j<l.length;j++)if(l[j].id===id)return {id:l[j].id,nombre:l[j].nombre,rol:l[j].rol,color:l[j].color,activo:true,todo:false,grupos:[],sectores:[]}; }
  return null;}
function grupo(id){for(var i=0;i<A.grupos.length;i++)if(A.grupos[i].id===id)return A.grupos[i];return null;}
function me(){ if(NB)return (NB.haySesion()&&A.yo&&A.yo.activo&&A.sesion===A.yo.id)?A.yo:null; var u=user(A.sesion);return u&&u.activo?u:null;}
/* ---- Base de datos: estado del usuario conectado ---- */
function perfilApp(p){ return p?{id:p.id,nombre:p.nombre,rol:p.rol,activo:p.activo!==false,todo:!!p.todo,grupos:p.grupos||[],sectores:p.sectores||[],color:p.color||'#4A574E',debeCambiar:!!p.debe_cambiar,edita:!!p.edita}:null; }
function aplicarEstado(est){
  if(!est)return;
  A.yo=perfilApp(est.yo); if(est.roles)A.roles=est.roles; A.grupos=est.grupos||[];
  A.usuarios=(est.usuarios&&est.usuarios.length)?est.usuarios.map(perfilApp):(A.yo?[A.yo]:[]);
  save();
  if(A.sesion&&(!A.yo||!A.yo.activo)){ A.sesion=null; save(); NB.salir(); if(window.INV){window.INV.olvidar();window.INV.ocultar();} adm.hidden=true; abrirLogin(); toast('Su usuario fue desactivado. Hable con el Administrador.'); return; }
  refrescarInv(); if(!adm.hidden)renderAdmin(); if(!menu.hidden)mostrarMenu();
}
function nom(s){ return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim(); }
function cargarEstado(){ var tm=window.TEC&&window.TEC.bajarMapa?window.TEC.bajarMapa():Promise.resolve(); return Promise.all([NB.rpc('mi_estado'),tm]).then(function(x){ return aplicarEstado(x[0]); }); }
function errNube(e){ return NB.sinRed(e)?'Sin conexión a internet. Intente de nuevo cuando tenga señal.':(e.message||String(e)); }
function permiso(rol,p){ if(FIJOS[rol]&&FIJOS[rol][p])return true; return !!(A.roles[rol]&&A.roles[rol][p]); }
function enGrupo(g,v,k){ return g.haciendas.indexOf(v['Hda'])>=0 || g.sectores.indexOf(v['Sector'])>=0 || g.suertes.indexOf(k)>=0; }
function alcanceDe(u,v,k){
  if(!u)return false; if(u.todo)return true;
  if(u.rol==='tec'&&window.TEC&&window.TEC.tecDe){ var tl=window.TEC.tecDe(v['Hda'],k); if(tl)return nom(tl)===nom(u.nombre); } /* lista «Técnicos por lote» (2026-12-16) */
  if((u.sectores||[]).indexOf(v['Sector'])>=0)return true;
  return (u.grupos||[]).some(function(id){var g=grupo(id);return g&&enGrupo(g,v,k);});
}
function catalogo(){ try{return window.INV&&window.INV.catalogo?window.INV.catalogo():[];}catch(e){return [];} }
function cuenta(fn){ return catalogo().filter(function(r){return fn({'Hda':r.hda,'Sector':r.sector},r.k);}).length; }

/* ================= API para el inventario ================= */
window.CLAPP={
  requiereLogin:true,
  me:function(){var u=me();return u?{nombre:u.nombre,rol:u.rol}:null;},
  puede:function(p){var u=me(); if(!u)return false; if(NB&&p==='administrar_usuarios')return !!u.edita; /* solo el Jefe de zona Norte administra usuarios (2026-12-09) */ if(!permiso(u.rol,p))return false; if(NB&&MODIFICA[p]&&!u.edita&&!(p==='registrar_cosecha'&&u.rol==='jefe'))return false; /* excepción 2026-12-09: los dos jefes de zona registran cosechas */ return true;},
  alcance:function(v,k){return alcanceDe(me(),v,k);},
  abrirAdmin:function(){abrirAdmin();},
  salir:function(){
    if(NB){ var p=NB.pendientes(); if(p){ toast('Hay '+p+(p===1?' cambio':' cambios')+' sin subir a la base de datos. Conéctese a internet y espere a que diga «Guardado» antes de salir.'); NB.sincronizar(); return; }
      NB.salir(); A.yo=null; A.usuarios=[]; if(window.INV&&window.INV.olvidar)window.INV.olvidar(); }
    A.sesion=null;save();if(window.INV&&window.INV.ocultar)window.INV.ocultar();abrirLogin();},
  actualizar:function(est){ if(NB)aplicarEstado(est); },
  sesionVencida:function(){ if(!NB)return; A.sesion=null; save(); if(window.INV&&window.INV.ocultar)window.INV.ocultar(); adm.hidden=true; abrirLogin(); L.err=''; toast('Su sesión se cerró. Entre de nuevo con su contraseña.'); },
  etiqueta:function(){var u=me();return u?u.nombre+' · '+cargoDe(u):'';},
  cambiarClave:function(){var u=me(); if(!u)return; if(window.INV&&window.INV.ocultar)window.INV.ocultar(); adm.hidden=true; L={paso:'cambiar',u:u.id,err:'',voluntario:true}; login.hidden=false; renderLogin();}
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
'.acc-pw{display:flex;align-items:center;border:1.5px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}.acc-pw:focus-within{outline:3px solid var(--brand);outline-offset:0}'+
'.acc-pw input{flex:1;min-width:0;border:0;background:transparent;font:18px var(--f-body);color:var(--ink);padding:0 14px;min-height:52px;outline:none}'+
'.acc-eye{border:0;background:transparent;color:var(--ink-2);min-width:52px;min-height:52px;display:grid;place-items:center;cursor:pointer}.acc-eye[aria-pressed="true"]{color:var(--brand)}'+
'.acc-form{display:grid;gap:12px}.acc-form .acc-btn.pri{min-height:52px;font-size:17px}'+
'.acc-link{border:0;background:none;color:var(--brand);font:700 15px var(--f-body);text-decoration:underline;cursor:pointer;padding:6px 0;justify-self:start}'+
'.acc-rules{list-style:none;margin:0;padding:0;display:grid;gap:4px;font-size:14px}.acc-rules li{color:var(--ink-3)}.acc-rules li.ok{color:var(--ok);font-weight:700}'+
'.acc-grp{font-family:var(--f-head);font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin:6px 0 -2px}'+
'.acc-temp{font:700 24px ui-monospace,Menlo,monospace;letter-spacing:.08em;background:var(--surface-2);border:1px dashed var(--line);border-radius:10px;padding:10px 14px;text-align:center;user-select:all}'+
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
'.acc-op{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:2px solid var(--line);background:var(--surface);color:var(--ink);border-radius:16px;padding:16px;cursor:pointer;min-height:86px;font-family:var(--f-body)}'+
'.acc-op:hover,.acc-op:focus-visible{border-color:var(--brand)}.acc-op:disabled{opacity:.6;cursor:wait}.acc-op .ic{font-size:34px;line-height:1;flex:none}.acc-op b{display:block;font-family:var(--f-head);font-size:21px}.acc-op small{display:block;color:var(--ink-3);font-size:14px;margin-top:3px}'+
'.acc-menu .acc-row .acc-btn{flex:1 1 auto}'+
'@media (max-width:760px){.acc-body{grid-template-columns:minmax(0,1fr)}.acc-g2{grid-template-columns:1fr}}';
var st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

/* ================= Ingreso ================= */
/* Pasos: lista (elegir usuario) → clave → cambiar (obligatorio la primera vez, o voluntario) */
var L={paso:'lista',u:null,err:''}, INTENTOS={};
var login=document.createElement('div'); login.className='acc'; login.hidden=true; login.setAttribute('role','dialog'); login.setAttribute('aria-label','Ingreso');
document.body.appendChild(login);
function ini(n){var w=String(n).split(/\s+/).filter(function(x){return x&&!/^(de|del|la|las|los|y)$/i.test(x);}); return (w.length>1?w[0].charAt(0)+w[w.length-1].charAt(0):String(n).slice(0,2)).toUpperCase();}
var OJO='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
var OJO_NO='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
function campoClave(id,label,auto){
  return '<div class="acc-f"><label for="'+id+'">'+label+'</label><div class="acc-pw"><input id="'+id+'" type="password" autocomplete="'+auto+'" autocapitalize="off" spellcheck="false">'+
    '<button type="button" class="acc-eye" data-eye="'+id+'" aria-label="Mostrar contraseña" aria-pressed="false">'+OJO+'</button></div></div>';
}
function avatar(u,big){ return '<span class="acc-av" style="background:'+esc(u.color||'#4A574E')+(big?';width:64px;height:64px;font-size:24px':'')+'">'+esc(ini(u.nombre))+'</span>'; }
function bloqueo(id){ var b=INTENTOS[id]; return b&&b.hasta>Date.now()?Math.ceil((b.hasta-Date.now())/1000):0; }
function renderLogin(){
  if(login.hidden)return;
  var h='<div class="acc-card">';
  if(L.paso==='lista'){
    var act=NB?(A.lista||[]):A.usuarios.filter(function(u){return u.activo;});
    if(NB&&!act.length)h+='<p class="acc-note">'+(L.cargandoLista?'Cargando usuarios…':'No se pudo traer la lista de usuarios. Revise la conexión a internet.')+'</p>';
    var grupos=[['jefe','Jefes de zona'],['tec','Tecnólogos'],['cons','Gerencia'],['admin','Administración']];
    h+='<h1>'+(NB?'CañaLabores':'Inventario de suertes')+'<small>¿Quién va a entrar? Toque su nombre.</small></h1>'+
      grupos.map(function(g){ var us=act.filter(function(u){return u.rol===g[0]||(g[0]==='admin'&&u.rol==='perm');}); if(!us.length)return '';
        return '<div class="acc-grp">'+g[1]+'</div><div style="display:grid;gap:8px">'+us.map(function(u){
          return '<button class="acc-u" data-l="'+u.id+'">'+avatar(u)+'<span><b>'+esc(u.nombre)+'</b><small>'+esc(cargoDe(u))+'</small></span></button>';}).join('')+'</div>';}).join('');
  } else {
    var u=user(L.u);
    var head='<div class="acc-row"><button class="acc-btn" data-l="atras">← '+(L.paso==='cambiar'&&L.voluntario&&me()?'Volver':'Cambiar de usuario')+'</button></div>'+
      '<div style="display:flex;gap:12px;align-items:center">'+avatar(u,true)+'<div><b style="font-size:20px;display:block">'+esc(u.nombre)+'</b><span class="acc-note">'+esc(cargoDe(u))+'</span></div></div>';
    if(L.paso==='clave'){
      var seg=bloqueo(u.id);
      h+=head+'<form class="acc-form" data-form="entrar" novalidate>'+campoClave('lClave','Contraseña','current-password')+
        '<div class="acc-err" role="alert">'+esc(seg?'Demasiados intentos. Espere '+seg+' segundos.':L.err)+'</div>'+
        '<button class="acc-btn pri" type="submit"'+(seg?' disabled':'')+'>Entrar</button></form>'+
        '<button class="acc-link" data-l="cambiar">Cambiar mi contraseña</button>'+
        '<details><summary class="acc-link" style="list-style:none">¿Olvidó su contraseña?</summary><p class="acc-note">Pídale al Administrador que se la restablezca. Él le dará una contraseña temporal y la app le pedirá cambiarla al entrar.</p></details>';
    } else {
      var obligado=u.debeCambiar&&!L.voluntario;
      h+=head+(obligado?'<p class="acc-warn">Es su primera entrada o le restablecieron la contraseña. Cree una contraseña nueva para continuar.</p>':'<h1 style="font-size:22px">Cambiar contraseña</h1>')+
        '<form class="acc-form" data-form="cambiar" novalidate>'+(obligado&&L.actualOk?'':campoClave('cActual',obligado?'Contraseña temporal':'Contraseña actual','current-password'))+
        campoClave('cNueva','Contraseña nueva','new-password')+campoClave('cConf','Repita la contraseña nueva','new-password')+
        '<ul class="acc-rules" id="cReglas">'+reglasHTML('')+'</ul>'+
        '<div class="acc-err" role="alert">'+esc(L.err)+'</div>'+
        '<button class="acc-btn pri" type="submit">Guardar contraseña'+(obligado?' y entrar':'')+'</button></form>';
    }
  }
  if(L.ocupado)h=h.replace(/(<button class="acc-btn pri" type="submit")/,'$1 disabled');
  login.innerHTML=h+'<p class="acc-note" style="text-align:center">'+(NB?(L.ocupado?'Conectando con la base de datos…':'CAVI · Zona Norte · datos guardados en la base de datos'):'Prototipo · las contraseñas se guardan cifradas en este equipo.')+'</p></div>';
  var f=login.querySelector('input[type=password]'); if(f)setTimeout(function(){try{f.focus();}catch(e){}},30);
}
function reglasHTML(c){ var cf=document.getElementById('cConf'); var lista=reglas(c).concat([[!!c&&cf&&cf.value===c,'Las dos contraseñas coinciden']]);
  return lista.map(function(r){return '<li class="'+(r[0]?'ok':'')+'">'+(r[0]?'✓ ':'○ ')+r[1]+'</li>';}).join(''); }
function val(id){var e=document.getElementById(id);return e?e.value:'';}
login.addEventListener('click',function(ev){
  var eye=ev.target.closest('[data-eye]');
  if(eye){ var inp=document.getElementById(eye.getAttribute('data-eye')), ver=inp.type==='password';
    inp.type=ver?'text':'password'; eye.setAttribute('aria-pressed',String(ver)); eye.setAttribute('aria-label',ver?'Ocultar contraseña':'Mostrar contraseña'); eye.innerHTML=ver?OJO_NO:OJO; inp.focus(); return; }
  var t=ev.target.closest('[data-l]'); if(!t)return;
  var l=t.getAttribute('data-l');
  if(l==='atras'){ if(L.paso==='cambiar'&&L.voluntario&&me()){ L={paso:'lista',u:null,err:''}; login.hidden=true; entrar(); return; } L={paso:'lista',u:null,err:''}; renderLogin(); return; }
  if(l==='cambiar'){ L={paso:'cambiar',u:L.u,err:'',voluntario:true}; renderLogin(); return; }
  L={paso:'clave',u:l,err:''}; renderLogin();
});
login.addEventListener('input',function(ev){ if(ev.target.id==='cNueva'||ev.target.id==='cConf'){ var r=document.getElementById('cReglas'); if(r)r.innerHTML=reglasHTML(val('cNueva')); } });
login.addEventListener('submit',function(ev){
  ev.preventDefault(); var form=ev.target.getAttribute('data-form'), u=user(L.u); if(!u)return;
  if(NB){ if(!L.ocupado)enviarNube(form,u); return; }
  if(form==='entrar'){
    if(bloqueo(u.id)){renderLogin();return;}
    var c=val('lClave'); if(!c){L.err='Escriba su contraseña.';renderLogin();return;}
    if(!claveOk(u,c)){ var b=INTENTOS[u.id]=INTENTOS[u.id]||{n:0,hasta:0}; b.n++;
      if(b.n>=5){ b.n=0; b.hasta=Date.now()+30000; setTimeout(renderLogin,30500); }
      L.err='Contraseña incorrecta.'+(b.n>=3?' Le quedan '+(5-b.n)+' intentos.':''); renderLogin(); return; }
    INTENTOS[u.id]={n:0,hasta:0};
    if(u.debeCambiar){ L={paso:'cambiar',u:u.id,err:'',actualOk:true}; L.temp=c; renderLogin(); return; }
    A.sesion=u.id; save(); L={paso:'lista',u:null,err:''}; login.hidden=true; entrar(); return;
  }
  if(form==='cambiar'){
    var actual=L.actualOk?L.temp:val('cActual'), nueva=val('cNueva'), conf=val('cConf');
    if(!claveOk(u,actual)){ L.err=(u.debeCambiar&&!L.voluntario?'La contraseña temporal':'La contraseña actual')+' no es correcta.'; renderLogin(); return; }
    var malas=reglas(nueva).filter(function(r){return !r[0];});
    if(malas.length){ L.err='La contraseña nueva no cumple: '+malas.map(function(r){return r[1].toLowerCase();}).join(', ')+'.'; renderLogin(); return; }
    if(nueva!==conf){ L.err='Las dos contraseñas nuevas no coinciden.'; renderLogin(); return; }
    if(nueva===actual){ L.err='La contraseña nueva debe ser distinta de la anterior.'; renderLogin(); return; }
    ponerClave(u,nueva,false); A.sesion=u.id; save(); L={paso:'lista',u:null,err:''}; login.hidden=true; toast('Contraseña cambiada'); entrar(); return;
  }
});
/* Entrada y cambio de contraseña contra la base de datos (Supabase Auth) */
function enviarNube(form,u){
  var fallo=function(e,msg){ L.ocupado=false; L.err=msg||errNube(e); renderLogin(); };
  if(form==='entrar'){
    if(bloqueo(u.id)){renderLogin();return;}
    var c=val('lClave'); if(!c){L.err='Escriba su contraseña.';renderLogin();return;}
    L.ocupado=true; L.err=''; renderLogin();
    NB.entrar(u.id,c).then(function(){ INTENTOS[u.id]={n:0,hasta:0}; A.sesion=u.id; return cargarEstado(); }).then(function(){
      L.ocupado=false; save();
      if(!A.yo){ NB.salir(); A.sesion=null; fallo(null,'Su usuario no tiene perfil en la base de datos. Hable con el Administrador.'); return; }
      if(A.yo.debeCambiar){ L={paso:'cambiar',u:u.id,err:'',actualOk:true}; L.temp=c; renderLogin(); return; }
      if(NB.sesionAps)APS_P=NB.sesionAps(u.id,c);
      L={paso:'lista',u:null,err:''}; login.hidden=true; entrar();
    },function(e){
      A.sesion=null; if(NB.haySesion()&&!A.yo)NB.salir();
      if(e&&(e.status===400||e.code==='invalid_credentials')){ var b=INTENTOS[u.id]=INTENTOS[u.id]||{n:0,hasta:0}; b.n++;
        if(b.n>=5){ b.n=0; b.hasta=Date.now()+30000; setTimeout(renderLogin,30500); }
        fallo(e,'Contraseña incorrecta.'+(b.n>=3?' Le quedan '+(5-b.n)+' intentos.':'')); return; }
      fallo(e,NB.sinRed(e)?'Sin conexión a internet. Para entrar se necesita señal (después la app funciona sin internet).':null);
    });
    return;
  }
  if(form==='cambiar'){
    var obligado=u.debeCambiar&&!L.voluntario;
    var actual=L.actualOk?L.temp:val('cActual'), nueva=val('cNueva'), conf=val('cConf');
    if(!actual){ L.err='Escriba '+(obligado?'la contraseña temporal':'su contraseña actual')+'.'; renderLogin(); return; }
    var malas=reglas(nueva).filter(function(r){return !r[0];});
    if(malas.length){ L.err='La contraseña nueva no cumple: '+malas.map(function(r){return r[1].toLowerCase();}).join(', ')+'.'; renderLogin(); return; }
    if(nueva!==conf){ L.err='Las dos contraseñas nuevas no coinciden.'; renderLogin(); return; }
    if(nueva===actual){ L.err='La contraseña nueva debe ser distinta de la anterior.'; renderLogin(); return; }
    L.ocupado=true; L.err=''; renderLogin();
    NB.entrar(u.id,actual).catch(function(e){ if(e&&(e.status===400||e.code==='invalid_credentials')){ e.claveMala=true; } throw e; })
      .then(function(){ return NB.cambiarClave(nueva); }).then(function(){ A.sesion=u.id; return cargarEstado(); }).then(function(){
        if(NB.sesionAps)APS_P=NB.sesionAps(u.id,nueva);
        L={paso:'lista',u:null,err:''}; save(); login.hidden=true; toast('Contraseña cambiada'); entrar();
      },function(e){
        if(e&&e.claveMala){ fallo(e,(obligado?'La contraseña temporal':'La contraseña actual')+' no es correcta.'); return; }
        if(e&&e.code==='same_password'){ fallo(e,'La contraseña nueva debe ser distinta de la anterior.'); return; }
        if(e&&e.code==='weak_password'){ fallo(e,'La contraseña nueva es muy débil. Use al menos 8 caracteres con letras y números.'); return; }
        fallo(e);
      });
  }
}
function abrirLogin(){ if(window.TEC)window.TEC.ocultar(); adm.hidden=true; menu.hidden=true; APS_P=null;L={paso:'lista',u:null,err:''}; login.hidden=false;
  if(NB){ L.cargandoLista=!(A.lista&&A.lista.length); NB.usuariosLogin().then(function(l){ A.lista=l; save(); L.cargandoLista=false; if(L.paso==='lista')renderLogin(); },function(){ L.cargandoLista=false; if(L.paso==='lista')renderLogin(); }); }
  renderLogin(); }
function entrar(){
  var u=me(); if(!u){abrirLogin();return;}
  if(NB&&u.debeCambiar){ login.hidden=false; L={paso:'cambiar',u:u.id,err:''}; renderLogin(); return; }
  if(NB){ mostrarMenu(); return; } /* con base de datos: primero el menú (Inventario / Resumen APS) */
  if(!permiso(u.rol,'ver_inventario')){ if(permiso(u.rol,'administrar_usuarios')){abrirAdmin();return;} A.sesion=null;save();abrirLogin();toast('Su rol no tiene permiso para ver el inventario.');return; }
  if(window.INV){ window.INV.open(); }
}

/* ================= Menú de inicio (después de la contraseña) ================= */
var menu=document.createElement('div'); menu.className='acc acc-menu'; menu.hidden=true; menu.setAttribute('role','dialog'); menu.setAttribute('aria-label','Menú');
document.body.appendChild(menu);
var APS_P=null; /* sesión aparte para el Resumen APS, pedida al entrar con la contraseña */
function mostrarMenu(){
  var u=me(); if(!u){ abrirLogin(); return; }
  if(window.INV&&window.INV.ocultar)window.INV.ocultar(); if(window.TEC){ window.TEC.ocultar(); window.TEC.revisar(); } adm.hidden=true; login.hidden=true; menu.hidden=false;
  var verInv=permiso(u.rol,'ver_inventario'), soloPerm=u.rol==='perm';
  menu.innerHTML='<div class="acc-card">'+
    '<div style="display:flex;gap:12px;align-items:center">'+avatar(u,true)+'<h1>CañaLabores<small>'+esc(u.nombre)+' · '+esc(cargoDe(u))+'</small></h1></div>'+
    '<p class="acc-note" style="margin:0">¿Qué quiere abrir?</p>'+
    (verInv?'<button class="acc-op" data-m="inv"><span class="ic" aria-hidden="true">📋</span><span><b>Inventario de suertes</b><small>Cronológico CAVI · cosechas, PPTO 2027, Excel Final</small></span></button>':'')+
    (soloPerm?'':'<button class="acc-op" data-m="aps"><span class="ic" aria-hidden="true">🚜</span><span><b>Resumen APS</b><small>Adecuación, preparación y siembra · Zona Norte y Sur</small></span></button>'+
    '<button class="acc-op" data-m="riegos"><span class="ic" aria-hidden="true">💧</span><span><b>Programación de riegos</b><small>Balance hídrico · prioridades, reporte por técnico, Excel</small></span></button>')+
    '<button class="acc-op" data-m="permisos"><span class="ic" aria-hidden="true">📝</span><span><b>Permisos</b><small>Solicitud de permiso personal · firma, foto y PDF</small></span></button>'+
    (verInv?'<button class="acc-op" data-m="madurantes"><span class="ic" aria-hidden="true">🌾</span><span><b>Madurantes</b><small>Fecha de aplicación y dosis de madurante · PDF y Excel</small></span></button>':'')+
    (verInv?'<button class="acc-op" data-m="formulaciones"><span class="ic" aria-hidden="true">🧪</span><span><b>Formulaciones</b><small>Herbicidas, abonos y semilla · total de insumos, imagen y PDF</small></span></button>':'')+
    (verInv?'<button class="acc-op" data-m="suelos"><span class="ic" aria-hidden="true">🌱</span><span><b>Análisis de suelos</b><small>Química por suerte · rangos, mapa de MO y pH, Excel</small></span></button>':'')+ /* Suelos (2026-12-19): ve quien ve el Inventario; edita solo el Jefe de zona Norte */
    (verInv?'<button class="acc-op" data-m="labores"><span class="ic" aria-hidden="true">🗓️</span><span><b>Labores de campo</b><small>Roturación, abono, malezas y lluvia · semáforo y tablero</small></span></button>':'')+ /* Labores (2026-12-20): ve quien ve el Inventario; registra solo el Jefe de zona Norte */
    (window.TEC&&window.TEC.puede()?'<button class="acc-op" data-m="tecnicos"><span class="ic" aria-hidden="true">👷</span><span><b>Técnicos por lote</b><small>Solo usted · qué técnico atiende cada lote, editable</small></span></button>':'')+ /* Técnicos por lote (2026-12-15): solo el Jefe de zona Norte */
    (u.edita||soloPerm?'':'<p class="acc-note" style="margin:0">Su usuario es de <b>solo consulta</b>: puede ver y descargar, no modificar.</p>')+
    '<div class="acc-row">'+(window.CLAPP.puede('administrar_usuarios')?'<button class="acc-btn" data-m="usuarios">👥 Usuarios</button>':'')+
      '<button class="acc-btn" data-m="clave">🔑 Mi contraseña</button><button class="acc-btn" data-m="salir" title="Cerrar la sesión y volver a la pantalla de ingreso">⎋ Salir</button></div>'+
  '</div>';
  menu.scrollTop=0;
}
if(NB)window.CLAPP.menu=function(){ mostrarMenu(); };
menu.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-m]'); if(!t)return; var m=t.getAttribute('data-m');
  if(m==='inv'){ menu.hidden=true; if(window.INV)window.INV.open(); return; }
  if(m==='aps'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…';
    var ir=function(){ location.href='aps/'; };
    if(APS_P){ Promise.race([APS_P,new Promise(function(r){setTimeout(r,6000);})]).then(ir,ir); } else ir(); return; }
  if(m==='riegos'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…'; location.href='riegos/'; return; } /* Riegos usa esta misma sesión: no pide contraseña */
  if(m==='permisos'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…'; location.href='permisos/'; return; } /* Permisos (2026-12-10) usa esta misma sesión: no pide contraseña */
  if(m==='madurantes'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…'; location.href='madurantes/'; return; } /* Madurantes (2026-12-12) usa esta misma sesión: no pide contraseña */
  if(m==='formulaciones'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…'; location.href='formulaciones/'; return; } /* Formulaciones (2026-12-12) usa esta misma sesión: no pide contraseña */
  if(m==='suelos'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…'; location.href='suelos/'; return; } /* Suelos (2026-12-19) usa esta misma sesión: no pide contraseña */
  if(m==='labores'){ t.disabled=true; t.querySelector('small').textContent='Abriendo…'; location.href='labores/'; return; } /* Labores (2026-12-20) usa esta misma sesión: no pide contraseña */
  if(m==='tecnicos'){ if(window.TEC&&window.TEC.puede()){ menu.hidden=true; window.TEC.open(); } return; }
  if(m==='usuarios'){ menu.hidden=true; M.desdeMenu=true; abrirAdmin(); return; }
  if(m==='clave'){ menu.hidden=true; window.CLAPP.cambiarClave(); return; }
  if(m==='salir'){ window.CLAPP.salir(); return; }
});

/* ================= Administración ================= */
var M={tab:'usuarios',sel:null,borrador:null,q:'',confirm:null};
var adm=document.createElement('div'); adm.className='acc acc-adm'; adm.hidden=true; adm.setAttribute('role','dialog'); adm.setAttribute('aria-label','Usuarios y permisos');
document.body.appendChild(adm);
var tst=null;
function toast(m){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='acc-toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var me_=tst; setTimeout(function(){if(me_.parentNode)me_.remove();},3000); }
function abrirAdmin(){ var u=me(); if(!u||!window.CLAPP.puede('administrar_usuarios'))return; adm.hidden=false; M.sel=null; M.borrador=null; renderAdmin(); adm.scrollTop=0; }
function cerrarAdmin(){ M.temp=null; adm.hidden=true; var u=me(); if(u&&NB&&M.desdeMenu){ M.desdeMenu=false; mostrarMenu(); return; } if(u&&permiso(u.rol,'ver_inventario')&&window.INV){window.INV.open();} else if(!u) abrirLogin(); }
function hdasSectores(){ var m={}; catalogo().forEach(function(r){ m[r.hda]=m[r.hda]||{}; if(r.sector)m[r.hda][r.sector]=(m[r.hda][r.sector]||0)+1; }); return m; }
function resumenAlcance(u){
  if(u.todo)return 'Todas las suertes';
  var p=[]; if(u.grupos.length)p.push(u.grupos.map(function(id){var g=grupo(id);return g?g.nombre:'';}).filter(Boolean).join(', '));
  if(u.sectores.length)p.push(u.sectores.length+(u.sectores.length===1?' sector':' sectores'));
  return (p.join(' · ')||'Sin datos asignados')+' · '+cuenta(function(v,k){return alcanceDe(u,v,k);})+' suertes';
}
/* Pinta sin sacar de la pantalla la casilla que se está escribiendo: si se reemplaza, el celular
   reinicia el teclado (vuelve a letras) en cada número (15-dic-2026) */
function pintaFocoA(cont,h){ var a=document.activeElement;
  if(!(a&&a.id&&a.tagName==='INPUT'&&/^(search|text|tel|number|)$/.test(a.type)&&cont.contains(a))){ cont.innerHTML=h; return; }
  var tmp=cont.cloneNode(false); tmp.innerHTML=h; if(!tmp.querySelector('#'+a.id.replace(/([^\w-])/g,'\\$1'))){ cont.innerHTML=h; return; } parcheFocoA(cont,tmp,a); }
function parcheFocoA(a,b,keep){ var ac=[].slice.call(a.childNodes), bc=[].slice.call(b.childNodes);
  var ia=-1, ib=-1, i; for(i=0;i<ac.length;i++){ if(ac[i]===keep||(ac[i].nodeType===1&&ac[i].contains(keep))){ ia=i; break; } }
  for(i=0;i<bc.length;i++){ if(bc[i].nodeType===1&&(bc[i].id===keep.id||bc[i].querySelector('#'+keep.id.replace(/([^\w-])/g,'\\$1')))){ ib=i; break; } }
  if(ia<0||ib<0){ a.innerHTML=b.innerHTML; return; }
  var ancla=ac[ia]; ac.forEach(function(n,j){ if(j!==ia)a.removeChild(n); });
  bc.slice(0,ib).forEach(function(n){ a.insertBefore(n,ancla); }); bc.slice(ib+1).forEach(function(n){ a.appendChild(n); });
  if(ancla!==keep)parcheFocoA(ancla,bc[ib],keep); }
function renderAdmin(){
  if(adm.hidden)return;
  var u=me(), sc=adm.scrollTop;
  var h='<div class="acc-head"><div class="top"><h1>Usuarios y permisos<small>'+esc(u.nombre)+' · '+esc(cargoDe(u))+'</small></h1>'+
    '<div class="acc-row">'+(permiso(u.rol,'ver_inventario')?'<button class="acc-btn" data-a="cerrar">← Volver al inventario</button>':'')+'<button class="acc-btn" data-a="miClave">Mi contraseña</button><button class="acc-btn" data-a="salir">Salir</button></div></div>'+
    '<div class="acc-tabs" role="tablist">'+[['usuarios','Usuarios'],['roles','Roles y permisos'],['grupos','Grupos de datos']].map(function(t){return '<button data-tab="'+t[0]+'" aria-pressed="'+(M.tab===t[0])+'">'+t[1]+'</button>';}).join('')+'</div></div>';
  if(M.tab==='usuarios')h+=tabUsuarios(); else if(M.tab==='roles')h+=tabRoles(); else h+=tabGrupos();
  if(M.confirm)h+='<div class="acc" style="background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:110"><div class="acc-card" style="margin:0"><h1 style="font-size:22px">Confirmar</h1><p>'+esc(M.confirm.msg)+'</p><div class="acc-row"><button class="acc-btn" data-a="confNo">Cancelar</button><button class="acc-btn bad" data-a="'+M.confirm.act+'" style="flex:1">'+esc(M.confirm.ok)+'</button></div></div></div>';
  pintaFocoA(adm,h); adm.scrollTop=sc;
  if(M.irPanel){ M.irPanel=false; var pn=adm.querySelector('.acc-panel'); if(pn&&window.innerWidth<=760)pn.scrollIntoView({block:'start'}); }
}
/* ---- Usuarios ---- */
function tabUsuarios(){
  var lista='<div class="acc-list"><button class="acc-btn pri" data-a="nuevoU">+ Nuevo usuario</button>'+A.usuarios.map(function(x){
    return '<button class="acc-li'+(x.activo?'':' off')+'" data-u="'+x.id+'" aria-pressed="'+(M.sel===x.id)+'"><span class="acc-av" style="background:'+esc(x.color)+'">'+esc(ini(x.nombre))+'</span><span><b>'+esc(x.nombre)+'<span class="acc-chip">'+esc(cargoDe(x))+'</span></b><small>'+(x.activo?'':'Inactivo · ')+esc(resumenAlcance(x))+'</small></span></button>';}).join('')+'</div>';
  var d=M.borrador;
  if(!d)return '<div class="acc-body">'+lista+'<div class="acc-panel"><h2>Elija un usuario</h2><p class="acc-note">Toque un usuario para cambiar su rol, su clave y las suertes que puede ver, o cree uno nuevo.</p>'+notaPrototipo()+'</div></div>';
  var hs=hdasSectores();
  var p='<div class="acc-panel"><h2>'+(d.nuevo?'Nuevo usuario':esc(d.nombre))+'</h2>'+
    '<div class="acc-g2"><div class="acc-f"><label for="uNom">Nombre</label><input id="uNom" value="'+esc(d.nombre)+'" autocomplete="off"></div>'+
    '<div class="acc-f"><label>Contraseña</label>'+(d.nuevo?'<span class="acc-note">Al guardar se crea una contraseña temporal que la persona cambia en su primera entrada.</span>':
      '<div class="acc-row"><span class="acc-note" style="flex:1">'+(d.debeCambiar?'Pendiente: debe cambiarla en su próxima entrada.':'La persona ya tiene su propia contraseña.')+'</span><button class="acc-btn" data-a="resetClave">Restablecer contraseña</button></div>')+'</div></div>'+
    (M.temp&&M.temp.id===d.id?'<div class="acc-sum" style="display:grid;gap:6px">Contraseña temporal de '+esc(d.nombre)+'. Entréguesela; solo se muestra esta vez:<div class="acc-temp">'+esc(M.temp.clave)+'</div></div>':'')+
    '<div class="acc-g2"><div class="acc-f"><label for="uRol">Rol</label><select id="uRol">'+ROLES.map(function(r){return '<option value="'+r[0]+'"'+(d.rol===r[0]?' selected':'')+'>'+r[1]+'</option>';}).join('')+'</select></div>'+
    '<label class="acc-ck" style="align-self:end"><input type="checkbox" id="uAct"'+(d.activo?' checked':'')+'> Usuario activo (puede entrar)</label></div>'+
    '<h3>Datos que puede ver y editar</h3>'+
    '<div class="acc-seg" role="group" aria-label="Alcance"><button data-a="todoSi" aria-pressed="'+(!!d.todo)+'">Todas las suertes</button><button data-a="todoNo" aria-pressed="'+(!d.todo)+'">Solo lo asignado</button></div>';
  if(!d.todo){
    p+='<div><b>Grupos de datos</b><div class="acc-cols">'+A.grupos.map(function(g){return '<label class="acc-ck"><input type="checkbox" data-ug="'+g.id+'"'+(d.grupos.indexOf(g.id)>=0?' checked':'')+'> '+esc(g.nombre)+' <small>'+cuenta(function(v,k){return enGrupo(g,v,k);})+'</small></label>';}).join('')+'</div></div>'+
      '<div style="display:grid;gap:8px"><b>Sectores sueltos</b>'+Object.keys(hs).sort().map(function(hd){
        return '<div class="acc-hda"><span class="acc-note">'+esc(hdaCorta(hd))+'</span><div class="acc-cols" style="padding-left:0">'+Object.keys(hs[hd]).sort().map(function(s){return '<label class="acc-ck"><input type="checkbox" data-us="'+esc(s)+'"'+(d.sectores.indexOf(s)>=0?' checked':'')+'> '+esc(s)+' <small>'+hs[hd][s]+'</small></label>';}).join('')+'</div></div>';}).join('')+'</div>';
  }
  p+='<div class="acc-sum" id="uSum">Verá '+cuenta(function(v,k){return alcanceDe(d,v,k);})+' suertes · '+esc(ROLN[d.rol])+': '+OBJ.filter(function(o){return (NB&&o[0]==='administrar_usuarios')?!!d.edita:(permiso(d.rol,o[0])&&!(NB&&MODIFICA[o[0]]&&!d.edita&&!(o[0]==='registrar_cosecha'&&d.rol==='jefe')));}).map(function(o){return o[1].toLowerCase();}).join(', ')+'</div>'+
    '<div class="acc-row"><button class="acc-btn pri" data-a="guardarU" style="flex:1">✓ Guardar usuario</button>'+(d.nuevo?'':'<button class="acc-btn bad" data-a="borrarU">Eliminar</button>')+'</div></div>';
  return '<div class="acc-body">'+lista+p+'</div>';
}
function leerU(){ var d=M.borrador; if(!d)return; var g=function(id){return document.getElementById(id);};
  if(g('uNom'))d.nombre=g('uNom').value.trim(); if(g('uRol'))d.rol=g('uRol').value; if(g('uAct'))d.activo=g('uAct').checked;
  if(!d.todo){ d.grupos=[].map.call(adm.querySelectorAll('[data-ug]:checked'),function(x){return x.getAttribute('data-ug');}); d.sectores=[].map.call(adm.querySelectorAll('[data-us]:checked'),function(x){return x.getAttribute('data-us');}); } }
function adminsActivos(excepto){return A.usuarios.filter(function(x){return x.activo&&x.rol==='admin'&&x.id!==excepto;}).length;}
function guardarU(){
  leerU(); var d=M.borrador;
  if(!d.nombre){toast('Escriba el nombre');return;}
  if(A.usuarios.some(function(x){return x.id!==d.id&&x.nombre.toLowerCase()===d.nombre.toLowerCase();})){toast('Ya existe un usuario con ese nombre');return;}
  if(!d.nuevo&&(d.rol!=='admin'||!d.activo)&&user(d.id).rol==='admin'&&adminsActivos(d.id)===0){toast('Debe quedar al menos un Administrador activo');return;}
  var prev=d.nuevo?null:user(d.id);
  var obj={id:d.id,nombre:d.nombre,rol:d.rol,activo:d.activo,todo:!!d.todo,grupos:d.todo?[]:d.grupos,sectores:d.todo?[]:d.sectores,color:d.color,
    sal:prev?prev.sal:'',hash:prev?prev.hash:'',debeCambiar:prev?prev.debeCambiar:true};
  if(NB){ adminNube('admin_guardar_usuario',{u:{id:obj.id,nombre:obj.nombre,rol:obj.rol,activo:obj.activo,todo:obj.todo,grupos:obj.grupos,sectores:obj.sectores,color:obj.color}},function(res){
    if(res&&res.clave)M.temp={id:obj.id,clave:res.clave}; M.sel=obj.id; var nu=user(obj.id); M.borrador=nu?JSON.parse(JSON.stringify(nu)):null; toast('Usuario guardado'); }); return; }
  if(d.nuevo){ var tmp=claveTemporal(); ponerClave(obj,tmp,true); M.temp={id:obj.id,clave:tmp}; A.usuarios.push(obj); }
  else A.usuarios[A.usuarios.indexOf(prev)]=obj;
  save(); M.sel=obj.id; M.borrador=JSON.parse(JSON.stringify(obj)); toast('Usuario guardado'); renderAdmin(); refrescarInv();
}
/* ---- Roles ---- */
function tabRoles(){
  return '<div class="acc-body full"><div class="acc-panel"><h2>Permisos por rol</h2><p class="acc-note">'+(NB?'Marque qué puede ver o descargar cada rol. Por regla, solo el Jefe de zona Norte modifica datos y administra usuarios: aunque un rol tenga marcado registrar, corregir, editar o cargar, los demás quedan de solo consulta. Excepción: los dos jefes de zona registran cosechas (Cosechas preliminares).':'Marque qué puede hacer cada rol. Los datos que ve cada persona se asignan en Usuarios. Los permisos en gris no se pueden quitar al Administrador.')+'</p>'+
    '<div class="acc-tw"><table><thead><tr><th>Objeto (función)</th>'+ROLES.map(function(r){return '<th class="c">'+r[1]+'</th>';}).join('')+'</tr></thead><tbody>'+
    OBJ.filter(function(o){return !(NB&&o[0]==='administrar_usuarios');}).map(function(o){return '<tr><td><b>'+o[1]+'</b>'+(o[2]?'<small>'+o[2]+'</small>':'')+'</td>'+ROLES.map(function(r){var fijo=FIJOS[r[0]]&&FIJOS[r[0]][o[0]];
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
    '<div class="acc-f"><label for="gNom">Nombre del grupo</label><input id="gNom" value="'+esc(d.nombre)+'" autocomplete="off" placeholder="Ej. Frente de cosecha La Teja"></div>'+
    '<div style="display:grid;gap:8px"><b>Haciendas y sectores</b>'+Object.keys(hs).sort().map(function(hd){
      return '<div class="acc-hda"><label class="acc-ck"><input type="checkbox" data-gh="'+esc(hd)+'"'+(d.haciendas.indexOf(hd)>=0?' checked':'')+'> Toda la hacienda '+esc(hdaCorta(hd))+'</label><div class="acc-cols">'+
        Object.keys(hs[hd]).sort().map(function(s){return '<label class="acc-ck"><input type="checkbox" data-gs="'+esc(s)+'"'+(d.sectores.indexOf(s)>=0?' checked':'')+'> '+esc(s)+' <small>'+hs[hd][s]+'</small></label>';}).join('')+'</div></div>';}).join('')+'</div>'+
    '<div style="display:grid;gap:8px"><b>Suertes sueltas</b><div class="acc-tags">'+(d.suertes.length?d.suertes.map(function(k){var r=cat.filter(function(x){return x.k===k;})[0];return '<span class="acc-tag">'+esc(r?r.suerte+' · lote '+r.lote:k)+'<button data-a="quitarS" data-s="'+esc(k)+'" aria-label="Quitar">✕</button></span>';}).join(''):'<span class="acc-note">Ninguna</span>')+'</div>'+
    '<div class="acc-f"><label for="gQ">Buscar suerte, lote o sector para agregar</label><input id="gQ" value="'+esc(M.q)+'" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Ej. 1395-810 o 281"></div>'+
    (res.length?'<div class="acc-res">'+res.map(function(r){return '<button data-a="agregarS" data-s="'+esc(r.k)+'">+ '+esc(r.suerte)+' · lote '+esc(r.lote)+' · '+esc(hdaCorta(r.hda))+' · '+esc(r.sector)+'</button>';}).join('')+'</div>':(w?'<span class="acc-note">Sin resultados</span>':''))+'</div>'+
    '<div class="acc-sum">El grupo tiene '+cuenta(function(v,k){return enGrupo(d,v,k);})+' suertes</div>'+
    '<div class="acc-row"><button class="acc-btn pri" data-a="guardarG" style="flex:1">✓ Guardar grupo</button>'+(d.nuevo?'':'<button class="acc-btn bad" data-a="borrarG">Eliminar</button>')+'</div></div>';
  return '<div class="acc-body">'+lista+p+'</div>';
}
function leerG(){ var d=M.borrador; if(!d)return; var n=document.getElementById('gNom'); if(n)d.nombre=n.value.trim();
  d.haciendas=[].map.call(adm.querySelectorAll('[data-gh]:checked'),function(x){return x.getAttribute('data-gh');});
  d.sectores=[].map.call(adm.querySelectorAll('[data-gs]:checked'),function(x){return x.getAttribute('data-gs');}); }
/* Cambios de administración: van a la base de datos y luego se recarga el estado */
function adminNube(fn,args,ok){
  toast('Guardando…');
  NB.rpc(fn,args).then(function(res){ return cargarEstado().then(function(){ if(ok)ok(res); M.confirm=null; renderAdmin(); refrescarInv(); }); },
    function(e){ M.confirm=null; toast(errNube(e)); cargarEstado().catch(function(){}).then(function(){ renderAdmin(); }); });
}
function notaPrototipo(){ if(NB)return '<p class="acc-note">Usuarios, contraseñas y permisos se guardan en la base de datos. La base aplica estas reglas: cada persona solo recibe las suertes que tiene asignadas.</p>'; return '<p class="acc-warn">Prototipo: los usuarios, claves y permisos se guardan en este equipo. En la versión con servidor cada persona entra con su cuenta y la base de datos aplica estas mismas reglas.</p>';}
function refrescarInv(){ try{ if(window.INV&&window.INV.refrescar)window.INV.refrescar(); }catch(e){} }

adm.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-a],[data-tab],[data-u],[data-g],[data-p]'); if(!t)return;
  var a=t.getAttribute('data-a'), x;
  if(t.hasAttribute('data-p')){ var pr=t.getAttribute('data-p').split('|'); A.roles[pr[0]]=A.roles[pr[0]]||{}; A.roles[pr[0]][pr[1]]=t.checked?1:0; if(NB){ adminNube('admin_guardar_roles',{p:A.roles},function(){ toast(ROLN[pr[0]]+': '+(t.checked?'puede':'ya no puede')+' '+OBJ.filter(function(o){return o[0]===pr[1];})[0][1].toLowerCase()); }); return; } save(); refrescarInv(); toast(ROLN[pr[0]]+': '+(t.checked?'puede':'ya no puede')+' '+OBJ.filter(function(o){return o[0]===pr[1];})[0][1].toLowerCase()); return; }
  if((x=t.getAttribute('data-tab'))){ M.tab=x; M.sel=null; M.borrador=null; M.q=''; renderAdmin(); return; }
  if((x=t.getAttribute('data-u'))){ M.irPanel=true; M.temp=null; M.sel=x; M.borrador=JSON.parse(JSON.stringify(user(x))); renderAdmin(); return; }
  if((x=t.getAttribute('data-g'))&&!a){ M.irPanel=true; M.sel=x; M.q=''; M.borrador=JSON.parse(JSON.stringify(grupo(x))); renderAdmin(); return; }
  if(a==='cerrar'){ cerrarAdmin(); return; }
  if(a==='salir'){ if(NB){ M.desdeMenu=false; M.temp=null; adm.hidden=true; mostrarMenu(); return; } window.CLAPP.salir(); return; } /* con base de datos: vuelve al menú de aplicaciones */
  if(a==='miClave'){ window.CLAPP.cambiarClave(); return; }
  if(a==='confNo'){ M.confirm=null; renderAdmin(); return; }
  if(a==='nuevoU'){ M.irPanel=true; M.sel=null; M.temp=null; M.borrador={id:uid('u'),nuevo:true,nombre:'',rol:'tec',activo:true,todo:false,grupos:[],sectores:[],color:COLORES[A.usuarios.length%COLORES.length]}; renderAdmin(); var n=document.getElementById('uNom'); if(n)n.focus(); return; }
  if(a==='todoSi'||a==='todoNo'){ leerU(); M.borrador.todo=(a==='todoSi'); renderAdmin(); return; }
  if(a==='guardarU'){ guardarU(); return; }
  if(a==='resetClave'){ M.confirm={msg:'¿Restablecer la contraseña de '+M.borrador.nombre+'? Se crea una temporal y deberá cambiarla al entrar.',ok:'Sí, restablecer',act:'resetClaveOk'}; renderAdmin(); return; }
  if(a==='resetClaveOk'&&NB){ var rid=M.borrador.id; adminNube('admin_restablecer_clave',{p_id:rid},function(clave){ M.temp={id:rid,clave:clave}; var nu=user(rid); if(nu)M.borrador=JSON.parse(JSON.stringify(nu)); toast('Contraseña restablecida'); }); return; }
  if(a==='resetClaveOk'){ var ru=user(M.borrador.id), tc=claveTemporal(); ponerClave(ru,tc,true); save(); M.confirm=null; M.temp={id:ru.id,clave:tc}; M.borrador.debeCambiar=true; toast('Contraseña restablecida'); renderAdmin(); return; }
  if(a==='borrarU'){ var d=M.borrador; if(d.id===A.sesion){toast('No puede eliminar el usuario con el que entró');return;} if(user(d.id).rol==='admin'&&adminsActivos(d.id)===0){toast('Debe quedar al menos un Administrador activo');return;}
    M.confirm={msg:'¿Eliminar a '+d.nombre+'? Ya no podrá entrar. Los cambios que registró se conservan en el historial.',ok:'Sí, eliminar',act:'borrarUOk'}; renderAdmin(); return; }
  if(a==='borrarUOk'&&NB){ adminNube('admin_borrar_usuario',{p_id:M.borrador.id},function(){ M.sel=null; M.borrador=null; toast('Usuario eliminado'); }); return; }
  if(a==='borrarUOk'){ A.usuarios=A.usuarios.filter(function(u){return u.id!==M.borrador.id;}); save(); M.confirm=null; M.sel=null; M.borrador=null; toast('Usuario eliminado'); renderAdmin(); return; }
  if(a==='rolesDef'){ M.confirm={msg:'¿Volver a los permisos por defecto de los cuatro roles?',ok:'Sí, restaurar',act:'rolesDefOk'}; renderAdmin(); return; }
  if(a==='rolesDefOk'&&NB){ adminNube('admin_guardar_roles',{p:JSON.parse(JSON.stringify(PERM0))},function(){ toast('Permisos restaurados'); }); return; }
  if(a==='rolesDefOk'){ A.roles=JSON.parse(JSON.stringify(PERM0)); save(); M.confirm=null; toast('Permisos restaurados'); renderAdmin(); refrescarInv(); return; }
  if(a==='nuevoG'){ M.irPanel=true; M.sel=null; M.q=''; M.borrador={id:uid('g'),nuevo:true,nombre:'',haciendas:[],sectores:[],suertes:[]}; renderAdmin(); var gn=document.getElementById('gNom'); if(gn)gn.focus(); return; }
  if(a==='agregarS'){ leerG(); M.borrador.suertes.push(t.getAttribute('data-s')); renderAdmin(); return; }
  if(a==='quitarS'){ leerG(); var s=t.getAttribute('data-s'); M.borrador.suertes=M.borrador.suertes.filter(function(k){return k!==s;}); renderAdmin(); return; }
  if(a==='guardarG'){ leerG(); var g=M.borrador; if(!g.nombre){toast('Escriba el nombre del grupo');return;}
    var obj={id:g.id,nombre:g.nombre,haciendas:g.haciendas,sectores:g.sectores,suertes:g.suertes};
    if(NB){ adminNube('admin_guardar_grupo',{g:obj},function(){ M.sel=obj.id; var ng=grupo(obj.id); M.borrador=ng?JSON.parse(JSON.stringify(ng)):null; toast('Grupo guardado'); }); return; }
    if(g.nuevo)A.grupos.push(obj); else A.grupos[A.grupos.indexOf(grupo(g.id))]=obj;
    save(); M.sel=obj.id; M.borrador=JSON.parse(JSON.stringify(obj)); toast('Grupo guardado'); renderAdmin(); refrescarInv(); return; }
  if(a==='borrarG'){ var us=A.usuarios.filter(function(u){return u.grupos.indexOf(M.borrador.id)>=0;}).map(function(u){return u.nombre;});
    M.confirm={msg:'¿Eliminar el grupo «'+M.borrador.nombre+'»?'+(us.length?' Se quitará a: '+us.join(', ')+'.':''),ok:'Sí, eliminar',act:'borrarGOk'}; renderAdmin(); return; }
  if(a==='borrarGOk'&&NB){ adminNube('admin_borrar_grupo',{p_id:M.borrador.id},function(){ M.sel=null; M.borrador=null; toast('Grupo eliminado'); }); return; }
  if(a==='borrarGOk'){ var id=M.borrador.id; A.grupos=A.grupos.filter(function(g){return g.id!==id;}); A.usuarios.forEach(function(u){u.grupos=u.grupos.filter(function(x){return x!==id;});}); save(); M.confirm=null; M.sel=null; M.borrador=null; toast('Grupo eliminado'); renderAdmin(); refrescarInv(); return; }
});
adm.addEventListener('change',function(ev){
  var t=ev.target;
  if(M.tab==='usuarios'&&M.borrador&&(t.id==='uRol'||t.hasAttribute('data-ug')||t.hasAttribute('data-us'))){ leerU(); var s=document.getElementById('uSum'); var d=M.borrador;
    if(s)s.textContent='Verá '+cuenta(function(v,k){return alcanceDe(d,v,k);})+' suertes · '+ROLN[d.rol]+': '+OBJ.filter(function(o){return (NB&&o[0]==='administrar_usuarios')?!!d.edita:(permiso(d.rol,o[0])&&!(NB&&MODIFICA[o[0]]&&!d.edita&&!(o[0]==='registrar_cosecha'&&d.rol==='jefe')));}).map(function(o){return o[1].toLowerCase();}).join(', '); }
  if(M.tab==='grupos'&&M.borrador&&(t.hasAttribute('data-gh')||t.hasAttribute('data-gs'))){ leerG(); renderAdmin(); }
});
adm.addEventListener('input',function(ev){ if(ev.target.id==='gQ'){ leerG(); M.q=ev.target.value; clearTimeout(adm._q); adm._q=setTimeout(function(){ renderAdmin(); var q=document.getElementById('gQ'); if(q&&document.activeElement!==q){q.focus(); q.setSelectionRange(q.value.length,q.value.length);} },200); } });
document.addEventListener('keydown',function(ev){ if(ev.key==='Escape'&&!adm.hidden){ if(M.confirm){M.confirm=null;renderAdmin();} else cerrarAdmin(); } });

/* ================= Arranque ================= */
function arrancar(){
  /* «Salir» en el Resumen APS llega aquí con ?salir=1: cierra también la sesión del menú/Inventario */
  if(NB&&/[?&]salir=1/.test(location.search)){ try{ history.replaceState(null,'',location.pathname); }catch(e){} if(me()){ window.CLAPP.salir(); if(!me())return; } }
  if(NB&&me()){ entrar(); cargarEstado().catch(function(e){ if(e&&e.sesionVencida)window.CLAPP.sesionVencida(); }); return; }
  if(me())entrar(); else abrirLogin(); }
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrancar); else setTimeout(arrancar,0);
window.ACCESO={_estado:function(){return A;},_reiniciar:function(){A=inicial();save();}};
})();
