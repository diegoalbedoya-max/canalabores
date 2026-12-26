/* Permisos CAVI · Solicitud de permiso personal (formato DTH-P3-069, versión 2).
   App independiente (2026-12-10). Diseño: DISENO.md. Datos: nube.js (Supabase + copia en el equipo).
   - Asistente de 5 pasos: Persona y foto · Tipo · Fechas · Motivo · Firmas (Remunera, Presentar soporte y Tipo los llena RRHH a mano en el impreso).
   - Firma en pantalla táctil (empleado y supervisor). VoBo RRHH o Nómina queda en blanco (se firma en papel).
   - Foto de la persona con sello de fecha, hora y ubicación grabado en la imagen.
   - Autorización de la foto (él, 2026-12-26): «Sí, autorizo» abre la cámara; «No autorizo» sigue sin foto y quien diligencia responde por la veracidad.
   - Diseño aprobado el 26-dic-2026: estilo.css y dibujos.js.
   - Documento carta (una copia) → PDF o imagen PNG, para compartir por WhatsApp. */
(function(){
"use strict";
var NB=window.NUBE;
var app=document.getElementById('app');
var TIPOS=[
  {k:'cita',t:'Cita Médica',p:'Cita médica',i:'esteto'},
  {k:'jurado',t:'Jurado Votación',p:'Jurado de votación',i:'urna'},
  {k:'libre',t:'Tiempo Libre No Remunerado',p:'Tiempo libre no remunerado',i:'reloj'},
  {k:'judicial',t:'Asistencia a citaciones Judiciales',p:'Citación judicial',i:'balanza'},
  {k:'calamidad',t:'Calamidad',p:'Calamidad',i:'casa'},
  {k:'otro',t:'Otro',p:'Otro',i:'mas'}];
var PASOS=['Persona','Tipo de permiso','Fechas y horario','Motivo','Firmas'];
var PASO_I=['persona','casilla','calendario','documento','pluma'];
var AVISO='La empresa no se responsabiliza cuando suceda algún percance fuera de su sitio de trabajo cuando se encuentre de permiso, debe solicitar el permiso con una antelación de 02 días y presentar soporte de ser requerido.';
/* Texto PROVISIONAL de la autorización: falta que RRHH lo apruebe; el contacto lo dio él (2026-12-26). Se guarda con cada permiso el texto que se mostró. */
var AUT_TEXTO='Autorizo a Producciones Agrícolas CAVI S.A. a tomar y guardar mi foto, con fecha, hora y ubicación, solo para comprobar que yo pedí este permiso. No es obligatorio. Puedo pedir que la borren. Contacto: Talento Humano, 321 324 1885.';
var SOPORTES=['Incapacidad','Citación','Certificado','Otro'];

/* ---------------- Íconos (línea, 24 px) ---------------- */
var IC={
  atras:'<path d="M15 18l-6-6 6-6"/>',
  mas:'<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/><path d="M4 4h16v13H9l-5 4z"/>',
  nuevo:'<path d="M12 5v14M5 12h14"/>',
  lupa:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  esteto:'<path d="M6 3v6a4 4 0 008 0V3"/><path d="M10 13v3a5 5 0 0010 0v-2"/><circle cx="20" cy="12" r="2"/>',
  urna:'<path d="M4 13h16v8H4z"/><path d="M8 13V5h8v8"/><path d="M10 9h4"/><path d="M2 13h20"/>',
  reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  balanza:'<path d="M12 3v18M7 21h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z"/>',
  casa:'<path d="M3 11l9-7 9 7v10H3z"/><path d="M12 10l-2 4 3 1-2 4"/>',
  persona:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
  casilla:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
  calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  documento:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>',
  pluma:'<path d="M3 21l4-1 12-12-3-3L4 17z"/><path d="M14 6l3 3"/>',
  camara:'<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/>',
  galeria:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
  alerta:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  nube:'<path d="M7 18a5 5 0 01-.6-9.96A6 6 0 0118 9a4.5 4.5 0 01-.5 9z"/><path d="M9.5 13l2 2 3.5-4"/>',
  sinred:'<path d="M2 8a16 16 0 0120 0M5 12a11 11 0 0114 0M8.5 15.5a6 6 0 017 0"/><path d="M3 3l18 18"/>',
  subir:'<path d="M12 16V5M7 10l5-5 5 5"/><path d="M5 19h14"/>',
  pdf:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/><path d="M9 15h6M9 18h4"/>',
  imagen:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
  compartir:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  editar:'<path d="M3 21l4-1 12-12-3-3L4 17z"/>',
  papel:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>',
  basura:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  girar:'<rect x="7" y="2" width="10" height="20" rx="2" transform="rotate(-30 12 12)"/><path d="M3 15a9 9 0 004 5M21 9a9 9 0 00-4-5"/>',
  salir:'<path d="M15 4h4v16h-4M10 17l-5-5 5-5M5 12h11"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  permiso:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9.5 15l2.5 2.5 4.5-5"/>',
  check:'<path d="M5 12l5 5 9-10"/>',
  hojaVacia:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/><path d="M9 14l2 2 4-4"/>'
};
function ic(n,cls){ return '<svg class="i'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(IC[n]||'')+'</svg>'; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }

/* ---------------- Fechas ---------------- */
var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function p2(n){ return ('0'+n).slice(-2); }
function hoyISO(){ var d=new Date(); return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()); }
function fd(iso){ if(!iso)return ''; var p=String(iso).slice(0,10).split('-'); return p.length<3?iso:(+p[2])+' '+MES[+p[1]-1]+' '+p[0]; }
function fdCorta(iso){ if(!iso)return ''; var p=String(iso).slice(0,10).split('-'); return (+p[2])+' '+MES[+p[1]-1]; }
function fdPdf(iso){ if(!iso)return ''; var p=String(iso).slice(0,10).split('-'); return p[2]+'/'+p[1]+'/'+p[0]; }
function hora12(h){ if(!h)return ''; var x=h.split(':'), H=+x[0], ap=H<12?'a. m.':'p. m.'; H=H%12||12; return H+':'+x[1]+' '+ap; }
function fhLarga(t){ if(!t)return ''; var d=new Date(t); return d.getDate()+' '+MES[d.getMonth()]+' '+d.getFullYear()+', '+hora12(p2(d.getHours())+':'+p2(d.getMinutes())); }
function fhPdf(t){ if(!t)return ''; var d=new Date(t); return p2(d.getDate())+'/'+p2(d.getMonth()+1)+'/'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes()); }
function dias(a,b){ return Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/864e5); }
function duracion(D){
  if(!D.desde||!D.hasta)return '';
  var n=dias(D.desde,D.hasta); if(n<0)return '';
  if(n===0&&D.hDesde&&D.hHasta){ var m=(+D.hHasta.slice(0,2)*60+ +D.hHasta.slice(3))-(+D.hDesde.slice(0,2)*60+ +D.hDesde.slice(3)); if(m<=0)return '';
    return 'Son '+(Math.floor(m/60)?Math.floor(m/60)+' h':'')+(m%60?(m>=60?' ':'')+(m%60)+' min':''); }
  return n+1===1?'Es 1 día':'Son '+(n+1)+' días'; }
function numTxt(n){ return n==null?'':('00000'+n).slice(-6); }
function uid(){ return 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8); }

/* ---------------- Estado ---------------- */
var U={vista:'lista',filtro:'todos',q:'',paso:0,rec:null,lista:null,errores:{},red:'',nPend:0};
var abierto=false;
function tipoDe(k){ return TIPOS.filter(function(t){return t.k===k;})[0]; }
function nuevoRec(){ var me=window.CLAPP&&window.CLAPP.me();
  return {id:uid(),estado:'borrador',datos:{fecha:hoyISO(),nombre:'',cedula:'',cargo:'',tipo:'',otro:'',desde:'',hasta:'',hDesde:'',hHasta:'',remunera:'',
    motivo:'',soporte:'',soporteTipo:'',soporteOtro:'',supervisor:me?me.nombre:'',paso:0,autFoto:''},foto:null,firma_empleado:null,firma_supervisor:null}; }
function completo(r){ return !!(r.firma_empleado&&r.firma_supervisor); }

/* ---------------- Toast y avisos ---------------- */
var tst=null;
function toast(m,ms){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var t=tst; setTimeout(function(){ if(t.parentNode)t.remove(); },ms||3800); }
function confirmar(titulo,texto,si,no,peligro){ return new Promise(function(ok){
  var c=document.createElement('div'); c.className='capa';
  c.innerHTML='<div class="hoja" role="dialog" aria-modal="true"><h3>'+esc(titulo)+'</h3>'+(texto?'<p style="margin:0">'+esc(texto)+'</p>':'')+
    '<div class="fila"><button class="btn ancho" data-r="0">'+esc(no)+'</button><button class="btn ancho '+(peligro?'peligro':'pri')+'" data-r="1">'+esc(si)+'</button></div></div>';
  c.addEventListener('click',function(e){ var b=e.target.closest('[data-r]'); if(!b&&e.target!==c)return; c.remove(); ok(b?b.getAttribute('data-r')==='1':false); });
  document.body.appendChild(c); c.querySelector('[data-r="1"]').focus(); }); }

/* ---------------- Barra superior ---------------- */
function indicador(){
  var e=U.red, n=U.nPend;
  if(e==='sin señal')return '<button class="red aviso" data-a="red">'+ic('sinred')+'Sin señal'+(n?' · '+n:'')+'</button>';
  if(e==='sincronizando'&&n)return '<button class="red aviso" data-a="red">'+ic('subir')+'Subiendo…</button>';
  if(n)return '<button class="red aviso" data-a="red">'+n+' por subir</button>';
  if(e==='error')return '<button class="red aviso" data-a="red">'+ic('alerta')+'Error</button>';
  return '<button class="red" data-a="red" aria-label="Todo guardado en la base de datos">'+ic('nube')+'<span>Guardado</span></button>';
}
function barra(titulo,atras,sub){
  return '<header class="top'+(atras?' con-at':'')+'">'+(atras?'<button class="ib solo-m" data-a="'+atras+'" aria-label="Atrás">'+ic('atras')+'</button>':'')+
    '<span class="logo" aria-hidden="true">'+ic('permiso')+'</span><div class="tt"><h1>'+esc(titulo)+'</h1>'+(sub?'<small class="solo-pc">'+esc(sub)+'</small>':'')+'</div>'+
    (window.DIB?window.DIB.pl:'')+'<span id="ind">'+indicador()+'</span>'+
    (atras?'<button class="hb solo-pc" data-a="'+atras+'">'+ic('atras')+'Volver a la lista</button>':(window.PER_MENU?'<button class="hb" data-a="menu" aria-label="Menú">'+ic('menu')+'<span>Menú</span></button>':''))+'</header>'; }
function pintarIndicador(){ var x=document.getElementById('ind'); if(x)x.innerHTML=indicador(); }

/* ---------------- Lista ---------------- */
function cargarLista(){ return NB.todos().then(function(l){ U.lista=l.sort(function(a,b){ return String(b.actualizado||b._local||'').localeCompare(String(a.actualizado||a._local||'')); }); }); }
function filtrar(){
  var q=U.q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  return (U.lista||[]).filter(function(r){
    var c=completo(r); if(U.filtro==='borr'&&c)return false; if(U.filtro==='firm'&&!c)return false;
    if(!q)return true; var D=r.datos||{};
    return [D.nombre,D.cedula,numTxt(r.numero),r.numero,D.cargo,(tipoDe(D.tipo)||{}).p].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').indexOf(q)>=0; });
}
function tarjetasHTML(){
  if(!U.lista)return '<div class="fantasma"></div><div class="fantasma"></div><div class="fantasma"></div>';
  if(!U.lista.length)return '<div class="vacio">'+ic('hojaVacia').replace('class="i"','class="i" style="width:96px;height:96px;color:var(--verde)"')+'<b>Aún no hay permisos guardados</b>Toque «Nuevo permiso» para llenar el primero.</div>';
  var l=filtrar();
  if(!l.length)return '<div class="vacio"><b>'+(U.q?'No encontramos «'+esc(U.q)+'».':'No hay permisos en este filtro.')+'</b>'+(U.q?'<button class="btnt" data-a="limpiar">Borrar búsqueda</button>':'')+'</div>';
  return l.map(function(r){ var D=r.datos||{}, t=tipoDe(D.tipo), c=completo(r);
    var fechas=D.desde?('Del '+fdCorta(D.desde)+(D.hasta&&D.hasta!==D.desde?' al '+fdCorta(D.hasta):'')):'Sin fechas';
    return '<button class="tarjeta" data-abrir="'+esc(r.id)+'"><span class="ti'+(t?'':' no')+'">'+ic(t?t.i:'papel')+'</span><span class="l1"><b>'+esc(D.nombre||'Sin nombre')+'</b><span class="estado '+(c?'firmado':'borrador')+'">'+(c?'Firmado':'Borrador')+'</span></span>'+
      '<span class="l2">'+(t?esc(D.tipo==='otro'&&D.otro?'Otro: '+D.otro:t.p):'<span class="sin">Sin tipo de permiso</span>')+'</span>'+
      '<span class="l3">'+esc(fechas)+(r.numero!=null?' · N.º '+numTxt(r.numero):'')+
      (r._pend?' <span class="porsubir">'+ic('reloj')+'Por subir</span>':'')+'</span>'+(U.todos&&r.creado_nombre?'<span class="l3">'+esc(r.creado_nombre)+'</span>':'')+'</button>'; }).join('');
}
function vistaLista(){
  var me=window.CLAPP&&window.CLAPP.me();
  var hola='Hola, '+(me?me.nombre:'')+(U.todos?' · ve todos los permisos':'');
  app.innerHTML=barra('Permisos',null,hola)+
    '<main class="m-lista"><p class="hola solo-m">'+esc(hola)+'</p><div class="filtros"><div class="buscar">'+ic('lupa')+'<input id="q" type="search" placeholder="Buscar por nombre, cédula o n.º" value="'+esc(U.q)+'" aria-label="Buscar por nombre, cédula o número"></div>'+
    '<div class="seg" role="group" aria-label="Filtro">'+[['todos','Todos'],['borr','Borradores'],['firm','Firmados']].map(function(f){ return '<button data-f="'+f[0]+'" aria-pressed="'+(U.filtro===f[0])+'">'+f[1]+'</button>'; }).join('')+'</div>'+
    '<button class="btn pri solo-pc" data-a="nuevo">'+ic('nuevo')+'Nuevo permiso</button></div>'+
    '<div class="tarjetas" id="tarj">'+tarjetasHTML()+'</div></main>'+
    '<div class="abajo solo-m"><div class="fila"><button class="btn pri ancho" data-a="nuevo">'+ic('nuevo')+'Nuevo permiso</button></div></div>';
  var q=document.getElementById('q');
  q.addEventListener('input',function(){ U.q=q.value; document.getElementById('tarj').innerHTML=tarjetasHTML(); });
}

/* ---------------- Asistente ---------------- */
function D(){ return U.rec.datos; }
function campo(id,etq,html,opt){ opt=opt||{};
  return '<div class="campo'+(U.errores[id]?' mal':'')+'" data-c="'+id+'">'+(etq?'<label'+(opt.para?' for="'+opt.para+'"':'')+'>'+esc(etq)+(opt.ob?' <i>*</i>':'')+'</label>':'')+html+
    (opt.ayuda?'<div class="ayuda">'+opt.ayuda+'</div>':'')+'<div class="err" role="alert">'+ic('alerta')+'<span>'+esc(U.errores[id]||'')+'</span></div></div>'; }
function inp(id,tipo,val,extra){ return '<input id="f-'+id+'" data-k="'+id+'" type="'+tipo+'" value="'+esc(val)+'"'+(extra||'')+'>'; }
function sino(k,v){ return '<div class="sino" role="group"><button type="button" class="si" data-sn="'+k+'" data-v="SI" aria-pressed="'+(v==='SI')+'">'+(v==='SI'?ic('check'):'')+'SÍ</button>'+
  '<button type="button" class="no" data-sn="'+k+'" data-v="NO" aria-pressed="'+(v==='NO')+'">'+(v==='NO'?ic('check'):'')+'NO</button></div>'; }
function cargosUsados(){ var s={}; (U.lista||[]).forEach(function(r){ var c=r.datos&&r.datos.cargo; if(c)s[c.trim()]=1; }); return Object.keys(s).sort(); }

/* Autorización de la foto (él, 2026-12-26). Un permiso viejo ya firmado con foto no pide la respuesta. */
function sinPregunta(){ return !D().autFoto&&!!U.rec.foto&&completo(U.rec); }
function autorizaHTML(){
  var d=D(), h=campo('autFoto','','<fieldset class="aut"><legend>Autorización para usar la foto <i>*</i></legend><p>Léale esto al trabajador: «'+esc(d.autTexto||AUT_TEXTO)+'»</p><div class="aut-op">'+
    [['si','Sí, autorizo el uso de mi foto'],['no','No autorizo']].map(function(o){ return '<label'+(d.autFoto===o[0]?' class="on"':'')+'><input type="radio" name="autFoto" id="aut-'+o[0]+'" value="'+o[0]+'"'+(d.autFoto===o[0]?' checked':'')+'>'+o[1]+'</label>'; }).join('')+'</div></fieldset>');
  if(d.autFoto==='no')h+=campo('resp','','<div class="letrero" role="note">'+ic('alerta')+'<div><b>Este permiso va sin foto</b><p>Usted, <strong>'+esc((d.resp&&d.resp.nombre)||quienDiligencia())+'</strong>, es quien lo está diligenciando y responde por la veracidad de este documento: que los datos son ciertos y que el trabajador pidió el permiso.</p>'+
    '<p class="peq">En el formato quedará escrito que no autorizó la foto y quién lo diligenció.</p><label class="ent"><input type="checkbox" id="resp"'+(d.resp?' checked':'')+'>Entiendo y me hago responsable</label></div></div>');
  else if(d.autFoto==='si'||U.rec.foto)h+=campo('foto','Foto de la persona',
        '<div class="foto"><button type="button" class="foto-caja'+(U.rec.foto?' con':'')+'" data-a="camara" aria-label="Tomar foto">'+(U.rec.foto?'<img src="'+U.rec.foto+'" alt="Foto con sello">':ic('camara')+'Tomar foto')+'</button>'+
        '<div class="foto-acc">'+(U.rec.foto?'<button type="button" class="btn" data-a="camara">'+ic('camara')+'Cambiar foto</button>':'')+
        '<div class="ayuda">Se toma en el momento con la cámara (no de la galería); se le pone la fecha, la hora y la ubicación automáticamente.</div></div></div>',{ob:1});
  return h; }
function quienDiligencia(){ var me=window.CLAPP&&window.CLAPP.me(); return (me&&me.nombre)||U.rec.creado_nombre||''; }
function ponerAut(v){ var d=D();
  function listo(){ d.autFoto=v; d.autFotoT=new Date().toISOString(); d.autTexto=AUT_TEXTO; delete d.resp; delete U.errores.autFoto; delete U.errores.foto; delete U.errores.resp;
    if(v==='no'){ U.rec.foto=null; if(d.reg&&d.fotoInfo&&d.reg.t===d.fotoInfo.t)delete d.reg; delete d.fotoInfo; }
    guardarYa(); vistaForm(); var x=document.getElementById('aut-'+v); if(x)x.focus({preventScroll:true}); }
  if(d.autFoto===v)return;
  if(v==='no'&&U.rec.foto){ confirmar('¿Quitar la foto?','Si el trabajador no autoriza, la foto se borra de este permiso.','Quitar foto','Cancelar',true).then(function(si){ if(si)listo(); else vistaForm(); }); return; }
  listo(); }

function pasoHTML(){
  var d=D(), p=U.paso, h='';
  if(p===0){
    h+='<p class="oblig"><i>*</i> Obligatorio</p><div class="campos">'+
      campo('fecha','Fecha de la solicitud',inp('fecha','date',d.fecha),{ob:1,para:'f-fecha'})+
      campo('nombre','Nombre completo',inp('nombre','text',d.nombre,' autocomplete="off" autocapitalize="words" enterkeyhint="next"'),{ob:1,para:'f-nombre'})+
      campo('cedula','Identificación (cédula)',inp('cedula','text',d.cedula,' inputmode="numeric" pattern="[0-9]*" maxlength="10" autocomplete="off"'),{ob:1,para:'f-cedula'})+
      campo('cargo','Cargo',inp('cargo','text',d.cargo,' list="cargos" autocomplete="off" autocapitalize="sentences"')+'<datalist id="cargos">'+cargosUsados().map(function(c){return '<option value="'+esc(c)+'">';}).join('')+'</datalist>',{ob:1,para:'f-cargo'})+
      autorizaHTML()+'</div>';
  } else if(p===1){
    h+='<div class="campos">'+campo('tipo','',
      '<div class="chips" role="group" aria-label="Tipo de permiso">'+TIPOS.map(function(t){ return '<button type="button" class="chip" data-tipo="'+t.k+'" aria-pressed="'+(d.tipo===t.k)+'">'+ic(t.i)+'<span>'+esc(t.p)+'</span></button>'; }).join('')+'</div>')+
      (d.tipo==='otro'?campo('otro','¿Cuál?',inp('otro','text',d.otro,' autocomplete="off"'),{ob:1,para:'f-otro'}):'')+'</div>';
  } else if(p===2){
    var dur=duracion(d), menos2=d.desde&&dias(hoyISO(),d.desde)<2;
    h+='<div class="campos"><div class="dos">'+campo('desde','Desde el día',inp('desde','date',d.desde),{ob:1,para:'f-desde'})+campo('hasta','Hasta el día',inp('hasta','date',d.hasta,d.desde?' min="'+d.desde+'"':''),{ob:1,para:'f-hasta'})+'</div>'+
      '<div><div class="dos">'+campo('hDesde','Desde la hora',inp('hDesde','time',d.hDesde),{para:'f-hDesde'})+campo('hHasta','Hasta la hora',inp('hHasta','time',d.hHasta),{para:'f-hHasta'})+'</div>'+
      '<div class="ayuda" style="margin-top:6px">Deje la hora vacía si es el día completo.</div></div>'+
      (dur?'<div class="resumen" id="dur">'+esc(dur)+'</div>':'<div id="dur" hidden></div>')+
      (menos2?'<div class="aviso">'+ic('alerta')+'<span>Este permiso se pide con menos de 2 días de antelación.</span></div>':'')+'</div>';
  } else if(p===3){
    h+='<div class="campos">'+campo('motivo','Motivo','<textarea id="f-motivo" data-k="motivo" maxlength="300" rows="4" autocapitalize="sentences">'+esc(d.motivo)+'</textarea><div class="cuenta" id="cuenta">'+(d.motivo||'').length+'/300</div>',{ob:1,para:'f-motivo'})+
      '<div class="nota">'+ic('papel')+'<span>Remunera, presentar soporte y tipo los diligencia Nómina o RRHH en el documento impreso, cuando dé el visto bueno.</span></div>'+
      '<div class="aviso">'+ic('alerta')+'<span><b>¡AVISO IMPORTANTE!</b>RECUERDE LO SIGUIENTE: '+esc(AVISO)+'</span></div></div>';
  } else {
    h+='<div class="campos firmas">'+
      campo('fe','',firmaTarjeta('e','Firma del empleado solicitante',U.rec.firma_empleado,d.firmaEmpT,d.nombre+(d.cedula?' · C.C. '+d.cedula:''),'*'))+
      campo('supervisor','Nombre del supervisor o líder',inp('supervisor','text',d.supervisor,' autocomplete="off" autocapitalize="words"'),{ob:1,para:'f-supervisor'})+
      campo('fs','',firmaTarjeta('s','Firma del supervisor y/o líder del proceso',U.rec.firma_supervisor,d.firmaSupT,d.supervisor,'*'))+
      '<div class="nota">'+ic('papel')+'<span>VoBo RRHH o Nómina: se firma en papel después.</span></div></div>';
  }
  return h;
}
function firmaTarjeta(q,rot,img,t,quien,ob){
  return '<button type="button" class="firma'+(img?' con':'')+'" data-firmar="'+q+'"><span class="rot">'+esc(rot)+' <i style="color:var(--error);font-style:normal">'+ob+'</i></span>'+
    (img?'<img src="'+img+'" alt="Firma"><small>'+esc(quien||'')+'</small><small>Firmado '+esc(fhLarga(t))+'</small><span class="btnt">'+ic('pluma')+'Firmar de nuevo</span>'
       :'<span class="vacia">'+ic('pluma')+'Toque para firmar<small>'+esc(quien||'')+'</small></span>')+'</button>'; }

function vistaForm(){
  var p=U.paso, n=U.rec.numero!=null?' N.º '+numTxt(U.rec.numero):'';
  app.innerHTML=barra((U.esNuevo?'Nuevo permiso':'Permiso'+n),'cerrarForm','Paso '+(p+1)+' de 5 · '+PASOS[p])+
    '<main class="m-form"><div class="prog-wrap"><div class="prog">'+PASOS.map(function(x,i){ return '<button data-ir="'+i+'" class="'+(i<p?'hecho':i===p?'act':'')+'" aria-label="Paso '+(i+1)+': '+x+'"'+(i>U.maxPaso?' disabled':'')+'><i></i><span>'+x+'</span></button>'; }).join('')+'</div>'+
    '<div class="paso-t solo-m">Paso '+(p+1)+' de 5 · '+PASOS[p]+'</div></div>'+
    '<section class="caja"><h2 class="tit">'+ic(PASO_I[p])+esc(['¿Quién pide el permiso?','¿Qué tipo de permiso?','¿Cuándo?','¿Por qué?','Firmas'][p])+'</h2>'+
    '<form id="form" novalidate autocomplete="off">'+pasoHTML()+'</form></section>'+
    '<div class="abajo" id="abajo"><div class="fila"><button class="btn atr" data-a="'+(p?'anterior':'cerrarForm')+'">Atrás</button>'+
    '<button class="btn pri" data-a="siguiente">'+(p===4?'Ver documento':'Siguiente')+'</button></div></div></main>';
  if(U.pintado!==p+'|'+U.rec.id){ U.pintado=p+'|'+U.rec.id; window.scrollTo(0,0); } /* mismo paso: no salta arriba al tocar un botón */
}

/* Validación de cada paso */
function validar(p){
  var d=D(), e={};
  if(p===0){ if(!d.fecha)e.fecha='Escriba la fecha de la solicitud.';
    if(!d.nombre.trim())e.nombre='Escriba el nombre.';
    if(!/^\d{6,10}$/.test(d.cedula))e.cedula='La cédula solo lleva números (6 a 10).';
    if(!d.cargo.trim())e.cargo='Escriba el cargo.';
    if(!sinPregunta()){ if(!d.autFoto)e.autFoto='Pregúntele al trabajador y marque una opción.';
      else if(d.autFoto==='si'&&!U.rec.foto)e.foto='Tome la foto de la persona con la cámara.'; /* solo con cámara (él, 2026-12-10) */
      else if(d.autFoto==='no'&&!d.resp)e.resp='Marque que entiende y se hace responsable.'; } }
  if(p===1){ if(!d.tipo)e.tipo='Elija un tipo de permiso.'; else if(d.tipo==='otro'&&!d.otro.trim())e.otro='Escriba qué otro permiso es.'; }
  if(p===2){ if(!d.desde)e.desde='Elija el día en que empieza.'; if(!d.hasta)e.hasta='Elija el día en que termina.';
    if(d.desde&&d.hasta&&d.hasta<d.desde)e.hasta='La fecha final no puede ser antes de la inicial.';
    if((d.hDesde&&!d.hHasta))e.hHasta='Escriba también la hora final.'; if((!d.hDesde&&d.hHasta))e.hDesde='Escriba también la hora inicial.';
    if(d.hDesde&&d.hHasta&&d.desde===d.hasta&&d.hHasta<=d.hDesde)e.hHasta='La hora final debe ser después de la inicial.'; }
  if(p===3){ if(!d.motivo.trim())e.motivo='Escriba el motivo.'; }
  if(p===4){ if(!U.rec.firma_empleado)e.fe='Falta la firma del empleado.'; if(!d.supervisor.trim())e.supervisor='Escriba el nombre del supervisor.';
    if(!U.rec.firma_supervisor)e.fs='Falta la firma del supervisor.'; }
  return e;
}
function mostrarErrores(e){ U.errores=e; vistaForm(); var k=Object.keys(e)[0]; if(!k)return;
  var c=app.querySelector('[data-c="'+k+'"]'); if(c){ c.scrollIntoView({block:'center',behavior:'smooth'}); var f=c.querySelector('input:not([type=radio]),textarea,button'); if(f)setTimeout(function(){ f.focus({preventScroll:true}); },250); } }

/* Guardado automático (en el equipo y luego en la base) */
var tGuardar=null;
function guardarYa(){ clearTimeout(tGuardar); tGuardar=null; if(!U.rec)return Promise.resolve();
  var r=U.rec; r.estado=completo(r)?'firmado':'borrador'; r.datos.paso=U.paso; delete r._nuevo;
  var copia=JSON.parse(JSON.stringify(r)); return NB.guardar(copia).then(function(){ return contarPend(); }); }
function guardarLuego(){ clearTimeout(tGuardar); tGuardar=setTimeout(guardarYa,700); }
function hayAlgo(r){ var d=r.datos; return !!(d.nombre||d.cedula||d.cargo||d.tipo||d.motivo||r.foto||r.firma_empleado); }

function abrirForm(rec,paso){ U.pintado=null; U.rec=rec; U.esNuevo=!!rec._nuevo; U.paso=paso||0; U.maxPaso=rec._nuevo?0:4; U.errores={}; U.vista='form'; vistaForm(); }
function cerrarForm(){
  var r=U.rec; if(!r){ irLista(); return; }
  if(r._nuevo&&!hayAlgo(r)){ U.rec=null; irLista(); return; }
  guardarYa().then(function(){ toast(completo(r)?'Permiso guardado.':'El permiso quedó guardado como borrador.'); U.rec=null; irLista(); });
}
function irLista(){ U.vista='lista'; vistaLista(); cargarLista().then(function(){ if(U.vista==='lista'){ var t=document.getElementById('tarj'); if(t)t.innerHTML=tarjetasHTML(); } }); }

/* ---------------- Foto con sello ---------------- */
var archivoIn=document.createElement('input'); archivoIn.type='file'; archivoIn.accept='image/*'; archivoIn.hidden=true; document.body.appendChild(archivoIn);
var ubicPromesa=null;
function pedirUbicacion(){
  return new Promise(function(ok){
    if(!navigator.geolocation){ ok(null); return; }
    var listo=false, fin=function(v){ if(!listo){ listo=true; ok(v); } };
    setTimeout(function(){ fin(null); },15000);
    navigator.geolocation.getCurrentPosition(function(p){ fin({lat:p.coords.latitude,lon:p.coords.longitude,prec:Math.round(p.coords.accuracy)}); },
      function(){ fin(null); },{enableHighAccuracy:true,timeout:14000,maximumAge:60000});
  }); }
function elegirFoto(){ /* solo cámara (él, 2026-12-10): sin galería */
  archivoIn.setAttribute('capture','user');
  archivoIn.value=''; ubicPromesa=pedirUbicacion(); archivoIn.click(); }
archivoIn.addEventListener('change',function(){
  var f=archivoIn.files&&archivoIn.files[0]; if(!f)return;
  /* Si el teléfono deja escoger una foto vieja, se rechaza: debe ser tomada en el momento */
  if(f.lastModified&&Date.now()-f.lastModified>10*60*1000){ toast('La foto debe tomarse en el momento con la cámara. Toque «Tomar foto» otra vez.',6000); return; }
  var t=new Date(), url=URL.createObjectURL(f), img=new Image();
  var capa=document.createElement('div'); capa.className='capa';
  capa.innerHTML='<div class="hoja" role="dialog" aria-modal="true"><h3>Revisar foto</h3><p class="mu" id="fubic">Buscando ubicación…</p><div id="fimg">Preparando…</div>'+
    '<div class="fila"><button class="btn ancho" data-r="repetir">Repetir</button><button class="btn pri ancho" data-r="usar" disabled>Usar foto</button></div></div>';
  document.body.appendChild(capa);
  var lista=null;
  img.onload=function(){
    (ubicPromesa||Promise.resolve(null)).then(function(u){
      lista=sellarFoto(img,t,u); URL.revokeObjectURL(url);
      capa.querySelector('#fimg').innerHTML='<img src="'+lista.src+'" alt="Foto con sello">';
      capa.querySelector('#fubic').textContent=u?'Ubicación encontrada (±'+u.prec+' m).':'Ubicación no disponible: active el GPS para que quede en la foto.';
      capa.querySelector('[data-r="usar"]').disabled=false; lista.u=u; });
  };
  img.onerror=function(){ capa.remove(); toast('No se pudo abrir esa imagen.'); };
  img.src=url;
  capa.addEventListener('click',function(e){ var b=e.target.closest('[data-r]'); if(!b)return; var r=b.getAttribute('data-r'); capa.remove();
    if(r==='repetir'){ elegirFoto(); return; }
    if(r==='usar'&&lista){ U.rec.foto=lista.src; U.rec.datos.fotoInfo={t:t.toISOString(),lat:lista.u&&lista.u.lat,lon:lista.u&&lista.u.lon,prec:lista.u&&lista.u.prec};
      if(lista.u&&!U.rec.datos.reg)U.rec.datos.reg=U.rec.datos.fotoInfo; guardarYa(); vistaForm(); } });
});
function coordTxt(u){ return 'Lat '+u.lat.toFixed(5)+', Long '+u.lon.toFixed(5)+' · ±'+u.prec+' m'; }
var LOGO=new Image(); LOGO.src='logo-cavi.png';
function sellarFoto(img,t,u){
  var M=1280, w=img.naturalWidth, h=img.naturalHeight, s=Math.min(1,M/Math.max(w,h));
  var cv=document.createElement('canvas'); cv.width=Math.round(w*s); cv.height=Math.round(h*s); var g=cv.getContext('2d');
  g.drawImage(img,0,0,cv.width,cv.height);
  var W=cv.width, H=cv.height, fs=Math.max(16,Math.round(W*0.034)), lh=Math.round(fs*1.3), pad=Math.round(W*0.03);
  var lineas=[p2(t.getDate())+'/'+p2(t.getMonth()+1)+'/'+t.getFullYear()+' · '+hora12(p2(t.getHours())+':'+p2(t.getMinutes())),
    u?coordTxt(u):'Ubicación no disponible', 'Producciones Agrícolas CAVI · Permisos'];
  var fh=Math.max(Math.round(H*0.22),lh*3+pad*2);
  fh=Math.min(fh,lh*3+pad*2+Math.round(H*0.05));
  g.fillStyle='rgba(0,0,0,.6)'; g.fillRect(0,H-fh,W,fh);
  g.font='700 '+fs+'px Roboto,Arial,sans-serif'; g.fillStyle='#fff'; g.textBaseline='top'; g.shadowColor='#000'; g.shadowBlur=2; g.shadowOffsetY=1;
  var y0=H-fh+(fh-lh*3)/2;
  lineas.forEach(function(l,i){ g.fillText(l,pad,y0+i*lh,W-pad*2-lh*2.2); });
  g.shadowBlur=0; g.shadowOffsetY=0;
  if(LOGO.complete&&LOGO.naturalWidth){ var lh2=lh*2, lw=lh2*LOGO.naturalWidth/LOGO.naturalHeight, c2=document.createElement('canvas'); c2.width=lw; c2.height=lh2;
    var g2=c2.getContext('2d'); g2.drawImage(LOGO,0,0,lw,lh2); g2.globalCompositeOperation='source-in'; g2.fillStyle='#fff'; g2.fillRect(0,0,lw,lh2);
    g.globalAlpha=.7; g.drawImage(c2,W-pad-lw,H-fh+(fh-lh2)/2); g.globalAlpha=1; }
  return {src:cv.toDataURL('image/jpeg',0.85)};
}

/* ---------------- Ventana de firma ---------------- */
function abrirFirma(q){
  var d=D(), quien=q==='e'?d.nombre:d.supervisor, sub=q==='e'?(d.cedula?'C.C. '+d.cedula:''):'Supervisor y/o líder del proceso';
  var titulo=q==='e'?'Firma del empleado solicitante':'Firma del supervisor y/o líder';
  function iniciar(){
    var L=document.createElement('div'); L.className='lienzo'; L.setAttribute('role','dialog'); L.setAttribute('aria-modal','true');
    L.innerHTML='<div class="lt"><b>'+esc(titulo)+'</b><button class="btn" data-r="cancelar">Cancelar</button></div>'+
      '<div class="zona"><div class="ayu">Firme aquí con el dedo</div><div class="guia"></div><div class="equis">X</div><div class="quien">'+esc(quien||'')+'<small>'+esc(sub)+'</small></div><canvas></canvas></div>'+
      '<div class="lb"><button class="btn peligro" data-r="borrar">'+ic('basura')+'Borrar</button><button class="btn pri" data-r="listo" disabled>'+ic('check')+'Listo</button></div>';
    document.body.appendChild(L); document.body.style.overflow='hidden';
    var cv=L.querySelector('canvas'), g=cv.getContext('2d'), zona=L.querySelector('.zona'), dpr=Math.max(1,window.devicePixelRatio||1);
    var trazos=[], actual=null, recorrido=0, listo=L.querySelector('[data-r="listo"]');
    function medir(){ var r=zona.getBoundingClientRect(); cv.width=Math.round(r.width*dpr); cv.height=Math.round(r.height*dpr); redibujar(); }
    function linea(a,b){ var v=Math.min(1,Math.hypot(b.x-a.x,b.y-a.y)/((b.t-a.t)||1)/1.5); var w=(4-1.5*v)*dpr;
      g.lineWidth=w; g.lineCap='round'; g.lineJoin='round'; g.strokeStyle='#111'; g.beginPath(); g.moveTo(a.x*dpr,a.y*dpr); g.lineTo(b.x*dpr,b.y*dpr); g.stroke(); }
    function redibujar(){ g.clearRect(0,0,cv.width,cv.height); trazos.forEach(function(s){ if(s.length===1){ g.fillStyle='#111'; g.beginPath(); g.arc(s[0].x*dpr,s[0].y*dpr,1.8*dpr,0,7); g.fill(); } for(var i=1;i<s.length;i++)linea(s[i-1],s[i]); }); }
    function pto(e){ var r=cv.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top,t:e.timeStamp}; }
    cv.addEventListener('pointerdown',function(e){ e.preventDefault(); cv.setPointerCapture(e.pointerId); actual=[pto(e)]; trazos.push(actual); redibujar(); L.querySelector('.ayu').hidden=true; });
    cv.addEventListener('pointermove',function(e){ if(!actual)return; e.preventDefault(); var evs=e.getCoalescedEvents?e.getCoalescedEvents():[e]; evs.forEach(function(ev){ var p=pto(ev), a=actual[actual.length-1]; actual.push(p); recorrido+=Math.hypot(p.x-a.x,p.y-a.y); linea(a,p); });
      if(recorrido>76)listo.disabled=false; }); /* ~2 cm de recorrido */
    function soltar(){ actual=null; }
    cv.addEventListener('pointerup',soltar); cv.addEventListener('pointercancel',soltar);
    window.addEventListener('resize',medir); setTimeout(medir,30);
    function cerrar(){ window.removeEventListener('resize',medir); document.body.style.overflow=''; L.remove(); try{ if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock(); }catch(e){} if(document.fullscreenElement)document.exitFullscreen().catch(function(){}); }
    L.addEventListener('click',function(e){ var b=e.target.closest('[data-r]'); if(!b)return; var r=b.getAttribute('data-r');
      if(r==='cancelar'){ cerrar(); return; }
      if(r==='borrar'){ trazos=[]; recorrido=0; listo.disabled=true; redibujar(); L.querySelector('.ayu').hidden=false; return; }
      if(r==='listo'){ var png=recortar(cv); cerrar(); var t=new Date().toISOString();
        if(q==='e'){ U.rec.firma_empleado=png; U.rec.datos.firmaEmpT=t; } else { U.rec.firma_supervisor=png; U.rec.datos.firmaSupT=t; }
        delete U.errores[q==='e'?'fe':'fs'];
        var fin=completo(U.rec)&&!U.rec.datos.regFirma;
        guardarYa(); vistaForm(); toast('Firma guardada.');
        if(fin){ pedirUbicacion().then(function(u){ if(!U.rec)return; U.rec.datos.regFirma={t:new Date().toISOString(),lat:u&&u.lat,lon:u&&u.lon,prec:u&&u.prec}; if(u)U.rec.datos.reg=U.rec.datos.regFirma; guardarYa(); }); }
      } });
  }
  var vertical=window.innerHeight>window.innerWidth&&window.innerWidth<700;
  if(!vertical){ iniciar(); return; }
  /* Intenta poner el celular acostado; si no se puede, sugiere girarlo */
  var G=document.createElement('div'); G.className='girar';
  G.innerHTML='<div>'+ic('girar')+'<b>Gire el celular para firmar más cómodo</b><button class="btn pri" data-r="girar" style="width:100%">Ya lo giré</button><button class="btnt" data-r="asi">Firmar así</button></div>';
  document.body.appendChild(G);
  try{ document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().then(function(){ return screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape'); }).then(function(){ if(G.parentNode){ G.remove(); iniciar(); } }).catch(function(){}); }catch(e){}
  var chk=function(){ if(G.parentNode&&window.innerWidth>window.innerHeight){ G.remove(); window.removeEventListener('resize',chk); iniciar(); } };
  window.addEventListener('resize',chk);
  G.addEventListener('click',function(e){ var b=e.target.closest('[data-r]'); if(!b)return; window.removeEventListener('resize',chk); G.remove(); iniciar(); });
}
function recortar(cv){
  var g=cv.getContext('2d'), w=cv.width, h=cv.height, px=g.getImageData(0,0,w,h).data, x0=w, y0=h, x1=-1, y1=-1;
  for(var y=0;y<h;y+=2)for(var x=0;x<w;x+=2){ if(px[(y*w+x)*4+3]>10){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; } }
  if(x1<0)return cv.toDataURL('image/png');
  var m=12; x0=Math.max(0,x0-m); y0=Math.max(0,y0-m); x1=Math.min(w,x1+m); y1=Math.min(h,y1+m);
  var s=Math.min(1,900/(x1-x0)), o=document.createElement('canvas'); o.width=Math.round((x1-x0)*s); o.height=Math.round((y1-y0)*s);
  o.getContext('2d').drawImage(cv,x0,y0,x1-x0,y1-y0,0,0,o.width,o.height);
  return o.toDataURL('image/png');
}

/* ---------------- Documento (hoja carta, una copia) ---------------- */
var PXMM=200/25.4, DOC_W=1700, DOC_H=2200;
function cargarImg(src){ return new Promise(function(ok){ if(!src){ ok(null); return; } var i=new Image(); i.onload=function(){ ok(i); }; i.onerror=function(){ ok(null); }; i.src=src; }); }
function dibujarDoc(r){
  return Promise.all([cargarImg('logo-cavi.png'),cargarImg(r.foto),cargarImg(r.firma_empleado),cargarImg(r.firma_supervisor)]).then(function(im){
    var logo=im[0], foto=im[1], fe=im[2], fs=im[3], d=r.datos||{};
    var cv=document.createElement('canvas'); cv.width=DOC_W; cv.height=DOC_H; var g=cv.getContext('2d');
    g.fillStyle='#fff'; g.fillRect(0,0,DOC_W,DOC_H);
    var OX=12, OY=10; function X(mm){ return (OX+mm)*PXMM; } function Y(mm){ return (OY+mm)*PXMM; } function L(mm){ return mm*PXMM; }
    var PT=200/72; /* 1 pt en px */
    var FUENTE='Helvetica,Arial,sans-serif';
    function f(pt,peso){ g.font=(peso||400)+' '+(pt*PT)+'px '+FUENTE; }
    function caja(x,y,w,h,grosor){ g.lineWidth=(grosor||0.3)*PXMM; g.strokeStyle='#4a4a4a'; g.strokeRect(X(x),Y(y),L(w),L(h)); }
    function lin(x1,y1,x2,y2,gr,col){ g.lineWidth=(gr||0.3)*PXMM; g.strokeStyle=col||'#4a4a4a'; g.beginPath(); g.moveTo(X(x1),Y(y1)); g.lineTo(X(x2),Y(y2)); g.stroke(); }
    function txt(s,x,y,pt,peso,col,al,maxw){ f(pt,peso); g.fillStyle=col||'#000'; g.textAlign=al||'left'; g.textBaseline='alphabetic';
      s=String(s==null?'':s); if(maxw){ var mw=L(maxw); if(g.measureText(s).width>mw){ while(s.length>1&&g.measureText(s+'…').width>mw)s=s.slice(0,-1); s+='…'; } }
      g.fillText(s,X(x),Y(y)); g.textAlign='left'; }
    function etq(s,x,y){ txt(s,x,y,7.5,600,'#5f6b64'); }
    function partir(s,pt,peso,maxw){ f(pt,peso); var pal=String(s||'').split(/\s+/), out=[], l=''; pal.forEach(function(p){ var t=l?l+' '+p:p; if(g.measureText(t).width>L(maxw)&&l){ out.push(l); l=p; } else l=t; }); if(l)out.push(l); return out; }
    function casilla(x,y,marcada){ g.lineWidth=0.3*PXMM; g.strokeStyle='#222'; g.strokeRect(X(x),Y(y),L(4),L(4));
      if(marcada){ g.lineWidth=0.6*PXMM; g.strokeStyle='#000'; g.beginPath(); g.moveTo(X(x+0.8),Y(y+2.1)); g.lineTo(X(x+1.7),Y(y+3.2)); g.lineTo(X(x+3.4),Y(y+0.8)); g.stroke(); } }
    function imgEn(img,x,y,w,h,cubrir){ if(!img)return; var iw=img.naturalWidth, ih=img.naturalHeight, bx=L(w), by=L(h);
      if(cubrir){ var s=Math.max(bx/iw,by/ih), sw=bx/s, sh=by/s; g.drawImage(img,(iw-sw)/2,(ih-sh)/2,sw,sh,X(x),Y(y),bx,by); }
      else { var s2=Math.min(bx/iw,by/ih), dw=iw*s2, dh=ih*s2; g.drawImage(img,X(x)+(bx-dw)/2,Y(y)+(by-dh)/2,dw,dh); } }
    var W=192;
    /* Letra grande (2026-12-10, él eligió «Grande · +35 %»): datos 14 pt, etiquetas 10 pt, tipos 12 pt, aviso 10,5 pt. Una hoja carta. */
    var CB=5; /* casillas de 5 mm */
    function caja5(x,y,m){ g.lineWidth=0.3*PXMM; g.strokeStyle='#222'; g.strokeRect(X(x),Y(y),L(CB),L(CB));
      if(m){ g.lineWidth=0.7*PXMM; g.strokeStyle='#000'; g.beginPath(); g.moveTo(X(x+1),Y(y+2.7)); g.lineTo(X(x+2.1),Y(y+4)); g.lineTo(X(x+4.2),Y(y+1)); g.stroke(); } }
    function etq10(s,x,y){ txt(s,x,y,10,600,'#5f6b64'); }
    /* Encabezado */
    caja(0,0,W,26,0.5); lin(38,0,38,26); lin(150,0,150,26); lin(150,13,192,13);
    if(logo)imgEn(logo,4,2,30,22);
    txt('PRODUCCIONES AGRÍCOLAS CAVI S.A.',94,8,12.5,700,'#000','center',108);
    txt('Gestión del Talento Humano',94,14,10.5,400,'#333','center',108);
    txt('SOLICITUD DE PERMISO PERSONAL',94,22,14.5,700,'#000','center',108);
    txt('Código',171,5,8.5,400,'#5f6b64','center'); txt('DTH-P3-069',171,11,11,700,'#000','center',40);
    txt('Versión',171,18,8.5,400,'#5f6b64','center'); txt('2',171,24,11,700,'#000','center');
    /* Fecha y número */
    caja(0,29,W,11); lin(110,29,110,40);
    etq10('Fecha:',2,36.6); txt(fdPdf(d.fecha),18,36.8,14,400);
    etq10('Permiso N.º',112,36.6); txt(r.numero!=null?numTxt(r.numero):'(se asigna al guardar)',136,36.8,r.numero!=null?14:10,r.numero!=null?700:400,r.numero!=null?'#000':'#888','left',54);
    /* Tipo de permiso: 2 columnas × 3 filas */
    caja(0,42,W,29); txt('Tipo de permiso',2,47.8,11,700);
    TIPOS.forEach(function(t,i){ var cx=2+(i%2)*96, cy=50.5+Math.floor(i/2)*7; caja5(cx,cy,d.tipo===t.k);
      if(t.k==='otro'){ txt('Otro ¿cuál?',cx+7,cy+4.4,12,400); lin(cx+31,cy+5,cx+92,cy+5,0.2,'#999'); if(d.tipo==='otro')txt(d.otro,cx+32,cy+4.2,12,700,'#000','left',60); }
      else txt(t.t,cx+7,cy+4.4,12,400,'#000','left',86); });
    /* Datos + foto · opción A (él, 2026-12-10): foto grande y el sello escrito debajo en letra clara */
    var HB=78, CX=122, DY=20, fi=d.fotoInfo||{}, ph=HB-18;
    caja(0,73,W,HB); lin(CX,73,CX,73+HB);
    [['Nombre:',d.nombre],['Identificación:',d.cedula],['Cargo:',d.cargo]].forEach(function(fl,i){ var y=73+i*13; if(i)lin(0,y,CX,y);
      etq10(fl[0],2,y+4.8); txt(fl[1],2,y+11,14,i===0?700:400,'#000','left',CX-4); });
    lin(0,112,CX,112); etq10('Motivo:',2,116.6);
    partir(d.motivo,12,400,CX-4).slice(0,6).forEach(function(l,i){ txt(l,2,121.8+i*5.2,12,400,'#000','left',CX-4); });
    if(foto){ g.fillStyle='#f2f2f2'; g.fillRect(X(CX+1),Y(74),L(W-CX-2),L(ph)); imgEn(foto,CX+1,74,W-CX-2,ph,false); }
    else if(d.autFoto==='no'){ var sx=CX+4, sw=W-CX-7;
      txt('SIN FOTO',sx,93,15,700); txt('El trabajador no autorizó la foto.',sx,100,11,400,'#222','left',sw);
      var sy=109; partir('Diligenció y responde por la veracidad:',11,400,sw).forEach(function(l){ txt(l,sx,sy,11,400,'#222'); sy+=5; });
      partir(d.resp?d.resp.nombre:'(sin confirmar)',12,700,sw).slice(0,2).forEach(function(l){ txt(l,sx,sy+1,12,700); sy+=5.4; });
      if(d.resp)txt(fhPdf(d.resp.t),sx,sy+1,11,400,'#222'); }
    else txt('Sin foto',(CX+W)/2,74+ph/2,11,400,'#999','center');
    if(d.autFoto!=='no')lin(CX,74+ph+1,W,74+ph+1,0.2,'#999');
    if(foto){ var au=d.autFoto==='si', yf=au?[5.2,9.2,12.9]:[6,10.6,14.8];
      txt(fi.t?fhPdf(fi.t):'',CX+3,74+ph+yf[0],11,700,'#000','left',W-CX-5);
      txt(fi.lat!=null?'Lat '+(+fi.lat).toFixed(5)+', Long '+(+fi.lon).toFixed(5):'Ubicación no disponible',CX+3,74+ph+yf[1],9.5,400,'#222','left',W-CX-5);
      if(fi.lat!=null)txt('Precisión ±'+fi.prec+' m',CX+3,74+ph+yf[2],9.5,400,'#222','left',W-CX-5);
      if(au)txt('Autorizó el uso de la foto: Sí · '+fhPdf(d.autFotoT),CX+3,74+ph+16.3,8,400,'#222','left',W-CX-4); }
    g.save(); g.translate(0,L(DY)); /* lo de abajo baja 20 mm */
    /* Fechas, horario, remunera */
    caja(0,133,W,14); lin(78,133,78,147); lin(146,133,146,147);
    etq10('Fecha:',2,137.8); txt(fdPdf(d.desde)+' hasta '+fdPdf(d.hasta),2,144.5,13,400,'#000','left',74);
    etq10('Horario:',80,137.8); txt(d.hDesde||d.hHasta?(d.hDesde||'—')+' hasta '+(d.hHasta||'—'):'Día completo',80,144.5,13,400,'#000','left',64);
    etq10('Remunera:',148,137.8); caja5(148,140.3,false); txt('SI',154.5,144.5,12,700); caja5(167,140.3,false); txt('NO',173.5,144.5,12,700);
    /* Soporte */
    caja(0,149,W,14); lin(78,149,78,163);
    etq10('Presentar soporte:',2,153.8); caja5(2,156.3,false); txt('SI',8.5,160.5,12,700); caja5(24,156.3,false); txt('NO',30.5,160.5,12,700);
    etq10('Tipo:',80,153.8); lin(91,161,190,161,0.2,'#999'); /* Remunera, soporte y tipo: en blanco para RRHH (él, 2026-12-10) */
    /* Aviso */
    var av=partir(AVISO,10.5,400,186), avH=8+av.length*4.6+2;
    g.fillStyle='#f3f3f3'; g.fillRect(X(0),Y(165),L(W),L(avH)); caja(0,165,W,avH);
    txt('¡AVISO IMPORTANTE! RECUERDE LO SIGUIENTE:',3,170.6,10.5,700);
    av.forEach(function(l,i){ txt(l,3,175.6+i*4.6,10.5,400,'#222'); });
    /* Firmas: 3 columnas (empleado, supervisor y VoBo RRHH en blanco) */
    var fy=165+avH+2;
    caja(0,fy,W,47); lin(64,fy,64,fy+47); lin(128,fy,128,fy+47);
    [[0,'Firma del Empleado',fe,d.nombre,d.cedula?'C.C. '+d.cedula:'',d.firmaEmpT],[64,'Firma del Supervisor',fs,d.supervisor,'Supervisor y/o líder del proceso',d.firmaSupT],[128,'VoBo RRHH o Nómina',null,'','','']].forEach(function(c){
      var x=c[0]; etq10(c[1],x+3,fy+5);
      if(c[2])imgEn(c[2],x+5,fy+7,54,21);
      lin(x+5,fy+29.5,x+59,fy+29.5,0.3,'#222');
      txt(c[3]||'',x+32,fy+35,11,700,'#000','center',60); txt(c[4],x+32,fy+40,9,400,'#333','center',60);
      if(c[5])txt('Firmado: '+fhPdf(c[5]),x+32,fy+44.6,8,400,'#5f6b64','center',60); });
    g.restore();
    /* Pie */
    lin(0,259,W,259,0.2,'#999');
    var rg=d.reg||d.fotoInfo||null, pie='Registro: '+fhPdf(d.firmaSupT||d.firmaEmpT||r.actualizado||r._local||new Date().toISOString())+
      (rg&&rg.lat!=null?' · Lat '+(+rg.lat).toFixed(5)+', Long '+(+rg.lon).toFixed(5)+' (±'+rg.prec+' m)':' · Ubicación no disponible');
    txt(pie,0,263.5,8.5,400,'#5f6b64','left',118);
    txt((r.numero!=null?'Permiso N.º '+numTxt(r.numero)+' · ':'')+'Generado con la app Permisos',W,263.5,8.5,400,'#5f6b64','right',72);
    /* Marca de agua si falta una firma */
    if(!completo(r)){ g.save(); g.translate(DOC_W/2,DOC_H/2); g.rotate(-Math.PI/5); f(72,700); g.fillStyle='rgba(150,160,155,.28)'; g.textAlign='center'; g.fillText('BORRADOR',0,0); g.restore(); }
    return cv;
  });
}
/* PDF carta con la hoja como imagen (igual que los otros informes de CAVI) */
function pdfTxt(s){ var h='FEFF'; for(var i=0;i<s.length;i++)h+=('000'+s.charCodeAt(i).toString(16).toUpperCase()).slice(-4); return '<'+h+'>'; }
function cvJpeg(cv){ return new Promise(function(ok,ko){ cv.toBlob(function(b){ if(!b)return ko(new Error('imagen vacía')); b.arrayBuffer().then(function(buf){ ok({d:new Uint8Array(buf),w:cv.width,h:cv.height}); },ko); },'image/jpeg',0.9); }); }
function pdfArmar(imgs,titulo){
  var enc=new TextEncoder(), parts=[], off=0, xref=[], n=imgs.length, PW=612, PH=792;
  function put(x){ var b=typeof x==='string'?enc.encode(x):x; parts.push(b); off+=b.length; }
  function obj(k,fn){ xref[k]=off; put(k+' 0 obj\n'); fn(); put('\nendobj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>');});
  var kids=[]; for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
  obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
  obj(3,function(){put('<< /Title '+pdfTxt(titulo)+' /Producer (Permisos CAVI) >>');});
  imgs.forEach(function(im,i){ var pg=4+i*3, c=pg+1, x=pg+2, cs='q '+PW+' 0 0 '+PH+' 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /XObject << /Im0 '+x+' 0 R >> >> /Contents '+c+' 0 R >>');});
    obj(c,function(){put('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');});
    obj(x,function(){put('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');put(im.d);put('\nendstream');}); });
  var tot=3+n*3, xo=off, s='xref\n0 '+(tot+1)+'\n0000000000 65535 f \n';
  for(var k=1;k<=tot;k++)s+=('000000000'+xref[k]).slice(-10)+' 00000 n \n';
  put(s+'trailer\n<< /Size '+(tot+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
function nombreArchivo(r,ext){ var d=r.datos||{}, n=String(d.nombre||'sin nombre').trim().replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'_');
  return 'Permiso_'+(r.numero!=null?numTxt(r.numero)+'_':'')+n+'_'+(d.fecha||hoyISO())+'.'+ext; }
function archivo(r,fmt){ return dibujarDoc(r).then(function(cv){
  if(fmt==='png')return new Promise(function(ok){ cv.toBlob(function(b){ ok(new File([b],nombreArchivo(r,'png'),{type:'image/png'})); },'image/png'); });
  return cvJpeg(cv).then(function(j){ return new File([pdfArmar([j],'Solicitud de permiso '+(r.datos.nombre||''))],nombreArchivo(r,'pdf'),{type:'application/pdf'}); }); }); }
function bajar(f){ var url=URL.createObjectURL(f), a=document.createElement('a'); a.href=url; a.download=f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); },5000); }
function puedeCompartir(f){ try{ return !!(navigator.canShare&&navigator.canShare({files:[f]})); }catch(e){ return false; } }
function esMovil(){ try{ return matchMedia('(pointer:coarse)').matches; }catch(e){ return false; } }
/* Texto que acompaña el archivo en WhatsApp (él, 2026-12-10): nombre, quién lo diligenció y la fecha de la solicitud */
function textoCompartir(r){ var d=r.datos||{}, me=window.CLAPP&&window.CLAPP.me();
  return 'Solicitud de permiso de: '+(d.nombre||'')+'\nDiligenciado por: '+(r.creado_nombre||(me&&me.nombre)||'')+'\nFecha de permiso: '+fdPdf(d.fecha); }
function compartirArchivo(f,r){ return navigator.share({files:[f],text:textoCompartir(r)}); }

/* ---------------- Vista previa ---------------- */
function vistaPrevia(r){
  U.vista='previa'; U.rec=r; var c=completo(r);
  var tp=tipoDe((r.datos||{}).tipo);
  app.innerHTML=barra('Permiso'+(r.numero!=null?' N.º '+numTxt(r.numero):''),'cerrarPrevia',((r.datos||{}).nombre||'Sin nombre')+(tp?' · '+tp.p:''))+
    '<main class="m-previa"><div class="previa-est"><span class="estado '+(c?'firmado':'borrador')+'">'+(c?'Firmado':'Borrador')+'</span>'+
    (r._pend?'<span class="porsubir">'+ic('reloj')+'Por subir a la base</span>':(r.por?'<span class="mu">Guardado por '+esc(r.por)+'</span>':''))+'</div>'+
    '<div class="papel" id="papel"><div class="prep">Preparando documento…</div></div>'+
    '<div class="previa-acc"><button class="btn" data-a="editar">'+ic('editar')+'Editar permiso</button>'+
    (puedeBorrar(r)?'<button class="btn peligro" data-a="borrar">'+ic('basura')+'Borrar</button>':'')+'</div>'+
    '<div class="abajo"><div class="fila"><button class="btn tres" data-a="pdf">'+ic('pdf')+'PDF</button><button class="btn tres" data-a="png">'+ic('imagen')+'Imagen</button>'+
    '<button class="btn tres pri" data-a="compartir">'+ic('compartir')+'Compartir</button></div></div></main>';
  window.scrollTo(0,0);
  dibujarDoc(r).then(function(cv){ var p=document.getElementById('papel'); if(p&&U.rec===r)p.innerHTML='<img alt="Vista previa del permiso" src="'+cv.toDataURL('image/jpeg',0.85)+'">'; });
}
function puedeBorrar(r){ return U.todos||!completo(r); }

/* ---------------- Eventos ---------------- */
app.addEventListener('input',function(e){
  var k=e.target.getAttribute('data-k'); if(!k||!U.rec)return; var v=e.target.value;
  if(k==='cedula'){ v=v.replace(/\D/g,'').slice(0,10); if(v!==e.target.value)e.target.value=v; }
  D()[k]=v;
  if(U.errores[k]){ delete U.errores[k]; var c=e.target.closest('.campo'); if(c)c.classList.remove('mal'); }
  if(k==='motivo'){ var ct=document.getElementById('cuenta'); if(ct)ct.textContent=v.length+'/300'; }
  if(k==='desde'||k==='hasta'||k==='hDesde'||k==='hHasta'){ var du=document.getElementById('dur'), t=duracion(D()); if(du){ du.textContent=t; du.hidden=!t; du.className=t?'resumen':''; }
    if(k==='desde'){ var h=document.getElementById('f-hasta'); if(h){ h.min=v; if(!D().hasta){ D().hasta=v; h.value=v; } } } }
  if(k==='supervisor'&&U.rec.firma_supervisor){ /* el nombre bajo la firma */ }
  guardarLuego();
});
app.addEventListener('change',function(e){
  if(e.target.name==='autFoto'){ ponerAut(e.target.value); return; }
  if(e.target.id==='resp'){ if(e.target.checked)D().resp={nombre:quienDiligencia(),t:new Date().toISOString()}; else delete D().resp;
    delete U.errores.resp; var cr=e.target.closest('.campo'); if(cr)cr.classList.remove('mal'); guardarYa(); return; }
  var k=e.target.getAttribute('data-k'); if(k==='desde'&&U.paso===2){ guardarYa(); vistaForm(); } });
app.addEventListener('submit',function(e){ e.preventDefault(); });
app.addEventListener('click',function(e){
  var b;
  if((b=e.target.closest('[data-tipo]'))){ var t=b.getAttribute('data-tipo'); D().tipo=t; if(t!=='otro')D().otro=''; delete U.errores.tipo; guardarLuego(); vistaForm(); if(t==='otro'){ var o=document.getElementById('f-otro'); if(o)o.focus(); } return; }
  if((b=e.target.closest('[data-sn]'))){ var k=b.getAttribute('data-sn'); D()[k]=b.getAttribute('data-v'); delete U.errores[k]; if(k==='soporte'&&D().soporte==='NO'){ D().soporteTipo=''; D().soporteOtro=''; } guardarLuego(); vistaForm(); return; }
  if((b=e.target.closest('[data-sop]'))){ D().soporteTipo=b.getAttribute('data-sop'); delete U.errores.soporteTipo; guardarLuego(); vistaForm(); if(D().soporteTipo==='Otro'){ var so=document.getElementById('f-soporteOtro'); if(so)so.focus(); } return; }
  if((b=e.target.closest('[data-firmar]'))){ var q=b.getAttribute('data-firmar'), d=D();
    if(q==='e'&&!d.nombre.trim()){ toast('Primero escriba el nombre del empleado (paso 1).'); return; }
    if(q==='s'&&!d.supervisor.trim()){ U.errores.supervisor='Escriba el nombre del supervisor antes de firmar.'; mostrarErrores(U.errores); return; }
    abrirFirma(q); return; }
  if((b=e.target.closest('[data-ir]'))){ var i=+b.getAttribute('data-ir'); if(i<=U.maxPaso){ guardarYa(); U.paso=i; U.errores={}; vistaForm(); } return; }
  if((b=e.target.closest('[data-f]'))){ U.filtro=b.getAttribute('data-f'); vistaLista(); return; }
  if((b=e.target.closest('[data-abrir]'))){ var id=b.getAttribute('data-abrir'); NB.uno(id).then(function(r){ if(!r)return; if(completo(r))vistaPrevia(r); else abrirForm(r,Math.min(4,(r.datos&&r.datos.paso)||0)); }); return; }
  if(!(b=e.target.closest('[data-a]')))return;
  var a=b.getAttribute('data-a');
  if(a==='nuevo'){ var r0=nuevoRec(); r0._nuevo=true; abrirForm(r0,0); return; }
  if(a==='menu'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); return; }
  if(a==='limpiar'){ U.q=''; vistaLista(); return; }
  if(a==='red'){ toast(U.nPend?'Hay '+U.nPend+(U.nPend===1?' permiso':' permisos')+' por subir. Se guardan en este celular y se suben solos cuando haya señal.':'Todo está guardado en la base de datos.',5000); NB.sincronizar(); return; }
  if(a==='camara'){ if(!D().autFoto){ mostrarErrores({autFoto:'Primero pregúntele al trabajador y marque una opción.'}); return; } delete U.errores.foto; elegirFoto(); return; }
  if(a==='sinfoto'){ U.rec.foto=null; delete U.rec.datos.fotoInfo; guardarYa(); vistaForm(); return; }
  if(a==='cerrarForm'){ cerrarForm(); return; }
  if(a==='anterior'){ guardarYa(); U.paso--; U.errores={}; vistaForm(); return; }
  if(a==='siguiente'){
    var err=validar(U.paso); if(Object.keys(err).length){ mostrarErrores(err); return; }
    U.errores={};
    if(U.paso<4){ U.paso++; U.maxPaso=Math.max(U.maxPaso,U.paso); guardarYa(); vistaForm(); return; }
    for(var p=0;p<4;p++){ var e2=validar(p); if(Object.keys(e2).length){ U.paso=p; mostrarErrores(e2); toast('Falta completar el paso '+(p+1)+'.'); return; } }
    var idp=U.rec.id; guardarYa().then(function(){ return NB.uno(idp); }).then(function(r){ vistaPrevia(r||U.rec); }); return; }
  if(a==='cerrarPrevia'){ U.rec=null; irLista(); return; }
  if(a==='editar'){ var r=U.rec;
    var ir=function(){ abrirForm(r,0); U.maxPaso=4; vistaForm(); };
    if(completo(r)){ confirmar('¿Editar el permiso firmado?','Si cambia algún dato, revise que las firmas sigan siendo válidas. Puede volver a firmar en el paso 5.','Editar','Cancelar').then(function(si){ if(si)ir(); }); }
    else ir(); return; }
  if(a==='borrar'){ var rb=U.rec; confirmar('¿Borrar este permiso?','Se borra de este celular y de la base de datos. No se puede deshacer.','Borrar','Cancelar',true).then(function(si){ if(!si)return;
      NB.borrar(rb.id).then(function(){ toast('Permiso borrado.'); U.rec=null; contarPend(); irLista(); }); }); return; }
  if(a==='pdf'||a==='png'){ var r2=U.rec; toast(a==='pdf'?'Preparando el PDF…':'Preparando la imagen…',1500);
    /* En el celular se comparte con el texto (al «descargar», el iPhone abría el archivo y al reenviarlo salía «blob:…») */
    archivo(r2,a).then(function(f){ if(esMovil()&&puedeCompartir(f))return compartirArchivo(f,r2);
      bajar(f); toast((a==='pdf'?'PDF':'Imagen')+' guardado: '+f.name,4500); }).catch(function(x){ if(x&&x.name==='AbortError')return; toast('No se pudo preparar el archivo: '+(x&&x.message||x)); }); return; }
  if(a==='compartir'){ var r3=U.rec;
    archivo(r3,'pdf').then(function(f){
      if(puedeCompartir(f))return compartirArchivo(f,r3);
      bajar(f); toast('Este equipo no deja compartir directo: el PDF quedó en Descargas para adjuntarlo en WhatsApp.',5500);
    }).catch(function(x){ if(x&&x.name==='AbortError')return; toast('No se pudo compartir: '+(x&&x.message||x)); }); return; }
});
window.addEventListener('beforeunload',function(){ if(tGuardar)guardarYa(); });

/* ---------------- Conexión con nube.js y acceso.js ---------------- */
function contarPend(){ return NB.contar().then(function(n){ U.nPend=n; pintarIndicador(); }); }
NB.conectar({
  estado:function(e,n){ U.red=e; U.nPend=n||0; pintarIndicador(); },
  aviso:function(m){ toast(m,5000); },
  cambio:function(n){ if(U.vista==='previa'&&U.rec){ var id=U.rec.id, nu=U.rec.numero, pe=U.rec._pend; NB.uno(id).then(function(r){ if(r&&U.vista==='previa'&&U.rec&&U.rec.id===id&&(r.numero!==nu||r._pend!==pe))vistaPrevia(r); }); }
    if(U.vista==='lista')cargarLista().then(function(){ var t=document.getElementById('tarj'); if(t&&U.vista==='lista')t.innerHTML=tarjetasHTML(); }); },
  sesionVencida:function(){ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }
});
window.PER={
  open:function(){ U.todos=!!(window.CLAPP&&window.CLAPP.puede('todos')); app.hidden=false;
    if(!abierto){ abierto=true; NB.revisarDueno().then(function(){ irLista(); contarPend(); NB.sincronizar(); }); } else if(U.vista==='lista')vistaLista(); },
  ocultar:function(){ app.hidden=true; },
  refrescar:function(){ U.todos=!!(window.CLAPP&&window.CLAPP.puede('todos')); if(U.vista==='lista')vistaLista(); NB.sincronizar(); },
  _dibujarDoc:dibujarDoc, _U:U
};
})();
