/* CañaLabores · Programación de riegos (Inicial.xlsx → Programación de riegos DD-MM-AA.xlsx)
   - Lee el archivo Inicial (balance hídrico) directamente en el navegador, sin internet.
   - Agrega técnico, fecha estimada del próximo riego y prioridad; ordena por prioridad.
   - Guarda en el equipo riegos registrados, técnicos, correcciones y notas.
   - Genera el Excel con la tabla, fórmulas, colores, resúmenes y gráficos. */
(function(){
"use strict";

/* ================= Reglas ================= */
/* Columnas del Inicial → clave interna (los encabezados se comparan sin tildes ni puntos) */
var BASE=[['hda','Hacienda'],['cod','Código. de hacienda'],['zona','Zona de administración'],['suerte','Suerte'],['variedad','Variedad'],['area','Área (ha)'],
  ['estado','Estado actual'],['nriegos','Núm. riegos'],['las','LAS (mm)'],['evap','Evaporación promedio. (mm)'],['evt','EVT'],['pp','Precipitación acumulada (mm)'],
  ['edad','Edad (meses)'],['dias','Días para Riego'],['esuerte','Estado de la suerte'],['obs','Observaciones.']];
var ALIAS={'zona':'zona','evapotranspiracion (mm)':'evt','evapotranspiracion':'evt','codigo de hacienda':'cod','cod hacienda':'cod'};
/* Tabla de prioridades del Excel (mismo orden que la hoja: descripción → prioridad) */
var PRIOR=[['Plantilla entre 4 y 7 meses',1],['Soca entre 4 y 7 meses',2],['Plantilla entre 7 y 10 meses',3],['Soca entre 7 y 10 meses',4],
  ['Plantilla entre 2 y 4 meses',5],['Soca entre 2 y 4 meses',6],['SIN PRIORIDAD DE RIEGO',8],['Soca mayor a 10 meses',7]];
var PNUM={}; PRIOR.forEach(function(p){PNUM[norm(p[0])]=p[1];});
var PDESC={}; PRIOR.forEach(function(p){PDESC[p[1]]=p[0];});
/* Colores de prioridad del Excel (formato condicional) */
var PCOL={1:"#8E1B12",2:"#D7301F",3:"#EE5A2B",4:"#F58B3C",5:"#F8B436",6:"#F9DA4F",7:"#2F6DB5",8:"#F2F2F2"};
var PINK={1:"#FFFFFF",2:"#FFFFFF",7:"#FFFFFF"};
var REPORTAR=6; /* «Área a Reportar» = prioridades 1 a 6 */
var EDITABLES=[['area','Área (ha)','num'],['variedad','Variedad','txt'],['estado','Estado actual','txt'],['edad','Edad (meses)','num'],['dias','Días para riego','num'],['nriegos','Núm. riegos','num']];
var ENAME={}; EDITABLES.forEach(function(e){ENAME[e[0]]=e[1];}); ENAME.tecnico='Técnico';

function estadoSuerte(estado,edad){
  var t=/plantilla/i.test(String(estado||''))?'Plantilla':'Soca', e=Number(edad);
  if(isNaN(e))return '';
  return t+(e<2?' menor a 2 meses':e<=4?' entre 2 y 4 meses':e<=7?' entre 4 y 7 meses':e<=10?' entre 7 y 10 meses':' mayor a 10 meses');
}
function obsDe(d){d=Number(d); if(isNaN(d))return ''; return d<7?'Menos de una semana para riego':d<=15?'De una semana a 15 días para riego':'Más de 15 días para riego';}
/* Registrar riegos en la app: APAGADO (él, 2026-12-15: «por ahora solo visualizamos la información que se digita directamente en Cenicaña»).
   Con false la app muestra solo lo que dice el balance de Cenicaña: no ofrece «Marcar como regada» y no aplica riegos marcados antes
   (si hubiera alguno, se conserva guardado y vuelve a contar si se pone true). */
var REGISTRO_RIEGOS=false;
function prioridadDe(v,regada){ if(regada)return 8; var d=Number(v.dias); if(isNaN(d)||d>=7)return 8; return PNUM[norm(v.esuerte)]||8; }

/* ================= Utilidades ================= */
var MES3=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function todaySerial(){var d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5);}
function sd(n){return new Date(Date.UTC(1899,11,30)+Math.round(n)*864e5);}
function fdate(n){if(typeof n!=='number')return n==null?'':String(n);var d=sd(n);return d.getUTCDate()+' '+MES3[d.getUTCMonth()]+' '+d.getUTCFullYear();}
function fcorta(n){if(typeof n!=='number')return '';var d=sd(n);return d.getUTCDate()+'-'+MES3[d.getUTCMonth()];}
function fdmy(n){var d=sd(n);return ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+d.getUTCFullYear();}
function isoOf(n){return typeof n==='number'?sd(n).toISOString().slice(0,10):'';}
function serialOfIso(s){if(!s)return null;var p=s.split('-');return Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(1899,11,30))/864e5);}
function serialDMY(d,m,y){if(y<100)y+=2000;return Math.round((Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function norm(s){return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.]/g,'').replace(/\s+/g,' ').trim();}
function nf(x,d){if(x===''||x==null||isNaN(x))return '';return Number(x).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d});}
function num(v){ if(typeof v==='number')return v; if(v==null||v==='')return NaN; var s=String(v).trim().replace(/^=/,'').replace(/,/g,'.'); if(!/^[0-9.+\-*/() ]+$/.test(s))return NaN; try{var r=Function('"use strict";return ('+s+')')();return typeof r==='number'&&isFinite(r)?r:NaN;}catch(e){return NaN;} }
function codOf(c){var s=String(c==null?'':c).trim();return /^\d+$/.test(s)?('000'+parseInt(s,10)).slice(-3):s;}
function keyOf(cod,suerte){return codOf(cod)+'|'+String(suerte==null?'':suerte).trim().toUpperCase();}
function same(a,b){ if(a===b)return true; if((a==null||a==='')&&(b==null||b===''))return true; var na=Number(a),nb=Number(b); if(typeof a==='number'&&typeof b==='number')return Math.abs(na-nb)<1e-9; return String(a).trim()===String(b).trim(); }

/* ================= Estado ================= */
var KEY='canalabores-riegos-v1', ST, SOLO=!!window.RIE_STANDALONE;
function blank(){var s=JSON.parse(JSON.stringify(window.RIE_SEED||{base:{cols:[],rows:[]},tecnicos:{},edits:{},riegos:{},notas:{}}));s.historial=s.historial||[];s.log=s.log||[];s.tecApp=s.tecApp||{};return s;}
function load(){try{var t=localStorage.getItem(KEY);if(t)ST=JSON.parse(t);}catch(e){} if(!ST||!ST.base)ST=blank(); ST.tecApp=ST.tecApp||{};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){toast('No se pudo guardar en el equipo: '+e.message);} if(NUBE_ON())window.NUBE.programar();}
/* Base de datos (nube.js): sube los cambios y baja los de los demás equipos */
function NUBE_ON(){ return !!(window.NUBE&&window.NUBE.activa&&window.NUBE.haySesion()); }
var RED='';
function redTxt(){ if(!NUBE_ON())return ''; var p=window.NUBE.pendientes();
  if(RED==='sincronizando')return '☁ Guardando…'; if(RED==='sin señal')return '⚠ Sin señal'+(p?' · '+p+(p===1?' cambio':' cambios')+' por subir':'');
  if(RED==='base vacía')return '⚠ La base de datos aún no tiene datos de riegos';
  if(RED==='error')return '⚠ No se pudo guardar en la base'; return p?'☁ '+p+(p===1?' cambio':' cambios')+' por subir':'☁ Guardado en la base de datos'; }
load();
function usuario(){try{var a=window.CLAPP&&window.CLAPP.me();return a?a.nombre:'Usuario';}catch(e){return 'Usuario';}}
function puede(p){ try{ if(window.CLAPP&&window.CLAPP.puede)return !!window.CLAPP.puede(p); }catch(e){} return true; }
function enAlcance(r){ try{ return !(window.CLAPP&&window.CLAPP.alcance)||!!window.CLAPP.alcance({'Hda':r.v.hda,'Sector':r.v.tecnico},r.k); }catch(e){ return true; } }
function logAdd(k,campo,antes,despues){ST.log.unshift({k:k,campo:campo,antes:antes,despues:despues,u:usuario(),t:new Date().toISOString()}); if(ST.log.length>800)ST.log.length=800;}

/* ================= Filas calculadas ================= */
var ROWS=[], TECH_HDA={}, CEN={}, SEC={};
/* Lista «Técnicos por lote» del Inventario (2026-12-16, él: «conéctalas»): por nombre de hacienda + lote, porque Riegos usa otros códigos (Media Luna 003 / 033) */
function cenNh(s){ return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^\s*\d+\s+/,'').replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim(); }
function cenNl(l){ l=String(l==null?'':l).trim().toUpperCase(); return /^\d+$/.test(l)?String(parseInt(l,10)):l; }
function cenKey(hda,lote){ return cenNh(hda)+'|'+cenNl(lote); }
function cargarCen(){ CEN={}; SEC={}; try{ var j=JSON.parse(localStorage.getItem('riegos-tecnicos-lista')||'null'), s=JSON.parse(localStorage.getItem('canalabores-nube-sesion')||'null');
  if(j&&Array.isArray(j.l)&&(!s||!s.uid||j.uid===s.uid))j.l.forEach(function(x){ if(!x)return; var kk=cenKey(x.hda,x.lote); if(x.tecnico)CEN[kk]=String(x.tecnico).trim(); if(x.sector)SEC[kk]=String(x.sector).trim(); }); }catch(e){} }
function tecCen(v){ return CEN[cenKey(v.hda,v.suerte)]||''; }
/* Sector de la lista del Inventario (2026-12-20, él: «no se vea la hacienda sino el sector», en la app y en el informe). Sin sector → hacienda. */
function secCen(v){ return SEC[cenKey(v.hda,v.suerte)]||''; }
function baseRows(){var c=ST.base.cols;return ST.base.rows.map(function(r){var o={};c.forEach(function(h,i){o[h]=r[i];});return o;});}
/* Lee una fila del Inicial con encabezados originales → objeto con claves internas */
function fromBase(o){var v={}; BASE.forEach(function(b){v[b[0]]=o[b[1]];}); v.hda=String(v.hda==null?'':v.hda).trim(); v.cod=codOf(v.cod); return v;}
function tecnicosPorHacienda(list){ /* técnico más frecuente de cada hacienda: solo como SUGERENCIA en el menú */
  var c={}; list.forEach(function(v){var k=keyOf(v.cod,v.suerte), t=ST.tecApp[k]||ST.tecnicos[k]; if(!t)return; c[v.cod]=c[v.cod]||{}; c[v.cod][t]=(c[v.cod][t]||0)+1;});
  var m={}; Object.keys(c).forEach(function(h){m[h]=Object.keys(c[h]).sort(function(a,b){return c[h][b]-c[h][a];})[0];}); return m;
}
function build(){
  var hoy=todaySerial(), f0=ST.base.fecha;
  cargarCen(); var bs=baseRows().map(fromBase); TECH_HDA=tecnicosPorHacienda(bs);
  ROWS=bs.map(function(b,idx){
    var k=keyOf(b.cod,b.suerte), ed=ST.edits[k]||{}, v=JSON.parse(JSON.stringify(b)), mark={};
    Object.keys(ed).forEach(function(f){ if(same(ed[f].base,b[f])){ v[f]=ed[f].v; mark[f]='ed'; } else mark[f]='old'; });
    if(mark.estado==='ed'||mark.edad==='ed') v.esuerte=estadoSuerte(v.estado,v.edad);
    if(mark.dias==='ed') v.obs=obsDe(v.dias);
    var tc=tecCen(b), t=tc||ST.tecApp[k]||ST.tecnicos[k], tsrc=tc?'lista':ST.tecApp[k]?'app':(ST.tecnicos[k]?'excel':'');
    v.sector=secCen(b)||v.hda;
    v.tecSug=TECH_HDA[b.cod]||''; /* sin técnico: se escoge en el menú, no se asume */
    v.tecnico=t||''; if(!tc&&ST.tecApp[k])mark.tecnico='ed';
    var rg=REGISTRO_RIEGOS?ST.riegos[k]||null:null;
    v.prio=prioridadDe(v,!!rg);
    v.prioSinRiego=prioridadDe(v,false);
    v.fechaEst=(typeof f0==='number'&&!isNaN(Number(v.dias)))?f0+Number(v.dias):'';
    v.faltan=v.fechaEst!==''?v.fechaEst-hoy:'';
    v.riego=rg?rg.fecha:''; v.nota=ST.notas[k]?ST.notas[k].txt:'';
    return {k:k,i:idx,v:v,b:b,mark:mark,tsrc:tsrc,rg:rg,ed:Object.keys(mark).some(function(f){return mark[f]==='ed'&&f!=='tecnico';})};
  });
}
/* Orden del Excel: por prioridad (1 primero), conservando el orden del Inicial dentro de cada prioridad */
function finalOrder(){return ROWS.slice().sort(function(a,b){return (a.v.prio-b.v.prio)||(a.i-b.i);});}
function tecnicos(){var m={}; ROWS.forEach(function(r){if(r.v.tecnico)m[r.v.tecnico]=1;}); Object.keys(ST.tecnicos).forEach(function(k){m[ST.tecnicos[k]]=1;}); return Object.keys(m).sort();}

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
  if(!s.xml)return [];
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
/* Convierte el Inicial en {fecha, cols (encabezados estándar), rows} */
function parseInicial(book,nombre){
  var NB={}; BASE.forEach(function(b){NB[norm(b[1])]=b[0];}); Object.keys(ALIAS).forEach(function(a){NB[a]=ALIAS[a];});
  var pick=null;
  book.sheets.some(function(s){
    var g=sheetGrid(s,book.ss,15);
    for(var r=0;r<g.length;r++){var row=g[r]||[], m={};
      row.forEach(function(h,i){var k=NB[norm(h)]; if(k&&m[k]==null)m[k]=i;});
      if(m.suerte!=null&&m.dias!=null&&(m.hda!=null||m.cod!=null)){pick={s:s,hr:r,m:m};return true;}}
    return false;
  });
  if(!pick)throw new Error('No encontré la tabla del Inicial (fila con «Hacienda», «Suerte» y «Días para Riego»).');
  var falta=BASE.filter(function(b){return pick.m[b[0]]==null&&['zona','evap','evt','pp','obs','esuerte','nriegos','las'].indexOf(b[0])<0;}).map(function(b){return b[1];});
  if(falta.length)throw new Error('Al archivo le faltan columnas: '+falta.join(', ')+'.');
  var g=sheetGrid(pick.s,book.ss), rows=[];
  for(var i=pick.hr+1;i<g.length;i++){var row=g[i]; if(!row)continue;
    var su=row[pick.m.suerte]; if(su==null||String(su).trim()==='')continue;
    var o=BASE.map(function(b){var c=pick.m[b[0]];var v=c==null?null:row[c];return v===undefined?null:v;});
    var ie=BASE.map(function(b){return b[0];});
    var get=function(k){return o[ie.indexOf(k)];}, set=function(k,v){o[ie.indexOf(k)]=v;};
    if(get('hda')!=null)set('hda',String(get('hda')).trim());
    set('cod',codOf(get('cod')));
    if(!get('esuerte'))set('esuerte',estadoSuerte(get('estado'),get('edad')));
    if(!get('obs'))set('obs',obsDe(get('dias')));
    rows.push(o);
  }
  /* Fecha del reporte: del nombre del archivo (29-11-26), o de un texto «al día dd/mm/aaaa» en la hoja */
  var fecha=null, m=/(\d{1,2})[-_.\/ ](\d{1,2})[-_.\/ ](\d{2,4})/.exec(nombre||'');
  if(m)fecha=serialDMY(+m[1],+m[2],+m[3]);
  if(fecha==null){ for(var r2=0;r2<pick.hr&&fecha==null;r2++)(g[r2]||[]).forEach(function(v){ var mm=/(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v||'')); if(mm&&fecha==null)fecha=serialDMY(+mm[1],+mm[2],+mm[3]); if(typeof v==='number'&&v>44000&&v<60000&&fecha==null)fecha=Math.floor(v); }); }
  return {nombre:nombre,fecha:fecha,fechaAdivinada:fecha!=null,cargado:new Date().toISOString().slice(0,10),cols:BASE.map(function(b){return b[1];}),rows:rows,hoja:pick.s.name};
}
/* Qué cambia al pasar al Inicial nuevo */
function planImport(nuevo){
  var ix={}; nuevo.cols.forEach(function(h,i){ix[h]=i;});
  var nmap={}; nuevo.rows.forEach(function(r){var o={};nuevo.cols.forEach(function(h,i){o[h]=r[i];});var v=fromBase(o);nmap[keyOf(v.cod,v.suerte)]=v;});
  var viejo={}; baseRows().forEach(function(o){var v=fromBase(o);viejo[keyOf(v.cod,v.suerte)]=v;});
  var p={nuevas:[],retiradas:[],absorbidos:[],siguen:[],vencidas:[],vigentes:0,sinTec:[],total:Object.keys(viejo).length};
  Object.keys(nmap).forEach(function(k){ if(!viejo[k])p.nuevas.push(k); if(!ST.tecApp[k]&&!ST.tecnicos[k]&&!tecCen(nmap[k]))p.sinTec.push(k); });
  p.sinTecInfo=p.sinTec.map(function(k){var v=nmap[k];return {k:k,hda:v.hda,cod:v.cod,suerte:v.suerte,area:v.area,sug:TECH_HDA[v.cod]||''};});
  Object.keys(viejo).forEach(function(k){ if(!nmap[k])p.retiradas.push(k); });
  Object.keys(ST.riegos).forEach(function(k){ var rg=ST.riegos[k];
    /* El Inicial nuevo ya refleja el riego si su fecha es igual o posterior al riego, o si la suerte salió */
    if(!nmap[k]||(typeof nuevo.fecha==='number'&&nuevo.fecha>=rg.fecha))p.absorbidos.push(k); else p.siguen.push(k); });
  Object.keys(ST.edits).forEach(function(k){ var o=nmap[k]; Object.keys(ST.edits[k]).forEach(function(f){ var e=ST.edits[k][f];
    if(!o||!same(e.base,o[f]))p.vencidas.push([k,f,e,o?o[f]:'(suerte retirada)']); else p.vigentes++; }); });
  return p;
}
function applyImport(nuevo,p){
  p.absorbidos.forEach(function(k){ var c=ST.riegos[k]; c.k=k; c.cerrado=new Date().toISOString().slice(0,10); ST.historial.unshift(c); delete ST.riegos[k]; });
  p.vencidas.forEach(function(x){ delete ST.edits[x[0]][x[1]]; if(!Object.keys(ST.edits[x[0]]).length) delete ST.edits[x[0]]; });
  ST.base=nuevo; logAdd('—','Inicial cargado',null,nuevo.nombre+' · '+fdate(nuevo.fecha)); save(); build();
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
function L(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=(i-m-1)/26|0;}return s;}
/* Estilos: fuentes 0 normal · 1 negrita · 2 título · 3 negrita blanca; rellenos 2 verde encabezado · 3 gris claro; borde 1 fino */
function Styles(){
  var fmts={}, fmtList=[], xfs=[], idx={}, dx=[];
  var builtin={'General':0,'0':1,'0.00':2,'#,##0':3,'#,##0.00':4,'0.0%':10,'@':49};
  function fmtId(f){ if(builtin[f]!=null)return builtin[f]; if(!fmts[f]){fmts[f]=164+fmtList.length;fmtList.push(f);} return fmts[f]; }
  function xf(f,o){ o=o||{}; var k=[f,o.font||0,o.fill||0,o.border?1:0,o.wrap?1:0,o.h||''].join('|');
    if(idx[k]==null){idx[k]=xfs.length;xfs.push({n:fmtId(f),font:o.font||0,fill:o.fill||0,border:o.border?1:0,wrap:o.wrap,h:o.h});} return idx[k]; }
  function dxf(font,fill){dx.push([font,fill]);return dx.length-1;}
  xf('General');
  return {xf:xf,dxf:dxf,xml:function(){
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
      (fmtList.length?'<numFmts count="'+fmtList.length+'">'+fmtList.map(function(f,i){return '<numFmt numFmtId="'+(164+i)+'" formatCode="'+xe(f)+'"/>';}).join('')+'</numFmts>':'')+
      '<fonts count="4"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><color rgb="FF17324D"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts>'+
      '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF92D050"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>'+
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>'+
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
      '<cellXfs count="'+xfs.length+'">'+xfs.map(function(x){var al=x.wrap||x.h; return '<xf numFmtId="'+x.n+'" fontId="'+x.font+'" fillId="'+x.fill+'" borderId="'+x.border+'" xfId="0"'+(x.n?' applyNumberFormat="1"':'')+(x.fill?' applyFill="1"':'')+(x.font?' applyFont="1"':'')+(x.border?' applyBorder="1"':'')+(al?' applyAlignment="1"><alignment'+(x.h?' horizontal="'+x.h+'"':'')+' vertical="center"'+(x.wrap?' wrapText="1"':'')+'/></xf>':'/>');}).join('')+'</cellXfs>'+
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'+
      '<dxfs count="'+dx.length+'">'+dx.map(function(d){return '<dxf>'+(d[0]?'<font><b/><color rgb="FF'+d[0]+'"/></font>':'')+(d[1]?'<fill><patternFill patternType="solid"><fgColor rgb="FF'+d[1]+'"/><bgColor rgb="FF'+d[1]+'"/></patternFill></fill>':'')+'</dxf>';}).join('')+'</dxfs>'+
      '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>';
  }};
}
var SST=null;
function cell(ref,v,s,f){
  var sa=s?' s="'+s+'"':'';
  if(f){ var cv=(v===''||v==null||(typeof v==='number'&&!isFinite(v)))?null:v;
    if(cv==null) return '<c r="'+ref+'"'+sa+' t="str"><f>'+xe(f)+'</f><v></v></c>';
    if(typeof cv==='number') return '<c r="'+ref+'"'+sa+'><f>'+xe(f)+'</f><v>'+cv+'</v></c>';
    return '<c r="'+ref+'"'+sa+' t="str"><f>'+xe(f)+'</f><v>'+xe(cv)+'</v></c>'; }
  if(v==null||v==='') return s?'<c r="'+ref+'"'+sa+'/>':'';
  if(typeof v==='number') return isFinite(v)?'<c r="'+ref+'"'+sa+'><v>'+v+'</v></c>':'';
  var t=String(v);
  if(SST.map[t]==null){SST.map[t]=SST.list.length;SST.list.push(t);} SST.n++; return '<c r="'+ref+'"'+sa+' t="s"><v>'+SST.map[t]+'</v></c>';
}
function sstXml(){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'+SST.n+'" uniqueCount="'+SST.list.length+'">'+SST.list.map(function(t){return '<si><t xml:space="preserve">'+xe(t)+'</t></si>';}).join('')+'</sst>';}
/* Hoja a partir de {fila: [celdas]} */
function sheetXml(o){
  var rows=Object.keys(o.rows).map(Number).sort(function(a,b){return a-b;});
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
    '<sheetViews><sheetView workbookViewId="0"'+(o.sel?' tabSelected="1"':'')+(o.zoom?' zoomScale="'+o.zoom+'"':'')+'>'+(o.freeze?'<pane ySplit="'+o.freeze+'" topLeftCell="A'+(o.freeze+1)+'" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="15"/>'+
    (o.cols?'<cols>'+o.cols.map(function(c,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+c[0]+'" customWidth="1"'+(c[1]?' hidden="1"':'')+'/>';}).join('')+'</cols>':'')+
    '<sheetData>'+rows.map(function(r){return '<row r="'+r+'"'+(o.ht&&o.ht[r]?' ht="'+o.ht[r]+'" customHeight="1"':'')+'>'+o.rows[r].join('')+'</row>';}).join('')+'</sheetData>'+
    (o.cf||'')+'<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>'+
    (o.drawing?'<drawing r:id="'+o.drawing+'"/>':'')+(o.table?'<tableParts count="1"><tablePart r:id="'+o.table+'"/></tableParts>':'')+'</worksheet>';
}
/* Gráfico de columnas (agrupadas o apiladas). series: [{name, ref, color, pts:[colores por punto]}] */
function chartXml(o){
  var axT=function(t){return t?'<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1000" b="0"/></a:pPr><a:r><a:rPr lang="es-CO" sz="1000" b="0"/><a:t>'+xe(t)+'</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>':'';};
  var sp=function(c){return '<c:spPr><a:solidFill><a:srgbClr val="'+c.replace('#','')+'"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr>';};
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart>'+
    '<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1400" b="1"/></a:pPr><a:r><a:rPr lang="es-CO" sz="1400" b="1"/><a:t>'+xe(o.title)+'</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>'+
    '<c:plotArea><c:layout/><c:barChart><c:barDir val="col"/><c:grouping val="'+(o.stacked?'stacked':'clustered')+'"/><c:varyColors val="0"/>'+
    o.series.map(function(s,i){return '<c:ser><c:idx val="'+i+'"/><c:order val="'+i+'"/><c:tx>'+(s.nameRef?'<c:strRef><c:f>'+xe(s.nameRef)+'</c:f></c:strRef>':'<c:v>'+xe(s.name)+'</c:v>')+'</c:tx>'+sp(s.color)+'<c:invertIfNegative val="0"/>'+
      (s.pts?s.pts.map(function(c,j){return '<c:dPt><c:idx val="'+j+'"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/>'+sp(c)+'</c:dPt>';}).join(''):'')+
      (o.labels?'<c:dLbls><c:numFmt formatCode="#,##0.0" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:p><a:pPr><a:defRPr sz="900"/></a:pPr><a:endParaRPr lang="es-CO"/></a:p></c:txPr><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>':'')+
      '<c:cat>'+(o.numCat?'<c:numRef><c:f>'+xe(o.cat)+'</c:f></c:numRef>':'<c:strRef><c:f>'+xe(o.cat)+'</c:f></c:strRef>')+'</c:cat><c:val><c:numRef><c:f>'+xe(s.ref)+'</c:f></c:numRef></c:val></c:ser>';}).join('')+
    '<c:gapWidth val="60"/>'+(o.stacked?'<c:overlap val="100"/>':'')+'<c:axId val="1001"/><c:axId val="1002"/></c:barChart>'+
    '<c:catAx><c:axId val="1001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/>'+axT(o.x)+(o.numCat?'<c:numFmt formatCode="d-mmm" sourceLinked="0"/>':'')+'<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="1002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>'+
    '<c:valAx><c:axId val="1002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E5E5E5"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>'+axT(o.y)+'<c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="1001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea>'+
    (o.legend?'<c:legend><c:legendPos val="r"/><c:overlay val="0"/></c:legend>':'')+'<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>';
}
function drawingXml(c0,r0,c1,r1){
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>'+c0+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+r0+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>'+c1+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+r1+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>'+
    '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Gráfico 1"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>';
}
var REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
function rels(list){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+list.map(function(r,i){return '<Relationship Id="rId'+(i+1)+'" Type="'+(r[0].indexOf('http')===0?r[0]:REL+r[0])+'" Target="'+r[1]+'"/>';}).join('')+'</Relationships>';}

/* Columnas de la hoja Worksheet (sin LARA): [encabezado, campo, formato, ancho, oculta] */
var WCOLS=[['Tecnico','tecnico','General',17],['Hacienda','hda','General',14],['Código. de hacienda','cod','@',9],['Zona','zona','General',6],['Suerte','suerte','General',8],
  ['Variedad','variedad','General',13],['Área (ha)','area','#,##0.00',10],['Estado actual','estado','General',11,1],['Núm. riegos','nriegos','0',8],['LAS (mm)','las','0.0',9],
  ['Evaporación promedio. (mm)','evap','0.00',12,1],['Evapotranspiración\n(mm)','evt','0.00',14],['Precipitación acumulada (mm)','pp','0.0',14,1],['Edad (meses)','edad','0.0',8],
  ['Días para Riego','dias','0',9],['Fecha estimada de proximo riego','fechaEst','dd/mm/yyyy',13],['Estado de la suerte','esuerte','General',27],['Observaciones.','obs','General',31],
  ['Prioridad de Riego','prio','0',10],['Riego registrado','riego','dd/mm/yyyy',12],['Nota','nota','General',30]];
var WI={}; WCOLS.forEach(function(c,i){WI[c[1]]=L(i);});

function buildXlsx(){
  SST={map:{},list:[],n:0};
  build(); var st=Styles(), order=finalOrder().filter(enAlcance), n=order.length, r0=11, rN=r0+Math.max(n,1)-1, f0=ST.base.fecha||todaySerial();
  var sTit=st.xf('General',{font:2}), sB=st.xf('General',{font:1}), sHead=st.xf('General',{font:1,fill:2,border:1,wrap:1,h:'center'}), sHL=st.xf('General',{font:1,fill:2,border:1,wrap:1});
  var sDateB=st.xf('dd/mm/yyyy',{font:1}), sTot=st.xf('#,##0.00',{font:1,fill:2,border:1}), sLeg=st.xf('General',{border:1}), sLegC=st.xf('0',{border:1,h:'center'});
  var sCol=WCOLS.map(function(c){return st.xf(c[2],{border:1,h:c[1]==='prio'?'center':undefined});});
  var dRed=st.dxf('FF0000',null), dP={}; [1,2,3,4,5,6].forEach(function(p){dP[p]=st.dxf(PINK[p]?"FFFFFF":null,PCOL[p].slice(1));});
  var R=function(c){return 'Worksheet!$'+WI[c]+'$'+r0+':$'+WI[c]+'$'+rN;};
  var files=[], ctypes=[], wbSheets=[], wbRels=[];
  function addSheet(name,xmlStr,relList){ var i=wbSheets.length+1; wbSheets.push(name); files.push(['xl/worksheets/sheet'+i+'.xml',xmlStr]); ctypes.push(['/xl/worksheets/sheet'+i+'.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml']); if(relList&&relList.length)files.push(['xl/worksheets/_rels/sheet'+i+'.xml.rels',rels(relList)]); return i; }
  var nChart=0;
  function chart(o,anchor){ nChart++; files.push(['xl/charts/chart'+nChart+'.xml',chartXml(o)]); files.push(['xl/drawings/drawing'+nChart+'.xml',drawingXml.apply(null,anchor)]); files.push(['xl/drawings/_rels/drawing'+nChart+'.xml.rels',rels([['chart','../charts/chart'+nChart+'.xml']])]);
    ctypes.push(['/xl/charts/chart'+nChart+'.xml','application/vnd.openxmlformats-officedocument.drawingml.chart+xml'],['/xl/drawings/drawing'+nChart+'.xml','application/vnd.openxmlformats-officedocument.drawing+xml']); return ['drawing','../drawings/drawing'+nChart+'.xml']; }

  /* ---------- Worksheet ---------- */
  var rows={};
  /* La leyenda de prioridades va en R:S (sobre Observaciones / Prioridad), como en el archivo original (S:T antes de quitar LARA) */
  var LD=WI.obs, LP=WI.prio, LX=WI.riego;
  rows[1]=[cell(LD+'1','Descripción',sHL),cell(LP+'1','Prioridad',sHL)];
  PRIOR.forEach(function(p,i){ var r=i+2; rows[r]=rows[r]||[]; rows[r].push(cell(LD+r,p[0],sLeg),cell(LP+r,p[1],sLegC)); });
  rows[2].unshift(cell('A2','Balance Hídrico Producciones Agrícolas Cavi',sTit)); rows[2].push(cell(LX+'2','< 7 días para riego',sB));
  rows[4].unshift(cell('A4','Programación de riegos al día '+fdmy(f0),sTit));
  rows[8].unshift(cell(WI.area+'8','Total',sB),cell(WI.fechaEst+'8','Fecha del reporte',sB)); rows[8].push(cell(LX+'8','> 7 días para riego',sB));
  var totArea=order.reduce(function(s,r){var a=num(r.v.area);return s+(isNaN(a)?0:a);},0);
  rows[9].unshift(cell(WI.area+'9',totArea,sTot,'SUBTOTAL(9,'+WI.area+r0+':'+WI.area+rN+')'),cell(WI.fechaEst+'9',f0,sDateB));
  rows[10]=WCOLS.map(function(c,i){return cell(L(i)+'10',c[0],sHead);});
  order.forEach(function(r,j){ var rn=r0+j;
    rows[rn]=WCOLS.map(function(c,i){ var ref=L(i)+rn, v=r.v[c[1]];
      if(c[1]==='area'||c[1]==='edad'||c[1]==='dias'||c[1]==='nriegos'){var nn=num(v); if(!isNaN(nn))v=nn;}
      if(c[1]==='fechaEst')return cell(ref,v,sCol[i],'$'+WI.fechaEst+'$9+'+WI.dias+rn);
      if(c[1]==='prio')return cell(ref,v,sCol[i],'IF('+WI.riego+rn+'<>"",8,IF('+WI.dias+rn+'<7,IFERROR(VLOOKUP('+WI.esuerte+rn+',$'+LD+'$2:$'+LP+'$9,2,FALSE),8),8))');
      if(c[1]==='riego'||c[1]==='nota')return cell(ref,v===''?null:v,sCol[i]);
      return cell(ref,v,sCol[i]); });
  });
  var pr=LP+'2:'+LP+'9 '+LP+r0+':'+LP+rN;
  var cf='<conditionalFormatting sqref="'+WI.dias+r0+':'+WI.dias+rN+'"><cfRule type="cellIs" dxfId="'+dRed+'" priority="1" operator="lessThan"><formula>7</formula></cfRule></conditionalFormatting>'+
    '<conditionalFormatting sqref="'+pr+'">'+[1,2,3,4,5,6].map(function(p,i){return '<cfRule type="cellIs" dxfId="'+dP[p]+'" priority="'+(i+2)+'" operator="equal"><formula>'+p+'</formula></cfRule>';}).join('')+'</conditionalFormatting>';
  var lastCol=L(WCOLS.length-1);
  addSheet('Worksheet',sheetXml({rows:rows,sel:1,freeze:10,zoom:90,ht:{10:45},cols:WCOLS.map(function(c){return [c[3],c[4]];}),cf:cf,table:'rId1'}),[['table','../tables/table1.xml']]);
  files.push(['xl/tables/table1.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="1" name="Tabla1" displayName="Tabla1" ref="A10:'+lastCol+rN+'" totalsRowShown="0"><autoFilter ref="A10:'+lastCol+rN+'"/>'+
    '<tableColumns count="'+WCOLS.length+'">'+WCOLS.map(function(c,i){return '<tableColumn id="'+(i+1)+'" name="'+xe(c[0].replace('\n','_x000a_'))+'"/>';}).join('')+'</tableColumns><tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>']);
  ctypes.push(['/xl/tables/table1.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml']);

  var sNum=st.xf('#,##0.00',{border:1}), sTxt=st.xf('General',{border:1}), sTxtC=st.xf('@',{border:1,h:'center'}), sC=st.xf('0',{border:1,h:'center'}), sTotL=st.xf('General',{font:1,fill:2,border:1}), sDate=st.xf('d-mmm',{border:1,h:'center'}), sDateL=st.xf('dddd d-mmm-yyyy',{border:1});
  function area(fn){return order.reduce(function(s,r){var a=num(r.v.area);return s+(fn(r)&&!isNaN(a)?a:0);},0);}

  /* ---------- Área a Reportar (prioridades 1 a 6) ---------- */
  var combos={}; order.forEach(function(r){var k=r.v.tecnico+'\u0001'+r.v.cod+'\u0001'+r.v.hda; combos[k]=1;});
  var ck=Object.keys(combos).sort(); rows={};
  rows[1]=[cell('A1','Prioridad de Riego',sB),cell('B1','1 a '+REPORTAR+' (menos de 7 días para riego, sin riego registrado)')];
  rows[3]=['Tecnico','Código. de hacienda','Hacienda','Suma de Área (ha)'].map(function(h,i){return cell(L(i)+'3',h,sHL);});
  ck.forEach(function(k,j){var p=k.split('\u0001'), rn=4+j;
    rows[rn]=[cell('A'+rn,p[0],sTxt),cell('B'+rn,p[1],sTxtC),cell('C'+rn,p[2],sTxt),cell('D'+rn,area(function(r){return r.v.tecnico===p[0]&&r.v.hda===p[2]&&r.v.prio<=REPORTAR;}),sNum,'SUMIFS('+R('area')+','+R('tecnico')+',A'+rn+','+R('hda')+',C'+rn+','+R('prio')+',"<='+REPORTAR+'")')];});
  var rt=4+ck.length; rows[rt]=[cell('A'+rt,'Total general',sTotL),cell('B'+rt,'',sTotL),cell('C'+rt,'',sTotL),cell('D'+rt,area(function(r){return r.v.prio<=REPORTAR;}),sTot,'SUM(D4:D'+(rt-1)+')')];
  addSheet('Área a Reportar',sheetXml({rows:rows,cols:[[20],[11],[16],[16]]}));

  /* ---------- Área por Prioridad ---------- */
  rows={}; var P8=[1,2,3,4,5,6,7,8];
  rows[1]=[cell('A1','Área por prioridad de riego',sTit)];
  rows[3]=['Prioridad','Área (ha)','Descripción'].map(function(h,i){return cell(L(i)+'3',h,sHL);});
  P8.forEach(function(p,j){var rn=4+j; rows[rn]=[cell('A'+rn,p,sC),cell('B'+rn,area(function(r){return r.v.prio===p;}),sNum,'SUMIFS('+R('area')+','+R('prio')+',A'+rn+')'),cell('C'+rn,p===8?'Sin prioridad (7 días o más, o ya regada)':PDESC[p],sTxt)];});
  rows[12]=[cell('A12','Total general',sTotL),cell('B12',totArea,sTot,'SUM(B4:B11)'),cell('C12','',sTotL)];
  rows[1].push(cell('E1','Área a regar por prioridad ('+nf(totArea,2)+' ha)',sB,'"Área a regar por prioridad ("&FIXED(B12,2)&" ha)"'));
  var d1=chart({title:'Área por prioridad de riego',cat:"'Área por Prioridad'!$A$4:$A$11",series:[{name:'Área (ha)',ref:"'Área por Prioridad'!$B$4:$B$11",color:'#7F7F7F',pts:P8.map(function(p){return PCOL[p];})}],x:'Prioridad',y:'Área (ha)',labels:1,numCat:0},[4,2,13,22]);
  addSheet('Área por Prioridad',sheetXml({rows:rows,cols:[[11],[12],[40]],drawing:'rId1'}),[d1]);

  /* ---------- Prioridad de riego por Hacienda ---------- */
  rows={}; var hdas={}; order.forEach(function(r){hdas[r.v.hda]=1;}); var hl=Object.keys(hdas).sort();
  rows[1]=[cell('A1','Área (ha) por hacienda y prioridad de riego',sTit)];
  rows[3]=[cell('A3','Hacienda',sHL)].concat(P8.map(function(p,i){return cell(L(i+1)+'3',p,st.xf('0',{font:1,fill:2,border:1,h:'center'}));}),[cell(L(9)+'3','Total general',sHL)]);
  hl.forEach(function(h,j){var rn=4+j; rows[rn]=[cell('A'+rn,h,sTxt)].concat(P8.map(function(p,i){return cell(L(i+1)+rn,area(function(r){return r.v.hda===h&&r.v.prio===p;}),sNum,'SUMIFS('+R('area')+','+R('hda')+',$A'+rn+','+R('prio')+','+L(i+1)+'$3)');}),[cell(L(9)+rn,area(function(r){return r.v.hda===h;}),sTot,'SUM(B'+rn+':I'+rn+')')]);});
  var rh=4+hl.length; rows[rh]=[cell('A'+rh,'Total general',sTotL)].concat(P8.concat([9]).map(function(p,i){return cell(L(i+1)+rh,p===9?totArea:area(function(r){return r.v.prio===p;}),sTot,'SUM('+L(i+1)+'4:'+L(i+1)+(rh-1)+')');}));
  var ph="'Prioridad de riego por Hacienda'!";
  var d2=chart({title:'Área con prioridad de riego por hacienda',cat:ph+'$A$4:$A$'+(rh-1),stacked:1,legend:1,series:[1,2,3,4,5,6,7].map(function(p,i){return {nameRef:ph+'$'+L(i+1)+'$3',ref:ph+'$'+L(i+1)+'$4:$'+L(i+1)+'$'+(rh-1),color:PCOL[p]};}),x:'Hacienda',y:'Área (ha)'},[0,rh+1,10,rh+22]);
  addSheet('Prioridad de riego por Hacienda',sheetXml({rows:rows,cols:[[16],[9],[9],[9],[9],[9],[9],[9],[9],[13]],drawing:'rId1'}),[d2]);

  /* ---------- Área próxima a regar (por fecha estimada) ---------- */
  rows={}; var fs={}; order.forEach(function(r){if(typeof r.v.fechaEst==='number')fs[r.v.fechaEst]=1;}); var fl=Object.keys(fs).map(Number).sort(function(a,b){return a-b;});
  rows[1]=[cell('A1','Área próxima a regar · por fecha estimada del próximo riego',sTit)];
  rows[3]=['Fecha','Área (ha)','Día'].map(function(h,i){return cell(L(i)+'3',h,sHL);});
  fl.forEach(function(f,j){var rn=4+j; rows[rn]=[cell('A'+rn,f,sDate),cell('B'+rn,area(function(r){return r.v.fechaEst===f;}),sNum,'SUMIFS('+R('area')+','+R('fechaEst')+',A'+rn+')'),cell('C'+rn,f,sDateL,'A'+rn)];});
  var rf=4+fl.length; rows[rf]=[cell('A'+rf,'Total general',sTotL),cell('B'+rf,totArea,sTot,'SUM(B4:B'+(rf-1)+')'),cell('C'+rf,'',sTotL)];
  var pf="'Área proxima a regar'!";
  var d3=chart({title:'Área próxima a regar',cat:pf+'$A$4:$A$'+(rf-1),numCat:1,series:[{name:'Área (ha)',ref:pf+'$B$4:$B$'+(rf-1),color:'#2F6FA8'}],x:'Fecha de próximo riego',y:'Área (ha)'},[4,2,22,24]);
  addSheet('Área proxima a regar',sheetXml({rows:rows,cols:[[11],[11],[24]],drawing:'rId1'}),[d3]);

  /* ---------- Técnicos ---------- */
  rows={}; rows[1]=['Código. de hacienda','Hacienda','Suerte','Técnico','Origen'].map(function(h,i){return cell(L(i)+'1',h,sHL);});
  ROWS.filter(enAlcance).slice().sort(function(a,b){return a.v.cod<b.v.cod?-1:a.v.cod>b.v.cod?1:String(a.v.suerte).localeCompare(String(b.v.suerte),'es',{numeric:true});}).forEach(function(r,j){var rn=2+j;
    rows[rn]=[cell('A'+rn,r.v.cod,sTxtC),cell('B'+rn,r.v.hda,sTxt),cell('C'+rn,r.v.suerte,sTxt),cell('D'+rn,r.v.tecnico,sTxt),cell('E'+rn,{lista:'Lista de técnicos (Inventario)',app:'Asignado en la app',excel:'Programación anterior',asumido:'Asumido por hacienda (revisar)','':'Sin técnico'}[r.tsrc],sTxt)];});
  addSheet('Técnicos',sheetXml({rows:rows,cols:[[11],[16],[9],[20],[28]],freeze:1}));

  /* ---------- Cambios (auditoría) ---------- */
  var crow=[['Suerte','Hacienda','Campo','Valor del Inicial','Valor en el Final','Quién','Cuándo']], om={};
  ROWS.forEach(function(r){om[r.k]=r;});
  if(REGISTRO_RIEGOS)Object.keys(ST.riegos).forEach(function(k){var g=ST.riegos[k],r=om[k];if(!r||!enAlcance(r))return; crow.push([r.v.suerte,r.v.hda,'Riego registrado','Prioridad '+r.v.prioSinRiego,fdmy(g.fecha)+' → prioridad 8',g.u||'',(g.t||'').slice(0,10)]);});
  Object.keys(ST.edits).forEach(function(k){var r=om[k];if(!r||!enAlcance(r))return;Object.keys(ST.edits[k]).forEach(function(f){var e=ST.edits[k][f]; if(r.mark[f]!=='ed')return; crow.push([r.v.suerte,r.v.hda,ENAME[f]||f,e.base,e.v,e.u||'',(e.t||'').slice(0,10)]);});});
  Object.keys(ST.tecApp).forEach(function(k){var r=om[k];if(!r||!enAlcance(r))return; crow.push([r.v.suerte,r.v.hda,'Técnico',ST.tecnicos[k]||'(sin técnico)',ST.tecApp[k],'','']);});
  Object.keys(ST.notas).forEach(function(k){var x=ST.notas[k],r=om[k];if(!r||!enAlcance(r))return; crow.push([r.v.suerte,r.v.hda,'Nota','',x.txt,x.u||'',(x.t||'').slice(0,10)]);});
  rows={}; crow.forEach(function(rw,i){rows[i+1]=rw.map(function(v,j){return cell(L(j)+(i+1),v,i===0?sHL:sTxt);});});
  addSheet('Cambios',sheetXml({rows:rows,cols:[[9],[14],[18],[20],[26],[18],[12]],freeze:1}));

  /* ---------- Paquete ---------- */
  files.unshift(
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
      ctypes.map(function(c){return '<Override PartName="'+c[0]+'" ContentType="'+c[1]+'"/>';}).join('')+
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>'],
    ['_rels/.rels',rels([['officeDocument','xl/workbook.xml'],['http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties','docProps/core.xml'],['extended-properties','docProps/app.xml']])],
    ['docProps/core.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Programación de riegos</dc:title><dc:creator>CañaLabores</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString().slice(0,19)+'Z</dcterms:created></cp:coreProperties>'],
    ['docProps/app.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>CañaLabores</Application></Properties>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+wbSheets.map(function(s,i){return '<sheet name="'+xe(s)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
    ['xl/_rels/workbook.xml.rels',rels(wbSheets.map(function(s,i){return ['worksheet','worksheets/sheet'+(i+1)+'.xml'];}).concat([['styles','styles.xml'],['sharedStrings','sharedStrings.xml']]))]
  );
  files.push(['xl/styles.xml',st.xml()],['xl/sharedStrings.xml',sstXml()]);
  SST=null;
  return zip(files);
}
function fechaArchivo(){var f=sd(ST.base.fecha||todaySerial());return ('0'+f.getUTCDate()).slice(-2)+'-'+('0'+(f.getUTCMonth()+1)).slice(-2)+'-'+String(f.getUTCFullYear()).slice(-2);} /* fecha del balance hídrico, DD-MM-AA */
function nombreFinal(){return 'Programación de riegos '+fechaArchivo()+'.xlsx';}
var DL=null;
try{ if(window.claude&&typeof window.claude.use==='function') window.claude.use('downloads').then(function(d){DL=d;},function(){}); }catch(e){}
function descargar(){
  var blob, name=nombreFinal();
  try{ blob=buildXlsx(); }catch(e){ console.error(e); SST=null; toast('No se pudo generar el Excel: '+e.message); return; }
  if(DL){
    blob.arrayBuffer().then(function(buf){ return DL.save({filename:name,data:new Uint8Array(buf)}); })
      .then(function(){ toast('Excel guardado: '+name); })
      .catch(function(e){ var c=e&&e.code; toast(c==='declined'?'Descarga cancelada':'No se pudo guardar el Excel'+(c?' ('+c+')':'')); });
    return;
  }
  var url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},4000);
  toast('Excel generado: '+name);
}

/* ================= Reporte por técnico (imagen para WhatsApp) ================= */
var IMG_COLS=[['Tecnico','tecnico',134,'l'],['Sector','sector',110,'r'],['Código. de hacienda','cod',66,'c'],['Zona','zona',42,'r'],['Suerte','suerte',66,'r'],
  ['Variedad','variedad',142,'r'],['Área (ha)','area',84,'r'],['Edad (meses)','edad',84,'r'],['Días para Riego','dias',90,'r'],['Fecha estimada de proximo riego','fechaEst',110,'c'],
  ['Estado de la suerte','esuerte',198,'c'],['Observaciones.','obs',224,'l'],['Prioridad de Riego','prio',108,'c']];
var IMG_FONT='Calibri, Carlito, "Segoe UI", Arial, sans-serif', IMG_VERDE='#92D050', IMG_P7="#2F6DB5";
function primerNombre(t){return String(t||'').trim().split(/\s+/)[0]||'Técnico';}
function tituloBh(t){return 'Bh '+primerNombre(t);}
function filasTecnico(t){return finalOrder().filter(function(r){return r.v.tecnico===t&&enAlcance(r);});}
function numTxt(x,d){ var n=num(x); if(isNaN(n))return x==null?'':String(x); return d==null?String(Math.round(n*100)/100).replace('.',','):nf(n,d); }
function imgCelda(r,c){ var v=r.v[c[1]];
  if(c[1]==='area')return numTxt(v,2); if(c[1]==='edad')return numTxt(v); if(c[1]==='dias')return numTxt(v,0);
  if(c[1]==='fechaEst')return typeof v==='number'?fdmy(v):''; if(c[1]==='zona')return v==null?'':String(v);
  if(c[1]==='obs'&&r.rg)return 'Regada el '+fdmy(r.rg.fecha);
  return v==null?'':String(v); }
function reporteCanvas(t){
  var rows=filasTecnico(t), S=2, RH=18.5, HH=70, LH=18, TOP=LH*9+4, W=0;
  IMG_COLS.forEach(function(c){W+=c[2];}); var EXTRA=175, CW=W+EXTRA, CH=TOP+HH+rows.length*RH+14;
  var cv=document.createElement('canvas'); cv.width=Math.ceil(CW*S); cv.height=Math.ceil(CH*S);
  var g=cv.getContext('2d'); g.scale(S,S); g.fillStyle='#fff'; g.fillRect(0,0,CW,CH); g.textBaseline='middle';
  var X=[0]; IMG_COLS.forEach(function(c,i){X.push(X[i]+c[2]);});
  function font(sz,b,it){g.font=(it?'italic ':'')+(b?'bold ':'')+sz+'px '+IMG_FONT;}
  function fit(s,w){ s=String(s); if(g.measureText(s).width<=w)return s; while(s.length>1&&g.measureText(s+'…').width>w)s=s.slice(0,-1); return s+'…'; }
  function txt(s,x,y,w,h,al,col){ g.fillStyle=col||'#000'; s=fit(s,w-6); var tx=al==='l'?x+3:al==='r'?x+w-3:x+w/2; g.textAlign=al==='l'?'left':al==='r'?'right':'center'; g.fillText(s,tx,y+h/2+1); }
  function box(x,y,w,h,fill,lw){ if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h);} g.strokeStyle='#000'; g.lineWidth=lw||0.6; g.strokeRect(x,y,w,h); }
  function wrap(s,x,y,w,h,col){ var words=String(s).split(/\s+/), lines=[], cur=''; words.forEach(function(wd){ var tt=cur?cur+' '+wd:wd; if(g.measureText(tt).width>w-6&&cur){lines.push(cur);cur=wd;} else cur=tt; }); if(cur)lines.push(cur);
    var lh=16, y0=y+h/2-(lines.length-1)*lh/2; g.fillStyle=col; g.textAlign='center'; lines.forEach(function(l,i){g.fillText(fit(l,w-4),x+w/2,y0+i*lh+1);}); }
  /* Título */
  font(27,1,1); g.fillStyle='#000'; g.textAlign='center'; var tcx=X[10]/2+20;
  g.fillText('Balance Hídrico Producciones Agrícolas Cavi',tcx,40); g.fillText('Programación de riegos al día '+(ST.base.fecha?fdmy(ST.base.fecha):''),tcx,74);
  font(15,1,0); g.textAlign='left'; g.fillText(tituloBh(t),6,TOP-30);
  /* Leyenda de prioridades */
  var lx=X[11], lw1=IMG_COLS[11][2], lw2=IMG_COLS[12][2], ly=0;
  font(13,1); box(lx,ly,lw1,LH); txt('Descripción',lx,ly,lw1,LH,'c'); box(lx+lw1,ly,lw2,LH); txt('Prioridad',lx+lw1,ly,lw2,LH,'c');
  var leg=[[1],[2],[3],[4],[5],[6],[8,'SIN PRIORIDAD DE RIEGO'],[7]];
  font(13,0); leg.forEach(function(p,i){ var y=LH*(i+1), pn=p[0], fill=pn===7?IMG_P7:pn===8?'#fff':PCOL[pn];
    box(lx,y,lw1,LH); txt(p[1]||PDESC[pn]||'',lx,y,lw1,LH,pn===7?'c':'l'); box(lx+lw1,y,lw2,LH,fill); txt(String(pn),lx+lw1,y,lw2,LH,'c',PINK[pn]); });
  box(lx+lw1+lw2,LH,EXTRA-2,LH*6); font(22,0); g.fillStyle='#000'; g.textAlign='center'; g.fillText('< 7 dias para',lx+lw1+lw2+(EXTRA-2)/2,LH*4-12); g.fillText('Riego.',lx+lw1+lw2+(EXTRA-2)/2,LH*4+16);
  font(14,1); box(lx+lw1+lw2,LH*7,EXTRA-2,LH); txt('> 7 dias para riego',lx+lw1+lw2,LH*7,EXTRA-2,LH,'c');
  /* Total del técnico */
  var tot=rows.reduce(function(s,r){var a=num(r.v.area);return s+(isNaN(a)?0:a);},0), ax=X[6], aw=IMG_COLS[6][2];
  font(15,1,1); box(ax,TOP-36,aw,18,IMG_VERDE); txt('Total',ax,TOP-36,aw,18,'c','#fff');
  font(13,0); box(ax,TOP-18,aw,18,IMG_VERDE); txt(nf(tot,2),ax,TOP-18,aw,18,'c','#fff');
  /* Encabezados */
  font(13,1); IMG_COLS.forEach(function(c,i){ box(X[i],TOP,c[2],HH,IMG_VERDE); wrap(c[0],X[i],TOP,c[2],HH,'#fff'); });
  /* Filas */
  rows.forEach(function(r,j){ var y=TOP+HH+j*RH, d=num(r.v.dias), urg=!isNaN(d)&&d<7;
    IMG_COLS.forEach(function(c,i){ var fill=null, col='#000'; font(13,0);
      if(c[1]==='dias'&&urg){fill='#D9D9D9';col='#FF0000';font(13,1);}
      if(c[1]==='prio'&&r.v.prio<8)fill=r.v.prio===7?IMG_P7:PCOL[r.v.prio];
      if(c[1]==='prio'&&PINK[r.v.prio])col=PINK[r.v.prio];
      if(c[1]==='obs'&&r.rg)col='#1F6FB2';
      box(X[i],y,c[2],RH,fill,0.4); txt(imgCelda(r,c),X[i],y,c[2],RH,c[3],col); }); });
  if(!rows.length){font(15,0);txt('Sin suertes asignadas',0,TOP+HH,W,30,'c');}
  return cv;
}
/* --- Formato nuevo (diseño para celular): 1080 px de ancho, por urgencia, con páginas --- */
var NV={green:'#1F5C3A',lime:'#B9E58A',ink:'#17201B',mute:'#56625B',line:'#E1E6E2',soft:'#E8F1EA',red:'#B3261E',orange:'#F08C2B',oink:'#2B1700',
  font:'"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  pc:{1:["#8E1B12","#fff"],2:["#D7301F","#fff"],3:["#EE5A2B","#2A0A00"],4:["#F58B3C","#2B1300"],5:["#F8B436","#2E2000"],6:["#F9DA4F","#2E2600"],7:["#2F6DB5","#fff"],8:["#C9D0CB","#1A1F1C"]},
  pd:{1:'Plantilla 4–7 meses',2:'Soca 4–7 meses',3:'Plantilla 7–10 meses',4:'Soca 7–10 meses',5:'Plantilla 2–4 meses',6:'Soca 2–4 meses',7:'Soca más de 10 meses',8:'estado fuera de la tabla'}};
var NV_W=540, NV_MAXH=Infinity, NV_S=2; /* una sola imagen por técnico (sin páginas) */
function nvDdm(n){var d=sd(n);return ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2);}
function nvBloques(t){
  /* Organizado por PRIORIDAD DE RIEGO (1 → 7); dentro de cada prioridad, la más atrasada primero. */
  var rows=filasTecnico(t), A=function(xs){return nf(sumA(xs),2);};
  var dOf=function(r){var d=num(r.v.dias);return isNaN(d)?999:d;};
  var reg=rows.filter(function(r){return r.rg;}), act=rows.filter(function(r){return !r.rg;});
  var conP=act.filter(function(r){return r.v.prio<8;}), late=act.filter(function(r){return dOf(r)<0;});
  var sinP=act.filter(function(r){return r.v.prio>=8;});
  var fuera=sinP.filter(function(r){return dOf(r)<7;}).sort(function(a,b){return dOf(a)-dOf(b)||a.i-b.i;});
  var q15=sinP.filter(function(r){var d=dOf(r);return d>=7&&d<=15;}).sort(function(a,b){return dOf(a)-dOf(b)||a.i-b.i;});
  var mas=sinP.filter(function(r){return dOf(r)>15;});
  var ps={}; conP.forEach(function(r){(ps[r.v.prio]=ps[r.v.prio]||[]).push(r);});
  var plist=Object.keys(ps).map(Number).sort(function(a,b){return a-b;});
  var B=[], resumen=plist.map(function(p){return {p:p,n:ps[p].length,ha:sumA(ps[p]),late:ps[p].filter(function(r){return dOf(r)<0;}).length};});
  B.push({k:'resumen',h:96+resumen.length*28+(sinP.length?28:0)+(reg.length?28:0),L:resumen,sinP:sinP,reg:reg,conP:conP,late:late,rows:rows});
  plist.forEach(function(p){ var xs=ps[p].sort(function(a,b){return dOf(a)-dOf(b)||a.i-b.i;}), c=NV.pc[p];
    var s={k:'sec',h:54,p:p,t:'Prioridad '+p+' · '+NV.pd[p],sub:xs.length+(xs.length===1?' suerte · ':' suertes · ')+A(xs)+' ha',bg:c[0],fg:c[1]}; B.push(s);
    xs.forEach(function(r){B.push({k:'row',h:44,r:r,sec:s});}); });
  if(sinP.length){ var s8={k:'sec',h:54,p:8,t:'Sin prioridad de riego',sub:sinP.length+' suertes · '+A(sinP)+' ha',bg:NV.green,fg:'#fff'}; B.push(s8);
    if(fuera.length){B.push({k:'sub',h:30,t:'Faltan menos de 7 días, estado fuera de la tabla',sec:s8}); fuera.forEach(function(r){B.push({k:'row',h:44,r:r,sec:s8});});}
    if(q15.length){B.push({k:'sub',h:30,t:'Faltan 7 a 15 días · '+q15.length+' suertes · '+A(q15)+' ha',sec:s8}); q15.forEach(function(r){B.push({k:'q1',h:38,r:r,sec:s8});});}
    if(mas.length){B.push({k:'sub',h:30,t:'Más de 15 días · resumen por sector',sec:s8}); var hs={}; mas.forEach(function(r){(hs[r.v.sector]=hs[r.v.sector]||[]).push(r);});
      Object.keys(hs).sort().forEach(function(h){var xs=hs[h], nx=xs.reduce(function(m,r){return dOf(r)<dOf(m)?r:m;},xs[0]); B.push({k:'res',h:36,h_:h,n:xs.length,ha:A(xs),nx:nx,sec:s8});}); } }
  if(reg.length){var s3={k:'sec',h:54,p:0,t:'Ya regadas',sub:'registradas en la app',bg:NV.soft,fg:NV.green}; B.push(s3); reg.forEach(function(r){B.push({k:'reg',h:34,r:r,sec:s3});});}
  if(!rows.length)B.push({k:'vacio',h:80});
  return {rows:rows,late:late,reg:reg,B:B};
}
function nvPaginas(t){
  var D=nvBloques(t), TOP1=40+96, TOPN=40+52, FOOT=78, pages=[], cur=null;
  function nueva(){ cur={items:[],h:(pages.length?TOPN:TOP1)}; pages.push(cur); }
  nueva();
  D.B.forEach(function(b,i){
    var nx=D.B[i+1], need=b.h+((b.k==='sec'||b.k==='sub')&&nx?nx.h+(nx.k==='sub'&&D.B[i+2]?D.B[i+2].h:0):0);
    if(b.k==='sec'&&b.p>=1&&b.p<=7&&!NV_FIXH){ /* (en el PDF sí se parte, para no dejar páginas vacías) una prioridad completa no se parte si cabe entera en la página siguiente */
      var todo=b.h; for(var j=i+1;j<D.B.length&&D.B[j].k!=='sec';j++)todo+=D.B[j].h;
      if(cur.h+todo+FOOT>NV_MAXH&&TOPN+todo+FOOT<=NV_MAXH)need=todo; }
    if(cur.h+need+FOOT>NV_MAXH&&cur.items.length){ nueva();
      if(b.k!=='sec'&&b.sec){var c=b.sec; cur.items.push({k:'sec',h:54,p:c.p,t:c.t,sub:'continuación',bg:c.bg,fg:c.fg});cur.h+=54;} }
    cur.items.push(b); cur.h+=b.h; });
  return pages.map(function(p,i){return nvDibujar(t,D,p,i,pages.length);});
}
function nvDibujar(t,D,pg,ip,np){
  var H=NV_FIXH||Math.max(pg.h+78+10, ip===0?640:300), S=NV_FIXH?NV_S:Math.min(NV_S,4000/H), cv=document.createElement('canvas'); cv.width=Math.round(NV_W*S); cv.height=Math.ceil(H*S);
  var g=cv.getContext('2d'); g.scale(S,S); g.fillStyle='#fff'; g.fillRect(0,0,NV_W,H); g.textBaseline='alphabetic';
  function F(sz,w){g.font=(w||400)+' '+sz+'px '+NV.font;}
  function T(s,x,y,col,al){g.fillStyle=col||NV.ink;g.textAlign=al||'left';g.fillText(String(s),x,y);}
  function W(s){return g.measureText(String(s)).width;}
  function fit(s,w){s=String(s);if(W(s)<=w)return s;while(s.length>1&&W(s+'…')>w)s=s.slice(0,-1);return s+'…';}
  function RR(x,y,w,h,r,fill){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fillStyle=fill;g.fill();}
  function chip(p,x,y,sz){var c=NV.pc[p]||NV.pc[8];RR(x,y,sz,sz,sz>20?8:4,c[0]);F(Math.round(sz*.5),800);T(p,x+sz/2,y+sz*.68,c[1],'center');}
  function HL(y){g.fillStyle=NV.line;g.fillRect(20,y,NV_W-40,1);}
  var y=0, L=20, R=NV_W-20, fe=ST.base.fecha?fdmy(ST.base.fecha):'';
  /* banda de marca */
  g.fillStyle=NV.green; g.fillRect(0,0,NV_W,40); F(12.5,700); T('PRODUCCIONES AGRÍCOLAS CAVI',L,25,'#fff'); T('BALANCE HÍDRICO',R,25,NV.lime,'right'); y=40;
  if(ip===0){
    var hs={}, zs={}; D.rows.forEach(function(r){hs[r.v.hda]=r.v.cod;zs[r.v.zona]=1;});
    var sub=(Object.keys(zs).filter(function(z){return z!=='null'&&z!=='';}).map(function(z){return 'Zona '+z;}).join(', ')||'')+' · '+Object.keys(hs).sort().map(function(h){return h+' ('+hs[h]+')';}).join(' · ');
    F(13,700); T('Programación de riegos',L,y+30,NV.green); F(30,800); T(fit(t,360),L,y+64,NV.ink); F(13,400); T(fit(sub,360),L,y+86,NV.mute);
    F(11.5,400); T('Balance al día',R,y+46,NV.mute,'right'); F(20,800); T(fe,R,y+70,NV.ink,'right'); y+=96;

  } else {
    F(22,800); T(fit(t,330),L,y+34,NV.ink); var tw=Math.min(W(t),330); F(14,600); T('· continuación',L+tw+8,y+34,NV.mute); F(14,700); T(fe,R,y+34,NV.ink,'right'); y+=52;
  }
  pg.items.forEach(function(b){
    if(b.k==='sec'){RR(L,y+10,NV_W-40,40,10,b.bg); var tx=L+14; if(b.p>=1&&b.p<=7){RR(L+7,y+15,30,30,7,'rgba(255,255,255,.92)');F(17,800);T(b.p,L+22,y+36,NV.ink,'center');tx=L+47;}
      F(16,800);T(fit(b.t,300),tx,y+36,b.fg);F(12.5,700);T(b.sub,R-14,y+36,b.fg,'right');}
    else if(b.k==='sub'){F(13,700);T(b.t,L,y+22,NV.green);if(b.cols){F(11,400);T(b.cols,R,y+22,NV.mute,'right');}g.fillStyle=NV.green;g.fillRect(L,y+28,NV_W-40,1.5);}
    else if(b.k==='resumen'){ var tot=sumA(b.rows), cp=sumA(b.conP); F(15,800); T('Área con prioridad de riego',L,y+24,NV.ink); F(13,600); T(nf(cp,2)+' de '+nf(tot,2)+' ha',R,y+24,NV.mute,'right');
      var bx=L, bw=NV_W-40, by=y+36; RR(bx,by,bw,26,6,'#EEF1EF'); var xx=bx;
      g.save(); g.beginPath(); g.moveTo(bx+6,by); g.arcTo(bx+bw,by,bx+bw,by+26,6); g.arcTo(bx+bw,by+26,bx,by+26,6); g.arcTo(bx,by+26,bx,by,6); g.arcTo(bx,by,bx+bw,by,6); g.closePath(); g.clip();
      b.L.forEach(function(q){var w=tot?bw*q.ha/tot:0; g.fillStyle=NV.pc[q.p][0]; g.fillRect(xx,by,w,26); if(w>22){F(12,800);T(q.p,xx+w/2,by+18,NV.pc[q.p][1],'center');} xx+=w; g.fillStyle='#fff'; g.fillRect(xx-1,by,1.5,26);}); g.restore();
      F(11.5,400); T('Cada color es una prioridad; el gris es el área sin prioridad (faltan 7 días o más).',L,by+44,NV.mute);
      var yy=by+58; b.L.forEach(function(q){ chip(q.p,L,yy+2,22); F(14,700); T(NV.pd[q.p],L+32,yy+18,NV.ink); F(13,400);
        T(q.n+(q.n===1?' suerte':' suertes')+(q.late?' · '+q.late+' atrasada'+(q.late>1?'s':''):''),L+250,yy+18,q.late?NV.red:NV.mute); F(14,800); T(nf(q.ha,2)+' ha',R,yy+18,NV.ink,'right'); g.fillStyle=NV.line; g.fillRect(L,yy+27,NV_W-40,1); yy+=28; });
      if(b.sinP.length){ RR(L,yy+2,22,22,5,NV.pc[8][0]); F(14,700); T('Sin prioridad de riego',L+32,yy+18,NV.mute); F(13,400); T(b.sinP.length+' suertes',L+250,yy+18,NV.mute); F(14,700); T(nf(sumA(b.sinP),2)+' ha',R,yy+18,NV.mute,'right'); yy+=28; }
      if(b.reg.length){ F(14,700); T('✓',L+5,yy+18,NV.green); T('Ya regadas (app)',L+32,yy+18,NV.green); F(13,400); T(b.reg.length+' suertes',L+250,yy+18,NV.green); F(14,700); T(nf(sumA(b.reg),2)+' ha',R,yy+18,NV.green,'right'); } }
    else if(b.k==='grp'){var c=NV.pc[b.p];RR(L,y+13,10,10,3,c[0]);F(13,800);T('Prioridad '+b.p+' · '+(NV.pd[b.p]||''),L+18,y+23,NV.ink);F(12.5,400);T(b.n+' suertes · '+b.ha+' ha',R,y+23,NV.mute,'right');g.fillStyle=c[0];g.fillRect(L,y+30,NV_W-40,2);}
    else if(b.k==='row'){var r=b.r,v=r.v,d=num(v.dias),late=d<0,tipo=String(v.esuerte||'').split(' ')[0];
      RR(L,y+5,5,34,2.5,(NV.pc[v.prio]||NV.pc[8])[0]); var X0=L+16; F(17,700); var st='Suerte '+v.suerte; T(st,X0,y+21,NV.ink); var sw=W(st); F(13,600); T(fit('· '+v.sector,Math.max(40,210-sw)),X0+sw+6,y+21,NV.mute);
      F(12.5,400); T(fit((v.variedad||'')+' · '+(tipo||'—'),200),X0,y+37,NV.mute);
      /* Edad de la suerte: columna destacada */
      var ex=R-236; RR(ex,y+4,58,36,7,'#EAF2EC'); F(17,800); T(numTxt(v.edad),ex+29,y+22,NV.green,'center'); F(10.5,700); T('meses',ex+29,y+35,NV.green,'center');
      F(16,700); T(nf(num(v.area),2),R-112,y+21,NV.ink,'right'); F(11,600); T('ha',R-112,y+37,NV.mute,'right');
      F(15,800); T(late?'Atrasada '+(-d)+' d':d===0?'Hoy':'Faltan '+numTxt(d,0)+' d',R,y+21,late?NV.red:NV.ink,'right'); F(11.5,400); T(typeof v.fechaEst==='number'?'riego '+nvDdm(v.fechaEst):'',R,y+37,NV.mute,'right'); HL(y+43);}
    else if(b.k==='reg'){var rv=b.r.v; F(14,700); T('✓',L+4,y+23,NV.green); T('Suerte '+rv.suerte,L+24,y+23,NV.ink); F(13,400); T(rv.sector+' · '+numTxt(rv.edad)+' meses · '+nf(num(rv.area),2)+' ha',L+130,y+23,NV.mute); F(13,700); T('Regada '+nvDdm(b.r.rg.fecha),R,y+23,NV.green,'right'); HL(y+33);}
    else if(b.k==='q1'){ /* 7 a 15 días: una suerte por fila, cada número con su nombre (él, 2026-12-20) */
      var v=b.r.v,d=num(v.dias); RR(L,y+5,4,27,2,NV.line); var X0=L+14; F(15,700); var st='Suerte '+v.suerte; T(st,X0,y+20,NV.ink); var sw=W(st); F(12.5,600); T(fit('· '+v.sector,Math.max(40,220-sw)),X0+sw+6,y+20,NV.mute);
      var ex=R-236; RR(ex,y+4,58,30,6,'#EAF2EC'); F(14.5,800); T(numTxt(v.edad),ex+29,y+19,NV.green,'center'); F(9.5,700); T('meses',ex+29,y+30,NV.green,'center');
      F(14,700); T(nf(num(v.area),2),R-112,y+19,NV.ink,'right'); F(10,600); T('ha',R-112,y+31,NV.mute,'right');
      F(13.5,800); T('Faltan '+numTxt(d,0)+' d',R,y+19,NV.ink,'right'); F(10.5,400); T(typeof v.fechaEst==='number'?'riego '+nvDdm(v.fechaEst):'',R,y+31,NV.mute,'right'); HL(y+37);}
    else if(b.k==='q2'){var cw=(NV_W-40-18)/2; b.rs.forEach(function(r,i){var x=L+i*(cw+18),v=r.v; F(13.5,700); T(v.suerte,x,y+18,NV.ink); F(12,400); T(fit(v.sector,cw-146),x+42,y+18,NV.mute); F(13,800); T(numTxt(v.edad),x+cw-92,y+18,NV.green,'right'); F(13,400); T(nf(num(v.area),1),x+cw-46,y+18,NV.ink,'right'); F(13.5,700); T(typeof v.fechaEst==='number'?nvDdm(v.fechaEst):'',x+cw,y+18,NV.ink,'right'); g.fillStyle=NV.line; g.fillRect(x,y+26,cw,1);});}
    else if(b.k==='res'){F(14,700); T(b.h_,L,y+23,NV.ink); F(14,400); T(b.n+' suertes · '+b.ha+' ha · próxima '+(typeof b.nx.v.fechaEst==='number'?nvDdm(b.nx.v.fechaEst):''),R,y+23,NV.ink,'right'); HL(y+35);}
    else if(b.k==='vacio'){F(16,600); T('Sin suertes asignadas',NV_W/2,y+44,NV.mute,'center');}
    y+=b.h; });
  /* pie */
  var fy=H-78; HL(fy); F(11.5,400); T('Prioridad',L,fy+30,NV.mute); var x=L+W('Prioridad')+8; for(var p=1;p<=7;p++){chip(p,x,fy+16,18);x+=24;} T('1 = más urgente',x+6,fy+30,NV.mute);
  T(!REGISTRO_RIEGOS?'Datos del balance hídrico de Cenicaña.':D.reg.length?'Regadas en la app: '+D.reg.length+'. Al regar, márquela en la app.':'Al regar una suerte, márquela en la app de riegos.',L,fy+58,NV.mute); F(11.5,700); T(np>1?'Página '+(ip+1)+' de '+np:tituloBh(t),R,fy+58,NV.mute,'right');
  return cv;
}
function reportePaginas(t,fmt){ return fmt==='clasico'?[reporteCanvas(t)]:nvPaginas(t); }
function cvBlob(cv){ return new Promise(function(ok){ cv.toBlob(function(b){ok(b);},'image/png'); }); }
function nombresImg(t,n){ var a=[]; for(var i=0;i<n;i++)a.push(tituloBh(t)+' '+fechaArchivo()+(n>1?' ('+(i+1)+' de '+n+')':'')+'.png'); return a; }
function reporteArchivos(t,fmt){ var cvs=reportePaginas(t,fmt), ns=nombresImg(t,cvs.length); return Promise.all(cvs.map(cvBlob)).then(function(bs){ return bs.map(function(b,i){return {b:b,name:ns[i]};}); }); }
function bajarBlob(b,name){ var url=URL.createObjectURL(b), a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},4000); }
function guardarImg(b,name){
  if(DL) return b.arrayBuffer().then(function(buf){ return DL.save({filename:name,data:new Uint8Array(buf)}); });
  bajarBlob(b,name); return Promise.resolve();
}
function puedeCompartir(){ try{ return !!(navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'],{type:'image/png'})],'x.png',{type:'image/png'})]})); }catch(e){ return false; } }
function fmtImg(){ return (U.modal&&U.modal.fmt)||'nuevo'; }
function compartirImg(t){
  reporteArchivos(t,fmtImg()).then(function(fs){ var files=fs.map(function(f){return new File([f.b],f.name,{type:'image/png'});});
    return navigator.share({files:files,title:tituloBh(t)+' '+fechaArchivo(),text:tituloBh(t)+' '+fechaArchivo()}); })
   .catch(function(e){ if(e&&e.name==='AbortError')return; toast('No se pudo compartir: '+(e&&e.message||e)); });
}
function guardarVarias(fs){ var p=Promise.resolve(); fs.forEach(function(f){ p=p.then(function(){return guardarImg(f.b,f.name);}).then(function(){return new Promise(function(ok){setTimeout(ok,350);});}); }); return p; }
function descargarImg(t){ reporteArchivos(t,fmtImg()).then(function(fs){ return guardarVarias(fs).then(function(){ toast(fs.length>1?fs.length+' imágenes guardadas: '+tituloBh(t):'Imagen guardada: '+fs[0].name); }); }).catch(function(e){toast('No se pudo guardar la imagen'+(e&&e.code?' ('+e.code+')':''));}); }
function descargarTodas(){ var ts=tecnicosAlcance(), fmt=fmtImg(), n=0, p=Promise.resolve();
  ts.forEach(function(t){ p=p.then(function(){return reporteArchivos(t,fmt);}).then(function(fs){n+=fs.length;return guardarVarias(fs);}).catch(function(){}); });
  p.then(function(){toast(n+' imágenes guardadas ('+ts.length+' técnicos)');}); }
/* --- PDF tamaño carta: el formato nuevo partido en páginas (por prioridad), en alta resolución para ampliar --- */
var NV_FIXH=0, PDF_H=699; /* 540 × 699 px = proporción carta (612 × 792 pt) */
function pdfPaginas(t){ var o=[NV_MAXH,NV_S,NV_FIXH]; NV_MAXH=PDF_H; NV_S=3; NV_FIXH=PDF_H; try{ return nvPaginas(t); } finally{ NV_MAXH=o[0]; NV_S=o[1]; NV_FIXH=o[2]; } }
function cvJpeg(cv){ return new Promise(function(ok,ko){ cv.toBlob(function(b){ if(!b)return ko(new Error('imagen vacía')); b.arrayBuffer().then(function(buf){ ok({d:new Uint8Array(buf),w:cv.width,h:cv.height}); },ko); },'image/jpeg',0.86); }); }
function pdfTxt(s){ var h='FEFF'; for(var i=0;i<s.length;i++)h+=('000'+s.charCodeAt(i).toString(16).toUpperCase()).slice(-4); return '<'+h+'>'; }
function pdfArmar(imgs,titulo){
  var enc=new TextEncoder(), parts=[], off=0, xref=[], n=imgs.length, PW=612, PH=792;
  function put(x){ var b=typeof x==='string'?enc.encode(x):x; parts.push(b); off+=b.length; }
  function obj(k,f){ xref[k]=off; put(k+' 0 obj\n'); f(); put('\nendobj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>');});
  var kids=[]; for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
  obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
  obj(3,function(){put('<< /Title '+pdfTxt(titulo)+' /Producer (Programacion de riegos CAVI) >>');});
  imgs.forEach(function(im,i){ var pg=4+i*3, c=pg+1, x=pg+2, cs='q '+PW+' 0 0 '+PH+' 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /XObject << /Im0 '+x+' 0 R >> >> /Contents '+c+' 0 R >>');});
    obj(c,function(){put('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');});
    obj(x,function(){put('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');put(im.d);put('\nendstream');}); });
  var tot=3+n*3, xo=off, s='xref\n0 '+(tot+1)+'\n0000000000 65535 f \n';
  for(var k=1;k<=tot;k++)s+=('000000000'+xref[k]).slice(-10)+' 00000 n \n';
  put(s+'trailer\n<< /Size '+(tot+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
function pdfDeTecnico(t){ /* un PDF solo con las suertes de ese técnico */
  return Promise.all(pdfPaginas(t).map(cvJpeg)).then(function(imgs){ var tit=tituloBh(t)+' '+fechaArchivo(); return {b:pdfArmar(imgs,tit),name:tit+'.pdf',n:imgs.length}; }); }
function descargarPdf(t){ toast('Preparando el PDF…');
  pdfDeTecnico(t).then(function(f){ return guardarImg(f.b,f.name).then(function(){toast('PDF guardado: '+f.name+' ('+f.n+(f.n===1?' página)':' páginas)'));}); })
   .catch(function(e){toast('No se pudo crear el PDF'+(e&&e.message?': '+e.message:''));}); }
function descargarPdfTodos(){ var ts=tecnicosAlcance(), n=0, p=Promise.resolve(); toast('Preparando '+ts.length+' PDF…');
  ts.forEach(function(t){ p=p.then(function(){return pdfDeTecnico(t);}).then(function(f){ n++; return guardarImg(f.b,f.name); }).then(function(){return new Promise(function(ok){setTimeout(ok,500);});}).catch(function(){}); });
  p.then(function(){toast(n+' PDF guardados, uno por técnico');}); }
function tecnicosAlcance(){ var m={}; ROWS.forEach(function(r){ if(r.v.tecnico&&enAlcance(r))m[r.v.tecnico]=1; }); return Object.keys(m).sort(); }

/* ================= Compartir el informe del Resumen (imagen o PDF, 25-dic-2026) =================
   Dibuja lo mismo que se ve en «Resumen y gráficos», en el mismo orden y con los filtros puestos.
   Bloques {h: alto, d: dibujar(g,y), sig: no dejarlo solo al final de una página}. */
var INF={W:540,L:20,navy:'#17324D',mute:'#4A574E',line:'#D5DCD2',soft:'#F2F5F0',red:'#B3261E'};
function tactil(){ try{ return matchMedia('(pointer:coarse)').matches; }catch(e){ return false; } }
function infUtil(g){ var u={
  F:function(sz,w){ g.font=(w||400)+' '+sz+'px '+NV.font; }, W:function(s){ return g.measureText(String(s)).width; },
  T:function(s,x,y,c,al){ g.fillStyle=c||NV.ink; g.textAlign=al||'left'; g.fillText(String(s),x,y); },
  fit:function(s,w){ s=String(s); if(u.W(s)<=w)return s; while(s.length>1&&u.W(s+'…')>w)s=s.slice(0,-1); return s+'…'; },
  R:function(x,y,w,h,c){ g.fillStyle=c; g.fillRect(x,y,w,h); },
  RR:function(x,y,w,h,r,c){ r=Math.min(r,w/2,h/2); g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); g.fillStyle=c; g.fill(); },
  chip:function(p,x,y,s){ var c=gpc(p); u.RR(x,y,s,s,5,c[0]); u.F(Math.round(s*.58),800); u.T(p,x+s/2,y+s*.71,c[1],'center'); },
  ray:function(x,y,w,h){ u.R(x,y,w,h,INF.soft); g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.strokeStyle=INF.line; g.lineWidth=2; for(var i=-h;i<w;i+=8){ g.beginPath(); g.moveTo(x+i,y+h); g.lineTo(x+i+h,y); g.stroke(); } g.restore(); },
  /* texto en renglones; partes = [[texto, peso, color]] */
  par:function(partes,sz,w){ var ls=[[]], x=0; partes.forEach(function(q){ u.F(sz,q[1]); String(q[0]).split(/(\s+)/).forEach(function(p){ if(!p)return; var pw=u.W(p); if(x+pw>w&&p.trim()&&x>0){ ls.push([]); x=0; } if(!p.trim()&&x===0)return; ls[ls.length-1].push({t:p,x:x,w:q[1],c:q[2]}); x+=pw; }); }); return ls; },
  pinta:function(ls,sz,x,y,lh){ ls.forEach(function(l,i){ l.forEach(function(p){ u.F(sz,p.w); u.T(p.t,x+p.x,y+i*lh,p.c); }); }); }
 }; return u; }
/* Barra por tramos, con la misma regla de la pantalla (gerCallouts): el número va adentro si cabe; si no, debajo con una rayita de su color */
function infTramos(u,seg,sp,ancho,txt,textoSp){
  var it=[]; seg.forEach(function(a,i){ if(a>0)it.push({a:a,c:gpc(i+1),t:txt(a)}); }); if(sp>0)it.push({a:sp,sp:1,t:textoSp}); if(!it.length)return null;
  var tot=it.reduce(function(s,q){return s+q.a;},0), libre=Math.max(0,ancho-2*(it.length-1)-3*it.length), x=0, fuera=[];
  it.forEach(function(q){ q.x=x; q.w=3+q.a/tot*libre; x+=q.w+2; q.f=q.w<=44?11:12.5; u.F(q.f,800); q.d=u.W(q.t)+(q.sp?16:6)<=q.w; if(!q.d)fuera.push(q); });
  var prev=-1e9; u.F(11.5,800); fuera.forEach(function(q){ var bw=u.W(q.t), m=q.x+q.w/2; q.lx=Math.max(m,prev+bw/2+9,bw/2); prev=q.lx+bw/2; q.m=m; });
  return {it:it,fuera:fuera,h:32+(fuera.length?22:0),d:function(x0,y){ it.forEach(function(q){ if(q.sp)u.ray(x0+q.x,y,q.w,32); else u.R(x0+q.x,y,q.w,32,q.c[0]);
      if(!q.d)return; u.F(q.f,800); if(q.sp){ var w=u.W(q.t)+10; u.RR(x0+q.x+q.w/2-w/2,y+8,w,17,4,'#fff'); u.T(q.t,x0+q.x+q.w/2,y+21,INF.mute,'center'); } else u.T(q.t,x0+q.x+q.w/2,y+21,q.c[1],'center'); });
    fuera.forEach(function(q){ u.R(x0+q.m-1,y+33,2,7,q.sp?'#9AA49D':q.c[0]); u.F(11.5,800); u.T(q.t,x0+q.lx,y+52,INF.mute,'center'); }); }};
}
function infDona(x,P){ /* la misma torta de la pantalla, como imagen */
  var s=gDona(x,150,P).svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/var\(--ink\)/g,NV.ink).replace(/var\(--ink-3\)/g,INF.mute).replace(/var\(--f-(body|head)\)/g,'Arial, sans-serif');
  return new Promise(function(ok,ko){ var im=new Image(); im.onload=function(){ok(im);}; im.onerror=function(){ko(new Error('torta'));}; im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s); }); }
function infBloques(){
  var b=scopeList(), G=gerDatos(b), V=gerVista(), T=G.T, tot=G.tot, W=INF.W, L=INF.L, A=W-2*L, R=W-L, B=[];
  var u=infUtil(document.createElement('canvas').getContext('2d')), corto=ST.base.fecha?fcorta(ST.base.fecha).replace('-',' '):'día del balance';
  function add(h,d,sig){ B.push({h:h,d:d,sig:sig}); }
  function linea(q,y){ q.R(L,y,A,1,INF.line); }
  function parrafo(partes,sz,lh,h0,sig){ var ls=u.par(partes,sz,A); add(ls.length*lh+h0,function(q,y){ q.pinta(ls,sz,L,y+lh-4,lh); },sig); }
  function seccion(t,s){ add(46,function(q,y){ q.R(L,y+12,A,3,INF.navy); q.F(20,800); q.T(q.fit(t,A),L,y+39,NV.ink); },1); if(s)parrafo([[s,400,INF.mute]],12.5,16,8,1); }
  function leyenda(sp,desc){ var xs=[], x=0, y=0; [1,2,3,4,5,6,7].concat(sp?[8]:[]).forEach(function(p){ var s=p===8?'Sin prioridad':desc?p+' · '+NV.pd[p]:String(p); u.F(12,400); var w=17+u.W(s)+14; if(x+w-14>A){x=0;y+=18;} xs.push({p:p,s:s,x:x,y:y}); x+=w; });
    add(y+32,function(q,y0){ xs.forEach(function(k){ if(k.p===8)q.ray(L+k.x,y0+k.y+7,12,12); else q.RR(L+k.x,y0+k.y+7,12,12,3,gpc(k.p)[0]); q.F(12,400); q.T(k.s,L+k.x+17,y0+k.y+17,INF.mute); }); }); }
  function cuadros(cs,h,sig){ add(h+12,function(q,y){ var w=(A-10*(cs.length-1))/cs.length; cs.forEach(function(c,i){ var x=L+i*(w+10); q.RR(x,y,w,h,10,INF.line); q.RR(x+1,y+1,w-2,h-2,9,'#fff'); var yy=y+20; if(c[0]){ q.F(12.5,700); q.T(q.fit(c[0],w-20),x+11,yy,NV.ink); yy+=30; } else yy+=9; q.F(26,800); q.T(c[1],x+11,yy,c[3]?INF.red:NV.ink); q.F(11.5,400); q.T(q.fit(c[2],w-16),x+11,yy+19,INF.mute); }); },sig); }
  /* título y resumen */
  add(64,function(q,y){ q.F(27,800); q.T('Informe gerencial de riego',L,y+36,NV.ink); q.F(13,400); q.T(q.fit('Balance hídrico al '+G.fe+' · '+G.filtro+' · '+b.length+' suertes · '+nf(tot,1)+' ha',A),L,y+56,INF.mute); });
  var cp=sumA(G.conP), la=sumA(G.late), pa=[[nf(cp,1)+' ha ('+pct(cp,tot)+' %)',700,NV.ink],[' necesitan riego en menos de 7 días',400,NV.ink]];
  if(G.late.length)pa.push([', de ellas ',400,NV.ink],[nf(la,1)+' ha ya están atrasadas',700,INF.red],[' ('+G.late.length+' suertes)',400,NV.ink]); pa.push(['.',400,NV.ink]);
  if(T[0]&&T[0].cp>0)pa.push([' El técnico con más área prioritaria es ',400,NV.ink],[T[0].t,700,NV.ink],[': '+nf(T[0].cp,1)+' ha ('+pct(T[0].cp,T[0].tot)+' % de su área).',400,NV.ink]);
  parrafo(pa,15.5,22,14);
  cuadros([['Área total',nf(tot,1),'ha · '+b.length+' suertes'],['Con prioridad (1–7)',nf(cp,1),'ha · '+pct(cp,tot)+' % del área',1],['Atrasadas',nf(la,1),'ha · '+G.late.length+' suertes, al '+corto,1]],78);
  /* por técnico: barras o torta */
  var P=V.p, uni=function(x){ return function(a){ if(!P)return nf(a,1); var q=x.tot?a/x.tot*100:0; return (q>0&&q<1?'<1':Math.round(q))+' %'; }; };
  if(V.k==='pie'){
    seccion('Área con prioridad por técnico','Cada torta es el área del técnico, agrupada por urgencia: rojo prioridades 1–2, zapote 3–4, amarillo 5–6, azul 7 y gris sin prioridad.');
    var Z={t:'Total ('+T.length+' técnicos)',n:0,tot:0,cp:0,sp:0,seg:[0,0,0,0,0,0,0]}; T.forEach(function(x){Z.n+=x.n;Z.tot+=x.tot;Z.cp+=x.cp;Z.sp+=x.sp;x.seg.forEach(function(a,i){Z.seg[i]+=a;});});
    var todas=(T.length>1?[Z]:[]).concat(T), por=todas.map(function(x){ return infDona(x,P); });
    return Promise.all(por).then(function(ims){ for(var i=0;i<todas.length;i+=2)(function(i){ add(268,function(q,y,g){ [0,1].forEach(function(k){ var x=todas[i+k]; if(!x)return; var w=(A-14)/2, x0=L+k*(w+14); q.RR(x0,y+4,w,256,10,INF.line); q.RR(x0+1,y+5,w-2,254,9,'#fff'); q.F(15,800); q.T(q.fit(x.t,w-24),x0+12,y+25,NV.ink); q.F(12,400); q.T(x.n+' suertes · '+nf(x.tot,1)+' ha',x0+12,y+41,INF.mute); g.drawImage(ims[i+k],x0+w/2-66,y+42,132,132);
        gDona(x,150,P).parts.forEach(function(s,j){ var yy=y+188+j*15; q.RR(x0+12,yy-9,10,10,3,gGc(s.g)[0]); q.F(11.5,400); q.T(s.g.n,x0+27,yy,INF.mute); q.T(s.v>0?nf(s.v,1)+' ha':'—',x0+w-52,yy,NV.ink,'right'); q.T(s.v>0?pct(s.v,x.tot)+' %':'',x0+w-12,yy,NV.ink,'right'); }); }); }); })(i); resto(); return B; });
  }
  seccion('Área con prioridad por técnico',P?'Cada barra es el 100 % del área del técnico; los colores son las prioridades 1 a 7 y el gris, la parte sin prioridad.':'Cada barra es el área total del técnico; los colores son las prioridades 1 a 7 y el gris, el área sin prioridad.');
  var mx=Math.max.apply(null,T.map(function(x){return x.tot;}).concat([1]));
  T.forEach(function(x){ var f=uni(x), tr=infTramos(u,x.seg,x.sp,(P?1:x.tot/mx)*A,f,f(x.sp)); add(48+(tr?tr.h:0)+4,function(q,y){ q.F(15,700); q.T(q.fit(x.t,A-190),L,y+18,NV.ink); q.T(P?pct(x.cp,x.tot)+' % con prioridad':nf(x.cp,1)+' ha',R,y+18,NV.ink,'right'); q.F(12,400); q.T(q.fit(x.hdas.join(', ')+' · '+x.n+' suertes',A-150),L,y+34,INF.mute); q.T(P?nf(x.cp,1)+' de '+nf(x.tot,1)+' ha':pct(x.cp,x.tot)+' % de '+nf(x.tot,1),R,y+34,INF.mute,'right'); var k=infTramos(q,x.seg,x.sp,(P?1:x.tot/mx)*A,f,f(x.sp)); if(k)k.d(L,y+41); }); });
  leyenda(1,1); resto(); return Promise.resolve(B);
  function resto(){
    /* prioridad y técnico */
    var S=function(f){return T.reduce(function(s,x){return s+f(x);},0);};
    seccion('Área por prioridad y técnico (ha)');
    T.concat(T.length>1?[{t:'Total',n:b.length,tot:tot,seg:[0,1,2,3,4,5,6].map(function(i){return S(function(x){return x.seg[i];});}),cp:S(function(x){return x.cp;}),sp:S(function(x){return x.sp;}),late:S(function(x){return x.late;}),z:1}]:[]).forEach(function(x){
      add(88,function(q,y){ if(x.z)q.R(L,y,A,88,'#E3EAF2'); linea(q,y); var x0=L+(x.z?8:0), r=R-(x.z?8:0); q.F(15,800); q.T(q.fit(x.t,250),x0,y+20,NV.ink); q.F(12,400); q.T(x.n+' suertes · '+nf(x.tot,1)+' ha en total · '+pct(x.cp,x.tot)+' % prior.',r,y+20,INF.mute,'right');
        var xx=x0; x.seg.forEach(function(a,i){ if(!(a>0))return; q.chip(i+1,xx,y+30,20); q.F(13,700); var s=nf(a,1); q.T(s,xx+25,y+45,NV.ink); xx+=25+q.W(s)+13; });
        var c=(r-x0)/3, dx=[0,c+28,2*c+10]; [['Con prioridad (1 a 7)',nf(x.cp,1)],['Atrasadas',x.late?nf(x.late,1):'—',x.late],['Sin prioridad',nf(x.sp,1)]].forEach(function(k,i){ var kx=x0+dx[i]; q.F(12,400); q.T(k[0],kx,y+73,INF.mute); var w=q.W(k[0]); q.F(13.5,800); q.T(k[1],kx+w+6,y+73,k[2]?INF.red:NV.ink); }); }); });
    /* prioridad */
    var ps=[1,2,3,4,5,6,7,8].map(function(p){var l=b.filter(function(r){return r.v.prio===p;});return {p:p,a:sumA(l)};}), mp=Math.max.apply(null,ps.map(function(x){return x.a;}).concat([1]));
    seccion('Área por prioridad de riego',nf(tot,2)+' ha en '+b.length+' suertes');
    ps.forEach(function(x){ add(32,function(q,y){ linea(q,y); q.chip(x.p,L,y+6,20); q.F(13,400); q.T(x.p===8?'Sin prioridad':PDESC[x.p],L+28,y+21,NV.ink); if(x.a>0)q.RR(L+205,y+7,Math.max(2,x.a/mp*215),18,3,gpc(x.p)[0]); q.F(13,700); q.T(nf(x.a,1)+' ha',R,y+21,NV.ink,'right'); },x.p<8); });
    /* hacienda */
    var hs={}; b.forEach(function(r){(hs[r.v.hda]=hs[r.v.hda]||[]).push(r);}); var hl=Object.keys(hs).sort().map(function(k){return {h:k,s:[1,2,3,4,5,6,7].map(function(p){return sumA(hs[k].filter(function(r){return r.v.prio===p;}));})};}); hl.forEach(function(x){x.t=x.s.reduce(function(a,c){return a+c;},0);});
    var mh=Math.max.apply(null,hl.map(function(x){return x.t;}).concat([1])), f1=function(a){return nf(a,1);};
    seccion('Área con prioridad por hacienda','Prioridades 1 a 7 (menos de 7 días para riego)');
    hl.forEach(function(x){ var w=x.t/mh*(A-190), tr=infTramos(u,x.s,0,w,f1,''); add((tr?tr.h:32)+10,function(q,y){ q.F(13,700); q.T(q.fit(x.h,108),L,y+25,NV.ink); var k=infTramos(q,x.s,0,w,f1,''); if(k)k.d(L+115,y+4); q.F(13,700); q.T(nf(x.t,1)+' ha',R,y+25,NV.ink,'right'); }); });
    leyenda(0,0);
    /* fechas */
    var hoy=todaySerial(), fs={}; b.forEach(function(r){if(typeof r.v.fechaEst==='number')fs[r.v.fechaEst]=(fs[r.v.fechaEst]||0)+(num(r.v.area)||0);});
    var fl=Object.keys(fs).map(Number).sort(function(a,c){return a-c;}), mf=Math.max.apply(null,fl.map(function(k){return fs[k];}).concat([1])), su=function(c){return fl.filter(c).reduce(function(s,k){return s+fs[k];},0);}, ve=su(function(k){return k<hoy;}), se=su(function(k){return k>=hoy&&k<hoy+7;});
    seccion('Área próxima a regar','Por fecha estimada del próximo riego, vista el '+fdate(hoy)+'. Rojo = fecha ya pasada · azul oscuro = hoy.');
    cuadros([['',nf(ve,1),'ha con fecha vencida',1],['',nf(se,1),'ha en los próximos 7 días'],['',nf(tot-ve-se,1),'ha después']],60,fl.length);
    if(fl.length)add(250,function(q,y,g){ var c=A/fl.length, w=Math.min(26,c*.78), sz=Math.min(11,Math.max(7,c*.72)); fl.forEach(function(k,i){ var x=L+c*(i+.5), h=Math.max(2,fs[k]/mf*140), y0=y+196; q.R(x-w/2,y0-h,w,h,k<hoy?'#D7301F':k===hoy?INF.navy:'#7FB0DC');
      [[nf(fs[k],1),y0-h-5,0,700,NV.ink],[fcorta(k).replace('-',' '),y0+6,1,400,INF.mute]].forEach(function(s){ g.save(); g.translate(x+sz*.36,s[1]); g.rotate(-Math.PI/2); q.F(sz,s[3]); q.T(s[0],0,0,s[4],s[2]?'right':'left'); g.restore(); }); }); q.R(L,y+196,A,1,INF.line); });
  }
}
function infHoja(bs,H,S,ip,np){ var cv=document.createElement('canvas'); cv.width=Math.round(INF.W*S); cv.height=Math.ceil(H*S); var g=cv.getContext('2d'); g.scale(S,S); g.textBaseline='alphabetic'; var q=infUtil(g), y=44;
  q.R(0,0,INF.W,H,'#fff'); q.R(0,0,INF.W,36,INF.navy); q.R(0,36,INF.W,4,'#EBB03A'); q.F(12.5,700); q.T('PRODUCCIONES AGRÍCOLAS CAVI',INF.L,23,'#fff'); q.T('BALANCE HÍDRICO',INF.W-INF.L,23,'#F5C04F','right');
  bs.forEach(function(b){ b.d(q,y,g); y+=b.h; });
  q.F(11,400); q.T('Datos del balance hídrico de Cenicaña al '+(ST.base.fecha?fdmy(ST.base.fecha):'—'),INF.L,H-12,INF.mute); if(np>1)q.T('Página '+(ip+1)+' de '+np,INF.W-INF.L,H-12,INF.mute,'right');
  return cv; }
function infPaginas(B){ var MAX=PDF_H-28, ps=[[]], y=44; B.forEach(function(b,i){ var n=b.h; for(var j=i;B[j].sig&&B[j+1];j++)n+=B[j+1].h; if(y+n>MAX&&ps[ps.length-1].length&&!(i&&B[i-1].sig)){ ps.push([]); y=44; } ps[ps.length-1].push(b); y+=b.h; }); return ps; }
function abrirCompartir(){
  var m={tipo:'compartir'}, nom='Informe de riegos '+fechaArchivo(); U.modal=m; render();
  /* Los dos archivos quedan listos antes de tocar: el iPhone solo deja compartir si se hace en el mismo toque */
  infBloques().then(function(B){ var H=B.reduce(function(s,b){return s+b.h;},44)+34, S=Math.min(2,15e6/(INF.W*H)>4?2:Math.sqrt(15e6/(INF.W*H))), ps=infPaginas(B);
    return Promise.all([cvBlob(infHoja(B,H,S,0,1)),Promise.all(ps.map(function(p,i){return cvJpeg(infHoja(p,PDF_H,3,i,ps.length));}))]); })
  .then(function(x){ if(!x[0])throw new Error('imagen vacía'); m.infImg={b:x[0],name:nom+'.png',tipo:'image/png'}; m.infPdf={b:pdfArmar(x[1],nom),name:nom+'.pdf',tipo:'application/pdf',n:x[1].length}; if(U.modal===m)render(); })
  .catch(function(e){ console.error(e); m.err=1; if(U.modal===m)render(); });
}
function enviarInforme(f){
  function baja(){ guardarImg(f.b,f.name).then(function(){ toast('Guardado: '+f.name); },function(){ toast('No se pudo guardar el archivo'); }); }
  var fl; try{ fl=new File([f.b],f.name,{type:f.tipo}); if(!tactil()||!navigator.canShare||!navigator.canShare({files:[fl]}))return baja(); }catch(e){ return baja(); }
  navigator.share({files:[fl],title:f.name.replace(/\.\w+$/,'')}).then(function(){ U.modal=null; render(); },function(e){ if(e&&e.name==='AbortError')return; baja(); });
}

/* ================= Interfaz ================= */
var css=
'.rie{position:fixed;inset:0;z-index:60;background:var(--bg);color:var(--ink);font-family:var(--f-body);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}'+
'.rie[hidden],.rie [hidden]{display:none!important}'+
'.rie-head{background:var(--dhead);color:var(--dhead-ink);padding:12px 18px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}'+
'.rie-head h1{font-family:var(--f-head);font-size:22px;margin:0;line-height:1.1;flex:1 1 260px}'+
'.rie-head h1 small{display:block;font-family:var(--f-body);font-weight:400;font-size:13px;opacity:.8;margin-top:3px}'+
'.rie-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:transparent;color:inherit;font:700 15px var(--f-body);cursor:pointer}'+
'.rie-btn.pri{background:#2F7FC1;border-color:#2F7FC1;color:#fff}'+
'.rie-btn.lt{border-color:var(--line);background:var(--surface);color:var(--ink)}.rie-btn.lt.pri{background:var(--water);border-color:var(--water);color:#fff}.rie-btn.lt.bad{color:var(--bad)}'+
'.rie-tabs{display:flex;gap:4px;padding:8px 18px 0;background:var(--panel);border-bottom:1px solid var(--line)}'+
'.rie-tabs button{border:0;background:transparent;color:var(--ink-2);font:700 15px var(--f-body);padding:10px 16px;min-height:44px;border-radius:10px 10px 0 0;cursor:pointer;border-bottom:3px solid transparent}'+
'.rie-tabs button[aria-pressed="true"]{color:var(--ink);border-bottom-color:var(--water)}'+
'.rie-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 18px;background:var(--panel)}'+
'.rie-search{flex:1 1 220px;display:flex;align-items:center;gap:8px;background:var(--surface);border:1.5px solid var(--line);border-radius:10px;padding:0 12px;min-height:44px}'+
'.rie-search input{flex:1;border:0;background:transparent;font:16px var(--f-body);color:var(--ink);outline:none;min-width:0}'+
'.rie-seg{display:inline-flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}'+
'.rie-seg button{border:0;background:transparent;color:var(--ink-2);font:700 14px var(--f-body);padding:0 14px;min-height:42px;cursor:pointer}'+
'.rie-seg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink)}'+
'.rie select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:15px var(--f-body);padding:0 10px;max-width:100%}'+
'.rie-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;padding:12px 18px 6px}'+
'.rie-kpi{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:10px 14px;text-align:left;font:inherit;color:inherit;cursor:pointer}'+
'.rie-kpi b{display:block;font-family:var(--f-head);font-size:26px;line-height:1.1}.rie-kpi span{font-size:13px;color:var(--ink-3)}'+
'.rie-kpi[aria-pressed="true"]{outline:3px solid var(--brand);outline-offset:-2px}'+
'.rie-prios{display:flex;flex-wrap:wrap;gap:6px;padding:4px 18px 10px}'+
'.rie-pc{display:inline-flex;align-items:center;gap:6px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:4px 12px 4px 4px;font:700 13.5px var(--f-body);cursor:pointer;min-height:36px}'+
'.rie-pc[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink) inset}'+
'.pb{display:inline-grid;place-items:center;min-width:28px;height:28px;border-radius:999px;font:700 14px var(--f-head);color:#15201A;border:1px solid rgba(0,0,0,.18)}'+
'.rie-main{flex:1;overflow:auto;padding:0 18px 18px}'+
'.rie-tw{border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:auto;max-height:100%}'+
'.rie table{border-collapse:separate;border-spacing:0;font-size:13.5px;min-width:100%}'+
'.rie th{position:sticky;top:0;z-index:2;background:var(--surface-2);text-align:left;font-weight:700;padding:9px 10px;border-bottom:1.5px solid var(--line);white-space:nowrap;font-size:12.5px;color:var(--ink-2)}'+
'.rie td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}'+
'.rie td.n,.rie th.n{text-align:right;font-variant-numeric:tabular-nums}'+
'.rie tbody tr{cursor:pointer}.rie tbody tr:hover td{background:var(--brand-soft)}'+
'.rie td.ed{background:var(--warn-bg);font-weight:700}'+
'.rie .neg{color:var(--bad);font-weight:700}'+
'.rie .tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;margin-right:4px}'+
'.rie .t-rg{background:var(--water-bg);color:var(--water)}.rie .t-ed{background:var(--warn-bg);color:var(--warn)}.rie .t-nt{background:var(--na-bg);color:var(--ink-2)}.rie .t-as{background:var(--bad-bg);color:var(--bad)}'+
'.rie-cards{display:none}'+
'.rie-card{border:1px solid var(--line);border-left-width:8px;border-radius:12px;background:var(--surface);padding:12px;text-align:left;font:inherit;color:inherit;display:grid;gap:4px;cursor:pointer}'+
'.rie-card .t{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:17px;align-items:center}.rie-card .m{font-size:13.5px;color:var(--ink-2)}'+
'.rie-drawer{position:fixed;top:0;right:0;bottom:0;width:min(520px,100%);background:var(--surface);z-index:70;box-shadow:-8px 0 30px rgba(0,0,0,.25);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}'+
'.rie-dh{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;gap:10px;align-items:flex-start}'+
'.rie-dh h2{margin:0;font-family:var(--f-head);font-size:24px;flex:1}.rie-dh h2 small{display:block;font:14px var(--f-body);color:var(--ink-3);margin-top:2px}'+
'.rie-x{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);cursor:pointer;font-size:22px;flex:none}'+
'.rie-db{flex:1;overflow:auto;padding:14px 16px 24px;display:grid;gap:14px;align-content:start}'+
'.rie-box{border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;gap:12px;background:var(--panel)}'+
'.rie-box h3{margin:0;font-family:var(--f-head);font-size:19px;display:flex;align-items:center;gap:8px}'+
'.rie-f{display:grid;gap:4px}.rie-f label{font-weight:700;font-size:14px}'+
'.rie-f input,.rie-f select,.rie-f textarea{min-height:48px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:17px var(--f-body);background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box}'+
'.rie-f textarea{padding:10px 12px;min-height:80px;resize:vertical}'+
'.rie-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'+
'.rie-st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rie-st div{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px;text-align:center}'+
'.rie-st b{display:block;font-family:var(--f-head);font-size:20px}.rie-st span{font-size:12px;color:var(--ink-3)}'+
'.rie-ed{display:grid;grid-template-columns:1fr auto;gap:6px 8px;align-items:end;padding:8px 0;border-bottom:1px dashed var(--line)}.rie-ed:last-child{border-bottom:0}'+
'.rie-ed .osa{font-size:12.5px;color:var(--ink-3)}.rie-ed .osa b{color:var(--warn)}'+
'.rie-all{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13.5px}.rie-all dt{color:var(--ink-3)}.rie-all dd{margin:0;font-weight:700;word-break:break-word}'+
'.rie-modal{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}'+
'.rie-mc{background:var(--surface);color:var(--ink);border-radius:16px;max-width:640px;width:100%;max-height:90vh;overflow:auto;padding:20px;display:grid;gap:12px}'+
'.rie-prev.nv{display:flex;gap:10px;padding:10px;background:#E9ECEA;overflow-x:auto}.rie-prev.nv img{width:340px;min-width:340px;flex:0 0 auto;box-shadow:0 1px 4px rgba(0,0,0,.15)}'+
'.rie-wl{max-height:52vh;overflow:auto;border:1px solid var(--line);border-radius:12px;background:var(--surface)}.rie-wl table{width:100%;border-collapse:collapse;font-size:15px}.rie-wl th{position:sticky;top:0;background:var(--surface-2);text-align:right;font-size:13px;color:var(--ink-2);padding:9px 12px;border-bottom:1.5px solid var(--line)}.rie-wl td{text-align:right;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap}.rie-wl th:first-child,.rie-wl td:first-child{text-align:left;font-weight:700;white-space:normal}.rie-wl tfoot td{font-weight:800;background:var(--surface-2);border-bottom:0}@media (max-width:760px){.rie-wl table{font-size:13px}.rie-wl th,.rie-wl td{padding:8px 6px}.rie-wl td{white-space:normal}}'+
'.rie-alert{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;justify-content:space-between;margin:8px 16px 0;padding:10px 14px;border-radius:12px;background:#FDECEA;color:#7A1C14;border:1px solid #F3B8B0;font-size:14.5px}'+
'.rie-asg{display:grid;gap:6px;max-height:46vh;overflow:auto;padding-right:4px}.rie-asg-r{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}'+
'.rie-asg-r div{display:grid}.rie-asg-r span{font-size:12.5px;color:var(--ink-3)}.rie-asg-r select{min-height:42px;font:600 15px var(--f-body);border:1.5px solid var(--line);border-radius:9px;padding:0 8px;background:var(--surface);color:var(--ink);min-width:0}'+
'@media (max-width:560px){.rie-asg-r{grid-template-columns:1fr}}'+
'.rie-mc.wide{max-width:980px}.rie-prev{border:1px solid var(--line);border-radius:10px;overflow:auto;max-height:52vh;background:#fff}.rie-prev img{display:block;width:100%;min-width:640px;height:auto}'+
'.rie-mc h2{margin:0;font-family:var(--f-head);font-size:24px}.rie-mc ul{margin:0;padding-left:20px;display:grid;gap:6px}'+
'.rie-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--surface);padding:12px 18px;border-radius:12px;font-weight:700;z-index:90;max-width:90vw}'+
'.rie-empty{padding:40px;text-align:center;color:var(--ink-3)}'+
'.rie-log{font-size:13px;display:grid;gap:6px}.rie-log div{border-left:3px solid var(--line);padding-left:8px}'+
'.rie-note{font-size:13px;color:var(--ink-3);margin:10px 2px 0}'+
/* Resumen */
'.gr-hero{gap:14px}.gr-top{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-start}.gr-h{margin:0;font-family:var(--f-head);font-size:clamp(24px,3vw,32px);letter-spacing:-.01em;line-height:1.1}'+
'.gr-sub{margin:4px 0 0;color:var(--ink-3);font-size:14px}.gr-find{margin:0;font-size:16.5px;line-height:1.5;max-width:75ch}.gr-find .neg,.rie .neg{color:var(--bad)}'+
'.gr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}'+
'.gr-kpi{background:var(--surface);padding:12px 14px;display:grid;gap:2px}.gr-kpi span{font-size:13px;font-weight:700;color:var(--ink-2)}.gr-kpi b{font-family:var(--f-head);font-size:30px;line-height:1.05;font-variant-numeric:tabular-nums}.gr-kpi small{font-size:12.5px;color:var(--ink-3)}'+
'.gr-bars{display:grid;grid-template-columns:minmax(120px,210px) minmax(0,1fr) auto;gap:10px 12px;align-items:center}'+
'.gr-lb{display:grid;min-width:0}.gr-lb b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gr-lb small{font-size:12px;color:var(--ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.gr-tr{display:flex;height:32px;gap:2px;min-width:4px}.gr-tr i{display:flex;align-items:center;justify-content:center;height:100%;min-width:3px;container-type:inline-size;overflow:hidden;font-style:normal}'+
'.gr-tr i span{font-size:12.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.01em}.gr-tr i.gr-sp span{color:var(--ink-2);background:var(--surface);padding:1px 5px;border-radius:4px}'+
'@container (max-width:44px){.gr-tr i span{font-size:11px;letter-spacing:-.03em}}'+
'.gr-trw{position:relative;min-width:0}.gr-trw.has-co{padding-bottom:22px}.gr-co{position:absolute;left:0;right:0;bottom:0;height:22px;pointer-events:none}'+
'.gr-tr i.out span{visibility:hidden}.gr-co b{position:absolute;bottom:0;transform:translateX(-50%);font-size:11.5px;font-weight:800;color:var(--ink-2);font-variant-numeric:tabular-nums;white-space:nowrap;line-height:14px}'+
'.gr-co b::before{content:"";position:absolute;left:calc(50% + var(--off,0px));top:-8px;height:7px;border-left:2px solid var(--lc,#999)}'+
'.gr-tr i:first-child{border-radius:4px 0 0 4px}.gr-tr i:last-child{border-radius:0 4px 4px 0}.gr-tr i:only-child{border-radius:4px}'+
'.gr-sp{background:repeating-linear-gradient(135deg,var(--surface-2) 0 5px,var(--line) 5px 7px)!important}.lgd i.gr-sp{display:inline-block}'+
'.gr-vl{display:grid;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.gr-vl b{font-size:15px}.gr-vl small{font-size:12px;color:var(--ink-3)}'+
'.gr-tw{overflow-x:auto;border:1px solid var(--line);border-radius:12px}.gr-tb{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}'+
'.gr-tb th,.gr-tb td{padding:9px 10px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}.gr-tb thead th{background:var(--surface-2);font-size:12.5px;color:var(--ink-2);position:sticky;top:0}'+
'.gr-tb .n{text-align:right}.gr-tb tbody th{font-weight:700}.gr-tb th small{display:block;font-weight:400;font-size:11.5px;color:var(--ink-3)}.gr-tb td.gr-0{color:var(--ink-3)}'+
'.gr-tb .gr-k{font-weight:800;border-left:2px solid var(--line)}.gr-tb tfoot th,.gr-tb tfoot td{font-weight:800;border-top:2px solid var(--ink);border-bottom:0;background:var(--surface-2)}'+
'.gr-tb tbody th,.gr-tb thead th:first-child{position:sticky;left:0;background:var(--surface);z-index:1}.gr-tb thead th:first-child{background:var(--surface-2);z-index:2}.gr-tb tfoot th{position:sticky;left:0}'+
'.gr-pb{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;font-weight:800;font-size:12.5px}'+
'.gr-pct{display:inline-block;width:46px;height:6px;border-radius:3px;background:var(--surface-2);margin-right:6px;vertical-align:middle;overflow:hidden}.gr-pct i{display:block;height:100%;background:var(--bad)}'+
'@media (max-width:640px){.gr-bars{grid-template-columns:minmax(0,1fr) auto;grid-auto-flow:row dense}.gr-bars .gr-trw{grid-column:1/-1;order:0}.gr-kpi b{font-size:24px}.gr-kpis{grid-template-columns:1fr 1fr}.gr-kpi:last-child:nth-child(odd){grid-column:1/-1}}'+
'.rie-dash{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:14px;padding-top:12px}'+
'.rie-panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:16px;display:grid;gap:10px;align-content:start;min-width:0}'+
'.gr-hd{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:flex-start;justify-content:space-between}.gr-hd>h2{flex:1 1 280px}.gr-segs{display:flex;gap:8px;flex-wrap:wrap}.gr-seg{display:inline-flex;flex-shrink:0;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--surface)}.gr-seg button{font:700 14px var(--f-body);min-width:48px;min-height:36px;padding:0 12px;border:0;background:transparent;color:var(--ink-2);cursor:pointer}.gr-seg button+button{border-left:1px solid var(--line)}.gr-seg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink)}@media print{.gr-segs{display:none}.gr-pie{break-inside:avoid}}.gr-pies{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:14px}.gr-pie{border:1px solid var(--line);border-radius:10px;padding:12px 14px;display:grid;justify-items:center;gap:6px;background:var(--surface)}.gr-pie.tot{background:var(--panel);border-color:var(--ink-3)}.gr-pie>b{justify-self:start;font-size:15px}.gr-pie>small{justify-self:start;color:var(--ink-3);font-size:12px;margin-top:-6px}.gr-pie ul{list-style:none;margin:0;padding:0;width:100%;display:grid;gap:3px;font-size:12.5px}.gr-pie li{display:grid;grid-template-columns:12px 1fr auto 38px;gap:6px;align-items:center;font-variant-numeric:tabular-nums}.gr-pie li i{width:12px;height:12px;border-radius:3px}.gr-pie li span:nth-child(n+3){text-align:right}.gr-pie li span:last-child{font-weight:800}.gr-pie li.z{color:var(--ink-3)}.gr-pw{container-type:inline-size}@container (min-width:840px){.gr-pies{grid-template-columns:repeat(3,minmax(0,1fr))}.gr-pie{grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:16px}.gr-pie>b,.gr-pie>small{grid-column:1/-1}}.rie-panel h2{margin:0;font-family:var(--f-head);font-size:20px}.rie-panel h2 small{display:block;font:13px var(--f-body);color:var(--ink-3);margin-top:2px}'+
'.hb{display:grid;grid-template-columns:minmax(90px,170px) 1fr auto;gap:6px 10px;align-items:center;font-size:13.5px}'+
'.hb .lb{display:flex;gap:6px;align-items:center;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'.hb .tr{height:22px;background:var(--surface-2);border-radius:4px;display:flex;overflow:hidden;gap:2px}'+
'.hb .tr i{display:block;height:100%;border-radius:0 4px 4px 0;min-width:2px}.hb .tr.stk i{border-radius:0}.hb .tr.stk i:last-child{border-radius:0 4px 4px 0}'+
'.hb .hb-trw::before{content:"";position:absolute;left:0;right:0;top:0;height:32px;background:var(--surface-2);border-radius:4px}.hb .hb-gtr{position:relative;height:32px}.hb.hb-h{grid-template-columns:minmax(80px,120px) minmax(0,1fr) auto;row-gap:10px}.rie-duo{grid-column:1/-1;display:grid;gap:14px;grid-template-columns:minmax(0,1fr)}@media (min-width:1000px){.rie-duo{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}}.hb.hb-h .gr-trw{padding-bottom:22px}.hb.hb-h{row-gap:4px}.rie-duo .hb:not(.hb-h){row-gap:14px}@media (min-width:1000px){.rie-duo .hb:not(.hb-h){grid-template-columns:minmax(150px,200px) minmax(0,1fr) auto}}@media (max-width:640px){.rie-duo .hb:not(.hb-h){grid-template-columns:minmax(0,1fr) auto;grid-auto-flow:row dense;row-gap:4px}.rie-duo .hb:not(.hb-h)>.tr{grid-column:1/-1;margin-bottom:10px}}.hb .hb-trw~.vl,.hb .lb:has(+.hb-trw){align-self:start;line-height:32px}@media (max-width:640px){.hb:has(.hb-trw){grid-template-columns:minmax(0,1fr) auto;grid-auto-flow:row dense;row-gap:4px}.hb .hb-trw{grid-column:1/-1;order:0;margin-bottom:8px}.hb .lb:has(+.hb-trw),.hb .hb-trw~.vl{line-height:normal;align-self:end}}.hb .vl{font-variant-numeric:tabular-nums;font-weight:700;text-align:right;min-width:64px}'+
'.vb{display:flex;gap:3px;height:220px;padding:0 2px;overflow-x:auto}'+
'.vb .c{flex:1 0 22px;display:flex;flex-direction:column;align-items:center;height:100%;cursor:default}'+
'.vb .c .bw{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid var(--line)}'+
'.vb .c i{display:block;width:100%;max-width:26px;background:var(--water);border-radius:4px 4px 0 0;min-height:2px}.vb .c.past i{background:var(--bad)}.vb .c.hoy i{background:var(--ink)}'+
'.vb .c small{height:42px;font-size:10.5px;color:var(--ink-3);writing-mode:vertical-rl;transform:rotate(180deg);padding-top:3px;white-space:nowrap}'+
'.lgd{display:flex;flex-wrap:wrap;gap:6px 12px;font-size:12.5px;color:var(--ink-2)}.lgd span{display:inline-flex;gap:5px;align-items:center}.lgd i{width:12px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.18)}'+
'.rie-mini{width:100%;font-size:13.5px}.rie-mini td,.rie-mini th{padding:6px 8px}'+
'@media (max-width:760px){.rie{display:block;overflow-y:auto}.rie-main{overflow:visible}.rie-tw{display:none}.rie-cards{display:grid;gap:10px}.rie-head{padding:10px 12px}.rie-head h1{flex-basis:100%;font-size:20px}.rie-head .rie-btn{flex:1 1 auto;justify-content:center;font-size:14px;padding:0 10px}.rie-bar,.rie-kpis,.rie-prios,.rie-tabs{padding-left:12px;padding-right:12px}.rie-bar select{flex:1 1 40%}.rie-kpis{grid-template-columns:1fr 1fr}.rie-kpi b{font-size:22px}.rie-main{padding:0 12px 16px}.rie-st{grid-template-columns:1fr 1fr 1fr}}';
var styleEl=document.createElement('style'); styleEl.textContent=css; document.head.appendChild(styleEl);

var root=document.createElement('div'); root.className='rie'; root.hidden=true; root.setAttribute('role','dialog'); root.setAttribute('aria-label','Programación de riegos');
document.body.appendChild(root);
var U={tab:'prog',zona:'',hda:'',tec:'',q:'',prio:0,solo:'',sel:null,modal:null,toast:null};
var file=document.createElement('input'); file.type='file'; file.accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; file.hidden=true; document.body.appendChild(file);

/* Diseño (25-dic-2026): los dibujos salen de dibujos.js y el estilo de estilo.js */
function ic(k,s,w){ return window.DIB&&window.DIB.ic?window.DIB.ic(k,s,w):''; }
function dib(k){ return window.DIB&&window.DIB[k]||''; }
function redHTML(){ var x=redTxt(), mal=x.charAt(0)==='⚠'; return '<span class="rie-red'+(mal?' mal':'')+'"'+(x?'':' hidden')+'>'+(mal?'':ic('nube',20))+esc(x.replace(/^[☁⚠]\s*/,''))+'</span>'; }
function btn(ia,i,txt,cls,extra){ return '<button class="rie-btn '+(cls||'lt')+'" data-ia="'+ia+'"'+(extra||'')+'>'+ic(i,20)+'<span>'+txt+'</span></button>'; }
function pbadge(p){return '<span class="pb" style="background:'+PCOL[p]+';color:'+(PINK[p]||'#15201A')+'" title="Prioridad '+p+(PDESC[p]?' · '+esc(PDESC[p]):'')+'">'+p+'</span>';}
function tagsOf(r){return (r.rg?'<span class="tag t-rg">💧 Regada '+fcorta(r.rg.fecha)+'</span>':'')+(r.ed?'<span class="tag t-ed">Corregida</span>':'')+(r.v.nota?'<span class="tag t-nt">'+ic('lap',14)+'Nota</span>':'')+(r.tsrc==='asumido'||!r.v.tecnico?'<span class="tag t-as">Técnico por confirmar</span>':'');}
function fmt(r,c){ var v=r.v[c[0]], t=c[2];
  if(v===''||v==null)return '';
  if(t==='d')return fcorta(v)+' '+String(sd(v).getUTCFullYear()).slice(-2);
  if(c[0]==='faltan')return '<span class="'+(v<0?'neg':'')+'">'+(v<0?'vencido '+(-v)+' d':v===0?'hoy':v+' d')+'</span>';
  if(c[0]==='dias'){var d=num(v);return '<span class="'+(d<7?'neg':'')+'">'+esc(v)+'</span>';}
  if(t&&t.charAt(0)==='n'){var n=num(v);return isNaN(n)?esc(v):nf(n,+t.charAt(1));}
  return esc(v);
}
function filtered(){
  var w=norm(U.q).split(/\s+/).filter(Boolean);
  return finalOrder().filter(function(r){
    if(!enAlcance(r))return false;
    if(U.zona&&String(r.v.zona)!==U.zona)return false;
    if(U.hda&&r.v.hda!==U.hda)return false;
    if(U.tec&&r.v.tecnico!==U.tec)return false;
    if(U.prio&&r.v.prio!==U.prio)return false;
    if(U.solo==='urg'&&r.v.prio>7)return false;
    if(U.solo==='rg'&&!r.rg)return false; if(U.solo==='ed'&&!(r.ed||r.v.nota||r.mark.tecnico==='ed'))return false; if(U.solo==='as'&&!(r.tsrc==='asumido'||!r.v.tecnico))return false;
    if(w.length){var t=norm([r.v.hda,r.v.sector,r.v.cod,r.v.suerte,r.v.variedad,r.v.tecnico,r.v.estado,r.v.esuerte,r.v.nota].join(' | ')); if(!w.every(function(x){return t.indexOf(x)>=0;}))return false;}
    return true;
  });
}
function sumA(list){return list.reduce(function(s,r){var a=num(r.v.area);return s+(isNaN(a)?0:a);},0);}
function scopeList(){return ROWS.filter(function(r){return enAlcance(r)&&(!U.zona||String(r.v.zona)===U.zona)&&(!U.hda||r.v.hda===U.hda)&&(!U.tec||r.v.tecnico===U.tec);});}
function kpis(){
  var b=scopeList(), urg=b.filter(function(r){return r.v.prio<=7;}), rg=b.filter(function(r){return r.rg;}), ed=b.filter(function(r){return r.ed||r.v.nota||r.mark.tecnico==='ed';}), as=b.filter(function(r){return r.tsrc==='asumido'||!r.v.tecnico;});
  function k(id,l,lbl,sub){return '<button class="rie-kpi" data-solo="'+id+'" aria-pressed="'+(U.solo===id)+'"><b>'+l.length+'</b><span>'+lbl+'</span><small>'+nf(sumA(l),1)+' ha'+(sub?' · '+sub:'')+'</small></button>';}
  var h='<div class="rie-kpis">'+k('',b,'suertes')+k('urg',urg,'con prioridad','menos de 7 días para riego')+(REGISTRO_RIEGOS?k('rg',rg,'riegos registrados'):'')+
    (ed.length?k('ed',ed,'con cambios o notas'):'')+(as.length?k('as',as,'técnico por confirmar'):'')+'</div>';
  h+='<div class="rie-prios" role="group" aria-label="Filtrar por prioridad"><button class="rie-pc" data-prio="0" aria-pressed="'+(U.prio===0)+'"><b>Todas</b></button>'+[1,2,3,4,5,6,7,8].map(function(p){var l=b.filter(function(r){return r.v.prio===p;}), n=p===8?'Sin prioridad':NV.pd[p]; if(!l.length&&U.prio!==p)return ''; return '<button class="rie-pc" data-prio="'+p+'" aria-pressed="'+(U.prio===p)+'" aria-label="Prioridad '+p+', '+esc(n)+': '+nf(sumA(l),1)+' hectáreas">'+pbadge(p)+'<span><b>'+nf(sumA(l),1)+' ha</b><small>'+esc(n)+'</small></span></button>';}).join('')+'</div>';
  return h;
}
function faltan(r){ var v=r.v.faltan; return v===''||v==null?'':'<span class="fp '+(v<0?'ve':v===0?'ho':'fa')+'">'+(v<0?'vencido '+(-v)+' d':v===0?'hoy':v+' d')+'</span>'; }
function tableHTML(list){
  if(!list.length)return '<div class="rie-empty">No hay suertes con esos filtros.</div>';
  function td(r,f,cls,x){ return '<td class="'+(cls||'')+(r.mark[f]==='ed'?' ed':'')+'">'+x+'</td>'; }
  return '<div class="rie-tw"><table class="lst"><thead><tr>'+[['Prior.','cc'],['Lote',''],['Técnico',''],['Variedad',''],['Área (ha)','n'],['Estado actual',''],['Edad (m)','cc'],['Riegos','cc']].map(function(c){return '<th rowspan="2" scope="col" class="'+c[1]+'">'+c[0]+'</th>';}).join('')+
    '<th colspan="2" scope="colgroup" class="ga">Próximo riego</th><th colspan="4" scope="colgroup" class="ga">Balance hídrico al '+(ST.base.fecha?fcorta(ST.base.fecha).replace('-',' '):'día')+'</th></tr>'+
    '<tr><th class="gb g1 cc">Fecha estimada</th><th class="gb gz cc">Faltan hoy</th><th class="gb g1">Días para riego</th><th class="gb n">LAS (mm)</th><th class="gb n">EVT (mm)</th><th class="gb gz n">Precip. acum. (mm)</th></tr></thead><tbody>'+
    list.map(function(r){ var tg=tagsOf(r);
      return '<tr data-k="'+esc(r.k)+'"><td class="cc">'+pbadge(r.v.prio)+'</td><td class="lt"><button type="button" class="lo" aria-label="Abrir el lote '+esc(r.v.suerte)+'">'+esc(r.v.suerte)+'</button><small>'+esc(r.v.sector)+(r.v.zona!=null&&r.v.zona!==''?' · <span class="nb">Zona '+esc(r.v.zona)+'</span>':'')+'</small>'+(tg?'<span class="tgs">'+tg+'</span>':'')+'</td>'+
        td(r,'tecnico','tc',esc(r.v.tecnico))+td(r,'variedad','nb',esc(r.v.variedad))+td(r,'area','n','<b>'+fmt(r,['area','','n2'])+'</b>')+td(r,'estado','',esc(r.v.estado)+'<small>'+esc(r.v.esuerte)+'</small>')+td(r,'edad','cc',fmt(r,['edad','','n1']))+td(r,'nriegos','cc',fmt(r,['nriegos','','n0']))+
        '<td class="cc g1 nb">'+(r.v.fechaEst!==''?fdate(r.v.fechaEst):'')+'</td><td class="cc gz">'+faltan(r)+'</td>'+td(r,'dias','g1','<b>'+fmt(r,['dias','','n0'])+'</b><small>'+esc(r.v.obs)+'</small>')+
        '<td class="n">'+fmt(r,['las','','n1'])+'</td><td class="n">'+fmt(r,['evt','','n2'])+'</td><td class="n gz">'+fmt(r,['pp','','n1'])+'</td></tr>';}).join('')+'</tbody></table></div>';
}
function cardsHTML(list){
  return '<div class="rie-cards">'+list.slice(0,400).map(function(r){ var tg=tagsOf(r);
    return '<button class="rie-card" data-k="'+esc(r.k)+'" style="border-left-color:'+PCOL[r.v.prio]+'"><span class="t"><span>'+pbadge(r.v.prio)+'Lote '+esc(r.v.suerte)+' · '+nf(num(r.v.area),2)+' ha</span>'+faltan(r)+'</span>'+
      '<span class="m">'+esc(r.v.sector)+' · '+esc(r.v.tecnico||'sin técnico')+' · '+esc(r.v.variedad)+'</span>'+
      '<span>'+(r.v.fechaEst!==''?'Próximo riego <b>'+fcorta(r.v.fechaEst).replace('-',' ')+'</b> · ':'')+'<b>'+fmt(r,['dias','','n0'])+' días</b> al '+(ST.base.fecha?fcorta(ST.base.fecha).replace('-',' '):'día del balance')+'</span>'+
      '<span class="m">'+esc(r.v.esuerte)+' · edad '+nf(num(r.v.edad),1)+' m · <span class="nb">'+esc(r.v.nriegos)+' riegos</span></span>'+
      (tg?'<span class="tgs">'+tg+'</span>':'')+'</button>';
  }).join('')+'</div>';
}
/* ---------- Resumen (mismas vistas que las hojas del Excel) ---------- */
/* ===== Informe gerencial: área por prioridad por técnico ===== */
function gpc(p){return (NV.pc[p]||NV.pc[8]);}
/* Vista en torta (dona) del área por técnico, agrupada por urgencia */
var GGR=[{p:[1,2],n:'Prioridad 1–2',k:2},{p:[3,4],n:'Prioridad 3–4',k:4},{p:[5,6],n:'Prioridad 5–6',k:6},{p:[7],n:'Prioridad 7',k:7},{p:[],n:'Sin prioridad',k:0}];
function gGc(g){return g.k?gpc(g.k):['#D5DBD6','#1A1F1C'];}
function gDona(x,S,P){
  var parts=GGR.map(function(g){return {g:g,v:g.k?g.p.reduce(function(a,p){return a+x.seg[p-1];},0):x.sp};}), nz=parts.filter(function(q){return q.v>0;}).length;
  /* 2026-12-10: toda porción lleva su número. Las grandes, dentro del anillo; las pequeñas (menos del 10 %), por fuera con una rayita
     (antes las pequeñas quedaban sin número). Por eso el dibujo tiene un margen M alrededor. */
  var M=34, c=S/2, w=S*.18, rr=c-3-w/2, C=2*Math.PI*rr, a0=0, fuera=[], o='<svg class="gr-dona" viewBox="'+(-M)+' '+(-M)+' '+(S+2*M)+' '+(S+2*M)+'" width="'+(S+2*M)+'" height="'+(S+2*M)+'" style="overflow:visible" role="img" aria-label="'+esc(x.t)+': '+pct(x.cp,x.tot)+' % con prioridad">', tx='';
  parts.forEach(function(q){ if(!(q.v>0)||!x.tot)return; var f=q.v/x.tot, L=f*C, gc=gGc(q.g), gap=nz>1?2:0, m=(a0+f/2)*2*Math.PI-Math.PI/2, lbl=P?Math.max(1,Math.round(f*100))+' %':nf(q.v,0);
    o+='<circle cx="'+c+'" cy="'+c+'" r="'+rr+'" fill="none" stroke="'+gc[0]+'" stroke-width="'+w+'" stroke-dasharray="'+Math.max(L-gap,.6).toFixed(2)+' '+C.toFixed(2)+'" stroke-dashoffset="'+(-a0*C).toFixed(2)+'" transform="rotate(-90 '+c+' '+c+')"><title>'+esc(x.t)+' · '+q.g.n+': '+nf(q.v,2)+' ha · '+pct(q.v,x.tot)+' %</title></circle>';
    if(f>=.1)tx+='<text x="'+(c+rr*Math.cos(m)).toFixed(1)+'" y="'+(c+rr*Math.sin(m)+4).toFixed(1)+'" text-anchor="middle" style="fill:'+gc[1]+';font:800 '+(P?11.5:10.5)+'px var(--f-body)">'+lbl+'</text>';
    else fuera.push({m:m,lbl:lbl,col:gc[0]});
    a0+=f; });
  /* números de las porciones pequeñas: a la derecha o izquierda según el lado; si dos quedan muy juntos, se separan */
  var R1=rr+w/2+1, R2=c+6, lado={};
  fuera.forEach(function(q){ var dx=Math.cos(q.m), dy=Math.sin(q.m), d=dx>=0?1:-1, y=c+(R2+4)*dy, k=d>0?'d':'i';
    (lado[k]||[]).forEach(function(py){ if(Math.abs(y-py)<12)y=py+(y>=py?12:-12); }); (lado[k]=lado[k]||[]).push(y);
    var ex=c+R2*dx, ey=c+R2*dy, lx=ex+d*6;
    tx+='<polyline points="'+(c+R1*dx).toFixed(1)+','+(c+R1*dy).toFixed(1)+' '+ex.toFixed(1)+','+y.toFixed(1)+' '+lx.toFixed(1)+','+y.toFixed(1)+'" fill="none" stroke="'+q.col+'" stroke-width="1.5"/>'+
      '<text x="'+(lx+d*2).toFixed(1)+'" y="'+(y+4).toFixed(1)+'" text-anchor="'+(d>0?'start':'end')+'" style="fill:var(--ink);font:800 '+(P?11.5:10.5)+'px var(--f-body)">'+q.lbl+'</text>'; });
  o+=tx;
  o+='<text x="'+c+'" y="'+(c+2)+'" text-anchor="middle" style="fill:var(--ink);font:800 '+Math.round(S*(P?.15:.12))+'px var(--f-head)">'+(P?pct(x.cp,x.tot)+' %':nf(x.cp,1))+'</text><text x="'+c+'" y="'+(c+S*.1+4)+'" text-anchor="middle" style="fill:var(--ink-3);font:600 '+(P?11:10)+'px var(--f-body)">'+(P?'con prioridad':'ha con prioridad')+'</text></svg>';
  return {svg:o,parts:parts};
}
function gPies(T,P){
  var Z={t:'Total',n:0,tot:0,cp:0,sp:0,seg:[0,0,0,0,0,0,0]}; T.forEach(function(x){Z.n+=x.n;Z.tot+=x.tot;Z.cp+=x.cp;Z.sp+=x.sp;x.seg.forEach(function(a,i){Z.seg[i]+=a;});});
  function card(x,tot){ var d=gDona(x,150,P);
    return '<div class="gr-pie'+(tot?' tot':'')+'"><b>'+esc(tot?'Total ('+T.length+' técnicos)':x.t)+'</b><small>'+x.n+' suertes · '+nf(x.tot,1)+' ha</small>'+d.svg+
      '<ul>'+d.parts.map(function(q){var gc=gGc(q.g);return '<li'+(q.v>0?'':' class="z"')+'><i style="background:'+gc[0]+'"></i><span>'+q.g.n+'</span><span>'+(q.v>0?nf(q.v,1)+' ha':'—')+'</span><span>'+(q.v>0?pct(q.v,x.tot)+' %':'')+'</span></li>';}).join('')+'</ul></div>'; }
  return '<div class="gr-pw"><div class="gr-pies">'+(T.length>1?card(Z,1):'')+T.map(function(x){return card(x,0);}).join('')+'</div></div>';
}
function gbadge(p){var c=gpc(p);return '<span class="gr-pb" style="background:'+c[0]+';color:'+c[1]+'">'+p+'</span>';}
function pct(a,b){return b?Math.round(a/b*100):0;}
function gerDatos(b){
  var tot=sumA(b), act=b.filter(function(r){return !r.rg;});
  var conP=act.filter(function(r){return r.v.prio<=7;});
  var late=act.filter(function(r){var d=num(r.v.dias);return !isNaN(d)&&d<0;}), reg=b.filter(function(r){return r.rg;});
  /* por técnico */
  var tm={}; b.forEach(function(r){var t=r.v.tecnico||'(sin técnico)'; (tm[t]=tm[t]||[]).push(r);});
  var T=Object.keys(tm).map(function(t){ var l=tm[t], la=l.filter(function(r){return !r.rg;});
    var seg=[1,2,3,4,5,6,7].map(function(p){return sumA(la.filter(function(r){return r.v.prio===p;}));});
    var cp=seg.reduce(function(a,c){return a+c;},0), at=la.filter(function(r){var d=num(r.v.dias);return !isNaN(d)&&d<0;});
    var hs={}; l.forEach(function(r){hs[r.v.hda]=1;});
    return {t:t,n:l.length,tot:sumA(l),seg:seg,cp:cp,sp:sumA(l)-cp,late:sumA(at),nlate:at.length,hdas:Object.keys(hs).sort()}; })
    .sort(function(a,c){return c.cp-a.cp||c.tot-a.tot;});
  return {tot:tot,conP:conP,late:late,reg:reg,T:T,n:b.length,fe:ST.base.fecha?fdmy(ST.base.fecha):'—',filtro:[U.zona?'Zona '+U.zona:'',U.hda||'',U.tec||''].filter(Boolean).join(' · ')||'Todas las zonas'};
}
/* Cómo se ve el gráfico por técnico: barras o torta, ha o % (cada usuario conserva el suyo) */
function gerVista(){ var me=window.CLAPP&&window.CLAPP.me(); return {k:(U.gtypeFor===(me?me.nombre:'')&&U.gtype)||(me&&me.rol==='cons'?'pie':'bar'),p:U.gunit==='pct'}; }
function gerHTML(b){
  var G=gerDatos(b), tot=G.tot, conP=G.conP, late=G.late, reg=G.reg, T=G.T;
  var mx=Math.max.apply(null,T.map(function(x){return x.tot;}).concat([1]));
  var top=T[0], fe=G.fe, filtro=G.filtro;
  var h='<section class="rie-panel gr-hero" style="grid-column:1/-1">'+
    '<div class="gr-top"><div><h2 class="gr-h">Informe gerencial de riego</h2><p class="gr-sub">Balance hídrico al '+fe+' · '+esc(filtro)+' · '+b.length+' suertes · '+nf(tot,1)+' ha</p></div>'+
    btn('compartir','comp','Compartir','lt',' title="Enviar o guardar como imagen o PDF"')+'</div>'+
    '<p class="gr-find"><b>'+nf(sumA(conP),1)+' ha ('+pct(sumA(conP),tot)+' %)</b> necesitan riego en menos de 7 días'+(late.length?', de ellas <b class="neg">'+nf(sumA(late),1)+' ha ya están atrasadas</b> ('+late.length+' suertes)':'')+'.'+
      (top&&top.cp>0?' El técnico con más área prioritaria es <b>'+esc(top.t)+'</b>: '+nf(top.cp,1)+' ha ('+pct(top.cp,top.tot)+' % de su área).':'')+'</p>'+
    '<div class="gr-kpis">'+[
      ['Área total',nf(tot,1),'ha · '+b.length+' suertes',''],
      ['Con prioridad (1–7)',nf(sumA(conP),1),'ha · '+pct(sumA(conP),tot)+' % del área','var(--bad)'],
      ['Atrasadas',nf(sumA(late),1),'ha · '+late.length+' suertes, al '+(ST.base.fecha?fcorta(ST.base.fecha).replace('-',' '):'día del balance'),'var(--bad)'],
      ['Regadas (app)',nf(sumA(reg),1),'ha · '+reg.length+' suertes','var(--water)']
    ].filter(function(k){return REGISTRO_RIEGOS||k[0]!=='Regadas (app)';}).map(function(k){return '<div class="gr-kpi"><span>'+k[0]+'</span><b'+(k[3]?' style="color:'+k[3]+'"':'')+'>'+k[1]+'</b><small>'+k[2]+'</small></div>';}).join('')+'</div></section>';
  /* barras apiladas por técnico */
  var gv=gerVista(), gK=gv.k, gP=gv.p, gM=gK==='pie'?'pie':gP?'pct':'ha', gV=function(a,x){if(!gP)return nf(a,1); var q=x.tot?a/x.tot*100:0; return (q>0&&q<1?'<1':Math.round(q))+' %';},
    gT=function(a,x){return nf(a,2)+' ha · '+pct(a,x.tot)+' % del área de '+x.t;};
  h+='<section class="rie-panel" style="grid-column:1/-1"><div class="gr-hd"><h2>Área con prioridad por técnico<small>'+(gM==='pie'?'Cada torta es el área del técnico, agrupada por urgencia: rojo prioridades 1–2, zapote 3–4, amarillo 5–6, azul 7 y gris sin prioridad. La primera es el total; en el centro, '+(gP?'el % con prioridad.':'las hectáreas con prioridad.'):gP?'Cada barra es el 100 % del área del técnico; cada color muestra qué parte es de cada prioridad (1 a 7) y el gris, la parte sin prioridad. Ordenado de mayor a menor área prioritaria.':'Cada barra es el área total del técnico; los colores son las prioridades 1 a 7 y el gris, el área sin prioridad. Ordenado de mayor a menor área prioritaria.')+'</small></h2>'+
    '<div class="gr-segs"><div class="gr-seg" role="group" aria-label="Tipo de gráfico">'+[['bar','Barras'],['pie','Torta']].map(function(m){return '<button type="button" data-gtype="'+m[0]+'" aria-pressed="'+(gK===m[0])+'">'+m[1]+'</button>';}).join('')+'</div>'+
    '<div class="gr-seg" role="group" aria-label="Unidad">'+[['ha','ha'],['pct','%']].map(function(m){return '<button type="button" data-gunit="'+m[0]+'" aria-pressed="'+((m[0]==='pct')===gP)+'">'+m[1]+'</button>';}).join('')+'</div></div></div>'+
    (gM==='pie'?gPies(T,gP):'<div class="gr-bars">'+T.map(function(x){
      return '<div class="gr-lb"><b>'+esc(x.t)+'</b><small>'+esc(x.hdas.join(', '))+' · '+x.n+' suertes</small></div>'+
        '<div class="gr-trw"><div class="gr-tr" style="width:'+(gP?100:x.tot/mx*100)+'%">'+x.seg.map(function(a,i){var c=gpc(i+1);return a>0?'<i data-c="'+c[0]+'" style="flex-grow:'+a+';background:'+c[0]+';color:'+c[1]+'" title="'+esc(x.t)+' · Prioridad '+(i+1)+' ('+esc(NV.pd[i+1])+'): '+esc(gT(a,x))+'"><span>'+gV(a,x)+'</span></i>':'';}).join('')+
          (x.sp>0?'<i class="gr-sp" style="flex-grow:'+x.sp+'" title="'+esc(x.t)+' · Sin prioridad: '+esc(gT(x.sp,x))+'"><span>'+gV(x.sp,x)+'</span></i>':'')+'</div><div class="gr-co" aria-hidden="true"></div></div>'+
        (gP?'<div class="gr-vl"><b>'+pct(x.cp,x.tot)+' % con prioridad</b><small>'+nf(x.cp,1)+' de '+nf(x.tot,1)+' ha</small></div>'
           :'<div class="gr-vl"><b>'+nf(x.cp,1)+' ha</b><small>'+pct(x.cp,x.tot)+' % de '+nf(x.tot,1)+'</small></div>');}).join('')+'</div>'+
    '<div class="lgd">'+[1,2,3,4,5,6,7].map(function(p){return '<span><i style="background:'+gpc(p)[0]+'"></i>'+p+' · '+esc(NV.pd[p])+'</span>';}).join('')+'<span><i class="gr-sp"></i>Sin prioridad</span></div>')+'</section>';
  /* matriz técnico × prioridad */
  var cols=[1,2,3,4,5,6,7].filter(function(p){return T.some(function(x){return x.seg[p-1]>0;});});
  var ct=cols.map(function(p){return T.reduce(function(s,x){return s+x.seg[p-1];},0);});
  var mcell=Math.max.apply(null,T.map(function(x){return Math.max.apply(null,x.seg);}).concat([1]));
  function cell(a,p){ if(!a)return '<td class="n gr-0">—</td>'; var c=gpc(p)[0], al=Math.round(18+60*a/mcell); return '<td class="n" style="background:'+c+al.toString(16).padStart(2,'0')+'">'+nf(a,1)+'</td>'; }
  var sum=function(f){return T.reduce(function(s,x){return s+f(x);},0);};
  h+='<section class="rie-panel" style="grid-column:1/-1"><h2>Área por prioridad y técnico (ha)<small class="lg">El tono de cada celda crece con el área.</small></h2>'+
    '<div class="gr-tw"><table class="gr-tb"><thead><tr><th>Técnico</th>'+cols.map(function(p){return '<th class="n" title="'+esc(NV.pd[p])+'">'+gbadge(p)+'</th>';}).join('')+
      '<th class="n gr-k">Con prioridad (1 a 7)</th><th class="n">Atrasadas</th><th class="n">Sin prioridad</th><th class="n">Total</th><th class="n">% prior.</th></tr></thead><tbody>'+
    T.map(function(x){return '<tr><th scope="row">'+esc(x.t)+'<small>'+x.n+' suertes</small></th>'+cols.map(function(p){return cell(x.seg[p-1],p);}).join('')+
      '<td class="n gr-k">'+nf(x.cp,1)+'</td><td class="n'+(x.late?' neg':'')+'">'+(x.late?nf(x.late,1):'—')+'</td><td class="n">'+nf(x.sp,1)+'</td><td class="n"><b>'+nf(x.tot,1)+'</b></td>'+
      '<td class="n"><span class="gr-pct"><i style="width:'+pct(x.cp,x.tot)+'%"></i></span>'+pct(x.cp,x.tot)+' %</td></tr>';}).join('')+
    '</tbody><tfoot><tr><th scope="row">Total</th>'+ct.map(function(a){return '<td class="n">'+nf(a,1)+'</td>';}).join('')+
      '<td class="n gr-k">'+nf(sum(function(x){return x.cp;}),1)+'</td><td class="n neg">'+nf(sum(function(x){return x.late;}),1)+'</td><td class="n">'+nf(sum(function(x){return x.sp;}),1)+'</td><td class="n"><b>'+nf(tot,1)+'</b></td><td class="n">'+pct(sum(function(x){return x.cp;}),tot)+' %</td></tr></tfoot></table></div>'+
    '<div class="gr-tcs">'+T.concat(T.length>1?[{t:'Total',n:b.length,tot:tot,seg:[0,1,2,3,4,5,6].map(function(i){return T.reduce(function(s,x){return s+x.seg[i];},0);}),cp:sum(function(x){return x.cp;}),sp:sum(function(x){return x.sp;}),late:sum(function(x){return x.late;})}]:[]).map(function(x){
      return '<div><p><b>'+esc(x.t)+'</b><b>'+pct(x.cp,x.tot)+' % prior.</b></p><small>'+x.n+' suertes · '+nf(x.tot,1)+' ha en total</small><p class="ps">'+x.seg.map(function(a,i){return a>0?'<span>'+gbadge(i+1)+'<b>'+nf(a,1)+'</b></span>':'';}).join('')+'</p>'+
        '<p><span>Con prioridad (1 a 7)</span><b>'+nf(x.cp,1)+'</b></p><p><span>Atrasadas</span><b'+(x.late?' class="neg"':'')+'>'+(x.late?nf(x.late,1):'—')+'</b></p><p><span>Sin prioridad</span><b>'+nf(x.sp,1)+'</b></p></div>';}).join('')+'</div></section>';
  return h;
}
function dashHTML(){
  var b=scopeList(), tot=sumA(b);
  var pa=[1,2,3,4,5,6,7,8].map(function(p){var l=b.filter(function(r){return r.v.prio===p;});return {p:p,a:sumA(l),n:l.length};}), mx=Math.max.apply(null,pa.map(function(x){return x.a;}).concat([1]));
  var h='<div class="rie-dash">'+gerHTML(b);
  h+='<div class="rie-duo">';
  h+='<section class="rie-panel"><h2>Área por prioridad de riego<small>'+nf(tot,2)+' ha en '+b.length+' suertes · toque una barra para ver esas suertes</small></h2><div class="hb">'+
    pa.map(function(x){return '<span class="lb">'+gbadge(x.p)+'<span>'+esc(x.p===8?'Sin prioridad':PDESC[x.p])+'</span></span><span class="tr" data-prio="'+x.p+'" style="cursor:pointer" title="Prioridad '+x.p+': '+nf(x.a,2)+' ha en '+x.n+' suertes"><i style="width:'+(x.a/mx*100)+'%;background:'+gpc(x.p)[0]+'"></i></span><span class="vl">'+nf(x.a,1)+' ha</span>';}).join('')+'</div></section>';
  /* Por hacienda: barras apiladas 1..7 */
  var hs={}; b.forEach(function(r){hs[r.v.hda]=1;}); var hl=Object.keys(hs).sort();
  var hd=hl.map(function(hh){var l=b.filter(function(r){return r.v.hda===hh;});return {h:hh,seg:[1,2,3,4,5,6,7].map(function(p){return sumA(l.filter(function(r){return r.v.prio===p;}));}),tot:sumA(l)};});
  var mh=Math.max.apply(null,hd.map(function(x){return x.seg.reduce(function(s,a){return s+a;},0);}).concat([1]));
  h+='<section class="rie-panel"><h2>Área con prioridad por hacienda<small>Prioridades 1 a 7 (menos de 7 días para riego)</small></h2><div class="hb hb-h">'+
    hd.map(function(x){var s=x.seg.reduce(function(a,c){return a+c;},0);return '<span class="lb">'+esc(x.h)+'</span><div class="gr-trw hb-trw" title="'+esc(x.h)+': '+nf(s,2)+' ha con prioridad de '+nf(x.tot,2)+' ha"><div class="gr-tr hb-gtr" style="width:'+(s/mh*100)+'%">'+x.seg.map(function(a,i){var c=gpc(i+1);return a>0?'<i data-c="'+c[0]+'" style="flex-grow:'+a+';background:'+c[0]+';color:'+c[1]+'" title="'+esc(x.h)+' · Prioridad '+(i+1)+': '+nf(a,2)+' ha"><span>'+nf(a,1)+'</span></i>':'';}).join('')+'</div><div class="gr-co" aria-hidden="true"></div></div><span class="vl">'+nf(s,1)+' ha</span>';}).join('')+'</div>'+
    '<div class="lgd">'+[1,2,3,4,5,6,7].map(function(p){return '<span><i style="background:'+gpc(p)[0]+'"></i>'+p+'</span>';}).join('')+'</div></section>';
  h+='</div>';
  /* Área próxima a regar por fecha */
  var hoy=todaySerial(), fs={}; b.forEach(function(r){if(typeof r.v.fechaEst==='number')fs[r.v.fechaEst]=(fs[r.v.fechaEst]||0)+(num(r.v.area)||0);});
  var fl=Object.keys(fs).map(Number).sort(function(a,c){return a-c;}), mf=Math.max.apply(null,fl.map(function(f){return fs[f];}).concat([1]));
  var venc=fl.filter(function(f){return f<hoy;}).reduce(function(s,f){return s+fs[f];},0), sem=fl.filter(function(f){return f>=hoy&&f<hoy+7;}).reduce(function(s,f){return s+fs[f];},0);
  h+='<section class="rie-panel" style="grid-column:1/-1"><h2>Área próxima a regar<small>Por fecha estimada del próximo riego (fecha del reporte + días para riego). Rojo = fecha ya pasada · azul oscuro = hoy.</small></h2>'+
    '<div class="rie-st"><div><b class="neg">'+nf(venc,1)+'</b><span>ha con fecha vencida</span></div><div><b>'+nf(sem,1)+'</b><span>ha en los próximos 7 días</span></div><div><b>'+nf(tot-venc-sem,1)+'</b><span>ha después</span></div></div>'+
    '<div class="vb">'+fl.map(function(f,i){return '<span class="c'+(f<hoy?' past':f===hoy?' hoy':'')+(i%Math.max(1,Math.ceil(fl.length/7))?'':' l')+'" title="'+fdate(f)+': '+nf(fs[f],2)+' ha"><span class="bw"><b>'+nf(fs[f],fs[f]<10?1:0)+'</b><i style="height:'+(fs[f]/mf*85)+'%"></i></span><small>'+fcorta(f).replace('-','<br>')+'</small></span>';}).join('')+'</div>'+
    '<details><summary style="cursor:pointer;font-weight:700">Ver como tabla</summary><table class="rie-mini"><thead><tr><th>Fecha</th><th class="n">Área (ha)</th></tr></thead><tbody>'+fl.map(function(f){return '<tr><td>'+fdate(f)+'</td><td class="n">'+nf(fs[f],2)+'</td></tr>';}).join('')+'</tbody></table></details></section>';
  return h+'</div>';
}
/* Valores de tramos angostos: se ponen debajo del tramo con una rayita de su color */
function gerCallouts(){
  root.querySelectorAll('.gr-trw').forEach(function(w){
    var co=w.querySelector('.gr-co'), tr=w.querySelector('.gr-tr'); if(!co||!tr)return; co.innerHTML=''; w.classList.remove('has-co');
    var wr=w.getBoundingClientRect(), labs=[];
    tr.querySelectorAll('i').forEach(function(seg){ var sp=seg.querySelector('span'); if(!sp)return; seg.classList.remove('out');
      var sw=seg.getBoundingClientRect().width; if(sp.scrollWidth+6<=sw)return;
      seg.classList.add('out'); var r=seg.getBoundingClientRect(); labs.push({x:r.left-wr.left+r.width/2,t:sp.textContent,c:seg.getAttribute('data-c')||'#9AA49D'}); });
    if(!labs.length)return; w.classList.add('has-co');
    var prev=-1e9; labs.forEach(function(l){ var b=document.createElement('b'); b.textContent=l.t; b.style.setProperty('--lc',l.c); co.appendChild(b);
      var bw=b.getBoundingClientRect().width, x=Math.max(l.x,prev+bw/2+9,bw/2); b.style.left=x+'px';
      if(Math.abs(x-l.x)>1)b.style.setProperty('--off',(l.x-x)+'px'); prev=x+bw/2; });
  });
}
window.addEventListener('resize',function(){ clearTimeout(gerCallouts._t); gerCallouts._t=setTimeout(function(){ if(!root.hidden&&U.tab==='dash')gerCallouts(); },120); });
/* Pinta sin sacar de la pantalla la casilla que se está escribiendo: si se reemplaza, el celular
   reinicia el teclado (vuelve a letras) en cada número (15-dic-2026) */
function pintaFocoR(cont,h){ var a=document.activeElement;
  if(!(a&&a.id&&a.tagName==='INPUT'&&/^(search|text|tel|number|)$/.test(a.type)&&cont.contains(a))){ cont.innerHTML=h; return; }
  var tmp=cont.cloneNode(false); tmp.innerHTML=h; if(!tmp.querySelector('#'+a.id.replace(/([^\w-])/g,'\\$1'))){ cont.innerHTML=h; return; } parcheFocoR(cont,tmp,a); }
function parcheFocoR(a,b,keep){ var ac=[].slice.call(a.childNodes), bc=[].slice.call(b.childNodes);
  var ia=-1, ib=-1, i; for(i=0;i<ac.length;i++){ if(ac[i]===keep||(ac[i].nodeType===1&&ac[i].contains(keep))){ ia=i; break; } }
  for(i=0;i<bc.length;i++){ if(bc[i].nodeType===1&&(bc[i].id===keep.id||bc[i].querySelector('#'+keep.id.replace(/([^\w-])/g,'\\$1')))){ ib=i; break; } }
  if(ia<0||ib<0){ a.innerHTML=b.innerHTML; return; }
  var ancla=ac[ia]; ac.forEach(function(n,j){ if(j!==ia)a.removeChild(n); });
  bc.slice(0,ib).forEach(function(n){ a.insertBefore(n,ancla); }); bc.slice(ib+1).forEach(function(n){ a.appendChild(n); });
  if(ancla!==keep)parcheFocoR(ancla,bc[ib],keep); }
function render(){
  if(root.hidden)return;
  build();
  var list=filtered();
  var hd={}, tc={}; ROWS.forEach(function(r){if(enAlcance(r)){hd[r.v.hda]=1; if(r.v.tecnico)tc[r.v.tecnico]=1;}});
  var zs={}; ROWS.forEach(function(r){if(enAlcance(r)&&r.v.zona!=null)zs[r.v.zona]=1;});
  var who=''; try{who=window.CLAPP&&window.CLAPP.etiqueta?window.CLAPP.etiqueta():''; var pw=who.split(' · '); if(pw.length===2&&pw[0]===pw[1])who=pw[0];}catch(e){}
  var ini='Inicial del '+(ST.base.fecha?fdate(ST.base.fecha):'sin fecha'), ns=ROWS.filter(enAlcance).length, prog=U.tab==='prog', enLog=!!(U.modal&&U.modal.tipo==='log');
  var h='<header class="rie-head"><span class="rie-logo">'+ic('gota',36,2)+'</span><h1>Programación de riegos<small>'+ini+' · <span class="nb">'+ns+' suertes</span></small></h1>'+dib('pl')+
    '<div class="rie-est">'+redHTML()+(who?'<small>'+esc(who)+'</small>':'')+'</div>'+
    (puede('administrar_usuarios')?btn('usuarios','gente','Usuarios','cab'):'')+
    (window.CLAPP&&window.CLAPP.alMenu?btn('inicio','salir','Salir','cab',' title="Volver al menú de aplicaciones"'):'')+
    '<button class="rie-btn mas" data-ia="menu" aria-label="Más opciones">'+ic('menu',22)+'</button></header>'+
    '<nav class="rie-tabs" aria-label="Secciones">'+[['prog','Programación','','lista'],['dash','Resumen',' y gráficos','tab']].map(function(x){return '<button data-tab="'+x[0]+'" aria-pressed="'+(U.tab===x[0]&&!enLog)+'">'+ic(x[3],25)+'<span>'+x[1]+(x[2]?'<span class="lg">'+x[2]+'</span>':'')+'</span></button>';}).join('')+
    (puede('ver_historial')?'<button data-ia="log" aria-pressed="'+enLog+'">'+ic('hist',25)+'<span>Historial</span></button>':'')+'</nav>'+
    '<div class="rie-main t-'+U.tab+'"><div class="rie-bar"><div class="rie-acc">'+
      (puede('descargar_excel')?btn('whats','img','Reporte por técnico','oro',' title="Imagen o PDF con las suertes de cada técnico, para enviar por WhatsApp"'):'')+
      (puede('cargar_inicial')?btn('cargar','sube','Cargar Inicial<span class="lg"> nuevo</span>','lt',' title="Cargar el archivo Inicial nuevo (.xlsx)"'):'')+
      (puede('descargar_excel')?btn('excel','baja','<span class="lg">Descargar </span>Excel','lt',' title="Descargar el Excel de programación"'):'')+'</div>'+
    (prog?'<label class="rie-search">'+ic('busca',22)+'<input id="rieQ" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Buscar lote, hacienda, técnico…" value="'+esc(U.q)+'" aria-label="Buscar suertes"></label>':'')+
    '<div class="rie-fil">'+(Object.keys(zs).length>1?'<div class="rie-seg" role="group" aria-label="Zona"><button data-zona="" aria-pressed="'+(U.zona==='')+'">Todas</button>'+Object.keys(zs).sort().map(function(z){return '<button data-zona="'+esc(z)+'" aria-pressed="'+(U.zona===String(z))+'">Zona '+esc(z)+'</button>';}).join('')+'</div>':'')+
    '<select id="rieHda" aria-label="Hacienda"><option value="">Todas las haciendas</option>'+Object.keys(hd).sort().map(function(x){return '<option'+(U.hda===x?' selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select>'+
    '<select id="rieTec" aria-label="Técnico"><option value="">Todos los técnicos</option>'+Object.keys(tc).sort().map(function(x){return '<option'+(U.tec===x?' selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select></div></div>';
  if(prog) h+=kpis()+tableHTML(list)+cardsHTML(list)+
    '<p class="rie-note">Mismo orden del Excel: prioridad 1 primero. Prioridad = tabla de estados cuando faltan menos de 7 días; 8 si faltan 7 o más'+(REGISTRO_RIEGOS?', o si ya se registró el riego':'')+'. Amarillo = dato corregido. Toque un lote para cambiar el técnico, corregir datos o dejar una nota.</p>';
  else h+=dashHTML();
  h+='</div>';
  var sc=root.querySelector('.rie-main'), top=sc?sc.scrollTop:0, tw=root.querySelector('.rie-tw'), tl=tw?tw.scrollLeft:0, tt=tw?tw.scrollTop:0;
  var db=root.querySelector('.rie-db'), dt=db&&db.getAttribute('data-de')===U.sel?db.scrollTop:0;
  var focusQ=document.activeElement&&document.activeElement.id==='rieQ', caret=focusQ?document.activeElement.selectionStart:0;
  pintaFocoR(root,h+drawerHTML()+modalHTML()+(U.toast?'<div class="rie-toast" role="status">'+esc(U.toast)+'</div>':''));
  sc=root.querySelector('.rie-main'); if(sc)sc.scrollTop=top; tw=root.querySelector('.rie-tw'); if(tw){tw.scrollLeft=tl;tw.scrollTop=tt;} db=root.querySelector('.rie-db'); if(db&&dt)db.scrollTop=dt;
  if(focusQ){var q=document.getElementById('rieQ'); if(q&&document.activeElement!==q){q.focus(); try{q.setSelectionRange(caret,caret);}catch(e){}}}
  if(U.tab==='dash')gerCallouts();
}
function rowByKey(k){for(var i=0;i<ROWS.length;i++)if(ROWS[i].k===k)return ROWS[i];return null;}
function drawerHTML(){
  if(!U.sel)return ''; var r=rowByKey(U.sel); if(!r||!enAlcance(r))return '';
  var prg=puede('registrar_riego'), pt=puede('cambiar_tecnico'), pc=puede('corregir_datos'), pn=puede('notas'), rg=ST.riegos[r.k];
  var h='<div class="rie-velo"></div><aside class="rie-drawer" role="dialog" aria-label="Lote '+esc(r.v.suerte)+'"><div class="rie-dh"><button class="rie-btn lt atras" data-ia="cerrarSel" aria-label="Volver al listado">'+ic('atras',24)+'</button><h2><span>'+esc(r.v.suerte)+pbadge(r.v.prio)+'</span>'+
    '<small>'+esc(r.v.sector)+(r.v.sector!==r.v.hda?' · '+esc(r.v.hda):'')+' ('+esc(r.v.cod)+') · Zona '+esc(r.v.zona)+' · '+esc(r.v.variedad)+' · '+nf(num(r.v.area),2)+' ha</small></h2>'+dib('pm')+btn('cerrarSel','x','Cerrar','lt cer')+'</div><div class="rie-db" data-de="'+esc(r.k)+'"><div class="c1">';
  h+='<div class="rie-st"><div><span>Días para riego</span><b class="'+(num(r.v.dias)<7?'neg':'')+'">'+esc(r.v.dias)+'</b><span>al '+(ST.base.fecha?fcorta(ST.base.fecha).replace('-',' '):'día del balance')+'</span></div><div><span>Fecha estimada</span><b>'+(r.v.fechaEst!==''?fcorta(r.v.fechaEst).replace('-',' '):'—')+'</b><span>'+(r.v.faltan===''||r.v.faltan==null?'':r.v.faltan<0?'vencido '+(-r.v.faltan)+' d':r.v.faltan===0?'hoy':'faltan '+r.v.faltan+' d')+'</span></div><div><span>Riegos</span><b>'+esc(r.v.nriegos)+'</b><span>recibidos</span></div></div>'+
    '<p class="rie-es"><b>'+esc(r.v.esuerte)+'</b> · '+esc(r.v.obs)+(r.rg?' · <b style="color:var(--water)">riego registrado: prioridad '+r.v.prioSinRiego+' → 8</b>':'')+'</p>';
  /* Riego */
  if(REGISTRO_RIEGOS)h+='<section class="rie-box"><h3>💧 Registrar riego</h3>'+
    '<div class="rie-f"><label for="rFe">Fecha en que se regó</label><input id="rFe" type="date" value="'+(rg?isoOf(rg.fecha):isoOf(todaySerial()))+'"'+(prg?'':' disabled')+'></div>'+
    '<div class="rie-f"><label for="rNo">Comentario del riego (opcional)</label><input id="rNo" value="'+esc(rg&&rg.nota||'')+'" placeholder="Ej. riego por gravedad, faltó un tablón"'+(prg?'':' disabled')+'></div>'+
    (prg?'<div class="rie-row"><button class="rie-btn lt pri" data-ia="guardarRiego" style="flex:1">✓ '+(rg?'Actualizar riego':'Marcar como regada')+'</button>'+(rg?'<button class="rie-btn lt bad" data-ia="borrarRiego">Quitar</button>':'')+'</div>':'')+
    '<div style="font-size:12.5px;color:var(--ink-3)">La suerte pasa a prioridad 8 (sin prioridad) y sale del área a reportar. Se conserva hasta que cargue un Inicial con fecha igual o posterior al riego.</div></section>';
  /* Técnico */
  var tl=tecnicos();
  if(r.tsrc==='lista')h+='<section class="rie-box"><h3><small>Técnico responsable</small>'+esc(r.v.tecnico)+'</h3>'+
    '<div style="font-size:12.5px;color:var(--ink-3)">Sale de la lista de técnicos del Inventario (Técnicos por lote). Para cambiarlo, hágalo allá: el cambio se ve en todas las apps.</div></section>';
  else h+='<section class="rie-box"><h3>Técnico responsable</h3><div class="rie-f"><label for="tSel">Técnico</label><select id="tSel"'+(pt?'':' disabled')+'>'+(r.v.tecnico?'':'<option value="" selected>— Escoger técnico —</option>')+tl.map(function(t){return '<option'+(t===r.v.tecnico?' selected':'')+'>'+esc(t)+'</option>';}).join('')+'<option value="__otro">Otro (escribir nombre)…</option></select></div>'+
    '<div class="rie-f" id="tOtroW" hidden><label for="tOtro">Nombre del técnico</label><input id="tOtro" autocomplete="off"></div>'+
    '<div style="font-size:12.5px;color:var(--ink-3)">'+({app:'Asignado en la app.',excel:'Viene de la programación anterior.',asumido:'Asumido por hacienda.','':'⚠ No está en la base: escoja el técnico en la lista'+(r.v.tecSug?' (sugerido: '+esc(r.v.tecSug)+')':'')+'.'}[r.tsrc])+'</div>'+
    (pt?'<div class="rie-row"><button class="rie-btn lt pri" data-ia="guardarTec" style="flex:1">Guardar técnico</button>'+(ST.tecApp[r.k]?'<button class="rie-btn lt" data-ia="revertTec" title="Volver al técnico anterior">↺</button>':'')+'</div>':'')+'</section>';
  /* Nota */
  h+='<section class="rie-box"><h3>Nota</h3><div class="rie-f"><textarea id="nTx" aria-label="Nota de la suerte" placeholder="Ej. compuerta dañada, pendiente revisar"'+(pn?'':' disabled')+'>'+esc(r.v.nota)+'</textarea></div>'+(pn?'<div class="rie-row"><button class="rie-btn lt pri" data-ia="guardarNota" style="flex:1">Guardar nota</button></div>':'')+'</section>';
  h+='</div><div class="c2">';
  /* Correcciones */
  h+='<section class="rie-box"><h3>Corregir datos del Inicial</h3><div class="rie-eds">'+EDITABLES.map(function(e){
      var f=e[0], o=r.b[f], m=r.mark[f], cur=r.v[f];
      return '<div class="rie-ed"><div class="rie-f"><label for="e_'+f+'">'+e[1]+'</label><input id="e_'+f+'" data-f="'+f+'" '+(e[2]==='num'?'inputmode="decimal"':'')+' value="'+esc(cur==null?'':cur)+'"'+(pc?'':' disabled')+'>'+
        '<span class="osa">Inicial: '+esc(o==null?'—':o)+(m==='ed'?' · <b>corregido</b>':'')+(m==='old'?' · el Inicial ya cambió, se usa el del Inicial':'')+'</span></div>'+
        (pc?'<div class="rie-row">'+(m==='ed'?'<button class="rie-btn lt" data-ia="revert" data-f="'+f+'" title="Volver al valor del Inicial">↺</button>':'')+'<button class="rie-btn lt pri" data-ia="corregir" data-f="'+f+'">Guardar</button></div>':'')+'</div>';
    }).join('')+'</div><div style="font-size:12.5px;color:var(--ink-3)">Al cambiar estado o edad se recalcula el «Estado de la suerte»; al cambiar los días se recalculan observación, fecha y prioridad. La corrección se mantiene mientras el Inicial siga trayendo el valor viejo.</div></section>';
  h+='<details class="rie-pl"><summary>'+ic('lista',24)+'<span><b>Ver todos los datos</b><small>LAS, evaporación, EVT, precipitación y demás</small></span>'+ic('der',20)+'</summary><dl class="rie-all">'+WCOLS.map(function(c){var v=r.v[c[1]];return '<dt>'+esc(c[0].replace('\n',' '))+'</dt><dd>'+(v===''||v==null?'—':(c[2].indexOf('yy')>=0?fdate(v):esc(v)))+'</dd>';}).join('')+'</dl></details>';
  var lg=ST.log.filter(function(x){return x.k===r.k;}).slice(0,15);
  if(lg.length)h+='<details class="rie-pl"><summary>'+ic('hist',24)+'<span><b>Cambios en esta suerte</b><small>'+(lg.length===1?'1 cambio':lg.length+' cambios')+'</small></span>'+ic('der',20)+'</summary><div class="rie-log">'+lg.map(logLine).join('')+'</div></details>';
  return h+'</div></div></aside>';
}
function logLine(x){return '<div><b>'+esc(x.campo)+'</b>: '+esc(x.antes==null||x.antes===''?'—':x.antes)+' → '+esc(x.despues==null||x.despues===''?'—':x.despues)+' <span style="color:var(--ink-3)">· '+esc(x.u)+' · '+esc(x.t.slice(0,16).replace('T',' '))+'</span></div>';}
function kname(k){var r=rowByKey(k); return r?'Lote '+r.v.suerte+' · '+r.v.sector:k.replace('|',' · lote ');}
/* Menú por suerte para escoger el técnico cuando no está en la base */
function tecPickerHTML(items,asg){
  var tl=tecnicos();
  return '<div class="rie-asg">'+items.map(function(x){ var cur=asg[x.k]||'';
    return '<div class="rie-asg-r"><div><b>Lote '+esc(x.suerte)+'</b><span>'+esc(x.hda)+(x.cod?' ('+esc(x.cod)+')':'')+(x.area!=null&&x.area!==''?' · '+nf(num(x.area),2)+' ha':'')+'</span></div>'+
      '<select data-asg="'+esc(x.k)+'" aria-label="Técnico del lote '+esc(x.suerte)+' de '+esc(x.hda)+'"><option value="">— Escoger técnico —</option>'+
      tl.map(function(t){return '<option value="'+esc(t)+'"'+(t===cur?' selected':'')+'>'+esc(t)+(t===x.sug?' (sugerido)':'')+'</option>';}).join('')+'</select></div>'; }).join('')+'</div>';
}
function sinTecnico(){ return ROWS.filter(function(r){return !r.v.tecnico&&enAlcance(r);}); }
function guardarAsignados(asg){ var n=0; Object.keys(asg).forEach(function(k){ var t=asg[k]; if(!t)return; var r=rowByKey(k);
    ST.tecApp[k]=t; logAdd(k,'Técnico',r?r.v.tecnico:'',t); n++; }); return n; }
function modalHTML(){
  var m=U.modal; if(!m)return '';
  function titulo(x){ return '<div class="rie-mh"><h2>'+x+'</h2>'+btn('cerrarModal','x','Cerrar','lt')+'</div>'; }
  if(m.tipo==='menu')return '<div class="rie-modal"><div class="rie-mc">'+titulo('Más opciones')+'<div class="rie-est2">'+redHTML()+(window.CLAPP&&window.CLAPP.etiqueta?'<small>'+esc(window.CLAPP.etiqueta())+'</small>':'')+'</div><div class="rie-menu">'+
    (puede('descargar_excel')?btn('whats','img','Reporte por técnico'):'')+(puede('cargar_inicial')?btn('cargar','sube','Cargar Inicial nuevo'):'')+(puede('descargar_excel')?btn('excel','baja','Descargar Excel'):'')+
    (puede('administrar_usuarios')?btn('usuarios','gente','Usuarios'):'')+(window.CLAPP&&window.CLAPP.alMenu?btn('inicio','salir','Salir al menú de aplicaciones'):'')+'</div></div></div>';
  if(m.tipo==='compartir'){ var gb=scopeList(), op=function(ia,i,x,s){ var ok=m[ia]; return '<button class="rie-op" data-ia="'+ia+'"'+(ok?'':' disabled')+'><i>'+ic(i,30)+'</i><span><b>'+x+'</b><small>'+(m.err?'No se pudo preparar':ok?s:'Preparando…')+'</small></span>'+ic('der',20)+'</button>'; };
    return '<div class="rie-modal"><div class="rie-mc">'+titulo('Compartir informe')+'<p><b>Informe gerencial de riego</b><br>Balance hídrico al '+(ST.base.fecha?fdmy(ST.base.fecha):'—')+' · '+esc(gerDatos(gb).filtro)+' · '+gb.length+' suertes · '+nf(sumA(gb),1)+' ha</p>'+
      '<div class="rie-ops">'+op('infImg','img','Imagen','Para verla de una vez en el chat')+op('infPdf','pdf','PDF','Para enviar, guardar o imprimir')+'</div>'+
      '<p class="rie-note">Sale con la zona, la hacienda y el técnico que tenga filtrados. '+(tactil()?'Se abre el menú para escoger WhatsApp u otra aplicación.':'Se descarga el archivo en este computador.')+'</p></div></div>'; }
  if(m.tipo==='confirm')return '<div class="rie-modal"><div class="rie-mc"><h2>Confirmar</h2><p>'+esc(m.msg)+'</p><div class="rie-row"><button class="rie-btn lt" data-ia="cerrarModal">Cancelar</button><button class="rie-btn lt bad" data-ia="'+m.act+'" style="flex:1">'+esc(m.ok)+'</button></div></div></div>';
  if(m.tipo==='cargando')return '<div class="rie-modal"><div class="rie-mc"><h2>Leyendo el Inicial…</h2><p>'+esc(m.nombre)+'</p></div></div>';
  if(m.tipo==='error')return '<div class="rie-modal"><div class="rie-mc"><h2>No se pudo leer el archivo</h2><p>'+esc(m.msg)+'</p><div class="rie-row"><button class="rie-btn lt pri" data-ia="cerrarModal">Entendido</button></div></div></div>';
  if(m.tipo==='log')return '<div class="rie-modal"><div class="rie-mc wide">'+titulo('Historial de cambios')+'<div class="rie-log">'+(ST.log.length?ST.log.slice(0,150).map(function(x){return '<div>'+(x.k!=='—'?'<b>'+esc(kname(x.k))+'</b> · ':'')+logLine(x).slice(5);}).join(''):'Aún no hay cambios hechos en la app.')+'</div>'+
    (ST.historial.length?'<h2 style="font-size:19px">Riegos ya incluidos en un Inicial</h2><div class="rie-log">'+ST.historial.slice(0,80).map(function(c){return '<div>'+esc(c.k.replace('|',' · lote '))+': regada '+fdate(c.fecha)+(c.u?' · '+esc(c.u):'')+'</div>';}).join('')+'</div>':'')+
    ''+(puede('cargar_inicial')?'<div class="rie-row"><button class="rie-btn lt bad" data-ia="reset">Volver a los datos iniciales</button></div>':'')+'</div></div>';
  if(m.tipo==='whats'){ var ts=tecnicosAlcance(); if(!(m.tec==='*'&&ts.length>1)&&ts.indexOf(m.tec)<0)m.tec=ts.length>1?'*':(ts[0]||''); var TOD=m.tec==='*'; /* «Todos los técnicos» (2026-12-12) */
    var fl=(m.tec&&!TOD)?filasTecnico(m.tec):[], urg=fl.filter(function(r){return r.v.prio<=7;}), fmt=m.fmt||'nuevo', srcs=[]; if(m.tec&&!TOD){ if(m.srcKey!==m.tec+'|'+fmt){m.srcs=reportePaginas(m.tec,fmt).map(function(c){return c.toDataURL('image/png');});m.srcKey=m.tec+'|'+fmt;} srcs=m.srcs; } var src=TOD?ts.length:srcs.length;
    var TL=TOD?ts.map(function(t){ var f=filasTecnico(t), u=f.filter(function(r){return r.v.prio<=7;}); return {t:t,n:f.length,a:sumA(f),nu:u.length,au:sumA(u)}; }):[], TT=TL.reduce(function(s,x){s.n+=x.n;s.a+=x.a;s.nu+=x.nu;s.au+=x.au;return s;},{n:0,a:0,nu:0,au:0});
    var LISTA='<div class="rie-wl"><table><thead><tr><th>Técnico</th><th>Suertes</th><th>Hectáreas</th><th>Con prioridad</th></tr></thead><tbody>'+
      TL.map(function(x){return '<tr><td>'+esc(x.t)+'</td><td>'+x.n+'</td><td>'+nf(x.a,2)+' ha</td><td>'+x.nu+' · '+nf(x.au,2)+' ha</td></tr>';}).join('')+
      '</tbody><tfoot><tr><td>Total</td><td>'+TT.n+'</td><td>'+nf(TT.a,2)+' ha</td><td>'+TT.nu+' · '+nf(TT.au,2)+' ha</td></tr></tfoot></table></div>';
    return '<div class="rie-modal"><div class="rie-mc wide">'+titulo('Reporte por técnico')+
      '<div class="rie-row" style="align-items:end;flex-wrap:wrap"><div class="rie-f" style="flex:1;min-width:200px"><label for="wTec">Técnico</label><select id="wTec">'+(ts.length>1?'<option value="*"'+(TOD?' selected':'')+'>Todos los técnicos ('+ts.length+')</option>':'')+ts.map(function(x){return '<option'+(x===m.tec?' selected':'')+'>'+esc(x)+'</option>';}).join('')+'</select></div>'+
      '<div class="rie-seg" role="group" aria-label="Formato de la imagen">'+[['nuevo','Nuevo (celular)'],['clasico','Clásico (tabla Excel)']].map(function(f){return '<button data-wfmt="'+f[0]+'" aria-pressed="'+(fmt===f[0])+'">'+f[1]+'</button>';}).join('')+'</div></div>'+
      '<p style="margin:0">'+(TOD?'<b>Todos los técnicos</b> · '+ts.length+' técnicos · '+TT.n+' suertes · '+nf(TT.a,2)+' ha · '+TT.nu+' con prioridad de riego ('+nf(TT.au,2)+' ha)':'<b>'+esc(tituloBh(m.tec))+'</b> · '+fl.length+' suertes · '+nf(sumA(fl),2)+' ha · '+urg.length+' con prioridad de riego ('+nf(sumA(urg),2)+' ha)')+'. Inicial del '+(ST.base.fecha?fdate(ST.base.fecha):'—')+'.</p>'+
      (TOD?LISTA:src?'<div class="rie-prev'+(fmt==='nuevo'?' nv':'')+'">'+srcs.map(function(u,i){return '<img src="'+u+'" alt="Vista previa del reporte de '+esc(m.tec)+(srcs.length>1?', página '+(i+1)+' de '+srcs.length:'')+'">';}).join('')+'</div>'+(srcs.length>1?'<p style="margin:0;font-size:13px;color:var(--ink-3)">Salen '+srcs.length+' imágenes para que WhatsApp no las achique; se envían juntas.</p>':''):'<p>No hay técnicos con suertes.</p>')+
      '<p style="margin:0;font-size:13px;color:var(--ink-3)">'+(TOD?'Se descarga un archivo por técnico, cada uno solo con sus suertes; luego adjúntelo en el chat de cada técnico.':'Descargue la imagen o el PDF y adjúntelo en el chat del técnico.')+(fmt==='nuevo'?' Las suertes con riego registrado salen aparte, en «Ya regadas».':' Las suertes con riego registrado salen con prioridad 8 y «Regada el …».')+'</p>'+
      '<div class="rie-row">'+(src?'<button class="rie-btn lt oro" data-ia="wBajar" style="flex:1"'+(TOD?' title="Una imagen por técnico"':'')+'>'+ic('img',20)+'Descargar '+(TOD?'imágenes ('+ts.length+')':srcs.length>1?'imágenes':'imagen')+'</button>'+
        '<button class="rie-btn lt pri" data-ia="wPdf" style="flex:1" title="PDF tamaño carta, por páginas, para leer o imprimir'+(TOD?'; uno por técnico':'')+'">'+ic('pdf',20)+'Descargar PDF'+(TOD?' ('+ts.length+')':'')+'</button>':'')+'</div></div></div>'; }
  if(m.tipo==='plan'){var p=m.plan, n=m.nuevo;
    function lst(a,f){return a.length?'<ul>'+a.slice(0,12).map(f).join('')+(a.length>12?'<li>… y '+(a.length-12)+' más</li>':'')+'</ul>':'';}
    function kk(k){return esc(k.replace('|',' · lote '));}
    return '<div class="rie-modal"><div class="rie-mc"><h2>Inicial nuevo</h2><p>'+n.rows.length+' suertes leídas de la hoja «'+esc(n.hoja)+'» de '+esc(n.nombre)+'.</p>'+
      '<div class="rie-f"><label for="mFe">Fecha del reporte (balance hídrico al día)</label><input id="mFe" type="date" value="'+isoOf(n.fecha!=null?n.fecha:todaySerial())+'"><span style="font-size:12.5px;color:var(--ink-3)">'+(n.fechaAdivinada?'Tomada del nombre del archivo. Revísela.':'El archivo no trae la fecha: escríbala.')+' Con ella se calcula la fecha estimada del próximo riego.</span></div>'+
      '<ul><li><b>'+p.nuevas.length+'</b> suertes nuevas · <b>'+p.retiradas.length+'</b> ya no aparecen</li>'+
      '<li><b>'+p.absorbidos.length+'</b> riegos registrados ya quedan dentro de este Inicial: pasan al historial · <b>'+p.siguen.length+'</b> se conservan</li>'+
      '<li><b>'+p.vigentes+'</b> correcciones se mantienen · <b>'+p.vencidas.length+'</b> se descartan porque el Inicial trae otro valor</li>'+
      '<li>Técnicos asignados y notas se conservan.</li></ul>'+
      (p.sinTec.length?'<div class="rie-box"><h3 style="margin:0">'+p.sinTec.length+(p.sinTec.length===1?' suerte no tiene técnico':' suertes no tienen técnico')+' en la base</h3><p style="margin:4px 0 0;font-size:13.5px;color:var(--ink-2)">Escoja el técnico de cada una.</p>'+
        (p.sinTecInfo.some(function(x){return x.sug;})&&puede('cambiar_tecnico')?'<button class="rie-btn lt" data-ia="tecSug" style="margin:8px 0">Poner los sugeridos (técnico más común de la hacienda)</button>':'')+
        (puede('cambiar_tecnico')?tecPickerHTML(p.sinTecInfo,m.asg||{}):'<p>No tiene permiso para asignar técnicos.</p>')+'</div>':'')+
      (p.retiradas.length>Math.max(10,p.total*0.3)?'<p style="color:var(--bad);font-weight:700">⚠ '+p.retiradas.length+' de '+p.total+' suertes no aparecen en este archivo. Revise que sea el Inicial completo.</p>':'')+
      (p.vencidas.length?'<b>Correcciones que se descartan</b>'+lst(p.vencidas,function(x){return '<li>'+kk(x[0])+' · '+esc(ENAME[x[1]]||x[1])+': usted tenía '+esc(x[2].v)+', el Inicial ahora trae '+esc(x[3])+'</li>';}):'')+
      '<div class="rie-row"><button class="rie-btn lt" data-ia="cerrarModal">Cancelar</button><button class="rie-btn lt pri" data-ia="aplicar" style="flex:1">Usar este Inicial</button></div></div></div>';}
  return '';
}
function toast(msg){U.toast=msg;render();clearTimeout(toast._t);toast._t=setTimeout(function(){U.toast=null;render();},3200);}

/* ================= Eventos ================= */
function val(id){var e=document.getElementById(id);return e?e.value:'';}
function setEdit(k,f,v,base){ ST.edits[k]=ST.edits[k]||{}; var prev=ST.edits[k][f]; ST.edits[k][f]={v:v,base:base,t:new Date().toISOString(),u:usuario()}; logAdd(k,ENAME[f]||f,prev?prev.v:base,v); }
function revert(k,f,base){ if(!ST.edits[k]||!ST.edits[k][f])return; logAdd(k,(ENAME[f]||f)+' (vuelve al Inicial)',ST.edits[k][f].v,base); delete ST.edits[k][f]; if(!Object.keys(ST.edits[k]).length)delete ST.edits[k]; }
root.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-gtype],[data-gunit],[data-wfmt],[data-ia],[data-zona],[data-tab],[data-solo],[data-prio],[data-k]'); if(!t)return;
  var a;
  if(t.hasAttribute('data-wfmt')){ if(U.modal&&U.modal.tipo==='whats'){U.modal.fmt=t.getAttribute('data-wfmt');render();} return; }
  if(t.hasAttribute('data-gtype')){var gm=window.CLAPP&&window.CLAPP.me(); U.gtype=t.getAttribute('data-gtype'); U.gtypeFor=gm?gm.nombre:''; render();return;}
  if(t.hasAttribute('data-gunit')){U.gunit=t.getAttribute('data-gunit');render();return;}
  if(t.hasAttribute('data-tab')){U.tab=t.getAttribute('data-tab');U.sel=null;render();var mt=root.querySelector('.rie-main');if(mt)mt.scrollTop=0;root.scrollTop=0;return;}
  if(t.hasAttribute('data-zona')){U.zona=t.getAttribute('data-zona');U.hda='';render();return;}
  if(t.hasAttribute('data-solo')){U.solo=t.getAttribute('data-solo');U.prio=0;render();return;}
  if(t.hasAttribute('data-prio')){var p=+t.getAttribute('data-prio'); U.prio=(U.prio===p&&U.tab==='prog')?0:p; U.solo=''; U.tab='prog'; render(); return;}
  if(t.hasAttribute('data-k')&&!t.hasAttribute('data-ia')){U.sel=t.getAttribute('data-k');render();var d=root.querySelector('.rie-db');if(d)d.scrollTop=0;return;}
  a=t.getAttribute('data-ia'); var r=U.sel?rowByKey(U.sel):null;
  if(a==='cerrarSel'){U.sel=null;render();return;}
  if(a==='cerrarModal'){U.modal=null;render();return;}
  if((a==='excel'||a==='cargar'||a==='usuarios')&&U.modal&&U.modal.tipo==='menu'){U.modal=null;render();}
  if(a==='excel'){if(puede('descargar_excel'))descargar();return;}
  if(a==='cargar'){if(puede('cargar_inicial')){file.value='';file.click();}return;}
  if(a==='tecSug'){ if(!U.modal||!puede('cambiar_tecnico'))return; if(U.modal.tipo==='plan'){var f0=serialOfIso(val('mFe')); if(f0)U.modal.nuevo.fecha=f0;} if(U.modal.tipo!=='plan')return; var lista=U.modal.plan.sinTecInfo; U.modal.asg=U.modal.asg||{};
    var nn=0; lista.forEach(function(x){ if(!U.modal.asg[x.k]&&x.sug){U.modal.asg[x.k]=x.sug;nn++;} }); render(); toast(nn?nn+' sugeridos puestos: revíselos antes de guardar':'No hay sugerencias para las que faltan'); return; }
  if(a==='menu'){U.modal={tipo:'menu'};render();return;}
  if(a==='compartir'){ abrirCompartir(); return; }
  if(a==='infImg'||a==='infPdf'){ if(U.modal&&U.modal[a])enviarInforme(U.modal[a]); return; }
  if(a==='whats'){ if(puede('descargar_excel')){ U.modal={tipo:'whats',tec:U.tec}; render(); } return; }
  if(a==='wShare'){ if(U.modal&&U.modal.tec)compartirImg(U.modal.tec); return; }
  if(a==='wBajar'){ if(U.modal&&U.modal.tec){ if(U.modal.tec==='*')descargarTodas(); else descargarImg(U.modal.tec); } return; }
  if(a==='wTodas'){ descargarTodas(); return; }
  if(a==='wPdf'){ if(U.modal&&U.modal.tec){ if(U.modal.tec==='*')descargarPdfTodos(); else descargarPdf(U.modal.tec); } return; }
  if(a==='wPdfTodos'){ descargarPdfTodos(); return; }
  if(a==='log'){if(puede('ver_historial')){U.modal={tipo:'log'};render();}return;}
  if(a==='usuarios'){ if(window.CLAPP&&window.CLAPP.abrirAdmin){ ocultar(); window.CLAPP.abrirAdmin(); } return; }
  if(a==='salir'){ if(window.CLAPP&&window.CLAPP.salir) window.CLAPP.salir(); return; }
  if(a==='inicio'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; return; }
  if(a==='reset'){ if(!puede('cargar_inicial'))return; U.modal={tipo:'confirm',msg:'¿Borrar riegos, técnicos, correcciones y notas hechos en la app y volver al Inicial del 29 nov 2026? No se puede deshacer.',ok:'Sí, volver a los datos iniciales',act:'resetOk'}; render(); return;}
  if(a==='resetOk'){ if(!puede('cargar_inicial'))return; ST=blank();save();U.modal=null;U.sel=null;toast('Datos iniciales restaurados'); return;}
  if(a==='aplicar'){ if(!puede('cargar_inicial'))return; var fe=serialOfIso(val('mFe')); if(!fe){toast('Escriba la fecha del reporte');return;} U.modal.nuevo.fecha=fe; var asg=U.modal.asg||{}; var pl=planImport(U.modal.nuevo); applyImport(U.modal.nuevo,pl); var na=puede('cambiar_tecnico')?guardarAsignados(asg):0; if(na)save(); U.modal=null;U.sel=null; build(); var qf=sinTecnico().length; toast('Inicial cargado'+(na?' · '+na+(na===1?' técnico asignado':' técnicos asignados'):'')+(qf?' · '+qf+(qf===1?' suerte quedó sin técnico':' suertes quedaron sin técnico'):'. Ya puede descargar el Excel.'));return;}
  if(!r||!enAlcance(r))return;
  if(a==='guardarRiego'){ if(!REGISTRO_RIEGOS||!puede('registrar_riego'))return; var f=serialOfIso(val('rFe')); if(!f){toast('Elija la fecha del riego');return;}
    if(f>todaySerial()){toast('La fecha del riego no puede ser futura');return;}
    var old=ST.riegos[r.k]; ST.riegos[r.k]={fecha:f,nota:val('rNo').trim(),t:new Date().toISOString(),u:usuario()};
    logAdd(r.k,'Riego',old?fdate(old.fecha):'',fdate(f)); save(); toast('Riego registrado: suerte '+r.v.suerte+' pasa a prioridad 8'); return; }
  if(a==='borrarRiego'){ U.modal={tipo:'confirm',msg:'¿Quitar el riego registrado de la suerte '+r.v.suerte+'? Vuelve a su prioridad.',ok:'Sí, quitar',act:'borrarRiegoOk'}; render(); return; }
  if(a==='borrarRiegoOk'){ if(!puede('registrar_riego'))return; U.modal=null; var g=ST.riegos[r.k]; delete ST.riegos[r.k]; logAdd(r.k,'Riego quitado',g?fdate(g.fecha):'',''); save(); toast('Riego quitado'); return; }
  if(a==='guardarTec'){ if(!puede('cambiar_tecnico'))return; var s=val('tSel'); if(s==='__otro')s=val('tOtro').trim(); if(!s){toast('Escriba el nombre del técnico');return;}
    var antes=r.v.tecnico; if(s===ST.tecnicos[r.k])delete ST.tecApp[r.k]; else ST.tecApp[r.k]=s; logAdd(r.k,'Técnico',antes,s); save(); toast('Técnico guardado: '+s); return; }
  if(a==='revertTec'){ if(!puede('cambiar_tecnico'))return; logAdd(r.k,'Técnico (vuelve al anterior)',ST.tecApp[r.k],ST.tecnicos[r.k]||''); delete ST.tecApp[r.k]; save(); toast('Se volvió al técnico anterior'); return; }
  if(a==='guardarNota'){ if(!puede('notas'))return; var tx=val('nTx').trim(), prevN=ST.notas[r.k]?ST.notas[r.k].txt:''; if(tx)ST.notas[r.k]={txt:tx,t:new Date().toISOString(),u:usuario()}; else delete ST.notas[r.k]; logAdd(r.k,'Nota',prevN,tx); save(); toast(tx?'Nota guardada':'Nota borrada'); return; }
  if(a==='corregir'){ if(!puede('corregir_datos'))return; var fld=t.getAttribute('data-f'), raw=val('e_'+fld).trim(), def=EDITABLES.filter(function(e){return e[0]===fld;})[0], v=raw;
    if(def[2]==='num'&&raw!==''){ var nn=num(raw); if(isNaN(nn)){toast('Escriba un número válido');return;} v=nn; }
    if(same(v,r.b[fld])){revert(r.k,fld,r.b[fld]);save();toast('Igual al Inicial: sin corrección');return;}
    setEdit(r.k,fld,v,r.b[fld]); save(); toast(def[1]+' corregido'); return; }
  if(a==='revert'){ if(!puede('corregir_datos'))return; var fr=t.getAttribute('data-f'); revert(r.k,fr,r.b[fr]); save(); toast('Se volvió al valor del Inicial'); return; }
});
root.addEventListener('input',function(ev){ if(ev.target.id==='rieQ'){U.q=ev.target.value; clearTimeout(render._q); render._q=setTimeout(render,180);} });
root.addEventListener('change',function(ev){
  if(ev.target.id==='rieHda'){U.hda=ev.target.value;render();}
  if(ev.target.id==='rieTec'){U.tec=ev.target.value;render();}
  if(ev.target.hasAttribute&&ev.target.hasAttribute('data-asg')&&U.modal){U.modal.asg=U.modal.asg||{}; U.modal.asg[ev.target.getAttribute('data-asg')]=ev.target.value; }
  if(ev.target.id==='wTec'&&U.modal&&U.modal.tipo==='whats'){U.modal.tec=ev.target.value;render();}
  if(ev.target.id==='tSel'){var w=document.getElementById('tOtroW'); if(w){w.hidden=ev.target.value!=='__otro'; if(!w.hidden)document.getElementById('tOtro').focus();}}
});
document.addEventListener('keydown',function(ev){ if(ev.key!=='Escape'||root.hidden)return; if(U.modal){U.modal=null;render();} else if(U.sel){U.sel=null;render();} });
file.addEventListener('change',function(){
  var f=file.files&&file.files[0]; if(!f)return;
  U.modal={tipo:'cargando',nombre:f.name}; render();
  f.arrayBuffer().then(readXlsx).then(function(book){ var n=parseInicial(book,f.name); if(!n.rows.length)throw new Error('La hoja no tiene suertes.'); U.modal={tipo:'plan',nuevo:n,plan:planImport(n)}; render(); })
   .catch(function(e){console.error(e);U.modal={tipo:'error',msg:e.message||String(e)};render();});
});
function open(){ root.hidden=false; document.body.style.overflow='hidden'; build(); render(); if(NUBE_ON())window.NUBE.sincronizar(); }
function ocultar(){ root.hidden=true; U.sel=null; U.modal=null; }
build();
if(SOLO){ if(!window.RIE_LOGIN){ if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open); else open(); } }
/* Conexión con la base de datos */
function refrescarCabecera(){ root.querySelectorAll('.rie-red').forEach(function(r){ r.outerHTML=redHTML(); }); }
if(window.NUBE&&window.NUBE.activa){ window.NUBE.conectar({
  leer:function(){ return ST; },
  puedeEditar:function(){ return puede('cargar_inicial'); },
  reemplazar:function(N){ ST.base=N.base||ST.base; ST.tecnicos=N.tecnicos||{}; ST.edits=N.edits||{}; ST.riegos=N.riegos||{}; ST.notas=N.notas||{}; ST.tecApp=N.tecApp||{}; ST.historial=N.historial||[]; ST.log=N.log||[];
    try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){}
    build(); if(!root.hidden&&!U.modal&&!U.sel)render(); else refrescarCabecera(); },
  estado:function(e){ RED=e; refrescarCabecera(); },
  aviso:function(m){ toast(m); },
  sesionVencida:function(){ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }
}); }
window.RIE={open:open,ocultar:ocultar,refrescar:function(){ if(!root.hidden)render(); },
  catalogo:function(){ build(); return ROWS.map(function(r){return {k:r.k,hda:r.v.hda,sector:r.v.tecnico,lote:r.v.suerte,suerte:r.v.suerte};}); },
  _test:{readXlsx:readXlsx,parseInicial:parseInicial,planImport:planImport,applyImport:applyImport,buildXlsx:buildXlsx,state:function(){return ST;},rows:function(){build();return ROWS;},order:finalOrder}};
})();
