/* CañaLabores · Resumen APS (Adecuación, Preparación y Siembra) · Zona Norte y Zona Sur
   - El jefe de zona ingresa cada suerte que entra a renovación: escribe el lote y la app trae del maestro
     (OSA más reciente) la hacienda, el sector, la suerte del ingenio y el área. Él pone la labor actual y la fecha de corte.
   - Días lucro = hoy − fecha de corte. Entre más días, más crítica (hay que sembrarla primero). Sin regla Ideal/Normal/Tardío por ahora.
   - Sembrada se marca a mano desde la labor. Surcada sin sembrar va aparte; las demás labores suman «Preparación y Nivelación».
   - Genera «Resumen APS DD-MM-AA.xlsx» con el mismo formato del Excel original, con fórmulas reales, y una imagen para WhatsApp.
   App independiente: sus propios archivos, datos (localStorage) y usuarios. Lector/escritor de xlsx copiados de riegos-app. */
(function(){
"use strict";

/* ================= Reglas ================= */
/* 6-dic-2026: «Sin labores» pasó a llamarse «Renovación decidida» y se agregó «Siembra en proceso» antes de «Sembrada» */
var LABORES=['Renovación decidida','1er pase de descepada','2do pase de descepada','3er pase de descepada','1er pase Land Plane','2do pase Land Plane',
  'Nivelación','1er subsuelo de preparación','2do subsuelo de preparación','1er pase Rastroarada','1er pase Pulida','2do pase Pulida','3er pase Pulida',
  'Surcada sin sembrar','Siembra en proceso','Sembrada'];
var SURCADA='Surcada sin sembrar', SIEMBRA='Siembra en proceso', SEMBRADA='Sembrada', RENOMBRE={'Sin labores':'Renovación decidida'};
var ZONAS=['Norte','Sur'];
function grupoLabor(l){ return l===SEMBRADA?'sem':l===SURCADA?'sur':'prep'; }
/* Siembra en proceso: lo ya sembrado (s.as) suma a «Área sembrada» y lo que falta a «Surcada sin sembrar». La suerte sigue en el detalle en proceso. */
/* Cambio de año: si una siembra quedó a medias al cierre, lo sembrado ese año queda en s.asAnt y cuenta para el año cerrado.
   En el año nuevo solo suma lo que se siembre de ahí en adelante (s.as − s.asAnt), aunque después la suerte pase a «Sembrada». */
function asTot(s){ var x=num(s.as); return isNaN(x)?0:x; }
function asAntes(s){ var x=num(s.asAnt); return isNaN(x)?0:x; }
function haAnio(s){ var a=num(s.area); a=isNaN(a)?0:a; return Math.max(0,a-asAntes(s)); } /* área de la suerte que cuenta en el año del informe */
function haSembradas(s){ if(s.labor===SEMBRADA)return haAnio(s); if(s.labor===SIEMBRA)return Math.max(0,asTot(s)-asAntes(s)); return 0; }
function avance(s){ var a=num(s.area), x=num(s.as); if(isNaN(a)||a<=0||isNaN(x))return null; return {ha:r2(x),pct:Math.round(x/a*100),falta:r2(a-x)}; }
function avanceTxt(s){ var v=avance(s); return v?nf(v.ha,2)+' ha sembradas ('+v.pct+'%)':'sin área sembrada'; }
function pasoLabor(l){ var i=LABORES.indexOf(l); return i<0?0:i; }
function zonaDeHda(h){ return /cairo|rafaela/i.test(String(h||''))?'Sur':'Norte'; }
/* Escala de color de Días lucro, igual a la del Excel: mínimo verde, mitad amarillo, máximo rojo */
var CVERDE=[0x63,0xBE,0x7B], CAMAR=[0xFF,0xEB,0x84], CROJO=[0xF8,0x69,0x6B];
function mezcla(a,b,t){ return 'rgb('+a.map(function(x,i){return Math.round(x+(b[i]-x)*t);}).join(',')+')'; }
function escalaLucro(vals){
  var v=vals.filter(function(x){return typeof x==='number'&&isFinite(x);}).sort(function(a,b){return a-b;});
  if(!v.length)return function(){return '';};
  var mn=v[0], mx=v[v.length-1], pos=(v.length-1)*0.5, lo=Math.floor(pos), md=v[lo]+(v[Math.ceil(pos)]-v[lo])*(pos-lo);
  return function(x){ if(typeof x!=='number'||!isFinite(x))return '';
    if(mx===mn)return mezcla(CAMAR,CAMAR,0);
    if(x<=md)return md===mn?mezcla(CAMAR,CAMAR,0):mezcla(CVERDE,CAMAR,Math.max(0,(x-mn)/(md-mn)));
    return mx===md?mezcla(CROJO,CROJO,0):mezcla(CAMAR,CROJO,Math.min(1,(x-md)/(mx-md))); };
}

/* ================= Utilidades ================= */
var MES3=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
var HOY_PRUEBA=null; /* solo para pruebas (APS._fijarHoy): simula otra fecha, p. ej. el cambio de año */
function todaySerial(){ if(HOY_PRUEBA!=null)return HOY_PRUEBA; var d=new Date();return Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5);}
function serialDe(y,m,d){ return Math.round((Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5); }
function anioDe(n){ return sd(n).getUTCFullYear(); }
function sd(n){return new Date(Date.UTC(1899,11,30)+Math.round(n)*864e5);}
function fdate(n){if(typeof n!=='number')return '';var d=sd(n);return d.getUTCDate()+' '+MES3[d.getUTCMonth()]+' '+d.getUTCFullYear();}
function fdmy(n){var d=sd(n);return ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+d.getUTCFullYear();}
function isoOf(n){return typeof n==='number'?sd(n).toISOString().slice(0,10):'';}
function serialOfIso(s){if(!s)return null;var p=s.split('-');if(p.length!==3)return null;return Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(1899,11,30))/864e5);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function norm(s){return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();}
function nf(x,d){if(x===''||x==null||isNaN(x))return '';return Number(x).toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d});}
function num(v){ if(typeof v==='number')return v; if(v==null||v==='')return NaN; var n=Number(String(v).trim().replace(/,/g,'.')); return isFinite(n)?n:NaN; }
function r2(x){return Math.round(x*100)/100;}
function loteKey(l){ return String(l==null?'':l).trim().toUpperCase().replace(/\s+/g,'').replace(/^0+(?=.)/,''); }
function hdaCorta(h){return String(h||'').replace(/^\d+\s+/,'').replace(/\s*\(.*\)\s*$/,'').trim();}
function uid(){return 's'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}

/* ================= Estado (se guarda en este equipo) ================= */
var KEY='canalabores-aps-v1', ST, SOLO=!!window.APS_STANDALONE;
function blank(){
  if(window.APS_ESTADO&&window.APS_ESTADO.suertes)return JSON.parse(JSON.stringify(window.APS_ESTADO)); /* datos de partida del sitio publicado */
  var seed=window.APS_SEED||{maestro:{cols:[],rows:[]},suertes:[]};
  var s={maestro:JSON.parse(JSON.stringify(seed.maestro)),suertes:[],log:[],act:{d:seed.fechaInforme||todaySerial(),u:'Resumen APS.xlsx',t:null,que:'Última labor cambiada en el Excel'}};
  (seed.suertes||[]).forEach(function(x){ s.suertes.push({id:uid(),lote:x.lote,hda:x.hda||'',sector:x.sector||'',suerte:x.suerte||'',area:x.area,zona:x.zona||zonaDeHda(x.hda),
    labor:x.labor,fc:x.fc==null?null:x.fc,fs:null,nota:'',ed:{},hist:[{labor:x.labor,t:'2026-12-06T00:00:00.000Z',u:'Resumen APS.xlsx'}]}); });
  return s;
}
function load(){try{var t=localStorage.getItem(KEY);if(t)ST=JSON.parse(t);}catch(e){} if(!ST||!ST.suertes)ST=blank(); ST.log=ST.log||[];
  if(!ST.act)ST.act={d:(window.APS_SEED&&window.APS_SEED.fechaInforme)||todaySerial(),u:'Resumen APS.xlsx',t:null,que:'Última labor cambiada en el Excel'};
  /* Labores renombradas: se cambian en los datos ya guardados en el equipo (no cuenta como actualización del informe) */
  ST.suertes.forEach(function(s){ if(RENOMBRE[s.labor])s.labor=RENOMBRE[s.labor]; (s.hist||[]).forEach(function(h){ if(RENOMBRE[h.labor])h.labor=RENOMBRE[h.labor]; }); });
  /* Año del informe y cierres guardados (foto congelada de cada fin de año) */
  if(!ST.anio)ST.anio=2026; ST.cierres=ST.cierres||[]; ST.mig=ST.mig||{};
  /* Una sola vez (6-dic-2026): las sembradas sin fecha de siembra la toman de la columna «Fecha Siembra» del OSA del 24-nov-2026.
     Las fechas escritas a mano no se tocan. Si la del OSA no es de 2026, no se pone y queda para revisar. */
  if(!ST.mig.fsOSA){ var cs=(window.APS_SEED&&window.APS_SEED.maestro)||{cols:[],rows:[]}, il=cs.cols.indexOf('lote'), ifs=cs.cols.indexOf('fsiem'), mfs={}, rev=[], n=0;
    if(ifs>=0){ cs.rows.forEach(function(r){ mfs[loteKey(r[il])]=r[ifs]; });
      ST.suertes.forEach(function(s){ if(s.labor!==SEMBRADA||typeof s.fs==='number')return; var f=mfs[loteKey(s.lote)];
        if(typeof f==='number'&&anioDe(f)===2026){ s.fs=f; s.fsOSA=1; n++;
          ST.log.unshift({lote:s.lote,suerte:s.suerte,zona:s.zona,campo:'Fecha de siembra (del OSA)',antes:'',despues:fdmy(f),u:'OSA 24-nov-2026',t:new Date().toISOString()}); }
        else rev.push(s.lote+(typeof f==='number'?' (OSA: '+fdmy(f)+')':' (sin fecha en el OSA)')); });
      ST.mig.fsOSA={t:new Date().toISOString(),n:n,revisar:rev}; try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){} } } }
/* Fecha de actualización: el último día en que cambió un dato del informe (labor, ingreso, quitar, fecha de corte, área, sector, suerte o zona).
   Las notas no cuentan. Va en la app, la imagen, el nombre de los archivos y la celda «Corte» del Excel.
   Los días lucro, en cambio, se calculan a la fecha en que se genera la imagen o el Excel. */
function fAct(){ return ST.act&&typeof ST.act.d==='number'?ST.act.d:todaySerial(); }
function save(){try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){toast('No se pudo guardar en el equipo: '+e.message);} if(NUBE_ON())window.NUBE.programar();}
/* Base de datos (nube.js): la copia del equipo es la caché; los cambios se suben solos y se baja lo de los demás equipos. */
function NUBE_ON(){ return !!(window.NUBE&&window.NUBE.activa&&window.NUBE.haySesion()); }
var RED='';
function redTxt(){ if(!NUBE_ON())return ''; var p=window.NUBE.pendientes();
  if(RED==='sincronizando')return '☁ Guardando…'; if(RED==='sin señal')return '⚠ Sin señal'+(p?' · '+p+(p===1?' cambio':' cambios')+' por subir':'');
  if(RED==='error')return '⚠ No se pudo guardar en la base'; return p?'☁ '+p+(p===1?' cambio':' cambios')+' por subir':'☁ Guardado'; }
load();
function usuario(){try{var a=window.CLAPP&&window.CLAPP.me();return a?a.nombre:'Usuario';}catch(e){return 'Usuario';}}
function puede(p){ try{ if(window.CLAPP&&window.CLAPP.puede)return !!window.CLAPP.puede(p); }catch(e){} return true; }
function enAlcance(s){ try{ return !(window.CLAPP&&window.CLAPP.alcance)||!!window.CLAPP.alcance({'Hda':s.hda,'Sector':s.sector},'L|'+loteKey(s.lote)); }catch(e){ return true; } }
function logAdd(s,campo,antes,despues){ if(campo!=='Nota')ST.act={d:todaySerial(),u:usuario(),t:new Date().toISOString(),que:campo+' · lote '+s.lote};ST.log.unshift({lote:s.lote,suerte:s.suerte,zona:s.zona,campo:campo,antes:antes==null?'':antes,despues:despues==null?'':despues,u:usuario(),t:new Date().toISOString()}); if(ST.log.length>1500)ST.log.length=1500;}

/* Maestro: lote → fila */
var MAE={};
function idxMaestro(){ MAE={}; var c=ST.maestro.cols||[]; (ST.maestro.rows||[]).forEach(function(r){ var o={}; c.forEach(function(h,i){o[h]=r[i];}); MAE[loteKey(o.lote)]=o; }); }
idxMaestro();
function deMaestro(lote){ return MAE[loteKey(lote)]||null; }

/* Área vigente (él, 23-dic-2026): el área de campo del Inventario si la hay; si no, la del OSA de APS.
   No cambia sola: la app avisa y él confirma. Los años cerrados no se tocan. */
function numArea(v){ if(typeof v==='number')return v; var s=String(v==null?'':v).replace(/\s/g,'').replace(/^=/,'').replace(/,/g,'.'); if(!/^[+-]?[0-9.]+([+-][0-9.]+)*$/.test(s))return NaN; return s.match(/[+-]?[0-9.]+/g).reduce(function(a,b){return a+Number(b);},0); }
function campoDe(lote){ var l=loteKey(lote), c=(ST.campo||[]).filter(function(x){ return loteKey(String(x.k).split('|').pop())===l&&numArea((x.datos||{}).v)>0; })[0]; return c?{a:r2(numArea(c.datos.v)),org:c.datos.org||'',fm:c.datos.fm||null}:null; }
function areaOSA(lote){ var o=deMaestro(lote), a=o?num(o.area):NaN; return a>0?r2(a):null; }
function areaVigente(s){ var c=campoDe(s.lote); if(c)return {a:c.a,campo:c}; var o=areaOSA(s.lote); return o==null||(s.ed&&s.ed.area&&!s.ac)?null:{a:o}; }
function areaTxt(s){ return nf(num(s.area),2)+' ha'+(s.ac&&Math.abs((areaOSA(s.lote)||0)-num(s.area))>0.005?' (campo)'+(areaOSA(s.lote)!=null?' · OSA '+nf(areaOSA(s.lote),2)+' ha':''):''); }
function areasPorRevisar(){ if(VISTA||!puede('corregir_datos'))return []; return ST.suertes.filter(enAlcance).map(function(s){ var v=areaVigente(s); return v&&Math.abs(v.a-num(s.area))>0.005&&!(s.labor===SEMBRADA&&s.aOk!=null&&Math.abs(s.aOk-v.a)<=0.005)?{s:s,v:v,sem:s.labor===SEMBRADA,no:s.labor!==SEMBRADA&&v.a<asTot(s)-0.005}:null; }).filter(Boolean).sort(function(a,b){return String(a.s.lote).localeCompare(String(b.s.lote),'es',{numeric:true});}); }
function ponerArea(s,v,que){ logAdd(s,'Área (ha) '+que,s.area,v.a); s.area=v.a; delete s.aOk; if(v.campo)s.ac={org:v.campo.org,fm:v.campo.fm}; else delete s.ac; }
/* Ya sembrada: escoge dejar el área con la que se sembró (queda en s.aOk, para no volver a preguntar por esa misma área) o pasarla a la vigente */
function filaSem(x){ var s=x.s, n='ars-'+esc(s.id); function op(v,t){ return '<label style="display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer"><input type="radio" name="'+n+'" data-ars="'+esc(s.id)+'" value="'+v+'" style="width:24px;height:24px;flex:0 0 auto"><span>'+t+'</span></label>'; }
  return '<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>Lote '+esc(s.lote)+'</b> · '+esc(s.sector||s.hda)+' · ya sembrada'+op('dejar','Dejar <b>'+nf(num(s.area),2)+' ha</b>, como se sembró')+op('pasar','Pasar a <b>'+nf(x.v.a,2)+' ha</b> '+(x.v.campo?'(campo)':'(OSA)'))+'</div>'; }
function bandaAreas(){ var l=areasPorRevisar(); return l.length?'<button class="aps-btn lt aps-ban" data-a="areas"><span><b>'+l.length+(l.length===1?' suerte tiene':' suertes tienen')+' un área distinta a la vigente</b><br><small>Lote '+esc(l.slice(0,6).map(function(x){return x.s.lote;}).join(', '))+(l.length>6?' y '+(l.length-6)+' más':'')+' · toque para revisar</small></span></button>':''; }
/* Cálculos */
/* VISTA = cierre que se está consultando (solo lectura). Mientras se dibuja, ST.suertes/act/log apuntan a la foto del cierre
   y los días lucro quedan congelados al día del cierre (31-dic o el día en que se cerró, si fue antes). */
var VISTA=null;
function hoyRef(){ return VISTA?VISTA.ref:todaySerial(); }
function conCierre(c,fn){ if(!c)return fn(); var bk={s:ST.suertes,a:ST.act,l:ST.log}; ST.suertes=c.suertes; ST.act=c.act; ST.log=c.log||[]; VISTA=c;
  try{ return fn(); } finally{ ST.suertes=bk.s; ST.act=bk.a; ST.log=bk.l; VISTA=null; } }
function cierreDe(anio){ return (ST.cierres||[]).filter(function(c){return c.anio===anio;})[0]||null; }
function lucro(s){ return typeof s.fc==='number'?hoyRef()-s.fc:null; }
function visibles(){ return ST.suertes.filter(enAlcance); }
function enProceso(list,z){ return list.filter(function(s){return s.labor!==SEMBRADA&&(!z||s.zona===z);}).sort(function(a,b){var la=lucro(a),lb=lucro(b); return (lb==null?-1:lb)-(la==null?-1:la)||String(a.lote).localeCompare(String(b.lote),'es',{numeric:true});}); }
function sembradas(list,z){ return list.filter(function(s){return s.labor===SEMBRADA&&(!z||s.zona===z);}).sort(function(a,b){return (typeof b.fs==='number'?b.fs:-1)-(typeof a.fs==='number'?a.fs:-1)||String(a.lote).localeCompare(String(b.lote),'es',{numeric:true});}); }
function areaDe(list){ return r2(list.reduce(function(t,s){var a=num(s.area);return t+(isNaN(a)?0:a);},0)); }
/* Área de una labor para gráficas y la hoja «Por labor»: en Siembra en proceso solo cuenta lo que falta por sembrar;
   en Sembrada se suma lo ya sembrado de las siembras en proceso (así las filas cuadran con el resumen por zona). */
function areaLabor(list,l,z){
  var en=list.filter(function(s){return (!z||s.zona===z);});
  if(l===SIEMBRA) return r2(en.filter(function(s){return s.labor===SIEMBRA;}).reduce(function(t,s){var a=num(s.area);a=isNaN(a)?0:a;return t+a-Math.min(asTot(s),a);},0));
  if(l===SEMBRADA) return r2(en.filter(function(s){return s.labor===SEMBRADA||s.labor===SIEMBRA;}).reduce(function(t,s){return t+haSembradas(s);},0));
  return areaDe(en.filter(function(s){return s.labor===l;}));
}
function resumen(list){
  var o={}; ZONAS.concat(['TOTAL']).forEach(function(z){o[z]={sem:0,sur:0,prep:0,n:0,nsem:0};});
  list.forEach(function(s){ var a=num(s.area); a=isNaN(a)?0:a; var g=grupoLabor(s.labor), hs=haSembradas(s);
    [s.zona,'TOTAL'].forEach(function(z){ if(!o[z])return;
      if(s.labor===SIEMBRA){ o[z].sem+=hs; o[z].sur+=a-Math.min(asTot(s),a); o[z].n++; return; }
      if(g==='sem'){ o[z].sem+=hs; o[z].nsem++; } else { o[z][g]+=a; o[z].n++; } }); });
  Object.keys(o).forEach(function(z){ var x=o[z]; x.sem=r2(x.sem); x.sur=r2(x.sur); x.prep=r2(x.prep); x.proc=r2(x.sur+x.prep); x.tot=r2(x.sem+x.proc); });
  return o;
}

/* ===== Copiado de riegos-app/riegos.js (lector y escritor de .xlsx, sin internet) ===== */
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

/* ================= OSA nuevo → maestro de lotes ================= */
function parseOSA(book){
  var best=null;
  book.sheets.forEach(function(s){ if(best)return; var g=sheetGrid(s,book.ss,40);
    for(var r=0;r<g.length;r++){ var row=(g[r]||[]).map(function(x){return norm(x);});
      if(row.indexOf('lote')>=0&&row.indexOf('hda')>=0&&row.indexOf('area')>=0){ best={s:s,hr:r}; break; } } });
  if(!best)throw new Error('No encontré la tabla del OSA (fila con «Hda», «Lote», «Suerte Ing.» y «Area»).');
  var g=sheetGrid(best.s,book.ss), hdr=(g[best.hr]||[]).map(function(x){return norm(x);});
  function col(n){ for(var i=0;i<hdr.length;i++)if(hdr[i]===n)return i; return -1; }
  var ih=col('hda'), isec=col('sector'), il=col('lote'), isu=col('suerte ing'), ia=col('area'), iv=col('variedad'), im=col('mayordomia'), ifs=col('fecha siembra');
  if(isu<0)isu=col('suerte ing.'); if(isu<0)for(var q=0;q<hdr.length;q++)if(/^suerte/.test(hdr[q])){isu=q;break;}
  var rows=[];
  for(var r=best.hr+1;r<g.length;r++){ var x=g[r]; if(!x||x[il]==null||x[il]==='')continue; var h=hdaCorta(x[ih]); if(!h)continue;
    var zona=im>=0&&/sur/i.test(String(x[im]||''))?'Sur':im>=0&&/norte/i.test(String(x[im]||''))?'Norte':zonaDeHda(h);
    var su=x[isu]; su=su==null||su===''?null:String(su);
    rows.push([zona,h,isec>=0?(x[isec]||''):'',String(x[il]).trim(),su,num(x[ia]),iv>=0?(x[iv]||''):'',ifs>=0&&typeof x[ifs]==='number'?Math.floor(x[ifs]):null]); }
  if(!rows.length)throw new Error('El OSA no trae lotes.');
  return rows;
}
function cargarOSA(f){
  f.arrayBuffer().then(readXlsx).then(function(book){
    var rows=parseOSA(book), m=/(\d{1,2})[\s\-_.]*(?:de\s+)?([a-záéíóú]+)?[\s\-_.]*(?:de\s+)?(\d{4})/i.exec(f.name);
    ST.maestro={nombre:f.name,fecha:todaySerial(),cols:['zona','hda','sector','lote','suerte','area','variedad','fsiem'],rows:rows};
    var antesA={}; ST.suertes.forEach(function(s){ antesA[s.id]=areaOSA(s.lote); });
    idxMaestro();
    var cambios=0;
    ST.suertes.forEach(function(s){ var o=deMaestro(s.lote); if(!o)return;
      if(!s.ed.suerte&&String(o.suerte||'')!==String(s.suerte||'')){ logAdd(s,'Suerte Ing. (OSA nuevo)',s.suerte,o.suerte||''); s.suerte=o.suerte||''; cambios++; }
      if(!s.ed.sector&&o.sector&&o.sector!==s.sector){ logAdd(s,'Sector (OSA nuevo)',s.sector,o.sector); s.sector=o.sector; cambios++; }
      if(!s.ed.hda&&o.hda&&o.hda!==s.hda){ s.hda=o.hda; }
      /* Área: en proceso, si la suerte tenía la del OSA anterior y el nuevo trae otra, se actualiza. Las ya sembradas no cambian solas: él decide (23-dic-2026). Las demás diferencias también las revisa él */
      var an=areaOSA(s.lote); if(an!=null&&s.labor!==SEMBRADA&&!s.ed.area&&!campoDe(s.lote)&&!s.ac&&antesA[s.id]!=null&&Math.abs(num(s.area)-antesA[s.id])<=0.005&&Math.abs(an-num(s.area))>0.005&&an>=asTot(s)-0.005){ ponerArea(s,{a:an},'(OSA nuevo)'); cambios++; } });
    var difVar=[], igualVar=0;
    ST.suertes.forEach(function(s){ if(!s.varMan)return; var vo=variedadOSA(s.lote); if(!vo)return;
      if(claveVar(normVar(vo))!==claveVar(normVar(s.varMan)))difVar.push({lote:s.lote,zona:s.zona,mano:s.varMan,osa:vo}); else igualVar++;
      logAdd(s,'Variedad (OSA nuevo)',s.varMan+' (a mano)',vo); s.varManAnt=s.varMan; delete s.varMan; });
    save(); render();
    if(difVar.length){ U.modal={tipo:'difvar',l:difVar}; renderModal(); }
    toast('Maestro actualizado: '+rows.length+' lotes'+(cambios?' · '+cambios+' datos de suertes actualizados':'')+(igualVar+difVar.length?' · '+(igualVar+difVar.length)+((igualVar+difVar.length)===1?' variedad escrita a mano reemplazada':' variedades escritas a mano reemplazadas')+' por la del OSA':''));
  }).catch(function(e){ console.error(e); toast('No se pudo leer el OSA: '+e.message); });
}

/* ================= Excel «Resumen APS» ================= */
function sheetXmlM(o){
  var rows=Object.keys(o.rows).map(Number).sort(function(a,b){return a-b;});
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
    '<sheetViews><sheetView workbookViewId="0"'+(o.sel?' tabSelected="1"':'')+' showGridLines="'+(o.grid===false?'0':'1')+'">'+(o.freeze?'<pane ySplit="'+o.freeze+'" topLeftCell="A'+(o.freeze+1)+'" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="15"/>'+
    (o.cols?'<cols>'+o.cols.map(function(c,i){return c?'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+c+'" customWidth="1"/>':'';}).join('')+'</cols>':'')+
    '<sheetData>'+rows.map(function(r){return '<row r="'+r+'">'+o.rows[r].join('')+'</row>';}).join('')+'</sheetData>'+
    (o.merges&&o.merges.length?'<mergeCells count="'+o.merges.length+'">'+o.merges.map(function(m){return '<mergeCell ref="'+m+'"/>';}).join('')+'</mergeCells>':'')+
    (o.cf||'')+'<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>'+
    (o.drawing?'<drawing r:id="rId1"/>':'')+'</worksheet>';
}
function buildXlsx(){
  SST={map:{},list:[],n:0};
  var st=Styles(), list=visibles(), hoy=hoyRef();
  var sTit=st.xf('General',{font:2}), sB=st.xf('General',{font:1}), sHead=st.xf('General',{font:1,fill:2,border:1,wrap:1,h:'center'});
  var sTxt=st.xf('General',{border:1}), sTxtC=st.xf('@',{border:1,h:'center'}), sPct=st.xf('0%',{border:1,h:'center'}), sNum=st.xf('#,##0.00',{border:1}), sDate=st.xf('dd/mm/yyyy',{border:1,h:'center'}), sDia=st.xf('0',{border:1,h:'center'});
  var sTotL=st.xf('General',{font:1,fill:3,border:1}), sTotN=st.xf('#,##0.00',{font:1,fill:3,border:1}), sZona=st.xf('General',{font:1,border:1}), sDateB=st.xf('dd/mm/yyyy',{font:1});
  var rows={}, merges=[], cfr=[];
  function put(r,c){ rows[r]=rows[r]||[]; rows[r].push(c); }
  /* Encabezado y cuadro resumen (filas 2 a 7) */
  put(1,cell('E1','Resumen APS · Adecuación, preparación y siembra'+(VISTA?' · CIERRE '+VISTA.anio:''),sTit));
  put(2,cell('E2','Corte',sB)); put(2,cell('F2',fAct(),sDateB)); put(2,cell('H2','Días lucro al',sB)); put(2,cell('I2',hoy,sDateB,VISTA?null:'TODAY()'));
  put(3,cell('E3','ZONA',sHead)); put(3,cell('F3','Area sembrada',sHead)); put(3,cell('G3','En proceso',sHead)); put(3,cell('H3','',sHead)); put(3,cell('I3','Total en proceso',sHead)); put(3,cell('J3','Total real APS',sHead));
  put(4,cell('E4','',sHead)); put(4,cell('F4','',sHead)); put(4,cell('G4','Surcada sin sembrar',sHead)); put(4,cell('H4','Preparación y Nivelación',sHead)); put(4,cell('I4','',sHead)); put(4,cell('J4','',sHead));
  merges.push('E3:E4','F3:F4','G3:H3','I3:I4','J3:J4');
  var R=resumen(list), r0=11;
  ZONAS.forEach(function(z,zi){
    var det=enProceso(list,z), sem=sembradas(list,z), rr=5+zi;
    var nD=Math.max(det.length,1), nS=Math.max(sem.length,1), a=r0+2, totD=a+nD, totS=a+nS;
    /* Detalle E..N (M «Área sembrada» y N «% avance» solo para Siembra en proceso) · Sembradas P..S */
    put(r0,cell('E'+r0,'Detalle Zona '+z,sB)); put(r0,cell('Q'+r0,'Sembradas '+z,sB));
    var hr=r0+1;
    ['Sector','Lote','Suerte Ing.','Area','Labor Actual','','Fecha Corte','Días Lucro','Área sembrada','% avance siembra','Sembrado año anterior'].forEach(function(h,j){ put(hr,cell(L(4+j)+hr,h,sHead)); });
    ['Sector','Lote','Suerte Ing.','Area'].forEach(function(h,j){ put(hr,cell(L(16+j)+hr,h,sHead)); });
    merges.push('I'+hr+':J'+hr);
    det.forEach(function(s,i){ var r=a+i, lu=lucro(s), av=s.labor===SIEMBRA?avance(s):null;
      put(r,cell('E'+r,s.sector,sTxt)); put(r,cell('F'+r,s.lote,sTxtC)); put(r,cell('G'+r,s.suerte||'',sTxtC)); put(r,cell('H'+r,num(s.area),sNum));
      put(r,cell('I'+r,s.labor,sTxt)); put(r,cell('J'+r,'',sTxt)); merges.push('I'+r+':J'+r);
      put(r,cell('K'+r,typeof s.fc==='number'?s.fc:'',sDate)); put(r,typeof s.fc==='number'?cell('L'+r,lu,sDia,'$I$2-K'+r):cell('L'+r,'',sDia));
      put(r,cell('M'+r,av?av.ha:'',sNum)); put(r,av?cell('N'+r,av.ha/num(s.area),sPct,'IF(M'+r+'="","",M'+r+'/H'+r+')'):cell('N'+r,'',sPct)); put(r,cell('O'+r,asAntes(s)||'',sNum)); });
    if(!det.length){ put(a,cell('E'+a,'(sin suertes en proceso)',sTxt)); }
    put(totD,cell('G'+totD,'Total',sTotL)); put(totD,cell('H'+totD,areaDe(det),sTotN,'SUM(H'+a+':H'+(totD-1)+')'));
    sem.forEach(function(s,i){ var r=a+i; put(r,cell('Q'+r,s.sector,sTxt)); put(r,cell('R'+r,s.lote,sTxtC)); put(r,cell('S'+r,s.suerte||'',sTxtC)); put(r,cell('T'+r,haAnio(s),sNum)); });
    put(totS,cell('S'+totS,'Total',sTotL)); put(totS,cell('T'+totS,r2(sem.reduce(function(t,s){return t+haAnio(s);},0)),sTotN,'SUM(T'+a+':T'+(totS-1)+')'));
    if(det.length)cfr.push('L'+a+':L'+(a+det.length-1));
    /* Fila del resumen con fórmulas. Siembra en proceso: lo sembrado (M) suma a Área sembrada y lo que falta a Surcada sin sembrar */
    var x=R[z], dI='I'+a+':I'+(totD-1), dH='H'+a+':H'+(totD-1), dM='M'+a+':M'+(totD-1), sipM='SUMIF('+dI+',"'+SIEMBRA+'",'+dM+')', sipO='SUMIF('+dI+',"'+SIEMBRA+'",O'+a+':O'+(totD-1)+')';
    put(rr,cell('E'+rr,z,sZona)); put(rr,cell('F'+rr,x.sem,sNum,'T'+totS+'+'+sipM+'-'+sipO));
    put(rr,cell('G'+rr,x.sur,sNum,'SUMIF('+dI+',"'+SURCADA+'",'+dH+')+SUMIF('+dI+',"'+SIEMBRA+'",'+dH+')-'+sipM));
    put(rr,cell('H'+rr,x.prep,sNum,'H'+totD+'-G'+rr+'-'+sipM)); put(rr,cell('I'+rr,x.proc,sNum,'G'+rr+'+H'+rr)); put(rr,cell('J'+rr,x.tot,sNum,'F'+rr+'+I'+rr));
    r0=Math.max(totD,totS)+2;
  });
  var T=R.TOTAL;
  put(7,cell('E7','TOTAL ',sTotL)); [['F','sem'],['G','sur'],['H','prep'],['I','proc'],['J','tot']].forEach(function(c){ put(7,cell(c[0]+'7',T[c[1]],sTotN,'SUM('+c[0]+'5:'+c[0]+'6)')); });
  var cf=cfr.length?'<conditionalFormatting sqref="'+cfr.join(' ')+'"><cfRule type="colorScale" priority="1"><colorScale><cfvo type="min"/><cfvo type="percentile" val="50"/><cfvo type="max"/><color rgb="FF63BE7B"/><color rgb="FFFFEB84"/><color rgb="FFF8696B"/></colorScale></cfRule></conditionalFormatting>':'';
  var files=[], ctypes=[], wbSheets=[];
  function addSheet(name,xmlStr,relList){ var i=wbSheets.length+1; wbSheets.push(name); files.push(['xl/worksheets/sheet'+i+'.xml',xmlStr]); ctypes.push(['/xl/worksheets/sheet'+i+'.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml']); if(relList)files.push(['xl/worksheets/_rels/sheet'+i+'.xml.rels',rels(relList)]); }
  addSheet('Resumen APS',sheetXmlM({rows:rows,merges:merges,cf:cf,sel:1,cols:[0,0,0,16.2,16.5,13.8,11,14,12,12,11,10,11,10,12,0,12.8,8,11,9]}));

  /* Área por labor (orden de la secuencia), con fórmulas y gráfico */
  rows={}; var last=0;
  put(1,cell('A1','Área por labor actual (ha)',sTit));
  put(3,cell('A3','Labor actual',sHead)); put(3,cell('B3','Zona Norte',sHead)); put(3,cell('C3','Zona Sur',sHead)); put(3,cell('D3','Total',sHead)); put(3,cell('E3','Suertes',sHead));
  LABORES.forEach(function(l,i){ var r=4+i; last=r;
    var aN=areaLabor(list,l,'Norte'), aS=areaLabor(list,l,'Sur');
    put(r,cell('A'+r,l===SIEMBRA?l+' (por sembrar)':l===SEMBRADA?l+' (incluye lo ya sembrado en proceso)':l,sTxt)); put(r,cell('B'+r,aN,sNum)); put(r,cell('C'+r,aS,sNum)); put(r,cell('D'+r,r2(aN+aS),sNum,'B'+r+'+C'+r));
    put(r,cell('E'+r,list.filter(function(s){return s.labor===l;}).length,sDia)); });
  var tr=last+1; put(tr,cell('A'+tr,'Total',sTotL)); ['B','C','D','E'].forEach(function(c){ put(tr,cell(c+tr,null,sTotN,'SUM('+c+'4:'+c+last+')')); });
  var nCh=1; files.push(['xl/charts/chart1.xml',chartXml({title:'Área por labor actual (ha)',stacked:true,legend:true,labels:false,cat:"'Por labor'!$A$4:$A$"+last,y:'ha',
      series:[{nameRef:"'Por labor'!$B$3",ref:"'Por labor'!$B$4:$B$"+last,color:'#17324D'},{nameRef:"'Por labor'!$C$3",ref:"'Por labor'!$C$4:$C$"+last,color:'#C98A1B'}]})],
    ['xl/drawings/drawing1.xml',drawingXml(6,2,18,24)],['xl/drawings/_rels/drawing1.xml.rels',rels([['chart','../charts/chart1.xml']])]);
  ctypes.push(['/xl/charts/chart1.xml','application/vnd.openxmlformats-officedocument.drawingml.chart+xml'],['/xl/drawings/drawing1.xml','application/vnd.openxmlformats-officedocument.drawing+xml']);
  addSheet('Por labor',sheetXmlM({rows:rows,cols:[30,12,12,12,9],drawing:nCh}),[['drawing','../drawings/drawing1.xml']]);

  /* Historial de cambios */
  rows={}; var hdr=['Fecha','Usuario','Zona','Lote','Suerte','Cambio','Antes','Después'];
  hdr.forEach(function(h,j){put(1,cell(L(j)+'1',h,sHead));});
  ST.log.forEach(function(x,i){ var r=i+2; [(x.t||'').slice(0,16).replace('T',' '),x.u,x.zona,x.lote,x.suerte,x.campo,x.antes,x.despues].forEach(function(v,j){ put(r,cell(L(j)+r,v==null?'':String(v),sTxt)); }); });
  addSheet('Historial',sheetXmlM({rows:rows,cols:[16,16,7,7,11,26,22,22],freeze:1}));

  files.unshift(
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+
      ctypes.map(function(c){return '<Override PartName="'+c[0]+'" ContentType="'+c[1]+'"/>';}).join('')+
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>'],
    ['_rels/.rels',rels([['officeDocument','xl/workbook.xml'],['http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties','docProps/core.xml'],['extended-properties','docProps/app.xml']])],
    ['docProps/core.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Resumen APS</dc:title><dc:creator>CañaLabores</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString().slice(0,19)+'Z</dcterms:created></cp:coreProperties>'],
    ['docProps/app.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>CañaLabores</Application></Properties>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+wbSheets.map(function(s,i){return '<sheet name="'+xe(s)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
    ['xl/_rels/workbook.xml.rels',rels(wbSheets.map(function(s,i){return ['worksheet','worksheets/sheet'+(i+1)+'.xml'];}).concat([['styles','styles.xml'],['sharedStrings','sharedStrings.xml']]))]
  );
  files.push(['xl/styles.xml',st.xml()],['xl/sharedStrings.xml',sstXml()]);
  SST=null;
  return zip(files);
}
function fechaArchivo(){var f=sd(fAct());return ('0'+f.getUTCDate()).slice(-2)+'-'+('0'+(f.getUTCMonth()+1)).slice(-2)+'-'+String(f.getUTCFullYear()).slice(-2);}
var DL=null;
try{ if(window.claude&&typeof window.claude.use==='function') window.claude.use('downloads').then(function(d){DL=d;},function(){}); }catch(e){}
function bajarBlob(b,name){
  if(DL){ return b.arrayBuffer().then(function(buf){ return DL.save({filename:name,data:new Uint8Array(buf)}); }); }
  var url=URL.createObjectURL(b), a=document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},4000); return Promise.resolve();
}
function descargar(){
  var blob, name=nombreBase()+'.xlsx';
  try{ blob=buildXlsx(); }catch(e){ console.error(e); SST=null; toast('No se pudo generar el Excel: '+e.message); return; }
  bajarBlob(blob,name).then(function(){toast('Excel generado: '+name);},function(e){toast(e&&e.code==='declined'?'Descarga cancelada':'No se pudo guardar el Excel');});
}

/* ================= Cierre de año ================= */
/* El Jefe de Zona Norte cierra el año con un botón (desde diciembre; desde el 1-ene la app le recuerda).
   1) Se guarda una foto congelada del informe (suertes, resumen, historial; días lucro al 31-dic).
   2) Se descargan el Excel y la imagen del cierre.
   3) Año nuevo: las sembradas salen del informe; las en proceso siguen igual; en «Siembra en proceso»
      lo ya sembrado queda como del año cerrado (asAnt) y solo suma lo que se siembre después. */
var CERRANDO=false; /* evita un segundo toque mientras se cierra */
/* Un año se cierra UNA sola vez: después del cierre el botón queda bloqueado y solo vuelve en diciembre del año siguiente */
function puedeCerrar(){ var h=todaySerial(); return puede('cerrar_anio')&&!VISTA&&!CERRANDO&&!cierreDe(ST.anio)&&(anioDe(h)>ST.anio||(anioDe(h)===ST.anio&&sd(h).getUTCMonth()===11)); }
function ultimoCierreHTML(){ if(!puede('cerrar_anio')||VISTA||!ST.cierres.length)return ''; var c=ST.cierres[ST.cierres.length-1];
  return '<button class="aps-btn lt big" disabled aria-disabled="true">Año '+c.anio+' cerrado</button><p class="aps-note">Cerrado el '+fdate(c.cerrado)+' por '+esc(c.u)+'. El cierre de '+ST.anio+' se habilita en diciembre de '+ST.anio+'. Consulte el cierre en «Años anteriores».</p>'; }
function cierrePendiente(){ return puede('cerrar_anio')&&!VISTA&&anioDe(todaySerial())>ST.anio; }
function datosCierre(){ var sem=ST.suertes.filter(function(s){return s.labor===SEMBRADA;}), pro=ST.suertes.filter(function(s){return s.labor!==SEMBRADA;}), sip=pro.filter(function(s){return s.labor===SIEMBRA;});
  return {anio:ST.anio, ref:Math.min(todaySerial(),serialDe(ST.anio,12,31)), sem:sem, haSem:r2(sem.reduce(function(t,s){return t+haAnio(s);},0)), pro:pro, sip:sip, haSip:r2(sip.reduce(function(t,s){return t+haSembradas(s);},0))}; }
function cerrarAnio(){
  if(!puedeCerrar())return; CERRANDO=true;
  var anio=ST.anio, hoy=todaySerial(), d=datosCierre();
  var c={anio:anio,ref:d.ref,cerrado:hoy,t:new Date().toISOString(),u:usuario(),maestro:ST.maestro.nombre||'',
    act:JSON.parse(JSON.stringify(ST.act)),suertes:JSON.parse(JSON.stringify(ST.suertes)),log:ST.log.slice()};
  c.resumen=conCierre(c,function(){return resumen(ST.suertes);});
  var xb=null; try{ xb=conCierre(c,buildXlsx); }catch(e){ console.error(e); SST=null; }
  var ip=conCierre(c,function(){return imgBlob();});
  ST.cierres.push(c);
  ST.suertes=ST.suertes.filter(function(s){return s.labor!==SEMBRADA;});
  ST.suertes.forEach(function(s){ if(s.labor===SIEMBRA)s.asAnt=r2(asTot(s)); });
  ST.anio=anio+1;
  ST.logDesde=new Date().toISOString(); /* el historial del año nuevo arranca aquí (en la base queda todo) */
  ST.log=[{lote:'—',suerte:'',zona:'',campo:'Cierre del año '+anio,antes:'',despues:d.sem.length+' sembradas ('+nf(d.haSem,2)+' ha) pasan al cierre; '+ST.suertes.length+' suertes siguen en '+(anio+1),u:usuario(),t:new Date().toISOString()}];
  ST.act={d:hoy,u:usuario(),t:new Date().toISOString(),que:'Cierre del año '+anio};
  CERRANDO=false;
  save(); U.modal=null; U.cierre=null; U.tab='resumen'; U.zona=''; U.q=''; render();
  var nm='Resumen APS cierre '+anio;
  (xb?bajarBlob(xb,nm+'.xlsx'):Promise.resolve()).then(function(){return ip;}).then(function(b){return bajarBlob(b,nm+'.png');})
    .then(function(){ toast('Año '+anio+' cerrado. Se guardaron el Excel y la imagen del cierre; consúltelo en «Años anteriores».'); },
          function(){ toast('Año '+anio+' cerrado. Descargue el Excel y la imagen desde «Años anteriores».'); });
}
function htmlConfirmaCierre(){ var d=datosCierre(), h=todaySerial();
  return '<div class="aps-mc"><h2>Cerrar el año '+d.anio+'</h2><ul class="aps-cl">'+
    '<li>Se guarda una <b>foto congelada</b> del informe al <b>'+fdate(d.ref)+'</b> (días lucro a esa fecha). No se puede modificar; se consulta en «Años anteriores».</li>'+
    '<li>Salen del informe y quedan en el cierre: <b>'+d.sem.length+' sembradas · '+nf(d.haSem,2)+' ha</b>. El área sembrada de '+(d.anio+1)+' arranca en 0.</li>'+
    '<li>Pasan a '+(d.anio+1)+' tal como están: <b>'+d.pro.length+' suertes en proceso</b> (labor, fecha de corte y días lucro).</li>'+
    (d.sip.length?'<li>'+d.sip.length+' en «Siembra en proceso»: las <b>'+nf(d.haSip,2)+' ha</b> ya sembradas cuentan para '+d.anio+'; en '+(d.anio+1)+' solo suma lo que se siembre después.</li>':'')+
    '<li>Se descargan el <b>Excel</b> y la <b>imagen</b> del cierre, para guardarlos fuera de la app.</li></ul>'+
    (anioDe(h)===d.anio?'<p class="aps-warn">Todavía es '+d.anio+': si cierra hoy, lo que se siembre de aquí al 31 de diciembre contará para '+(d.anio+1)+'.</p>':'')+
    '<div class="aps-row"><button class="aps-btn lt" data-n="cancelar">Cancelar</button><button class="aps-btn lt pri" data-n="okCierre" style="flex:1">Cerrar año '+d.anio+'</button></div></div>'; }

/* Avance de siembra: hectáreas sembradas EN CADA MES (no acumulado, decidido 6-dic-2026). Las tarjetas comparan el total con el año anterior A LA MISMA FECHA (mismo día y mes).
   Sembradas: por su fecha de siembra. Lo sembrado de «Siembra en proceso» (sin fecha) va al mes de la fecha de referencia. */
function curvaSiembra(suertes,anio,ref,corte){ var m=[0,0,0,0,0,0,0,0,0,0,0,0], al=0, n=0;
  suertes.forEach(function(s){ var ha=haSembradas(s); if(!ha)return; var f=(s.labor===SEMBRADA&&typeof s.fs==='number'&&anioDe(s.fs)===anio)?s.fs:ref;
    if(anioDe(f)===anio)m[sd(f).getUTCMonth()]+=ha; else if(anioDe(f)>anio)m[11]+=ha; if(f<=corte){ al+=ha; if(s.labor===SEMBRADA)n++; } });
  return {mes:m.map(r2),tot:r2(m.reduce(function(t,v){return t+v;},0)),al:r2(al),n:n}; }
function comparaSiembra(list){
  var anio=VISTA?VISTA.anio:ST.anio, ref=hoyRef(), a=curvaSiembra(list,anio,ref,ref), p=cierreDe(anio-1), r={anio:anio,ref:ref,act:a,ant:null};
  /* mes hasta donde va el año en curso (el año en consulta o ya terminado: los 12 meses) */
  r.hasta=anioDe(ref)>anio?11:anioDe(ref)<anio?-1:sd(ref).getUTCMonth();
  if(p){ var dr=sd(ref), mm=dr.getUTCMonth()+1, dd=Math.min(dr.getUTCDate(),mm===2?28:31), corte=anioDe(ref)>anio?p.ref:Math.min(p.ref,serialDe(anio-1,mm,dd));
    r.corte=corte; r.ant=curvaSiembra(p.suertes.filter(enAlcance),anio-1,p.ref,corte); }
  return r; }
function vAvanceSiembra(list){ var c=comparaSiembra(list), a=c.act, p=c.ant, mx=1;
  var nm=Math.max(c.hasta,0)+1; /* meses que se muestran: hasta el mes actual (o los 12 si el año ya terminó) */
  a.mes.forEach(function(v,i){ if(i<nm&&v>mx)mx=v; }); if(p)p.mes.forEach(function(v,i){ if(i<nm&&v>mx)mx=v; });
  var h='<section class="aps-box"><h2>Avance de siembra '+c.anio+' <small>hectáreas sembradas en cada mes, según la fecha de siembra'+(p?' · comparado con '+(c.anio-1)+'':'')+'</small></h2>';
  if(p){ var dif=r2(a.al-p.al), pc=p.al>0?Math.round(dif/p.al*100):null, up=dif>=0;
    h+='<div class="aps-cmp"><div><span>'+c.anio+' al '+fdate(c.ref)+'</span><b>'+nf(a.al,2)+' ha</b><small>'+a.n+(a.n===1?' suerte sembrada':' suertes sembradas')+'</small></div>'+
      '<div><span>'+(c.anio-1)+' al '+fdate(c.corte)+'</span><b>'+nf(p.al,2)+' ha</b><small>'+p.n+(p.n===1?' suerte sembrada':' suertes sembradas')+'</small></div>'+
      '<div class="'+(up?'up':'dn')+'"><span>Diferencia</span><b>'+(up?'+':'')+nf(dif,2)+' ha</b><small>'+(pc==null?'—':(up?'+':'')+pc+'% frente a '+(c.anio-1))+'</small></div></div>'; }
  h+='<div class="aps-cv" style="grid-template-columns:repeat('+nm+',minmax(0,1fr))" role="img" aria-label="Hectáreas sembradas por mes">'+MES3.slice(0,nm).map(function(m,i){ var va=i<=c.hasta?a.mes[i]:null, vp=p?p.mes[i]:null;
      var top=Math.max(va||0,vp||0)||1;
      return '<div class="cm"><div class="bb"><b>'+(va!=null?(va>0?nf(va,va<10?1:0):'0'):'')+'</b><div class="par" style="height:'+(Math.max(va||0,vp||0)/mx*100)+'%">'+(p?'<i class="ant" style="height:'+(vp/top*100)+'%" title="'+(c.anio-1)+' · '+m+': '+nf(vp,2)+' ha"></i>':'')+
        (va!=null?'<i class="act" style="height:'+(va/top*100)+'%" title="'+c.anio+' · '+m+': '+nf(va,2)+' ha"></i>':'')+'</div></div>'+
        '<span>'+m+'</span></div>'; }).join('')+'</div>'+
    (p?'<div class="ley"><span><i style="background:#6E9A40"></i>'+c.anio+'</span>'+'<span><i style="background:#B9C2BA"></i>'+(c.anio-1)+'</span></div>':'');
  if(p&&nm<12)h+='<p class="aps-note">El año '+(c.anio-1)+' cerró con '+nf(p.tot,2)+' ha sembradas.'+(c.hasta>=0&&c.hasta<11?' El mes de '+MES3[c.hasta]+' de '+c.anio+' va hasta el '+sd(c.ref).getUTCDate()+'.':'')+'</p>';
  if(!p)h+='<p class="aps-note">Cuando cierre el año '+c.anio+', aquí verá '+(c.anio+1)+' contra '+c.anio+' mes a mes y el total a la misma fecha. Total '+c.anio+': '+nf(a.tot,2)+' ha.</p>';
  return h+'</section>'; }
function vAnios(){
  if(!ST.cierres.length)return '<section class="aps-box"><h2>Años anteriores</h2><p class="aps-empty">Todavía no hay años cerrados. El cierre se hace con «Más → Cerrar año» a fin de año.</p></section>';
  return '<section class="aps-box"><h2>Años anteriores <small>foto congelada de cada cierre · solo consulta</small></h2><div class="aps-anios">'+
    ST.cierres.slice().sort(function(x,y){return y.anio-x.anio;}).map(function(c){ var T=c.resumen.TOTAL;
      return '<div class="aps-anio"><h3>Cierre '+c.anio+'</h3><p>Foto al '+fdate(c.ref)+' · cerrado el '+fdate(c.cerrado)+' por '+esc(c.u)+'</p>'+
        '<div class="kp"><span>Total APS<b>'+nf(T.tot,2)+' ha</b></span><span>Sembrada<b>'+nf(T.sem,2)+' ha</b><small>'+T.nsem+(T.nsem===1?' suerte':' suertes')+'</small></span><span>En proceso<b>'+nf(T.proc,2)+' ha</b><small>'+T.n+(T.n===1?' suerte':' suertes')+'</small></span></div>'+
        '<button class="aps-btn lt pri" data-a="verCierre" data-y="'+c.anio+'">Ver el cierre '+c.anio+'</button></div>'; }).join('')+'</div>'+
    '<p class="aps-note">Al abrir un cierre, toda la app (resumen, detalle, sembradas, Excel e imagen) muestra ese año tal como quedó. Los datos quedan en este equipo; guarde también el Excel del cierre.</p></section>'; }

/* ================= Imagen para WhatsApp (una sola imagen) ================= */
var LABW=176; /* ancho máximo del texto de la labor en la imagen */
var X={su:72,sec:146,ar:300,lab:310,co:494}; /* columnas del detalle en la imagen (Lote, Suerte Ing., Sector, Área, Labor, Corte) */
function imagenCanvas(){
  var list=visibles(), R=resumen(list), W=620, S=2, pad=18, rowH=26;
  var esc_=escalaLucro(enProceso(list).map(lucro));
  var blocks=ZONAS.map(function(z){return {z:z,det:enProceso(list,z),sem:sembradas(list,z)};});
  var H=84+16+360; blocks.forEach(function(b){ H+=34+22+Math.max(b.det.length,1)*rowH+16+22+Math.ceil(Math.max(b.sem.length,1)/2)*21+44; }); H+=30;
  var cv=document.createElement('canvas'); cv.width=W*S; cv.height=H*S; var c=cv.getContext('2d'); c.scale(S,S);
  var F='"Atkinson Hyperlegible", "Segoe UI", Arial, sans-serif', FH='"Barlow Semi Condensed", "Arial Narrow", Arial, sans-serif';
  c.fillStyle='#fff'; c.fillRect(0,0,W,H);
  c.fillStyle='#17324D'; c.fillRect(0,0,W,84); c.fillStyle='#fff'; c.font='700 22px '+FH; c.fillText(VISTA?'Resumen APS · cierre '+VISTA.anio:'Resumen APS '+ST.anio+' · actualizado '+fdmy(fAct()),pad,30);
  c.font='13px '+F; c.globalAlpha=.85; c.fillText('Adecuación, preparación y siembra · Zona Norte y Zona Sur',pad,50); c.globalAlpha=1;
  c.font='700 13px '+F; c.fillStyle='#FFE08A'; c.fillText(VISTA?'Foto del cierre: días lucro calculados al '+fdmy(VISTA.ref):'Días lucro calculados al '+fdmy(todaySerial())+' (fecha de generación de la imagen)',pad,72);
  /* ---- Resumen del informe (tarjeta destacada): 3 cifras clave, barra de composición y tabla por zona ---- */
  var T=R.TOTAL, pc=function(v){return T.tot>0?Math.round(v/T.tot*100):0;};
  var CS='#1E7F3C', CU='#C98A1B', CP='#6E8BA8', NV='#17324D';
  function rr(x,yy,w,h,r){ c.beginPath(); c.moveTo(x+r,yy); c.arcTo(x+w,yy,x+w,yy+h,r); c.arcTo(x+w,yy+h,x,yy+h,r); c.arcTo(x,yy+h,x,yy,r); c.arcTo(x,yy,x+w,yy,r); c.closePath(); }
  var ip=14, th=78, bh=12, tRow=28, CH=(ip+12)+12+th+20+bh+20+28+8+tRow*2+4+tRow+ip;
  var cmpI=comparaSiembra(list), lnC=cmpI.ant?24:0; CH+=lnC; /* línea de comparación con el año anterior a la misma fecha */
  var y0=84+16, L=pad+ip, Rr=W-pad-ip;
  rr(pad,y0,W-2*pad,CH,12); c.fillStyle='#F5F7FA'; c.fill(); c.strokeStyle='#DCE3EA'; c.lineWidth=1; c.stroke();
  var yy=y0+ip+12;
  c.textAlign='left'; c.font='700 12px '+F; c.fillStyle='#5B6B7C'; c.fillText('RESUMEN DEL INFORME',L,yy);
  c.textAlign='right'; c.font='12px '+F; c.fillText((T.n+T.nsem)+' suertes · Zona Norte y Zona Sur',Rr,yy); c.textAlign='left';
  /* tarjetas */
  var ty=yy+12, gap=10, tw=(Rr-L-2*gap)/3;
  [['TOTAL APS',T.tot,'Norte '+nf(R.Norte.tot,2)+' · Sur '+nf(R.Sur.tot,2),NV,'#fff',true],
   ['ÁREA SEMBRADA',T.sem,pc(T.sem)+'% del total · '+T.nsem+(T.nsem===1?' suerte':' suertes')+'','#E7F3EA',CS,false],
   ['EN PROCESO',T.proc,pc(T.proc)+'% del total · '+T.n+(T.n===1?' suerte':' suertes')+'','#FBF0DC',CU,false]].forEach(function(k,i){
    var x=L+i*(tw+gap), dk=k[5]; rr(x,ty,tw,th,10); c.fillStyle=k[3]; c.fill();
    if(!dk){ c.save(); rr(x,ty,tw,th,10); c.clip(); c.fillStyle=k[4]; c.fillRect(x,ty,5,th); c.restore(); }
    var tx=x+14;
    c.font='700 11px '+F; c.fillStyle=dk?'rgba(255,255,255,.78)':k[4]; c.fillText(k[0],tx,ty+20);
    c.font='700 30px '+FH; c.fillStyle=dk?'#fff':'#15201A'; var v=nf(k[1],2); c.fillText(v,tx,ty+51); var vw=c.measureText(v).width;
    c.font='600 14px '+F; c.fillStyle=dk?'rgba(255,255,255,.85)':'#4A574E'; c.fillText(' ha',tx+vw,ty+51);
    c.font='11.5px '+F; c.fillStyle=dk?'rgba(255,255,255,.85)':'#4A574E'; c.fillText(k[2],tx,ty+69); });
  /* barra de composición del total */
  var by=ty+th+20, bw=Rr-L, bx=L;
  c.save(); rr(L,by,bw,bh,6); c.clip(); c.fillStyle='#E3E8EE'; c.fillRect(L,by,bw,bh);
  [[T.sem,CS],[T.sur,CU],[T.prep,CP]].forEach(function(k){ var w=T.tot>0?k[0]/T.tot*bw:0; c.fillStyle=k[1]; c.fillRect(bx,by,w,bh); bx+=w; }); c.restore();
  var ly=by+bh+20, lx=L;
  [['Sembrada',T.sem,CS],['Surcada sin sembrar',T.sur,CU],['Preparación y nivelación',T.prep,CP]].forEach(function(k){
    c.fillStyle=k[2]; c.beginPath(); c.arc(lx+5,ly-4,5,0,Math.PI*2); c.fill();
    c.fillStyle='#15201A'; c.font='12px '+F; var t1=k[0]+' '; c.fillText(t1,lx+14,ly); var w1=c.measureText(t1).width;
    c.font='700 12px '+F; var t2=pc(k[1])+'%'; c.fillText(t2,lx+14+w1,ly); lx+=14+w1+c.measureText(t2).width+22; });
  if(lnC){ var dfc=r2(cmpI.act.al-cmpI.ant.al), lc=ly+24; c.font='700 12.5px '+F; c.fillStyle='#15201A'; var tc='Siembra acumulada '+cmpI.anio+': '+nf(cmpI.act.al,2)+' ha · '+(cmpI.anio-1)+' a la misma fecha: '+nf(cmpI.ant.al,2)+' ha '; c.fillText(tc,L,lc);
    c.fillStyle=dfc>=0?CS:'#B3261E'; c.fillText('('+(dfc>=0?'+':'')+nf(dfc,2)+' ha)',L+c.measureText(tc).width,lc); ly+=lnC; }
  /* tabla por zona */
  var hy=ly+28, cols=[['Zona',L,'l'],['Sembrada',L+190,'r'],['Surcada',L+285,'r'],['Prep. y niv.',L+380,'r'],['En proceso',L+470,'r'],['Total APS',Rr,'r']];
  c.font='700 11.5px '+F;
  cols.forEach(function(k,j){ c.textAlign=k[2]==='r'?'right':'left'; c.fillStyle='#5B6B7C'; c.fillText(k[0],k[1],hy);
    var dc=[null,CS,CU,CP][j]; if(dc){ var w=c.measureText(k[0]).width; c.fillStyle=dc; c.fillRect(k[1]-w,hy+5,w,2.5); } });
  var ry=hy+8;
  ZONAS.concat(['TOTAL']).forEach(function(z,i){ var x=R[z], tot=z==='TOTAL';
    if(tot){ ry+=4; rr(L-8,ry,Rr-L+16,tRow,8); c.fillStyle=NV; c.fill(); }
    else if(i>0){ c.fillStyle='#DCE3EA'; c.fillRect(L,ry,Rr-L,1); }
    var yb=ry+19;
    [tot?'Total':'Zona '+z,nf(x.sem,2),nf(x.sur,2),nf(x.prep,2),nf(x.proc,2),nf(x.tot,2)].forEach(function(v,j){
      c.textAlign=cols[j][2]==='r'?'right':'left'; c.fillStyle=tot?'#fff':'#15201A'; c.font=(tot||j===0||j===5?'700 ':'')+'15px '+F; c.fillText(v,cols[j][1],yb); });
    ry+=tRow; });
  c.textAlign='left'; var y=y0+CH+16;
  blocks.forEach(function(b){
    y+=14; c.fillStyle='#17324D'; c.font='700 18px '+FH; c.fillText('Zona '+b.z+' · en proceso ('+nf(areaDe(b.det),2)+' ha) — más días lucro primero',pad,y); y+=20;
    c.font='700 11.5px '+F; c.fillStyle='#6F7B72'; [['Lote',pad],['Suerte Ing.',X.su],['Sector',X.sec],['Área',X.ar],['Labor actual',X.lab],['Corte',X.co],['Días lucro',W-pad]].forEach(function(k){c.textAlign=k[0]==='Área'||k[0]==='Días lucro'?'right':'left'; c.fillText(k[0],k[1],y);}); c.textAlign='left';
    if(!b.det.length){ y+=rowH; c.font='14px '+F; c.fillStyle='#6F7B72'; c.fillText('Sin suertes en proceso',pad,y); }
    b.det.forEach(function(s,i){ y+=rowH; var lu=lucro(s);
      if(i%2){c.fillStyle='#F6F8F5';c.fillRect(pad-6,y-18,W-2*pad+12,rowH);}
      c.fillStyle='#15201A'; c.font='700 14px '+F; c.fillText(s.lote,pad,y); c.font='13px '+F; c.fillText(String(s.suerte||'—'),X.su,y); var se=String(s.sector||''); while(c.measureText(se).width>X.ar-X.sec-44&&se.length>3)se=se.slice(0,-2)+'…'; c.fillText(se,X.sec,y);
      c.textAlign='right'; c.fillText(nf(num(s.area),2),X.ar,y); c.textAlign='left';
      c.font=(s.labor===SURCADA||s.labor===SIEMBRA?'700 ':'')+'13px '+F; var lt=s.labor; if(s.labor===SIEMBRA){ var av=avance(s); lt='Siembra '+(av?nf(av.ha,2)+' ha · '+av.pct+'%':'(sin área)'); } while(c.measureText(lt).width>LABW&&lt.length>4)lt=lt.slice(0,-2)+'…'; c.fillText(lt,X.lab,y);
      c.font='12.5px '+F; c.fillStyle='#4A574E'; c.fillText(typeof s.fc==='number'?fdmy(s.fc).slice(0,6)+fdmy(s.fc).slice(8):'—',X.co,y);
      if(lu!=null){ c.fillStyle=esc_(lu); c.fillRect(W-pad-44,y-16,44,21); c.fillStyle='#15201A'; c.font='700 14px '+F; c.textAlign='center'; c.fillText(String(lu),W-pad-22,y); c.textAlign='left'; } });
    y+=16+16; c.fillStyle='#1E7F3C'; c.font='700 15px '+FH; c.fillText('Sembradas Zona '+b.z+': '+b.sem.length+' suertes · '+nf(areaDe(b.sem),2)+' ha — más reciente primero',pad,y); y+=6;
    c.font='12.5px '+F; c.fillStyle='#4A574E';
    if(!b.sem.length){ y+=20; c.fillText('Ninguna',pad,y); }
    /* Sembradas en tabla a dos columnas (23-dic-2026): se lee la columna izquierda completa y luego la derecha */
    if(b.sem.length){ var gs=24, ws=(W-2*pad-gs)/2, xs=[pad,pad+ws+gs]; y+=18; c.font='700 11px '+F; c.fillStyle='#6F7B72';
      xs.slice(0,b.sem.length>1?2:1).forEach(function(x){ c.textAlign='left'; c.fillText('Lote',x,y); c.fillText('Suerte Ing.',x+38,y); c.fillText('Sector',x+103,y); c.textAlign='right'; c.fillText('Área',x+214,y); c.fillText('Siembra',x+ws,y); }); c.textAlign='left'; y+=4;
      for(var i=0,mitad=Math.ceil(b.sem.length/2);i<mitad;i++){ y+=21; [b.sem[i],b.sem[i+mitad]].forEach(function(s,j){ if(!s)return; var x=xs[j];
        if(i%2===0){ c.fillStyle='#F2F8F3'; c.fillRect(x-5,y-15,ws+10,21); }
        c.fillStyle='#15201A'; c.font='700 13px '+F; c.fillText(s.lote,x,y); c.font='12px '+F; c.fillText(String(s.suerte||'—'),x+38,y);
        var se=String(s.sector||''); while(c.measureText(se).width>80&&se.length>3)se=se.slice(0,-2)+'…'; c.fillText(se,x+103,y);
        c.textAlign='right'; c.fillText(nf(num(s.area),2),x+214,y); c.fillStyle='#4A574E'; c.fillText(typeof s.fs==='number'?fdmy(s.fs).slice(0,6)+fdmy(s.fs).slice(8):'—',x+ws,y); c.textAlign='left'; }); } }
    y+=18; });
  y+=10; c.fillStyle='#6F7B72'; c.font='11.5px '+F; c.fillText('Días lucro = días desde el corte. Verde: menos días · rojo: más días (sembrar primero).',pad,y);
  var Hf=Math.min(H,Math.ceil(y+16)), out=document.createElement('canvas'); out.width=W*S; out.height=Hf*S; out.getContext('2d').drawImage(cv,0,0); return out;
}
function nombreBase(){ var c=VISTA||(U.cierre!=null?cierreDe(U.cierre):null); return c?'Resumen APS cierre '+c.anio:'Resumen APS '+fechaArchivo(); }
function nombreImg(){return nombreBase()+'.png';}
function imgBlob(){ return new Promise(function(ok){ imagenCanvas().toBlob(function(b){ok(b);},'image/png'); }); }
/* Compartir usa la imagen YA generada (sin esperar): el celular solo deja compartir justo al tocar el botón.
   En computador el navegador no comparte archivos: se copia la imagen para pegarla en WhatsApp (Cmd+V / Ctrl+V). */
function puedeCompartir(){ try{ return !!(navigator.canShare&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]})); }catch(e){ return false; } }
function compartirImg(){ var b=U.modal&&U.modal.blob; if(!b){ toast('Vuelva a generar la imagen'); return; }
  var f=new File([b],nombreImg(),{type:'image/png'});
  if(puedeCompartir()) return navigator.share({files:[f],title:'Resumen APS'}).catch(function(e){ if(e&&e.name==='AbortError')return; toast('No se pudo compartir: '+(e&&e.message||e)); });
  if(navigator.clipboard&&window.ClipboardItem) return navigator.clipboard.write([new ClipboardItem({'image/png':b})]).then(function(){ toast('Imagen copiada. Abra el chat en WhatsApp y pegue (Cmd+V o Ctrl+V)'); },
    function(){ bajarBlob(b,nombreImg()).then(function(){ toast('No se pudo copiar; la imagen quedó guardada: '+nombreImg()); }); });
  return bajarBlob(b,nombreImg()).then(function(){ toast('Este equipo no comparte directo; la imagen quedó guardada: '+nombreImg()); }); }
function descargarImg(){ (U.modal&&U.modal.blob?Promise.resolve(U.modal.blob):conCierre(cierreDe(U.cierre),imgBlob)).then(function(b){ return bajarBlob(b,nombreImg()); }).then(function(){toast('Imagen guardada: '+nombreImg());},function(){toast('No se pudo guardar la imagen');}); }

/* ================= PDF del informe (A4 vertical, texto nítido, sin internet) =================
   Escritor de PDF propio con las fuentes estándar Helvetica / Helvetica-Bold (WinAnsi: tildes y ñ).
   Página 1: resumen (cifras, composición, tabla por zona, avance de siembra por mes).
   Luego, por zona: detalle en proceso (todas las columnas, sin recortar textos) y lista de sembradas. */
var HV_R=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
  667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,
  556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
var HV_B=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,
  722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,
  556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
var PDF_ESP={'—':[0x97,1000],'–':[0x96,556],'•':[0x95,350],'…':[0x85,1000],'‘':[0x91,222],'’':[0x92,222],'“':[0x93,333],'”':[0x94,333],'€':[0x80,556]};
var PDF_L1={183:278,176:400,186:365,170:370,171:556,187:556,191:611,161:333,215:584,177:584,160:278};
function pdfCh(ch,b){ var e=PDF_ESP[ch]; if(e)return e; var k=ch.charCodeAt(0);
  if(k>=32&&k<127)return [k,(b?HV_B:HV_R)[k-32]];
  if(k>=160&&k<256){ var base=ch.normalize('NFD').charAt(0), bk=base.charCodeAt(0);
    return [k,PDF_L1[k]||(bk>=32&&bk<127&&base!==ch?(b?HV_B:HV_R)[bk-32]:556)]; }
  return [63,(b?HV_B:HV_R)[63-32]]; }
function pdfAncho(s,sz,b){ var w=0; for(var i=0;i<s.length;i++)w+=pdfCh(s.charAt(i),b)[1]; return w*sz/1000; }
function pdfHex(s){ var h=''; for(var i=0;i<s.length;i++){ var k=pdfCh(s.charAt(i),false)[0]; h+=(k<16?'0':'')+k.toString(16); } return '<'+h+'>'; }
function pdfRGB(c){ var m; if(!c)return null;
  if((m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c)))return [parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)];
  if((m=/rgb\((\d+),\s*(\d+),\s*(\d+)/.exec(c)))return [+m[1],+m[2],+m[3]]; return null; }
function pdfCol(c,op){ var v=pdfRGB(c); return v?v.map(function(x){return (x/255).toFixed(3);}).join(' ')+' '+op:''; }
function pdfPartir(s,sz,b,mw){ s=String(s==null?'':s); var out=[], cur='';
  s.split(/\s+/).forEach(function(w){ if(!w)return; var t=cur?cur+' '+w:w;
    if(pdfAncho(t,sz,b)<=mw){ cur=t; return; } if(cur)out.push(cur); cur=w;
    while(pdfAncho(cur,sz,b)>mw&&cur.length>1){ var n=cur.length; while(n>1&&pdfAncho(cur.slice(0,n),sz,b)>mw)n--; out.push(cur.slice(0,n)); cur=cur.slice(n); } });
  if(cur||!out.length)out.push(cur); return out; }
function PdfDoc(){ this.W=595.28; this.H=841.89; this.pags=[]; this.o=null; }
PdfDoc.prototype={
  pagina:function(){ this.o=[]; this.pags.push(this.o); },
  y_:function(y){ return (this.H-y).toFixed(2); },
  rect:function(x,y,w,h,f,s,lw){ this.o.push((f?pdfCol(f,'rg')+' ':'')+(s?pdfCol(s,'RG')+' '+(lw||.5)+' w ':'')+x.toFixed(2)+' '+(this.H-y-h).toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re '+(f&&s?'B':f?'f':'S')); },
  rrect:function(x,y,w,h,r,f,s,lw){ var k=.5523*r, Y=this.H-y-h, p=function(a,b){return a.toFixed(2)+' '+b.toFixed(2);};
    this.o.push((f?pdfCol(f,'rg')+' ':'')+(s?pdfCol(s,'RG')+' '+(lw||.5)+' w ':'')+p(x+r,Y)+' m '+p(x+w-r,Y)+' l '+p(x+w-r+k,Y)+' '+p(x+w,Y+r-k)+' '+p(x+w,Y+r)+' c '+
      p(x+w,Y+h-r)+' l '+p(x+w,Y+h-r+k)+' '+p(x+w-r+k,Y+h)+' '+p(x+w-r,Y+h)+' c '+p(x+r,Y+h)+' l '+p(x+r-k,Y+h)+' '+p(x,Y+h-r+k)+' '+p(x,Y+h-r)+' c '+
      p(x,Y+r)+' l '+p(x,Y+r-k)+' '+p(x+r-k,Y)+' '+p(x+r,Y)+' c h '+(f&&s?'B':f?'f':'S')); },
  linea:function(x1,y1,x2,y2,c,lw){ this.o.push(pdfCol(c||'#000','RG')+' '+(lw||.5)+' w '+x1.toFixed(2)+' '+this.y_(y1)+' m '+x2.toFixed(2)+' '+this.y_(y2)+' l S'); },
  circulo:function(x,y,r,f){ var k=.5523*r, Y=this.H-y, p=function(a,b){return a.toFixed(2)+' '+b.toFixed(2);};
    this.o.push(pdfCol(f,'rg')+' '+p(x+r,Y)+' m '+p(x+r,Y+k)+' '+p(x+k,Y+r)+' '+p(x,Y+r)+' c '+p(x-k,Y+r)+' '+p(x-r,Y+k)+' '+p(x-r,Y)+' c '+p(x-r,Y-k)+' '+p(x-k,Y-r)+' '+p(x,Y-r)+' c '+p(x+k,Y-r)+' '+p(x+r,Y-k)+' '+p(x+r,Y)+' c f'); },
  /* texto: y = línea base; al = 'l' | 'r' | 'c' */
  texto:function(x,y,s,sz,b,c,al){ s=String(s==null?'':s); if(!s)return 0; var w=pdfAncho(s,sz,b), xx=al==='r'?x-w:al==='c'?x-w/2:x;
    this.o.push('BT /'+(b?'F2':'F1')+' '+sz+' Tf '+pdfCol(c||'#15201A','rg')+' '+xx.toFixed(2)+' '+this.y_(y)+' Td '+pdfHex(s)+' Tj ET'); return w; },
  blob:function(titulo){ var obj=[], n=this.pags.length;
    obj.push('<< /Type /Catalog /Pages 2 0 R >>');
    obj.push('<< /Type /Pages /Count '+n+' /Kids ['+this.pags.map(function(p,i){return (5+i*2)+' 0 R';}).join(' ')+'] >>');
    obj.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    var self=this;
    this.pags.forEach(function(p,i){ var st=p.join('\n');
      obj.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+self.W+' '+self.H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>');
      obj.push('<< /Length '+st.length+' >>\nstream\n'+st+'\nendstream'); });
    obj.push('<< /Title '+pdfHex(titulo)+' /Producer (CanaLabores) /Creator (Resumen APS) >>');
    var s='%PDF-1.4\n%âãÏÓ\n', off=[];
    obj.forEach(function(o,i){ off.push(s.length); s+=(i+1)+' 0 obj\n'+o+'\nendobj\n'; });
    var xr=s.length; s+='xref\n0 '+(obj.length+1)+'\n0000000000 65535 f \n'+off.map(function(o){return ('000000000'+o).slice(-10)+' 00000 n \n';}).join('');
    s+='trailer\n<< /Size '+(obj.length+1)+' /Root 1 0 R /Info '+obj.length+' 0 R >>\nstartxref\n'+xr+'\n%%EOF\n';
    var u=new Uint8Array(s.length); for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;
    return new Blob([u],{type:'application/pdf'}); }
};
function pdfInforme(){
  var list=visibles(), R=resumen(list), T=R.TOTAL, P=new PdfDoc(), M=36, CW=P.W-2*M, LIM=P.H-M-22, y=0;
  var CS='#1E7F3C', CU='#C98A1B', CP='#6E8BA8', NV='#17324D', GR='#5B6B7C', TX='#15201A';
  var pc=function(v){return T.tot>0?Math.round(v/T.tot*100):0;};
  var titulo=VISTA?'Resumen APS · cierre '+VISTA.anio:'Resumen APS '+ST.anio+' · actualizado '+fdmy(fAct());
  var refL=VISTA?'Foto del cierre: días lucro calculados al '+fdmy(VISTA.ref):'Días lucro calculados al '+fdmy(todaySerial())+' (fecha de generación del PDF)';
  var esc_=escalaLucro(enProceso(list).map(lucro));
  function nueva(){ P.pagina(); P.texto(M,M-6,titulo,9,true,NV); P.texto(M+CW,M-6,refL,7.5,false,GR,'r'); P.linea(M,M,M+CW,M,'#C9D3DD',.6); y=M+14; }
  function necesita(h){ if(y+h>LIM){ nueva(); return true; } return false; }
  /* ---------- Página 1: encabezado ---------- */
  P.pagina(); P.rect(0,0,P.W,84,NV);
  P.texto(M,34,titulo,19,true,'#FFFFFF');
  P.texto(M,52,'Adecuación, preparación y siembra · Zona Norte y Zona Sur · '+(T.n+T.nsem)+' suertes',10,false,'#D5DEE8');
  P.texto(M,71,refL,9.5,true,'#FFE08A');
  y=102;
  /* ---------- cifras clave ---------- */
  var gap=10, tw=(CW-2*gap)/3, th=64;
  [['TOTAL APS',T.tot,'Norte '+nf(R.Norte.tot,2)+' · Sur '+nf(R.Sur.tot,2),NV,'#FFFFFF',true],
   ['ÁREA SEMBRADA',T.sem,pc(T.sem)+'% del total · '+T.nsem+(T.nsem===1?' suerte':' suertes'),'#E7F3EA',CS,false],
   ['EN PROCESO',T.proc,pc(T.proc)+'% del total · '+T.n+(T.n===1?' suerte':' suertes'),'#FBF0DC',CU,false]].forEach(function(k,i){
    var x=M+i*(tw+gap), dk=k[5]; P.rrect(x,y,tw,th,8,k[3]); if(!dk)P.rect(x,y+6,4,th-12,k[4]);
    P.texto(x+14,y+17,k[0],8.5,true,dk?'#C9D6E3':k[4]);
    var vw=P.texto(x+14,y+42,nf(k[1],2),22,true,dk?'#FFFFFF':TX); P.texto(x+16+vw,y+42,'ha',10,true,dk?'#D5DEE8':'#4A574E');
    P.texto(x+14,y+56,k[2],8.5,false,dk?'#D5DEE8':'#4A574E'); });
  y+=th+18;
  /* ---------- barra de composición ---------- */
  var bx=M; P.rrect(M,y,CW,9,4.5,'#E3E8EE');
  [[T.sem,CS],[T.sur,CU],[T.prep,CP]].forEach(function(k){ var w=T.tot>0?k[0]/T.tot*CW:0; if(w>0)P.rect(bx,y,w,9,k[1]); bx+=w; });
  y+=24; var lx=M;
  [['Sembrada',T.sem,CS],['Surcada sin sembrar',T.sur,CU],['Preparación y nivelación',T.prep,CP]].forEach(function(k){
    P.circulo(lx+4,y-3,4,k[2]); var w1=P.texto(lx+12,y,k[0]+' ',9,false,TX); var w2=P.texto(lx+12+w1,y,pc(k[1])+'% · '+nf(k[1],2)+' ha',9,true,TX); lx+=12+w1+w2+20; });
  var cmp=comparaSiembra(list);
  if(cmp.ant){ y+=18; var dfc=r2(cmp.act.al-cmp.ant.al), tc='Siembra acumulada '+cmp.anio+': '+nf(cmp.act.al,2)+' ha · '+(cmp.anio-1)+' a la misma fecha: '+nf(cmp.ant.al,2)+' ha ';
    var wc=P.texto(M,y,tc,9.5,true,TX); P.texto(M+wc,y,'('+(dfc>=0?'+':'')+nf(dfc,2)+' ha)',9.5,true,dfc>=0?CS:'#B3261E'); }
  /* ---------- tabla por zona ---------- */
  y+=26; P.texto(M,y,'Resumen por zona (ha)',12,true,NV); y+=10;
  var zc=[['Zona',M+8,'l',null],['Sembrada',M+175,'r',CS],['Surcada sin sembrar',M+285,'r',CU],['Prep. y nivelación',M+380,'r',CP],['En proceso',M+450,'r',null],['Total APS',M+CW-8,'r',null]];
  y+=12; zc.forEach(function(k){ var w=P.texto(k[1],y,k[0],8,true,GR,k[2]); if(k[3])P.rect(k[1]-w,y+3,w,1.8,k[3]); }); y+=6;
  ZONAS.concat(['TOTAL']).forEach(function(z,i){ var x=R[z], tot=z==='TOTAL';
    if(tot){ y+=3; P.rrect(M,y,CW,22,5,NV); } else if(i>0)P.linea(M,y,M+CW,y,'#DCE3EA',.6);
    [tot?'Total':'Zona '+z,nf(x.sem,2),nf(x.sur,2),nf(x.prep,2),nf(x.proc,2),nf(x.tot,2)].forEach(function(v,j){
      P.texto(zc[j][1],y+15,v,10.5,tot||j===0||j===5,tot?'#FFFFFF':TX,zc[j][2]); }); y+=22; });
  var nz=ZONAS.map(function(z){ return 'Zona '+z+': '+R[z].nsem+' sembradas, '+R[z].n+' en proceso'; }).join(' · ');
  y+=14; P.texto(M,y,nz,8.5,false,GR);
  /* ---------- avance de siembra por mes ---------- */
  var a=cmp.act, p=cmp.ant, nm=Math.max(cmp.hasta,0)+1, mx=1;
  a.mes.forEach(function(v,i){ if(i<nm&&v>mx)mx=v; }); if(p)p.mes.forEach(function(v,i){ if(i<nm&&v>mx)mx=v; });
  y+=28; P.texto(M,y,'Avance de siembra '+cmp.anio,12,true,NV);
  P.texto(M+CW,y,'hectáreas sembradas en cada mes, según la fecha de siembra · total '+nf(a.tot,2)+' ha',8.5,false,GR,'r');
  var ch=96, cy=y+14, base=cy+ch, sw=CW/12;
  P.linea(M,base,M+CW,base,'#C9D3DD',.8);
  MES3.forEach(function(m,i){ var cx=M+i*sw, va=i<nm?a.mes[i]:null, vp=p?p.mes[i]:null, bw=p?sw*.32:sw*.5;
    if(p){ var hp=(i<nm?vp:0)/mx*(ch-14); if(hp>0)P.rect(cx+sw/2-bw-1,base-hp,bw,hp,'#C9D3DD'); }
    if(va){ var ha=va/mx*(ch-14); P.rect(p?cx+sw/2+1:cx+(sw-bw)/2,base-ha,bw,ha,CS); P.texto(p?cx+sw/2+1+bw/2:cx+sw/2,base-ha-3,nf(va,va<10?1:0),8,true,TX,'c'); }
    P.texto(cx+sw/2,base+11,m,8.5,i<nm,i<nm?TX:'#A9B4BF','c'); });
  y=base+26;
  if(p){ P.rect(M,y-7,8,8,CS); P.texto(M+12,y,String(cmp.anio),8.5,false,TX); P.rect(M+50,y-7,8,8,'#C9D3DD'); P.texto(M+62,y,String(cmp.anio-1)+' (mismo mes)',8.5,false,TX); y+=6; }
  /* ---------- tablas de detalle ---------- */
  var FS=8.6, LH=10.6, PY=4.5;
  function tabla(cols,filas,o){ o=o||{};
    function cab(){ necesita(18+LH+2*PY); P.rect(M,y,CW,17,'#E9EEF3'); var x=M;
      cols.forEach(function(c){ P.texto(c.a==='r'?x+c.w-5:c.a==='c'?x+c.w/2:x+5,y+11.5,c.t,7.6,true,'#3F4D5C',c.a); x+=c.w; }); y+=17; }
    cab();
    filas.forEach(function(f,ri){
      var ls=f.map(function(v,ci){ var b=cols[ci].b||(v&&v.b); return {b:b,l:pdfPartir(v&&typeof v==='object'?v.t:v,FS,b,cols[ci].w-10),f:v&&v.f}; });
      var nl=Math.max.apply(null,ls.map(function(c){return c.l.length;})), h=nl*LH+2*PY;
      if(y+h>LIM){ nueva(); if(o.titulo)P.texto(M,y,o.titulo+' (continuación)',10,true,o.color||NV), y+=8; cab(); }
      if(ri%2)P.rect(M,y,CW,h,'#F6F8FA');
      var x=M; ls.forEach(function(c,ci){ var col=cols[ci];
        if(c.f)P.rrect(x+4,y+2,col.w-8,h-4,3,c.f);
        c.l.forEach(function(t,li){ P.texto(col.a==='r'?x+col.w-5:col.a==='c'?x+col.w/2:x+5,y+PY+7.6+li*LH,t,FS,c.b,TX,col.a); }); x+=col.w; });
      P.linea(M,y+h,M+CW,y+h,'#E3E8EE',.5); y+=h; });
    if(o.total){ necesita(22); P.rrect(M,y+2,CW,19,4,o.color||NV); var x=M;
      o.total.forEach(function(v,ci){ var col=cols[ci]; if(v!=='')P.texto(col.a==='r'?x+col.w-5:x+5,y+15,v,FS,true,'#FFFFFF',col.a); x+=col.w; }); y+=21; }
    if(!filas.length){ P.texto(M+5,y+13,o.vacio||'Sin suertes',9,false,GR); y+=18; } }
  function tituloSec(t,d,c){ necesita(70); y+=22; P.rect(M,y-11,3.5,14,c); P.texto(M+10,y,t,13,true,c); P.texto(M+CW,y,d,8.5,false,GR,'r'); y+=9; }
  var cDet=[{t:'#',w:20,a:'r'},{t:'Lote',w:40,b:true},{t:'Suerte Ing.',w:54},{t:'Hacienda',w:64},{t:'Sector',w:76},{t:'Área (ha)',w:44,a:'r'},
            {t:'Labor actual',w:117},{t:'Fecha corte',w:60,a:'c'},{t:'Días lucro',w:CW-475,a:'c',b:true}];
  var cSem=[{t:'#',w:20,a:'r'},{t:'Lote',w:48,b:true},{t:'Suerte Ing.',w:64},{t:'Hacienda',w:100},{t:'Sector',w:CW-20-48-64-100-56-78},{t:'Área (ha)',w:56,a:'r'},{t:'Fecha de siembra',w:78,a:'c'}];
  y+=8;
  ZONAS.forEach(function(z){
    var det=enProceso(list,z), sem=sembradas(list,z), tit='Zona '+z+' · en proceso';
    tituloSec(tit,det.length+(det.length===1?' suerte':' suertes')+' · '+nf(areaDe(det),2)+' ha · ordenadas por días lucro (más días primero)',NV);
    tabla(cDet,det.map(function(s,i){ var lu=lucro(s), lab=s.labor;
        if(s.labor===SIEMBRA){ var av=avance(s); lab='Siembra en proceso: '+(av?nf(av.ha,2)+' ha sembradas ('+av.pct+'%)':'sin área sembrada'); }
        return [String(i+1),s.lote,s.suerte||'—',s.hda||'—',s.sector||'—',nf(num(s.area),2),{t:lab,b:s.labor===SURCADA||s.labor===SIEMBRA},
          typeof s.fc==='number'?fdmy(s.fc):'—',{t:lu==null?'—':String(lu),f:lu==null?null:esc_(lu)}]; }),
      {titulo:tit,total:['','Total','','','',nf(areaDe(det),2),'','',''],vacio:'Sin suertes en proceso'});
    var tis='Zona '+z+' · sembradas';
    tituloSec(tis,sem.length+(sem.length===1?' suerte':' suertes')+' · '+nf(areaDe(sem),2)+' ha',CS);
    tabla(cSem,sem.map(function(s,i){ return [String(i+1),s.lote,s.suerte||'—',s.hda||'—',s.sector||'—',nf(num(s.area),2),typeof s.fs==='number'?fdmy(s.fs):'—']; }),
      {titulo:tis,color:CS,total:['','Total','','','',nf(areaDe(sem),2),''],vacio:'Ninguna'}); });
  /* nota final */
  necesita(40); y+=20;
  P.texto(M,y,'Días lucro = días desde la fecha de corte. Verde: menos días · amarillo: mitad · rojo: más días (sembrar primero).',8.5,false,GR); y+=12;
  P.texto(M,y,'«Siembra en proceso»: lo ya sembrado cuenta como Área sembrada y el resto como Surcada sin sembrar.',8.5,false,GR);
  /* pie de página en todas las hojas */
  var n=P.pags.length, pie='Resumen APS · '+(VISTA?'cierre '+VISTA.anio+' · ':'')+'PDF generado el '+fdmy(todaySerial())+' por '+usuario();
  P.pags.forEach(function(pg,i){ P.o=pg; P.linea(M,P.H-M-8,M+CW,P.H-M-8,'#DCE3EA',.6); P.texto(M,P.H-M+2,pie,7.5,false,GR); P.texto(M+CW,P.H-M+2,'Página '+(i+1)+' de '+n,7.5,true,GR,'r'); });
  return P.blob(titulo);
}
function descargarPdf(){
  var b, nm=nombreBase()+'.pdf';
  try{ b=conCierre(cierreDe(U.cierre),pdfInforme); }catch(e){ console.error(e); toast('No se pudo generar el PDF: '+e.message); return; }
  bajarBlob(b,nm).then(function(){toast('PDF guardado: '+nm);},function(e){toast(e&&e.code==='declined'?'Descarga cancelada':'No se pudo guardar el PDF');});
}

/* ================= Interfaz ================= */
var css=
'.aps{position:fixed;inset:0;z-index:60;background:var(--bg);color:var(--ink);font-family:var(--f-body);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}'+
'.aps[hidden],.aps [hidden],.aps-drawer[hidden],.aps-modal[hidden],.aps-drawer [hidden],.aps-modal [hidden]{display:none!important}'+
'.aps-head{background:var(--dhead);color:var(--dhead-ink);padding:12px 18px;display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center}'+
'.aps-head h1{font-family:var(--f-head);font-size:22px;margin:0;line-height:1.1;flex:1 1 240px}'+
'.aps-head h1 small{display:block;font-family:var(--f-body);font-weight:400;font-size:13px;opacity:.8;margin-top:3px}'+
'.aps-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:transparent;color:inherit;font:700 15px var(--f-body);cursor:pointer}'+
'.aps-btn.pri{background:var(--ok);border-color:var(--ok);color:#fff}'+
'.aps-btn.lt{border-color:var(--line);background:var(--surface);color:var(--ink)}.aps-btn.lt.pri{background:var(--ok);border-color:var(--ok);color:#fff}.aps-btn.lt.bad{color:var(--bad)}.aps-btn.big{min-height:54px;font-size:17px;width:100%}'+
'.aps-tabs{display:flex;gap:4px;padding:8px 18px 0;background:var(--panel);border-bottom:1px solid var(--line);overflow-x:auto}'+
'.aps-tabs button{border:0;background:transparent;color:var(--ink-2);font:700 15px var(--f-body);padding:10px 14px;min-height:44px;border-radius:10px 10px 0 0;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}'+
'.aps-tabs button[aria-pressed="true"]{color:var(--ink);border-bottom-color:var(--ok)}'+
'.aps-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 18px;background:var(--panel)}'+
'.aps-search{flex:1 1 200px;display:flex;align-items:center;gap:8px;background:var(--surface);border:1.5px solid var(--line);border-radius:10px;padding:0 12px;min-height:44px}'+
'.aps-search input{flex:1;border:0;background:transparent;font:16px var(--f-body);color:var(--ink);outline:none;min-width:0}'+
'.aps-seg{display:inline-flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}'+
'.aps-seg button{border:0;background:transparent;color:var(--ink-2);font:700 14px var(--f-body);padding:0 14px;min-height:42px;cursor:pointer}'+
'.aps-seg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink)}'+
'.aps select{min-height:44px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:15px var(--f-body);padding:0 10px;max-width:100%}'+
'.aps-main{flex:1;overflow:auto;padding:14px 18px 28px;display:grid;gap:14px;align-content:start}'+
'.aps-box{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:14px 16px;display:grid;gap:12px;min-width:0}'+
'.aps-box h2{margin:0;font-family:var(--f-head);font-size:21px}.aps-box h2 small{font:400 13px var(--f-body);color:var(--ink-3);margin-left:6px}'+
'.aps-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}'+
'.aps-kpi{background:var(--surface);padding:12px 14px;display:grid;gap:2px}.aps-kpi span{font-size:13px;font-weight:700;color:var(--ink-2)}.aps-kpi b{font-family:var(--f-head);font-size:30px;line-height:1.05;font-variant-numeric:tabular-nums}.aps-kpi small{font-size:12.5px;color:var(--ink-3)}'+
'.aps-addvar{font:inherit;font-size:13px;font-weight:600;color:var(--ink-2);background:transparent;border:1.5px dashed var(--line);border-radius:8px;padding:4px 10px;cursor:pointer;white-space:nowrap}.aps-addvar:hover{border-color:var(--ink-3)}.aps-sinvar{color:var(--ink-3)}.aps-varman{font-style:italic}.aps-varman span{color:var(--ink-3);font-style:normal}.aps-varosa{margin:2px 0 0;font-weight:600}.aps-varosa small{font-weight:400;color:var(--ink-3)}'+
'.aps-vhd{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;margin-bottom:10px}.aps-vhd h2{margin:0;flex:1 1 280px}.aps-vhd .aps-seg button{min-height:36px;font-size:13px;padding:0 12px}'+
'.aps-torta{display:none;grid-template-columns:minmax(0,1fr);gap:14px;justify-items:center;padding:6px 0 4px}.aps-torta .tg{width:min(100%,540px)}.aps-torta .tln{fill:none;stroke:var(--ink-3);stroke-width:1.3}.aps-torta .tfo{font:800 15px var(--f-body);fill:var(--ink);font-variant-numeric:tabular-nums}.aps-torta .tl{width:100%;max-width:640px}.aps-vgraf.torta .aps-torta{display:grid}.aps-vhd .aps-vun{display:none}.aps-vgraf.torta .aps-vun{display:inline-flex}.aps-vhd .aps-vun button{min-width:46px}.aps-torta .la{display:none}.aps-vgraf.enha .aps-torta .la{display:inline}.aps-vgraf.enha .aps-torta .lp{display:none}.aps-vgraf.torta .aps-var{display:none}'+
'.aps-torta .tg svg{display:block;width:100%;height:auto}.aps-torta .tt{font:800 34px var(--f-head);fill:var(--ink);letter-spacing:-.02em}.aps-torta .ts{font:600 13px var(--f-body);fill:var(--ink-3)}.aps-torta .tp{font:800 14px var(--f-body);font-variant-numeric:tabular-nums}'+
'.aps-torta .tlead{margin:0 0 10px;font-size:15px;color:var(--ink-2);line-height:1.35}.aps-torta .tlead b{color:var(--ink)}'+
'.aps-tley{list-style:none;margin:0;padding:0;display:grid;max-width:580px;border-top:1px solid var(--line)}.aps-tley li{display:grid;grid-template-columns:14px minmax(0,1fr) auto auto;gap:4px 12px;align-items:center;font-size:14.5px;padding:8px 2px;border-bottom:1px solid var(--line)}.aps-tley i{width:14px;height:14px;border-radius:4px}.aps-tley .vn{color:var(--ink);font-weight:700;overflow-wrap:anywhere;line-height:1.25}.aps-tley .vn small{display:block;font-weight:500;font-size:12.5px;color:var(--ink-3)}.aps-tley em{font-style:normal;color:var(--ink-3);white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}.aps-tley b{color:var(--ink);font-size:16px;white-space:nowrap;text-align:right;min-width:58px;font-variant-numeric:tabular-nums}'+
'@media (max-width:620px){.aps-torta .tg{width:100%}.aps-torta .tfo{font-size:17px}.aps-torta .tp{font-size:16px}.aps-tley li{grid-template-columns:12px minmax(0,1fr) auto auto;font-size:13.5px;gap:2px 10px}.aps-tley .vn small{display:none}.aps-tley b{font-size:15px;min-width:50px}.aps-torta .tlead{font-size:13.5px}}'+
'.aps-var{display:grid;gap:8px}.aps-var .vr{display:grid;grid-template-columns:minmax(120px,190px) 1fr auto;gap:10px;align-items:center;font-size:14px;padding:2px 0}.aps-var .vn{color:var(--ink);overflow-wrap:anywhere}.aps-var .vb{height:16px;background:var(--surface-2);border-radius:0 4px 4px 0}.aps-var .vb i{display:block;height:100%;background:#1E7F3C;border-radius:0 4px 4px 0}.aps-var .sin .vb i{background:#C9D3DD}.aps-var .sin .vn{color:var(--ink-3)}.aps-var .vv{white-space:nowrap;text-align:right;min-width:128px}.aps-var .vv b{color:var(--ink)}.aps-var .vv em{font-style:normal;color:var(--ink-3);display:inline-block;min-width:48px}'+
'@media (max-width:560px){.aps-var .vr{grid-template-columns:1fr auto;gap:4px 10px}.aps-var .vb{grid-column:1/-1;grid-row:2}}'+
'.aps-tw{border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:auto}'+
'.aps table{border-collapse:separate;border-spacing:0;font-size:14px;width:100%}'+
'.aps th{position:sticky;top:0;z-index:2;background:var(--surface-2);text-align:left;font-weight:700;padding:9px 10px;border-bottom:1.5px solid var(--line);white-space:nowrap;font-size:12.5px;color:var(--ink-2)}'+
'.aps td{padding:9px 10px;border-bottom:1px solid var(--line);white-space:nowrap}'+
'.aps td.n,.aps th.n{text-align:right;font-variant-numeric:tabular-nums}.aps td.c,.aps th.c{text-align:center}'+
'.aps tr.tot td{font-weight:700;background:var(--surface-2)}'+
'.aps tbody tr.ck{cursor:pointer}.aps tbody tr.ck:hover td{background:var(--brand-soft)}'+
'.lu{display:inline-block;min-width:46px;text-align:center;padding:3px 8px;border-radius:8px;font:700 15px var(--f-head);color:#15201A;font-variant-numeric:tabular-nums}'+
'.lab{display:inline-flex;align-items:center;gap:8px}.lab i{display:inline-flex;gap:2px}.lab i b{width:5px;height:14px;border-radius:2px;background:var(--line)}.lab i b.on{background:var(--ok)}'+
'.lab.sur{font-weight:700;color:var(--warn)}.lab.sip{font-weight:700;color:var(--ok)}.lab em.av{font-style:normal;background:var(--ok-bg);color:var(--ok);border-radius:999px;padding:2px 8px;font-size:13px;white-space:nowrap}'+
'.bars .lb small.nt{display:block;font-size:12px;font-weight:400;color:var(--ink-3);white-space:normal}'+
'.aps-av{display:flex;align-items:center;gap:10px;background:var(--ok-bg);color:var(--ok);border-radius:10px;padding:10px 12px;font-weight:700}.aps-av .br{flex:1;height:12px;border-radius:6px;background:var(--surface);overflow:hidden}.aps-av .br i{display:block;height:100%;background:var(--ok)}'+
'.aps-cards{display:none;gap:10px}'+
'.aps-card{border:1px solid var(--line);border-left-width:8px;border-radius:12px;background:var(--surface);padding:12px;text-align:left;font:inherit;color:inherit;display:grid;gap:6px;cursor:pointer;width:100%}'+
'.aps-card .t{display:flex;justify-content:space-between;gap:8px;font-weight:700;font-size:18px;align-items:center}.aps-card .m{font-size:14px;color:var(--ink-2)}'+
'@media (max-width:760px){.aps-tw.lst{display:none}.aps-cards{display:grid}.aps-head h1{font-size:20px}.aps-main{padding:12px}.aps-bar{padding:10px 12px}}'+
'.bars{display:grid;grid-template-columns:minmax(130px,220px) minmax(0,1fr) auto;gap:8px 12px;align-items:center}'+
'.bars .lb{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bars .tr{display:flex;height:26px;gap:2px;background:var(--surface-2);border-radius:6px;overflow:hidden}'+
'.bars .tr i{height:100%;display:block}.bars .tw2{display:grid;gap:4px;min-width:0}'+
'.bars .bsep{grid-column:1/-1;border-top:2px solid var(--ink-2);margin:4px 0 0}.bars .sub{margin-bottom:6px}.bars .lb.sub{font-weight:700;color:var(--ink)}.bars .lb.sub small{font-weight:400;color:var(--ink-3);font-size:12px}.bars .v.sub{font-size:16px}.bars .tw2.sub .tr{height:30px}'+
'@media (max-width:900px){.bars{grid-template-columns:minmax(0,1fr) auto;gap:2px 12px}.bars .lb{grid-column:1/-1;margin-top:8px;font-weight:700}.bars .lb.sub{margin-top:12px;margin-bottom:0}.bars .bsep{margin-top:10px}}'+
'.bars .zz{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;color:var(--ink-2)}.bars .zz span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.bars .zz i{width:10px;height:10px;border-radius:2px;display:inline-block}.bars .zz b{color:var(--ink);font-variant-numeric:tabular-nums}'+
'.bars .v{font:700 14px var(--f-body);font-variant-numeric:tabular-nums;text-align:right;min-width:70px}.bars .v small{font-weight:400;color:var(--ink-3);font-size:12px}'+
'.ley{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;color:var(--ink-2)}.ley span{display:inline-flex;align-items:center;gap:6px}.ley i{width:14px;height:14px;border-radius:3px;display:inline-block}'+
'.aps-drawer{position:fixed;top:0;right:0;bottom:0;width:min(520px,100%);background:var(--surface);z-index:70;box-shadow:-8px 0 30px rgba(0,0,0,.25);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)}'+
'.aps-dh{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;gap:10px;align-items:flex-start}'+
'.aps-dh h2{margin:0;font-family:var(--f-head);font-size:24px;flex:1}.aps-dh h2 small{display:block;font:14px var(--f-body);color:var(--ink-3);margin-top:2px}'+
'.aps-x{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);cursor:pointer;font-size:22px;flex:none}'+
'.aps-db{flex:1;overflow:auto;padding:14px 16px 24px;display:grid;gap:14px;align-content:start}'+
'.aps-f{display:grid;gap:4px}.aps-f label{font-weight:700;font-size:15px}.aps-f small{color:var(--ink-3);font-size:13px}'+
'.aps-f input,.aps-f select,.aps-f textarea{min-height:52px;border:1.5px solid var(--line);border-radius:10px;padding:0 12px;font:18px var(--f-body);background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box}'+
'.aps-f textarea{padding:10px 12px;min-height:70px;resize:vertical;font-size:16px}'+
'.aps-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media (max-width:480px){.aps-g2{grid-template-columns:1fr}}'+
'.aps-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'+
'.aps-info{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:15px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px 14px}.aps-info dt{color:var(--ink-3)}.aps-info dd{margin:0;font-weight:700}'+
'.aps-ok{background:var(--ok-bg);color:var(--ok);border-radius:10px;padding:10px 12px;font-weight:700}.aps-warn{background:var(--warn-bg);color:var(--warn);border-radius:10px;padding:10px 12px;font-weight:700}'+
'.aps-modal{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}'+
'.aps-mc{background:var(--surface);color:var(--ink);border-radius:16px;max-width:560px;width:100%;max-height:92vh;overflow:auto;padding:20px;display:grid;gap:12px}'+
'.aps-mc h2{margin:0;font-family:var(--f-head);font-size:24px}.aps-mc.wide{max-width:760px}.aps-prev{border:1px solid var(--line);border-radius:10px;overflow:auto;max-height:60vh;background:#fff}.aps-prev img{display:block;width:100%;height:auto}'+
'.aps-menu{display:grid;gap:8px}'+
'.aps-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--surface);padding:12px 18px;border-radius:12px;font-weight:700;z-index:90;max-width:90vw}'+
'.aps-empty{padding:30px;text-align:center;color:var(--ink-3)}'+
'.aps-log{font-size:14px;display:grid;gap:8px}.aps-log div{border-left:3px solid var(--line);padding-left:10px}.aps-log small{color:var(--ink-3)}'+
'.aps-note{font-size:13px;color:var(--ink-3);margin:0}'+
/* Cierre de año, años anteriores y avance de siembra */
'.aps-vista{display:flex;flex-wrap:wrap;align-items:center;gap:10px;background:#17324D;color:#fff;padding:10px 16px;font-size:14px}.aps-vista .aps-btn{margin-left:auto}'+
'.aps-warn.big{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:12px;font-size:14px}.aps-warn.big .aps-btn{margin-left:auto}'+
'.aps-btn:disabled{opacity:.6;cursor:not-allowed;filter:grayscale(.3)}'+
'.aps-cl{margin:0 0 12px;padding-left:20px;display:grid;gap:8px;font-size:15px;line-height:1.4}'+
'.aps-cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.aps-cmp>div{background:var(--surface-2);border-radius:10px;padding:10px 12px;display:grid;gap:2px}'+
'.aps-cmp span{font-size:12.5px;color:var(--ink-2)}.aps-cmp b{font:700 24px var(--f-head);color:var(--ink)}.aps-cmp small{font-size:12px;color:var(--ink-3)}.aps-cmp .up b{color:var(--ok)}.aps-cmp .dn b{color:#B3261E}'+
'.aps-cv{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;align-items:end}.aps-cv .cm{display:grid;justify-items:center;gap:2px;font-size:11.5px;color:var(--ink-3)}'+
'.aps-cv .bb{height:130px;width:100%;display:flex;align-items:flex-end;justify-content:center;gap:2px;border-bottom:1px solid var(--line)}'+
'.aps-cv .bb i{display:block;width:42%;max-width:16px;border-radius:3px 3px 0 0;min-height:0}.aps-cv i.act{background:#1E7F3C}.aps-cv i.ant{background:#C9D3DD}.aps-cv .cm b{font-size:11.5px;color:var(--ink);min-height:14px}'+
'.aps-anios{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.aps-anio{border:1px solid var(--line);border-radius:12px;padding:14px;display:grid;gap:8px}.aps-anio h3{margin:0;font:700 20px var(--f-head)}.aps-anio p{margin:0;font-size:13px;color:var(--ink-3)}'+
'.aps-anio .kp{display:flex;flex-wrap:wrap;gap:14px;font-size:12.5px;color:var(--ink-2)}.aps-anio .kp span{display:grid}.aps-anio .kp b{font-size:16px;color:var(--ink)}'+
'.sug{display:grid;gap:6px;max-height:320px;overflow:auto}.sug button em{color:var(--ink-3);font-size:13px}.sug button{text-align:left;border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:10px 12px;font:15px var(--f-body);color:var(--ink);cursor:pointer}.sug button b{font-size:17px}';
var styleEl=document.createElement('style'); styleEl.textContent=css; document.head.appendChild(styleEl);

var root=document.createElement('div'); root.className='aps'; root.hidden=true; root.setAttribute('role','main');
document.body.appendChild(root);
var U={tab:'resumen',zona:'',q:'',sel:null,modal:null};
var fileIn=document.createElement('input'); fileIn.type='file'; fileIn.accept='.xlsx,.xlsm'; fileIn.hidden=true; document.body.appendChild(fileIn);
fileIn.addEventListener('change',function(){ var f=fileIn.files[0]; fileIn.value=''; if(f)cargarOSA(f); });

var tst=null;
function toast(m){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='aps-toast'; tst.setAttribute('role','status'); tst.textContent=m; document.body.appendChild(tst); var t=tst; setTimeout(function(){if(t.parentNode)t.remove();},3200); }

/* Diseño (25-dic-2026): los dibujos salen de dibujos.js y el estilo de estilo.js */
function ic(k,s,w){ return window.DIB&&window.DIB.ic?window.DIB.ic(k,s,w):''; }
function dib(k){ return window.DIB&&window.DIB[k]||''; }
function pl(n,u,v){ return n+' '+(n===1?u:v); }
/* Nombre de la labor: «Surcada sin sembrar» y «Siembra en proceso» resaltadas */
function labTx(l,s){ var av=l===SIEMBRA&&s?avance(s):null;
  return '<span class="lbn'+(l===SURCADA?' sur':l===SIEMBRA?' sip':'')+'">'+esc(l)+(l===SIEMBRA&&s?' <em class="av">'+(av?nf(av.ha,2)+' ha · '+av.pct+'%':'falta área sembrada')+'</em>':'')+'</span>'; }
function pasos(l){ var p=pasoLabor(l), n=LABORES.length-1, b=''; for(var i=1;i<=n;i++)b+='<i'+(i<=p?' class="on"':'')+'></i>'; return '<span class="pa" role="img" aria-label="Paso '+p+' de '+n+'" title="Paso '+p+' de '+n+'">'+b+'</span>'; }
function notaTx(s){ return s.nota?'<span class="nota">'+ic('lap',17)+'<span>'+esc(s.nota)+'</span></span>':''; }
function subLote(s){ return [s.suerte,s.sector].filter(Boolean).map(esc).join(' · ')||'—'; }
/* Estado de la base en el encabezado */
function redHTML(){ var x=redTxt(); if(!x)return ''; var mal=x.charAt(0)==='⚠'; return '<span class="aps-red'+(mal?' mal':'')+'" role="status">'+(mal?'':ic('nube',20))+'<span>'+x.replace(/^[☁⚠]\s*/,'')+'</span></span>'; }
/* Ingresar, Excel e imagen: arriba de cada pestaña; en el celular también están en «Más» */
function acciones(){ return (puede('ingresar_suerte')&&!VISTA?'<button class="aps-btn oro" data-a="nueva">'+ic('mas',20)+'Ingresar suerte</button>':'')+
  (puede('descargar_excel')?'<button class="aps-btn" data-a="excel">'+ic('baja',20)+'<span><span class="lg">Descargar </span>Excel</span></button><button class="aps-btn" data-a="imagen">'+ic('img',20)+'Imagen</button>':''); }
function luHTML(s,col){ var lu=lucro(s); return lu==null?'<span class="aps-note">Sin fecha</span>':'<span class="lu" style="background:'+col(lu)+'">'+lu+'</span>'; }
function filtra(list){ var w=norm(U.q).split(' ').filter(Boolean);
  return list.filter(function(s){ if(U.zona&&s.zona!==U.zona)return false; if(!w.length)return true;
    var t=norm([s.lote,s.sector,s.hda,s.suerte,String(s.suerte||'').replace('-',''),s.labor,s.zona,s.nota].join(' | ')); return w.every(function(x){return t.indexOf(x)>=0;}); }); }

/* Si se está consultando un cierre, toda la pantalla se dibuja con la foto de ese año (solo lectura) */
function render(){
  if(root.hidden)return;
  var c=U.cierre!=null?cierreDe(U.cierre):null; if(U.cierre!=null&&!c)U.cierre=null;
  conCierre(c,renderBase);
}
/* Pinta sin sacar de la pantalla la casilla que se está escribiendo: si se reemplaza, el celular
   reinicia el teclado (vuelve a letras) en cada número (15-dic-2026) */
function pintaFocoP(cont,h){ var a=document.activeElement;
  if(!(a&&a.id&&a.tagName==='INPUT'&&/^(search|text|tel|number|)$/.test(a.type)&&cont.contains(a))){ cont.innerHTML=h; return; }
  var tmp=cont.cloneNode(false); tmp.innerHTML=h; if(!tmp.querySelector('#'+a.id.replace(/([^\w-])/g,'\\$1'))){ cont.innerHTML=h; return; } parcheFocoP(cont,tmp,a); }
function parcheFocoP(a,b,keep){ var ac=[].slice.call(a.childNodes), bc=[].slice.call(b.childNodes);
  var ia=-1, ib=-1, i; for(i=0;i<ac.length;i++){ if(ac[i]===keep||(ac[i].nodeType===1&&ac[i].contains(keep))){ ia=i; break; } }
  for(i=0;i<bc.length;i++){ if(bc[i].nodeType===1&&(bc[i].id===keep.id||bc[i].querySelector('#'+keep.id.replace(/([^\w-])/g,'\\$1')))){ ib=i; break; } }
  if(ia<0||ib<0){ a.innerHTML=b.innerHTML; return; }
  var ancla=ac[ia]; ac.forEach(function(n,j){ if(j!==ia)a.removeChild(n); });
  bc.slice(0,ib).forEach(function(n){ a.insertBefore(n,ancla); }); bc.slice(ib+1).forEach(function(n){ a.appendChild(n); });
  if(ancla!==keep)parcheFocoP(ancla,bc[ib],keep); }
function renderBase(){
  var list=visibles(), who=''; try{who=window.CLAPP?window.CLAPP.etiqueta():''; var pw=who.split(' · '); if(pw.length===2&&pw[0]===pw[1])who=pw[0];}catch(e){}
  if(U.tab==='anios'&&!ST.cierres.length)U.tab='resumen';
  var np=enProceso(list).length, ns=sembradas(list).length, lista=U.tab==='proceso'||U.tab==='sembradas', an=VISTA?'cierre '+VISTA.anio+' (solo consulta)':'año '+ST.anio;
  var corto=U.tab==='proceso'?'En proceso · '+pl(np,'suerte','suertes'):U.tab==='sembradas'?'Sembradas · '+pl(ns,'suerte','suertes'):VISTA?'Cierre '+VISTA.anio+' · solo consulta':'Año '+ST.anio+' · al '+fdate(fAct());
  var h='<header class="aps-head"><span class="aps-logo">'+ic('aps',36,1.9)+'</span><h1>Resumen APS<small><span class="lg">Zona Norte y Sur · '+an+(VISTA||U.tab==='resumen'?'':' · al '+fdate(fAct()))+'</span><span class="co">'+corto+'</span></small></h1>'+dib('pl')+
    '<div class="aps-est">'+redHTML()+(who?'<small>'+esc(who)+'</small>':'')+'</div>'+
    (window.CLAPP&&window.CLAPP.alMenu?'<button class="aps-btn salir" data-a="inicio" title="Volver al menú de aplicaciones">'+ic('salir',20)+'Salir</button>':'')+
    '<button class="aps-btn mas" data-a="menu" aria-label="Más opciones">'+ic('menu',22)+'<span class="lg">Más</span></button></header>'+
    (VISTA?'<div class="aps-vista"><span>Está viendo el <b>cierre '+VISTA.anio+'</b>: la foto del informe al '+fdate(VISTA.ref)+'. Solo consulta; los días lucro quedan a esa fecha.</span><button class="aps-btn lt" data-a="salirCierre">Volver al año '+ST.anio+'</button></div>':'')+
    '<nav class="aps-tabs" aria-label="Secciones">'+[['resumen','Resumen','','tab'],['mapa','Mapa','','mapa'],['proceso','En proceso',' ('+np+')','aps'],['sembradas','Sembradas',' ('+ns+')','bro']].concat(puede('ver_historial')?[['historial','Historial','','hist']]:[]).concat(ST.cierres.length?[['anios','Años',' anteriores','reloj']]:[]).map(function(t){return '<button data-tab="'+t[0]+'" aria-pressed="'+(U.tab===t[0])+'">'+ic(t[3],25)+'<span>'+t[1]+(t[2]?'<span class="lg">'+t[2]+'</span>':'')+'</span></button>';}).join('')+'</nav>';
  if(lista)h+='<div class="aps-bar"><div class="aps-seg" role="group" aria-label="Zona">'+[['','Todas'],['Norte','Norte'],['Sur','Sur']].map(function(z){return '<button data-z="'+z[0]+'" aria-pressed="'+(U.zona===z[0])+'">'+z[1]+'</button>';}).join('')+'</div>'+
    '<label class="aps-search">'+ic('busca',22)+'<input id="apsQ" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Buscar lote, sector, suerte o labor" value="'+esc(U.q)+'" aria-label="Buscar"></label>'+acciones()+'</div>';
  h+='<div class="aps-main t-'+U.tab+'">'+(lista?'':'<div class="aps-acc">'+acciones()+(U.tab==='resumen'?'<span class="aps-act">'+(VISTA?'Cierre '+VISTA.anio+' · foto al '+fdate(VISTA.ref):'Actualizado el '+fdate(fAct()))+(ST.act&&ST.act.u?'<small>por '+esc(ST.act.u)+(ST.act.que?' · '+esc(ST.act.que):'')+'</small>':'')+'</span>':'')+'</div>')+
    (U.tab==='mapa'||U.tab==='anios'?'':bandaAreas())+(U.tab==='resumen'?vResumen(list):U.tab==='mapa'?vMapa(list):U.tab==='proceso'?vProceso(list):U.tab==='sembradas'?vSembradas(list):U.tab==='anios'?vAnios():vHistorial())+'</div>';
  /* La lista no salta arriba al guardar o al sincronizar: solo al cambiar de pestaña, zona o año */
  var vis=[U.tab,U.zona,U.cierre].join('|'), mAnt=root.querySelector('.aps-main'), sy=mAnt&&U._vis===vis?mAnt.scrollTop:0; U._vis=vis;
  pintaFocoP(root,h); if(U.tab==='mapa')window.APS_MAPA.montar(); if(sy)root.querySelector('.aps-main').scrollTop=sy;
  var q=root.querySelector('#apsQ'); if(q&&U._focusQ&&document.activeElement!==q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); } U._focusQ=false;
  renderDrawer(); renderModal();
}

/* Pestaña Mapa (23-dic-2026): aquí se preparan los datos; el dibujo y los toques están en mapa.js */
function vMapa(list){ var fu={}, vis={}; list.forEach(function(s){ vis[s.id]=1; }); ST.suertes.forEach(function(s){ if(!vis[s.id])fu[loteKey(s.lote)]=1; });
  return window.APS_MAPA.html({cierre:!!VISTA, fuera:fu, cvar:coloresVariedad(), cdl:escalaLucro(enProceso(list).map(lucro)), s:list.map(function(s){ var a=num(s.area), hs=haSembradas(s); a=isNaN(a)?0:a;
    return {id:s.id,l:s.lote,z:s.zona,s:s.sector,c:s.suerte,a:a,hs:hs,pen:s.labor===SEMBRADA?0:s.labor===SIEMBRA?a-Math.min(asTot(s),a):a,lab:s.labor,lu:lucro(s),fc:typeof s.fc==='number'?fdate(s.fc):'',fs:typeof s.fs==='number'?fdate(s.fs):'',v:claveVar(variedadDe(s)),vm:esVarMano(s)}; })}); }
function vResumen(list){
  var R=resumen(list), T=R.TOTAL, ep=enProceso(list), col=escalaLucro(ep.map(lucro)), lus=ep.map(lucro).filter(function(x){return x!=null;});
  var prom=lus.length?Math.round(lus.reduce(function(a,b){return a+b;},0)/lus.length):null;
  var h=(cierrePendiente()?'<div class="aps-warn big"><span>El año '+ST.anio+' todavía no se ha cerrado. Cuando tenga los datos de diciembre completos, ciérrelo para arrancar '+(ST.anio+1)+' con el área sembrada en 0.</span><button class="aps-btn lt pri" data-a="cerrarAnio">Cerrar año '+ST.anio+'</button></div>':'');
  function kpi(n,t,s,on){ return '<div class="aps-kpi'+(on?' on':'')+'"><b>'+n+'</b><span>'+t+'</span><small>'+s+'</small></div>'; }
  h+='<div class="aps-kpis">'+kpi(nf(T.tot,2),'Total real APS · ha',pl(T.n+T.nsem,'suerte','suertes'),1)+kpi(nf(T.sem,2),'Área sembrada · ha',pl(T.nsem,'suerte','suertes'))+kpi(nf(T.proc,2),'En proceso · ha',pl(T.n,'suerte','suertes'))+
    kpi(nf(T.sur,2),'Surcada sin sembrar · ha','listas para sembrar')+kpi(prom==null?'—':prom,'Días lucro, promedio','máximo '+(lus.length?Math.max.apply(null,lus):'—')+' · al '+fdate(hoyRef()))+'</div>';
  var zs=ZONAS.concat(['TOTAL']);
  h+='<div class="aps-dos a"><section class="aps-box ras zon"><h2>Resumen por zona <small>hectáreas</small></h2><table class="gr solo-comp"><thead><tr><th rowspan="2">Zona</th><th class="n" rowspan="2">Área sembrada</th><th class="ga" colspan="2">En proceso</th><th class="n" rowspan="2">Total en proceso</th><th class="n" rowspan="2">Total real APS</th></tr>'+
    '<tr><th class="n gb g1">Surcada sin sembrar</th><th class="n gb gz">Preparación y nivelación</th></tr></thead><tbody>'+
    zs.map(function(z){var x=R[z];return '<tr class="'+(z==='TOTAL'?'tot':'')+'"><td><b>'+(z==='TOTAL'?'Total':z)+'</b></td><td class="n">'+nf(x.sem,2)+'</td><td class="n g1">'+nf(x.sur,2)+'</td><td class="n gz">'+nf(x.prep,2)+'</td><td class="n">'+nf(x.proc,2)+'</td><td class="n"><b>'+nf(x.tot,2)+'</b></td></tr>';}).join('')+'</tbody></table>'+
    '<div class="solo-cel znl">'+zs.map(function(z){ var x=R[z]; return '<div class="zn"><p class="t"><b>'+(z==='TOTAL'?'Total':'Zona '+z)+'</b><b>'+nf(x.tot,2)+'</b></p><p><span>Área sembrada</span><b>'+nf(x.sem,2)+'</b></p><p class="e"><b>En proceso</b></p><p class="i"><span>Surcada sin sembrar</span><b>'+nf(x.sur,2)+'</b></p><p class="i"><span>Preparación y nivelación</span><b>'+nf(x.prep,2)+'</b></p><p><span>Total en proceso</span><b>'+nf(x.proc,2)+'</b></p></div>'; }).join('')+'</div></section>';
  var top=ep.slice(0,5);
  h+='<section class="aps-box prim"><h2>Sembrar primero <small>las 5 con más días lucro</small></h2>'+(top.length?'<div>'+top.map(function(s){ return '<button class="aps-li" data-s="'+s.id+'"><b class="lo">'+esc(s.lote)+'</b><span class="x">'+labTx(s.labor,s)+'<small>'+esc(s.sector)+' · '+s.zona+' · '+nf(num(s.area),2)+' ha</small></span>'+luHTML(s,col)+'</button>'; }).join('')+'</div>':'<p class="aps-empty">No hay suertes en proceso.</p>')+'</section></div><div class="aps-dos b">';
  h+=vAvanceSiembra(list);
  /* Área por labor, en el orden de la secuencia */
  var mx=0, sip=list.filter(function(s){return s.labor===SIEMBRA;}), sipHa=r2(sip.reduce(function(t,s){return t+haSembradas(s);},0)), sipA=areaDe(sip);
  var filas=LABORES.map(function(l){ var a={Norte:areaLabor(list,l,'Norte'),Sur:areaLabor(list,l,'Sur')};
    if(l===SIEMBRA&&sip.length)a.nota='por sembrar · ya sembradas '+nf(sipHa,2)+' ha ('+(sipA?Math.round(sipHa/sipA*100):0)+'%)';
    if(l===SEMBRADA&&sipHa>0)a.nota='incluye '+nf(sipHa,2)+' ha de siembras en proceso'; a.t=r2(a.Norte+a.Sur); a.n=list.filter(function(s){return s.labor===l;}).length; if(a.t>mx)mx=a.t; return [l,a]; });
  h+='<section class="aps-box"><h2>Área por labor actual <small>de la primera labor a la siembra</small><span class="ley"><span><i style="background:#17324D"></i>Norte</span><span><i style="background:#C98A1B"></i>Sur</span></span></h2><div class="brs">'+
    (function(){
      /* Subtotal «En proceso» = todas las labores antes de Sembrada; va justo antes de la fila Sembrada */
      var sub={Norte:0,Sur:0,n:0}; filas.forEach(function(f){ if(f[0]!==SEMBRADA){ sub.Norte+=f[1].Norte; sub.Sur+=f[1].Sur; sub.n+=f[1].n; } });
      sub.Norte=r2(sub.Norte); sub.Sur=r2(sub.Sur); sub.t=r2(sub.Norte+sub.Sur); if(sub.t>mx)mx=sub.t;
      var vis=filas.filter(function(f){ return (f[1].n>0||f[1].t>0)&&f[0]!==SEMBRADA; }); if(sub.n)vis.push(['Subtotal en proceso',sub,'sub']);
      filas.forEach(function(f){ if(f[0]===SEMBRADA&&(f[1].n>0||f[1].t>0))vis.push(f); });
      return vis; })().map(function(f){ var a=f[1], dos=a.Norte>0&&a.Sur>0, sb=f[2]==='sub';
      function seg(z,v,col){ return v?'<i style="width:'+(v/mx*100)+'%;background:'+col+'" title="'+z+' '+nf(v,2)+' ha"></i>':''; }
      /* Con las dos zonas, el área de cada una va escrita debajo de su barra, con el color de la zona; con una sola zona basta el total de la derecha */
      return '<div class="br'+(sb?' s':'')+'"><span>'+(sb?'<b>'+f[0]+'</b><small>'+pl(a.n,'suerte','suertes')+'</small>':esc(f[0]))+(a.nota?'<small>'+esc(a.nota)+'</small>':'')+'</span><span class="bb"><span class="b">'+seg('Norte',a.Norte,'#17324D')+seg('Sur',a.Sur,'#C98A1B')+'</span>'+
        (dos?'<span class="zz"><span><i style="background:#17324D"></i>Norte <b>'+nf(a.Norte,2)+'</b></span><span><i style="background:#C98A1B"></i>Sur <b>'+nf(a.Sur,2)+'</b></span></span>':'')+
        '</span><b class="v">'+(dos?'<small>Total</small>':'')+nf(a.t,2)+'</b></div>'; }).join('')+'</div></section></div>';
  return h;
}
function cabZona(z,l){ return '<h2>Zona '+z+' <small>'+pl(l.length,'suerte','suertes')+' · '+nf(areaDe(l),2)+' ha</small></h2>'; }
function tablaProceso(lst,col){
  if(!lst.length)return '<p class="aps-empty">Sin suertes en proceso'+(U.q?' con esa búsqueda':'')+'.</p>';
  return '<div class="aps-tw solo-comp"><table class="pro"><thead><tr><th>Lote</th><th class="n">Área</th><th class="la">Labor actual</th><th class="c">Fecha de corte</th><th class="c">Días lucro</th></tr></thead><tbody>'+
    lst.map(function(s){return '<tr class="ck" data-s="'+s.id+'"><td><button class="lo">'+esc(s.lote)+'</button><small>'+subLote(s)+'</small></td><td class="n"><b>'+nf(num(s.area),2)+'</b></td><td class="la"><span class="lb1">'+pasos(s.labor)+'<span>'+labTx(s.labor,s)+notaTx(s)+'</span></span></td><td class="c">'+(typeof s.fc==='number'?fdate(s.fc):'—')+'</td><td class="c">'+luHTML(s,col)+'</td></tr>';}).join('')+
    '<tr class="tot"><td>Total · '+pl(lst.length,'suerte','suertes')+'</td><td class="n">'+nf(areaDe(lst),2)+'</td><td colspan="3"></td></tr></tbody></table></div>'+
    '<div class="aps-cards solo-cel">'+lst.map(function(s){ var lu=lucro(s); return '<button class="aps-card" data-s="'+s.id+'" style="border-left-color:'+(lu==null?'var(--line)':col(lu))+'"><span class="t"><b>Lote '+esc(s.lote)+' · '+nf(num(s.area),2)+' ha</b>'+luHTML(s,col)+'</span><span class="m">'+esc(s.sector)+' · '+esc(s.suerte||'sin suerte')+' · corte '+(typeof s.fc==='number'?fdmy(s.fc):'—')+'</span><span class="lb1">'+pasos(s.labor)+labTx(s.labor,s)+'</span>'+notaTx(s)+'</button>'; }).join('')+'</div>';
}
function vProceso(list){
  var col=escalaLucro(enProceso(list).map(lucro)), f=filtra(list);
  return (U.zona?[U.zona]:ZONAS).map(function(z){ var l=enProceso(f,z);
    return '<section class="aps-box ras suel">'+cabZona(z,l).replace('</small>',' · más días lucro arriba</small>')+tablaProceso(l,col)+'</section>'; }).join('')+
    '<p class="aps-note">Días lucro: días desde el corte hasta '+(VISTA?'el cierre':'hoy')+'. Verde, pocos; rojo, muchos (sembrarla primero).'+(VISTA?'':' Toque una suerte para cambiar la labor o corregir datos.')+'</p>';
}
/* Variedad: sale del OSA cargado (maestro). Si el lote no la trae, queda «—» y se llena sola al cargar un OSA más reciente. */
/* Variedad (16-dic-2026): la del OSA siempre gana. Si el OSA no la trae («Renovacion» o vacía), se usa la escrita a mano (s.varMan).
   Cuando un OSA nuevo trae variedad, la escrita a mano pasa a s.varManAnt (queda guardada) y, si es distinta, la app avisa. */
function variedadOSA(lote){ var o=deMaestro(lote); var v=o&&o.variedad!=null?String(o.variedad).trim():''; return /^renovaci[oó]n$/i.test(v)?'':v; } /* «Renovacion» en el OSA = todavía sin variedad */
function variedadDe(s){ return variedadOSA(s.lote)||(s.varMan?String(s.varMan):''); }
function esVarMano(s){ return !variedadOSA(s.lote)&&!!s.varMan; }
/* Escritura uniforme para que la torta no las separe: «cc16-3205» → «CC 16-3205»; «+» o «/» = mezcla («A/B») */
function normVar(v){ v=String(v||'').trim().replace(/\s+/g,' ').toUpperCase(); if(!v)return '';
  return v.split(/\s*[\/+]\s*/).map(function(p){ return p.replace(/^CC\s*(?=\d)/,'CC '); }).filter(Boolean).join('/'); }
/* Lista de variedades conocidas (OSA + escritas a mano) para sugerir al escribir */
function listaVariedades(){ var u={}; (ST.maestro.rows||[]).forEach(function(r){ var v=String(r[6]==null?'':r[6]).trim(); if(v&&!/^renovaci[oó]n$/i.test(v))u[v]=1; });
  (ST.suertes||[]).forEach(function(s){ if(s.varMan)u[s.varMan]=1; }); return Object.keys(u).sort(); }
/* Gráfico «Área sembrada por variedad» (al final de Sembradas). Las mezclas se agrupan sin importar el orden: «CC 16-3205/CC 05-430» = «CC 05-430 + CC 16-3205». */
function claveVar(v){ if(!v)return ''; var p=v.split('/').map(function(x){return x.trim();}).filter(Boolean); p=p.filter(function(x,i){return p.indexOf(x)===i;}).sort(); return p.join(' + '); }
/* Torta de variedades. Colores fijos por variedad (orden por área en TODAS las sembradas): al filtrar Norte/Sur no cambian de color.
   Máximo 8 colores; las demás van juntas en «Otras variedades». «Sin variedad en el OSA» en gris claro. */
var VAR_COL=['#257de0','#f47230','#00b894','#f2a600','#ee7fac','#008a17','#6a4ce2','#ec4647'];
function coloresVariedad(){ var g={}; sembradas(ST.suertes||[],'').forEach(function(s){ var k=claveVar(variedadDe(s)); if(!k)return; var a=num(s.area); g[k]=(g[k]||0)+(isNaN(a)?0:a); });
  var m={}; Object.keys(g).sort(function(a,b){return g[b]-g[a]||a.localeCompare(b);}).forEach(function(k,i){ if(i<VAR_COL.length)m[k]=VAR_COL[i]; }); return m; }
function tortaVariedad(g,tot){ var col=coloresVariedad(), ot={n:0,a:0}, it=[];
  Object.keys(g).forEach(function(k){ if(k&&col[k])it.push({k:k,nom:k,c:col[k],a:g[k].a,n:g[k].n}); else if(k){ ot.a+=g[k].a; ot.n+=g[k].n; } });
  it.sort(function(a,b){return b.a-a.a||a.k.localeCompare(b.k);});
  if(ot.n)it.push({k:'~',nom:'Otras variedades',c:'#6F7B72',a:ot.a,n:ot.n});
  if(g[''])it.push({k:'',nom:'Sin variedad en el OSA',c:'#C9D3DD',a:g[''].a,n:g[''].n});
  /* Como en Riegos: el % va dentro de cada tajada; las tajadas pequeñas (< 5,5 %) llevan el valor afuera, con una línea. Tinta oscura sobre los colores claros. */
  var CLARO={'#f47230':1,'#00b894':1,'#f2a600':1,'#ee7fac':1,'#C9D3DD':1};
  var VW=520, VH=320, cx=VW/2, cy=VH/2, w=56, Ro=VH/2-14, R=Ro-w/2, C=2*Math.PI*R, a0=0, gap=it.length>1?2.5:0, et='', fu=[];
  var arcos=it.map(function(x){ var f=x.a/tot, L=f*C, d=Math.max(L-gap,.6), m=(a0+f/2)*2*Math.PI-Math.PI/2;
    var o='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="none" stroke="'+x.c+'" stroke-width="'+w+'" stroke-dasharray="'+d.toFixed(2)+' '+C.toFixed(2)+'" stroke-dashoffset="'+(-a0*C).toFixed(2)+'" transform="rotate(-90 '+cx+' '+cy+')"><title>'+esc(x.nom)+': '+nf(r2(x.a),2)+' ha · '+nf(f*100,1)+' %</title></circle>';
    if(f>=.055){ var tx=(cx+R*Math.cos(m)).toFixed(1), ty=(cy+R*Math.sin(m)+5).toFixed(1), fc='fill:'+(CLARO[x.c]?'#1A1F1C':'#fff');
      et+='<text x="'+tx+'" y="'+ty+'" text-anchor="middle" class="tp lp" style="'+fc+'">'+Math.round(f*100)+' %</text><text x="'+tx+'" y="'+ty+'" text-anchor="middle" class="tp la" style="'+fc+'">'+nf(x.a,0)+' ha</text>'; }
    else if(f>0)fu.push({m:m,c:x.c,t:nf(f*100,1)+' %',h:nf(x.a,1)+' ha'});
    a0+=f; return o; }).join('');
  /* etiquetas de afuera, por lado (izquierda/derecha), separadas para que no se monten */
  var fuera='';
  [-1,1].forEach(function(lado){
    var L=fu.filter(function(q){return (Math.cos(q.m)>=0?1:-1)===lado;}).map(function(q){return {q:q,y0:cy+(Ro+14)*Math.sin(q.m)};}).sort(function(a,b){return a.y0-b.y0;});
    var y=-1e9, i; L.forEach(function(e){ e.y=Math.max(e.y0,y+18,12); y=e.y; });
    for(i=L.length-1,y=VH-6+18;i>=0;i--){ if(L[i].y>y-18)L[i].y=y-18; y=L[i].y; }
    L.forEach(function(e){ var q=e.q, x1=cx+(Ro+1)*Math.cos(q.m), y1=cy+(Ro+1)*Math.sin(q.m), x2=cx+(Ro+12)*Math.cos(q.m), xe=cx+lado*(Ro+34);
      if(lado>0?x2>xe-6:x2<xe+6)x2=xe-lado*6;
      fuera+='<polyline points="'+x1.toFixed(1)+','+y1.toFixed(1)+' '+x2.toFixed(1)+','+e.y.toFixed(1)+' '+xe.toFixed(1)+','+e.y.toFixed(1)+'" class="tln"/>'+
        '<circle cx="'+xe.toFixed(1)+'" cy="'+e.y.toFixed(1)+'" r="4" fill="'+q.c+'"/>'+
        '<text x="'+(xe+lado*8).toFixed(1)+'" y="'+(e.y+5).toFixed(1)+'" text-anchor="'+(lado>0?'start':'end')+'" class="tfo lp">'+q.t+'</text>'+
        '<text x="'+(xe+lado*8).toFixed(1)+'" y="'+(e.y+5).toFixed(1)+'" text-anchor="'+(lado>0?'start':'end')+'" class="tfo la">'+q.h+'</text>'; });
  });
  var top=it[0]&&it[0].k&&it[0].k!=='~'?it[0]:null;
  return '<div class="aps-torta">'+
    '<div class="tg"><svg viewBox="0 0 '+VW+' '+VH+'" role="img" aria-label="Torta del área sembrada por variedad">'+arcos+et+fuera+
      '<text x="'+cx+'" y="'+(cy+4)+'" text-anchor="middle" class="tt">'+nf(tot,1)+'</text><text x="'+cx+'" y="'+(cy+26)+'" text-anchor="middle" class="ts">ha sembradas</text></svg></div>'+
    '<div class="tl">'+(top?'<p class="tlead"><b>'+esc(top.nom)+'</b> ocupa el <b>'+nf(top.a/tot*100,1)+' %</b> del área sembrada</p>':'')+
    '<ul class="aps-tley">'+it.map(function(x){ return '<li title="'+esc(x.nom)+': '+x.n+' suerte'+(x.n===1?'':'s')+'"><i style="background:'+x.c+'"></i><span class="vn">'+esc(x.nom)+'<small>'+x.n+' suerte'+(x.n===1?'':'s')+'</small></span><em>'+nf(r2(x.a),2)+' ha</em><b>'+nf(x.a/tot*100,1)+' %</b></li>'; }).join('')+'</ul></div></div>'; }
function grafVariedad(l,etq){ var tot=areaDe(l); if(!l.length||!tot)return '';
  var g={}; l.forEach(function(s){ var k=claveVar(variedadDe(s)); if(!g[k])g[k]={n:0,a:0}; var a=num(s.area); g[k].a+=isNaN(a)?0:a; g[k].n++; });
  var ks=Object.keys(g).sort(function(a,b){ if(!a)return 1; if(!b)return -1; return g[b].a-g[a].a||a.localeCompare(b); });
  var mx=Math.max.apply(null,ks.map(function(k){return g[k].a;}));
  var vt=U.varVista==='torta';
  return '<section class="aps-box aps-vgraf'+(vt?' torta':'')+(U.varUnidad==='ha'?' enha':'')+'"><div class="aps-vhd"><h2>Área sembrada por variedad <small>'+esc(etq)+' · '+nf(tot,2)+' ha · '+l.length+' suertes</small></h2>'+
    '<div class="aps-seg" role="group" aria-label="Tipo de gráfico"><button data-a="varVista" data-v="barras" aria-pressed="'+!vt+'">Barras</button><button data-a="varVista" data-v="torta" aria-pressed="'+vt+'">Torta</button></div>'+
    '<div class="aps-seg aps-vun" role="group" aria-label="Valores de la torta"><button data-a="varUnidad" data-v="pct" aria-pressed="'+(U.varUnidad!=='ha')+'">%</button><button data-a="varUnidad" data-v="ha" aria-pressed="'+(U.varUnidad==='ha')+'">ha</button></div></div>'+
    tortaVariedad(g,tot)+
    '<div class="aps-var" role="img" aria-label="Área sembrada por variedad">'+ks.map(function(k){ var a=r2(g[k].a), p=a/tot*100, nom=k||'Sin variedad en el OSA';
      return '<div class="vr'+(k?'':' sin')+'" title="'+esc(nom)+': '+nf(a,2)+' ha · '+nf(p,1)+' % · '+g[k].n+' suerte'+(g[k].n===1?'':'s')+'"><span class="vn">'+esc(nom)+'</span>'+
        '<span class="vb"><i style="width:'+Math.max(a/mx*100,1).toFixed(1)+'%"></i></span><span class="vv"><b>'+nf(a,2)+' ha</b> <em>'+nf(p,1)+' %</em></span></div>'; }).join('')+'</div>'+
    '<p class="aps-note">Porcentaje sobre el área sembrada que se ve arriba. Las mezclas (dos variedades en la misma suerte) van aparte, como su propia variedad.'+(g['']?' «Sin variedad en el OSA»: se llena al cargar un OSA más reciente.':'')+'</p></section>'; }
/* Variedad en una celda o en una fila del celular */
function varTx(s){ var v=variedadDe(s); return v?esc(v).replace(/\//g,'/<wbr>')+(esVarMano(s)?' <span class="man" title="Escrita a mano · se reemplaza con el próximo OSA" aria-label="escrita a mano">✎</span>':''):''; }
function ponerVar(s){ return puede('cambiar_labor')&&U.cierre==null?'<button type="button" class="aps-addvar" data-s="'+s.id+'" data-var="1" title="El OSA no trae variedad para este lote">✎ Poner variedad</button>':'<span class="aps-sinvar" title="Este lote no trae variedad en el OSA cargado. Se llena al cargar un OSA más reciente.">—</span>'; }
function vSembradas(list){
  var f=filtra(list);
  return '<div class="aps-dos s'+(U.zona?' una':'')+'">'+(U.zona?[U.zona]:ZONAS).map(function(z){ var l=sembradas(f,z);
    return '<section class="aps-box ras">'+cabZona(z,l)+(l.length?
      '<div class="aps-tw solo-comp"><table><thead><tr><th>Lote</th><th>Variedad</th><th class="n">Área</th><th class="c">Sembrada el</th></tr></thead><tbody>'+
      l.map(function(s){return '<tr class="ck" data-s="'+s.id+'"><td><button class="lo">'+esc(s.lote)+'</button><small>'+subLote(s)+'</small></td><td class="va">'+(varTx(s)||ponerVar(s))+'</td><td class="n"><b>'+nf(num(s.area),2)+'</b></td><td class="c">'+(typeof s.fs==='number'?fdate(s.fs):'—')+'</td></tr>';}).join('')+
      '<tr class="tot"><td colspan="2">Total</td><td class="n">'+nf(areaDe(l),2)+'</td><td></td></tr></tbody></table></div>'+
      '<div class="solo-cel lis">'+l.map(function(s){ var v=varTx(s); return '<div class="fi"><button class="aps-li" data-s="'+s.id+'"><b class="lo">'+esc(s.lote)+'</b><span class="x">'+(v?'<b>'+v+'</b>':'')+'<small>'+subLote(s)+'</small></span><span class="de"><b>'+nf(num(s.area),2)+' ha</b><small>'+(typeof s.fs==='number'?fdate(s.fs):'—')+'</small></span></button>'+(v?'':ponerVar(s))+'</div>'; }).join('')+'</div>':'<p class="aps-empty">'+(U.q?'Ninguna con esa búsqueda':'Ninguna')+'</p>')+'</section>'; }).join('')+'</div>'+grafVariedad(sembradas(f,U.zona||''),U.zona?'Zona '+U.zona:'Norte y Sur');
}
function vHistorial(){
  return '<section class="aps-box"><h2>Historial de cambios <small>'+ST.log.length+'</small></h2>'+(ST.log.length?'<div class="aps-log">'+ST.log.slice(0,300).map(function(x){
    return '<div><b>Lote '+esc(x.lote)+'</b> ('+esc(x.zona||'')+') · '+esc(x.campo)+': '+(x.antes!==''?esc(x.antes)+' → ':'')+'<b>'+esc(x.despues)+'</b><br><small>'+esc(x.u)+' · '+esc((x.t||'').slice(0,16).replace('T',' '))+'</small></div>';}).join('')+'</div>':'<p class="aps-empty">Todavía no hay cambios.</p>')+
    '<p class="aps-note">Maestro de lotes: '+esc(ST.maestro.nombre||'—')+' · '+(ST.maestro.rows||[]).length+' lotes.</p></section>';
}

/* ---------- Ficha de una suerte ---------- */
var drawer=document.createElement('div'); drawer.className='aps-drawer'; drawer.hidden=true; drawer.setAttribute('role','dialog'); drawer.setAttribute('aria-modal','true'); drawer.setAttribute('aria-label','Ficha del lote'); document.body.appendChild(drawer);
var velo=document.createElement('div'); velo.className='aps-velo'; document.body.appendChild(velo); /* fondo de la ficha: se ve solo mientras está abierta (estilo.js) */
function suerteById(id){ for(var i=0;i<ST.suertes.length;i++)if(ST.suertes[i].id===id)return ST.suertes[i]; return null; }
function opcionesLabor(sel){ return LABORES.map(function(l,i){return '<option value="'+esc(l)+'"'+(l===sel?' selected':'')+'>'+(i===0?'':i+'. ')+esc(l)+'</option>';}).join(''); }
function renderDrawer(){
  var s=U.sel&&suerteById(U.sel); if(!s||root.hidden){ drawer.hidden=true; return; }
  drawer.hidden=false; var lu=lucro(s), cl=puede('cambiar_labor'), cd=puede('corregir_datos'), nx=LABORES[pasoLabor(s.labor)+1];
  var aT=areaTxt(s).split(' '), sem=s.labor===SEMBRADA, av=s.labor===SIEMBRA?avance(s):null, vO=variedadOSA(s.lote);
  var h='<div class="aps-dh"><button class="aps-btn lt atras" data-d="cerrar" aria-label="Volver">'+ic('atras',22)+'</button><h2><span class="lo1">Lote </span>'+esc(s.lote)+'<small>'+[s.suerte,s.sector,s.hda!==s.sector?s.hda:'','Zona '+s.zona].filter(Boolean).map(esc).join(' · ')+'</small></h2>'+dib('pm')+'<button class="aps-btn lt cer" data-d="cerrar">'+ic('x',18)+'Cerrar</button></div><div class="aps-db"><div class="c1">'+
    '<div class="q4'+(sem?' q5':'')+'"><div><small>Área</small><b>'+aT[0]+'</b><small>'+esc(aT.slice(1).join(' '))+'</small></div>'+
    (sem?'<div><small>Sembrada el</small><b class="f">'+(typeof s.fs==='number'?fdate(s.fs):'—')+'</b></div>':'<div><small>Días lucro</small><b>'+(lu==null?'—':lu)+'</b><small>días</small></div>')+
    '<div><small>Fecha de corte</small><b class="f">'+(typeof s.fc==='number'?fdate(s.fc):'—')+'</b>'+(sem&&lu!=null?'<small>'+lu+' días lucro</small>':'')+'</div>'+
    (sem?'<div class="vv"><small>Variedad</small><b class="f">'+(varTx(s)||(cl?'Sin variedad · escríbala abajo':'Sin variedad'))+'</b></div>':'')+'</div>'+
    '<div><p class="mu">Labor actual</p><h3 class="'+(s.labor===SURCADA?'sur':'')+'">'+esc(s.labor)+'</h3>'+pasos(s.labor)+'</div>';
  if(s.labor===SIEMBRA)h+='<div class="aps-av"><span>'+(av?'Sembradas '+nf(av.ha,2)+' de '+nf(num(s.area),2)+' ha · '+av.pct+'%'+(asAntes(s)>0?' ('+nf(asAntes(s),2)+' ha de '+(ST.anio-1)+')':'')+'</span><span class="br1"><i style="width:'+Math.min(100,av.pct)+'%"></i>':'Falta escribir el área sembrada')+'</span></div>';
  if(cl){ if(nx)h+='<button class="aps-btn oro big" data-d="avanzar">Pasar a: '+esc(nx)+ic('der',20)+'</button>';
    h+='<div class="aps-f"><label for="dLab">'+(nx?'O escoja otra labor':'Cambiar la labor')+'</label><select id="dLab">'+opcionesLabor(s.labor)+'</select></div>'+
      '<div class="aps-f" id="dFsW"'+(s.labor===SEMBRADA?'':' hidden')+'><label for="dFs">Fecha de siembra</label><input id="dFs" type="date" value="'+isoOf(typeof s.fs==='number'?s.fs:todaySerial())+'"></div>'+
      '<div class="aps-f" id="dVaW"'+(s.labor===SEMBRADA?'':' hidden')+'>'+(vO?'<label>Variedad</label><p class="aps-varosa">'+esc(vO)+' <small>· del OSA</small></p>':
        '<label for="dVa">Variedad <small>(el OSA no la trae)</small></label><input id="dVa" list="dVaL" autocomplete="off" autocapitalize="characters" placeholder="Ej. CC 16-3205" value="'+esc(s.varMan||'')+'">'+
        '<datalist id="dVaL">'+listaVariedades().map(function(v){return '<option value="'+esc(v)+'">';}).join('')+'</datalist><small>Opcional. Si son dos, sepárelas con «/». Cuando llegue un OSA que la traiga, se usa la del OSA.</small>')+'</div>'+
      '<div class="aps-f" id="dAsW"'+(s.labor===SIEMBRA?'':' hidden')+'><label for="dAs">Área sembrada (ha)</label><input id="dAs" inputmode="decimal" placeholder="Ej. 8,5" value="'+esc(s.as==null?'':String(s.as).replace('.',','))+'"><small id="dAsP">'+pctTxt(s.as,s.area)+'</small></div>'; }
  h+='</div><div class="c2">';
  if(cl||cd)h+='<div class="aps-f"><label for="dNo">Nota</label><textarea id="dNo" placeholder="Opcional">'+esc(s.nota||'')+'</textarea></div><button class="aps-btn lt pri big" data-d="guardar">'+ic('ok',20)+'Guardar cambios</button>';
  else if(s.nota)h+='<div><p class="mu">Nota</p>'+notaTx(s)+'</div>';
  if(cd)h+='<details class="aps-pl"><summary>'+ic('lap',24)+'<span><b>Corregir datos</b><small>Fecha de corte, área, sector, suerte y zona</small></span>'+ic('der',20)+'</summary><div class="aps-plb">'+'<div class="aps-g2"><div class="aps-f"><label for="dFc">Fecha de corte</label><input id="dFc" type="date" value="'+isoOf(s.fc)+'"></div><div class="aps-f"><label for="dAr">Área (ha)</label><input id="dAr" inputmode="decimal" value="'+esc(s.area==null?'':String(s.area).replace('.',','))+'"></div></div>'+
    '<div class="aps-g2"><div class="aps-f"><label for="dSec">Sector</label><input id="dSec" value="'+esc(s.sector)+'"></div><div class="aps-f"><label for="dSu">Suerte Ing.</label><input id="dSu" value="'+esc(s.suerte||'')+'"></div></div>'+
    '<div class="aps-f"><label for="dZo">Zona</label><select id="dZo">'+ZONAS.map(function(z){return '<option'+(s.zona===z?' selected':'')+'>'+z+'</option>';}).join('')+'</select></div><button class="aps-btn lt big" data-d="guardar">'+ic('ok',20)+'Guardar corrección</button></div></details>';
  var hs=ST.log.filter(function(x){return loteKey(x.lote)===loteKey(s.lote);}).slice(0,12);
  h+='<div class="aps-log"><b>Historial de esta suerte</b>'+(hs.length?hs.map(function(x){return '<div>'+esc(x.campo)+': '+(x.antes!==''?esc(x.antes)+' → ':'')+'<b>'+esc(x.despues)+'</b><br><small>'+esc(x.u)+' · '+esc((x.t||'').slice(0,16).replace('T',' '))+'</small></div>';}).join(''):'<small>Viene del Resumen APS.xlsx; sin cambios en la app.</small>')+'</div>';
  if(puede('quitar_suerte'))h+='<button class="aps-btn lt bad quitar" data-d="quitar">Quitar del informe</button>';
  h+='</div>';
  drawer.innerHTML=h+'</div>';
}
function pctTxt(as,area){ var x=num(as), a=num(area); if(isNaN(x)||isNaN(a)||a<=0)return 'Escriba cuántas hectáreas ya se sembraron de las '+nf(num(area),2)+' ha.'; return 'Avance: '+Math.round(x/a*100)+'% de '+nf(a,2)+' ha'; }
/* Valida el área sembrada de «Siembra en proceso»: mayor que 0 y menor que el área de la suerte (si ya es toda, la labor es «Sembrada») */
function validaAs(v,area,ant){ var x=num(v), a=num(area), p=num(ant); if(isNaN(x)||x<=0)return 'Escriba el área sembrada (ha)'; if(!isNaN(p)&&p>0&&x<p)return 'No puede ser menos de lo ya sembrado el año pasado ('+nf(p,2)+' ha). Escriba el total sembrado hasta hoy.'; if(!isNaN(a)&&x>=a)return 'El área sembrada es igual o mayor al área de la suerte: escoja la labor «Sembrada»'; return ''; }
function guardarFicha(avanzar){
  var s=suerteById(U.sel); if(!s)return; var g=function(id){return drawer.querySelector('#'+id);}, n=0;
  var labN=g('dLab')?(avanzar?LABORES[pasoLabor(s.labor)+1]:g('dLab').value):s.labor;
  if(labN===SIEMBRA){ var err=validaAs(g('dAs')?g('dAs').value:s.as,g('dAr')?g('dAr').value:s.area,s.asAnt); if(err){ toast(err); var f=g('dAs'); if(f)f.focus(); return; } }
  function set(campo,etq,v,mark){ if(String(v==null?'':v)===String(s[campo]==null?'':s[campo]))return; logAdd(s,etq,campo==='fc'||campo==='fs'?(typeof s[campo]==='number'?fdmy(s[campo]):''):s[campo],campo==='fc'||campo==='fs'?(typeof v==='number'?fdmy(v):''):v); s[campo]=v; if(mark)s.ed[campo]=1; n++; }
  if(g('dFc')){ var fc=serialOfIso(g('dFc').value); if(fc!=null&&fc>todaySerial()){toast('La fecha de corte no puede ser futura');return;} set('fc','Fecha de corte',fc,1); }
  if(g('dAr')){ var a=num(g('dAr').value); if(isNaN(a)||a<=0){toast('Escriba un área válida');return;} if(Math.abs(r2(a)-num(s.area))>0.005)delete s.ac; set('area','Área (ha)',r2(a),1); }
  if(g('dSec'))set('sector','Sector',g('dSec').value.trim(),1);
  if(g('dSu'))set('suerte','Suerte Ing.',g('dSu').value.trim(),1);
  if(g('dZo'))set('zona','Zona',g('dZo').value,1);
  if(g('dNo'))set('nota','Nota',g('dNo').value.trim());
  if(g('dLab')){ var lab=avanzar?LABORES[pasoLabor(s.labor)+1]:g('dLab').value;
    if(lab&&lab!==s.labor){ set('labor','Labor actual',lab); s.hist=s.hist||[]; s.hist.push({labor:lab,t:new Date().toISOString(),u:usuario()}); }
    if(s.labor===SEMBRADA){ var fs=g('dFs')&&g('dFs').value?serialOfIso(g('dFs').value):todaySerial(); set('fs','Fecha de siembra',fs);
      if(g('dVa')){ var vm=normVar(g('dVa').value); if(vm!==(s.varMan||'')){ logAdd(s,'Variedad (a mano)',s.varMan||'',vm); if(vm)s.varMan=vm; else delete s.varMan; n++; } } } else if(s.fs!=null){ s.fs=null; }
    if(s.labor===SIEMBRA){ set('as','Área sembrada (ha)',r2(num(g('dAs')?g('dAs').value:s.as))); } else if(s.as!=null){ s.as=null; } }
  save(); toast(n?'Cambios guardados':'Sin cambios'); render();
}
drawer.addEventListener('click',function(ev){ var t=ev.target.closest('[data-d]'); if(!t)return; var a=t.getAttribute('data-d');
  if(a==='cerrar'){U.sel=null;renderDrawer();return;}
  if(a==='guardar'){guardarFicha(false);return;}
  if(a==='avanzar'){ var su=suerteById(U.sel);
    /* Al pasar a «Siembra en proceso» primero se pide el área sembrada */
    if(su&&LABORES[pasoLabor(su.labor)+1]===SIEMBRA){ var sel=drawer.querySelector('#dLab'), w=drawer.querySelector('#dAsW'), f=drawer.querySelector('#dAs');
      if(f&&!validaAs(f.value,su.area,su.asAnt)){ guardarFicha(true); return; }
      if(sel)sel.value=SIEMBRA; if(w)w.hidden=false; var fw=drawer.querySelector('#dFsW'); if(fw)fw.hidden=true; if(f){f.focus(); w.scrollIntoView({block:'center'});} toast('Escriba el área sembrada y toque «Guardar cambios»'); return; }
    guardarFicha(true); return; }
  if(a==='quitar'){ var s=suerteById(U.sel); U.modal={tipo:'confirm',msg:'¿Quitar el lote '+s.lote+' del Resumen APS? Se puede volver a ingresar después.',ok:'Sí, quitar',fn:function(){ logAdd(s,'Quitada del informe',s.labor,''); ST.suertes=ST.suertes.filter(function(x){return x.id!==s.id;}); U.sel=null; save(); toast('Lote '+s.lote+' quitado'); }}; renderModal(); } });
drawer.addEventListener('change',function(ev){ if(ev.target.id==='dLab'){ var w=drawer.querySelector('#dFsW'); if(w)w.hidden=ev.target.value!==SEMBRADA;
  var wv=drawer.querySelector('#dVaW'); if(wv)wv.hidden=ev.target.value!==SEMBRADA;
  var wa=drawer.querySelector('#dAsW'); if(wa){ wa.hidden=ev.target.value!==SIEMBRA; if(!wa.hidden){ var f=drawer.querySelector('#dAs'); if(f)f.focus(); } } } });
drawer.addEventListener('input',function(ev){ if(ev.target.id==='dAs'||ev.target.id==='dAr'){ var s=suerteById(U.sel), p=drawer.querySelector('#dAsP'), f=drawer.querySelector('#dAs'), ar=drawer.querySelector('#dAr');
  if(s&&p&&f)p.textContent=pctTxt(f.value,ar?ar.value:s.area); } });

/* ---------- Modales: ingresar suerte, menú, imagen, confirmación ---------- */
var modal=document.createElement('div'); modal.className='aps-modal'; modal.hidden=true; document.body.appendChild(modal);
function nuevaSuerte(){ U.modal={tipo:'nueva',d:{lote:'',labor:'',fc:'',area:'',as:'',nota:'',man:{}}}; renderModal(); setTimeout(function(){var i=modal.querySelector('#nLote');if(i)i.focus();},50); }
function renderModal(){
  var m=U.modal; if(!m||root.hidden){ modal.hidden=true; modal.innerHTML=''; return; } modal.hidden=false; var h='';
  if(m.tipo==='nueva'){ var d=m.d, o=d.pick?deMaestro(d.pick):null, ya=null; /* el lote del maestro se escoge SIEMPRE tocándolo en la lista, aunque se escriba completo */
    h='<div class="aps-mc"><h2>Ingresar suerte</h2><div class="aps-f"><label for="nLote">Lote</label><input id="nLote" value="'+esc(d.lote)+'" autocomplete="off" placeholder="Ej. 337 o 284B" autocapitalize="characters"><small>Escriba el número del lote; la app trae el resto del maestro.</small></div>';
    /* Sugerencias: TODOS los lotes del maestro que empiezan por lo escrito, en orden numérico (antes se cortaba en 6 y se perdían lotes como 137 o 172) */
    var sug=[];
    if(d.lote&&!d.pick){ var w=loteKey(d.lote), enInf={}; ST.suertes.forEach(function(s){enInf[loteKey(s.lote)]=1;});
      sug=(ST.maestro.rows||[]).filter(function(r){return loteKey(r[3]).indexOf(w)===0;}).sort(function(a,b){ var x=parseInt(loteKey(a[3]),10)||0, y=parseInt(loteKey(b[3]),10)||0; return x-y||(loteKey(a[3])<loteKey(b[3])?-1:1); });
      if(sug.length)h+='<p class="aps-note">'+sug.length+' lote'+(sug.length>1?'s':'')+' del maestro '+(sug.length>1?'empiezan':'empieza')+' por «'+esc(d.lote)+'». Toque el suyo o siga escribiendo:</p><div class="sug">'+sug.map(function(r){ var y=enInf[loteKey(r[3])]; return '<button data-n="sug" data-l="'+esc(r[3])+'"><b>'+esc(r[3])+'</b> · '+esc(r[0])+' · '+esc(r[2])+' · '+esc(r[4]||'sin suerte')+' · '+nf(r[5],2)+' ha'+(y?' <em>(ya está en el informe)</em>':'')+'</button>';}).join('')+'</div>'; }
    var clave=d.pick||(sug.length?'':d.lote); ya=clave?ST.suertes.filter(function(s){return loteKey(s.lote)===loteKey(clave);})[0]:null;
    if(ya)h+='<div class="aps-warn">El lote '+esc(ya.lote)+' ya está en el informe ('+esc(ya.labor)+'). <button class="aps-btn lt" data-n="abrir" data-s="'+ya.id+'">Abrir su ficha</button></div>';
    else if(o){ h+='<dl class="aps-info"><dt>Zona</dt><dd>'+esc(o.zona)+'</dd><dt>Hacienda</dt><dd>'+esc(o.hda)+'</dd><dt>Sector</dt><dd>'+esc(o.sector)+'</dd><dt>Suerte Ing.</dt><dd>'+esc(o.suerte||'(vacía en el OSA)')+'</dd><dt>Área del maestro</dt><dd>'+nf(o.area,2)+' ha'+(campoDe(o.lote)?' · de campo '+nf(campoDe(o.lote).a,2)+' ha':'')+'</dd></dl>'; }
    else if(d.lote&&!d.pick&&!sug.length){ h+='<div class="aps-warn">Ese lote no está en el maestro. Escriba los datos a mano.</div><div class="aps-g2"><div class="aps-f"><label for="nHda">Hacienda</label><input id="nHda" value="'+esc(d.man.hda||'')+'"></div><div class="aps-f"><label for="nSec">Sector</label><input id="nSec" value="'+esc(d.man.sector||'')+'"></div></div>'+
      '<div class="aps-g2"><div class="aps-f"><label for="nSu">Suerte Ing.</label><input id="nSu" value="'+esc(d.man.suerte||'')+'"></div><div class="aps-f"><label for="nZo">Zona</label><select id="nZo">'+ZONAS.map(function(z){return '<option'+(d.man.zona===z?' selected':'')+'>'+z+'</option>';}).join('')+'</select></div></div>'; }
    var listo=d.lote&&!ya&&(o||!sug.length);
    if(listo){ h+='<div class="aps-f"><label for="nLab">Labor actual</label><select id="nLab"><option value="">— Escoja la labor —</option>'+opcionesLabor(d.labor)+'</select></div>'+
      '<div class="aps-f" id="nAsW"'+(d.labor===SIEMBRA?'':' hidden')+'><label for="nAs">Área sembrada (ha)</label><input id="nAs" inputmode="decimal" placeholder="Ej. 8,5" value="'+esc(d.as||'')+'"><small>Cuántas hectáreas de la suerte ya están sembradas</small></div>'+
      '<div class="aps-g2"><div class="aps-f"><label for="nFc">Fecha de corte</label><input id="nFc" type="date" value="'+esc(d.fc)+'" max="'+isoOf(todaySerial())+'"></div><div class="aps-f"><label for="nAr">Área (ha)</label><input id="nAr" inputmode="decimal" value="'+esc(d.area!==''?d.area:(o?String((campoDe(o.lote)||{a:o.area}).a).replace('.',','):''))+'"></div></div>'+
      '<div class="aps-f"><label for="nNo">Nota (opcional)</label><textarea id="nNo">'+esc(d.nota)+'</textarea></div>'; }
    h+='<div class="aps-row"><button class="aps-btn lt" data-n="cancelar">Cancelar</button>'+(listo?'<button class="aps-btn lt pri" data-n="guardar" style="flex:1">'+ic('ok',20)+'Guardar suerte</button>':'')+'</div></div>';
  }
  else if(m.tipo==='menu'){ h='<div class="aps-mc"><h2>Más opciones</h2><div class="aps-menu">'+
      '<div class="solo-cel">'+(puede('ingresar_suerte')&&!VISTA?'<button class="aps-btn lt big" data-n="nueva">'+ic('mas',22)+'Ingresar suerte</button>':'')+(puede('descargar_excel')?'<button class="aps-btn lt big" data-n="excel">'+ic('baja',22)+'Descargar Excel</button><button class="aps-btn lt big" data-n="imagen">'+ic('img',22)+'Imagen</button>':'')+'</div>'+
      (puedeCerrar()?'<button class="aps-btn lt big" data-n="cierre">'+ic('llave',22)+'Cerrar año '+ST.anio+'</button><p class="aps-note">Guarda la foto de fin de año, descarga Excel e imagen y arranca '+(ST.anio+1)+' con el área sembrada en 0.</p>':ultimoCierreHTML())+
      (puede('cargar_osa')?'<button class="aps-btn lt big" data-n="osa">'+ic('sube',22)+'Cargar OSA nuevo (maestro de lotes)</button><p class="aps-note">Actual: '+esc(ST.maestro.nombre||'—')+'. Solo actualiza sector, suerte y área del maestro; las fechas y labores siguen siendo las suyas.</p>':'')+
      (window.CLAPP&&window.CLAPP.puede&&window.CLAPP.puede('administrar_usuarios')?'<button class="aps-btn lt big" data-n="usuarios">'+ic('gente',22)+'Usuarios y permisos</button>':'')+
      (window.CLAPP&&window.CLAPP.alMenu?'<button class="aps-btn lt big" data-n="salir">'+ic('salir',22)+'Salir al menú de aplicaciones</button>':'')+
      '</div><div class="aps-row"><button class="aps-btn lt" data-n="cancelar">Cerrar</button></div></div>'; }
  else if(m.tipo==='imagen'){ h='<div class="aps-mc wide"><h2>Imagen para WhatsApp</h2><div class="aps-prev"><img alt="Vista previa del Resumen APS" src="'+m.url+'"></div><div class="aps-row"><button class="aps-btn lt" data-n="cancelar">Cerrar</button><button class="aps-btn lt" data-n="bajarImg">'+ic('img',20)+'Imagen</button><button class="aps-btn lt" data-n="bajarPdf">'+ic('pdf',20)+'PDF</button><button class="aps-btn lt pri" data-n="compartir" style="flex:1">'+(puedeCompartir()?'Compartir':'Copiar para WhatsApp')+'</button></div></div>'; }
  else if(m.tipo==='cierre'){ h=htmlConfirmaCierre(); }
  else if(m.tipo==='areas'){ var la=areasPorRevisar(); h='<div class="aps-mc"><h2>Áreas por actualizar</h2><p>Estas suertes tienen un área distinta a la vigente. Lo que va en proceso sale marcado: quite la marca de lo que no quiera cambiar. En las ya sembradas escoja usted el área. Los años cerrados no cambian.</p>'+
      la.map(function(x){ var s=x.s; if(x.sem)return filaSem(x); return '<label style="display:flex;gap:10px;align-items:center;min-height:52px;padding:6px 0;border-bottom:1px solid var(--line);cursor:pointer"><input type="checkbox" data-ar="'+esc(s.id)+'"'+(x.no?' disabled':' checked')+' style="width:24px;height:24px;flex:0 0 auto"><span><b>Lote '+esc(s.lote)+'</b> · '+esc(s.sector||s.hda)+' · '+esc(s.labor)+'<br>'+nf(num(s.area),2)+' → <b>'+nf(x.v.a,2)+' ha</b> '+(x.v.campo?'(campo)'+(areaOSA(s.lote)!=null?' · OSA '+nf(areaOSA(s.lote),2)+' ha':''):'(OSA)')+(x.no?'<br><small>Ya tiene '+nf(asTot(s),2)+' ha sembradas: corríjala en la ficha.</small>':'')+'</span></label>'; }).join('')+
      '<div class="aps-row"><button class="aps-btn lt" data-n="cancelar">Después</button><button class="aps-btn lt pri" data-n="areasOk" style="flex:1">Actualizar las marcadas</button></div></div>'; }
  else if(m.tipo==='difvar'){ h='<div class="aps-mc"><h2>Variedad distinta en el OSA nuevo</h2><p>Estas suertes tenían una variedad escrita a mano y el OSA nuevo trae otra. Desde ahora la app usa la del OSA; revise cuál es la correcta.</p>'+
    '<div class="aps-tw"><table><thead><tr><th>Lote</th><th>Zona</th><th>Escrita a mano</th><th>OSA nuevo (se usa)</th></tr></thead><tbody>'+
    m.l.map(function(x){return '<tr><td><b>'+esc(x.lote)+'</b></td><td>'+esc(x.zona||'')+'</td><td class="aps-sinvar">'+esc(x.mano)+'</td><td><b>'+esc(x.osa)+'</b></td></tr>';}).join('')+
    '</tbody></table></div><p class="aps-note">Queda anotado en el Historial de cada suerte.</p><button class="aps-btn lt pri big" data-n="cancelar">Entendido</button></div>'; }
  else if(m.tipo==='confirm'){ h='<div class="aps-mc"><h2>Confirmar</h2><p>'+esc(m.msg)+'</p><div class="aps-row"><button class="aps-btn lt" data-n="cancelar">Cancelar</button><button class="aps-btn lt bad" data-n="okConf" style="flex:1">'+esc(m.ok)+'</button></div></div>'; }
  modal.innerHTML=h;
}
function leerNueva(){ var d=U.modal.d, g=function(id){return modal.querySelector('#'+id);};
  if(g('nLab'))d.labor=g('nLab').value; if(g('nFc'))d.fc=g('nFc').value; if(g('nAr'))d.area=g('nAr').value; if(g('nAs'))d.as=g('nAs').value; if(g('nNo'))d.nota=g('nNo').value;
  if(g('nHda'))d.man.hda=g('nHda').value.trim(); if(g('nSec'))d.man.sector=g('nSec').value.trim(); if(g('nSu'))d.man.suerte=g('nSu').value.trim(); if(g('nZo'))d.man.zona=g('nZo').value; }
function guardarNueva(){
  leerNueva(); var d=U.modal.d, o=d.pick?deMaestro(d.pick):null;
  if(!d.labor){toast('Escoja la labor actual');return;}
  var fc=serialOfIso(d.fc); if(fc==null&&d.labor!==SEMBRADA){toast('Escriba la fecha de corte');return;} if(fc!=null&&fc>todaySerial()){toast('La fecha de corte no puede ser futura');return;}
  var a=num(d.area); if(isNaN(a)||a<=0){toast('Escriba el área en hectáreas');return;}
  if(!o&&!d.man.sector){toast('Escriba el sector');return;}
  if(d.labor===SIEMBRA){ var ea=validaAs(d.as,a); if(ea){toast(ea);var fa=modal.querySelector('#nAs');if(fa)fa.focus();return;} }
  var s={id:uid(),lote:o?o.lote:String(d.lote).trim().toUpperCase(),hda:o?o.hda:(d.man.hda||''),sector:o?o.sector:d.man.sector,suerte:o?(o.suerte||''):(d.man.suerte||''),area:r2(a),zona:o?o.zona:(d.man.zona||'Norte'),
    labor:d.labor,fc:fc,fs:d.labor===SEMBRADA?todaySerial():null,as:d.labor===SIEMBRA?r2(num(d.as)):null,nota:(d.nota||'').trim(),ed:o?(r2(a)!==r2(o.area)?{area:1}:{}):{sector:1,suerte:1,hda:1},hist:[{labor:d.labor,t:new Date().toISOString(),u:usuario()}]};
  var cN=campoDe(s.lote); if(cN&&Math.abs(cN.a-s.area)<=0.005){ s.ac={org:cN.org,fm:cN.fm}; delete s.ed.area; }
  ST.suertes.push(s); logAdd(s,'Suerte ingresada','',s.labor+(s.as!=null?' ('+nf(s.as,2)+' ha sembradas)':'')+(fc!=null?' · corte '+fdmy(fc):'')); save();
  U.modal=null; U.tab=s.labor===SEMBRADA?'sembradas':'proceso'; U.zona=''; U.q=''; render(); toast('Lote '+s.lote+' agregado a Zona '+s.zona);
}
modal.addEventListener('click',function(ev){
  if(ev.target===modal){ U.modal=null; renderModal(); return; }
  var t=ev.target.closest('[data-n]'); if(!t)return; var a=t.getAttribute('data-n'), m=U.modal;
  if(a==='cancelar'){ if(m&&m.url)URL.revokeObjectURL(m.url); U.modal=null; renderModal(); return; }
  if(a==='guardar'){ guardarNueva(); return; }
  if(a==='areasOk'){ if(!puede('corregir_datos'))return; var mk={}, nA=0; [].forEach.call(modal.querySelectorAll('[data-ar]:checked'),function(c){ mk[c.getAttribute('data-ar')]=1; });
    var ds={}, nD=0; [].forEach.call(modal.querySelectorAll('[data-ars]:checked'),function(c){ ds[c.getAttribute('data-ars')]=c.value; });
    areasPorRevisar().forEach(function(x){ if(x.sem){ if(ds[x.s.id]==='dejar'){ x.s.aOk=x.v.a; logAdd(x.s,'Área (ha) sembrada: se deja como estaba','vigente '+nf(x.v.a,2),x.s.area); nD++; return; } if(ds[x.s.id]!=='pasar')return; } else if(!mk[x.s.id]||x.no)return; ponerArea(x.s,x.v,x.v.campo?'(área de campo)':'(OSA)'); nA++; });
    if(!nA&&!nD){ toast('No hay suertes marcadas'); return; } U.modal=null; save(); renderModal(); render(); toast([nA?nA+(nA===1?' suerte actualizada':' suertes actualizadas')+' con el área vigente':'',nD?nD+(nD===1?' sembrada se deja':' sembradas se dejan')+' como estaba'+(nD===1?'':'n'):''].filter(Boolean).join(' · ')); return; }
  if(a==='sug'){ leerNueva(); m.d.lote=t.getAttribute('data-l'); m.d.pick=m.d.lote; m.d.area=''; renderModal(); var l=modal.querySelector('#nLab'); if(l)l.focus(); return; }
  if(a==='abrir'){ U.modal=null; U.sel=t.getAttribute('data-s'); renderModal(); renderDrawer(); return; }
  if(a==='nueva'||a==='excel'||a==='imagen'){ U.modal=null; renderModal(); accion(a); return; }
  if(a==='cierre'){ U.modal={tipo:'cierre'}; renderModal(); return; }
  if(a==='okCierre'){ if(t.disabled)return; t.disabled=true; t.textContent='Cerrando…'; setTimeout(cerrarAnio,30); return; }
  if(a==='osa'){ U.modal=null; renderModal(); fileIn.click(); return; }
  if(a==='usuarios'){ U.modal=null; renderModal(); ocultar(); window.CLAPP.abrirAdmin(); return; }
  if(a==='salir'){ U.modal=null; renderModal(); window.CLAPP.alMenu(); return; }
  if(a==='bajarImg'){ descargarImg(); return; }
  if(a==='bajarPdf'){ descargarPdf(); return; }
  if(a==='compartir'){ compartirImg(); return; }
  if(a==='okConf'){ var fn=m.fn; U.modal=null; fn(); render(); return; }
});
modal.addEventListener('change',function(ev){ if(ev.target.id==='nLab'){ var w=modal.querySelector('#nAsW'); if(w){ w.hidden=ev.target.value!==SIEMBRA; if(!w.hidden){ var f=modal.querySelector('#nAs'); if(f)f.focus(); } } } });
modal.addEventListener('input',function(ev){
  if(ev.target.id==='nLote'&&U.modal&&U.modal.tipo==='nueva'){ leerNueva(); U.modal.d.lote=ev.target.value; U.modal.d.pick=''; U.modal.d.area=''; clearTimeout(modal._t);
    modal._t=setTimeout(function(){ renderModal(); var i=modal.querySelector('#nLote'); if(i){i.focus(); i.setSelectionRange(i.value.length,i.value.length);} },250); }
});

root.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-a],[data-tab],[data-z],[data-s]'); if(!t)return; var x;
  if((x=t.getAttribute('data-tab'))){ U.tab=x; render(); return; }
  if(t.hasAttribute('data-z')){ U.zona=t.getAttribute('data-z'); render(); return; }
  if((x=t.getAttribute('data-s'))){ if(U.cierre!=null){ toast('Cierre '+U.cierre+': solo consulta'); return; } U.sel=x; renderDrawer();
    if(t.hasAttribute('data-var')){ var fv=drawer.querySelector('#dVa'); if(fv){ var w=drawer.querySelector('#dVaW'); setTimeout(function(){ w.scrollIntoView({block:'center'}); fv.focus(); },60); } } return; }
  accion(t.getAttribute('data-a'),t);
});
function accion(x,t){
  if(x==='nueva')nuevaSuerte();
  else if(x==='areas'){ U.modal={tipo:'areas'}; renderModal(); }
  else if(x==='excel')conCierre(cierreDe(U.cierre),descargar);
  else if(x==='cerrarAnio'){ U.modal={tipo:'cierre'}; renderModal(); }
  else if(x==='verCierre'){ U.cierre=+t.getAttribute('data-y'); U.tab='resumen'; U.zona=''; U.q=''; U.sel=null; render(); root.scrollTop=0; }
  else if(x==='salirCierre'){ U.cierre=null; U.tab='anios'; render(); }
  else if(x==='imagen'){ conCierre(cierreDe(U.cierre),imgBlob).then(function(b){ U.modal={tipo:'imagen',url:URL.createObjectURL(b),blob:b}; renderModal(); }); }
  else if(x==='menu'){ U.modal={tipo:'menu'}; renderModal(); }
  else if(x==='varUnidad'){ U.varUnidad=t.getAttribute('data-v'); var su=t.closest('.aps-vgraf'); if(su){ su.classList.toggle('enha',U.varUnidad==='ha'); su.querySelectorAll('[data-a="varUnidad"]').forEach(function(b){ b.setAttribute('aria-pressed',String(b===t)); }); } }
  else if(x==='varVista'){ U.varVista=t.getAttribute('data-v'); var sc=t.closest('.aps-vgraf'); if(sc){ sc.classList.toggle('torta',U.varVista==='torta'); sc.querySelectorAll('[data-a="varVista"]').forEach(function(b){ b.setAttribute('aria-pressed',String(b===t)); }); } }
  else if(x==='inicio'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; }
}
root.addEventListener('input',function(ev){ if(ev.target.id==='apsQ'){ U.q=ev.target.value; clearTimeout(root._q); root._q=setTimeout(function(){U._focusQ=true;render();},200); } });
document.addEventListener('keydown',function(ev){ if(ev.key!=='Escape'||root.hidden)return; if(U.modal){U.modal=null;renderModal();} else if(U.sel){U.sel=null;renderDrawer();} });

function abrir(){ root.hidden=false; render(); if(NUBE_ON())window.NUBE.sincronizar(); }
function ocultar(){ root.hidden=true; drawer.hidden=true; modal.hidden=true; }
/* API para acceso.js */
window.APS={
  open:abrir, ocultar:ocultar, olvidar:function(){ RED=''; }, refrescar:function(){ if(!root.hidden)render(); },
  catalogo:function(){ return (ST.maestro.rows||[]).map(function(r){return {k:'L|'+loteKey(r[3]),hda:r[1],sector:r[2],suerte:r[4]||r[3],lote:r[3]};}); },
  _estado:function(){return ST;}, _fijarHoy:function(n){ HOY_PRUEBA=n==null?null:n; render(); }, _reiniciar:function(){ST=blank();idxMaestro();save();render();}, _xlsx:buildXlsx, _cargarOSA:cargarOSA
};
/* Conexión con la base de datos */
if(window.NUBE&&window.NUBE.activa){ window.NUBE.conectar({
  leer:function(){ return ST; },
  puedeEditar:function(){ return puede('ingresar_suerte'); },
  reemplazar:function(N){ ST.maestro=N.maestro||ST.maestro; ST.suertes=N.suertes||[]; ST.log=N.log||[]; ST.act=N.act||ST.act; ST.anio=N.anio||ST.anio; ST.mig=N.mig||ST.mig||{}; ST.logDesde=N.logDesde||null; ST.cierres=N.cierres||[]; ST.campo=N.campo||ST.campo||[];
    idxMaestro(); try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){}
    if(!root.hidden&&!U.modal&&drawer.hidden)render(); else refrescarCabecera(); },
  estado:function(e){ RED=e; refrescarCabecera(); },
  aviso:function(m){ toast(m); },
  sesionVencida:function(){ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }
}); }
function refrescarCabecera(){ var r=root.querySelector('.aps-red'); if(r&&redTxt())r.outerHTML=redHTML(); else if(!root.hidden&&!U.modal&&drawer.hidden&&redTxt())render(); }
if(!window.APS_LOGIN) abrir();
})();
