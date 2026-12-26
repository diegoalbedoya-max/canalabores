/* Suelos CAVI · motor de cálculo (sin pantalla). Reglas tomadas del Excel «Análisis de suelo» de él (17-dic-2026):
   · Hoja «Base»: una fila por muestra del laboratorio (Año, Sec, Ste, id, pH, MO, P Bray II, P Olsen, Ca, Mg, K, Na, ...).
   · «T.D» (tabla dinámica): promedio de cada variable por Sec-Ste y Año (las celdas vacías no cuentan).
       RELACIÓN Ca/Mg = promedio de la columna Ca/Mg de las muestras (verificado: igual en las 113 suertes de T final).  Se promedian TODAS las muestras, sin separar profundidad (decisión de él).
   · «T final»: por suerte, el análisis del AÑO MÁS RECIENTE; área, hacienda y zona salen del OSA (aquí: OSA vigente del Inventario).
       Rangos: TODOS los de la tabla del laboratorio (decisión de él, 19-dic-2026; antes MO y pH seguían «T final»):
         M.O   <2 BAJA · 2-4 MEDIA · >4 ALTA                    pH  <5.5 ÁCIDO · 5.5-7.3 NEUTRO · >7.3 ALCALINO
         Na  <0.05 BAJO · 0.05-0.1 MEDIO · >0.1 ALTO            P (Bray II; si es 0 o vacío, Olsen) <5 · 5-10 · >10
         K     <0.2 · 0.2-0.4 · >0.4
         Ca/Mg y (Ca+Mg)/K: la tabla del laboratorio no da cortes numéricos claros; siguen los de «T final»
         (Ca/Mg <1 «1:2» · 1-2 «1:1» · >=2 «2:1»; (Ca+Mg)/K <70 · 70-100 · >100).
       Diferencia con el Excel: allá un Na o P vacío quedaba como 0 → «BAJO»; aquí queda «Sin dato» (no suma área a BAJO).
   · «GENERAL»: área (ha) y % de área por rango, con filtro de zona y hacienda.
   Otras variables (CE, CIC, Ca, Mg, S, B, Cu, Fe, Mn, Zn, Arcilla) usan la tabla del laboratorio del encabezado de la Base. */
(function(){
"use strict";

/* Campos de una muestra: clave, nombre, encabezados del Excel (normalizados) */
var CAMPOS=[
 ['reg','Reg',['reg']],['anio','Año',['ano','anio']],['planta','Planta',['planta']],['empresa','Empresa',['empresa']],['fecha','Fecha',['fecha']],
 ['hda','Hacienda (lab.)',['hacienda']],['sec','Sec',['sec']],['ste','Ste',['ste']],['prof','Prof',['prof']],['id','id',['id']],
 ['ph','pH',['ph']],['phExt','pH ext',['phext']],['ce','CE',['ce','cond']],['mo','MO',['mo']],['pB','P Bray II',['pbrayii','pbray']],['pO','P Olsen',['polsen']],
 ['ca','Ca',['ca']],['mg','Mg',['mg']],['k','K',['k']],['na','Na',['na']],['camg','Ca/Mg',['camg']],['cic','CIC',['cic']],
 ['alh','Al+3 + H+',['al3h']],['al','Al+3',['al3']],['s','S',['s']],['b','B',['b']],['cu','Cu',['cu']],['fe','Fe',['fe']],['mn','Mn',['mn']],['zn','Zn',['zn']],
 ['arena','Arena',['arena']],['limo','Limo',['limo']],['arcilla','Arcilla',['arcilla']],['textura','Textura',['textura']]
];
var TEXTO={planta:1,empresa:1,hda:1,prof:1,id:1,textura:1,ste:1};
var NUM=CAMPOS.map(function(c){return c[0];}).filter(function(k){ return !TEXTO[k]&&['reg','anio','fecha','sec'].indexOf(k)<0; });

/* Variables que se analizan (por suerte). r = reglas del rango; col = colores (bajo, medio, alto).
   Colores decididos por él el 26-dic-2026: rojo / amarillo / verde como semáforo. Ca/Mg: lo deseable es 2:1. Boro, cobre, hierro, manganeso y zinc: verde el medio y azul el alto («por encima de lo necesario»). pH alcalino en azul. Los límites no cambiaron. */
var VAR=[
 {k:'mo',n:'Materia orgánica',u:'%',d:2,f:'L',a:2,b:4,hi:'gt',et:['<2','2-4','>4'],ni:['BAJA','MEDIA','ALTA'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F3E3C3','#2E5E1E']},
 {k:'ph',n:'pH',u:'',d:2,f:'L',a:5.5,b:7.3,hi:'gt',et:['<5.5','5.5-7.3','>7.3'],ni:['ÁCIDO','NEUTRO','ALCALINO'],col:['#B3261E','#2E7D32','#3F5FB0'],sec:['#D0573A','#3F5FB0'],div:true},
 {k:'camg',n:'Relación Ca/Mg',u:'',d:2,f:'T',a:1,b:2,hi:'ge',et:['1:2','1:1','2:1'],ni:['1:2','1:1','2:1'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#B5562C','#4F6FB5'],div:true,ordenGen:[0,1,2]},
 {k:'na',n:'Sodio (Na)',u:'meq/100g',d:3,f:'L',a:0.05,b:0.1,hi:'gt',et:['<0.05','0.05-0.1','>0.1'],ni:['BAJO','MEDIO','ALTO'],col:['#2E7D32','#F2C230','#B3261E'],sec:['#E8F2E4','#9C2A20']},
 {k:'p',n:'Fósforo (P)',u:'ppm',d:1,f:'L',a:5,b:10,hi:'gt',et:['<5','5-10','>10'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F6E7C8','#1F5C3A']},
 {k:'k',n:'Potasio (K)',u:'meq/100g',d:2,f:'L',a:0.2,b:0.4,hi:'gt',et:['<0,2','0,2-0,4','>0,4'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F6E7C8','#1F5C3A']},
 {k:'camgk',n:'Relación (Ca+Mg)/K',u:'',d:1,f:'T',a:70,b:100,hi:'gt',et:['<70','70-100','>100'],ni:['<70','70-100','>100'],col:['#2E7D32','#F2C230','#B3261E'],sec:['#E8F2E4','#9C2A20']},
 {k:'ca',n:'Calcio (Ca)',u:'meq/100g',d:1,f:'L',a:3,b:6,hi:'gt',et:['<3','3-6','>6'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F6E7C8','#1F5C3A']},
 {k:'mg',n:'Magnesio (Mg)',u:'meq/100g',d:1,f:'L',a:1.5,b:2.5,hi:'gt',et:['<1.5','1.5-2.5','>2.5'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F6E7C8','#1F5C3A']},
 {k:'cic',n:'CIC',u:'meq/100g',d:1,f:'L',a:10,b:20,hi:'gt',et:['<10','10-20','>20'],ni:['BAJA','MEDIA','ALTA'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F6E7C8','#1F5C3A']},
 {k:'ce',n:'Conductividad (CE)',u:'dS/m',d:2,f:'L',a:2,b:4,hi:'gt',et:['<2','2-4','>4'],ni:['BAJA','MEDIA','ALTA'],col:['#2E7D32','#F2C230','#B3261E'],sec:['#E8F2E4','#9C2A20']},
 {k:'s',n:'Azufre (S)',u:'ppm',d:1,f:'L',a:6,b:12,hi:'gt',et:['<6','6-12','>12'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#F2C230','#2E7D32'],sec:['#F6E7C8','#1F5C3A']},
 {k:'b',n:'Boro (B)',u:'ppm',d:2,f:'L',a:0.4,b:0.6,hi:'gt',et:['<0.4','0.4-0.6','>0.6'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#2E7D32','#3F5FB0'],sec:['#F6E7C8','#1F5C3A']},
 {k:'cu',n:'Cobre (Cu)',u:'ppm',d:2,f:'L',a:1,b:3,hi:'gt',et:['<1','1-3','>3'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#2E7D32','#3F5FB0'],sec:['#F6E7C8','#1F5C3A']},
 {k:'fe',n:'Hierro (Fe)',u:'ppm',d:1,f:'L',a:40,b:80,hi:'gt',et:['<40','40-80','>80'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#2E7D32','#3F5FB0'],sec:['#F6E7C8','#1F5C3A']},
 {k:'mn',n:'Manganeso (Mn)',u:'ppm',d:1,f:'L',a:20,b:40,hi:'gt',et:['<20','20-40','>40'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#2E7D32','#3F5FB0'],sec:['#F6E7C8','#1F5C3A']},
 {k:'zn',n:'Zinc (Zn)',u:'ppm',d:2,f:'L',a:1,b:1.5,hi:'gt',et:['<1','1-1.5','>1.5'],ni:['BAJO','MEDIO','ALTO'],col:['#B3261E','#2E7D32','#3F5FB0'],sec:['#F6E7C8','#1F5C3A']},
 {k:'arcilla',n:'Arcilla',u:'%',d:1,f:'L',a:20,b:35,hi:'gt',et:['<20','20-35','>35'],ni:['BAJA','MEDIA','ALTA'],col:['#D9B26F','#A0784A','#6B4A2B'],sec:['#F1E2C2','#5A3B1E']}
];
var VARK={}; VAR.forEach(function(v){ VARK[v.k]=v; });
var GENERAL=['mo','camg','ph','na','p','k','camgk']; /* las de la pestaña GENERAL del Excel (P se agrega) */

function num(v){ if(typeof v==='number')return isFinite(v)?v:null; if(v==null)return null; var s=String(v).trim().replace(/\s/g,''); if(!s||/^#/.test(s))return null;
  if(/^-?\d{1,3}(\.\d{3})*,\d+$/.test(s))s=s.replace(/\./g,'').replace(',','.'); else s=s.replace(',','.'); var n=Number(s); return isFinite(n)?n:null; }
function nCol(s){ return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,''); }
function pad3(s){ s=String(s==null?'':s).trim(); if(/^\d+$/.test(s))return ('000'+parseInt(s,10)).slice(-3); return s.toUpperCase(); }
function codigo(sec,ste){ var a=num(sec); if(a==null||a<=0||ste==null||String(ste).trim()==='')return null; return Math.round(a)+'-'+pad3(ste); }
function nid(v){ var s=String(v==null?'':v).trim(); return /^\d+$/.test(s)?String(parseInt(s,10)):s; }
function txt(v){ var s=String(v==null?'':v).replace(/\s+/g,' ').trim(); return s===''||/^#/.test(s)?null:s; }

/* Clasificación en rango: 0 bajo, 1 medio, 2 alto, null sin dato */
function clase(vk,x){ var v=VARK[vk]; if(x==null||!isFinite(x))return null; if(x<v.a)return 0; if(v.hi==='ge'?x>=v.b:x>v.b)return 2; return 1; }

/* ---------- Lectura de un Excel de análisis (Base o «últimos análisis») ----------
   hojas = [{nombre, grid}] (grid[fila][col]). Busca la hoja y la fila de encabezado (la que tiene «Reg» y «Año»). */
function leerAnalisis(hojas,origen){
  var mejor=null;
  hojas.forEach(function(h){ var g=h.grid||[]; for(var r=0;r<Math.min(g.length,40);r++){ var f=g[r]||[], n=f.map(nCol);
    if(n.indexOf('reg')>=0&&n.indexOf('ano')>=0&&(n.indexOf('mo')>=0||n.indexOf('ph')>=0)){ if(!mejor||(g.length-r)>(mejor.g.length-mejor.r))mejor={h:h,g:g,r:r,n:n}; break; } } });
  if(!mejor)throw new Error('No encontré la tabla de análisis: debe tener una fila de encabezados con «Reg», «Año», «pH», «MO»…');
  var col={}, nph=0;
  mejor.n.forEach(function(n,i){
    if(n==='ph'){ nph++; if(nph===1&&col.ph==null)col.ph=i; else if(col.phExt==null)col.phExt=i; return; }
    CAMPOS.forEach(function(c){ if(col[c[0]]!=null)return; if(c[2].indexOf(n)>=0)col[c[0]]=i; });
    if(col.id==null&&/^id/.test(n))col.id=i;
  });
  if(col.anio==null||col.sec==null||col.ste==null)throw new Error('Faltan columnas: se necesitan «Año», «Sec» y «Ste».');
  var out=[], vistos={}, malos=0, firmas={}, repetidas=0;
  for(var r=mejor.r+1;r<mejor.g.length;r++){ var f=mejor.g[r]; if(!f)continue;
    var anio=num(f[col.anio]); if(anio==null||anio<1990||anio>2100){ if(f.some(function(x){return x!=null&&x!=='';}))malos++; continue; }
    var d={anio:Math.round(anio)};
    CAMPOS.forEach(function(c){ var k=c[0]; if(k==='anio'||col[k]==null)return; var v=f[col[k]];
      d[k]=TEXTO[k]?txt(v):num(v); });
    if(d.ste==null&&f[col.ste]!=null)d.ste=String(f[col.ste]);
    if(d.hda)d.hda=d.hda.trim();
    /* «Prof» a veces trae el código del lote (p. ej. «002-203»), no una profundidad: se deja vacía */
    if(d.prof!=null&&/^\s*\d{3}\s*-\s*\d{3}\s*$/.test(String(d.prof)))d.prof=null;
    d.cod=codigo(d.sec,d.ste);
    if(!d.cod){ malos++; continue; }
    d.ste=pad3(d.ste);
    if(d.camg==null&&d.ca!=null&&d.mg)d.camg=d.ca/d.mg;
    d.origen=origen||null;
    /* Repetida dentro del mismo archivo (misma suerte, mismo año y todos los valores iguales): se deja una (él, 17-dic-2026) */
    var fi=firma(d); if(firmas[fi]){ repetidas++; continue; } firmas[fi]=1;
    /* Llave sin «Prof»: el laboratorio a veces escribe ahí el código del lote (p. ej. «002-203») */
    var base=d.anio+'|'+d.cod+'|'+nid(d.id), k=base, n=1;
    while(vistos[k]){ n++; k=base+'#'+n; } vistos[k]=1;
    d.llave=k; out.push(d);
  }
  return {hoja:mejor.h.nombre,filas:out,descartadas:malos,repetidas:repetidas};
}

/* Compara lo leído contra lo guardado. Devuelve {nuevas, cambiadas, iguales, lista:[{k,d}]} listo para guardar.
   Si un dato se corrigió a mano y el Excel trae el mismo valor viejo, se conserva la corrección. */
function compararCarga(filas,guardadas){
  var res={nuevas:0,cambiadas:0,iguales:0,repetidas:0,lista:[],anios:{}}, ya={};
  Object.keys(guardadas||{}).forEach(function(k){ var g=guardadas[k]; if(g&&g.cod)ya[firma(g)]=k; });
  filas.forEach(function(d){ var g=guardadas[d.llave]; res.anios[d.anio]=(res.anios[d.anio]||0)+1;
    var n=Object.assign({},d); delete n.llave;
    if(g&&g.codAnt&&n.cod===g.codAnt){ n.cod=g.cod; n.sec=g.sec; n.ste=g.ste; n.codAnt=g.codAnt; n.codOsa=g.codOsa; } /* el código se pasó al nuevo: el archivo viejo no lo devuelve */
    if(g&&g.corr){ var corr={}; Object.keys(g.corr).forEach(function(c){ var ant=g.corr[c].antes; if(igual(ant,n[c])){ n[c]=g[c]; corr[c]=g.corr[c]; } }); if(Object.keys(corr).length)n.corr=corr; }
    if(!g){ var otra=ya[firma(n)]; if(otra&&otra!==d.llave){ res.repetidas++; return; } /* ya está guardada con otra llave: idéntica */
      res.nuevas++; res.lista.push({k:d.llave,d:n}); return; }
    CAMPOS.forEach(function(c){ var k=c[0]; if(n[k]==null&&g[k]!=null)n[k]=g[k]; }); /* una celda vacía en el archivo no borra lo guardado */
    var dif=CAMPOS.some(function(c){ return c[0]!=='reg'&&!igual(g[c[0]],n[c[0]]); }); /* «Reg» es el n.º de remisión del laboratorio: no cuenta como cambio */
    if(dif){ res.cambiadas++; res.lista.push({k:d.llave,d:n}); } else res.iguales++;
  });
  return res;
}
function igual(a,b){ if(a==null&&b==null)return true; if(a==null||b==null)return false; if(typeof a==='number'||typeof b==='number')return Math.abs(Number(a)-Number(b))<1e-9; return String(a)===String(b); }

/* ---------- OSA: código → suerte ---------- */
function zonaDe(z){ var s=String(z||''); if(/norte/i.test(s))return 'Zona Norte'; if(/sur/i.test(s))return 'Zona Sur'; return s||'Sin zona'; }
function normCod(x){ var c=String(x).trim(), p=/^(\d+)-(\S+)$/.exec(c); return p?parseInt(p[1],10)+'-'+pad3(p[2]):c; }
function kLote(h,l){ var s=String(l==null?'':l).trim(); return String(h==null?'':h).trim().replace(/\s+/g,' ')+'|'+(/^\d+$/.test(s)?String(parseInt(s,10)):s); }
function numArea(v){ if(typeof v==='number')return v; var s=String(v==null?'':v).replace(/\s/g,'').replace(/^=/,'').replace(/,/g,'.'); if(!/^[+-]?[0-9.]+([+-][0-9.]+)*$/.test(s))return NaN; return s.match(/[+-]?[0-9.]+/g).reduce(function(a,b){return a+Number(b);},0); }
/* El área es la del OSA, o la de campo anotada en el Inventario mientras el OSA siga con el valor viejo (él, 23-dic-2026) */
function mapaOsa(osa,campo){ var m={}, ac={}; (campo||[]).forEach(function(x){ var i=String(x.k).lastIndexOf('|'); ac[kLote(x.k.slice(0,i),x.k.slice(i+1))]=x.datos||{}; });
  ((osa&&osa.suertes)||[]).forEach(function(s){ var c=normCod(s.ing);
    var ao=num(s.area)||0, a=ao, e=ac[kLote(s.hda,s.lote)]; if(e&&Math.abs((num(e.base)||0)-ao)<1e-9&&numArea(e.v)>0)a=numArea(e.v);
    if(m[c]){ m[c].area+=a; m[c].osa+=ao; if(a!==ao)m[c].campo=true; return; }
    m[c]={cod:c,hda:txt(s.sector)||txt(s.hda)||'',base:txt(s.hda)||'',lote:txt(s.lote)||'',area:a,zona:zonaDe(s.zona),za:txt(s.za)||'',tec:txt(s.tec)||'',variedad:txt(s.variedad)||'',osa:ao,campo:a!==ao}; });
  return m; }
/* Suertes que cambiaron de Suerte Ing. y tienen análisis con el código anterior: [{de,a,hda,lote,ks}]. Solo avisa; él confirma */
function cambiosCodigo(E){ var o=E&&E.osa, hoy={}, viejo={}, g={}; if(!o||!o.viejos||!o.viejos.length)return [];
  (o.suertes||[]).forEach(function(s){ hoy[kLote(s.hda,s.lote)]={c:normCod(s.ing),s:s}; });
  o.viejos.forEach(function(v){ var c=normCod(v[0]); if(!viejo[c])viejo[c]=kLote(v[1],v[2]); });
  Object.keys(E.muestras||{}).forEach(function(k){ var d=E.muestras[k]; if(!d||!d.cod||d.codOsa===o.id)return; var h=hoy[viejo[d.cod]]; if(!h||h.c===d.cod)return;
    (g[d.cod]=g[d.cod]||{de:d.cod,a:h.c,hda:txt(h.s.sector)||txt(h.s.hda)||'',lote:txt(h.s.lote),ks:[]}).ks.push(k); });
  return Object.keys(g).map(function(c){return g[c];}); }
function pasarCodigo(d,a,id){ var p=String(a).split('-'), n=Object.assign({},d,{cod:a,sec:isNaN(+p[0])?p[0]:+p[0],ste:p.slice(1).join('-'),codAnt:d.cod,codOsa:id}); delete n.pend; return n; }

/* ---------- Por suerte: promedio por año y último año ----------
   muestras = {k: datos}. Devuelve {suertes:{cod:{anios:{a:prom}, ultimo:a, u:prom, n}}, sinCodigo} */
/* Firma de una muestra: suerte + año + todos los valores medidos. Dos muestras con la misma firma son la misma. */
var MED=null;
function firma(d){ if(!MED)MED=NUM.filter(function(k){ return k!=='camg'; }); return d.cod+'|'+d.anio+'|'+MED.map(function(k){ var v=d[k]; return v==null||!isFinite(v)?'':(+v).toFixed(6); }).join('|'); }
/* Deja una sola de cada grupo de muestras idénticas. Devuelve {muestras:{k:d}, sobran:[k]} */
function unicas(muestras){ var vistas={}, out={}, sobran=[];
  Object.keys(muestras||{}).sort().forEach(function(k){ var d=muestras[k]; if(!d)return; var f=firma(d); if(vistas[f]){ sobran.push(k); return; } vistas[f]=k; out[k]=d; });
  return {muestras:out,sobran:sobran}; }
function porSuerte(muestras){
  muestras=unicas(muestras).muestras;
  var g={};
  Object.keys(muestras||{}).forEach(function(k){ var d=muestras[k]; if(!d||!d.cod)return; var s=g[d.cod]||(g[d.cod]={cod:d.cod,anios:{},hdaLab:d.hda});
    var y=s.anios[d.anio]||(s.anios[d.anio]={n:0,sum:{},cnt:{},fechas:{},hdaLab:d.hda});
    y.n++; if(d.fecha)y.fechas[d.fecha]=1; if(d.hda)y.hdaLab=d.hda;
    NUM.forEach(function(c){ var v=d[c]; if(v==null||!isFinite(v))return; y.sum[c]=(y.sum[c]||0)+v; y.cnt[c]=(y.cnt[c]||0)+1; }); });
  Object.keys(g).forEach(function(c){ var s=g[c], ult=null;
    Object.keys(s.anios).forEach(function(a){ var y=s.anios[a], p={anio:+a,n:y.n,fecha:Math.max.apply(null,Object.keys(y.fechas).map(Number).concat([0]))||null,hdaLab:y.hdaLab};
      NUM.forEach(function(c2){ p[c2]=y.cnt[c2]?y.sum[c2]/y.cnt[c2]:null; });
      derivar(p); s.anios[a]=p; if(ult==null||+a>ult)ult=+a; });
    s.ultimo=ult; s.u=s.anios[ult]; });
  return g;
}
function derivar(p){ if(p.camg==null)p.camg=(p.ca!=null&&p.mg)?p.ca/p.mg:null; p.p=(p.pB!=null&&p.pB>0)?p.pB:(p.pO!=null&&p.pO>0?p.pO:null); p.pFuente=(p.pB!=null&&p.pB>0)?'Bray II':(p.p!=null?'Olsen':null);
  p.camgk=(p.ca!=null&&p.mg!=null&&p.k)?(p.ca+p.mg)/p.k:null; return p; }

/* Tabla final: una fila por suerte del OSA (con o sin análisis) + las analizadas que no están en el OSA */
function tablaFinal(E){
  var osa=mapaOsa(E&&E.osa,E&&E.campo), ps=porSuerte(E&&E.muestras), filas=[], sinOsa=[];
  Object.keys(osa).forEach(function(c){ var o=osa[c], s=ps[c]; filas.push({cod:c,o:o,s:s||null,u:s?s.u:null,ultimo:s?s.ultimo:null,area:o.area,hda:o.hda,zona:o.zona,lote:o.lote}); });
  Object.keys(ps).forEach(function(c){ if(!osa[c])sinOsa.push({cod:c,s:ps[c],u:ps[c].u,ultimo:ps[c].ultimo,hdaLab:ps[c].u&&ps[c].u.hdaLab}); });
  filas.sort(function(a,b){ return a.zona.localeCompare(b.zona)||a.hda.localeCompare(b.hda)||a.cod.localeCompare(b.cod,undefined,{numeric:true}); });
  sinOsa.sort(function(a,b){ return a.cod.localeCompare(b.cod,undefined,{numeric:true}); });
  return {filas:filas,sinOsa:sinOsa,osa:osa,ps:ps};
}

/* Resumen por rango (pestaña GENERAL): solo suertes con análisis. {k:[{et,ni,ha,pct,n}], sinDato:{ha,n}, total} */
function resumen(filas,vk){
  var v=VARK[vk], b=[0,1,2].map(function(i){ return {i:i,et:v.et[i],ni:v.ni[i],col:v.col[i],ha:0,n:0}; }), sd={ha:0,n:0}, tot=0, pond=0, pa=0;
  filas.forEach(function(f){ if(!f.u)return; var x=f.u[vk], c=clase(vk,x); if(c==null){ sd.ha+=f.area; sd.n++; return; } b[c].ha+=f.area; b[c].n++; tot+=f.area; pond+=x*f.area; pa+=f.area; });
  b.forEach(function(x){ x.pct=tot?x.ha/tot:0; });
  return {v:v,b:b,sinDato:sd,total:tot,prom:pa?pond/pa:null};
}

/* ---------- Interpolación (IDW) ----------
   puntos = [{x,y,v}] (centro de la suerte y valor). Potencia 2, hasta 12 vecinos, radio máx. 4 km. */
function idw(puntos,x,y,pot,vec,radio){ pot=pot||2; vec=vec||12; radio=radio||4000;
  var l=[]; for(var i=0;i<puntos.length;i++){ var p=puntos[i], dx=p.x-x, dy=p.y-y, d2=dx*dx+dy*dy; if(d2<1)return p.v; if(d2<=radio*radio)l.push([d2,p.v]); }
  if(!l.length)return null; l.sort(function(a,b){return a[0]-b[0];}); if(l.length>vec)l.length=vec;
  var sw=0, s=0; l.forEach(function(q){ var w=1/Math.pow(q[0],pot/2); sw+=w; s+=w*q[1]; }); return s/sw; }

/* Intervalos «bonitos» entre min y max (n clases) */
function intervalos(min,max,n){ if(min==null||max==null)return []; if(max-min<1e-9){ max=min+1; }
  var bruto=(max-min)/n, e=Math.pow(10,Math.floor(Math.log10(bruto))), paso=null, mejor=1e9;
  /* el paso «redondo» (1, 2, 2,5 o 5 × 10^k) que deja el número de clases más cercano a n */
  [e/10,e,e*10].forEach(function(b){ [1,2,2.5,5].forEach(function(m){ var s=b*m, k=Math.ceil(max/s-1e-9)-Math.floor(min/s+1e-9), d=Math.abs(k-n); if(d<mejor||(d===mejor&&s>paso)){ mejor=d; paso=s; } }); });
  var ini=Math.floor(min/paso)*paso, cortes=[]; for(var c=ini;c<max+paso*0.001;c+=paso)cortes.push(+c.toFixed(10)); if(cortes.length<2)cortes.push(ini+paso);
  return cortes; }

window.SUELOS_MOTOR={CAMPOS:CAMPOS,NUM:NUM,VAR:VAR,VARK:VARK,GENERAL:GENERAL,num:num,nCol:nCol,pad3:pad3,codigo:codigo,clase:clase,
  leerAnalisis:leerAnalisis,firma:firma,unicas:unicas,compararCarga:compararCarga,mapaOsa:mapaOsa,cambiosCodigo:cambiosCodigo,pasarCodigo:pasarCodigo,porSuerte:porSuerte,tablaFinal:tablaFinal,resumen:resumen,idw:idw,intervalos:intervalos,derivar:derivar,zonaDe:zonaDe};
})();
