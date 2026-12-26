/* CañaLabores · Inventario de suertes (Cronológico OSA → Final.xlsx)
   - Lee el OSA (.xlsx) directamente en el navegador, sin internet.
   - Guarda en el equipo las cosechas digitadas, correcciones y PPTO 2027.
   - Genera el Excel Final con la misma tabla, fórmulas, filtro de Zona Norte y orden por edad. */
(function(){
"use strict";

/* ================= Columnas del Final ================= */
/* [encabezado, formato Excel, ancho, origen]  origen: osa | cos (cosecha digitada) | calc | p27 */
var COLS = [
 ['Hda','General',23.7,'osa'],['Sector','General',17.2,'osa'],['Lote','General',6.7,'osa'],['Suerte Ing.','General',11.5,'osa'],
 ['Toneladas Totales','#,##0.00',11.5,'cos'],['Ton/Ha','0.00',11.5,'calc'],['Presupuesto','0',11.5,'cos'],['Variación','0.00%',11.5,'calc'],
 ['Fecha Último Ingreso','yyyy/m/d',11.5,'cos'],['Edad Meses','0.00',14.5,'calc'],['TCHM','0.00',11.5,'calc'],
 ['Area','#,##0.00',6.8,'osa'],['Z. Agro','General',8.5,'osa'],['Variedad','General',19.8,'osa'],['Fecha Siembra','yyyy/m/d',11.7,'osa'],
 ['Numero Cortes','0',9.3,'osa'],['Fecha Ult. Cosecha','yyyy/m/d',12,'osa'],['PPTO 2027','0',12,'p27'],['Edad Cos. Anterior','General',9.5,'osa'],
 ['TCH ant.','General',6.2,'osa'],['TCHM2','General',7.7,'osa'],['Rdto.','General',7.3,'osa'],['Edad a fecha reporte','0.0',11.7,'calc'],
 ['Semanas Madurante','0.0',13,'calc'],['1ra Apl.','General',6.3,'osa'],['2da Apl.','General',13,'osa'],['N/Ha. ','#,##0',6,'osa'],
 ['P/Ha. ','#,##0',8,'osa'],['K/Ha. ','#,##0',13,'osa'],['Pre-Emer.','General',7.5,'osa'],['1ra Apl.2','General',6.7,'osa'],
 ['2da Apl.3','General',7.7,'osa'],['Riegos Recibidos','General',10.5,'osa'],['F. Ultimo Riego','yyyy/m/d',14.8,'osa'],
 ['F. est Cosecha yyyy | mm','@',12.8,'osa'],['Estimada a sembrar','yyyy/m/d',10,'osa'],['Distancia Siembra','0.00',7.5,'osa'],
 ['Madurante Sem DDA 6-10','0.0',12,'osa'],['Fecha Aplica Madurante','yyyy/m/d',12.3,'osa'],['Equivalencia Suerte','General',10.5,'osa'],
 ['Planta Cosecha','General',14.7,'osa'],['Toneladas Estimadas','#,##0',19,'osa'],['TCH Estimado','General',13.7,'osa'],
 ['F. est Cosecha yyyy|mm|dd','yyyy/m/d',24.7,'osa'],['Mes-Semana ','@',13.5,'osa'],['Rango Riego','General',12.5,'osa'],
 ['Rango Edad mas un mes','General',21.7,'osa'],['Rango Lab Cultivo ','General',17.3,'osa'],['mm Ciclo','#,##0',11.2,'osa'],
 ['mm ultimos 30 dias','General',18.5,'osa'],['F. ultima lluvia','yyyy/m/d',14.3,'osa'],['Subsuelo DDC','General',13.8,'osa'],
 ['Re Siembra DDC','General',15.7,'osa'],['Rodeo DDC','General',11.8,'osa'],['Control P&E DDC','General',16.3,'osa'],
 ['Riego Ultimo Mes','d-mmm-yy',16.8,'osa'],['Días desde Ultimo Riego','General',21.8,'osa'],['mm ultimos 15 dias','#,##0',18.5,'osa'],
 ['Consociación de Suelos','General',20.8,'osa'],['Consociación de Suelos (Símbolo)','General',28.7,'osa'],['Profundidad Subsuelo','@',20.2,'osa'],
 ['Implemento Subsuelo','General',20.3,'osa'],['Hrs Maq Subsuelo','General',17,'osa'],['Mayordomía','General',13,'osa'],
 ['Diff TCH Est. / TCH Anterior','General',24.3,'osa'],['Hrs Maq Fertiliza Niv 1','General',20.5,'osa'],['# Jornales Riego','General',15.5,'osa'],
 ['Edad Estimada cosecha','0.00',20.7,'osa'],['Pluviometro','General',15.2,'osa'],['Grupo de Humedad','General',18.5,'osa'],
 ['Lara de 60','0',11.3,'osa'],['DD ultima lluvia','General',15.3,'osa'],['DD penultima lluvia','General',18.3,'osa'],
 ['mm ultima lluvia','#,##0',16.2,'osa'],['mm penultima lluvia','#,##0',19.2,'osa'],['DD lluvia 15 dias vs Lara','#,##0;[Red]-#,##0',21.5,'osa'],
 ['Despaje ','General',11.5,'osa'],['Tipo cosecha','General',12.8,'osa'],['Vulnerabilidad','General',14.5,'osa'],['Vinaza Dosis','General',12.5,'osa']
];
var CI={}; COLS.forEach(function(c,i){CI[c[0]]=i;});
function L(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=(i-m-1)/26|0;}return s;}
function colOf(h){return L(CI[h]);}
/* Encabezados del OSA que cambian de nombre en el Final */
var RENAME={'TCHM':'TCHM2','TCH anterior':'TCH ant.','Edad Cos. Ant.':'Edad Cos. Anterior','TCH Ant.':'TCH ant.','TCH ant':'TCH ant.'};
/* El área va aparte: «Área de campo» (él, 23-dic-2026). Se guarda en la misma corrección del campo Area, con su origen (org) y la fecha de la medida (fm). */
var ORIGEN_AC=[['medicion','Medición en campo'],['plano','Plano actualizado'],['semillero','Se sacó para semillero'],['otro','Otro']];
function origenAC(e){ var o=ORIGEN_AC.filter(function(x){return x[0]===(e&&e.org);})[0]; return o?o[1]:'Sin origen anotado'; }
function igualCampo(f,a,b){ if(same(a,b))return true; if(f!=='Area')return false; var x=num(a), y=num(b); return !isNaN(x)&&!isNaN(y)&&Math.abs(x-y)<0.005; }
var EDITABLES=[['Suerte Ing.','Suerte Ing.','txt'],['Numero Cortes','Número de cortes','num'],['Variedad','Variedad','txt'],['Sector','Sector','txt'],['Fecha Ult. Cosecha','Fecha últ. cosecha','date']];

/* ================= Utilidades ================= */
var MES3=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
var MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function todaySerial(){var d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5);}
function sd(n){return new Date(Date.UTC(1899,11,30)+Math.round(n)*864e5);}
function fdate(n){if(typeof n!=='number')return n==null?'':String(n);var d=sd(n);return d.getUTCDate()+' '+MES3[d.getUTCMonth()]+' '+d.getUTCFullYear();}
function isoOf(n){return typeof n==='number'?sd(n).toISOString().slice(0,10):'';}
function serialOfIso(s){if(!s)return null;var p=s.split('-');return Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(1899,11,30))/864e5);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function norm(s){return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
function nf(x,d){if(x===''||x==null||isNaN(x))return '';return Number(x).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d});}
function num(v){ /* número, o expresión simple "=3.28-1.3" / "3,28-1,3" */
  if(typeof v==='number')return v; if(v==null||v==='')return NaN;
  var s=String(v).trim().replace(/^=/,'').replace(/,/g,'.');
  if(!/^[0-9.+\-*/() ]+$/.test(s))return NaN;
  try{var r=Function('"use strict";return ('+s+')')();return typeof r==='number'&&isFinite(r)?r:NaN;}catch(e){return NaN;}
}
function nlote(l){var s=String(l==null?'':l).trim();return /^\d+$/.test(s)?String(parseInt(s,10)):s;}
function keyOf(h,l){return h+'|'+nlote(l);}
function hdaCorta(h){return String(h||'').replace(/^\d+\s+/,'').replace(/\s*\(.*\)\s*$/,'');}
function same(a,b){ if(a===b)return true; if((a==null||a==='')&&(b==null||b===''))return true; var na=num(a),nb=num(b); if(!isNaN(na)&&!isNaN(nb)&&typeof a!=='string'&&typeof b!=='string')return Math.abs(na-nb)<1e-9; return String(a).trim()===String(b).trim(); }

/* ================= Estado ================= */
/* Con base de datos (nube.js): la copia del equipo es solo caché; los datos vienen de Supabase. */
var NB=(window.NUBE&&window.NUBE.activa)?window.NUBE:null;
var KEY=NB?'canalabores-inv-nube':'canalabores-inv-v1', ST, SOLO=!!window.INV_STANDALONE;
function vacio(){return {osa:{cols:[],rows:[]},edits:{},cosechas:{},ppto27:{},historial:[],log:[]};}
function blank(){var s=JSON.parse(JSON.stringify((!NB&&window.INV_SEED)||vacio()));s.historial=s.historial||[];s.log=s.log||[];return s;}
function load(){try{var t=localStorage.getItem(KEY);if(t){ST=JSON.parse(t);}}catch(e){} if(!ST)ST=blank(); if(!NB)migrar();}
function migrar(){ Object.keys(ST.cosechas||{}).forEach(function(k){ var e=ST.edits[k]&&ST.edits[k]['Numero Cortes'];
  if(e&&num(e.v)===cortesTrasCosecha(e.base)){ delete ST.edits[k]['Numero Cortes']; if(!Object.keys(ST.edits[k]).length)delete ST.edits[k]; } }); }
function guardarLocal(){try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){toast('No se pudo guardar en el equipo: '+e.message);}}
function save(){guardarLocal(); if(NB)NB.programar();}
load();
var RED=''; /* estado de la sincronización: 'sincronizando' | 'al día' | 'sin señal' | 'error' */
function redTexto(){ if(!NB)return ''; var p=NB.pendientes();
  if(RED==='sin señal')return '⚠ Sin señal'+(p?' · '+p+(p===1?' cambio por subir':' cambios por subir'):'');
  if(RED==='sincronizando')return '⟳ Sincronizando…';
  if(RED==='error')return '⚠ No se pudo sincronizar'+(p?' · '+p+' por subir':'');
  return p?'⟳ '+p+(p===1?' cambio por subir':' cambios por subir'):'☁ Guardado en la base de datos'; }
function redMal(){ var t=redTexto(); return !!t&&!/^☁/.test(t)&&!/Sincronizando/.test(t); }
function redHTML(){ var t=redTexto(); return /^☁/.test(t)?ic('nube',22)+'<span title="Guardado en la base de datos">Guardado</span>':'<span>'+esc(t)+'</span>'; }
/* Dibujos e íconos del diseño (dibujos.js) */
function ic(k,s,w){ return window.DIB&&window.DIB.ic?window.DIB.ic(k,s,w):''; }
function dib(k){ return window.DIB&&window.DIB[k]||''; }
if(NB){ NB.conectar({
  leer:function(){return ST;},
  reemplazar:function(N){ N.historial=N.historial||[]; N.log=N.log||[]; N.edits=N.edits||{}; N.cosechas=N.cosechas||{}; N.ppto27=N.ppto27||{}; if(!N.osa)N.osa=vacio().osa;
    ST=N; guardarLocal(); indRefrescar(); if(!root.hidden&&((!U.modal&&!U.sel)||(U.modal&&U.modal.tipo==='cargando'))){ if(U.zona==='norte'){build(); if(ROWS.length&&!ROWS.some(function(r){return r.norte&&enAlcance(r);}))U.zona='todas';} render(); } },
  aviso:function(m){toast(m);},
  estado:function(e){ RED=e; var s=root.querySelector('.inv-red'); if(s){ s.innerHTML=redHTML(); s.classList.toggle('mal',redMal()); } },
  perfil:function(est){ try{ if(window.CLAPP&&window.CLAPP.actualizar)window.CLAPP.actualizar(est); }catch(e){} },
  sesionVencida:function(){ try{ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }catch(e){} }
}); }
/* Protección de cosechas (él, 2026-12-20, la cosecha de la 601 se borró sola):
   1) Borrar solo cuando el usuario lo pide: se anota la intención en ST.borrar; sin ella la sincronización no borra nada.
   2) Varias pestañas o la app instalada abiertas a la vez: si otra guarda, esta toma esos datos en vez de quedarse con los viejos. */
function marcaBorrado(t,id){ var b=ST.borrar=ST.borrar||{}; (b[t]=b[t]||{})[id]=new Date().toISOString(); }
if(NB)window.addEventListener('storage',function(e){
  if(e.key!==KEY||!e.newValue)return;
  try{ var N=JSON.parse(e.newValue); if(!N||!N.cosechas)return; ST=N; indRefrescar(); if(!root.hidden&&!U.modal&&!U.sel){ build(); render(); } }catch(x){}
});
function usuario(){try{var a=window.CLAPP&&window.CLAPP.me();return a?a.nombre:'Usuario';}catch(e){return 'Usuario';}}
/* Permisos por objeto y alcance de datos (los define acceso.js; sin él, todo permitido según el rol de la maqueta). */
function puede(p){ try{ if(window.CLAPP&&window.CLAPP.puede)return !!window.CLAPP.puede(p); }catch(e){} return p==='ver_inventario'||p==='descargar_excel'||p==='ver_historial'||puedeEditar(); }
function enAlcance(r){ try{ return !(window.CLAPP&&window.CLAPP.alcance)||!!window.CLAPP.alcance(r.v,r.k); }catch(e){ return true; } }
/* Técnico del lote, de la lista «Técnicos por lote» (2026-12-17, filtro por técnico en Suertes) */
function tecR(r){ try{ return window.TEC&&window.TEC.tecDe?(window.TEC.tecDe(r.v['Hda'],r.k)||''):''; }catch(e){ return ''; } }
function puedeEditar(){try{ if(window.CLAPP&&window.CLAPP.puede)return ['registrar_cosecha','corregir_datos','editar_ppto'].some(function(p){return !!window.CLAPP.puede(p);}); var u=window.CLAPP&&window.CLAPP.me();return !u||u.rol==='admin'||u.rol==='jefe';}catch(e){return true;}}
function logAdd(k,campo,antes,despues){ST.log.unshift({k:k,campo:campo,antes:antes,despues:despues,u:usuario(),t:new Date().toISOString()}); if(ST.log.length>500)ST.log.length=500;}

/* ================= Filas calculadas ================= */
var ROWS=[], NORTE={};
function osaRows(){var c=ST.osa.cols;return ST.osa.rows.map(function(r){var o={};c.forEach(function(h,i){o[RENAME[h]||h]=r[i];});return o;});}
function build(){
  var hoy=todaySerial(); NORTE={};
  ROWS=osaRows().map(function(o,idx){
    var k=keyOf(o['Hda'],o['Lote']), ed=ST.edits[k]||{}, v={}, mark={};
    COLS.forEach(function(c){ if(c[3]==='osa') v[c[0]]=o[c[0]]; });
    v['Lote']=/^\d+$/.test(String(v['Lote']).trim())?parseInt(v['Lote'],10):v['Lote'];
    Object.keys(ed).forEach(function(f){ if(same(ed[f].base,o[f])){ v[f]=ed[f].v; mark[f]='ed'; } else mark[f]='old'; });
    var co=ST.cosechas[k];
    if(co&&!iniciada(co)){ v['Toneladas Totales']=co.ton; v['Presupuesto']=co.ppto; v['Fecha Último Ingreso']=co.fecha;
      /* Regla: cosecha registrada = un corte más (5 → 6). Si el OSA no trae cortes, queda en 1. Una corrección manual manda. */
      if(mark['Numero Cortes']!=='ed'&&!osaYaTrae(o,co)){ v['Numero Cortes']=cortesTrasCosecha(o['Numero Cortes']); mark['Numero Cortes']='cos'; } }
    if(ST.ppto27[k]!=null) v['PPTO 2027']=ST.ppto27[k];
    var area=num(v['Area']), ton=num(v['Toneladas Totales']), pp=num(v['Presupuesto']), fi=v['Fecha Último Ingreso'], fq=v['Fecha Ult. Cosecha'];
    var tha=(!isNaN(ton)&&area>0)?ton/area:'';
    v['Ton/Ha']=tha;
    v['Variación']=(tha!==''&&pp>0)?(tha-pp)/pp:'';
    var em=(typeof fi==='number'&&typeof fq==='number')?(fi-fq)/(365/12):'';
    v['Edad Meses']=em;
    v['TCHM']=(tha!==''&&em!==''&&em>0)?tha/em:'';
    /* La edad se cuenta desde la cosecha más reciente: la del OSA o la registrada en la app (Fecha Último Ingreso), si es posterior. */
    var fe=(typeof fi==='number'&&(typeof fq!=='number'||fi>fq))?fi:fq;
    v['Edad a fecha reporte']=String(v['Variedad']).trim()==='Renovacion'?0:(typeof fe==='number'?(hoy-fe)/(365/12):'');
    /* Regla (él, 25-dic-2026): al cosechar se acaba la cuenta de semanas de madurante; una cosecha iniciada (I) todavía cuenta. */
    var fam=v['Fecha Aplica Madurante']; v['Semanas Madurante']=typeof fam==='number'&&!(typeof fe==='number'&&fe>=fam)?(hoy-fam)/7:'';
    if(v['Mayordomía']==='Zona Norte') NORTE[v['Hda']]=1;
    return {k:k,i:idx,v:v,mark:mark,cos:!!co&&!iniciada(co),ini:iniciada(co),ed:Object.keys(mark).some(function(f){return mark[f]==='ed';})};
  });
  ROWS.forEach(function(r){r.norte=!!NORTE[r.v['Hda']];});
}
/* El OSA ya trae esta cosecha cuando su fecha de última cosecha es la del ingreso (±5 días): no se suma otra vez. */
function osaYaTrae(o,co){var fq=o['Fecha Ult. Cosecha'], f1=co.partes&&co.partes[0]?co.partes[0].f:co.fecha;return typeof fq==='number'&&fq>=f1-5;}
/* Cosecha T o I (él, 25-dic-2026). T = terminada; I = iniciada: empezaron a cortar y quedó una parte en pie (p. ej. por lluvia).
   datos.partes = [{f:fecha serial, ac:ha cortadas}] en orden; datos.ti = 'I' | 'T'. Sin partes = un solo corte de toda la suerte.
   Mientras es I, ton y fecha van en null (las toneladas parciales en tonI): así no cambia edad, cortes, TCH ni Madurantes, que lee co.fecha.
   Labores de campo lee partes y ti para crear las labores de cada corte por separado: no cambiar esos nombres. */
function iniciada(co){ return !!co&&co.ti==='I'; }
function haCorte(ps){ return Math.round(ps.reduce(function(s,p){return s+(p.ac||0);},0)*100)/100; }
function partesTxt(ps){ return ps.map(function(p){return nf(p.ac,2)+' ha el '+fdate(p.f);}).join(' y '); }
function cortesTrasCosecha(c){var n=num(c);return (isNaN(n)?0:n)+1;}
function edadKey(r){var e=r.v['Edad a fecha reporte'];return typeof e==='number'?e:-1;}
/* Orden del Final: filas visibles (Zona Norte) por edad de mayor a menor (Renovación al final);
   las demás quedan en su posición, como hace Excel al ordenar una tabla filtrada. */
function finalOrder(){
  var vis=ROWS.filter(function(r){return r.norte;}).slice().sort(function(a,b){return (edadKey(b)-edadKey(a))||(a.i-b.i);});
  var j=0; return ROWS.map(function(r){return r.norte?vis[j++]:r;});
}

/* ================= Lector de .xlsx ================= */
function u16(b,o){return b[o]|(b[o+1]<<8);} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0;}
function unzip(buf){
  var b=new Uint8Array(buf), e=-1;
  for(var i=b.length-22;i>=Math.max(0,b.length-70000);i--){if(u32(b,i)===0x06054b50){e=i;break;}}
  if(e<0)throw new Error('El archivo no parece un Excel .xlsx');
  var n=u16(b,e+10), off=u32(b,e+16), files={};
  for(var k=0;k<n;k++){
    var m=u16(b,off+10), cs=u32(b,off+20), nl=u16(b,off+28), xl=u16(b,off+30), cl=u16(b,off+32), lo=u32(b,off+42);
    var name=new TextDecoder().decode(b.subarray(off+46,off+46+nl));
    var ds=lo+30+u16(b,lo+26)+u16(b,lo+28);
    files[name]={m:m,data:b.subarray(ds,ds+cs)};
    off+=46+nl+xl+cl;
  }
  return files;
}
function inflate(f){
  if(f.m===0)return Promise.resolve(new TextDecoder().decode(f.data));
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('Este navegador es muy antiguo para leer Excel. Actualice Chrome o Safari.'));
  var ds=new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(ds).text();
}
function xml(t){return new DOMParser().parseFromString(t,'application/xml');}
function tags(n,t){return n.getElementsByTagName(t);}
function colIdx(ref){var m=/^([A-Z]+)/.exec(ref)[1],n=0;for(var i=0;i<m.length;i++)n=n*26+(m.charCodeAt(i)-64);return n-1;}
function readXlsx(buf){
  var z=unzip(buf); function get(p){return z[p]?inflate(z[p]):Promise.resolve(null);}
  return Promise.all([get('xl/workbook.xml'),get('xl/_rels/workbook.xml.rels'),get('xl/sharedStrings.xml')]).then(function(r){
    var wb=xml(r[0]), rels=xml(r[1]), ss=[];
    if(r[2]){var si=tags(xml(r[2]),'si');for(var i=0;i<si.length;i++){var ts=tags(si[i],'t'),s='';for(var j=0;j<ts.length;j++)s+=ts[j].textContent;ss.push(s);}}
    var rmap={}, rl=tags(rels,'Relationship'); for(var a=0;a<rl.length;a++)rmap[rl[a].getAttribute('Id')]=rl[a].getAttribute('Target');
    var sh=tags(wb,'sheet'), sheets=[];
    for(var q=0;q<sh.length;q++){var rid=sh[q].getAttribute('r:id')||sh[q].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'); var tg=rmap[rid]||''; tg=tg.replace(/^\/?xl\//,'').replace(/^\//,''); sheets.push({name:sh[q].getAttribute('name'),path:'xl/'+tg});}
    return Promise.all(sheets.map(function(s){return get(s.path).then(function(t){s.xml=t;return s;});})).then(function(){return {sheets:sheets,ss:ss};});
  });
}
function sheetGrid(s,ss,maxRow){
  var d=xml(s.xml), rows=tags(d,'row'), g=[];
  for(var i=0;i<rows.length;i++){
    var rn=+rows[i].getAttribute('r'); if(maxRow&&rn>maxRow)break;
    var cs=tags(rows[i],'c'), arr=[];
    for(var j=0;j<cs.length;j++){
      var c=cs[j], t=c.getAttribute('t'), v=tags(c,'v')[0], val=null;
      if(t==='s') val=v?ss[+v.textContent]:null;
      else if(t==='inlineStr'){var ts=tags(c,'t'),x='';for(var k=0;k<ts.length;k++)x+=ts[k].textContent;val=x;}
      else if(t==='str'||t==='e') val=v?v.textContent:null;
      else if(t==='b') val=v?v.textContent==='1':null;
      else val=v&&v.textContent!==''?Number(v.textContent):null;
      arr[colIdx(c.getAttribute('r'))]=val;
    }
    g[rn-1]=arr;
  }
  return g;
}
/* Convierte el OSA en {fecha, cols, rows} con los encabezados de la hoja Hoja1 */
function parseOSA(book,nombre){
  var cand=[];
  book.sheets.forEach(function(s){
    var g=sheetGrid(s,book.ss,12);
    for(var r=0;r<g.length;r++){var row=g[r]||[]; if(row.indexOf('Hda')>=0 && row.indexOf('Variedad')>=0){cand.push({s:s,hr:r,hdr:row,full:row.indexOf('Sector')>=0&&row.indexOf('Suerte Ing.')>=0});break;}}
  });
  if(!cand.length)throw new Error('No encontré la tabla del OSA (fila con "Hda", "Lote", "Variedad").');
  var pick=cand.filter(function(c){return c.full;})[0]||cand.filter(function(c){return c.s.name==='BD';})[0]||cand[0];
  var g=sheetGrid(pick.s,book.ss), hdr=pick.hdr.slice(), seen={};
  var cols=hdr.map(function(h){ if(h==null)return null; h=String(h); var n=RENAME[h]||h;
    if(seen[n]){ if(n==='1ra Apl.')n='1ra Apl.2'; else if(n==='2da Apl.')n='2da Apl.3'; else n=n+' ('+(seen[n]+1)+')'; }
    seen[RENAME[h]||h]=(seen[RENAME[h]||h]||0)+1; return n; });
  /* Fecha del reporte: celda sobre "Edad a fecha reporte", o el texto "Fecha de Documento" */
  var fecha=null, ie=cols.indexOf('Edad a fecha reporte');
  for(var r=pick.hr-1;r>=0&&fecha==null;r--){var v=(g[r]||[])[ie]; if(typeof v==='number'&&v>40000)fecha=v;}
  if(fecha==null){ for(var r2=0;r2<pick.hr;r2++)(g[r2]||[]).forEach(function(v){ var m=/(\w+)\s+(\d{1,2})\s*-\s*(\d{4})/.exec(String(v||'')); if(m&&fecha==null){var mi=MESES.indexOf(norm(m[1])); if(mi>=0)fecha=Math.round((Date.UTC(+m[3],mi,+m[2])-Date.UTC(1899,11,30))/864e5);} }); }
  if(fecha==null){ var m2=/(\w+)\s+(\d{1,2})\s+de\s+(\d{4})/i.exec(nombre||''); if(m2){var mi2=MESES.indexOf(norm(m2[1])); if(mi2>=0)fecha=Math.round((Date.UTC(+m2[3],mi2,+m2[2])-Date.UTC(1899,11,30))/864e5);} }
  var ih=cols.indexOf('Hda'), il=cols.indexOf('Lote'), rows=[];
  for(var i=pick.hr+1;i<g.length;i++){var row=g[i]; if(!row||row[ih]==null||String(row[ih]).trim()===''||row[il]==null)continue; var out=[]; for(var c=0;c<cols.length;c++)out[c]=row[c]===undefined?null:row[c]; rows.push(out);}
  /* Columnas que no trae la hoja BD: se toman del inventario anterior o se calculan */
  var keep=cols.map(function(c){return c!=null;});
  cols=cols.filter(function(c,i){return keep[i];}); rows=rows.map(function(r){return r.filter(function(v,i){return keep[i];});});
  var prev={}; osaRows().forEach(function(o){prev[keyOf(o['Hda'],o['Lote'])]=o;});
  ['Sector','Suerte Ing.','Fecha Aplica Madurante'].forEach(function(h){
    if(cols.indexOf(h)>=0)return; cols.push(h);
    var im=cols.indexOf('Madurante Sem DDA 6-10');
    rows.forEach(function(r){ var k=keyOf(r[ih],r[il]), p=prev[k];
      if(h==='Fecha Aplica Madurante'){ var w=r[im]; r.push(typeof w==='number'&&fecha?fecha-Math.round(w*7):''); }
      else r.push(p?p[h]:''); });
  });
  return {nombre:nombre,fecha:fecha,cargado:new Date().toISOString().slice(0,10),cols:cols,rows:rows,hoja:pick.s.name};
}
/* Qué cambia al pasar al OSA nuevo */
function planImport(nuevo){
  var cols=nuevo.cols, ih=cols.indexOf('Hda'), il=cols.indexOf('Lote'), nmap={};
  nuevo.rows.forEach(function(r){var o={};cols.forEach(function(h,i){o[RENAME[h]||h]=r[i];});nmap[keyOf(r[ih],r[il])]=o;});
  var viejo={}; osaRows().forEach(function(o){viejo[keyOf(o['Hda'],o['Lote'])]=o;});
  var p={nuevas:[],retiradas:[],absorbidas:[],siguen:[],vencidas:[],iguales:0,vigentes:0,sinSector:[],total:Object.keys(viejo).length};
  Object.keys(nmap).forEach(function(k){ if(!viejo[k])p.nuevas.push(k); if(!nmap[k]['Sector']||!nmap[k]['Suerte Ing.'])p.sinSector.push(k); });
  Object.keys(viejo).forEach(function(k){ if(!nmap[k])p.retiradas.push(k); });
  Object.keys(ST.cosechas).forEach(function(k){ var c=ST.cosechas[k], o=nmap[k];
    if(!o){p.siguen.push(k);return;} /* suerte que no aparece: la decide él (antes se pasaba sola al historial) */
    var fq=o['Fecha Ult. Cosecha']; if(iniciada(c)){p.siguen.push(k);return;}
    if(c.osa!==nuevo.fecha && typeof fq==='number' && fq>=c.fecha-5) p.absorbidas.push(k); else p.siguen.push(k); });
  Object.keys(ST.edits).forEach(function(k){ var o=nmap[k]; Object.keys(ST.edits[k]).forEach(function(f){
    var e=ST.edits[k][f];
    var cortesDeCosecha = f==='Numero Cortes' && p.absorbidas.indexOf(k)>=0;
    if(o&&igualCampo(f,e.v,o[f])&&!same(e.base,o[f])) p.iguales++; if(!o||!same(e.base,o[f])||cortesDeCosecha) p.vencidas.push([k,f,e,o?o[f]:'(suerte retirada)']); else p.vigentes++; }); });
  /* Pantalla de validación (él, 2026-12-20): cada dato hecho a mano que choca con el OSA nuevo se decide a mano:
     queda lo digitado o queda el OSA (definitivo). Sugerencia: si el OSA ya trae el corte, el OSA; si no, lo digitado. */
  p.decide=[];
  Object.keys(ST.cosechas).forEach(function(k){ var c=ST.cosechas[k], o=nmap[k], abs=p.absorbidas.indexOf(k)>=0;
    var fq=o?o['Fecha Ult. Cosecha']:null, nc=o?o['Numero Cortes']:null;
    p.decide.push({id:'c|'+k,tipo:'cos',k:k,def:abs?'osa':'man',
      man:iniciada(c)?'Cosecha iniciada: '+partesTxt(c.partes):nf(c.ton,2)+' t · ingreso '+fdate(c.fecha)+(c.ppto!==''&&c.ppto!=null?' · PPTO '+c.ppto:''),
      osa:o?'Última cosecha '+(typeof fq==='number'?fdate(fq):'—')+' · '+(nc===''||nc==null?'—':nc)+' cortes':'Esta suerte no aparece en el OSA nuevo',
      nota:iniciada(c)?'Falta terminar esta cosecha: si deja el OSA, se cierra':abs?'El OSA nuevo ya trae este corte':(o?'El OSA nuevo todavía no trae este corte':'')}); });
  p.vencidas.forEach(function(x){ var k=x[0],f=x[1],e=x[2]; if(!nmap[k]||same(e.base,x[3])||igualCampo(f,e.v,x[3]))return;
    p.decide.push({id:'e|'+k+'|'+f,tipo:'ed',k:k,f:f,def:'osa',man:f==='Area'?nf(num(e.v),2)+' ha · '+origenAC(e)+(e.fm?' del '+fdate(e.fm):''):String(e.v),osa:f==='Area'&&!isNaN(num(x[3]))?nf(num(x[3]),2)+' ha':String(x[3]==null||x[3]===''?'(vacío)':x[3]),nota:'El OSA cambió este dato desde que usted lo corrigió'}); });
  return p;
}
/* Plan definitivo según lo que él eligió en la validación */
function planFinal(m){
  var p=m.plan, E=m.elige||{}, q={}; Object.keys(p).forEach(function(x){ q[x]=p[x]; });
  function v(d){ return E[d.id]||d.def; }
  var dk={}; p.decide.forEach(function(d){ dk[d.id]=d; });
  q.absorbidas=p.decide.filter(function(d){ return d.tipo==='cos'&&v(d)==='osa'; }).map(function(d){ return d.k; });
  q.siguen=Object.keys(ST.cosechas).filter(function(k){ return q.absorbidas.indexOf(k)<0; });
  q.mantener=[];
  q.vencidas=p.vencidas.filter(function(x){ var k=x[0],f=x[1],d=dk['e|'+k+'|'+f];
    if(f==='Numero Cortes'&&q.absorbidas.indexOf(k)>=0)return true;
    if(d){ if(v(d)==='man'){ q.mantener.push({k:k,f:f,nuevo:x[3]}); return false; } return true; }
    return !same(x[2].base,x[3]); });
  return q;
}
function applyImport(nuevo,p){
  p.absorbidas.forEach(function(k){ var c=ST.cosechas[k]; c.k=k; c.cerrada=new Date().toISOString().slice(0,10); ST.historial.unshift(c); delete ST.cosechas[k]; });
  p.vencidas.forEach(function(x){ delete ST.edits[x[0]][x[1]]; if(!Object.keys(ST.edits[x[0]]).length) delete ST.edits[x[0]]; });
  (p.mantener||[]).forEach(function(x){ var e=ST.edits[x.k]&&ST.edits[x.k][x.f]; if(e){ e.base=x.nuevo; logAdd(x.k,x.f+' (se mantiene lo digitado)',x.nuevo,e.v); } });
  ST.osa=nuevo; logAdd('—','OSA cargado',null,nuevo.nombre); save(); build();
}

/* ================= Escritor de .xlsx ================= */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zip(files){ /* files: [[nombre, texto]] — sin compresión (método store) */
  var enc=new TextEncoder(), parts=[], cen=[], off=0, d=new Date();
  var dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF, dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  files.forEach(function(f){
    var nm=enc.encode(f[0]), data=enc.encode(f[1]), crc=crc32(data);
    var h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    var c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nm);
    off+=30+nm.length+data.length;
  });
  var cs=cen.reduce(function(s,x){return s+x.length;},0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(cen,[new Uint8Array(e.buffer)]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function xe(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');}
function Styles(){
  var fmts={}, fmtList=[], xfs=[], idx={};
  var builtin={'General':0,'0':1,'0.00':2,'#,##0':3,'#,##0.00':4,'0.00%':10,'@':49};
  function fmtId(f){ if(builtin[f]!=null)return builtin[f]; if(!fmts[f]){fmts[f]=164+fmtList.length;fmtList.push(f);} return fmts[f]; }
  /* fills: 0 none, 1 gray125, 2 amarillo, 3 verde */
  function xf(f,fill,wrap,bold,border){ var k=[f,fill||0,wrap?1:0,bold?1:0,border?1:0].join('|'); if(idx[k]==null){idx[k]=xfs.length;xfs.push([fmtId(f),fill||0,wrap,bold,border]);} return idx[k]; }
  xf('General');
  return {xf:xf, xml:function(){
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
      (fmtList.length?'<numFmts count="'+fmtList.length+'">'+fmtList.map(function(f,i){return '<numFmt numFmtId="'+(164+i)+'" formatCode="'+xe(f)+'"/>';}).join('')+'</numFmts>':'')+
      '<fonts count="2"><font><sz val="10"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><name val="Calibri"/><family val="2"/></font></fonts>'+
      '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF92D050"/><bgColor indexed="64"/></patternFill></fill></fills>'+
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>'+
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
      '<cellXfs count="'+xfs.length+'">'+xfs.map(function(x){return '<xf numFmtId="'+x[0]+'" fontId="'+(x[3]?1:0)+'" fillId="'+x[1]+'" borderId="'+(x[4]?1:0)+'" xfId="0"'+(x[0]?' applyNumberFormat="1"':'')+(x[1]?' applyFill="1"':'')+(x[3]?' applyFont="1"':'')+(x[2]?' applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>':'/>');}).join('')+'</cellXfs>'+
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>';
  }};
}
function cellXml(ref,v,s,f){
  var sa=s?' s="'+s+'"':'';
  if(f){ var cv=(v===''||v==null||(typeof v==='number'&&!isFinite(v)))?null:v;
    if(cv==null) return '<c r="'+ref+'"'+sa+' t="str"><f>'+xe(f)+'</f><v></v></c>';
    if(typeof cv==='number') return '<c r="'+ref+'"'+sa+'><f>'+xe(f)+'</f><v>'+cv+'</v></c>';
    return '<c r="'+ref+'"'+sa+' t="str"><f>'+xe(f)+'</f><v>'+xe(cv)+'</v></c>'; }
  if(v==null||v==='') return s?'<c r="'+ref+'"'+sa+'/>':'';
  if(typeof v==='number') return isFinite(v)?'<c r="'+ref+'"'+sa+'><v>'+v+'</v></c>':'';
  if(typeof v==='boolean') return '<c r="'+ref+'"'+sa+' t="b"><v>'+(v?1:0)+'</v></c>';
  var t=String(v);
  if(t.charAt(0)==='='){ var n=num(t); return '<c r="'+ref+'"'+sa+'><f>'+xe(t.slice(1))+'</f>'+(isNaN(n)?'':'<v>'+n+'</v>')+'</c>'; }
  if(SST){ if(SST.map[t]==null){SST.map[t]=SST.list.length;SST.list.push(t);} SST.n++; return '<c r="'+ref+'"'+sa+' t="s"><v>'+SST.map[t]+'</v></c>'; }
  return '<c r="'+ref+'"'+sa+' t="inlineStr"><is><t xml:space="preserve">'+xe(t)+'</t></is></c>';
}
var SST=null;
function sstXml(){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'+SST.n+'" uniqueCount="'+SST.list.length+'">'+SST.list.map(function(t){return '<si><t xml:space="preserve">'+xe(t)+'</t></si>';}).join('')+'</sst>';}
var FORM={
  'Ton/Ha':function(r){return 'IF(OR(E'+r+'="",L'+r+'=0),"",E'+r+'/L'+r+')';},
  'Variación':function(r){return 'IF(OR(F'+r+'="",G'+r+'="",G'+r+'=0),"",(F'+r+'-G'+r+')/G'+r+')';},
  'Edad Meses':function(r){return 'IF(OR(I'+r+'="",Q'+r+'=""),"",(I'+r+'-Q'+r+')/$O$1)';},
  'TCHM':function(r){return 'IF(OR(F'+r+'="",J'+r+'="",J'+r+'<=0),"",F'+r+'/J'+r+')';},
  'Edad a fecha reporte':function(r){return 'IF(N'+r+'="Renovacion",0,IF(AND(Q'+r+'="",I'+r+'=""),"",(TODAY()-IF(AND(ISNUMBER(I'+r+'),OR(Q'+r+'="",I'+r+'>Q'+r+')),I'+r+',Q'+r+'))/(365/12)))';},
  'Semanas Madurante':function(r){var f=colOf('Fecha Aplica Madurante')+r; return 'IF('+f+'="","",IF(MAX(I'+r+',Q'+r+')>='+f+',"",(TODAY()-'+f+')/7))';}
};
function buildXlsx(){
  SST={map:{},list:[],n:0};
  build(); var st=Styles(), order=finalOrder().filter(enAlcance), n=order.length, last=4+n, lastCol=L(COLS.length-1);
  var yellow={'Edad a fecha reporte':1,'Semanas Madurante':1}, hy={'DD ultima lluvia':1,'DD penultima lluvia':1,'mm ultima lluvia':1,'mm penultima lluvia':1,'DD lluvia 15 dias vs Lara':1};
  var sData=COLS.map(function(c){return st.xf(c[1],yellow[c[0]]?2:0,false,false);});
  var sHead=COLS.map(function(c){return st.xf('General',c[0]==='PPTO 2027'?3:(hy[c[0]]?2:0),true,true,true);});
  var sDate=st.xf('yyyy/m/d',0,false,true), sNum=st.xf('#,##0.00',0,false,true), sB=st.xf('General',0,false,true), sGrp=st.xf('General',0,false,true);
  var fecha=ST.osa.fecha, ft=fecha?sd(fecha):null;
  var titulo='Fecha de Documento: '+(ft?MESES[ft.getUTCMonth()].charAt(0).toUpperCase()+MESES[ft.getUTCMonth()].slice(1)+' '+ft.getUTCDate()+' - '+ft.getUTCFullYear():'');
  var rowsXml=[];
  rowsXml.push('<row r="1">'+cellXml('B1',titulo,sB)+cellXml('O1',365/12,sNum,'365/12')+'</row>');
  rowsXml.push('<row r="3">'+cellXml('A3','Inventario de Suertes Hacienda: ',sB)+cellXml('L3',null,sNum,'SUBTOTAL(9,Tabla2[Area])')+cellXml(colOf('Edad Cos. Anterior')+'3','ANTERIOR',sGrp)+cellXml(colOf('Edad a fecha reporte')+'3',todaySerial(),sDate,'TODAY()')+cellXml('Y3','A  b  o  n  o',sGrp)+cellXml('AA3','K i l o s   A p l i c a d o s',sGrp)+cellXml('AD3','H e r b i c i d a s    A p l i c a d o s',sGrp)+'</row>');
  rowsXml.push('<row r="4" ht="35.25" customHeight="1">'+COLS.map(function(c,i){return cellXml(L(i)+'4',c[0],sHead[i]);}).join('')+'</row>');
  order.forEach(function(r,j){
    var rn=5+j;
    rowsXml.push('<row r="'+rn+'"'+(r.norte?'':' hidden="1"')+'>'+COLS.map(function(c,i){
      var ref=L(i)+rn, v=r.v[c[0]];
      if(FORM[c[0]]) return cellXml(ref,v,sData[i],FORM[c[0]](rn));
      return cellXml(ref,v,sData[i]);
    }).join('')+'</row>');
  });
  var colsXml='<cols>'+COLS.map(function(c,i){var grp=i>=4&&i<=10;return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+c[2]+'" customWidth="1"'+(c[0]==='PPTO 2027'?' hidden="1"':'')+(grp?' outlineLevel="1"':'')+'/>';}).join('')+'</cols>';
  var sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
    '<sheetPr filterMode="1"><outlinePr summaryBelow="0" summaryRight="0"/></sheetPr><dimension ref="A1:'+lastCol+last+'"/><sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane xSplit="4" ySplit="4" topLeftCell="E5" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="13" outlineLevelCol="1"/>'+colsXml+'<sheetData>'+rowsXml.join('')+'</sheetData>'+
    '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>';
  var hdas=Object.keys(NORTE).sort();
  var table='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="2" name="Tabla2" displayName="Tabla2" ref="A4:'+lastCol+last+'" totalsRowShown="0">'+
    '<autoFilter ref="A4:'+lastCol+last+'"><filterColumn colId="0"><filters>'+hdas.map(function(h){return '<filter val="'+xe(h)+'"/>';}).join('')+'</filters></filterColumn></autoFilter>'+
    '<tableColumns count="'+COLS.length+'">'+COLS.map(function(c,i){var f=FORM[c[0]];return '<tableColumn id="'+(i+1)+'" name="'+xe(c[0])+'"'+(f?'><calculatedColumnFormula>'+xe(f(5))+'</calculatedColumnFormula></tableColumn>':'/>');}).join('')+'</tableColumns>'+
    '<tableStyleInfo name="TableStyleMedium16" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>';
  /* Hoja de cambios (auditoría) */
  var crow=[['Suerte','Hacienda','Lote','Campo','Valor del OSA','Valor en el Final','Quién','Cuándo']], om={};
  ROWS.forEach(function(r){om[r.k]=r;});
  Object.keys(ST.cosechas).forEach(function(k){var c=ST.cosechas[k],r=om[k];if(!r)return;
    if(iniciada(c)){ crow.push([r.v['Suerte Ing.'],r.v['Hda'],r.v['Lote'],'Cosecha iniciada (ha cortadas)','',haCorte(c.partes),c.u||'',c.t?c.t.slice(0,10):'']); return; }
    [['Toneladas Totales',c.ton],['Presupuesto',c.ppto],['Fecha Último Ingreso',c.fecha]].forEach(function(x){crow.push([r.v['Suerte Ing.'],r.v['Hda'],r.v['Lote'],x[0]+' (cosecha)','',x[1],c.u||'',c.t?c.t.slice(0,10):'']);});
    if(r.mark['Numero Cortes']==='cos') crow.push([r.v['Suerte Ing.'],r.v['Hda'],r.v['Lote'],'Numero Cortes (cosecha)',osaVal(k,'Numero Cortes'),r.v['Numero Cortes'],c.u||'',c.t?c.t.slice(0,10):'']);});
  Object.keys(ST.edits).forEach(function(k){var r=om[k];if(!r)return;Object.keys(ST.edits[k]).forEach(function(f){var e=ST.edits[k][f]; if(r.mark[f]!=='ed')return; crow.push([r.v['Suerte Ing.'],r.v['Hda'],r.v['Lote'],f==='Area'?'Area ('+(e.org?'campo: '+origenAC(e).toLowerCase()+(e.fm?', '+isoOf(e.fm):''):'corregida a mano')+')':f,e.base,e.v,e.u||'',e.t?e.t.slice(0,10):'']);});});
  var sCh=st.xf('General',0,false,false), sChD=st.xf('yyyy/m/d',0,false,false), sChH=st.xf('General',3,true,true,true);
  var cam='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="24" customWidth="1"/><col min="3" max="3" width="7" customWidth="1"/><col min="4" max="4" width="28" customWidth="1"/><col min="5" max="6" width="16" customWidth="1"/><col min="7" max="7" width="20" customWidth="1"/><col min="8" max="8" width="12" customWidth="1"/></cols><sheetData>'+
    crow.map(function(rw,i){return '<row r="'+(i+1)+'">'+rw.map(function(v,j){var dateish=i>0&&typeof v==='number'&&v>40000&&/Fecha/.test(rw[3]);return cellXml(L(j)+(i+1),v,i===0?sChH:(dateish&&(j===4||j===5)?sChD:sCh));}).join('')+'</row>';}).join('')+'</sheetData></worksheet>';
  var files=[
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>'],
    ['docProps/core.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Cronológico CAVI – Final</dc:title><dc:creator>CañaLabores</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString().slice(0,19)+'Z</dcterms:created></cp:coreProperties>'],
    ['docProps/app.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>CañaLabores</Application></Properties>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Hoja1" sheetId="1" r:id="rId1"/><sheet name="Cambios" sheetId="2" r:id="rId2"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml',sheet],
    ['xl/worksheets/_rels/sheet1.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>'],
    ['xl/worksheets/sheet2.xml',cam],
    ['xl/tables/table1.xml',table],
    ['xl/styles.xml',st.xml()],
    ['xl/sharedStrings.xml',sstXml()]
  ];
  SST=null;
  return zip(files);
}
function nombreFinal(){var f=ST.osa.fecha?sd(ST.osa.fecha):new Date();return 'Final - Cronologico CAVI '+MESES[f.getUTCMonth()]+' '+f.getUTCDate()+' de '+f.getUTCFullYear()+'.xlsx';}
/* Dentro de claude.ai se usa la capacidad "downloads"; fuera (PWA o archivo local) un enlace de descarga normal. */
var DL=null;
try{ if(window.claude&&typeof window.claude.use==='function') window.claude.use('downloads').then(function(d){DL=d;},function(){}); }catch(e){}
function descargar(){
  var blob, name=nombreFinal();
  try{ blob=buildXlsx(); }catch(e){ console.error(e); toast('No se pudo generar el Excel: '+e.message); return; }
  if(DL){
    blob.arrayBuffer().then(function(buf){ return DL.save({filename:name,data:new Uint8Array(buf)}); })
      .then(function(){ toast('Excel guardado: '+name); })
      .catch(function(e){ var c=e&&e.code; toast(c==='declined'?'Descarga cancelada':(c==='rate_limited'?'Espere un momento y vuelva a intentar':'No se pudo guardar el Excel'+(c?' ('+c+')':''))); });
    return;
  }
  var url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},4000);
  toast('Excel generado: '+name);
}

/* ================= Tabla como imagen para WhatsApp =================
   Dibuja la tabla con los filtros activos (mismas columnas de la tabla del celular) en una imagen PNG.
   Todo es síncrono para que el celular deje abrir «Compartir» (WhatsApp) con el mismo toque. */
function filtrosTexto(){
  var f=[];
  if(semActivo())return 'Semilleros disponibles · '+(U.semi==='*'?'Todas las variedades':U.semi)+' · 6 a 10 meses · Plantilla a 3 cortes · Zona Norte y Sur';
  f.push(U.zona==='norte'?'Zona Norte':U.zona==='sur'?'Zona Sur':'Todas las zonas');
  if(U.hda)f.push(hdaCorta(U.hda));
  if(U.tec)f.push('Técnico: '+U.tec);
  if(U.q)f.push('Búsqueda: «'+U.q+'»');
  if(U.solo==='cos')f.push('Solo cosechas digitadas'); if(U.solo==='ed')f.push('Solo con correcciones'); if(U.solo==='p27')f.push('Solo sin PPTO 2027');
  if(U.edMin!==''||U.edMax!=='')f.push('Edad '+(U.edMin!==''?'desde '+U.edMin+' ':'')+(U.edMax!==''?'hasta '+U.edMax+' ':'')+'meses');
  f.push(ordenEf()==='edDesc'?'Orden: edad de mayor a menor':ordenEf()==='edAsc'?'Orden: edad de menor a mayor':'Orden del Final');
  return f.join(' · ');
}
function textoPlano(h){ var d=document.createElement('div'); d.innerHTML=h; return (d.textContent||'').replace(/\s*ƒ\s*$/,'').trim(); }
/* Datos del encabezado y el pie del informe de la tabla (diseño 2026-12-12, al estilo del reporte de Riegos) */
function repDatos(list){
  var a=0, ne=0, se=0, at=0, st=0, pl={};
  list.forEach(function(r){ var ar=num(r.v['Area']); ar=isNaN(ar)?0:ar; a+=ar;
    var e=r.v['Edad a fecha reporte']; if(typeof e==='number'&&String(r.v['Variedad']).trim()!=='Renovacion'){ne++;se+=e;}
    var t=num(r.v['TCH ant.']); if(!isNaN(t)&&ar>0){at+=ar;st+=t*ar;}
    var p=String(r.v['Planta Cosecha']==null?'':r.v['Planta Cosecha']).trim(); if(p)pl[p]=(pl[p]||0)+1; });
  var partes=filtrosTexto().split(' · '), orden=partes.filter(function(x){return /^Orden/.test(x);})[0]||'', tit=partes.filter(function(x){return !/^Orden/.test(x);}).join(' · ');
  return {n:list.length, area:a, edad:ne?se/ne:NaN, tch:at?st/at:NaN, plantas:Object.keys(pl).sort(function(x,y){return pl[y]-pl[x];}).map(function(k){return k+' '+pl[k];}),
    titulo:tit, orden:orden, osa:'Cronológico CAVI · OSA del '+(ST.osa.fecha?fdate(ST.osa.fecha):'sin fecha')+(orden?' · '+orden:''), fecha:fdate(todaySerial())};
}
function tablaCanvas(list,cols0){
  var Z=cols0?1.3:1, cols=cols0||[['Lote','Lote']].concat(MOVCOLS), F='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', H='"Barlow Semi Condensed","Arial Narrow","Segoe UI",sans-serif';
  var c=document.createElement('canvas'), x=c.getContext('2d'), D=repDatos(list);
  var cel=list.map(function(r){ return cols.map(function(k){ return k[0]==='Lote'?String(r.v['Lote']==null?'':r.v['Lote']):k[0]==='Hda'?hdaCorta(r.v['Hda']):textoPlano(fmtMov(k[0],r.v[k[0]])); }); });
  var PAD=Math.round(10*Z), RH=Math.round(28*Z), LH=Math.round(15*Z), HH=44, M=20, iP=-1, iE=-1; cols.forEach(function(k,i){ if(k[0]==='Planta Cosecha')iP=i; if(k[0]==='Edad a fecha reporte')iE=i; });
  x.font='700 '+(12*Z)+'px '+F; var w=cols.map(function(k){ return Math.max.apply(null,k[1].split(' ').map(function(p){return x.measureText(p).width;}).concat([34])); });
  cel.forEach(function(fila){ fila.forEach(function(t,i){ x.font=(i===0||i===iE||i===iP?'700 ':'')+(i===iP?(12*Z)+'px ':(13*Z)+'px ')+F; w[i]=Math.max(w[i],x.measureText(t).width+(i===iP?18:0)); }); });
  w=w.map(function(v){return Math.ceil(v+PAD*2);});
  x.font='700 '+(12*Z)+'px '+F; var hl=cols.map(function(k,i){ var ls=[],cur=''; k[1].split(' ').forEach(function(p){ var t=cur?cur+' '+p:p; if(cur&&x.measureText(t).width>w[i]-PAD*2){ls.push(cur);cur=p;} else cur=t; }); ls.push(cur); return ls; });
  HH=Math.max.apply(null,hl.map(function(l){return l.length;}))*LH+16;
  var TW=w.reduce(function(a,b){return a+b;},0), W=Math.max(TW,640)+M*2; TW=W-M*2;
  var ex=(TW-w.reduce(function(a,b){return a+b;},0))/w.length; if(ex>0)w=w.map(function(v){return v+ex;});
  var BAND=26, TOP=BAND+130, Ht=TOP+HH+Math.max(list.length,1)*RH+70;
  var s=Math.min(2, Math.sqrt(14e6/(W*Ht))); c.width=Math.round(W*s); c.height=Math.round(Ht*s); x.scale(s,s);
  x.fillStyle='#FFFFFF'; x.fillRect(0,0,W,Ht);
  /* franja verde */
  x.fillStyle='#1E5B3A'; x.fillRect(0,0,W,BAND); x.fillStyle='#FFFFFF'; x.font='700 11px '+F; x.textBaseline='middle';
  x.textAlign='left'; x.fillText('PRODUCCIONES AGRÍCOLAS CAVI',M,BAND/2); x.textAlign='right'; x.fillText('INVENTARIO DE SUERTES',W-M,BAND/2);
  /* título */
  x.textBaseline='alphabetic'; x.textAlign='left'; x.fillStyle='#6F7B72'; x.font='12.5px '+F; x.fillText(D.osa,M,BAND+24);
  x.fillStyle='#17324D'; var tz=24; x.font='700 24px '+H; while(tz>15&&x.measureText(D.titulo).width>TW-130){tz-=1;x.font='700 '+tz+'px '+H;} x.fillText(D.titulo,M,BAND+52);
  x.textAlign='right'; x.fillStyle='#6F7B72'; x.font='12px '+F; x.fillText('Generado',W-M,BAND+24); x.fillStyle='#15201A'; x.font='700 15px '+F; x.fillText(D.fecha,W-M,BAND+46);
  /* cifras */
  var K=[['Suertes',String(D.n)],['Área',nf(D.area,2)+' ha'],['Edad promedio',isNaN(D.edad)?'—':nf(D.edad,1)+' meses'],['TCH ant. promedio',isNaN(D.tch)?'—':nf(D.tch,0)]], kg=8, kw=(TW-kg*3)/4, ky=BAND+66;
  K.forEach(function(k,i){ var kx=M+i*(kw+kg); x.fillStyle='#F2F5F0'; if(x.roundRect){x.beginPath();x.roundRect(kx,ky,kw,48,8);x.fill();} else x.fillRect(kx,ky,kw,48);
    x.textAlign='left'; x.fillStyle='#6F7B72'; x.font='12px '+F; x.fillText(k[0],kx+12,ky+18); x.fillStyle='#17324D'; x.font='700 18px '+H; x.fillText(k[1],kx+12,ky+39); });
  /* tabla */
  var y=TOP; x.fillStyle='#F2F5F0'; x.fillRect(M,y,TW,HH); x.strokeStyle='#D5DCD2'; x.lineWidth=1;
  x.textBaseline='middle'; x.font='700 '+(12*Z)+'px '+F; x.fillStyle='#4A574E';
  var cx=M; cols.forEach(function(k,i){ var ls=hl[i], y0=y+HH/2-(ls.length-1)*LH/2; ls.forEach(function(lbl,n){ if(numMov(k[0])){x.textAlign='right';x.fillText(lbl,cx+w[i]-PAD,y0+n*LH);} else {x.textAlign='left';x.fillText(lbl,cx+PAD,y0+n*LH);} }); cx+=w[i]; });
  y+=HH; x.beginPath(); x.moveTo(M,y-.5); x.lineTo(M+TW,y-.5); x.lineWidth=1.5; x.stroke(); x.lineWidth=1; x.strokeStyle='#EDF0EB';
  if(!list.length){ x.textAlign='left'; x.font='14px '+F; x.fillStyle='#6F7B72'; x.fillText('No hay suertes con esos filtros.',M+PAD,y+RH/2); y+=RH; }
  list.forEach(function(r,j){
    if(r.cos){ x.fillStyle='#E2F3E6'; x.fillRect(M,y,TW,RH); }
    x.beginPath(); x.moveTo(M,y+RH-.5); x.lineTo(M+TW,y+RH-.5); x.stroke();
    cx=M; cel[j].forEach(function(t,i){
      if(i===iP&&t){ var pc=plantaCol(t); x.font='700 '+(12*Z)+'px '+F; var pw=x.measureText(t).width+18; x.fillStyle=pc[0]; if(x.roundRect){x.beginPath();x.roundRect(cx+PAD,y+5,pw,RH-10,(RH-10)/2);x.fill();} else x.fillRect(cx+PAD,y+5,pw,RH-10); x.fillStyle=pc[1]; x.textAlign='left'; x.fillText(t,cx+PAD+9,y+RH/2); cx+=w[i]; return; }
      x.font=(i===0||i===iE?'700 ':'')+(13*Z)+'px '+F; x.fillStyle=i===iE?'#17324D':(r.mark[cols[i][0]]==='ed')?'#8A5A00':'#15201A';
      if(numMov(cols[i][0])){x.textAlign='right';x.fillText(t,cx+w[i]-PAD,y+RH/2);} else {x.textAlign='left';x.fillText(t,cx+PAD,y+RH/2);} cx+=w[i]; });
    y+=RH; });
  x.strokeStyle='#D5DCD2'; x.strokeRect(M+.5,TOP+.5,TW-1,y-TOP-1);
  /* pie */
  x.textBaseline='alphabetic'; x.textAlign='left'; x.fillStyle='#15201A'; x.font='700 13px '+F;
  x.fillText('Total: '+D.n+' suertes · '+nf(D.area,2)+' ha'+(D.plantas.length?' · '+D.plantas.join(' · '):''),M,y+26);
  x.fillStyle='#6F7B72'; x.font='11.5px '+F; x.fillText('Edad a fecha reporte calculada a hoy · Verde = cosecha registrada en la app.',M,y+46);
  return c;
}
function dataUrlBlob(u){ var p=u.split(','), b=atob(p[1]), a=new Uint8Array(b.length); for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i); return new Blob([a],{type:'image/png'}); }
/* PDF de la tabla, sin librerías: carta horizontal, encabezado repetido en cada página y «Página i de n».
   Usa las fuentes estándar del PDF (Helvetica), que todo lector trae; los anchos se miden con Arial, que tiene las mismas medidas. */
function pdfTxt(s){ var m={'–':'\x96','—':'\x97','‘':'\x91','’':'\x92','“':'\x93','”':'\x94','…':'\x85','€':'\x80'};
  return String(s).replace(/[Ā-￿]/g,function(c){return m[c]||'';}).replace(/[\\()]/g,function(c){return '\\'+c;}); }
function tablaPDF(list,cols0,fs0){
  var cols=cols0||[['Lote','Lote']].concat(MOVCOLS), PW=792, PH=612, M=28, AW=PW-M*2, D=repDatos(list), iP=-1, iE=-1;
  cols.forEach(function(k,i){ if(k[0]==='Planta Cosecha')iP=i; if(k[0]==='Edad a fecha reporte')iE=i; });
  var cel=list.map(function(r){ return cols.map(function(k){ return k[0]==='Lote'?String(r.v['Lote']==null?'':r.v['Lote']):k[0]==='Hda'?hdaCorta(r.v['Hda']):textoPlano(fmtMov(k[0],r.v[k[0]])); }); });
  var cv=document.createElement('canvas').getContext('2d');
  function ancho(t,fs,b){ cv.font=(b?'bold ':'')+fs+'px Arial'; return cv.measureText(t).width; }
  /* tamaño de letra que hace caber todas las columnas en el ancho de la página */
  function medir(fs){ var pad=fs*0.6; return cols.map(function(k,i){ var m=Math.max.apply(null,k[1].split(' ').map(function(p){return ancho(p,fs,true);}).concat([fs*2.5]));
    cel.forEach(function(f){ m=Math.max(m,ancho(f[i],fs,i===0||i===iE||i===iP)+(i===iP?fs*1.4:0)); }); return m+pad*2; }); }
  var fs=fs0||9, w=medir(fs), tw=w.reduce(function(a,b){return a+b;},0);
  if(tw>AW){ fs=Math.max(5.5,fs*AW/tw); w=medir(fs); tw=w.reduce(function(a,b){return a+b;},0); }
  if(tw<AW){ var extra=(AW-tw)/w.length; w=w.map(function(v){return v+extra;}); tw=AW; }
  var pad=fs*0.6, RH=fs*1.9, lh=fs*1.15;
  var hl=cols.map(function(k,i){ var ls=[],cur=''; k[1].split(' ').forEach(function(p){ var t=cur?cur+' '+p:p; if(cur&&ancho(t,fs,true)>w[i]-pad*2){ls.push(cur);cur=p;} else cur=t; }); ls.push(cur); return ls; });
  var HH=Math.max.apply(null,hl.map(function(l){return l.length;}))*lh+fs*0.9;
  var TOP=132, BOT=44, porPag=Math.max(1,Math.floor((PH-TOP-HH-BOT-M)/RH)), np=Math.max(1,Math.ceil(list.length/porPag));
  var area=list.reduce(function(a,r){var n=num(r.v['Area']);return a+(isNaN(n)?0:n);},0);
  var pie='Generado el '+fdate(todaySerial())+' · OSA del '+(ST.osa.fecha?fdate(ST.osa.fecha):'sin fecha')+' · Edad a fecha reporte calculada a hoy · Verde = cosecha registrada en la app';
  function col(h){ return [parseInt(h.substr(1,2),16)/255,parseInt(h.substr(3,2),16)/255,parseInt(h.substr(5,2),16)/255].map(function(v){return v.toFixed(3);}).join(' '); }
  function T(o,x,y,t,size,b,color,der){ if(t==='')return; var xx=der?x-ancho(t,size,b):x; o.push('BT /'+(b?'F2':'F1')+' '+size.toFixed(2)+' Tf '+col(color||'#15201A')+' rg '+xx.toFixed(2)+' '+(PH-y).toFixed(2)+' Td ('+pdfTxt(t)+') Tj ET'); }
  function R(o,x,y,ww,hh,color){ o.push(col(color)+' rg '+x.toFixed(2)+' '+(PH-y-hh).toFixed(2)+' '+ww.toFixed(2)+' '+hh.toFixed(2)+' re f'); }
  function L(o,x1,y1,x2,y2){ o.push('0.835 0.863 0.824 RG 0.5 w '+x1.toFixed(2)+' '+(PH-y1).toFixed(2)+' m '+x2.toFixed(2)+' '+(PH-y2).toFixed(2)+' l S'); }
  var pags=[];
  for(var p=0;p<np;p++){
    var o=[], y;
    /* franja verde, título y cifras (diseño 2026-12-12, al estilo del reporte de Riegos) */
    R(o,0,0,PW,20,'#1E5B3A'); T(o,M,13.5,'PRODUCCIONES AGRÍCOLAS CAVI',8,true,'#FFFFFF'); T(o,PW-M,13.5,'INVENTARIO DE SUERTES',8,true,'#FFFFFF',true);
    T(o,M,38,D.osa,8.5,false,'#6F7B72'); var tsz=16; while(tsz>10&&ancho(D.titulo,tsz,true)>AW-95)tsz-=0.5; T(o,M,58,D.titulo,tsz,true,'#17324D');
    T(o,PW-M,38,'Generado',8.5,false,'#6F7B72',true); T(o,PW-M,56,D.fecha,11,true,'#15201A',true);
    var KP=[['Suertes',String(D.n)],['Área',nf(D.area,2)+' ha'],['Edad promedio',isNaN(D.edad)?'—':nf(D.edad,1)+' meses'],['TCH ant. promedio',isNaN(D.tch)?'—':nf(D.tch,0)]], kg=8, kw=(tw-kg*3)/4;
    KP.forEach(function(k,i){ var kx=M+i*(kw+kg); R(o,kx,72,kw,44,'#F2F5F0'); T(o,kx+10,87,k[0],8.5,false,'#6F7B72'); T(o,kx+10,106,k[1],13,true,'#17324D'); });
    y=TOP; R(o,M,y,tw,HH,'#F2F5F0');
    var cx=M; cols.forEach(function(k,i){ var ls=hl[i], y0=y+HH/2-(ls.length-1)*lh/2+fs*0.35, der=numMov(k[0]);
      ls.forEach(function(t,n){ T(o,der?cx+w[i]-pad:cx+pad,y0+n*lh,t,fs,true,'#4A574E',der); }); cx+=w[i]; });
    y+=HH; L(o,M,y,M+tw,y);
    var desde=p*porPag, hasta=Math.min(list.length,desde+porPag);
    if(!list.length){ T(o,M+pad,y+RH*0.65,'No hay suertes con esos filtros.',fs,false,'#6F7B72'); y+=RH; }
    for(var j=desde;j<hasta;j++){ var r=list[j];
      if(r.cos)R(o,M,y,tw,RH,'#E2F3E6'); else if((j-desde)%2)R(o,M,y,tw,RH,'#F7F9F6');
      cx=M; cel[j].forEach(function(t,i){ var der=numMov(cols[i][0]);
        if(i===iP&&t){ var pc=plantaCol(t); R(o,cx+pad,y+RH*0.16,ancho(t,fs,true)+fs*1.2,RH*0.68,pc[0]); T(o,cx+pad+fs*0.6,y+RH*0.5+fs*0.35,t,fs,true,pc[1]); cx+=w[i]; return; }
        T(o,der?cx+w[i]-pad:cx+pad,y+RH*0.5+fs*0.35,t,fs,i===0||i===iE,i===iE?'#17324D':r.mark[cols[i][0]]==='ed'?'#8A5A00':'#15201A',der); cx+=w[i]; });
      y+=RH; L(o,M,y,M+tw,y); }
    o.push('0.835 0.863 0.824 RG 0.7 w '+M+' '+(PH-y).toFixed(2)+' '+tw.toFixed(2)+' '+(y-TOP).toFixed(2)+' re S');
    if(p===np-1)T(o,M,y+16,'Total: '+D.n+' suertes · '+nf(D.area,2)+' ha'+(D.plantas.length?' · '+D.plantas.join(' · '):''),9.5,true,'#15201A');
    T(o,M,PH-M+6,pie,7.5,false,'#6F7B72');
    T(o,PW-M,PH-M+6,'Página '+(p+1)+' de '+np,7.5,true,'#4A574E',true);
    pags.push(o.join('\n'));
  }
  /* Armado del archivo: catálogo, páginas, 2 fuentes y un contenido por página */
  var objs=[], kids=[];
  objs[1]='<< /Type /Catalog /Pages 2 0 R >>';
  objs[3]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pags.forEach(function(c,i){ var po=5+i*2, co=po+1; kids.push(po+' 0 R');
    objs[po]='<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+co+' 0 R >>';
    objs[co]='<< /Length '+c.length+' >>\nstream\n'+c+'\nendstream'; });
  objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';
  var out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', off=[];
  for(var n=1;n<objs.length;n++){ off[n]=out.length; out+=n+' 0 obj\n'+objs[n]+'\nendobj\n'; }
  var xr=out.length; out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n';
  for(n=1;n<objs.length;n++)out+=('000000000'+off[n]).slice(-10)+' 00000 n \n';
  out+='trailer\n<< /Size '+objs.length+' /Root 1 0 R /Info << /Title (Inventario de suertes CAVI) /Producer (CañaLabores) >> >>\nstartxref\n'+xr+'\n%%EOF\n';
  var b=new Uint8Array(out.length); for(n=0;n<out.length;n++)b[n]=out.charCodeAt(n)&255;
  return new Blob([b],{type:'application/pdf'});
}
function compartirTabla(fmt,res){ /* res = informe de «Resumen y gráficos» en vez de la tabla */
  var pdf=fmt==='pdf', tipo=pdf?'application/pdf':'image/png', que=pdf?'PDF':'Imagen';
  var s0=U.solo; if(res)U.solo=''; var list=filtered(); U.solo=s0; var d=new Date(), dd=function(n){return (n<10?'0':'')+n;};
  var name=(res==='cos'?'Cosechas preliminares CAVI ':res?'Resumen inventario CAVI ':semActivo()?'Semilleros '+(U.semi==='*'?'todas las variedades':String(U.semi).replace(/[\\/:*?"<>|]/g,'-'))+' ':'Inventario CAVI ')+dd(d.getDate())+'-'+dd(d.getMonth()+1)+'-'+String(d.getFullYear()).slice(2)+(pdf?'.pdf':'.png'), blob;
  if(res&&!list.length){ toast('No hay suertes con esos filtros'); return; }
  if(res==='cos'&&!cosDatos(list).F.length){ toast('No hay cosechas preliminares con esos filtros'); return; }
  if(res==='cos'&&!cosDatos(list,true).F.length){ toast('Marque al menos una suerte en la tabla'); return; }
  try{ var RB=res?(res==='cos'?cosBloques(list):resumenBloques(list)):null, TT=res==='cos'?'Cosechas preliminares CAVI':'Resumen del inventario CAVI';
    blob=res?(pdf?rzPDF(RB,TT):dataUrlBlob(rzImagen(RB).toDataURL('image/png'))):(pdf?tablaPDF(list,semActivo()?SEMCOLS:null,semActivo()?12:null):dataUrlBlob(tablaCanvas(list,semActivo()?SEMCOLS:null).toDataURL('image/png'))); }catch(e){ console.error(e); toast('No se pudo generar '+(pdf?'el PDF':'la imagen')+': '+e.message); return; }
  var file=null; try{ file=new File([blob],name,{type:tipo}); }catch(e){}
  if(false&&file&&navigator.canShare&&navigator.share){ try{ if(navigator.canShare({files:[file]})){
    navigator.share({files:[file],title:res==='cos'?'Cosechas preliminares CAVI':res?'Resumen del inventario CAVI':'Inventario de suertes CAVI',text:filtrosTexto()}).catch(function(e){ if(!e||e.name!=='AbortError')toast('No se pudo compartir; intente de nuevo'); });
    return; } }catch(e){} }
  if(DL){ blob.arrayBuffer().then(function(buf){ return DL.save({filename:name,data:new Uint8Array(buf)}); })
    .then(function(){ toast((pdf?'PDF guardado':'Imagen guardada')+': '+name+' · adjúntelo en WhatsApp'); })
    .catch(function(e){ var c=e&&e.code; toast(c==='declined'?'Descarga cancelada':'No se pudo guardar '+(pdf?'el PDF':'la imagen')+(c?' ('+c+')':'')); }); return; }
  var url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},4000);
  toast((pdf?'PDF descargado':'Imagen descargada')+': '+name+' · adjúntelo en WhatsApp');
}
function puedeCompartirArchivos(){ return false; } /* 2026-12-12: él pidió que la acción sea siempre descargar, no enviar */

/* ================= Interfaz ================= */
var css=
'.inv{position:fixed;inset:0;z-index:60;background:var(--bg);color:var(--ink);font-family:var(--f-body);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}'+
'.inv[hidden]{display:none}'+
'.inv-head{background:var(--dhead);color:var(--dhead-ink);padding:12px 18px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}'+
'.inv-head h1{font-family:var(--f-head);font-size:22px;margin:0;line-height:1.1;flex:1 1 260px}'+
'.inv-head h1 small{display:block;font-family:var(--f-body);font-weight:400;font-size:13px;opacity:.8;margin-top:3px}'+
'.inv-red{display:block;margin-top:2px}'+
'.inv-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:transparent;color:inherit;font:700 15px var(--f-body);cursor:pointer}'+
'.inv-btn.pri{background:#3E9B4F;border-color:#3E9B4F;color:#fff}.inv-btn:disabled{opacity:.45;cursor:not-allowed}'+
'.inv-btn.lt{border-color:var(--line);background:var(--surface);color:var(--ink)}.inv-btn.lt.pri{background:var(--ok);border-color:var(--ok);color:#fff}.inv-btn.lt.bad{color:var(--bad)}'+
'.inv-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 18px;border-bottom:1px solid var(--line);background:var(--panel)}'+
'.inv-search{flex:1 1 240px;display:flex;align-items:center;gap:8px;background:var(--surface);border:1.5px solid var(--line);border-radius:10px;padding:0 12px;min-height:44px}'+
'.inv-search input{flex:1;border:0;background:transparent;font:16px var(--f-body);color:var(--ink);outline:none;min-width:0}'+
'.inv-seg{display:inline-flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}'+
'.inv-seg button{border:0;background:transparent;color:var(--ink-2);font:700 14px var(--f-body);padding:0 14px;min-height:42px;cursor:pointer}'+
'.inv-seg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink)}'+
'.inv select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:15px var(--f-body);padding:0 10px}'+
'.inv-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;padding:12px 18px}'+
'.inv-kpi{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;text-align:left;font:inherit;color:inherit;cursor:pointer}'+
'.inv-kpi b{display:block;font-family:var(--f-head);font-size:26px;line-height:1.1}.inv-kpi span{font-size:13px;color:var(--ink-3)}'+
'.inv-kpi[aria-pressed="true"]{outline:3px solid var(--brand);outline-offset:-2px}'+
'.inv-main{flex:1;overflow:auto;padding:0 18px 18px}'+
'.inv-tabs{display:flex;gap:4px;padding:8px 18px 0;background:var(--panel,var(--surface));border-bottom:1px solid var(--line)}'+
'.inv-tabs button{border:0;background:transparent;color:var(--ink-2);font:700 15px var(--f-body);padding:10px 16px;min-height:44px;border-radius:10px 10px 0 0;cursor:pointer;border-bottom:3px solid transparent}'+
'.inv-tabs button[aria-pressed="true"]{color:var(--ink);border-bottom-color:var(--brand)}'+
'/* Tabla protagonista (2026-12-12): encabezado en una línea, botones en «Más», filtros plegables, tarjetas en franja */'+
'.inv-head{padding:8px 18px;flex-wrap:nowrap;gap:12px}.inv-head h1{font-size:18px;flex:1 1 auto;min-width:0}.inv-head h1 small{display:inline;margin:0 0 0 10px;font-size:12.5px}'+
'.inv-mas{position:relative;flex:0 0 auto}.inv-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:80;background:var(--dhead);color:var(--dhead-ink);border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:6px;min-width:250px;box-shadow:0 10px 28px rgba(0,0,0,.3)}.inv-menu .inv-btn{width:100%;justify-content:flex-start}'+
'.inv-tabs{padding-top:4px}.inv-tabs button{min-height:40px;padding:8px 14px}'+
'.inv-bar{padding:8px 18px;gap:8px}.inv-bar .inv-search{flex:1 1 280px}.inv-filbtn{min-height:44px}.inv-nfil{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:11px;background:var(--brand);color:#fff;font-size:12.5px;padding:0 6px}'+
'.inv-filtros{display:flex;flex-wrap:wrap;gap:10px;align-items:center;flex-basis:100%;padding-top:4px}'+
'@media (max-width:760px){.inv .inv-bar .inv-search{flex:1 1 0;min-width:0}.inv .inv-bar .inv-filbtn{flex:0 0 auto;padding:0 12px}.inv .inv-bar .inv-dl{flex:1 1 100%}.inv .inv-head{flex-wrap:nowrap;align-items:flex-start}.inv .inv-head h1{flex:1 1 auto;font-size:17px}.inv .inv-head h1 small{display:block;margin:3px 0 0}.inv .inv-head .inv-mas .inv-btn{flex:0 0 auto}}'+
'.inv-kpis{display:flex;gap:8px;padding:8px 18px;overflow-x:auto;grid-template-columns:none}.inv-kpi{display:inline-flex;align-items:baseline;gap:6px;padding:5px 12px;border-radius:999px;white-space:nowrap;flex:0 0 auto}.inv-kpi b{display:inline;font-size:17px}.inv-kpi span{font-size:13px}.inv-kpi[aria-pressed="true"]{outline-width:2px}'+
'.inv.v-resumen .inv-seg.mov,.inv.v-resumen .inv-seg.vis,.inv.v-resumen #invOrden{display:none!important}'+
'.inv.v-resumen .inv-main{display:grid;gap:14px;align-content:start;padding-top:12px}'+
'.inv-panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px 18px;display:grid;gap:14px}'+
'.inv-panel h2{margin:0;font-family:var(--f-head);font-size:21px;line-height:1.15}.inv-panel h2 small{display:block;font:400 13.5px var(--f-body);color:var(--ink-3);margin-top:4px}'+
'.inv-panel .gr-h{font-size:clamp(22px,2.6vw,28px)}'+
'.gr-hd{display:flex;flex-wrap:wrap;gap:10px 16px;justify-content:space-between;align-items:flex-start}.gr-hd h2{flex:1 1 280px}'+
'.gr-find{margin:0;font-size:16px;line-height:1.5;max-width:80ch}'+
'.gr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}'+
'.gr-kpi{background:var(--surface);padding:12px 14px;display:grid;gap:2px;align-content:start}.gr-kpi span{font-size:13px;font-weight:700;color:var(--ink-2)}.gr-kpi b{font-family:var(--f-head);font-size:28px;line-height:1.1;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.gr-kpi small{font-size:12.5px;color:var(--ink-3)}'+
'.vr-bars{display:grid;grid-template-columns:minmax(120px,190px) minmax(0,1fr) minmax(86px,auto);gap:6px 12px;align-items:center}'+
'.vr-bars:not(.abierto) .vr-row.mas{display:none}'+
'.cos-nota{margin:12px 0 0;font-size:14px;color:var(--ink-2)}.cos-tw{overflow-x:auto;padding:0}'+
'.cos-t{width:100%;border-collapse:collapse;font-size:14px;white-space:nowrap}.cos-t th{position:sticky;top:0;background:var(--surface-2);text-align:left;font-size:12.5px;color:var(--ink-2);padding:10px 10px;border-bottom:1px solid var(--line)}'+
'.cos-t td{padding:9px 10px;border-bottom:1px solid var(--line)}.cos-t .n{text-align:right;font-variant-numeric:tabular-nums}.cos-t tbody tr{cursor:pointer}.cos-t tbody tr:hover{background:var(--surface-2)}'+
'.cos-t .cos-ck{width:34px;padding:0 4px 0 12px;cursor:pointer}.cos-t .cos-ck input{width:20px;height:20px;accent-color:var(--brand);pointer-events:none;vertical-align:middle}.cos-nsel{display:block;font-size:12px;color:var(--ink-2);font-weight:400;margin-top:2px}'+
'.cos-t tfoot td{background:var(--brand-soft);border-bottom:0}.cos-t .neg{color:var(--bad)}.cos-t .pos{color:var(--ok)}'+
'.vr-mas{grid-column:1/-1;justify-self:start;font:inherit;font-size:14px;font-weight:700;color:var(--brand);background:var(--surface-2);border:1.5px solid var(--line);border-radius:10px;padding:9px 14px;margin:2px 0 8px;cursor:pointer}.vr-mas:hover{border-color:var(--brand)}'+
'.vr-row{display:contents}.vr-row:hover .vr-tr i{filter:brightness(.92)}'+
'.vr-row[data-vrdet]>*{cursor:pointer}.vr-row[data-vrdet]:hover>*{background:var(--brand-soft)}.vr-row[data-vrdet]:focus-visible>*{outline:2px solid var(--brand)}'+
'.det-volver{margin-bottom:10px}.det-tw{overflow:auto;border:1px solid var(--line);border-radius:12px;background:var(--surface)}.det-t{width:100%;border-collapse:collapse;font-size:14px;white-space:nowrap}.det-t th{position:sticky;top:0;background:#F2F5F0;color:#4A574E;text-align:left;font-size:12.5px;padding:9px 10px;border-bottom:1.5px solid #D5DCD2}.det-t td{padding:8px 10px;border-bottom:1px solid #EDF0EB}.det-t .n{text-align:right}.det-t tbody tr{cursor:pointer}.det-t tbody tr:hover td{background:var(--brand-soft)}.det-t tfoot td{font-weight:800;background:#F2F5F0;border-bottom:0}.det-ed{display:inline-block;font-weight:800;padding:2px 9px;border-radius:7px}'+
'.vr-lb{display:grid;min-width:0}.vr-lb b{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vr-lb small{font-size:12px;color:var(--ink-3)}'+
'.vr-tr{height:26px;background:var(--surface-2);border-radius:5px;overflow:hidden}.vr-tr i{display:block;height:100%;border-radius:5px;background:color-mix(in srgb,var(--brand) 32%,var(--surface))}'+
'.vr-row.top .vr-tr i{background:var(--brand)}.vr-row.top .vr-lb b{color:var(--brand)}'+
'.vr-row.ren .vr-tr i{background:repeating-linear-gradient(135deg,var(--surface-2) 0 5px,var(--ink-3) 5px 7px)}'+
'.vr-vl{display:grid;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.vr-vl b{font-size:15px}.vr-vl small{font-size:12px;color:var(--ink-3)}'+
'.vr-cut{grid-column:1/-1;border-top:2px dashed var(--brand);margin:4px 0 6px;position:relative;height:0}.vr-cut span{position:absolute;right:0;top:-11px;background:var(--surface);color:var(--brand);font-size:12.5px;font-weight:800;padding:0 6px}'+
'.vr-lgd{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;color:var(--ink-2)}.vr-lgd span{display:inline-flex;align-items:center;gap:6px}.vr-lgd i{width:14px;height:14px;border-radius:3px;background:color-mix(in srgb,var(--brand) 32%,var(--surface))}.vr-lgd i.top{background:var(--brand)}.vr-lgd i.ren{background:repeating-linear-gradient(135deg,var(--surface-2) 0 4px,var(--ink-3) 4px 6px)}'+
'@media (max-width:760px){.inv-tabs{padding:6px 12px 0}.inv-tabs button{flex:1;padding:10px 8px;font-size:14px}.inv-panel{padding:14px 12px}.gr-kpis{grid-template-columns:1fr 1fr}.gr-kpi b{font-size:22px}.gr-kpi:last-child:nth-child(odd){grid-column:1/-1}'+
'.vr-bars{grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;grid-auto-flow:row dense}.vr-lb{grid-column:1}.vr-vl{grid-column:2}.vr-tr{grid-column:1/-1;height:18px;margin-bottom:10px}.vr-cut{margin:2px 0 14px}}'+
'.inv-tw{border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:auto;max-height:100%}'+
'.inv table{border-collapse:separate;border-spacing:0;font-size:13.5px;min-width:100%}'+
'.inv th{position:sticky;top:0;z-index:2;background:var(--surface-2);text-align:left;font-weight:700;padding:9px 10px;border-bottom:1.5px solid var(--line);white-space:nowrap;font-size:12.5px;color:var(--ink-2)}'+
'.inv td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}'+
'.inv td.n,.inv th.n{text-align:right;font-variant-numeric:tabular-nums}'+
'.inv tbody tr{cursor:pointer}.inv tbody tr:hover td{background:var(--brand-soft)}'+
'.inv td.ed{background:var(--warn-bg);font-weight:700}.inv td.cs{background:var(--ok-bg);font-weight:700}'+
'.inv .sticky1{position:sticky;left:0;z-index:1;background:var(--surface)}.inv th.sticky1{z-index:3;background:var(--surface-2)}'+
'.inv-tw.mt .sticky1{min-width:64px;max-width:110px;white-space:normal}.inv-tw.mt td.sticky1 b{display:block}.inv-tw.mt td.sticky1 .tag{display:inline-block;margin-top:3px}'+
'.inv .tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;margin-right:4px}'+
'.inv .t-cos{background:var(--ok-bg);color:var(--ok)}.inv .t-ed{background:var(--warn-bg);color:var(--warn)}.inv .t-ren{background:var(--na-bg);color:var(--na)}'+
'.inv .neg{color:var(--bad);font-weight:700}.inv .pos{color:var(--ok);font-weight:700}'+
'.inv-cards{display:none}'+
'.inv-dl{display:flex;gap:8px}.inv-dl .inv-btn{justify-content:center}'+'@media (max-width:760px){.inv-dl{flex:1 1 100%}.inv-dl .inv-btn{flex:1 1 0;min-width:0}}'+
'.inv-edad{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.inv-edad .lb{font-weight:700;font-size:14px;color:var(--ink-2)}.inv-edad input{width:78px;min-height:44px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:15px var(--f-body);padding:0 10px}'+
'@media (max-width:760px){.inv-edad{flex:1 1 100%}.inv-edad input{flex:1;width:auto;min-width:0}.inv-edad select{flex:1 1 100%}.inv-edad .lb{flex:1 1 100%}}'+
'@media (min-width:761px){.inv.e-tarjetas .inv-tw,.inv.e-tarjetas .inv-seg.vis{display:none}.inv.e-tarjetas .inv-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}}'+
'.inv-drawer{position:fixed;top:0;right:0;bottom:0;width:min(520px,100%);background:var(--surface);z-index:70;box-shadow:-8px 0 30px rgba(0,0,0,.25);display:flex;flex-direction:column}'+
'.inv-drawer[hidden]{display:none}'+
'.inv-dh{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;gap:10px;align-items:flex-start}'+
'.inv-dh h2{margin:0;font-family:var(--f-head);font-size:24px;flex:1}.inv-dh h2 small{display:block;font:14px var(--f-body);color:var(--ink-3);margin-top:2px}'+
'.inv-x{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);cursor:pointer;font-size:22px}'+
'.inv-velo{position:fixed;inset:0;z-index:69;background:rgba(18,28,22,.38)}.inv-dh{flex-wrap:wrap;padding-top:calc(12px + env(safe-area-inset-top,0px))}.inv-dtop{flex:1 1 100%;display:flex;gap:10px;align-items:center}.inv-back{flex:1;justify-content:flex-start;min-height:46px;font-size:16px;font-weight:800;color:var(--brand);border-color:var(--brand)}.inv-back2{width:100%;justify-content:center;min-height:48px;font-size:16px;font-weight:800;color:var(--brand);border-color:var(--brand)}'+
'.inv-db{flex:1;overflow:auto;padding:14px 16px 24px;display:grid;gap:14px;align-content:start}'+
'.inv-box{border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;gap:12px;background:var(--panel)}'+
'.inv-box h3{margin:0;font-family:var(--f-head);font-size:19px;display:flex;align-items:center;gap:8px}'+
'.inv-f{display:grid;gap:4px}.inv-f label{font-weight:700;font-size:14px}.inv-f .hint{font-size:12.5px;color:var(--ink-3)}'+
'.inv-f input{min-height:48px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:18px var(--f-body);background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box}'+
'.inv-f input:focus{outline:3px solid var(--brand);outline-offset:0}'+
'.inv-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}'+
'.inv-res{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.inv-res div{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px;text-align:center}'+
'.inv-res b{display:block;font-family:var(--f-head);font-size:20px}.inv-res span{font-size:12px;color:var(--ink-3)}'+
'.inv-chk{display:flex;gap:10px;align-items:center;font-size:15px;min-height:40px}.inv-chk input{width:24px;height:24px}'+
'.inv-row{display:flex;gap:8px;flex-wrap:wrap}'+
'.inv-ed{display:grid;grid-template-columns:1fr auto;gap:6px 8px;align-items:end;padding:8px 0;border-bottom:1px dashed var(--line)}.inv-ed:last-child{border-bottom:0}'+
'.inv-ed .osa{font-size:12.5px;color:var(--ink-3)}.inv-ed .osa b{color:var(--warn)}'+
'.inv-all{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13.5px}.inv-all dt{color:var(--ink-3)}.inv-all dd{margin:0;font-weight:700;word-break:break-word}'+
'.inv-val{display:grid;gap:8px}.inv-val-it{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center}.inv-val-it b{font-family:var(--f-head);font-size:16px}.inv-val-it small{display:block;color:var(--ink-3);font-size:13px}.inv-val-cmp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px;grid-column:1/-1}.inv-val-cmp div{background:var(--surface-2);border-radius:8px;padding:6px 8px;font-size:14px}.inv-val-cmp div.sel{background:var(--brand-soft);outline:2px solid var(--brand)}.inv-val-cmp span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-3);font-weight:700}.inv-val-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.inv-val-it.osa{border-left:4px solid var(--ok)}.inv-val-it.man{border-left:4px solid var(--warn)}@media (max-width:560px){.inv-val-it{grid-template-columns:1fr}.inv-val-cmp{grid-template-columns:repeat(2,minmax(0,1fr))}}'+
'.inv-modal{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}.inv-modal[hidden]{display:none}'+
'.inv-mc{background:var(--surface);color:var(--ink);border-radius:16px;max-width:640px;width:100%;max-height:90vh;overflow:auto;padding:20px;display:grid;gap:12px}'+
'.inv-mc h2{margin:0;font-family:var(--f-head);font-size:24px}.inv-mc ul{margin:0;padding-left:20px;display:grid;gap:6px}'+
'.inv-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--surface);padding:12px 18px;border-radius:12px;font-weight:700;z-index:90;max-width:90vw}'+
'.inv-empty{padding:40px;text-align:center;color:var(--ink-3)}'+
'.prod{gap:12px}.prod-h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;justify-content:space-between}.prod-src{font-size:12px;color:var(--ink-3)}'+
'.prod-frase{margin:0;font-size:15px;line-height:1.45}.prod-alert{color:var(--bad);font-weight:700}.prod-empty{margin:0;color:var(--ink-3)}'+
'.prod-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.prod-kpis div{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:grid;gap:1px}'+
'.prod-kpis span{font-size:12px;color:var(--ink-3)}.prod-kpis b{font-family:var(--f-head);font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums}.prod-kpis b small{font:600 12px var(--f-body);color:var(--ink-3)}.prod-kpis small{font-size:12px;color:var(--ink-2)}'+
'.prod-seg{display:inline-flex;justify-self:start;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}.prod-seg button{border:0;background:transparent;color:var(--ink-2);font:700 14px var(--f-body);padding:0 16px;min-height:40px;cursor:pointer}.prod-seg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink)}'+
'.prod-ch{width:100%;height:auto;display:block;background:var(--surface);border:1px solid var(--line);border-radius:12px}'+
'.prod-ch .gl{stroke:var(--line);stroke-width:1}.prod-ch .ax{fill:var(--ink-3);font:11px var(--f-body)}.prod-ch .axs{fill:var(--ink);font-weight:700}.prod-ch .cn{font-size:9.5px}.prod-ch .bv{fill:var(--ink-2);font:700 10.5px var(--f-body);paint-order:stroke;stroke:var(--surface);stroke-width:3px}'+
'.prod-ch .bar{fill:var(--na);opacity:.45;transition:opacity .15s}.prod-ch .bar.act{fill:var(--brand);opacity:.85}.prod-ch .bar.nuevo{fill:var(--ok);opacity:.9}.prod-ch .bar.sel{opacity:1;stroke:var(--ink);stroke-width:1.5}'+
'.prod-ch .bg{cursor:pointer;outline:none}.prod-ch .bg:hover .bar,.prod-ch .bg:focus .bar{opacity:1}.prod-ch .hit{fill:transparent}'+
'.prod-ch .avg{fill:none;stroke:var(--warn);stroke-width:2;stroke-linejoin:round}.prod-ch .avgp{fill:var(--warn)}.prod-ch .ppto{stroke:var(--bad);stroke-width:1.5;stroke-dasharray:5 4}.prod-ch .ppto-t{fill:var(--bad);font:700 10.5px var(--f-body);paint-order:stroke;stroke:var(--surface);stroke-width:3.5px}'+
'.prod-ch .ren{stroke:var(--ink-3);stroke-width:1;stroke-dasharray:2 3}.prod-ch .ren-t{fill:var(--ink-3);font:10px var(--f-body)}'+
'.prod-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--ink-2)}.prod-leg i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-1px}'+
'.lg-act{background:var(--brand)}.lg-old{background:var(--na);opacity:.5}.lg-avg{background:var(--warn);height:3px!important;vertical-align:3px!important}.lg-ppto{border-top:2px dashed var(--bad);height:0!important;vertical-align:4px!important}.lg-new{background:var(--ok)}'+
'.prod-det{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:6px}.prod-det p{margin:0;font-size:13px;color:var(--ink-3)}'+
'.prod-dg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.prod-dg span{display:grid;font-family:var(--f-head);font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}.prod-dg small{font:12px var(--f-body);color:var(--ink-3)}.prod-dg em{font-style:normal}'+
'.prod-tab summary{cursor:pointer;font-weight:700;font-size:14px}.prod-tab table{font-size:13px}'+
'.spk{vertical-align:middle;overflow:visible}.spk polyline{fill:none;stroke:var(--ink-3);stroke-width:1.6;stroke-linejoin:round}.spk circle{fill:var(--ink-3)}.spk.up circle{fill:var(--ok)}.spk.down circle{fill:var(--bad)}'+
'.spk-n{font:700 12px var(--f-body);margin-left:4px;font-variant-numeric:tabular-nums;color:var(--ink-2)}.spk-td{white-space:nowrap}.spk-card{display:flex;align-items:center;gap:6px}'+
'@media (max-width:420px){.prod-dg{grid-template-columns:repeat(2,minmax(0,1fr))}}'+
'.inv-prog{height:10px;background:var(--surface-2);border-radius:99px;overflow:hidden}.inv-prog i{display:block;height:100%;background:var(--ok);transition:width .2s}'+
'.cos-ti{border:1.5px solid var(--line);border-radius:10px;padding:8px 12px 10px;margin:0;display:grid;gap:2px}.cos-ti legend{font-weight:700;font-size:15px;padding:0 4px}.cos-ti label{display:flex;gap:10px;align-items:center;min-height:46px;font-size:16px;cursor:pointer}.cos-ti input{width:22px;height:22px;flex:none;accent-color:var(--brand)}.cos-st{margin:0;font-size:15px}.cos-st b{color:var(--ok)}#cMas[hidden]{display:none}'+
'.cos-g{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:end}.cos-er{margin:0;background:#FBE3E0;color:#8E1F17;border-radius:10px;padding:10px 12px;font-weight:700;font-size:15px}.cos-er[hidden]{display:none}.cos-ini{margin-bottom:12px}.cos-ini p{margin:0;font-size:14px;color:var(--ink-2)}.cos-ini button{display:flex;gap:4px 14px;flex-wrap:wrap;align-items:baseline;width:100%;min-height:46px;text-align:left;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);padding:10px 0;font:16px var(--f-body);cursor:pointer}.cos-ini button span{flex:1 1 220px;color:var(--ink-2)}.cos-ini .f{color:#8A5A00}'+
'.inv-ro{margin:0;background:var(--brand-soft);color:var(--brand);border-radius:10px;padding:10px 12px;font-weight:700;font-size:14px}'+
'.inv-log{font-size:13px;display:grid;gap:6px}.inv-log div{border-left:3px solid var(--line);padding-left:8px}'+
'@media (max-width:760px){.inv{display:block;overflow-y:auto}.inv-main{overflow:visible}.inv-tw{display:none}.inv-cards{display:grid;gap:10px}.inv-head{padding:10px 12px}.inv-head h1{flex-basis:100%;font-size:20px}.inv-head h1 small{font-size:12px}.inv-head .inv-btn{flex:1 1 auto;justify-content:center;font-size:14px;padding:0 10px}.inv-bar,.inv-kpis{padding:10px 12px}.inv-bar select{flex:1}.inv-seg.vis{display:none}.inv-kpis{grid-template-columns:1fr 1fr}.inv-kpi b{font-size:22px}.inv-main{padding:0 12px 16px}.inv-res{grid-template-columns:1fr 1fr}}'+
'@media (max-width:760px){.inv-seg.mov{display:inline-flex;flex:1 1 100%}.inv-seg.mov button{flex:1}.inv.m-tabla .inv-tw{display:block;max-height:calc(100vh - 110px)}.inv.m-tabla .inv-cards{display:none}.inv.m-tabla .inv-seg.vis{display:inline-flex;flex:1 1 100%}.inv.m-tabla .inv-seg.vis button{flex:1}.inv.m-tabla table{font-size:12.5px}.inv.m-tabla th{padding:7px 8px;font-size:11.5px}.inv.m-tabla td{padding:7px 8px}.inv-tw.mt .sticky1{min-width:64px;max-width:96px;white-space:normal;box-shadow:2px 0 4px rgba(0,0,0,.08)}.inv-tw.mt td.sticky1 b{display:block;font-size:12.5px;font-weight:600;line-height:1.25}.inv-tw.mt td.sticky1 .tag{font-size:10px;padding:1px 6px;margin-top:3px}}'+
/* Una sola barra de desplazamiento (él, 2026-12-15): lo de arriba queda quieto y solo se mueve la tabla, que llena el resto de la pantalla */
'@media (min-width:761px){.inv:not(.e-tarjetas):not(.v-resumen) .inv-main{overflow:hidden;display:flex;flex-direction:column;padding-bottom:10px}.inv:not(.e-tarjetas):not(.v-resumen) .inv-tw{flex:1 1 auto;min-height:0;max-height:none}.inv:not(.e-tarjetas):not(.v-resumen) .inv-main>p{flex:none}}'+
'@media (max-width:760px){.inv.m-tabla:not(.v-resumen){display:flex;overflow:hidden}.inv.m-tabla:not(.v-resumen) .inv-main{overflow:hidden;display:flex;flex-direction:column;padding-bottom:8px}.inv.m-tabla:not(.v-resumen) .inv-tw{flex:1 1 auto;min-height:0;max-height:none}.inv.m-tabla:not(.v-resumen) .inv-main>p{display:none}.inv.m-tabla .inv-filtros{max-height:30vh;overflow:auto}.inv.m-tabla:not(.v-resumen) .inv-tw{min-height:180px}}'+
'.inv-semi.on{background:#E1F5EE;border-color:#3B6D11;color:#27500A}.inv-semi-bar{flex:none;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 18px 0;padding:10px 14px;border-radius:12px;background:#E1F5EE;border:1px solid #A8D5BF;color:#085041}.inv-semi-bar>span{flex:1 1 280px;font-size:15px}.inv-semi-bar small{display:block;font-size:12.5px;color:#2F6B55;margin-top:2px}.sem-mz{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#FAEEDA;color:#633806;font-size:11px;font-weight:800;vertical-align:middle}.sem-chips{display:flex;flex-wrap:wrap;gap:6px;max-height:190px;overflow:auto}.sem-chip{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:6px 11px;font:inherit;font-size:14px;cursor:pointer;color:inherit}.sem-chip b{color:#3B6D11;margin-left:2px}.sem-chip:hover{background:#E1F5EE}#invSemV{width:100%;min-height:46px;font:inherit;font-size:17px;padding:0 12px;border:1.5px solid var(--line);border-radius:10px;box-sizing:border-box;background:var(--surface);color:inherit}'+
'@media (max-width:760px){.inv .inv-bar .inv-semi{flex:1 1 100%;justify-content:center}.inv-semi-bar{margin:6px 12px 0;padding:8px 10px}.inv-semi-bar>span{flex-basis:100%;font-size:14px}.inv-semi-bar small{display:none}.inv-semi-bar .inv-btn{flex:1 1 40%;justify-content:center;min-height:40px}}'+
'.inv-card{border:1px solid var(--line);border-radius:12px;background:var(--surface);padding:12px;text-align:left;font:inherit;color:inherit;display:grid;gap:4px;cursor:pointer}'+
'.inv-card .t{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:17px}.inv-card .m{font-size:13.5px;color:var(--ink-2)}'+
'/* Diseño 2026-12-12: tabla y tarjetas al estilo del reporte de Riegos */'+
'.pc{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12.5px;font-weight:700;line-height:1.5;white-space:nowrap}.pc-r{background:#E6F1FB;color:#0C447C}.pc-t{background:#E1F5EE;color:#085041}.pc-o{background:#F1EFE8;color:#444441}'+
'.inv-tw.mt th{background:#F2F5F0;color:#4A574E;border-bottom:1.5px solid #D5DCD2}.inv-tw.mt td{border-bottom-color:#EDF0EB}.inv-tw.mt td.edc{font-weight:800;color:#17324D}'+
'.inv-card.nv{border-left:5px solid var(--eb,#888780);gap:5px}.inv-card.nv .t{align-items:center}.inv-card.nv .ed{font-size:14px;font-weight:800;padding:3px 10px;border-radius:8px;white-space:nowrap}.inv-card.nv .sub{font-size:13.5px;color:var(--ink-2)}.inv-card.nv .ch{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:13px;color:var(--ink-3)}.inv-card.nv .ch b{color:var(--ink)}';
var styleEl=document.createElement('style'); styleEl.textContent=css; document.head.appendChild(styleEl);

var root=document.createElement('div'); root.className='inv'; root.hidden=true; root.setAttribute('role','dialog'); root.setAttribute('aria-label','Inventario de suertes');
document.body.appendChild(root);
try{ var FILAB0=localStorage.getItem('canalabores-inv-filtros')==='1'; }catch(e){ var FILAB0=false; }
var U={filAb:FILAB0,tab:(function(){try{return localStorage.getItem("canalabores-inv-pestana")||"lista";}catch(e){return "lista";}})(),gunit:(function(){try{return localStorage.getItem("canalabores-inv-gunit")||"pct";}catch(e){return "pct";}})(),gunitC:(function(){try{return localStorage.getItem("canalabores-inv-gunitC")||"pct";}catch(e){return "pct";}})(),met:'tch',indSel:null,zona:'norte',hda:'',q:'',edMin:'',edMax:'',orden:'final',vista:'clave',movil:(function(){try{return localStorage.getItem("canalabores-inv-vistamovil")||"tarjetas";}catch(e){return "tarjetas";}})(),pc:(function(){try{return localStorage.getItem("canalabores-inv-vistapc")||"tabla";}catch(e){return "tabla";}})(),solo:'',sel:null,modal:null,toast:null};
var filePdf=document.createElement('input'); filePdf.type='file'; filePdf.accept='.pdf,application/pdf'; filePdf.hidden=true; document.body.appendChild(filePdf);
var file=document.createElement('input'); file.type='file'; file.accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; file.hidden=true; document.body.appendChild(file);

var SHOW=[['_hist','TCH histórico'],['Hda','Hacienda'],['Sector','Sector'],['Lote','Lote'],['Suerte Ing.','Suerte'],['Area','Área'],['Variedad','Variedad'],['Numero Cortes','Cortes'],['Fecha Ult. Cosecha','Últ. cosecha'],['Edad a fecha reporte','Edad (m)'],['TCH ant.','TCH ant.'],['Toneladas Totales','Toneladas'],['Ton/Ha','Ton/Ha'],['Presupuesto','Ppto'],['Variación','Variación'],['Fecha Último Ingreso','F. ingreso'],['Edad Meses','Edad cos. (m)'],['TCHM','TCHM'],['PPTO 2027','PPTO 2027']];
/* Número de cortes vacío = suerte en plantilla (aún sin cortes) */
function corteTxt(v){ var n=num(v); return (v==null||String(v).trim()===''||isNaN(n))?'Plantilla':String(v); }
function corteFrase(v){ return isNaN(num(v))?'plantilla':'corte '+v; }
function fmtCell(h,v){
  if(h==='Numero Cortes'&&(v==null||String(v).trim()===''))return 'Plantilla';
  if(v===''||v==null)return '';
  var c=COLS[CI[h]]; if(!c)return esc(v);
  if(h==='Hda')return esc(hdaCorta(v));
  if(h==='Variación')return '<span class="'+(v<0?'neg':'pos')+'">'+(v>0?'+':'')+nf(v*100,1)+'%</span>';
  if(c[1].indexOf('yy')>=0)return typeof v==='number'?fdate(v):esc(v);
  if(typeof v==='string'&&v.charAt(0)==='='){var n=num(v);return isNaN(n)?esc(v):nf(n,2)+' <small title="'+esc(v)+'">ƒ</small>';}
  if(typeof v==='number'){ if(c[1]==='0')return nf(v,0); if(c[1]==='0.0')return nf(v,1); if(/0\.00/.test(c[1]))return nf(v,2); if(c[1]==='#,##0')return nf(v,0); return Math.abs(v-Math.round(v))<1e-9?String(v):nf(v,2); }
  return esc(v);
}
/* Filtro por rango de edad (meses, admite coma) y orden por Edad a fecha reporte. */
function numEd(x){ x=String(x==null?'':x).trim().replace(',','.'); return x===''?NaN:parseFloat(x); }
/* Con cualquier filtro puesto, la tabla va por edad a fecha reporte de mayor a menor (él, 2026-12-12), salvo que se elija otro orden a mano */
function hayFiltro(){ return U.zona!=='norte'||!!U.hda||!!U.tec||U.edMin!==''||U.edMax!==''||!!String(U.q||'').trim()||!!U.solo; }
function ordenEf(){ if(semActivo())return 'edDesc'; return U.ordenToc?U.orden:(hayFiltro()?'edDesc':'final'); }
/* Semilleros disponibles (él, 2026-12-15): suertes con 6 a 10 meses de «Edad a fecha reporte», de Plantilla a 3 cortes
   y de la variedad buscada aunque venga compuesta (CC 16-3205/CC 05-430). Siempre en Zona Norte y Sur; lo ven todos (solo consulta). */
function varCod(s){ return String(s==null?'':s).toUpperCase().replace(/[^A-Z0-9]/g,''); }
function varPartes(v){ return String(v==null?'':v).split(/[\/+,;]|\s+Y\s+/i).map(function(p){return p.trim();}).filter(Boolean); }
function varCoincide(v,q){ var c=varCod(q); if(!c)return false; return varPartes(v).some(function(p){ var pc=varCod(p); if(pc===c)return true; return pc.length>c.length&&pc.slice(-c.length)===c&&/^[A-Z]+$/.test(pc.slice(0,pc.length-c.length)); }); }
function esSemillero(r){ if(!enAlcance(r)||esRenov(r.v['Variedad']))return false; var e=r.v['Edad a fecha reporte']; if(typeof e!=='number')return false; e=Math.round(e*10)/10; return e>=6&&e<=10&&cortesN(r)<=3; }
function semilleros(q){ return ROWS.filter(function(r){ return esSemillero(r)&&(q==='*'||varCoincide(r.v['Variedad'],q)); }).sort(function(a,b){ return b.v['Edad a fecha reporte']-a.v['Edad a fecha reporte']; }); }
function semVariedades(){ var m={};
  ROWS.forEach(function(r){ if(!enAlcance(r)||esRenov(r.v['Variedad']))return; varPartes(r.v['Variedad']).forEach(function(p){ var c=varCod(p); if(c&&!m[c])m[c]={n:p,s:0}; }); });
  ROWS.forEach(function(r){ if(!esSemillero(r))return; var vis={}; varPartes(r.v['Variedad']).forEach(function(p){ var c=varCod(p); if(m[c]&&!vis[c]){vis[c]=1;m[c].s++;} }); });
  return Object.keys(m).map(function(c){return m[c];}).sort(function(a,b){return b.s-a.s||a.n.localeCompare(b.n);}); }
/* Informe de semilleros: menos columnas y letra más grande (él, 2026-12-15: «se ve muy pequeño») */
var SEMCOLS=[['Lote','Lote'],['Suerte Ing.','Suerte'],['Hda','Hacienda'],['Sector','Sector'],['Variedad','Variedad'],['Numero Cortes','Cortes'],['Area','Área (ha)'],['Z. Agro','Z. Agro'],['Planta Cosecha','Planta cosecha'],['Edad a fecha reporte','Edad (meses)']];
function semActivo(){ return !!U.semi&&(!U.tab||U.tab==='lista'); }
function semNombre(){ return U.semi==='*'?'todas las variedades':U.semi; }
function mezclaHTML(v){ return varPartes(v).length>1?' <span class="sem-mz">mezcla</span>':''; }
function semBarHTML(list){ var a=list.reduce(function(s,r){var n=num(r.v['Area']);return s+(isNaN(n)?0:n);},0), mz=list.filter(function(r){return varPartes(r.v['Variedad']).length>1;}).length;
  return '<div class="inv-semi-bar" role="status"><span>Semilleros de <b>'+esc(semNombre())+'</b>: <b>'+list.length+'</b> '+(list.length===1?'suerte':'suertes')+' · <b>'+nf(a,2)+' ha</b>'+(mz?' · '+mz+' en mezcla':'')+
    '<small>6 a 10 meses de edad a fecha reporte · Plantilla a 3 cortes · Zona Norte y Sur · de mayor a menor edad</small></span>'+
    '<button class="inv-btn pri wa" data-ia="compartirTabla" data-fmt="png" title="Imagen de los semilleros para enviar">'+ic('img')+'Descargar imagen</button><button class="inv-btn pri wa" data-ia="compartirTabla" data-fmt="pdf" title="PDF de los semilleros para leer o imprimir">'+ic('pdf')+'Descargar PDF</button><button class="inv-btn lt" data-ia="semillero">Cambiar variedad</button><button class="inv-btn lt" data-ia="semQuitar">Quitar</button></div>'; }
function semModalHTML(m){ var VS=semVariedades(), conS=VS.filter(function(x){return x.s;});
  return '<div class="inv-modal"><div class="inv-mc"><h2>Semilleros disponibles</h2>'+
    '<p style="margin:0">Suertes de <b>6 a 10 meses</b> (edad a fecha reporte), de <b>Plantilla a 3 cortes</b>, en Zona Norte y Sur. ¿Qué variedad busca?</p>'+
    '<input id="invSemV" type="text" list="invSemL" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="search" placeholder="Ej.: CC 05-430" value="'+esc(m.v||'')+'" aria-label="Variedad que busca">'+
    '<datalist id="invSemL">'+VS.map(function(x){return '<option value="'+esc(x.n)+'">';}).join('')+'</datalist>'+
    (m.err?'<p style="color:var(--bad);font-weight:700;margin:0">'+esc(m.err)+'</p>':'')+
    (conS.length?'<p style="margin:0;color:var(--ink-3);font-size:14px">Variedades con semilleros hoy (número de suertes). Toque una:</p><div class="sem-chips">'+conS.map(function(x){return '<button type="button" class="sem-chip" data-ia="semElegir" data-v="'+esc(x.n)+'">'+esc(x.n)+' <b>'+x.s+'</b></button>';}).join('')+'</div>':'<p style="margin:0">Hoy no hay suertes que cumplan la edad y los cortes.</p>')+
    '<div class="inv-row"><button class="inv-btn lt" data-ia="cerrarModal">Cancelar</button><button class="inv-btn lt" data-ia="semTodas">Todas las variedades</button><button class="inv-btn lt pri" data-ia="semBuscar" style="flex:1">'+ic('busca')+'Buscar</button></div></div></div>'; }
function filtered(){
  if(semActivo())return semilleros(U.semi);
  var w=norm(U.q).split(/\s+/).filter(Boolean);
  var list=finalOrder().filter(function(r){
    if(!enAlcance(r))return false;
    if(U.zona==='norte'&&!r.norte)return false; if(U.zona==='sur'&&r.norte)return false;
    if(U.hda&&r.v['Hda']!==U.hda)return false;
    if(U.tec&&tecR(r)!==U.tec)return false;
    if(U.solo==='cos'&&!r.cos)return false; if(U.solo==='ed'&&!r.ed)return false;
    if(U.solo==='p27'&&r.v['PPTO 2027']!=null&&r.v['PPTO 2027']!=='')return false;
    if(w.length){var t=norm([r.v['Hda'],r.v['Sector'],r.v['Lote'],r.v['Suerte Ing.'],String(r.v['Suerte Ing.']).replace('-',''),r.v['Variedad'],r.v['Z. Agro'],r.v['Mayordomía'],r.v['Pluviometro']].join(' | ')); if(!w.every(function(x){return t.indexOf(x)>=0;}))return false;}
    return true;
  });
  var lo=numEd(U.edMin), hi=numEd(U.edMax);
  if(!isNaN(lo)||!isNaN(hi))list=list.filter(function(r){ var e=r.v['Edad a fecha reporte']; if(typeof e!=='number')return false; e=Math.round(e*10)/10; return (isNaN(lo)||e>=lo)&&(isNaN(hi)||e<=hi); });
  var OE=ordenEf(); if(OE!=='final'){ var s=OE==='edAsc'?1:-1; list=list.slice().sort(function(a,b){ var ea=a.v['Edad a fecha reporte'], eb=b.v['Edad a fecha reporte'], na=typeof ea!=='number', nb=typeof eb!=='number'; if(na||nb)return na-nb; return s*(ea-eb); }); }
  return list;
}
function kpis(list){
  var base=ROWS.filter(function(r){return enAlcance(r)&&((U.zona==='todas')||(U.zona==='norte'?r.norte:!r.norte));});
  var area=list.reduce(function(s,r){var a=num(r.v['Area']);return s+(isNaN(a)?0:a);},0);
  var nc=base.filter(function(r){return r.cos;}).length, ne=base.filter(function(r){return r.ed;}).length;
  var np=base.filter(function(r){return r.v['PPTO 2027']==null||r.v['PPTO 2027']==='';}).length;
  return '<div class="inv-kpis">'+
    '<button class="inv-kpi" data-solo="" aria-pressed="'+(U.solo==='')+'"><b>'+list.length+'</b><span>suertes · '+nf(area,2)+' ha</span></button>'+
    '<button class="inv-kpi" data-solo="cos" aria-pressed="'+(U.solo==='cos')+'"><b>'+nc+'</b><span>'+(nc===1?'cosecha digitada':'cosechas digitadas')+', aún no en el OSA</span></button>'+
    '<button class="inv-kpi" data-solo="ed" aria-pressed="'+(U.solo==='ed')+'"><b>'+ne+'</b><span>'+(ne===1?'suerte':'suertes')+' con correcciones</span></button>'+
    '<button class="inv-kpi" data-solo="p27" aria-pressed="'+(U.solo==='p27')+'"><b>'+np+'</b><span>sin PPTO 2027</span></button>'+
    (areasCampo().length?'<button class="inv-kpi" data-ia="areasCampo"><b>'+areasCampo().length+'</b><span>áreas de campo por pasar a la oficina</span></button>':'')+
  '</div>';
}
function tdClass(r,h){ if(r.mark[h]==='ed')return 'ed'; if(r.mark[h]==='cos')return 'cs'; if(r.cos&&(h==='Toneladas Totales'||h==='Presupuesto'||h==='Fecha Último Ingreso'))return 'cs'; return ''; }
function isNumCol(h){var c=COLS[CI[h]];return c&&c[1]!=='General'&&c[1]!=='@'&&c[1].indexOf('yy')<0;}
/* Tabla del celular: columnas del Final en Excel sin Hda (Lote fijo a la izquierda). */
var MOVCOLS=[['Sector','Sector'],['Suerte Ing.','Suerte Ing.'],['Area','Area'],['Z. Agro','Z. Agro'],['Variedad','Variedad'],['Fecha Siembra','Fecha Siembra'],['Numero Cortes','Numero Cortes'],['Fecha Ult. Cosecha','Fecha Ult. Cosecha'],['Edad Cos. Anterior','Edad Cos. Anterior'],['TCH ant.','TCH ant.'],['TCHM2','TCHM ant.'],['Rdto.','Rdto. ant.'],['Planta Cosecha','Planta cosecha'],['Edad a fecha reporte','Edad a fecha reporte'],['Semanas Madurante','Semanas Madurante']];
var MOVNUM={'Edad Cos. Anterior':1,'TCH ant.':1,'TCHM2':1,'Rdto.':1};
function numMov(h){ return isNumCol(h)||!!MOVNUM[h]; }
/* Planta de cosecha y color de la edad (diseño 2026-12-12) */
function plantaCol(v){ var s=norm(String(v==null?'':v)); return /riopaila/.test(s)?['#E6F1FB','#0C447C','r']:/trebol/.test(s)?['#E1F5EE','#085041','t']:['#F1EFE8','#444441','o']; }
function plantaHTML(v){ var t=String(v==null?'':v).trim(); if(!t)return ''; return '<span class="pc pc-'+plantaCol(t)[2]+'">'+esc(t)+'</span>'; }
function edadCol(e,ren){ if(ren||typeof e!=='number')return ['#888780','#F1EFE8','#444441']; return e>=14?['#7A2E2E','#FCEBEB','#791F1F']:e>=12?['#B5651D','#FAEEDA','#633806']:e>=10?['#3B6D11','#EAF3DE','#27500A']:['#888780','#F1EFE8','#444441']; }
/* Color de la edad en pantalla (diseño 25-dic-2026); la imagen y el PDF siguen con edadCol */
function edClase(e,ren){ return ren||typeof e!=='number'?'e0':e>=14?'e4':e>=12?'e3':e>=10?'e2':'e1'; }
function edHTML(r,suf){ var e=r.v['Edad a fecha reporte'], t=fmtMov('Edad a fecha reporte',e); return t===''?raya(''):'<span class="ed-c '+edClase(e,esRenov(r.v['Variedad']))+'">'+t+(suf||'')+'</span>'; }
function raya(t){ return t===''||t==null?'<span class="mu">—</span>':t; }
function esPlantilla(r){ return isNaN(num(r.v['Numero Cortes'])); }
/* «Siembra o corte» (él, 25-dic-2026): siembra en plantillas, último corte en socas y en renovación, el corte digitado en las recién cosechadas */
function siembraCorte(r){ var co=ST.cosechas[r.k];
  if(r.cos&&co&&typeof co.fecha==='number')return {v:co.fecha,h:'cos',cl:'cs',n:'Último corte'};
  if(esPlantilla(r)&&!esRenov(r.v['Variedad'])&&typeof r.v['Fecha Siembra']==='number')return {v:r.v['Fecha Siembra'],h:'Fecha Siembra',cl:tdClass(r,'Fecha Siembra'),n:'Siembra'};
  return {v:r.v['Fecha Ult. Cosecha'],h:'Fecha Ult. Cosecha',cl:tdClass(r,'Fecha Ult. Cosecha'),n:'Último corte'}; }
/* Recién cosechada y el OSA aún trae el corte de antes: se aclara de cuándo son los datos de «Cosecha anterior» */
function mesAnterior(r){ var co=ST.cosechas[r.k], f=r.v['Fecha Ult. Cosecha']; if(!r.cos||!co||typeof f!=='number'||osaYaTrae({'Fecha Ult. Cosecha':f},co))return ''; var d=sd(f); return MES3[d.getUTCMonth()]+' '+d.getUTCFullYear(); }
function etiquetas(r){ return (r.cos?'<span class="tag t-cos">Cosechada</span>':r.ini?'<span class="tag t-ini">Iniciada</span>':'')+(r.ed?'<span class="tag t-ed">Corregida</span>':'')+(esRenov(r.v['Variedad'])?'<span class="tag t-ren">Renovación</span>':''); }
function subLote(r){ return [r.v['Suerte Ing.'],r.v['Sector']||hdaCorta(r.v['Hda'])].filter(Boolean).map(esc).join(' · '); }
function esMovil(){ try{ return window.matchMedia('(max-width:760px)').matches; }catch(e){ return false; } }
if(window.matchMedia){ try{ window.matchMedia('(max-width:760px)').addEventListener('change',function(){ if(typeof render==='function')render(); }); }catch(e){} }
function fmtMov(h,v){
  if(h==='Planta Cosecha')return plantaHTML(v);
  if(h==='Variedad'&&semActivo()&&varPartes(v).length>1)return esc(v)+mezclaHTML(v);
  if((h==='Fecha Siembra'||h==='Fecha Ult. Cosecha')&&typeof v==='number'){ var d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5); return d.getUTCFullYear()+'/'+(d.getUTCMonth()+1)+'/'+d.getUTCDate(); }
  var n=num(v); if(v===''||v==null||isNaN(n)||typeof v==='string'&&v.charAt(0)==='=')return fmtCell(h,v);
  if(h==='Edad Cos. Anterior')return nf(n,1).replace(/,0$/,'');
  if(h==='Edad a fecha reporte'||h==='Semanas Madurante')return nf(n,1);
  if(h==='TCH ant.')return nf(n,0);
  if(h==='TCHM2'||h==='Rdto.'||h==='Area')return nf(n,2);
  return fmtCell(h,v);
}
function tableHTML(list){
  var mov=U.vista!=='todas'&&(esMovil()?U.movil==='tabla':true); /* computador: mismas columnas clave que el celular */
  var cols=U.vista==='todas'?COLS.map(function(c){return [c[0],c[0]];}):SHOW;
  if(!list.length)return '<div class="inv-empty">No hay suertes con esos filtros.</div>';
  if(mov)return tablaClaveHTML(list);
  return '<div class="inv-tw"><table><thead><tr><th class="sticky1">Estado</th>'+cols.map(function(c){return '<th class="'+(isNumCol(c[0])?'n':'')+'">'+esc(c[1])+'</th>';}).join('')+'</tr></thead><tbody>'+
    list.map(function(r){
      return '<tr data-k="'+esc(r.k)+'"><td class="sticky1">'+etiquetas(r)+'</td>'+cols.map(function(c){ if(c[0]==='_hist')return '<td class="spk-td">'+sparkHTML(r.k)+'</td>'; return '<td class="'+[isNumCol(c[0])?'n':'',tdClass(r,c[0])].join(' ')+'">'+fmtCell(c[0],r.v[c[0]])+'</td>';}).join('')+'</tr>';
    }).join('')+'</tbody></table></div>';
}
/* Tabla de Suertes aprobada por él el 25-dic-2026: datos cortos centrados, cifras a la derecha, nombres a la izquierda.
   La imagen y el PDF no usan esta tabla: siguen con MOVCOLS. */
function tablaClaveHTML(list){
  function th(t,c){ return '<th scope="col" rowspan="2" class="'+(c||'')+'">'+t+'</th>'; }
  function td(r,h,c,x){ return '<td class="'+[c,tdClass(r,h)].join(' ')+'">'+raya(fmtMov(h,r.v[h]))+(x||'')+'</td>'; }
  return '<div class="inv-tw mt"><table><thead><tr>'+th('Lote','sticky1')+th('Siembra o corte','c')+th('Edad hoy','c')+th('Sem. madur.','c')+th('Área','n')+th('Zona agro.','c')+th('Variedad')+th('Cortes','c')+
      '<th scope="colgroup" colspan="4" class="ga">Cosecha anterior</th>'+th('Planta cosecha','c')+'</tr>'+
      '<tr><th scope="col" class="gb n g1">Edad</th><th scope="col" class="gb n">TCH</th><th scope="col" class="gb n">TCHM</th><th scope="col" class="gb n gz">Rdto.</th></tr></thead><tbody>'+
    list.map(function(r){ var sc=siembraCorte(r), ma=mesAnterior(r);
      return '<tr data-k="'+esc(r.k)+'"><td class="sticky1"><b class="lo">'+esc(r.v['Lote'])+'</b>'+etiquetas(r)+'<small class="'+(tdClass(r,'Suerte Ing.')||tdClass(r,'Sector'))+'">'+subLote(r)+'</small></td>'+
        '<td class="c '+sc.cl+'"><b>'+raya(esc(fdate(sc.v)))+'</b></td><td class="c">'+edHTML(r)+'</td>'+td(r,'Semanas Madurante','c')+td(r,'Area','n')+td(r,'Z. Agro','c')+td(r,'Variedad','va')+
        '<td class="c '+tdClass(r,'Numero Cortes')+'">'+(esPlantilla(r)?'<span class="pil pt">Plantilla</span>':'<b>'+esc(r.v['Numero Cortes'])+'</b>')+'</td>'+
        '<td class="n ca g1 '+tdClass(r,'Edad Cos. Anterior')+'">'+(isNaN(num(r.v['Edad Cos. Anterior']))?raya(fmtMov('Edad Cos. Anterior',r.v['Edad Cos. Anterior'])):nf(num(r.v['Edad Cos. Anterior']),1))+(ma?'<small>'+ma+'</small>':'')+'</td>'+td(r,'TCH ant.','n ca tch')+td(r,'TCHM2','n ca')+td(r,'Rdto.','n ca gz')+td(r,'Planta Cosecha','c')+'</tr>'; }).join('')+'</tbody></table></div>';
}
function cardsHTML(list){
  return '<div class="inv-cards">'+list.slice(0,400).map(function(r){
    var tg=etiquetas(r), sc=siembraCorte(r), tch=r.v['TCH ant.'], ea=fmtMov('Edad Cos. Anterior',r.v['Edad Cos. Anterior']), ma=mesAnterior(r), hi=histDe(r.k)?sparkHTML(r.k):'';
    return '<button class="inv-card nv" data-k="'+esc(r.k)+'"><span class="t"><span><b class="lo">'+esc(r.v['Lote'])+'</b><small>'+subLote(r)+'</small></span><span class="de">'+edHTML(r,' meses')+'<b class="ha">'+fmtCell('Area',r.v['Area'])+' ha</b></span></span>'+
      (tg?'<span class="tgs">'+tg+'</span>':'')+
      '<span class="sub">'+sc.n+': <b>'+raya(esc(fdate(sc.v)))+'</b></span>'+
      '<span class="sub"><b>'+esc(r.v['Variedad'])+'</b>'+(semActivo()?mezclaHTML(r.v['Variedad']):'')+' · '+(esPlantilla(r)?'plantilla':esc(r.v['Numero Cortes'])+(num(r.v['Numero Cortes'])===1?' corte':' cortes'))+(r.v['Z. Agro']?' · '+esc(r.v['Z. Agro']):'')+'</span>'+
      (r.v['Semanas Madurante']===''||r.v['Semanas Madurante']==null?'':'<span class="sub">Maduración: <b>'+fmtMov('Semanas Madurante',r.v['Semanas Madurante'])+' semanas</b></span>')+
      (r.v['Planta Cosecha']?'<span>'+plantaHTML(r.v['Planta Cosecha'])+'</span>':'')+
      (r.cos?'<span class="sub cz"><b>'+nf(r.v['Toneladas Totales'],2)+' t</b> · '+nf(r.v['Ton/Ha'],1)+' t/ha · '+fmtCell('Variación',r.v['Variación'])+'</span>':'')+
      (ea===''&&isNaN(num(tch))&&!hi?'':'<span class="an"><b class="ant">Cosecha anterior'+(ma?' · '+ma:'')+'</b><span><small>Edad al corte</small><b>'+(ea===''?'—':ea+' meses')+'</b></span><span><small>TCH'+(hi?' e histórico':'')+'</small><b>'+(isNaN(num(tch))?'—':fmtMov('TCH ant.',tch))+'</b>'+(hi?' '+hi:'')+'</span></span>')+'</button>';
  }).join('')+'</div>';
}
/* ================= Resumen y gráficos (2026-12-09) =================
   Con las suertes que dejan ver los filtros (zona, hacienda, búsqueda, edad):
   · Área por variedad  · Área por número de corte
   Barras acostadas de mayor a menor; se resaltan los grupos que juntos forman el 50 % del área.
   Cada gráfica tiene su botón para ver porcentaje o hectáreas. El % es sobre el área total filtrada (incluye la renovación). */
function esRenov(n){ return /^renovaci[oó]n$/i.test(String(n||'').trim()); }
function pctArea(a,tot){ if(!tot)return '0 %'; var p=a/tot*100; return (p>0&&p<0.1?'<0,1':nf(p,1))+' %'; }
/* Agrupa el área por la clave que devuelva fn(r) → {k, n (nombre), ren}; ordena de mayor a menor y marca los que forman el 50 % */
function agrupar(list,fn){
  var tot=0, m={};
  list.forEach(function(r){ var a=num(r.v['Area']); if(isNaN(a))a=0; var g=fn(r);
    var o=m[g.k]=m[g.k]||{k:g.k,n:g.n,a:0,c:0,ren:!!g.ren,ord:g.ord,ks:[]}; o.a+=a; o.c++; o.ks.push(r.k); tot+=a; });
  var V=Object.keys(m).map(function(k){return m[k];}).sort(function(x,y){return (x.ren-y.ren)||y.a-x.a||String(x.n).localeCompare(String(y.n));}); /* Renovación siempre al final */
  var acum=0, top=[]; V.forEach(function(x){ if(x.ren)return; x.top=acum<tot*0.5; acum+=x.a; if(x.top)top.push(x); });
  return {V:V,tot:tot,top:top,topA:top.reduce(function(s,x){return s+x.a;},0),ren:V.filter(function(x){return x.ren;})[0]||null};
}
function variedades(list){ return agrupar(list,function(r){ var n=String(r.v['Variedad']==null?'':r.v['Variedad']).trim()||'(sin variedad)'; return esRenov(n)?{k:'~ren',n:'Renovación',ren:true}:{k:n,n:n}; }); }
function cortesN(r){ var v=r.v['Numero Cortes'], n=num(v); return (v==null||String(v).trim()===''||isNaN(n))?0:n; }
function cortes(list){ return agrupar(list,function(r){ if(esRenov(r.v['Variedad']))return {k:'~ren',n:'Renovación',ren:true}; var n=cortesN(r); return {k:'c'+n,n:n?n+(n===1?' corte':' cortes'):'Plantilla'}; }); }
/* Zona agroecológica (columna «Z. Agro» del OSA, p. ej. 5H3). Es del suelo: las suertes en renovación cuentan en su zona. */
function zonasAgro(list){ return agrupar(list,function(r){ var z=String(r.v['Z. Agro']==null?'':r.v['Z. Agro']).trim().toUpperCase(); return z?{k:z,n:z}:{k:'~sin',n:'(sin zona)'}; }); }
/* Gráfica de barras acostadas. o = {titulo, uno, varios (nombres del grupo), gk (llave de U para % / ha), nota (renovación)} */
function barrasHTML(R,o){
  var tot=R.tot, V=R.V, mx=V.reduce(function(m,x){return Math.max(m,x.a);},0)||1;
  /* Solo se ve hasta el 50 %; el resto queda contraído con un botón para desplegarlo (2026-12-09) */
  var ab=!!(U.vrAb&&U.vrAb[o.titulo]), RS=V.filter(function(x){return !x.top;}), rsA=RS.reduce(function(s,x){return s+x.a;},0), nR=RS.filter(function(x){return !x.ren;}).length, hayR=nR<RS.length, nT=R.top.length;
  var h='<section class="inv-panel gr"><h2>'+o.titulo+'</h2>'+
    (nT?'<p class="gr-find"><b>'+nT+' '+(nT===1?o.uno+' tiene':o.varios+' suman')+' el '+pctArea(R.topA,tot)+' del área:</b> '+nf(R.topA,1)+' de '+nf(tot,1)+' ha.</p>':'')+
    '<div class="vr-bars'+(ab?' abierto':'')+'" role="list">';
  V.forEach(function(x){
    var w=Math.max(x.a/mx*100,x.a>0?0.6:0);
    h+='<div class="vr-row'+(x.top?' top':' mas')+(x.ren?' ren':'')+'" role="button" tabindex="0" data-vrdet="'+esc(o.titulo+'|'+x.k)+'" title="Toque para ver las suertes · '+esc(x.n)+': '+nf(x.a,2)+' ha · '+pctArea(x.a,tot)+' del área · '+x.c+' suertes">'+
      '<div class="vr-lb"><b>'+esc(x.n)+'</b><small>'+x.c+(x.c===1?' suerte':' suertes')+(x.ren&&o.nota?' · '+o.nota:'')+'</small></div>'+
      '<div class="vr-tr"><i style="width:'+w.toFixed(2)+'%"></i></div>'+
      '<div class="vr-vl"><b>'+pctArea(x.a,tot)+'</b><small>'+nf(x.a,1)+' ha</small></div></div>';
  });
  return h+'</div>'+(RS.length?'<button type="button" class="vr-mas" data-vrmas="'+esc(o.titulo)+'" aria-expanded="'+ab+'">'+(ab?'Ocultar el resto':'Ver el resto: '+[nR?nR+' '+(nR===1?o.uno:o.varios)+' más':'',hayR?'la renovación':''].filter(Boolean).join(' y ')+', '+nf(rsA,1)+' ha')+'</button>':'')+'</section>';
}
/* Datos del resumen: los usa la pantalla y también la imagen y el PDF (así siempre dicen lo mismo). */
function resumenDatos(list){
  var R=variedades(list), C=cortes(list), Z=zonasAgro(list), tot=R.tot, nv=R.V.filter(function(x){return !x.ren;}).length, p1=R.V.filter(function(x){return !x.ren;})[0];
  var cs=list.filter(function(r){return !esRenov(r.v['Variedad']);}), ca=0, cn=0;
  cs.forEach(function(r){ var a=num(r.v['Area']); if(isNaN(a))a=0; ca+=a; cn+=a*cortesN(r); });
  var filtro=[U.zona==='norte'?'Zona Norte':U.zona==='sur'?'Zona Sur':'Zonas Norte y Sur',U.hda?hdaCorta(U.hda):'',U.tec?'técnico '+U.tec:'',U.q?'búsqueda «'+U.q+'»':'',(U.edMin!==''||U.edMax!=='')?'edad '+(U.edMin!==''?'desde '+U.edMin+' ':'')+(U.edMax!==''?'hasta '+U.edMax+' ':'')+'meses':''].filter(Boolean).join(' · ');
  var K=[
      ['Área total',nf(tot,1),'ha · '+list.length+' suertes'],
      ['Variedades',String(nv),R.top.length+' forman el 50 % del área'],
      ['Variedad principal',p1?p1.n:'—',p1?pctArea(p1.a,tot)+' del área · '+nf(p1.a,1)+' ha':''],
      ['Corte promedio',ca?nf(cn/ca,1):'—','ponderado por área (plantilla = 0)']
    ].concat(R.ren?[['En renovación',nf(R.ren.a,1),'ha · '+pctArea(R.ren.a,tot)+' · '+R.ren.c+' suertes']]:[]);
  return {tot:tot,K:K,filtro:filtro,osa:ST.osa.fecha?fdate(ST.osa.fecha):'—',G:[
    [R,{titulo:'Área por variedad',uno:'variedad',varios:'variedades',nota:'sin variedad'}],
    [C,{titulo:'Área por número de corte',uno:'grupo de corte',varios:'grupos de corte',art:'los',nota:'no cuenta en los cortes'}],
    [Z,{titulo:'Área por zona agroecológica',uno:'zona agroecológica',varios:'zonas agroecológicas',art:'las',nota:''}]]};
}
/* Detalle al tocar una barra del resumen (él, 2026-12-12): las suertes de esa variedad, corte o zona, con botón para volver */
function detalleBarraHTML(d,list){
  var x=d.x, ks={}; x.ks.forEach(function(k){ks[k]=1;});
  var F=list.filter(function(r){return ks[r.k];}).sort(function(a,b){ var ea=a.v['Edad a fecha reporte'], eb=b.v['Edad a fecha reporte'], na=typeof ea!=='number', nb=typeof eb!=='number'; if(na||nb)return na-nb; return eb-ea; });
  var volver='<button type="button" class="inv-btn lt det-volver" data-ia="detCerrar">'+ic('atras',20,3)+'Volver a las gráficas</button>';
  var C=[['Lote',function(r){return '<b class="lo">'+esc(r.v['Lote'])+'</b>';}],['Suerte',function(r){return esc(r.v['Suerte Ing.']);}],['Hacienda',function(r){return esc(hdaCorta(r.v['Hda']));}],['Sector',function(r){return esc(r.v['Sector']||'');}],
    ['Variedad',function(r){return esc(r.v['Variedad']);}],['Cortes',function(r){return esPlantilla(r)?'<span class="pil pt">Plantilla</span>':'<b>'+esc(r.v['Numero Cortes'])+'</b>';},2],['Zona agro.',function(r){return esc(r.v['Z. Agro']||'');},2],
    ['Área (ha)',function(r){return fmtMov('Area',r.v['Area']);},1],['TCH ant.',function(r){return fmtMov('TCH ant.',r.v['TCH ant.']);},1],['Planta cosecha',function(r){return plantaHTML(r.v['Planta Cosecha']);},2],
    ['Edad (meses)',function(r){ return edHTML(r); },2]];
  function al(c){ return c[2]?' class="'+(c[2]===2?'c':'n')+'"':''; }
  return '<section class="inv-panel det">'+volver+
    '<h2 class="gr-h">'+esc(d.o.titulo.replace(/^Área por /,'').replace(/^./,function(c){return c.toUpperCase();}))+': '+esc(x.n)+
      '<small>'+x.c+(x.c===1?' suerte':' suertes')+' · '+nf(x.a,2)+' ha · '+pctArea(x.a,d.R.tot)+' del área'+(x.top?' · forma parte del 50 % del área':'')+'. De mayor a menor edad. Toque una suerte para ver su ficha.</small></h2>'+
    '<div class="det-tw"><table class="det-t"><thead><tr>'+C.map(function(c){return '<th'+al(c)+'>'+c[0]+'</th>';}).join('')+'</tr></thead><tbody>'+
      F.map(function(r){return '<tr data-k="'+esc(r.k)+'">'+C.map(function(c){return '<td'+al(c)+'>'+c[1](r)+'</td>';}).join('')+'</tr>';}).join('')+
    '</tbody><tfoot><tr><td colspan="7">Total · '+F.length+(F.length===1?' suerte':' suertes')+'</td><td class="n">'+nf(x.a,2)+'</td><td colspan="3"></td></tr></tfoot></table></div>'+
    '<div style="margin-top:12px">'+volver+'</div></section>';
}
function resumenHTML(list){
  if(!list.length)return '<div class="inv-empty">No hay suertes con esos filtros.</div>';
  var D=resumenDatos(list);
  if(U.det){ var det=null; D.G.forEach(function(g){ if(g[1].titulo===U.det.t)g[0].V.forEach(function(x){ if(x.k===U.det.k)det={R:g[0],o:g[1],x:x}; }); });
    if(det)return detalleBarraHTML(det,list); U.det=null; }
  var h='<p class="inv-ley">'+esc(D.filtro)+'</p><section class="inv-panel gr-kp"><div class="gr-kpis">'+D.K.map(function(k){return '<div class="gr-kpi"><span>'+k[0]+'</span><b>'+esc(k[1])+'</b><small>'+esc(k[2])+'</small></div>';}).join('')+'</div></section><div class="gr-2">';
  D.G.forEach(function(g){ h+=barrasHTML(g[0],g[1]); }); h+='</div>';
  return h;
}

/* ===== Resumen y gráficos → imagen y PDF (2026-12-09) =====
   Un mismo dibujo en «bloques» (encabezado, indicadores, cada gráfica fila por fila): la imagen los apila en una sola hoja
   larga para WhatsApp; el PDF los reparte en páginas carta verticales y, si una gráfica sigue en otra página, repite su título.
   En los dos van TODAS las barras (en pantalla el resto queda contraído; en el informe se ve completo, con la línea del 50 %). */
var RZ={F:'"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif',H:'"Barlow Semi Condensed","Arial Narrow","Segoe UI",sans-serif',
  brand:'#17324D',ink:'#15201A',ink2:'#4A574E',ink3:'#6F7B72',line:'#D5DCD2',trk:'#EEF1EC',rest:'#B5BDC6',soft:'#E3EAF2',W:540};
function rzCorta(x,t,mw){ t=String(t); if(x.measureText(t).width<=mw)return t; while(t.length>1&&x.measureText(t+'…').width>mw)t=t.slice(0,-1); return t+'…'; }
function rzPartir(x,t,mw){ var ls=[],cur=''; String(t).split(' ').forEach(function(p){ var s=cur?cur+' '+p:p; if(cur&&x.measureText(s).width>mw){ls.push(cur);cur=p;} else cur=s; }); if(cur)ls.push(cur); return ls; }
function rzT(x,t,X,Y,font,color,der){ x.font=font; x.fillStyle=color; x.textAlign=der?'right':'left'; x.fillText(t,X,Y); }
/* Encabezado azul y tarjetas de indicadores: los usan el Resumen y las Cosechas preliminares */
function rzCabecera(B,titulo,sub){ var W=RZ.W;
  B.push({h:66,draw:function(x,y){ x.fillStyle=RZ.brand; x.fillRect(0,y,W,54);
    rzT(x,titulo,14,y+23,'700 18px '+RZ.H,'#FFFFFF');
    x.font='9.5px '+RZ.F; rzT(x,rzCorta(x,sub,W-28),14,y+42,'9.5px '+RZ.F,'#DCE5EE'); }}); }
function rzKpis(B,K){ var W=RZ.W, F=RZ.F, H=RZ.H, TW=(W-16)/3;
  for(var i=0;i<K.length;i+=3)(function(fila){ B.push({h:66,draw:function(x,y){ fila.forEach(function(k,j){ var X=j*(TW+8);
      x.fillStyle='#F7F9F6'; x.fillRect(X,y,TW,58); x.strokeStyle=RZ.line; x.lineWidth=0.8; x.strokeRect(X+0.4,y+0.4,TW-0.8,57.2);
      rzT(x,k[0].toUpperCase(),X+9,y+14,'700 7.5px '+F,RZ.ink3);
      x.font='700 17px '+H; rzT(x,rzCorta(x,k[1],TW-18),X+9,y+34,'700 17px '+H,RZ.ink);
      x.font='7.8px '+F; rzT(x,rzCorta(x,k[2],TW-18),X+9,y+49,'7.8px '+F,RZ.ink2); }); }}); })(K.slice(i,i+3)); }
function resumenBloques(list){
  var D=resumenDatos(list), W=RZ.W, F=RZ.F, H=RZ.H, B=[], mx=document.createElement('canvas').getContext('2d');
  rzCabecera(B,'Resumen del inventario · Cronológico CAVI','OSA del '+D.osa+' · '+D.filtro);
  rzKpis(B,D.K);
  /* Gráficas */
  D.G.forEach(function(g){ var R=g[0], o=g[1], tot=R.tot, mxA=R.V.length?R.V[0].a:1, LW=150, VW=74, BX=LW+8, BW=W-BX-VW-8;
    B.push({h:12,sp:true,draw:function(){}});
    mx.font='8.5px '+F; var sub=rzPartir(mx,'De mayor a menor. En azul, '+(o.art||'las')+' '+o.varios+' que '+(o.art==='los'?'juntos':'juntas')+' forman el 50 % del área. Porcentaje sobre el área total ('+nf(tot,1)+' ha).',W);
    mx.font='700 9.5px '+F; var fin=R.top.length?rzPartir(mx,R.top.length+' '+(R.top.length===1?o.uno+' forma':o.varios+' forman')+' el '+pctArea(R.topA,tot)+' del área ('+nf(R.topA,1)+' de '+nf(tot,1)+' ha): '+R.top.map(function(x){return x.n;}).join(', ')+'.',W):[];
    B.push({h:26+sub.length*11+fin.length*13+6,keep:3,draw:function(x,y){ rzT(x,o.titulo,0,y+16,'700 15px '+H,RZ.brand);
      sub.forEach(function(l,n){ rzT(x,l,0,y+31+n*11,'8.5px '+F,RZ.ink3); });
      fin.forEach(function(l,n){ rzT(x,l,0,y+33+sub.length*11+n*13,'700 9.5px '+F,RZ.ink); }); }});
    var cut=false;
    R.V.forEach(function(v){
      if(!v.ren&&!v.top&&!cut&&R.top.length){ cut=true; B.push({h:15,g:o.titulo,draw:function(x,y){ x.strokeStyle=RZ.brand; x.lineWidth=1.2; x.setLineDash([4,3]);
        x.beginPath(); x.moveTo(0,y+6); x.lineTo(W,y+6); x.stroke(); x.setLineDash([]);
        x.font='700 7.8px '+F; var t='▲ Hasta aquí, el '+pctArea(R.topA,tot)+' del área', tw=x.measureText(t).width;
        x.fillStyle='#FFFFFF'; x.fillRect(W-tw-8,y,tw+8,12); rzT(x,t,W,y+9,'700 7.8px '+F,RZ.brand,true); }}); }
      B.push({h:24,g:o.titulo,draw:function(x,y){
        x.font='700 9.5px '+F; rzT(x,rzCorta(x,v.n,LW),0,y+10,'700 9.5px '+F,v.top?RZ.brand:RZ.ink);
        rzT(x,v.c+(v.c===1?' suerte':' suertes')+(v.ren&&o.nota?' · '+o.nota:''),0,y+20,'7.5px '+F,RZ.ink3);
        x.fillStyle=RZ.trk; x.fillRect(BX,y+6,BW,11);
        var w=Math.max(v.a/mxA*BW,v.a>0?1:0);
        if(v.ren){ x.save(); x.beginPath(); x.rect(BX,y+6,w,11); x.clip(); x.fillStyle=RZ.trk; x.fillRect(BX,y+6,w,11); x.strokeStyle=RZ.ink3; x.lineWidth=1.2;
          for(var s=-12;s<w+12;s+=5){ x.beginPath(); x.moveTo(BX+s,y+17); x.lineTo(BX+s+11,y+6); x.stroke(); } x.restore(); }
        else { x.fillStyle=v.top?RZ.brand:RZ.rest; x.fillRect(BX,y+6,w,11); }
        rzT(x,pctArea(v.a,tot),W,y+11,'700 10px '+F,RZ.ink,true);
        rzT(x,nf(v.a,1)+' ha',W,y+21,'7.5px '+F,RZ.ink3,true); }});
    });
    B.push({h:20,g:o.titulo,draw:function(x,y){ var X=0; [['Forman el 50 % del área',RZ.brand],['Resto',RZ.rest]].concat(R.ren?[['Renovación',null]]:[]).forEach(function(l){
      if(l[1]){ x.fillStyle=l[1]; x.fillRect(X,y+7,9,9); } else { x.strokeStyle=RZ.ink3; x.lineWidth=1; x.strokeRect(X+0.5,y+7.5,8,8); x.beginPath(); x.moveTo(X,y+16); x.lineTo(X+9,y+7); x.stroke(); }
      x.font='8px '+F; rzT(x,l[0],X+13,y+15,'8px '+F,RZ.ink2); X+=13+x.measureText(l[0]).width+16; }); }});
  });
  return {B:B,pie:resumenPie(D)};
}
function resumenPie(D){ return 'Generado el '+fdate(todaySerial())+' · OSA del '+D.osa+' · CañaLabores · Producciones Agrícolas CAVI'; }
/* Imagen: una sola hoja larga, nítida en el celular */
function rzImagen(r){
  var M=20, W=RZ.W+M*2, Ht=M+r.B.reduce(function(s,b){return s+b.h;},0)+34;
  var s=Math.min(2.5,Math.sqrt(16e6/(W*Ht))), c=document.createElement('canvas'), x=c.getContext('2d');
  c.width=Math.round(W*s); c.height=Math.round(Ht*s); x.scale(s,s); x.fillStyle='#FFFFFF'; x.fillRect(0,0,W,Ht); x.textBaseline='alphabetic';
  var y=M; x.save(); x.translate(M,0); r.B.forEach(function(b){ b.draw(x,y); y+=b.h; }); x.restore();
  x.strokeStyle=RZ.line; x.lineWidth=0.8; x.beginPath(); x.moveTo(M,y+8); x.lineTo(W-M,y+8); x.stroke();
  rzT(x,r.pie,M,y+22,'7.5px '+RZ.F,RZ.ink3);
  return c;
}
/* PDF: páginas carta verticales (612 × 792 pt) hechas como imagen nítida, con «Página i de n» */
function rzPDF(r,titulo){
  var PW=612, PH=792, M=36, TOP=M, BOT=PH-M-14, pages=[[]], y=TOP;
  r.B.forEach(function(b,i){
    if(b.sp&&y===TOP)return;
    var need=b.h; if(b.keep)for(var k=1;k<=b.keep&&r.B[i+k];k++)need+=r.B[i+k].h;
    if(y+need>BOT&&y>TOP){ pages.push([]); y=TOP; if(b.sp)return;
      if(b.g){ var t=b.g+' (continuación)'; pages[pages.length-1].push({y:y,b:{h:22,draw:function(x,yy){ rzT(x,t,0,yy+14,'700 12px '+RZ.H,RZ.brand); }}}); y+=22; if(b.gh){ pages[pages.length-1].push({y:y,b:b.gh}); y+=b.gh.h; } } }
    pages[pages.length-1].push({y:y,b:b}); y+=b.h; });
  var s=2.5, n=pages.length, imgs=pages.map(function(pg,i){ var c=document.createElement('canvas'), x=c.getContext('2d');
    c.width=Math.round(PW*s); c.height=Math.round(PH*s); x.scale(s,s); x.fillStyle='#FFFFFF'; x.fillRect(0,0,PW,PH); x.textBaseline='alphabetic';
    x.save(); x.translate(M,0); pg.forEach(function(p){ p.b.draw(x,p.y); }); x.restore();
    x.strokeStyle=RZ.line; x.lineWidth=0.6; x.beginPath(); x.moveTo(M,PH-M-4); x.lineTo(PW-M,PH-M-4); x.stroke();
    x.font='7.5px '+RZ.F; rzT(x,rzCorta(x,r.pie,PW-M*2-70),M,PH-M+8,'7.5px '+RZ.F,RZ.ink3);
    rzT(x,'Página '+(i+1)+' de '+n,PW-M,PH-M+8,'700 7.5px '+RZ.F,RZ.ink2,true);
    var u=c.toDataURL('image/jpeg',0.9), bs=atob(u.split(',')[1]), d=new Uint8Array(bs.length); for(var j=0;j<bs.length;j++)d[j]=bs.charCodeAt(j);
    return {d:d,w:c.width,h:c.height}; });
  var enc=new TextEncoder(), parts=[], off=0, xref=[];
  function put(v){ var b=typeof v==='string'?enc.encode(v):v; parts.push(b); off+=b.length; }
  function obj(k,f){ xref[k]=off; put(k+' 0 obj\n'); f(); put('\nendobj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>');});
  var kids=[]; for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
  obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
  obj(3,function(){put('<< /Title ('+(titulo||'CAVI').normalize('NFD').replace(/[^\x20-\x7E]/g,'').replace(/[()\\]/g,'')+') /Producer (CanaLabores) >>');});
  imgs.forEach(function(im,i){ var pg=4+i*3, c=pg+1, xo=pg+2, cs='q '+PW+' 0 0 '+PH+' 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /XObject << /Im0 '+xo+' 0 R >> >> /Contents '+c+' 0 R >>');});
    obj(c,function(){put('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');});
    obj(xo,function(){put('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');put(im.d);put('\nendstream');}); });
  var tot=3+n*3, xs=off, t='xref\n0 '+(tot+1)+'\n0000000000 65535 f \n';
  for(var k=1;k<=tot;k++)t+=('000000000'+xref[k]).slice(-10)+' 00000 n \n';
  put(t+'trailer\n<< /Size '+(tot+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xs+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
/* ===== Cosechas preliminares (2026-12-09) =====
   Pestaña solo para los jefes de zona (ven y editan, cada uno en sus suertes) y Gerencia (solo ve).
   Reúne las cosechas digitadas en la app que el OSA todavía no trae: totales, TCH y comparación con el presupuesto,
   con imagen y PDF para compartir. Para corregir una, se toca la fila (abre la suerte); las nuevas se registran en ☰ Suertes. */
function esTecnologo(){ try{ var u=window.CLAPP&&window.CLAPP.me&&window.CLAPP.me(); return !!u&&u.rol==='tec'; }catch(e){ return false; } }
function verCosPrelim(){ try{ var u=window.CLAPP&&window.CLAPP.me&&window.CLAPP.me(); return !!u&&(u.rol==='jefe'||u.rol==='cons'); }catch(e){ return false; } }
function cosDatos(list,soloSel){
  var F=[], NO=U.cosNo||{};
  list.forEach(function(r){ var co=ST.cosechas[r.k]; if(!co||co.ton==null)return; if(soloSel&&NO[r.k])return;
    var a=num(r.v['Area']), ton=num(co.ton), pp=num(co.ppto), fq=osaVal(r.k,'Fecha Ult. Cosecha');
    var tch=(!isNaN(ton)&&a>0)?ton/a:NaN, em=(co.fecha&&typeof fq==='number')?(co.fecha-fq)/(365/12):NaN;
    F.push({r:r,co:co,a:isNaN(a)?0:a,ton:isNaN(ton)?0:ton,tch:tch,pp:pp>0?pp:NaN,dif:(!isNaN(tch)&&pp>0)?(tch-pp)/pp:NaN,em:em,tchm:(!isNaN(tch)&&em>0)?tch/em:NaN}); });
  F.sort(function(x,y){ return (y.co.fecha||0)-(x.co.fecha||0)||String(x.r.v['Hda']).localeCompare(String(y.r.v['Hda']))||String(x.r.v['Lote']).localeCompare(String(y.r.v['Lote']),'es',{numeric:true}); });
  var A=0,T=0,Ap=0,Pp=0,Tp=0;
  F.forEach(function(f){ A+=f.a; T+=f.ton; if(!isNaN(f.pp)&&f.a>0){ Ap+=f.a; Pp+=f.pp*f.a; Tp+=f.ton; } });
  var tchP=Ap?Tp/Ap:NaN, pp=Ap?Pp/Ap:NaN, dif=(!isNaN(tchP)&&pp>0)?(tchP-pp)/pp:NaN;
  var filtro=[U.zona==='norte'?'Zona Norte':U.zona==='sur'?'Zona Sur':'Zonas Norte y Sur',U.hda?hdaCorta(U.hda):'',U.tec?'técnico '+U.tec:'',U.q?'búsqueda «'+U.q+'»':''].filter(Boolean).join(' · ');
  var K=[['Suertes cosechadas',String(F.length),'digitadas en la app, aún no en el OSA'],
    ['Área cosechada',nf(A,1),'ha'],
    ['Toneladas',nf(T,1),'toneladas totales'],
    ['TCH',A?nf(T/A,1):'—','toneladas ÷ área (ponderado)'],
    ['vs presupuesto',isNaN(dif)?'—':(dif>0?'+':'')+nf(dif*100,1)+' %',isNaN(pp)?'sin presupuesto digitado':'TCH '+nf(tchP,1)+' vs PPTO '+nf(pp,1)]];
  return {F:F,A:A,T:T,K:K,dif:dif,filtro:filtro,osa:ST.osa.fecha?fdate(ST.osa.fecha):'—'};
}
/* Columnas: [título, ancho en el PDF, texto, derecha] */
var COS_COLS=[
  ['Sector',50,function(f){return String(f.r.v['Sector']==null?'':f.r.v['Sector']);}],
  ['Lote',22,function(f){return String(f.r.v['Lote']==null?'':f.r.v['Lote']);}],
  ['Suerte Ing.',42,function(f){return String(f.r.v['Suerte Ing.']==null?'':f.r.v['Suerte Ing.']);},0,'suerte'],
  ['Toneladas totales',38,function(f){return nf(f.ton,2);},1,'ton'],
  ['Ton/Ha',28,function(f){return isNaN(f.tch)?'—':nf(f.tch,2);},1,'tch'],
  ['Presupuesto',38,function(f){return isNaN(f.pp)?'—':nf(f.pp,0);},1],
  ['Variación',36,function(f){return isNaN(f.dif)?'—':(f.dif>0?'+':'')+nf(f.dif*100,2)+' %';},1,'dif'],
  ['Fecha último ingreso',38,function(f,pdf){return pdf?fcorta(f.co.fecha):fdate(f.co.fecha);}],
  ['Edad meses',26,function(f){return isNaN(f.em)?'—':nf(f.em,2);},1],
  ['TCHM',24,function(f){return isNaN(f.tchm)?'—':nf(f.tchm,2);},1],
  ['Área',26,function(f){return nf(f.a,2);},1,'area'],
  ['Z. Agro',26,function(f){return String(f.r.v['Z. Agro']==null?'':f.r.v['Z. Agro']);}],
  ['Variedad',54,function(f){return String(f.r.v['Variedad']==null?'':f.r.v['Variedad']);}],
  ['Fecha siembra',36,function(f,pdf){var v=f.r.v['Fecha Siembra'];return typeof v==='number'?(pdf?fcorta(v):fdate(v)):String(v==null?'':v);}],
  ['Número cortes',26,function(f){return corteTxt(f.r.v['Numero Cortes']);},1]];
/* Fecha corta dd/mm/aa para el PDF */
function fcorta(s){ if(typeof s!=='number')return '—'; var d=sd(s), z=function(n){return (n<10?'0':'')+n;}; return z(d.getUTCDate())+'/'+z(d.getUTCMonth()+1)+'/'+String(d.getUTCFullYear()).slice(2); }
/* Valores de la fila de total, por rol de columna */
function cosTotal(D){ return {ton:nf(D.T,2),tch:D.A?nf(D.T/D.A,2):'—',dif:isNaN(D.dif)?'—':(D.dif>0?'+':'')+nf(D.dif*100,2)+' %',area:nf(D.A,2)}; }
function cosechasHTML(list){
  var D=cosDatos(list), ed=puede('registrar_cosecha');
  var h=''; /* Sin el cuadro de arriba (título, tarjetas y nota): él lo pidió quitar el 2026-12-09. La tabla trae su fila de total. */
  var INI=list.filter(function(r){return r.ini;});
  if(INI.length)h+='<section class="inv-box cos-ini"><h3>Cosechas iniciadas (I)</h3><p>Falta cortar una parte. No suman en la tabla hasta que se terminen.</p>'+INI.map(function(r){ var c=ST.cosechas[r.k], a=num(r.v['Area']), q=haCorte(c.partes); return '<button data-k="'+esc(r.k)+'"><b>Lote '+esc(r.v['Lote'])+'</b><span>'+esc(hdaCorta(r.v['Hda']))+' · cortado '+esc(partesTxt(c.partes))+'</span><b class="f">faltan '+nf(Math.max(0,a-q),2)+' ha</b></button>'; }).join('')+'</section>';
  if(!D.F.length)return h+(INI.length?'':'<div class="inv-empty">No hay cosechas preliminares con esos filtros.</div>');
  var NO=U.cosNo||{}, nSel=D.F.filter(function(f){return !NO[f.r.k];}).length, todas=nSel===D.F.length, TV=cosTotal(D), uno=D.F.length===1;
  var van=todas?(uno?'Va en la imagen y el PDF':'Todas van en la imagen y el PDF'):nSel+' de '+D.F.length+' seleccionadas para la imagen y el PDF';
  /* Mismos valores que la imagen y el PDF (COS_COLS); aquí solo cambian el orden y la alineación (diseño 25-dic-2026) */
  function v(t,f){ for(var i=0;i<COS_COLS.length;i++)if(COS_COLS[i][0]===t)return esc(COS_COLS[i][2](f)); return ''; }
  function sg(d){ return isNaN(d)?'':d<0?' neg':' pos'; }
  function ck(f){ return '<input type="checkbox" tabindex="-1" aria-label="Incluir en la imagen y el PDF"'+(NO[f.r.k]?'':' checked')+'>'; }
  if(esMovil())return h+'<div class="cos-cs"><div class="cos-tod" data-cs="*"><input type="checkbox" tabindex="-1" aria-label="Todas"'+(todas?' checked':'')+'><span>'+van+'</span></div>'+
    D.F.map(function(f){ return '<div class="inv-card cos-c" data-k="'+esc(f.r.k)+'" role="button" tabindex="0"><span class="t"><span class="cos-ck" data-cs="'+esc(f.r.k)+'">'+ck(f)+'</span><span class="cr"><b class="lo">'+esc(f.r.v['Lote'])+'</b><small>'+subLote(f.r)+'</small></span><span class="de"><b class="ha">'+v('Toneladas totales',f)+' t</b><small>'+v('Área',f)+' ha</small></span></span>'+
      '<span class="an"><span><small>TCH / presupuesto</small><b>'+v('Ton/Ha',f)+'</b> / '+v('Presupuesto',f)+'</span><span><small>Variación</small><b class="'+sg(f.dif).trim()+'">'+v('Variación',f)+'</b></span><span><small>Último ingreso</small><b>'+v('Fecha último ingreso',f)+'</b></span><span><small>Edad y TCHM</small><b>'+v('Edad meses',f)+' m</b> · '+v('TCHM',f)+'</span></span>'+
      '<span class="sub">'+[v('Variedad',f),v('Número cortes',f)+(esPlantilla(f.r)?'':num(f.r.v['Numero Cortes'])===1?' corte':' cortes'),v('Z. Agro',f)].filter(Boolean).join(' · ')+'</span></div>'; }).join('')+
    '<div class="cos-to"><b>Total · '+D.F.length+(uno?' suerte':' suertes')+'</b><b class="ha">'+TV.ton+' t</b><span>'+TV.area+' ha · <b>'+TV.tch+' TCH</b></span>'+(isNaN(D.dif)?'':'<b class="'+sg(D.dif).trim()+'">'+TV.dif+' frente al presupuesto</b>')+'</div></div>';
  var C=[['Toneladas','Toneladas totales','n'],['TCH','Ton/Ha','n b'],['Ppto.','Presupuesto','n'],['Variación','Variación','n b'],['Último ingreso','Fecha último ingreso','c'],['Edad','Edad meses','n'],['TCHM','TCHM','n'],['Área','Área','n'],['Zona agro.','Z. Agro','c'],['Variedad','Variedad','va'],['Siembra','Fecha siembra','c'],['Cortes','Número cortes','c b']];
  var TT={'Toneladas totales':TV.ton,'Ton/Ha':TV.tch,'Variación':TV.dif,'Área':TV.area};
  h+='<section class="cos-tw"><table class="cos-t"><thead><tr><th class="cos-ck" data-cs="*" title="Marcar o desmarcar todas"><input type="checkbox" tabindex="-1" aria-label="Todas"'+(todas?' checked':'')+'></th><th>Lote</th>'+C.map(function(c){return '<th class="'+c[2]+'">'+c[0]+'</th>';}).join('')+'</tr></thead><tbody>'+
    D.F.map(function(f){ return '<tr data-k="'+esc(f.r.k)+'" tabindex="0" title="'+(ed?'Abrir para corregir':'Ver la suerte')+'"><td class="cos-ck" data-cs="'+esc(f.r.k)+'" title="Incluir en la imagen y el PDF">'+ck(f)+'</td><td><b class="lo">'+esc(f.r.v['Lote'])+'</b><small>'+subLote(f.r)+'</small></td>'+
      C.map(function(c){ return '<td class="'+c[2]+(c[1]==='Variación'?sg(f.dif):'')+'">'+v(c[1],f)+'</td>'; }).join('')+'</tr>'; }).join('')+
    '</tbody><tfoot><tr><td></td><td><b>Total · '+D.F.length+(uno?' suerte':' suertes')+'</b><small class="cos-nsel">'+van+'</small></td>'+C.map(function(c){ return '<td class="'+c[2]+(c[1]==='Variación'?sg(D.dif):'')+'">'+(TT[c[1]]?'<b>'+TT[c[1]]+'</b>':'')+'</td>'; }).join('')+'</tr></tfoot></table></section>';
  return h;
}
/* Gráfica histórica de TCH de una suerte para la imagen y el PDF: años del reporte de Indicadores Globales + la cosecha preliminar (✱).
   Mismo criterio que la gráfica del detalle: ciclo actual en azul, ciclos anteriores en gris, preliminar en verde, promedio de la hacienda y PPTO 2027. */
function histBloque(f){
  var r=f.r, co=f.co, hda=r.k.split('|')[0], P=promedios()[hda]||{}, W=RZ.W, F=RZ.F;
  /* Si el reporte de Indicadores ya trae esa misma cosecha (mismo año y corte), no se repite: queda solo la preliminar (✱) */
  var pr=!isNaN(f.tch), py=sd(co.fecha).getUTCFullYear(), pc=num(r.v['Numero Cortes']);
  var h=(histDe(r.k)||[]).filter(function(x){ return !(pr&&x[0]===py&&(isNaN(pc)||x[4]===pc)); });
  if(pr) h=h.concat([[py,f.tch,isNaN(f.tchm)?null:f.tchm,isNaN(f.em)?null:f.em,isNaN(pc)?null:pc,1]]);
  var cs=h.length?ciclos(h):[[]];
  var serie=h.map(function(x){ var ci=0; cs.forEach(function(c,j){ if(c.indexOf(x)>=0)ci=j; }); return {y:x[0],v:x[1],c:x[4],ciclo:ci,nuevo:!!x[5]}; });
  var TR=h.map(function(x,i){return [String(x[0])+(x[5]?' ✱':''),nf(x[1],0),x[2]==null?'—':nf(x[2],1),x[3]==null?'—':nf(x[3],2),x[4]==null?'—':String(x[4]),x[5]?1:0,serie[i].ciclo];});
  /* Diseño (2026-12-09, propuesta de un agente de diseño): gráfica y tabla como una sola figura,
     con una regla azul arriba y una gris abajo, sin cajas; la tabla usa el mismo código de color que la gráfica. */
  var CW=340, TX=350, TWD=W-TX, CUR=cs.length-1, n0=h.length;
  var RH=n0?Math.min(11,Math.max(8.6,(150-26)/n0)):11, BH=Math.max(170,26+n0*RH), HB=34+BH+18;
  var p27=num(r.v['PPTO 2027']);
  function tablaHist(x,y0){ var X0=TX, cw=[30,36,36,44,36], pad=4, s=(TWD-pad*2)/cw.reduce(function(a,b){return a+b;},0), xs=[], a=X0+pad; cw.forEach(function(w){ xs.push(a); a+=w*s; });
    function der(j){ return xs[j]+cw[j]*s-3; }
    rzT(x,'Productividad',X0,y0+10,'600 8.5px '+RZ.H,RZ.brand);
    x.font='600 7px '+RZ.H; x.fillStyle=RZ.ink2;
    ['Año','TCH','TCHM','Edad (m)','Corte'].forEach(function(t,j){ if(j===0){ x.textAlign='left'; x.fillText(t,xs[0],y0+23); } else if(j===4){ x.textAlign='center'; x.fillText(t,xs[4]+cw[4]*s/2,y0+23); } else { x.textAlign='right'; x.fillText(t,der(j),y0+23); } });
    x.strokeStyle=RZ.brand; x.lineWidth=0.8; x.beginPath(); x.moveTo(X0,y0+26); x.lineTo(X0+TWD,y0+26); x.stroke();
    var top=y0+26, act0=-1, act1=-1;
    h.forEach(function(e,i){ var yy=top+i*RH, pre=!!e[5], cur=serie[i].ciclo===CUR, bl=yy+RH*0.7;
      if(pre){ x.fillStyle='#EAF5EC'; x.fillRect(X0,yy,TWD,RH); }
      if(i>0){ if(pre){ x.strokeStyle='#1E7F3C'; x.lineWidth=0.6; } else { x.strokeStyle='#E3E8E1'; x.lineWidth=0.4; } x.beginPath(); x.moveTo(X0,yy); x.lineTo(X0+TWD,yy); x.stroke(); }
      if(cur&&!pre){ if(act0<0)act0=yy; act1=yy+RH; }
      if(pre){ x.fillStyle='#1E7F3C'; x.fillRect(X0,yy,2,RH); }
      var col=pre?'#1E7F3C':cur?RZ.ink:RZ.ink3, tcol=pre?'#1E7F3C':cur?RZ.brand:RZ.ink3;
      x.textAlign='left'; x.font=(cur||pre?'700 ':'')+'7.2px '+F; x.fillStyle=col; x.fillText(String(e[0])+(pre?' ✱':''),xs[0],bl);
      function num2(v,d,j,font,c){ x.textAlign='right'; if(v==null||isNaN(v)){ x.font='7.2px '+F; x.fillStyle='#A9B2AB'; x.fillText('–',der(j),bl); return; } x.font=font; x.fillStyle=c; x.fillText(nf(v,d),der(j),bl); }
      num2(e[1],1,1,(cur||pre?'700 ':'600 ')+'7.2px '+F,tcol);
      num2(e[2],2,2,'7.2px '+F,col);
      num2(e[3],2,3,'7.2px '+F,col);
      x.textAlign='center'; x.font='7.2px '+F; x.fillStyle=e[4]==null?'#A9B2AB':col; x.fillText(e[4]==null?'–':String(e[4]),xs[4]+cw[4]*s/2,bl); x.textAlign='left';
      /* renovación: línea punteada entre ciclos */
      if(i>0&&serie[i].ciclo!==serie[i-1].ciclo){ x.save(); x.setLineDash([2,2]); x.strokeStyle=RZ.ink3; x.lineWidth=0.8; x.beginPath(); x.moveTo(X0,yy); x.lineTo(X0+TWD,yy); x.stroke(); x.restore(); }
    });
    if(act0>=0){ x.fillStyle=RZ.brand; x.fillRect(X0,act0,2,act1-act0); }
    if(!n0) rzT(x,'Sin histórico en el reporte.',X0,top+12,'7.2px '+F,RZ.ink3);
  }
  return {h:HB,draw:function(x,y){
    rzT(x,'Suerte '+(r.v['Suerte Ing.']==null?'':r.v['Suerte Ing.'])+' · lote '+(r.v['Lote']==null?'':r.v['Lote']),0,y+14,'700 10.5px '+RZ.H,RZ.ink);
    x.font='7.4px '+F; rzT(x,rzCorta(x,hdaCorta(r.v['Hda'])+' · '+(r.v['Variedad']==null?'':r.v['Variedad'])+' · '+nf(f.a,2)+' ha · corte '+corteTxt(r.v['Numero Cortes']),W*0.5),0,y+25,'7.4px '+F,RZ.ink2);
    var res='Preliminar '+fdate(co.fecha)+': '+(isNaN(f.tch)?'—':nf(f.tch,1))+' TCH'+(isNaN(f.pp)?'':' · PPTO '+nf(f.pp,1))+(isNaN(f.dif)?'':' ('+(f.dif>0?'+':'')+nf(f.dif*100,1)+' %)');
    rzT(x,res,W,y+14,'700 8.4px '+F,isNaN(f.dif)?RZ.ink:(f.dif<0?'#B3261E':'#2E7D32'),true);
    var hi0=(histDe(r.k)||[]); if(hi0.length){ x.font='6.8px '+F; rzT(x,'Indicadores Globales x Suerte · reporte del '+fechaInd()+' · '+hi0[0][0]+'–'+hi0[hi0.length-1][0],W,y+25,'6.8px '+F,RZ.ink3,true); }
    var y0=y+34;
    /* una sola figura: regla azul arriba, gris abajo */
    x.strokeStyle=RZ.brand; x.lineWidth=1.2; x.beginPath(); x.moveTo(0,y0); x.lineTo(W,y0); x.stroke();
    x.strokeStyle=RZ.line; x.lineWidth=0.6; x.beginPath(); x.moveTo(0,y0+BH); x.lineTo(W,y0+BH); x.stroke();
    rzT(x,'TCH por año',0,y0+10,'600 8.5px '+RZ.H,RZ.brand);
    tablaHist(x,y0);
    var n=serie.length, L=24, R=6, PT=y0+26, PB=y0+BH-20;
    if(!n){ rzT(x,'Sin datos para graficar.',CW/2-40,y0+BH/2,'8px '+F,RZ.ink3); return; }
    var vals=serie.map(function(s){return s.v;}).concat(serie.map(function(s){var p=P[s.y];return p?p[1]:null;}).filter(function(v){return v!=null;}));
    if(p27>0)vals.push(p27);
    var lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals); lo=Math.max(0,Math.floor((lo-(hi-lo)*0.25)/10)*10); hi=Math.ceil((hi+(hi-lo)*0.12)/10)*10; if(hi<=lo)hi=lo+10;
    var pw=(CW-L-R)/n, bw=Math.min(24,pw*0.62);
    function X(i){return L+(i+0.5)*pw;} function Y(v){return PT+(1-(v-lo)/(hi-lo))*(PB-PT);}
    for(var q=0;q<=4;q++){ var gv=lo+(hi-lo)/4*q, yy=Y(gv); if(q){ x.strokeStyle='#E3E8E1'; x.lineWidth=0.5; x.beginPath(); x.moveTo(L,yy); x.lineTo(CW-R,yy); x.stroke(); } rzT(x,nf(gv,0),L-4,yy+2.3,'6.5px '+F,RZ.ink3,true); }
    x.strokeStyle=RZ.ink2; x.lineWidth=0.8; x.beginPath(); x.moveTo(L,PB); x.lineTo(CW-R,PB); x.stroke();
    serie.forEach(function(s,i){ if(i>0&&s.ciclo!==serie[i-1].ciclo){ var xx=(X(i)+X(i-1))/2; x.save(); x.setLineDash([2,2]); x.strokeStyle=RZ.ink3; x.lineWidth=0.8; x.beginPath(); x.moveTo(xx,PT); x.lineTo(xx,PB); x.stroke(); x.restore(); rzT(x,'Renov.',xx+2,PT+6,'italic 5.8px '+F,RZ.ink3); } });
    serie.forEach(function(s,i){ var yb=Y(s.v), cur=s.ciclo===CUR;
      x.globalAlpha=s.nuevo?0.95:(cur?0.88:0.4); x.fillStyle=s.nuevo?'#1E7F3C':(cur?RZ.brand:'#6F7B72'); x.fillRect(X(i)-bw/2,yb,bw,Math.max(1,PB-yb)); x.globalAlpha=1;
      x.textAlign='center'; if(n<=15){ x.font='700 6.4px '+F; x.fillStyle=s.nuevo?'#1E7F3C':cur?RZ.brand:RZ.ink3; x.fillText(nf(s.v,0),X(i),yb-2.5); }
      x.font=(cur||s.nuevo?'700 ':'')+'6.5px '+F; x.fillStyle=s.nuevo?'#1E7F3C':cur?RZ.ink:RZ.ink3; x.fillText(n>9?"'"+String(s.y).slice(2):String(s.y),X(i),PB+8.5);
      x.font='6px '+F; x.fillStyle=s.nuevo?'#1E7F3C':RZ.ink3; x.fillText('C'+(s.c==null?'?':s.c)+(s.nuevo?'✱':''),X(i),PB+16.5); x.textAlign='left'; });
    var pl=serie.map(function(s,i){var p=P[s.y];return p?[X(i),Y(p[1])]:null;}).filter(Boolean);
    if(pl.length){ x.strokeStyle='#B57A00'; x.fillStyle='#B57A00'; x.lineWidth=1.2; x.beginPath(); pl.forEach(function(p,j){ if(j)x.lineTo(p[0],p[1]); else x.moveTo(p[0],p[1]); }); if(pl.length>1)x.stroke(); pl.forEach(function(p){ x.beginPath(); x.arc(p[0],p[1],1.6,0,Math.PI*2); x.fill(); }); }
    if(p27>0){ var yp=Y(p27); x.save(); x.setLineDash([4,3]); x.strokeStyle='#C0352B'; x.lineWidth=1; x.beginPath(); x.moveTo(L,yp); x.lineTo(CW-R,yp); x.stroke(); x.restore(); rzT(x,'PPTO 2027 · '+p27,L+3,yp-3,'700 6.4px '+F,'#C0352B'); }
    var lx=0, ly=y0+BH+11; [['#17324D','Ciclo actual',0],['#6F7B72','Ciclos anteriores',0],['#B57A00','Promedio '+hdaCorta(hda),1],['#C0352B','PPTO 2027',2],['#1E7F3C','Cosecha preliminar',0]].forEach(function(l){ if(l[2]===2&&!(p27>0))return;
      x.fillStyle=l[0]; x.strokeStyle=l[0]; if(l[2]===0){ x.globalAlpha=l[1]==='Ciclos anteriores'?0.45:1; x.fillRect(lx,ly-6,8,7); x.globalAlpha=1; } else { x.save(); if(l[2]===2)x.setLineDash([3,2]); x.lineWidth=1.4; x.beginPath(); x.moveTo(lx,ly-2.5); x.lineTo(lx+10,ly-2.5); x.stroke(); x.restore(); }
      rzT(x,l[1],lx+12,ly,'6.8px '+F,RZ.ink2); lx+=12+x.measureText(l[1]).width+12; });
    if(pr) rzT(x,'✱ Preliminar '+fdate(co.fecha),W,ly,'600 6.8px '+F,'#1E7F3C',true);
  }};
}
/* Imagen y PDF de las cosechas preliminares (mismo sistema de bloques que el Resumen) */
function cosBloques(list){
  var D=cosDatos(list,true), W=RZ.W, F=RZ.F, B=[];
  rzCabecera(B,'Cosechas preliminares · CAVI','OSA del '+D.osa+' · '+D.filtro+' · cosechas digitadas que el OSA aún no trae');
  rzKpis(B,D.K);
  var tw=COS_COLS.reduce(function(s,c){return s+c[1];},0), k=W/tw, X=[], x0=0; COS_COLS.forEach(function(c){ X.push(x0); x0+=c[1]*k; });
  function celda(x,t,i,y,font,color){ var c=COS_COLS[i], w=c[1]*k-5; x.font=font; var m=font.match(/([\d.]+)px/), px=m?+m[1]:7, p2=px; while(p2>px*0.78&&x.measureText(t).width>w){ p2-=0.2; font=font.replace(/[\d.]+px/,p2.toFixed(1)+'px'); x.font=font; } t=rzCorta(x,t,w); rzT(x,t,c[3]?X[i]+c[1]*k-3:X[i]+3,y,font,color,!!c[3]); }
  var hdr={h:26,draw:function(x,y){ x.fillStyle='#F2F5F0'; x.fillRect(0,y,W,24); COS_COLS.forEach(function(c,i){
      x.font='700 6.8px '+F; var ps=rzPartir(x,c[0],c[1]*k-5); if(ps.length>2){ ps.slice(0,3).forEach(function(p,j){ celda(x,p,i,y+8+j*7,'700 6.4px '+F,RZ.ink2); }); } else if(ps.length>1){ celda(x,ps[0],i,y+10,'700 6.8px '+F,RZ.ink2); celda(x,ps.slice(1).join(' '),i,y+19,'700 6.8px '+F,RZ.ink2); } else celda(x,c[0],i,y+15,'700 6.8px '+F,RZ.ink2); }); }};
  B.push({h:10,sp:true,draw:function(){}});
  B.push({h:22,keep:2,draw:function(x,y){ rzT(x,'Detalle por suerte (más reciente primero)',0,y+15,'700 13px '+RZ.H,RZ.brand); }});
  B.push(hdr);
  if(!D.F.length) B.push({h:22,draw:function(x,y){ rzT(x,'No hay cosechas preliminares con esos filtros.',3,y+14,'8.5px '+F,RZ.ink3); }});
  D.F.forEach(function(f,j){ B.push({h:17,g:'Detalle por suerte',gh:hdr,draw:function(x,y){
    if(j%2){ x.fillStyle='#F7F9F6'; x.fillRect(0,y,W,17); }
    x.strokeStyle=RZ.line; x.lineWidth=0.5; x.beginPath(); x.moveTo(0,y+16.75); x.lineTo(W,y+16.75); x.stroke();
    COS_COLS.forEach(function(c,i){ var col=c[4]==='dif'&&!isNaN(f.dif)?(f.dif<0?'#B3261E':'#2E7D32'):RZ.ink; celda(x,c[2](f,true),i,y+11.5,(c[4]==='suerte'?'700 ':'')+'7.2px '+F,col); }); }}); });
  if(D.F.length) B.push({h:20,draw:function(x,y){ x.fillStyle=RZ.soft; x.fillRect(0,y+1,W,18);
    rzT(x,'Total · '+D.F.length+(D.F.length===1?' suerte':' suertes'),3,y+13,'700 7.8px '+F,RZ.ink); X[0];
    var TV=cosTotal(D); COS_COLS.forEach(function(c,i){ if(c[4]&&TV[c[4]]&&i>2) celda(x,TV[c[4]],i,y+13,'700 7.2px '+F,c[4]==='dif'&&!isNaN(D.dif)?(D.dif<0?'#B3261E':'#2E7D32'):RZ.ink); }); }});
  B.push({h:24,draw:function(x,y){ x.font='7.2px '+F; rzPartir(x,'Ton/Ha = toneladas ÷ área. Variación = Ton/Ha frente al presupuesto. Edad = meses desde la cosecha anterior del OSA hasta la fecha de ingreso. TCHM = Ton/Ha ÷ edad. Datos preliminares, sujetos al OSA.',W).forEach(function(l,j){ rzT(x,l,0,y+12+j*9,'7.2px '+F,RZ.ink3); }); }});
  if(D.F.length){ B.push({h:14,sp:true,draw:function(){}});
    B.push({h:22,keep:1,draw:function(x,y){ rzT(x,'Histórico de TCH por suerte (con la cosecha preliminar ✱)',0,y+15,'700 13px '+RZ.H,RZ.brand); }});
    D.F.forEach(function(f){ B.push(histBloque(f)); }); }
  return {B:B,pie:'Generado el '+fdate(todaySerial())+' · OSA del '+D.osa+' · CañaLabores · Producciones Agrícolas CAVI'};
}
/* Pinta sin sacar de la pantalla la casilla que se está escribiendo: si se reemplaza, el celular
   reinicia el teclado (vuelve a letras) en cada número (15-dic-2026) */
function pintaFocoI(cont,h){ var a=document.activeElement;
  if(!(a&&a.id&&a.tagName==='INPUT'&&/^(search|text|tel|number|)$/.test(a.type)&&cont.contains(a))){ cont.innerHTML=h; return; }
  var tmp=cont.cloneNode(false); tmp.innerHTML=h; if(!tmp.querySelector('#'+a.id.replace(/([^\w-])/g,'\\$1'))){ cont.innerHTML=h; return; } parcheFocoI(cont,tmp,a); }
function parcheFocoI(a,b,keep){ var ac=[].slice.call(a.childNodes), bc=[].slice.call(b.childNodes);
  var ia=-1, ib=-1, i; for(i=0;i<ac.length;i++){ if(ac[i]===keep||(ac[i].nodeType===1&&ac[i].contains(keep))){ ia=i; break; } }
  for(i=0;i<bc.length;i++){ if(bc[i].nodeType===1&&(bc[i].id===keep.id||bc[i].querySelector('#'+keep.id.replace(/([^\w-])/g,'\\$1')))){ ib=i; break; } }
  if(ia<0||ib<0){ a.innerHTML=b.innerHTML; return; }
  var ancla=ac[ia]; ac.forEach(function(n,j){ if(j!==ia)a.removeChild(n); });
  bc.slice(0,ib).forEach(function(n){ a.insertBefore(n,ancla); }); bc.slice(ib+1).forEach(function(n){ a.appendChild(n); });
  if(ancla!==keep)parcheFocoI(ancla,bc[ib],keep); }
function render(){
  if(root.hidden)return;
  build();
  if(U.tab==='cosechas'&&!verCosPrelim())U.tab='lista';
  var COS=U.tab==='cosechas', RES=U.tab==='resumen'||COS, s0=U.solo; if(RES)U.solo=''; var list=filtered(), ed=puedeEditar(); U.solo=s0;
  var hdas={}; ROWS.forEach(function(r){if(enAlcance(r)&&(U.zona==='todas'||(U.zona==='norte')===r.norte))hdas[r.v['Hda']]=1;});
  var fo=ST.osa.fecha?fdate(ST.osa.fecha):'sin fecha';
  var nFil=(U.zona!=='norte'?1:0)+(U.hda?1:0)+(U.tec?1:0)+((U.edMin!==''||U.edMax!=='')?1:0)+((U.ordenToc&&U.orden!=='final')?1:0);
  function mb(a,i,t,tt){ return '<button class="inv-btn" role="menuitem" data-ia="'+a+'" title="'+tt+'">'+ic(i)+'<span class="lbl">'+t+'</span></button>'; }
  var TABS=[['lista','lista','Suertes','Suertes'],['resumen','tab','Resumen y gráficos','Resumen']].concat(verCosPrelim()?[['cosechas','lab','Cosechas preliminares','Cosechas']]:[]), tabA=U.tab||'lista';
  var h='<div class="inv-head"><span class="inv-logo">'+ic('inv',36,2)+'</span><h1><span class="lg">Inventario de suertes</span><span class="co">'+(tabA==='resumen'?'Resumen':tabA==='cosechas'?'Cosechas preliminares':'Inventario')+'</span><small><span class="lg">'+(window.CLAPP&&window.CLAPP.etiqueta?esc(window.CLAPP.etiqueta())+' · ':'')+'</span>OSA del '+fo+'<span class="lg"> · '+ROWS.filter(enAlcance).length+(NB?'':' de '+ROWS.length)+' suertes</span></small></h1>'+dib('pl')+
    (NB?'<span class="inv-red'+(redMal()?' mal':'')+'" role="status">'+redHTML()+'</span>':'')+
    '<div class="inv-mas"><button class="inv-btn" data-ia="mas" aria-expanded="'+!!U.masAb+'" aria-haspopup="true" aria-label="Más opciones" title="Cargar OSA, histórico, Excel Final, usuarios, contraseña y salir">'+ic('menu')+'<span class="lbl">Más</span></button>'+(U.masAb?'<div class="inv-menu" role="menu">'+(
    (puede('cargar_osa')?mb('cargar','sube','Cargar OSA nuevo','Cargar el OSA nuevo (.xlsx)'):'')+
    (puede('cargar_indicadores')?mb('cargarPdf','tab','Cargar histórico (PDF)','Cargar el PDF «Indicadores Globales x Suerte»'):'')+
    (puede('descargar_excel')?mb('excel','baja','Descargar Final.xlsx','Descargar el Excel Final'):'')+
    (puede('administrar_usuarios')?mb('usuarios','gente','Usuarios','Usuarios, roles y grupos de datos'):'')+
    (window.CLAPP&&window.CLAPP.cambiarClave?mb('miClave','llave','Mi contraseña','Cambiar mi contraseña'):'')+
    (window.CLAPP&&window.CLAPP.menu?mb('menu','salir','Salir','Volver al menú de aplicaciones'):window.CLAPP&&window.CLAPP.salir?mb('salir','salir','Salir','Cambiar de usuario'):'')+
    (SOLO?'':mb('cerrar','x','Volver','Volver a la app')))+'</div>':'')+'</div></div>'+
    '<div class="inv-tabs" role="group" aria-label="Secciones">'+TABS.map(function(t){return '<button data-tab="'+t[0]+'" aria-pressed="'+(tabA===t[0])+'">'+ic(t[1],26)+'<span class="lg">'+t[2]+'</span><span class="co">'+t[3]+'</span></button>';}).join('')+'</div>'+
    '<div class="inv-bar"><div class="inv-search">'+ic('busca',24)+'<input id="invQ" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Buscar lote, suerte, sector, variedad…" value="'+esc(U.q)+'" aria-label="Buscar suertes"></div>'+
    '<button class="inv-btn lt inv-filbtn" data-ia="filtros" aria-expanded="'+!!U.filAb+'" title="Zona, hacienda, edad, orden, forma de ver y columnas">'+ic('filtro')+'Filtros'+(nFil?'<b class="inv-nfil">'+nFil+'</b>':'')+'</button>'+
    ((!U.tab||U.tab==='lista')?'<button class="inv-btn lt inv-semi'+(U.semi?' on':'')+'" data-ia="semillero" title="Suertes de 6 a 10 meses, Plantilla a 3 cortes, de la variedad que busque">'+ic('bro')+'Semilleros</button>':'')+
    (function(){ var sh=puedeCompartirArchivos(); if(semActivo())return ''; return '<div class="inv-dl" role="group" aria-label="Enviar la tabla">'+
      (U.tab==='cosechas'?'<button class="inv-btn pri wa" data-ia="compartirCos" data-fmt="png" title="Imagen de las cosechas preliminares, para enviar por WhatsApp">':U.tab==='resumen'?'<button class="inv-btn pri wa" data-ia="compartirResumen" data-fmt="png" title="Imagen del resumen y las gráficas, para enviar por WhatsApp">':'<button class="inv-btn pri wa" data-ia="compartirTabla" data-fmt="png" title="Imagen de la tabla con los filtros puestos (para pocas suertes)">')+ic('img')+'<span><span class="lg">'+(sh?'Enviar ':'Descargar ')+'</span><span class="mi">imagen</span></span>'+'</button>'+
      (U.tab==='cosechas'?'<button class="inv-btn pri wa" data-ia="compartirCos" data-fmt="pdf" title="PDF carta con las cosechas preliminares, para leer o imprimir">':U.tab==='resumen'?'<button class="inv-btn pri wa" data-ia="compartirResumen" data-fmt="pdf" title="PDF carta con el resumen y las gráficas completas, para leer o imprimir">':'<button class="inv-btn pri wa" data-ia="compartirTabla" data-fmt="pdf" title="PDF por páginas con los filtros puestos (mejor para tablas grandes)">')+ic('pdf')+'<span><span class="lg">'+(sh?'Enviar ':'Descargar ')+'</span>PDF</span>'+'</button></div>'; })()+
    (U.filAb?'<div class="inv-filtros">'+'<div class="inv-seg" role="group" aria-label="Zona">'+[['norte','Zona Norte'],['sur','Zona Sur'],['todas','Todas']].map(function(z){return '<button data-zona="'+z[0]+'" aria-pressed="'+(U.zona===z[0])+'">'+z[1]+'</button>';}).join('')+'</div>'+
    '<select id="invHda" aria-label="Hacienda"><option value="">Todas las haciendas</option>'+Object.keys(hdas).sort().map(function(x){return '<option value="'+esc(x)+'"'+(U.hda===x?' selected':'')+'>'+esc(hdaCorta(x))+'</option>';}).join('')+'</select>'+
    (function(){ var ts={}; ROWS.forEach(function(r){ if(enAlcance(r)&&(U.zona==='todas'||(U.zona==='norte')===r.norte)){ var t=tecR(r); if(t)ts[t]=1; } }); if(U.tec)ts[U.tec]=1; var L=Object.keys(ts).sort(); if(!L.length)return ''; return '<select id="invTec" aria-label="Técnico"><option value="">Todos los técnicos</option>'+L.map(function(x){return '<option value="'+esc(x)+'"'+(U.tec===x?' selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select>'; })()+
    '<div class="inv-edad" role="group" aria-label="Filtro por edad"><span class="lb">Edad (meses)</span><input id="invEdMin" type="text" inputmode="decimal" placeholder="desde" value="'+esc(U.edMin)+'" aria-label="Edad desde"><span>a</span><input id="invEdMax" type="text" inputmode="decimal" placeholder="hasta" value="'+esc(U.edMax)+'" aria-label="Edad hasta">'+
      '<select id="invOrden" aria-label="Ordenar">'+[['final','Orden del Final'],['edDesc','Edad: mayor a menor'],['edAsc','Edad: menor a mayor']].map(function(o){return '<option value="'+o[0]+'"'+(ordenEf()===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>'+
      ((U.edMin!==''||U.edMax!==''||(U.ordenToc&&U.orden!=='final'))?'<button class="inv-btn lt" data-ia="limpiarEdad">Quitar</button>':'')+'</div>'+
    '<div class="inv-seg mov" role="group" aria-label="Forma de ver">'+[['tarjetas','Tarjetas'],['tabla','Tabla']].map(function(z){return '<button data-movil="'+z[0]+'" aria-pressed="'+((esMovil()?U.movil:U.pc)===z[0])+'">'+z[1]+'</button>';}).join('')+'</div>'+
    '<div class="inv-seg vis" role="group" aria-label="Columnas">'+[['clave','Columnas clave'],['todas','Las 80 columnas']].map(function(z){return '<button data-vista="'+z[0]+'" aria-pressed="'+(U.vista===z[0])+'">'+z[1]+'</button>';}).join('')+'</div>'+
    (puede('ver_historial')?'<button class="inv-btn lt" data-ia="log">Historial</button>':'')+'</div>':'')+'</div>'+
    (RES?'':kpis(list))+
    (semActivo()?semBarHTML(list):'')+
    (RES?'':'<div class="inv-ley"><span>'+(ordenEf()==='final'?'De mayor a menor edad · renovación al final':'Por edad, '+(ordenEf()==='edAsc'?'de menor a mayor':'de mayor a menor'))+((U.edMin!==''||U.edMax!=='')?' · '+list.length+' suertes '+(U.edMin!==''?'desde '+esc(U.edMin)+' ':'')+(U.edMax!==''?'hasta '+esc(U.edMax)+' ':'')+'meses':'')+'</span><span class="edl"><span>Edad en meses:</span><i class="ed-c e1">menos de 10</i><i class="ed-c e2">10 a 12</i><i class="ed-c e3">12 a 14</i><i class="ed-c e4">14 o más</i></span></div>')+
    '<div class="inv-main">'+(COS?cosechasHTML(list):RES?resumenHTML(list):tableHTML(list)+cardsHTML(list))+
    (RES?'':'<p class="inv-pie"><i class="m-ed"></i>Dato corregido <i class="m-cs"></i>Cosecha digitada <span>'+(puede('registrar_cosecha')||puede('corregir_datos')?'Toque una suerte para registrar su cosecha o corregir datos.':'Toque una suerte para ver su ficha.')+'</span></p>')+'</div>';
  var sc=root.querySelector('.inv-main'), top=sc?sc.scrollTop:0, tw=root.querySelector('.inv-tw'), tl=tw?tw.scrollLeft:0, tt=tw?tw.scrollTop:0, fi0=root.querySelector('.inv-db'), ft=fi0&&render._sel===U.sel?fi0.scrollTop:0;
  var fid=document.activeElement&&/^inv(Q|EdMin|EdMax)$/.test(document.activeElement.id)?document.activeElement.id:null, focusQ=!!fid, caret=focusQ?document.activeElement.selectionStart:0;
  root.classList.toggle('m-tabla',U.movil==='tabla'); root.classList.toggle('e-tarjetas',U.pc==='tarjetas'); root.classList.toggle('v-resumen',U.tab==='resumen'||U.tab==='cosechas');
  pintaFocoI(root,h+drawerHTML()+modalHTML()+(U.toast?'<div class="inv-toast" role="status">'+esc(U.toast)+'</div>':''));
  /* Atrás del celular cierra la ficha de la suerte (él, 2026-12-15: «no hay un botón ni nada para regresar a la tabla») */
  if(U.sel&&!render._hs){ try{history.pushState({invSel:1},'');render._hs=1;}catch(e){} } else if(!U.sel&&render._hs){ render._hs=0; if(history.state&&history.state.invSel){ render._skip=1; try{history.back();}catch(e){} } }
  fi0=root.querySelector('.inv-db'); if(fi0)fi0.scrollTop=ft; render._sel=U.sel; /* la ficha no salta arriba al guardar o al escoger un año */
  sc=root.querySelector('.inv-main'); if(sc)sc.scrollTop=top; tw=root.querySelector('.inv-tw'); if(tw){tw.scrollLeft=tl;tw.scrollTop=tt;}
  if(focusQ&&document.activeElement!==document.getElementById(fid)){var q=document.getElementById(fid); q.focus(); try{q.setSelectionRange(caret,caret);}catch(e){}}
}
function rowByKey(k){for(var i=0;i<ROWS.length;i++)if(ROWS[i].k===k)return ROWS[i];return null;}
function osaVal(k,f){var o=null; osaRows().some(function(x){if(keyOf(x['Hda'],x['Lote'])===k){o=x;return true;}return false;}); return o?o[f]:null;}

/* ================= Lector del PDF «Indicadores Globales x Suerte» =================
   El PDF trae una página por suerte. Dentro de cada página el texto viene en orden:
   campo · "Fecha de Corte:" · tabla (año, TCH, TCHM, edad, corte) · … · "Suerte:" código fecha.
   Se lee sin librerías: se descomprimen los flujos de la página y se toman los textos. */
function latin1(b){ var s='',CH=8192; for(var i=0;i<b.length;i+=CH)s+=String.fromCharCode.apply(null,b.subarray(i,i+CH)); return s; }
function pdfDesc(str){ return str.replace(/\\([0-7]{1,3})/g,function(m,o){return String.fromCharCode(parseInt(o,8));}).replace(/\\(.)/g,'$1'); }
function pdfTextos(t){
  var re=/\[((?:\\.|[^\]\\])*)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*Tj|\b(Td|TD|Tm|T\*|ET|BT)\b/g, m, out=[], prev=false;
  while((m=re.exec(t))){
    if(m[3]){prev=false;continue;}
    var s;
    if(m[1]!=null){ s=''; var r2=/\(((?:\\.|[^\\)])*)\)/g, q; while((q=r2.exec(m[1])))s+=q[1]; } else s=m[2];
    s=pdfDesc(s);
    if(prev&&out.length)out[out.length-1]+=s; else out.push(s);
    prev=true;
  }
  return out;
}
function pdfPagina(tk){
  var i=tk.indexOf('No Cte'), filas=[];
  if(i<0)return null; i++;
  var ANO=/^\d\.\d{3}$/, ENT=/^\d+$/, DEC=/^-?[\d,]+$/;
  while(i+4<tk.length&&ANO.test(tk[i])&&ENT.test(tk[i+1])&&DEC.test(tk[i+2])&&DEC.test(tk[i+3])&&ENT.test(tk[i+4])){
    filas.push([+tk[i].replace('.',''),+tk[i+1],parseFloat(tk[i+2].replace(',','.')),parseFloat(tk[i+3].replace(',','.')),+tk[i+4]]); i+=5; }
  var j=tk.indexOf('Suerte:'); if(j<0)return null;
  var fecha=null; for(var k=j+1;k<Math.min(tk.length,j+4);k++)if(/^\d{4}-\d\d-\d\d$/.test(tk[k])){fecha=tk[k];break;}
  return {campo:String(tk[0]||'').trim(),suerte:String(tk[j+1]||'').trim(),fecha:fecha,filas:filas};
}
function inflar(bytes){
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('Este navegador es muy antiguo para leer el PDF. Actualice Chrome o Safari.'));
  var ds=new DecompressionStream('deflate'), w=ds.writable.getWriter();
  w.write(bytes).catch(function(){}); w.close().catch(function(){});
  return new Response(ds.readable).arrayBuffer().then(function(ab){return latin1(new Uint8Array(ab));});
}
function leerIndicadoresPDF(buf,avance){
  var b=new Uint8Array(buf), txt=latin1(b);
  if(txt.slice(0,5)!=='%PDF-')return Promise.reject(new Error('El archivo no es un PDF.'));
  var re=/stream\r?\n/g, m, trozos=[];
  while((m=re.exec(txt))){
    if(txt.slice(m.index-3,m.index)==='end')continue; /* es «endstream», no el inicio de un flujo */
    var ini=m.index+m[0].length, dic=txt.slice(Math.max(0,m.index-260),m.index);
    if(/\/Length1|\/Subtype\s*\/Image/.test(dic.slice(dic.lastIndexOf('<<'))))continue;
    var L=/\/Length\s+(\d+)(?!\s+\d+\s+R)\s*[\/>]/.exec(dic.slice(dic.lastIndexOf('<<'))), fin;
    if(L)fin=ini+(+L[1]); else { fin=txt.indexOf('endstream',ini); if(txt[fin-1]==='\n')fin--; if(txt[fin-1]==='\r')fin--; }
    trozos.push([ini,fin]); re.lastIndex=fin;
  }
  var pags=[], i=0;
  function sig(){
    if(i>=trozos.length)return Promise.resolve(pags);
    var t=trozos[i++];
    return inflar(b.subarray(t[0],t[1])).then(function(s){
      if(s.indexOf('Fecha de Corte')>=0){ var p=pdfPagina(pdfTextos(s)); if(p&&p.suerte)pags.push(p); }
    },function(){}).then(function(){ if(avance&&i%25===0)avance(i,trozos.length,pags.length); return sig(); });
  }
  return sig();
}
/* Convierte las páginas en el histórico de la app (solo los campos que están en el inventario) */
function planIndicadores(pags,nombre){
  build();
  var hdas={}; ROWS.forEach(function(r){ hdas[norm(String(r.v['Hda']).replace(/^\d+\s+/,'').trim())]=r.v['Hda']; });
  var suertes={}, otros={}, fechas={};
  pags.forEach(function(p){
    if(p.fecha)fechas[p.fecha]=(fechas[p.fecha]||0)+1;
    var h=hdas[norm(p.campo)];
    if(!h){ if(p.campo&&p.campo!=='Campo')otros[p.campo]=(otros[p.campo]||0)+1; return; }
    if(!p.filas.length)return;
    suertes[h+'|'+nlote(p.suerte)]=p.filas.slice().sort(function(a,b){return a[0]-b[0];});
  });
  var fecha=Object.keys(fechas).sort(function(a,b){return fechas[b]-fechas[a];})[0]||null;
  var act=indInfo().suertes||{}, nuevas=0, conAnos=0, cambiadas=0, anos={};
  Object.keys(suertes).forEach(function(k){ var a=act[k], n=suertes[k]; n.forEach(function(f){anos[f[0]]=1;});
    if(!a){nuevas++;return;}
    var ya={}; a.forEach(function(f){ya[f[0]]=f;});
    if(n.some(function(f){return !ya[f[0]];}))conAnos++;
    else if(JSON.stringify(n)!==JSON.stringify(a))cambiadas++; });
  var cubiertas=ROWS.filter(function(r){return suertes[r.k];}).length;
  var sinHist=ROWS.filter(function(r){return !suertes[r.k];}).map(function(r){return r.k;});
  var ys=Object.keys(anos).map(Number).sort();
  return {nombre:nombre,fecha:fecha,paginas:pags.length,suertes:suertes,total:Object.keys(suertes).length,cubiertas:cubiertas,inventario:ROWS.length,
    sinHist:sinHist,otros:otros,nuevas:nuevas,conAnos:conAnos,cambiadas:cambiadas,desde:ys[0],hasta:ys[ys.length-1],fechaAnt:indInfo().fecha};
}
function aplicarIndicadores(pl){
  ST.ind={fuente:pl.nombre,fecha:pl.fecha,cargado:new Date().toISOString().slice(0,10),suertes:pl.suertes};
  logAdd('—','Histórico de producción cargado',pl.fechaAnt||'',pl.nombre+' ('+(pl.fecha||'sin fecha')+')');
  save(); indRefrescar();
}
/* ================= Productividad histórica (Indicadores Globales x Suerte) ================= */
/* Histórico vigente: el último PDF cargado en la app o, si no hay, el de partida (2 feb 2026) */
var IND={};
function indInfo(){ var c=ST.ind, b=window.INV_IND; if(c&&b&&b.fecha&&c.fecha&&b.fecha>c.fecha)return b; return c||b||{suertes:{}}; } /* gana el reporte más reciente */
function indRefrescar(){ IND=indInfo().suertes||{}; PROM=null; }
var METR={tch:{i:1,n:'TCH',u:'t/ha',d:0,t:'Toneladas de caña por hectárea'},tchm:{i:2,n:'TCHM',u:'t/ha/mes',d:1,t:'TCH dividido por la edad de corte'},edad:{i:3,n:'Edad',u:'meses',d:1,t:'Edad de la caña al corte'}};
function fechaInd(){ var f=indInfo().fecha; if(!f)return '—'; var p=String(f).split('-'); return p.length===3?(+p[2])+' '+MES3[+p[1]-1]+' '+p[0]:f; }
function histDe(k){ return IND[k]||null; }
/* Promedio por hacienda y año, de todas las suertes del reporte */
var PROM=null;
indRefrescar();
function promedios(){
  if(PROM)return PROM; PROM={};
  Object.keys(IND).forEach(function(k){ var h=k.split('|')[0]; IND[k].forEach(function(f){ var y=f[0], p=(PROM[h]=PROM[h]||{}), a=(p[y]=p[y]||[0,0,0,0,0]); a[0]++; a[1]+=f[1]; a[2]+=f[2]; a[3]+=f[3]; }); });
  Object.keys(PROM).forEach(function(h){ Object.keys(PROM[h]).forEach(function(y){ var a=PROM[h][y]; PROM[h][y]=[a[0],a[1]/a[0],a[2]/a[0],a[3]/a[0]]; }); });
  return PROM;
}
/* Ciclos: empieza uno nuevo cuando el número de corte vuelve a 1 o baja (renovación) */
function ciclos(h){ var c=[], cur=null; h.forEach(function(f,i){ if(i===0||f[4]<=h[i-1][4]){ cur=[]; c.push(cur);} cur.push(f); }); return c; }
function puesto(k,anio){
  var hda=k.split('|')[0], lista=[];
  Object.keys(IND).forEach(function(x){ if(x.split('|')[0]!==hda)return; IND[x].forEach(function(f){ if(f[0]===anio)lista.push([x,f[1]]); }); });
  lista.sort(function(a,b){return b[1]-a[1];}); for(var i=0;i<lista.length;i++)if(lista[i][0]===k)return [i+1,lista.length]; return null;
}
function pctTxt(v){ return (v>0?'+':'')+nf(v*100,0)+'%'; }
function sparkHTML(k){
  var h=histDe(k); if(!h||h.length<2)return h&&h.length?'<span class="spk-1">'+h[0][1]+'</span>':'';
  var xs=h.slice(-8), mn=Math.min.apply(null,xs.map(function(f){return f[1];})), mx=Math.max.apply(null,xs.map(function(f){return f[1];})), W=64, H=20, rg=(mx-mn)||1;
  var pts=xs.map(function(f,i){return [2+i*(W-4)/(xs.length-1), H-3-(f[1]-mn)/rg*(H-6)];});
  var last=xs[xs.length-1][1], prev=xs[xs.length-2][1], cls=last>=prev?'up':'down';
  return '<svg class="spk '+cls+'" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="TCH últimos años: '+xs.map(function(f){return f[0]+' '+f[1];}).join(', ')+'"><polyline points="'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ')+'"/><circle cx="'+pts[pts.length-1][0].toFixed(1)+'" cy="'+pts[pts.length-1][1].toFixed(1)+'" r="2.4"/></svg><span class="spk-n">'+last+'</span>';
}
function prodHTML(r){
  var h=histDe(r.k);
  if(!h||!h.length) return '<section class="prod"><h3>Productividad histórica</h3><p class="prod-empty">Esta suerte no aparece en el reporte de Indicadores Globales (2 feb 2026).</p></section>';
  var m=METR[U.met]||METR.tch, mi=m.i, hda=r.k.split('|')[0], P=promedios()[hda]||{};
  var cs=ciclos(h), act=cs[cs.length-1], ult=h[h.length-1], co=ST.cosechas[r.k];
  /* La cosecha digitada en la app se muestra como el año en curso */
  var serie=h.map(function(f){return {y:f[0],v:f[mi],f:f,ciclo:cs.indexOf(cs.filter(function(c){return c.indexOf(f)>=0;})[0]),nuevo:false};});
  if(co&&co.ton!=null){ var a=num(r.v['Area']), tha=a>0?co.ton/a:NaN, em=typeof r.v['Fecha Ult. Cosecha']==='number'?(co.fecha-r.v['Fecha Ult. Cosecha'])/(365/12):NaN;
    var vv=mi===1?tha:mi===2?(em>0?tha/em:NaN):em; var yy0=sd(co.fecha).getUTCFullYear(), cc0=num(r.v['Numero Cortes']); if(!isNaN(vv)){ serie=serie.filter(function(x){ return !(x.y===yy0&&(isNaN(cc0)||x.f[4]===cc0)); }); } if(!isNaN(vv)) serie.push({y:sd(co.fecha).getUTCFullYear(),v:vv,f:[sd(co.fecha).getUTCFullYear(),Math.round(tha),em>0?tha/em:null,em,r.v['Numero Cortes']],ciclo:cs.length-1,nuevo:true}); }
  var sel=U.indSel!=null&&U.indSel<serie.length?U.indSel:serie.length-1, s=serie[sel];
  /* KPIs */
  var promAct=act.reduce(function(t,f){return t+f[1];},0)/act.length, mejor=h.reduce(function(b,f){return f[1]>b[1]?f:b;},h[0]);
  var ph=P[ult[0]], vsH=ph?(ult[1]-ph[1])/ph[1]:null, pz=puesto(r.k,ult[0]);
  var baja=0; for(var i=h.length-1;i>0&&h[i][1]<h[i-1][1]&&h[i][4]>h[i-1][4];i--)baja++;
  var p27=num(r.v['PPTO 2027']);
  var frase='Último corte ('+ult[0]+', corte '+ult[4]+'): <b>'+ult[1]+' TCH</b> y '+nf(ult[2],1)+' TCHM'+(vsH!=null?', '+(Math.abs(vsH)<0.03?'en línea con':(vsH>0?nf(vsH*100,0)+'% por encima del':nf(-vsH*100,0)+'% por debajo del'))+' promedio de '+esc(hdaCorta(hda))+' ese año':'')+'.'+
    (baja>=2?' <span class="prod-alert">Lleva '+baja+' cortes seguidos bajando.</span>':'')+
    (!isNaN(p27)&&p27>0?' El PPTO 2027 ('+p27+' TCH) está '+(p27>=promAct?nf((p27/promAct-1)*100,0)+'% por encima':nf((1-p27/promAct)*100,0)+'% por debajo')+' del promedio del ciclo actual.':'');
  var kp=[
    ['Último corte',ult[1]+' <small>TCH</small>',ult[0]+' · corte '+ult[4]+' · '+nf(ult[3],1)+' meses'],
    ['Promedio ciclo actual',nf(promAct,0)+' <small>TCH</small>',act.length+(act.length===1?' corte':' cortes')+' desde '+act[0][0]],
    ['Mejor año',mejor[1]+' <small>TCH</small>',mejor[0]+' · corte '+mejor[4]],
    ['Puesto en '+esc(hdaCorta(hda)),pz?pz[0]+' <small>de '+pz[1]+'</small>':'—','por TCH en '+ult[0]]
  ];
  /* Gráfica */
  var mv=esMovil(), W=mv?350:620, H=mv?230:250, L=34, R=6, T=16, B=38, n=serie.length, bw=Math.min(46,(W-L-R)/n*0.68), nums='';
  var vals=serie.map(function(x){return x.v;}).concat(serie.map(function(x){var p=P[x.y];return p?p[mi]:null;}).filter(function(x){return x!=null;}));
  if(mi===1&&!isNaN(p27)&&p27>0)vals.push(p27);
  var lo=Math.min.apply(null,vals), hi=Math.max.apply(null,vals); lo=Math.max(0,Math.floor((lo-(hi-lo)*0.25)/(mi===1?10:1))*(mi===1?10:1)); hi=Math.ceil((hi+(hi-lo)*0.08)/(mi===1?10:1))*(mi===1?10:1); if(hi===lo)hi=lo+1;
  function X(i){return L+(i+0.5)*(W-L-R)/n;} function Y(v){return T+(1-(v-lo)/(hi-lo))*(H-T-B);}
  var g='', step=(hi-lo)/4;
  for(var q=0;q<=4;q++){ var gv=lo+step*q; g+='<line class="gl" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(gv).toFixed(1)+'" y2="'+Y(gv).toFixed(1)+'"/><text class="ax" x="'+(L-6)+'" y="'+(Y(gv)+4).toFixed(1)+'" text-anchor="end">'+nf(gv,mi===1?0:1)+'</text>'; }
  serie.forEach(function(x,i){ if(i>0&&(x.nuevo?(x.f[4]!=null&&serie[i-1].f[4]!=null&&x.f[4]<=serie[i-1].f[4]):x.ciclo!==serie[i-1].ciclo)){ var xx=(X(i)+X(i-1))/2; g+='<line class="ren" x1="'+xx.toFixed(1)+'" x2="'+xx.toFixed(1)+'" y1="'+T+'" y2="'+(H-B)+'"/><text class="ren-t" x="'+(xx+3).toFixed(1)+'" y="'+(T+9)+'">Renov.</text>'; } });
  serie.forEach(function(x,i){ var y=Y(x.v), alta=(H-B)-y>22; if(n<=12)nums+='<text class="bv'+(alta?' en':'')+(x.nuevo?' nuevo':'')+(x.ciclo===cs.length-1?' act':'')+(i===sel?' sel':'')+'" x="'+X(i).toFixed(1)+'" y="'+(alta?y+17:y-5).toFixed(1)+'" text-anchor="middle">'+nf(x.v,m.d)+'</text>'; var cls='bar'+(x.ciclo===cs.length-1?' act':'')+(x.nuevo?' nuevo':'')+(i===sel?' sel':'');
    g+='<g class="bg" data-iy="'+i+'" tabindex="0" role="button" aria-label="'+x.y+': '+nf(x.v,m.d)+' '+m.n+(x.nuevo?' (cosecha digitada)':'')+'"><rect class="hit" x="'+(X(i)-(W-L-R)/n/2).toFixed(1)+'" y="'+T+'" width="'+((W-L-R)/n).toFixed(1)+'" height="'+(H-T-B)+'"/>'+
      '<rect class="'+cls+'" x="'+(X(i)-bw/2).toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(1,(H-B)-y).toFixed(1)+'" rx="3"/>'+
      '<text class="ax'+(i===sel?' axs':'')+'" x="'+X(i).toFixed(1)+'" y="'+(H-B+16)+'" text-anchor="middle">'+((W-L-R)/n<36?"'"+String(x.y).slice(2):x.y)+'</text>'+
      '<text class="ax cn" x="'+X(i).toFixed(1)+'" y="'+(H-B+32)+'" text-anchor="middle">'+(x.nuevo?'C'+(x.f[4]==null?'?':x.f[4])+' ✱':'C'+x.f[4])+'</text></g>'; });
  var pl=serie.map(function(x,i){var p=P[x.y];return p?[X(i),Y(p[mi])]:null;}).filter(Boolean);
  if(pl.length>1) g+='<polyline class="avg" points="'+pl.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ')+'"/>';
  pl.forEach(function(p){ g+='<circle class="avgp" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="2.6"/>'; });
  if(mi===1&&!isNaN(p27)&&p27>0){ var yp=Y(p27); g+='<line class="ppto" x1="'+L+'" x2="'+(W-R)+'" y1="'+yp.toFixed(1)+'" y2="'+yp.toFixed(1)+'"/>'; }
  g+=nums; /* los números van encima de las líneas; el valor del PPTO se lee en la leyenda */
  /* Detalle del año elegido */
  var ps=P[s.y], det='<div class="prod-det"><b>'+s.y+(s.nuevo?' · cosecha digitada en la app':' · corte '+s.f[4])+'</b><div class="prod-dg">'+
    '<span><small>TCH</small>'+(s.f[1]!=null?nf(s.f[1],0):'—')+'</span><span><small>TCHM</small>'+(s.f[2]!=null?nf(s.f[2],2):'—')+'</span><span><small>Edad</small>'+(s.f[3]!=null&&!isNaN(s.f[3])?nf(s.f[3],1)+' m':'—')+'</span>'+
    '<span><small>vs promedio finca año</small>'+(ps&&!s.nuevo?'<em class="'+(s.f[1]>=ps[1]?'pos':'neg')+'">'+pctTxt((s.f[1]-ps[1])/ps[1])+'</em>':'—')+'</span></div>'+
    (ps&&!s.nuevo?'<p>Promedio de '+esc(hdaCorta(hda))+' en '+s.y+': '+nf(ps[1],0)+' TCH · '+nf(ps[2],1)+' TCHM ('+ps[0]+' suertes).</p>':'')+'</div>';
  return '<section class="prod"><div class="prod-h"><h3>Productividad histórica</h3><span class="prod-src">Indicadores Globales, reporte del '+esc(fechaInd())+' · '+h[0][0]+'–'+ult[0]+'</span></div>'+
    '<p class="prod-frase">'+frase+'</p>'+
    '<div class="prod-kpis">'+kp.map(function(x){return '<div><span>'+x[0]+'</span><b>'+x[1]+'</b><small>'+x[2]+'</small></div>';}).join('')+'</div>'+
    '<div class="prod-seg" role="group" aria-label="Indicador">'+Object.keys(METR).map(function(k){return '<button data-im="'+k+'" aria-pressed="'+((U.met||'tch')===k)+'" title="'+METR[k].t+'">'+METR[k].n+'</button>';}).join('')+'</div>'+
    '<svg class="prod-ch" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+m.n+' por año de la suerte">'+g+'</svg>'+
    '<div class="prod-leg"><span><i class="lg-sel"></i>Año escogido</span><span><i class="lg-act"></i>Ciclo actual</span>'+(cs.length>1?'<span><i class="lg-old"></i>Ciclos anteriores</span>':'')+'<span><i class="lg-avg"></i>Promedio '+esc(hdaCorta(hda))+'</span>'+(mi===1&&!isNaN(p27)&&p27>0?'<span><i class="lg-ppto"></i>PPTO 2027: '+p27+'</span>':'')+(co?'<span><i class="lg-new"></i>Cosecha digitada (✱)</span>':'')+'</div>'+
    det+
    '<details class="prod-tab"><summary>Ver la tabla por año</summary><div class="inv-tw" style="max-height:none"><table><thead><tr><th>Año</th><th class="n">TCH</th><th class="n">TCHM</th><th class="n">Edad</th><th class="n">Corte</th><th class="n">vs promedio finca año</th></tr></thead><tbody>'+
      h.slice().reverse().map(function(f){var p=P[f[0]];return '<tr><td>'+f[0]+'</td><td class="n">'+f[1]+'</td><td class="n">'+nf(f[2],1)+'</td><td class="n">'+nf(f[3],1)+'</td><td class="n">'+f[4]+'</td><td class="n">'+(p?'<span class="'+(f[1]>=p[1]?'pos':'neg')+'">'+pctTxt((f[1]-p[1])/p[1])+'</span>':'')+'</td></tr>';}).join('')+'</tbody></table></div></details></section>';
}
function drawerHTML(){
  if(!U.sel)return '';
  var r=rowByKey(U.sel); if(!r)return '';
  if(!enAlcance(r))return '';
  var pc=puede('registrar_cosecha'), pp27=puede('editar_ppto'), pcor=puede('corregir_datos'), co=ST.cosechas[r.k]||{}, dis=pc?'':' disabled';
  var cortesOSA=osaVal(r.k,'Numero Cortes'), cortesTxt=(isNaN(num(cortesOSA))?'sin dato':cortesOSA)+' → '+cortesTrasCosecha(cortesOSA);
  var yaSumo=ST.edits[r.k]&&ST.edits[r.k]['Numero Cortes'];
  var vtx=U.tab==='resumen'?'Volver al resumen':U.tab==='cosechas'?'Volver a las cosechas':'Volver a la lista';
  U.abre=U.abre||{};
  /* Renglón que se abre: título, dato en una línea y contenido */
  function plegar(k,ico,t,s,body,def){ var ab=U.abre[k]==null?!!def:U.abre[k]; return '<details class="inv-pl" data-pl="'+k+'"'+(ab?' open':'')+'><summary>'+ic(ico,28)+'<span><b>'+t+'</b><small>'+s+'</small></span>'+ic('der',20,3)+'</summary><div class="inv-plb">'+body+'</div></details>'; }
  var ren=esRenov(r.v['Variedad']);
  var h='<div class="inv-velo" data-ia="cerrarSel" aria-hidden="true"></div><aside class="inv-drawer" aria-label="Lote '+esc(r.v['Lote'])+', suerte '+esc(r.v['Suerte Ing.'])+'"><div class="inv-dh"><button class="inv-btn lt inv-back" data-ia="cerrarSel" title="'+vtx+'">'+ic('atras',20,3.5)+'Volver</button><h2>'+esc(r.v['Lote'])+
    '<small><span class="lg">Suerte </span>'+subLote(r)+'</small></h2>'+dib('pm')+'<button class="inv-x" data-ia="cerrarSel" aria-label="Cerrar">'+ic('x',22,3)+'</button></div><div class="inv-db"><div class="inv-c1">'+
    '<div class="inv-chs">'+edHTML(r,' meses')+(r.v['Z. Agro']?'<span class="pil pt">'+esc(r.v['Z. Agro'])+'</span>':'')+(ren?'':'<span class="pil so">'+(esPlantilla(r)?'Plantilla':'Soca · corte '+esc(r.v['Numero Cortes']))+'</span>')+etiquetas(r)+'</div>'+
    '<p class="inv-res1"><b>'+esc(r.v['Variedad'])+'</b> · '+fmtCell('Area',r.v['Area'])+' ha · '+esc(hdaCorta(r.v['Hda']))+' · '+(r.norte?'Zona Norte':'Zona Sur')+' '+plantaHTML(r.v['Planta Cosecha'])+'</p>';
  /* Productividad histórica (primero: es lo que más se consulta) */
  var prodBox=prodHTML(r);
  /* Solo consulta: sin formularios, solo los datos */
  if(!pc&&!pp27&&!pcor) h+='<p class="inv-ro">Solo consulta: su rol puede ver los datos de esta suerte, pero no editarlos.</p>';
  h+=prodBox+'</div><div class="inv-c2">';
  /* Cosecha */
  /* Tecnólogos: sin el cuadro de cosecha (2026-12-09, pedido de él) */
  if(!pc){ if(!esTecnologo()) h+=cosechaLectura(r,co); } else h+='<section class="inv-box cose"><h3>Registrar cosecha</h3>'+
    '<div class="inv-g2"><div class="inv-f"><label for="cTon">Toneladas totales</label><input id="cTon" inputmode="decimal" value="'+esc(co.ton!=null?co.ton:co.tonI!=null?co.tonI:'')+'" placeholder="Ej. 1313,68"'+dis+'></div>'+
    '<div class="inv-f"><label for="cPp">Presupuesto (TCH)</label><input id="cPp" inputmode="decimal" value="'+esc(co.ppto==null?'':co.ppto)+'" placeholder="Ej. 105"'+dis+'></div></div>'+
    cortesFormHTML(r,co,dis)+
    '<div class="inv-chk">'+(yaSumo&&r.mark['Numero Cortes']==='ed'?'Número de cortes corregido a mano: '+esc(yaSumo.v):(iniciada(co)?'Al terminar la cosecha, la suerte pasa de '+esc(corteFrase(cortesOSA))+' a corte '+cortesTrasCosecha(cortesOSA):ST.cosechas[r.k]&&r.mark['Numero Cortes']!=='cos'?'El OSA ya incluye esta cosecha: sigue en '+esc(corteFrase(r.v['Numero Cortes'])):ST.cosechas[r.k]?'La suerte quedó en corte '+cortesTrasCosecha(cortesOSA)+' (antes '+esc(corteFrase(cortesOSA))+')':'Al guardar, la suerte pasa de '+esc(corteFrase(cortesOSA))+' a corte '+cortesTrasCosecha(cortesOSA)))+'</div>'+
    '<div class="inv-res" id="cRes">'+(iniciada(co)?resHTML(r,co.tonI,co.ppto,co.partes[co.partes.length-1].f,haCorte(co.partes)):resHTML(r,co.ton,co.ppto,co.fecha))+'</div>'+
    '<p id="cErr" class="cos-er" role="alert" hidden></p>'+
    (pc?'<div class="inv-row"><button class="inv-btn lt pri" data-ia="guardarCos" style="flex:1">'+ic('ok',20,3.5)+'Guardar cosecha</button>'+(ST.cosechas[r.k]?'<button class="inv-btn lt bad" data-ia="borrarCos">Borrar</button>':'')+'</div>':'')+
    '<div class="hint" style="font-size:12.5px;color:var(--ink-3)">Se conserva hasta que llegue un OSA que ya traiga esta cosecha.</div></section>';
  /* PPTO 2027 */
  var pv=r.v['PPTO 2027']; if(pp27) h+=plegar('p27','tab','PPTO 2027',pv==null||pv===''?'Sin dato':esc(pv)+(isNaN(num(pv))?'':' TCH'),'<div class="inv-row"><div class="inv-f" style="flex:1"><input id="p27" aria-label="PPTO 2027 en TCH" inputmode="decimal" value="'+esc(r.v['PPTO 2027']==null?'':r.v['PPTO 2027'])+'" placeholder="TCH presupuestado o «Reno»"'+(pp27?'':' disabled')+'></div>'+(pp27?'<button class="inv-btn lt pri" data-ia="guardarP27">Guardar</button>':'')+'</div>');
  /* Área de campo */
  var acB=areaCampoHTML(r,pcor), acV=r.mark['Area']==='ed', oaA=num(osaVal(r.k,'Area')); if(acB)h+=plegar('area','mapa','Área de campo',acV?nf(num(r.v['Area']),2)+' ha · OSA: '+(isNaN(oaA)?'sin dato':nf(oaA,2)+' ha'):'OSA: '+(isNaN(oaA)?'sin dato':nf(oaA,2)+' ha'),acB,acV&&!pcor);
  /* Correcciones */
  var nCo=EDITABLES.filter(function(e){return r.mark[e[0]]==='ed';}); if(pcor) h+=plegar('corr','lap','Corregir datos del OSA',nCo.length?(nCo.length===1?'Corregido: ':'Corregidos: ')+nCo.map(function(e){return e[1];}).join(', '):'Sin correcciones',EDITABLES.map(function(e){
      var f=e[0], o=osaVal(r.k,f), m=r.mark[f], cur=r.v[f];
      var val=e[2]==='date'?(typeof cur==='number'?isoOf(cur):''):(cur==null?'':cur);
      return '<div class="inv-ed"><div class="inv-f"><label for="e_'+CI[f]+'">'+e[1]+'</label><input id="e_'+CI[f]+'" data-f="'+esc(f)+'" '+(e[2]==='date'?'type="date"':(e[2]==='num'?'inputmode="decimal"':''))+' value="'+esc(val)+'"'+(pcor?'':' disabled')+'>'+
        '<span class="osa">OSA: '+esc(e[2]==='date'?fdate(o):(o==null?'—':o))+(m==='ed'?' · <b>corregido</b>':'')+(m==='old'?' · el OSA ya cambió, se usa el del OSA':'')+'</span></div>'+
        (pcor?'<div class="inv-row">'+(m==='ed'?'<button class="inv-btn lt" data-ia="revert" data-f="'+esc(f)+'" title="Volver al valor del OSA">Volver al OSA</button>':'')+'<button class="inv-btn lt pri" data-ia="corregir" data-f="'+esc(f)+'">Guardar</button></div>':'')+'</div>';
    }).join('')+'<div class="hint" style="font-size:12.5px;color:var(--ink-3)">La corrección se mantiene mientras el OSA siga trayendo el valor viejo.</div>');
  /* Todos */
  /* Solo columnas con dato: se ocultan vacías, '.' y '-' del OSA */
  var llenas=COLS.filter(function(c){ var v=r.v[c[0]]; if(c[0]==='Numero Cortes')return true; if(v==null)return false; var t=String(v).trim(); return t!==''&&t!=='.'&&t!=='-'&&fmtCell(c[0],v)!==''; });
  h+=plegar('todos','lista','Ver todos los datos',llenas.length+' de '+COLS.length+' columnas con dato','<dl class="inv-all">'+llenas.map(function(c){return '<dt>'+esc(c[0])+'</dt><dd>'+fmtCell(c[0],r.v[c[0]])+'</dd>';}).join('')+'</dl>',!pc&&!pp27&&!pcor);
  var lgT=ST.log.filter(function(x){return x.k===r.k;}), lg=lgT.slice(0,15);
  if(lg.length)h+=plegar('log','reloj','Cambios en esta suerte',lgT.length>15?'Los últimos 15':lg.length+(lg.length===1?' cambio':' cambios'),'<div class="inv-log">'+lg.map(logLine).join('')+'</div>');
  return h+'<button class="inv-btn lt inv-back2" data-ia="cerrarSel">'+ic('atras',20,3.5)+vtx+'</button></div></div></aside>';
}
/* Cortes de la cosecha: fecha y hectáreas de cada uno, y si quedó terminada (T) o iniciada (I) */
function cortesFormHTML(r,co,dis){
  var a=num(r.v['Area']), ps=co.partes||[{f:co.fecha||todaySerial(),ac:a}], ini=iniciada(co), falta=isNaN(a)?NaN:Math.round((a-haCorte(ps))*100)/100;
  function hv(x){ return isNaN(x)||x==null?'':String(Math.round(x*100)/100).replace('.',','); }
  function fila(p,i,mas){ var n=ps.length>1||mas?'Corte '+(i+1)+': f':'F'; return '<div class="inv-g2 cos-g"'+(mas?' id="cMas" hidden':'')+'><div class="inv-f"><label for="cFe'+i+'">'+n+'echa '+(ps.length>1||mas?'de ingreso':'último ingreso al ingenio')+'</label><input id="cFe'+i+'" type="date" value="'+isoOf(p.f)+'"'+dis+'></div>'+
    '<div class="inv-f"><label for="cAc'+i+'">Área cosechada (ha)</label><input id="cAc'+i+'" inputmode="decimal" value="'+hv(p.ac)+'"'+dis+'></div></div>'; }
  return ps.map(function(p,i){return fila(p,i,false);}).join('')+(ini?fila({f:todaySerial(),ac:falta>0?falta:NaN},ps.length,true)+(dis?'':'<button class="inv-btn lt" data-ia="cosMas">+ Registrar otro corte</button>'):'')+
    '<div id="cSt">'+cosEstadoHTML(r,ps,co.ti||'I',dis)+'</div>'; }
/* Con toda el área cortada es T; con menos se pregunta, y se sugiere I */
function cosEstado(r,ps,ti){ var a=num(r.v['Area']); return isNaN(a)||haCorte(ps)>=a-0.011?'T':(ti==='T'?'T':'I'); }
function cosEstadoHTML(r,ps,ti,dis){ var a=num(r.v['Area']), q=haCorte(ps);
  if(isNaN(a)||q>=a-0.011)return '<p class="cos-st"><b>T</b> Cosecha terminada: toda la suerte</p>';
  return '<fieldset class="cos-ti"><legend>Se cortaron '+nf(q,2)+' de '+nf(a,2)+' ha. ¿La cosecha terminó?</legend>'+[['I','No, quedó iniciada: faltan '+nf(a-q,2)+' ha por cortar'],['T','Sí, terminó: no se corta más']].map(function(o){ return '<label><input type="radio" name="cTi" value="'+o[0]+'"'+((ti==='T'?'T':'I')===o[0]?' checked':'')+(dis||'')+'><span><b>'+o[0]+'</b> '+o[1]+'</span></label>'; }).join('')+'</fieldset>'; }
function leerCortes(){ var ps=[], i=0, e; while((e=document.getElementById('cFe'+i))){ if(!e.closest('[hidden]'))ps.push({f:serialOfIso(e.value),ac:num(val('cAc'+i))}); i++; } return ps; }
function cosechaLectura(r,co){
  var p27=r.v['PPTO 2027'];
  var h='<section class="inv-box"><h3>Cosecha</h3>';
  if(iniciada(co))h+='<p style="margin:0"><b>I · Cosecha iniciada.</b> Cortado: '+esc(partesTxt(co.partes))+'. Faltan '+nf(num(r.v['Area'])-haCorte(co.partes),2)+' ha.</p>';
  else if(co&&co.ton!=null){
    h+='<dl class="inv-all"><dt>Toneladas totales</dt><dd>'+nf(co.ton,2)+'</dd><dt>Presupuesto (TCH)</dt><dd>'+(co.ppto===''||co.ppto==null?'—':esc(co.ppto))+'</dd>'+
      '<dt>Fecha último ingreso</dt><dd>'+fdate(co.fecha)+'</dd><dt>Número de cortes</dt><dd>'+esc(corteTxt(r.v['Numero Cortes']))+'</dd></dl>'+
      '<div class="inv-res">'+resHTML(r,co.ton,co.ppto,co.fecha)+'</div>';
  } else h+='<p style="margin:0;color:var(--ink-3)">Sin cosecha registrada después del OSA. Cortes: '+esc(corteTxt(r.v['Numero Cortes']))+'.</p>';
  return h+'<p style="margin:0;color:var(--ink-3);font-size:14px">PPTO 2027: <b style="color:var(--ink)">'+(p27==null||p27===''?'sin dato':esc(p27))+'</b></p></section>';
}
function resHTML(r,ton,pp,fe,ar){ /* ar: hectáreas cortadas, cuando la cosecha está iniciada */
  ton=num(ton); pp=num(pp); var a=ar>0?ar:num(r.v['Area']), fq=r.v['Fecha Ult. Cosecha'];
  var tha=(!isNaN(ton)&&a>0)?ton/a:NaN, va=(!isNaN(tha)&&pp>0)?(tha-pp)/pp:NaN, em=(fe&&typeof fq==='number')?(fe-fq)/(365/12):NaN, tm=(!isNaN(tha)&&em>0)?tha/em:NaN;
  return '<div><b>'+(isNaN(tha)?'—':nf(tha,1))+'</b><span>Ton/Ha'+(ar>0?' de lo cortado':'')+'</span></div><div><b class="'+(isNaN(va)?'':(va<0?'neg':'pos'))+'">'+(isNaN(va)?'—':(va>0?'+':'')+nf(va*100,1)+'%')+'</b><span>vs presupuesto</span></div>'+
    '<div><b>'+(isNaN(em)?'—':nf(em,1))+'</b><span>Edad (meses)</span></div><div><b>'+(isNaN(tm)?'—':nf(tm,2))+'</b><span>TCHM</span></div>';
}
/* ---------------- Área de campo (él, 23-dic-2026): medida más reciente que el OSA; la usan las demás apps mientras el OSA no la traiga ---------------- */
function areasCampo(){ return ROWS.filter(function(r){ return enAlcance(r)&&r.mark['Area']==='ed'; }); }
function areaCampoHTML(r,pcor){
  var e=(ST.edits[r.k]||{})['Area'], vale=r.mark['Area']==='ed', o=num(osaVal(r.k,'Area')); if(!pcor&&!vale)return '';
  var h=(vale?'<p style="margin:0"><b>'+nf(num(e.v),2)+' ha</b> (campo) · OSA '+(isNaN(o)?'sin dato':nf(o,2)+' ha')+'<br><span style="color:var(--ink-3);font-size:14px">'+esc(origenAC(e))+(e.fm?' · '+fdate(e.fm):'')+(e.u?' · la anotó '+esc(e.u):'')+'</span></p>':
    '<p style="margin:0;color:var(--ink-3);font-size:14px">Si midió el lote o tiene un plano más reciente que el OSA, anótelo aquí. OSA: <b style="color:var(--ink)">'+(isNaN(o)?'sin dato':nf(o,2)+' ha')+'</b></p>');
  if(!pcor)return h;
  return h+'<div class="inv-f"><label for="acV">Área medida (ha)</label><input id="acV" inputmode="decimal" placeholder="Ej. 14,08" value="'+(vale?esc(String(Math.round(num(e.v)*1e4)/1e4).replace('.',',')):'')+'"></div>'+
    '<div class="inv-f"><label for="acO">¿De dónde sale?</label><select id="acO"><option value="">Escoja…</option>'+ORIGEN_AC.map(function(x){ return '<option value="'+x[0]+'"'+(vale&&e.org===x[0]?' selected':'')+'>'+x[1]+'</option>'; }).join('')+'</select></div>'+
    '<div class="inv-f"><label for="acF">Fecha de la medida o del plano</label><input id="acF" type="date" max="'+isoOf(todaySerial())+'" value="'+isoOf(vale&&e.fm?e.fm:todaySerial())+'"></div>'+
    '<div class="inv-row">'+(vale?'<button class="inv-btn lt" data-ia="revert" data-f="Area">Volver al OSA</button>':'')+'<button class="inv-btn lt pri" data-ia="guardarAC" style="flex:1">Guardar área de campo</button></div>'+
    '<div class="hint" style="font-size:12.5px;color:var(--ink-3)">Se usa mientras el OSA siga con el valor viejo. Lo que ya está hecho conserva su área.</div>';
}
function textoAreas(){ return '*Áreas por actualizar en el OSA*\n'+areasCampo().map(function(r){ var e=ST.edits[r.k]['Area'], a=num(e.v), o=num(osaVal(r.k,'Area'));
  return '• '+hdaCorta(r.v['Hda'])+' · Lote '+r.v['Lote']+' · Suerte '+(r.v['Suerte Ing.']||'sin código')+': OSA '+(isNaN(o)?'sin dato':nf(o,2)+' ha')+' → campo *'+nf(a,2)+' ha*'+(isNaN(o)?'':' ('+(a>o?'+':'−')+nf(Math.abs(a-o),2)+')')+' · '+origenAC(e)+(e.fm?', '+fdate(e.fm):''); }).join('\n'); }
function areasModalHTML(){ var l=areasCampo();
  return '<div class="inv-modal"><div class="inv-mc"><h2>Pendientes de pasar a la oficina</h2><p style="margin:0">Áreas de campo que el OSA todavía no trae. Cuando cargue un OSA que ya las tenga, salen solas de esta lista.</p>'+
    (l.length?'<div class="inv-log" style="font-size:15px">'+l.map(function(r){ var e=ST.edits[r.k]['Area'], a=num(e.v), o=num(osaVal(r.k,'Area')); return '<div><b>'+esc(hdaCorta(r.v['Hda']))+' · lote '+esc(r.v['Lote'])+'</b> · '+esc(r.v['Suerte Ing.']||'sin Suerte Ing.')+'<br><b>'+nf(a,2)+' ha</b> (campo) · OSA '+(isNaN(o)?'sin dato':nf(o,2)+' ha · '+(a>o?'+':'−')+nf(Math.abs(a-o),2))+'<br><span style="color:var(--ink-3);font-size:13px">'+esc(origenAC(e))+(e.fm?' · '+fdate(e.fm):'')+'</span></div>'; }).join('')+'</div>':'<p>No hay áreas pendientes.</p>')+
    '<div class="inv-row"><button class="inv-btn lt" data-ia="cerrarModal">Cerrar</button>'+(l.length?'<button class="inv-btn lt pri" data-ia="copiarAreas" style="flex:1">Copiar para WhatsApp</button>':'')+'</div></div></div>'; }
function logLine(x){return '<div><b>'+esc(x.campo)+'</b>: '+esc(x.antes==null||x.antes===''?'—':x.antes)+' → '+esc(x.despues==null||x.despues===''?'—':x.despues)+' <span style="color:var(--ink-3)">· '+esc(x.u)+' · '+esc(x.t.slice(0,16).replace('T',' '))+'</span></div>';}
function modalHTML(){
  var m=U.modal; if(!m)return '';
  if(m.tipo==='semilla')return semModalHTML(m);
  if(m.tipo==='areas')return areasModalHTML();
  if(m.tipo==='confirm')return '<div class="inv-modal"><div class="inv-mc"><h2>Confirmar</h2><p>'+esc(m.msg)+'</p><div class="inv-row"><button class="inv-btn lt" data-ia="confirmNo">Cancelar</button><button class="inv-btn lt bad" data-ia="'+m.act+'" style="flex:1">'+esc(m.ok)+'</button></div></div></div>';
  if(m.tipo==='leyendoPdf')return '<div class="inv-modal"><div class="inv-mc"><h2>Leyendo el histórico…</h2><p>'+esc(m.nombre)+'</p><div class="inv-prog"><i style="width:'+Math.round((m.pct||0)*100)+'%"></i></div><p class="hint" style="margin:0;color:var(--ink-3)">'+(m.pags||0)+' suertes leídas</p></div></div>';
  if(m.tipo==='planInd'){ var pl=m.plan, ot=Object.keys(pl.otros);
    function fI(f){ if(!f)return 'sin fecha'; var p=f.split('-'); return (+p[2])+' '+MES3[+p[1]-1]+' '+p[0]; }
    return '<div class="inv-modal"><div class="inv-mc"><h2>Histórico del '+fI(pl.fecha)+'</h2>'+
      '<p>'+pl.paginas+' páginas leídas de '+esc(pl.nombre)+'. Años '+(pl.desde||'—')+' a '+(pl.hasta||'—')+'.</p>'+
      (pl.fechaAnt&&pl.fecha&&pl.fecha<pl.fechaAnt?'<p style="color:var(--bad);font-weight:700">⚠ Este reporte es más antiguo que el actual ('+fI(pl.fechaAnt)+').</p>':'')+
      '<ul><li><b>'+pl.total+'</b> suertes de CAVI con historial · <b>'+pl.cubiertas+' de '+pl.inventario+'</b> suertes del inventario quedan con historial</li>'+
      '<li><b>'+pl.conAnos+'</b> suertes traen años nuevos · <b>'+pl.cambiadas+'</b> con datos corregidos · <b>'+pl.nuevas+'</b> que no estaban</li>'+
      (ot.length?'<li>Se ignoran '+ot.length+' campos que no están en el inventario: '+esc(ot.join(', '))+'</li>':'')+
      (pl.sinHist.length?'<li>Sin historial en este PDF: '+esc(pl.sinHist.slice(0,10).map(function(k){return hdaCorta(k.split('|')[0])+' '+k.split('|')[1];}).join(', '))+(pl.sinHist.length>10?' y '+(pl.sinHist.length-10)+' más':'')+'</li>':'')+
      '</ul>'+(pl.total<20?'<p style="color:var(--bad);font-weight:700">⚠ Se encontraron muy pocas suertes. Revise que sea el PDF «Indicadores Globales x Suerte».</p>':'')+
      '<div class="inv-row"><button class="inv-btn lt" data-ia="cerrarModal">Cancelar</button><button class="inv-btn lt pri" data-ia="aplicarInd" style="flex:1"'+(pl.total?'':' disabled')+'>Usar este histórico</button></div></div></div>'; }
  if(m.tipo==='cargando')return '<div class="inv-modal"><div class="inv-mc"><h2>'+esc(m.titulo||'Leyendo el OSA…')+'</h2><p>'+esc(m.nombre)+'</p></div></div>';
  if(m.tipo==='error')return '<div class="inv-modal"><div class="inv-mc"><h2>No se pudo leer el archivo</h2><p>'+esc(m.msg)+'</p><div class="inv-row"><button class="inv-btn lt pri" data-ia="cerrarModal">Entendido</button></div></div></div>';
  if(m.tipo==='log')return '<div class="inv-modal"><div class="inv-mc"><h2>Historial de cambios</h2><div class="inv-log">'+(ST.log.length?ST.log.slice(0,120).map(function(x){return '<div>'+(x.k!=='—'?'<b>'+esc(x.k.replace('|',' · lote '))+'</b> · ':'')+logLine(x).slice(5);}).join(''):'Aún no hay cambios hechos en la app.')+'</div>'+
    (ST.historial.length?'<h2 style="font-size:19px">Cosechas ya incluidas en un OSA</h2><div class="inv-log">'+ST.historial.slice(0,60).map(function(c){return '<div>'+esc(c.k.replace('|',' · lote '))+': '+(iniciada(c)?'cosecha iniciada, '+esc(partesTxt(c.partes)):nf(c.ton,2)+' t · ingreso '+fdate(c.fecha))+'</div>';}).join('')+'</div>':'')+
    '<div class="inv-row"><button class="inv-btn lt pri" data-ia="cerrarModal">Cerrar</button>'+(puede('cargar_osa')&&!NB?'<button class="inv-btn lt bad" data-ia="reset">Volver a los datos iniciales</button>':'')+'</div></div></div>';
  if(m.tipo==='plan'){var p=m.plan, n=m.nuevo;
    function lst(a,f){return a.length?'<ul>'+a.slice(0,12).map(f).join('')+(a.length>12?'<li>… y '+(a.length-12)+' más</li>':'')+'</ul>':'';}
    function kk(k){return esc(k.replace(/^\d+\s+/,'').replace(/\s*\(.*?\)/,'').replace('|',' · lote '));}
    return '<div class="inv-modal"><div class="inv-mc"><h2>OSA del '+(n.fecha?fdate(n.fecha):'(sin fecha)')+'</h2>'+
      '<p>'+n.rows.length+' suertes leídas de la hoja «'+esc(n.hoja)+'» de '+esc(n.nombre)+'.</p>'+
      '<ul><li><b>'+p.nuevas.length+'</b> suertes nuevas · <b>'+p.retiradas.length+'</b> ya no aparecen</li>'+
      '<li><b>'+p.vigentes+'</b> correcciones siguen igual · <b>'+p.iguales+'</b> ya vienen corregidas en el OSA</li>'+
      '<li>El PPTO 2027 se conserva igual.</li></ul>'+
      (p.nuevas.length?'<b>Suertes nuevas</b>'+lst(p.nuevas,function(k){return '<li>'+kk(k)+'</li>';}):'')+
      (p.retiradas.length>Math.max(10,p.total*0.2)?'<p style="color:var(--bad);font-weight:700">⚠ '+p.retiradas.length+' de '+p.total+' suertes no aparecen en este archivo. Revise que sea el OSA completo antes de usarlo.</p>':'')+
      valHTML(m,kk)+
      (p.sinSector.length?'<p style="color:var(--warn)"><b>'+p.sinSector.length+'</b> suertes sin Sector o Suerte Ing.; puede completarlos en cada suerte.</p>':'')+
      '<div class="inv-row"><button class="inv-btn lt" data-ia="cerrarModal">Cancelar</button><button class="inv-btn lt pri" data-ia="aplicar" style="flex:1">Usar este OSA</button></div></div></div>';}
  return '';
}
function valHTML(m,kk){
  var p=m.plan, E=m.elige||{}, dec=p.decide||[]; function v(d){ return E[d.id]||d.def; }
  if(!dec.length)return '<p style="margin:0">No hay cosechas digitadas ni correcciones que choquen con este OSA.</p>';
  var nO=dec.filter(function(d){ return v(d)==='osa'; }).length;
  return '<h3 style="margin:6px 0 0;font-family:var(--f-head);font-size:19px">Validación: ¿qué queda como definitivo?</h3>'+
    '<p style="margin:0;color:var(--ink-3);font-size:14px">Para cada dato hecho a mano, elija si queda <b>lo digitado</b> o lo que trae <b>el OSA nuevo</b>. Lo que se descarte queda guardado en la papelera de la base.</p>'+
    '<div class="inv-val-bar"><span><b>'+(dec.length-nO)+'</b> quedan como se digitaron · <b>'+nO+'</b> quedan del OSA</span>'+
    '<span class="inv-seg"><button data-ia="eligeTodo" data-v="man">Todo lo digitado</button><button data-ia="eligeTodo" data-v="osa">Todo del OSA</button></span></div>'+
    '<div class="inv-val">'+dec.map(function(d){ var w=v(d);
      return '<div class="inv-val-it '+w+'"><div><b>'+kk(d.k)+'</b><small>'+(d.tipo==='cos'?'Cosecha digitada':d.f==='Area'?'Área de campo':'Corrección de «'+esc(d.f)+'»')+(d.nota?' · '+esc(d.nota):'')+'</small></div>'+
        '<span class="inv-seg" role="group" aria-label="Qué queda"><button data-ia="elige" data-id="'+esc(d.id)+'" data-v="man" aria-pressed="'+(w==='man')+'">Lo digitado</button><button data-ia="elige" data-id="'+esc(d.id)+'" data-v="osa" aria-pressed="'+(w==='osa')+'">El OSA</button></span>'+
        '<div class="inv-val-cmp"><div'+(w==='man'?' class="sel"':'')+'><span>Digitado</span>'+esc(d.man)+'</div><div'+(w==='osa'?' class="sel"':'')+'><span>OSA nuevo</span>'+esc(d.osa)+'</div></div></div>'; }).join('')+'</div>';
}
function toast(msg){U.toast=msg;render();clearTimeout(toast._t);toast._t=setTimeout(function(){U.toast=null; var e=root.querySelector('.inv-toast'); if(e)e.remove(); /* sin redibujar: no borra lo que se esté digitando */ },3200);}

/* ================= Eventos ================= */
root.addEventListener('click',function(ev){
  if(U.masAb&&!(ev.target.closest&&ev.target.closest('.inv-mas'))){ U.masAb=false; var mm0=root.querySelector('.inv-menu'); if(mm0)mm0.remove(); var mb0=root.querySelector('[data-ia="mas"]'); if(mb0){mb0.setAttribute('aria-expanded','false');} }
  var ck=ev.target.closest&&ev.target.closest('[data-cs]'); if(ck){ ev.preventDefault(); var kk=ck.getAttribute('data-cs'); U.cosNo=U.cosNo||{};
    if(kk==='*'){ var F0=cosDatos(filtered()).F, todas=F0.every(function(f){return !U.cosNo[f.r.k];}); F0.forEach(function(f){ if(todas)U.cosNo[f.r.k]=1; else delete U.cosNo[f.r.k]; }); }
    else if(U.cosNo[kk])delete U.cosNo[kk]; else U.cosNo[kk]=1; render(); return; }
  var t=ev.target.closest('[data-ia],[data-tab],[data-gunit],[data-vrmas],[data-vrdet],[data-zona],[data-vista],[data-movil],[data-solo],[data-k],[data-im],[data-iy]'); if(!t)return;
  if(U.modal&&U.modal.tipo==='plan'&&/^elige/.test(t.getAttribute('data-ia')||'')){ var mc0=root.querySelector('.inv-mc'), sc0=mc0?mc0.scrollTop:0, E0=U.modal.elige=U.modal.elige||{};
    if(t.getAttribute('data-ia')==='elige')E0[t.getAttribute('data-id')]=t.getAttribute('data-v'); else U.modal.plan.decide.forEach(function(d){ E0[d.id]=t.getAttribute('data-v'); });
    render(); var mc1=root.querySelector('.inv-mc'); if(mc1)mc1.scrollTop=sc0; return; }
  if(t.hasAttribute('data-im')){ U.met=t.getAttribute('data-im'); render(); return; }
  if(t.hasAttribute('data-iy')){ U.indSel=+t.getAttribute('data-iy'); render(); return; }
  if(t.hasAttribute('data-vrdet')){ var vd=t.getAttribute('data-vrdet'), ip=vd.lastIndexOf('|'), mm=root.querySelector('.inv-main'); U.det={t:vd.slice(0,ip),k:vd.slice(ip+1),top:mm?mm.scrollTop:0}; render(); mm=root.querySelector('.inv-main'); if(mm)mm.scrollTop=0; return; }
  if(t.getAttribute('data-ia')==='detCerrar'){ var dt=U.det?U.det.top:0; U.det=null; render(); var m1=root.querySelector('.inv-main'); if(m1)m1.scrollTop=dt; return; }
  if(t.hasAttribute('data-vrmas')){ var gk2=t.getAttribute('data-vrmas'); U.vrAb=U.vrAb||{}; U.vrAb[gk2]=!U.vrAb[gk2]; render(); return; }
  var a;
  if((a=t.getAttribute('data-tab'))){U.tab=a;U.det=null;try{localStorage.setItem('canalabores-inv-pestana',a);}catch(e){}render();var m0=root.querySelector('.inv-main');if(m0)m0.scrollTop=0;return;}
  if((a=t.getAttribute('data-gunit'))){var gk=t.getAttribute('data-gk')==='gunitC'?'gunitC':'gunit'; U[gk]=a;try{localStorage.setItem('canalabores-inv-'+gk,a);}catch(e){}render();return;}
  if((a=t.getAttribute('data-zona'))){U.zona=a;U.hda='';render();return;}
  if((a=t.getAttribute('data-vista'))){U.vista=a;render();return;}
  if((a=t.getAttribute('data-movil'))){ if(esMovil()){U.movil=a;try{localStorage.setItem('canalabores-inv-vistamovil',a);}catch(e){}} else {U.pc=a;try{localStorage.setItem('canalabores-inv-vistapc',a);}catch(e){}}render();var tw0=root.querySelector('.inv-tw');if(tw0){tw0.scrollLeft=0;tw0.scrollTop=0;}return;}
  if(t.hasAttribute('data-solo')){U.solo=t.getAttribute('data-solo');render();return;}
  if(t.hasAttribute('data-k')&&!t.hasAttribute('data-ia')){U.indSel=null;U.abre={};U.sel=t.getAttribute('data-k');render();var d=root.querySelector('.inv-db');if(d)d.scrollTop=0;return;}
  a=t.getAttribute('data-ia'); var r=U.sel?rowByKey(U.sel):null;
  if(a==='mas'){U.masAb=!U.masAb;render();return;}
  if(a==='filtros'){U.filAb=!U.filAb;try{localStorage.setItem('canalabores-inv-filtros',U.filAb?'1':'');}catch(e){}render();return;}
  if(a==='semillero'){U.masAb=false;U.modal={tipo:'semilla',v:U.semi&&U.semi!=='*'?U.semi:''};render();setTimeout(function(){var i=document.getElementById('invSemV');if(i)i.focus();},60);return;}
  if(a==='semBuscar'||a==='semElegir'||a==='semTodas'){ var sv=a==='semTodas'?'*':a==='semElegir'?t.getAttribute('data-v'):String((document.getElementById('invSemV')||{}).value||'').trim();
    if(!sv){U.modal={tipo:'semilla',v:'',err:'Escriba una variedad o toque una de la lista.'};render();return;}
    var hit=sv==='*'?null:semVariedades().filter(function(x){return varCoincide(x.n,sv);})[0]; if(hit)sv=hit.n;
    if(sv!=='*'&&!hit){U.modal={tipo:'semilla',v:sv,err:'No hay ninguna suerte con la variedad «'+sv+'» en el OSA. Revise cómo está escrita.'};render();return;}
    U.semi=sv; U.modal=null; U.tab='lista'; U.sel=null; render(); var tw1=root.querySelector('.inv-tw'); if(tw1)tw1.scrollTop=0; var mm1=root.querySelector('.inv-main'); if(mm1)mm1.scrollTop=0; root.scrollTop=0; return; }
  if(a==='semQuitar'){U.semi=null;render();return;}
  if(U.masAb){U.masAb=false; var mm=root.querySelector('.inv-menu'); if(mm)mm.remove(); var mb=root.querySelector('[data-ia="mas"]'); if(mb)mb.setAttribute('aria-expanded','false');}
  if(a==='cerrar'){close();return;}
  if(a==='cerrarSel'){U.sel=null;render();return;}
  if(a==='cerrarModal'){U.modal=null;render();return;}
  if(a==='areasCampo'){U.modal={tipo:'areas'};render();return;}
  if(a==='copiarAreas'){ var tx=textoAreas(), ok=function(){ U.modal=null; toast('Lista copiada: péguela en WhatsApp'); }, no=function(){ var ta=document.createElement('textarea'); ta.value=tx; document.body.appendChild(ta); ta.select(); var b=false; try{ b=document.execCommand('copy'); }catch(x){} ta.remove(); if(b)ok(); else toast('No se pudo copiar'); };
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(tx).then(ok,no); else no(); return; }
  if(a==='excel'){if(puede('descargar_excel'))descargar();return;}
  if(a==='cargar'){if(puede('cargar_osa')){file.value='';file.click();}return;}
  if(a==='cargarPdf'){if(puede('cargar_indicadores')){filePdf.value='';filePdf.click();}return;}
  if(a==='aplicarInd'){ if(!puede('cargar_indicadores')||!U.modal||!U.modal.plan)return; var pl=U.modal.plan; aplicarIndicadores(pl); U.modal=null; toast('Histórico de producción actualizado: '+pl.total+' suertes'); return; }
  if(a==='compartirTabla'){compartirTabla(t.getAttribute('data-fmt')==='pdf'?'pdf':'png');return;}
  if(a==='compartirResumen'){compartirTabla(t.getAttribute('data-fmt')==='pdf'?'pdf':'png',true);return;}
  if(a==='compartirCos'){compartirTabla(t.getAttribute('data-fmt')==='pdf'?'pdf':'png','cos');return;}
  if(a==='limpiarEdad'){U.edMin='';U.edMax='';U.orden='final';U.ordenToc=false;render();return;}
  if(a==='log'){if(puede('ver_historial')){U.modal={tipo:'log'};render();}return;}
  if(a==='usuarios'){ if(window.CLAPP&&window.CLAPP.abrirAdmin){ ocultar(); window.CLAPP.abrirAdmin(); } return; }
  if(a==='salir'){ if(window.CLAPP&&window.CLAPP.salir) window.CLAPP.salir(); return; }
  if(a==='menu'){ if(window.CLAPP&&window.CLAPP.menu) window.CLAPP.menu(); return; }
  if(a==='miClave'){ if(window.CLAPP&&window.CLAPP.cambiarClave) window.CLAPP.cambiarClave(); return; }
  if(a==='reset'){ if(!puede('cargar_osa'))return; U.modal={tipo:'confirm',msg:'¿Borrar los cambios hechos en la app y volver al OSA del 24 nov con los datos del Final? No se puede deshacer.',ok:'Sí, volver a los datos iniciales',act:'resetOk'}; render(); return;}
  if(a==='resetOk'){ if(!puede('cargar_osa'))return; ST=blank();migrar();save();indRefrescar();U.modal=null;U.sel=null;toast('Datos iniciales restaurados'); return;}
  if(a==='confirmNo'){ U.modal=null; render(); return;}
  if(a==='aplicar'){ if(!puede('cargar_osa'))return;
    if(NB){ var mn=U.modal.nuevo, mp=planFinal(U.modal); U.modal={tipo:'cargando',titulo:'Guardando el OSA…',nombre:mn.nombre}; render();
      NB.cargarOSA(mn,mp).then(function(id){ mn.id=id; applyImport(mn,mp); U.modal=null;U.sel=null; toast('OSA cargado para todos los usuarios. Ya puede descargar el Final.'); NB.programar(300); },
        function(e){ U.modal={tipo:'error',msg:(NB.sinRed(e)?'Para cargar el OSA se necesita internet. Conéctese e intente de nuevo.':'La base de datos no aceptó el OSA: '+e.message)}; render(); });
      return; }
    applyImport(U.modal.nuevo,planFinal(U.modal));U.modal=null;U.sel=null;toast('OSA cargado. Ya puede descargar el Final.');return;}
  if(!r||!enAlcance(r))return;
  if(a==='guardarCos'){ if(!puede('registrar_cosecha'))return;
    var ton=num(val('cTon')), pp=num(val('cPp')), ps=leerCortes(), at=num(r.v['Area']), rad=document.querySelector('input[name=cTi]:checked'), ti=cosEstado(r,ps,rad?rad.value:'I'), ini=ti==='I';
    if((isNaN(ton)&&val('cTon').trim()!=='')||ton<=0||(!ini&&isNaN(ton))){errCos('Escriba las toneladas (número mayor que 0)');return;}
    if(ps.some(function(p){return !p.f;})){errCos('Elija la fecha de ingreso');return;}
    if(!isNaN(at)||ps.length>1){
      if(ps.some(function(p){return !(p.ac>0);})){errCos('Escriba el área cosechada (número mayor que 0)');return;}
      if(ps.some(function(p,i){return i&&p.f<=ps[i-1].f;})){errCos('La fecha de cada corte debe ser posterior a la del corte anterior');return;}
      if(haCorte(ps)>at+0.05){errCos('Lo cosechado suma '+nf(haCorte(ps),2)+' ha y la suerte tiene '+nf(at,2)+'. Si el lote es más grande, corríjalo en Área de campo.');return;}
    }
    var ppv=val('cPp').trim()===''?'':(isNaN(pp)?val('cPp').trim():pp), fe=ps[ps.length-1].f, entera=ps.length===1&&(isNaN(at)||ps[0].ac>=at-0.011);
    var old=ST.cosechas[r.k], oldI=iniciada(old), nv={ton:ini?null:ton,ppto:ppv,fecha:ini?null:fe,osa:ST.osa.fecha,t:new Date().toISOString(),u:usuario()};
    if(!entera){ nv.partes=ps.map(function(p){return {f:p.f,ac:Math.round(p.ac*100)/100};}); nv.ti=ti; if(ini&&!isNaN(ton))nv.tonI=ton; }
    ST.cosechas[r.k]=nv;
    logAdd(r.k,'Cosecha',old?(oldI?'iniciada, '+partesTxt(old.partes):nf(old.ton,2)+' t'):'',ini?'iniciada, '+partesTxt(nv.partes):nf(ton,2)+' t · '+fdate(fe)+(nv.partes?' ('+partesTxt(nv.partes)+')':''));
    if(ini){ save(); toast('Cosecha iniciada guardada · faltan '+nf(at-haCorte(ps),2)+' ha por cortar'); return; }
    var co=osaVal(r.k,'Numero Cortes'), ya=osaYaTrae({'Fecha Ult. Cosecha':osaVal(r.k,'Fecha Ult. Cosecha')},ST.cosechas[r.k]);
    if((!old||oldI)&&!ya) logAdd(r.k,'Numero Cortes (por cosecha)',co,cortesTrasCosecha(co));
    save(); toast(ya?'Cosecha guardada · el OSA ya la tenía, sigue en '+corteFrase(co):'Cosecha guardada · pasa a corte '+cortesTrasCosecha(co)); return;
  }
  if(a==='cosMas'){ var cm=document.getElementById('cMas'); if(cm){ cm.hidden=false; t.style.display='none'; repintaCos(); document.getElementById(cm.querySelector('input').id).focus(); } return; }
  if(a==='borrarCos'){ if(!puede('registrar_cosecha'))return; U.modal={tipo:'confirm',msg:'¿Borrar la cosecha digitada de esta suerte?',ok:'Sí, borrar',act:'borrarCosOk'}; render(); return; }
  if(a==='borrarCosOk'){ if(!puede('registrar_cosecha'))return; U.modal=null; var c=ST.cosechas[r.k]; delete ST.cosechas[r.k]; marcaBorrado('cos',r.k); logAdd(r.k,'Cosecha borrada',iniciada(c)?'iniciada, '+partesTxt(c.partes):nf(c.ton,2)+' t',''); if(!iniciada(c))logAdd(r.k,'Numero Cortes (vuelve al OSA)',cortesTrasCosecha(osaVal(r.k,'Numero Cortes')),osaVal(r.k,'Numero Cortes')); save(); toast('Cosecha borrada'); return; }
  if(a==='guardarP27'){ if(!puede('editar_ppto'))return; var s=val('p27').trim(), n=num(s), before=ST.ppto27[r.k]; if(s===''){ delete ST.ppto27[r.k]; marcaBorrado('p27',r.k); } else ST.ppto27[r.k]=isNaN(n)?s:n; logAdd(r.k,'PPTO 2027',before,ST.ppto27[r.k]); save(); toast('PPTO 2027 guardado'); return; }
  if(a==='guardarAC'){ if(!puede('corregir_datos'))return; var va=num(val('acV')), og=val('acO'), fm=serialOfIso(val('acF')), oa=osaVal(r.k,'Area');
    if(isNaN(va)||va<=0){ toast('Escriba el área medida en hectáreas'); return; } if(!og){ toast('Escoja de dónde sale el área'); return; } if(fm==null||fm>todaySerial()){ toast('Revise la fecha de la medida'); return; }
    va=Math.round(va*100)/100; if(igualCampo('Area',va,oa)){ revert(r.k,'Area'); save(); toast('Es igual a la del OSA: no queda como área de campo'); return; }
    var pa=(ST.edits[r.k]||{})['Area'], ant=pa?num(pa.v):oa; setEdit(r.k,'Area',va); ST.log.shift(); var ne=ST.edits[r.k]['Area']; ne.org=og; ne.fm=fm; logAdd(r.k,'Área de campo ('+origenAC(ne).toLowerCase()+', '+fdate(fm)+')',ant,va);
    save(); toast('Área de campo guardada: '+nf(va,2)+' ha'); return; }
  if(a==='corregir'){ if(!puede('corregir_datos'))return; var f=t.getAttribute('data-f'), inp=root.querySelector('input[data-f="'+f.replace(/"/g,'\\"')+'"]'), raw=inp?inp.value.trim():'', def=EDITABLES.filter(function(e){return e[0]===f;})[0], v;
    if(def[2]==='date')v=serialOfIso(raw); else if(def[2]==='num'){ if(raw===''){v='';} else { var nn=num(raw); if(isNaN(nn)){toast('Escriba un número válido');return;} v=/[+\-*/]/.test(raw.replace(/^-/,''))?'='+raw.replace(/^=/,'').replace(/,/g,'.'):nn; } } else v=raw;
    if(same(v,osaVal(r.k,f))){revert(r.k,f);save();toast('Igual al OSA: sin corrección');return;}
    setEdit(r.k,f,v); save(); toast(def[1]+' corregido'); return; }
  if(a==='revert'){ if(!puede('corregir_datos'))return; revert(r.k,t.getAttribute('data-f')); save(); toast('Se volvió al valor del OSA'); return; }
});
function val(id){var e=document.getElementById(id);return e?e.value:'';}
/* Aviso dentro del formulario: no redibuja, para no perder lo digitado */
function errCos(m){ var e=document.getElementById('cErr'); if(e){ e.textContent=m; e.hidden=false; e.scrollIntoView({block:'nearest'}); } }
function repintaCos(solo){ var ce=document.getElementById('cErr'); if(ce)ce.hidden=true;  var r=rowByKey(U.sel), el=document.getElementById('cRes'), st=document.getElementById('cSt'); if(!r||!el)return; var ps=leerCortes(), rad=document.querySelector('input[name=cTi]:checked'), ti=rad?rad.value:'I', nh=cosEstadoHTML(r,ps,ti); if(st&&!solo)st.innerHTML=nh;
  el.innerHTML=resHTML(r,val('cTon'),val('cPp'),ps[ps.length-1].f,cosEstado(r,ps,ti)==='I'?haCorte(ps):0); }
function setEdit(k,f,v){ var o=osaVal(k,f); ST.edits[k]=ST.edits[k]||{}; var prev=ST.edits[k][f]; ST.edits[k][f]={v:v,base:o,t:new Date().toISOString(),u:usuario()}; logAdd(k,f,prev?prev.v:o,v); }
function revert(k,f){ if(!ST.edits[k]||!ST.edits[k][f])return; logAdd(k,f+' (vuelve al OSA)',ST.edits[k][f].v,osaVal(k,f)); delete ST.edits[k][f]; marcaBorrado('ed',k+'\u0001'+f); if(!Object.keys(ST.edits[k]).length)delete ST.edits[k]; }
/* Qué partes de la ficha están abiertas: se conserva al guardar */
root.addEventListener('toggle',function(ev){ var k=ev.target.getAttribute&&ev.target.getAttribute('data-pl'); if(k&&ev.target.isConnected){ U.abre=U.abre||{}; U.abre[k]=ev.target.open; } },true);
root.addEventListener('input',function(ev){
  if(ev.target.id==='invQ'){U.q=ev.target.value; clearTimeout(render._q); render._q=setTimeout(render,180); return;}
  if(ev.target.id==='invEdMin'||ev.target.id==='invEdMax'){ var nv=ev.target.value.replace(/[^0-9.,]/g,''); if(ev.target.id==='invEdMin')U.edMin=nv; else U.edMax=nv; clearTimeout(render._q); render._q=setTimeout(render,350); return;}
  if(/^c(Ton|Pp|Fe\d+|Ac\d+)$/.test(ev.target.id)&&U.sel)repintaCos();
});
root.addEventListener('change',function(ev){ if(ev.target.name==='cTi')repintaCos(true); if(ev.target.id==='invHda'){U.hda=ev.target.value;render();} if(ev.target.id==='invTec'){U.tec=ev.target.value;render();} if(ev.target.id==='invOrden'){U.orden=ev.target.value;U.ordenToc=true;render();var tw0=root.querySelector('.inv-tw');if(tw0)tw0.scrollTop=0;} });
root.addEventListener('keydown',function(ev){ if(ev.target.id==='invSemV'&&ev.key==='Enter'){ev.preventDefault();var sb=root.querySelector('[data-ia=semBuscar]');if(sb)sb.click();return;} var b=ev.target.closest&&ev.target.closest('[data-iy]'); if(b&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();b.click();} if(b&&(ev.key==='ArrowLeft'||ev.key==='ArrowRight')){ev.preventDefault();var n=document.querySelectorAll('.prod-ch [data-iy]').length;U.indSel=Math.max(0,Math.min(n-1,(+b.getAttribute('data-iy'))+(ev.key==='ArrowLeft'?-1:1)));render();var nb=document.querySelector('.prod-ch [data-iy="'+U.indSel+'"]');if(nb)nb.focus();} });
document.addEventListener('keydown',function(ev){ if(ev.key!=='Escape'||root.hidden)return; if(U.modal){U.modal=null;render();} else if(U.sel){U.sel=null;render();} else if(!SOLO) close(); });
window.addEventListener('popstate',function(){ if(render._skip){render._skip=0;return;} if(render._hs){ render._hs=0; if(U.sel&&!root.hidden){U.sel=null;render();} } });
filePdf.addEventListener('change',function(){
  var f=filePdf.files&&filePdf.files[0]; if(!f)return;
  U.modal={tipo:'leyendoPdf',nombre:f.name,pct:0,pags:0}; render();
  f.arrayBuffer().then(function(buf){ return leerIndicadoresPDF(buf,function(i,n,p){ if(U.modal&&U.modal.tipo==='leyendoPdf'){U.modal.pct=i/n;U.modal.pags=p;render();} }); })
   .then(function(pags){ if(!pags.length)throw new Error('No encontré páginas del reporte «Indicadores Globales x Suerte» en este PDF.'); U.modal={tipo:'planInd',plan:planIndicadores(pags,f.name)}; render(); })
   .catch(function(e){ console.error(e); U.modal={tipo:'error',msg:e.message||String(e)}; render(); });
});
file.addEventListener('change',function(){
  var f=file.files&&file.files[0]; if(!f)return;
  U.modal={tipo:'cargando',nombre:f.name}; render();
  f.arrayBuffer().then(readXlsx).then(function(book){ var n=parseOSA(book,f.name); if(!n.rows.length)throw new Error('La hoja no tiene suertes.'); U.modal={tipo:'plan',nuevo:n,plan:planImport(n)}; render(); })
   .catch(function(e){console.error(e);U.modal={tipo:'error',msg:e.message||String(e)};render();});
});
function open(){ root.hidden=false; document.body.style.overflow='hidden'; build(); if(U.zona==='norte'&&ROWS.length&&!ROWS.some(function(r){return r.norte&&enAlcance(r);}))U.zona='todas';
  if(NB){ if(!ST.osa.rows.length){ U.modal={tipo:'cargando',titulo:'Cargando el inventario…',nombre:'Trayendo los datos de la base de datos'}; } NB.sincronizar().then(function(){ if(U.modal&&U.modal.tipo==='cargando'&&!ST.osa.rows.length){ U.modal={tipo:'error',msg:'No se pudo traer el inventario. Revise la conexión a internet y vuelva a entrar.'}; } else if(U.modal&&U.modal.tipo==='cargando')U.modal=null; render(); }); }
  render(); }
/* Al salir con base de datos se borra la copia del equipo (el siguiente usuario no ve datos ajenos) */
function olvidar(){ ST=blank(); try{localStorage.removeItem(KEY);}catch(e){} U.sel=null; U.modal=null; RED=''; }
function ocultar(){ root.hidden=true; U.sel=null; U.modal=null; }
function close(){ if(SOLO)return; root.hidden=true; U.sel=null; U.modal=null; document.body.style.overflow=''; if(location.hash==='#inventario'){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}} }
build();
if(SOLO){ root.classList.add('solo'); if(!window.INV_LOGIN){ if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open); else open(); } }
window.INV={open:open,close:close,ocultar:ocultar,olvidar:olvidar,refrescar:function(){ if(!root.hidden)render(); },
  catalogo:function(){ build(); return ROWS.map(function(r){return {k:r.k,hda:r.v['Hda'],sector:r.v['Sector'],lote:r.v['Lote'],suerte:r.v['Suerte Ing.'],norte:r.norte};}); },
  resumen:function(){build();return {suertes:ROWS.length,cosechas:Object.keys(ST.cosechas).length,fecha:ST.osa.fecha};},
  _test:{abrirPlan:function(n){U.modal={tipo:"plan",nuevo:n,plan:planImport(n)};render();},readXlsx:readXlsx,parseOSA:parseOSA,planImport:planImport,applyImport:applyImport,buildXlsx:buildXlsx,state:function(){return ST;},rows:function(){build();return ROWS;},order:finalOrder,leerPDF:function(b,f){return leerIndicadoresPDF(b,f);},planInd:function(p,n){return planIndicadores(p,n);},aplicarInd:function(pl){aplicarIndicadores(pl);},showPlan:function(n){open();U.modal={tipo:'plan',nuevo:n,plan:planImport(n)};render();}}};
})();
