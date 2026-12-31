/* Madurantes CAVI · motor de cálculo (sin pantalla). Reglas tomadas de los Excel de él (2026-12-12):
   · OSA «Cronológico CAVI», col. X «Dosis Madurante» = TCH × VLOOKUP(variedad, tabla CM:CR, seca|húmeda) ÷ 1000  → L/ha.
     La tabla trae Trinexapac-etil y Fluazifop-p-butil (cc/Ton, seca y húmeda) y Boro (g/ha). Se calculan los tres (él).
   · «Fechas madurante 2026», hoja BD:
       Fecha Cosecha Estimada = Fecha Ult. Cosecha + 395,42 d (plantilla: 0 cortes = 13 meses) o + 380,21 d (soca = 12,5 meses)
       Mes Cosecha Final      = mes de la fecha estimada (él: «tráelo del mes de la fecha estimada»)
       Edad Cosecha Pond      = (Fecha estimada − Fecha Ult. Cosecha) ÷ (365/12)
       Año                    = año de la fecha estimada
       Fecha Madurante        = Fecha estimada − 8 semanas, con semana = (365/12)/4 = 7,604 d (60,83 d, igual que el Excel)
   · Edad actual (col. V) = (hoy − fecha de la última cosecha) ÷ (365/12); Renovación = 0. La última cosecha es la del OSA
     o la registrada en el Inventario si es posterior (misma regla del Inventario).
   Fechas como seriales de Excel (días desde 1899-12-30). */
(function(){
"use strict";
var MES=365/12;
/* Tabla de dosis del OSA (Hoja1!CM7:CR39). ts/th = Trinexapac seca/húmeda (cc/Ton), fs/fh = Fluazifop seca/húmeda (cc/Ton), b = Boro (g/ha). null = ND o vacío. */
var DOSIS0=[
 ['CC 01-1940',9,11,3,4,260],['CC 01-1228',9,12,3,4,260],['CC 99-2282',9,10,5,6,520],['CC 13-2035',12,15,3,4,null],
 ['PR 61-632',9,11,5,6,null],['CC 11-0213',12,15,3,4,260],['CC 11-2132',12,15,5,6,520],['CC 92-2198',9,11,null,null,null],
 ['CC 04-195',12,15,null,null,null],['CC 11-0129',12,15,null,null,null],['CC 88-584',9,12,null,null,null],['CC 05-430',12,15,null,null,null],
 ['CC 09-066',10,12,null,null,null],['CC 11-595',12,15,null,null,null],['CC 12-2120',12,15,null,null,null],['CC 14-3296',12,15,null,null,null],
 ['CC 05-948',12,15,null,null,null],['CC 05-230',12,15,null,null,null],['CC 05-940',12,15,null,null,null],['CC 05-231',12,15,null,null,null],
 ['CC 11-0132',12,15,null,null,null],['CC 85-92',9,11,null,null,null],['CC 11-600',12,15,null,null,null],['CC 93-4418',null,11,null,null,null],
 ['VARIAS',null,15,null,null,null],['CC 10-450',12,15,null,null,null],['SP 71-6949',null,11,null,null,null],['CC 01-746',null,10,null,null,null],
 ['CC 84-75',null,11,null,null,null],['CC 09-535',null,12,null,null,null],['CC 93-3826',null,12,null,null,null],['CC 00-3257',null,12,null,null,null],
 ['CC 01-678',null,12,null,null,null]
].map(function(r){ return {v:r[0],ts:r[1],th:r[2],fs:r[3],fh:r[4],b:r[5]}; });
var CONFIG0={plantilla:13,soca:12.5,semanas:8,anio:2027,dosis:DOSIS0};

var RENAME={'TCHM':'TCHM2','TCH anterior':'TCH ant.','Edad Cos. Ant.':'Edad Cos. Anterior','TCH Ant.':'TCH ant.','TCH ant':'TCH ant.'};
function nlote(l){ var s=String(l==null?'':l).trim(); return /^\d+$/.test(s)?String(parseInt(s,10)):s.toUpperCase(); }
function keyOf(h,l){ return h+'|'+nlote(l); }
function num(v){ if(typeof v==='number')return v; if(v==null)return NaN; var s=String(v).trim().replace(/\s/g,''); if(!s)return NaN; if(/^-?\d{1,3}(\.\d{3})*,\d+$/.test(s))s=s.replace(/\./g,'').replace(',','.'); else s=s.replace(',','.'); var n=Number(s); return isFinite(n)?n:NaN; }
function hoySerial(){ var d=new Date(); return Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5); }
function fechaDe(s){ return new Date(Date.UTC(1899,11,30)+Math.floor(s)*864e5); }
function mesDe(s){ return fechaDe(s).getUTCMonth()+1; }
function anioDe(s){ return fechaDe(s).getUTCFullYear(); }
function same(a,b){ if(a==null&&b==null)return true; if(typeof a==='number'||typeof b==='number')return Math.abs(num(a)-num(b))<1e-9; return String(a==null?'':a).trim()===String(b==null?'':b).trim(); }
/* 31-dic-2026 (él): suerte ya cortada que está en el Resumen APS (descepada, preparación…) = en renovación: sin caña ni edad, no se madura,
   aunque el OSA todavía traiga la variedad vieja. Deja de valer cuando el OSA trae la siembra o un corte posterior. */
function renovAps(l,suerte,fuc,cortes,hoy){ var c=String(suerte==null?'':suerte).trim(); if(!c||!l||isNaN(fuc)||!(cortes>0))return null;
  for(var i=0;i<l.length;i++){ var a=l[i]||{}; if(String(a.suerte||'').trim()===c&&typeof a.fc==='number'&&a.fc<=hoy&&Math.abs(fuc-a.fc)<=15)return a; } return null; }
/* 31-dic-2026 (él): un TCH guardado antes de la siembra era de la caña vieja: no se usa y se pide el nuevo.
   Se compara con la fecha en que se puso el TCH (tT), no con la de otros cambios de la suerte. Sin fecha guardada, se deja. */
function antesDe(iso,siembra){ if(!iso||isNaN(siembra))return false; var ms=Date.parse(iso); if(isNaN(ms))return false; return Math.floor((ms-5*36e5)/864e5)+25569<siembra; }
/* 31-dic-2026 (él): «2028» en el PPTO no es un TCH: la suerte no estaba sembrada al presupuestar */
function tchPpto(v){ var n=num(v); return n>=1000?NaN:n; }
function nvar(v){ return String(v==null?'':v).toUpperCase().replace(/\s+/g,' ').replace(/\s*-\s*/g,'-').trim(); }
function esRenovacion(v){ return /^renovaci[oó]n$/i.test(String(v==null?'':v).trim()); }

function config(c){ c=c||{}; var o={}; Object.keys(CONFIG0).forEach(function(k){ o[k]=c[k]!=null&&c[k]!==''?c[k]:CONFIG0[k]; });
  ['plantilla','soca','semanas','anio'].forEach(function(k){ var n=num(o[k]); o[k]=isNaN(n)?CONFIG0[k]:n; });
  if(!Array.isArray(o.dosis)||!o.dosis.length)o.dosis=DOSIS0; return o; }
function buscarDosis(cfg,variedad){ var n=nvar(variedad), l=cfg.dosis; for(var i=0;i<l.length;i++)if(nvar(l[i].v)===n)return l[i]; return null; }
/* 12-dic-2026 (él): la dosis en L/ha se maneja aproximada a un decimal (los litros = dosis redondeada × área) */
function dosisL(tch,cc){ return (tch>0&&cc!=null&&cc!==''&&!isNaN(num(cc)))?Math.round(tch*num(cc)/100)/10:null; }

function numArea(v){ if(typeof v==='number')return v; var s=String(v==null?'':v).replace(/\s/g,'').replace(/^=/,'').replace(/,/g,'.'); if(!/^[+-]?[0-9.]+([+-][0-9.]+)*$/.test(s))return NaN; return s.match(/[+-]?[0-9.]+/g).reduce(function(a,b){return a+Number(b);},0); }
/* Filas calculadas a partir del estado E de la base: {osa, cosechas, edits, ppto27, mad, config} */
function calcular(E,hoy){
  hoy=hoy==null?hoySerial():hoy;
  var cfg=config(E&&E.config), filas=[], norte={}, zona={};
  if(!E||!E.osa||!E.osa.cols)return {cfg:cfg,filas:filas,hoy:hoy};
  var cols=E.osa.cols.map(function(h){ return RENAME[h]||h; }), idx={}; cols.forEach(function(h,i){ if(idx[h]==null)idx[h]=i; });
  function val(r,h){ var i=idx[h]; return i==null?null:r[i]; }
  E.osa.rows.forEach(function(r){ var z=String(val(r,'Mayordomía')||'').trim(); if(z==='Zona Norte')norte[val(r,'Hda')]=1; if(z&&!zona[val(r,'Hda')])zona[val(r,'Hda')]=z; });
  E.osa.rows.forEach(function(r,i){
    var hda=val(r,'Hda'), lote=val(r,'Lote'), k=keyOf(hda,lote), ed=(E.edits||{})[k]||{}, v={};
    ['Hda','Sector','Lote','Suerte Ing.','Area','Variedad','Numero Cortes','Fecha Ult. Cosecha','Fecha Siembra','Z. Agro'].forEach(function(h){ v[h]=val(r,h); });
    /* Correcciones del Inventario que siguen vigentes (el OSA aún trae el valor viejo) */
    Object.keys(ed).forEach(function(f){ if(f in v&&same(ed[f].base,val(r,f)))v[f]=f==='Area'?numArea(ed[f].v):ed[f].v; });
    var ao=num(val(r,'Area')), aCampo=!isNaN(num(v['Area']))&&Math.abs(num(v['Area'])-(isNaN(ao)?0:ao))>0.005; /* área de campo del Inventario (él, 23-dic-2026) */
    var fq=num(v['Fecha Ult. Cosecha']), cortes=num(v['Numero Cortes']); if(isNaN(cortes))cortes=0;
    var co=(E.cosechas||{})[k], fuc=fq, cosApp=false;
    if(co&&typeof co.fecha==='number'&&(isNaN(fq)||co.fecha>fq)){ fuc=co.fecha; cosApp=true;
      if(!(ed['Numero Cortes']&&same(ed['Numero Cortes'].base,val(r,'Numero Cortes'))))cortes=cortes+1; }
    var rAps=esRenovacion(v['Variedad'])?null:renovAps(E.aps,v['Suerte Ing.'],fuc,cortes,hoy), renovOSA=esRenovacion(v['Variedad'])||!!rAps, m=(E.mad||{})[k]||{};
    var p27=(E.ppto27||{})[k], tchM=num(m.tch), tchP=tchPpto(p27);
    var siem=num(v['Fecha Siembra']); if(cortes===0&&!isNaN(fuc)&&(isNaN(siem)||fuc>siem))siem=fuc;
    var viejo=null; if(!isNaN(tchM)&&antesDe(m.tT||m.t||m.act,siem)){ viejo=tchM; tchM=NaN; } if(!isNaN(tchP)&&antesDe((E.pptoT||{})[k],siem)){ if(viejo==null)viejo=tchP; tchP=NaN; } if(!isNaN(tchM)||!isNaN(tchP))viejo=null;
    var tch=!isNaN(tchM)?tchM:(!isNaN(tchP)?tchP:NaN), fuenteTch=!isNaN(tchM)?'app':(!isNaN(tchP)?'ppto':'');
    var renov=m.renov!=null?!!m.renov:false;
    var edad=renovOSA?0:(isNaN(fuc)?NaN:(hoy-fuc)/MES);
    var meses=cortes===0?cfg.plantilla:cfg.soca;
    var fEst=isNaN(fuc)?NaN:fuc+meses*MES;
    var fMad=isNaN(fEst)?NaN:fEst-cfg.semanas*(MES/4);
    var d=buscarDosis(cfg,v['Variedad']), area=num(v['Area']);
    var o={k:k,i:i,norte:!!norte[hda],zona:zona[hda]||'',hda:hda,hdaCorta:String(hda||'').replace(/^\d+\s+/,'').replace(/\s*\(.*\)\s*$/,''),
      sector:v['Sector'],lote:lote,suerte:v['Suerte Ing.'],area:isNaN(area)?0:area,campo:aCampo,areaOsa:isNaN(ao)?null:ao,variedad:v['Variedad'],cortes:cortes,
      plantilla:cortes===0,fuc:isNaN(fuc)?null:fuc,cosApp:cosApp,edad:isNaN(edad)?null:edad,
      tch:isNaN(tch)?null:tch,fuenteTch:fuenteTch,tchViejo:viejo,p27Vale:!isNaN(tchP),ppto27:p27,renov:renov,renovOSA:renovOSA,renovAps:rAps?String(rAps.labor||'En renovación'):'',pend:!!m.pend,
      dosis:d,ts:d&&!isNaN(tch)?dosisL(tch,d.ts):null,th:d&&!isNaN(tch)?dosisL(tch,d.th):null,
      fs:d&&!isNaN(tch)?dosisL(tch,d.fs):null,fh:d&&!isNaN(tch)?dosisL(tch,d.fh):null,b:d&&d.b!=null&&!isNaN(num(d.b))?num(d.b):null,
      mesesCos:meses,fEst:isNaN(fEst)?null:fEst,mesFinal:isNaN(fEst)?null:mesDe(fEst),edadPond:isNaN(fEst)?null:(fEst-fuc)/MES,
      anio:isNaN(fEst)?null:anioDe(fEst),fMad:isNaN(fMad)?null:fMad,planta:String(val(r,'Planta Cosecha')||'').trim(),fila:r};
    /* 12-dic-2026 (él): las suertes marcadas para renovación se cortan y después se renuevan, así que en la maduración siguen productivas: se maduran como las demás. Solo se excluyen las que el OSA ya trae en renovación (variedad «Renovación»). */
    o.excluida=o.renovOSA;
    /* 12-dic-2026 (él): si el OSA trae «Fecha Aplica Madurante» del ciclo actual (posterior al último corte), la fecha de madurante es la real y el estado «Aplicada». Pasadas 10 semanas sin cosechar (ventana DDA 6-10) = cosecha atrasada. */
    var fAp=num(val(r,'Fecha Aplica Madurante'));
    if(!o.excluida&&!isNaN(fAp)&&fAp>30000&&(o.fuc==null||fAp>o.fuc)){ o.fMadCalc=o.fMad; o.fAplica=fAp; o.fMad=fAp; o.semAplica=(hoy-fAp)/7; o.atrasada=o.semAplica>10; }
    o.estado=estado(o,hoy);
    marcas(o,m);
    filas.push(o);
  });
  divisiones(filas);
  return {cfg:cfg,filas:filas,hoy:hoy,cols:cols};
}
/* 26-dic-2026 (él): «¿Se puede aplicar el madurante?». m.apl = {ap:'no'|'parcial', ha, resto:'sem'|'res', nota, cic, anio}.
   · Vale solo para la cosecha en que se marcó: cic = última cosecha al marcar; si después hay otra cosecha (120 días o más), deja de valer
     y solo queda como recuerdo (aplAnt). Menos de 120 días = corrección de la fecha en el OSA.
   · «No, con restricción»: sale de atrasadas y no suma. Si el OSA trae la fecha de aplicación, manda el OSA y se pide confirmar.
   · «Solo una parte»: haM = lo que se madura; lo demás va aparte como semillero (haSem) o restricción (haRes). La fecha del OSA es la de esa parte. */
function marcas(o,m){
  var a=m.apl||null, vig=!!a&&(o.fuc==null||a.cic==null||o.fuc-a.cic<120);
  o.ap='si'; o.haM=o.area; o.haSem=0; o.haRes=0; o.apl=vig?a:null; o.div=m.div||null;
  o.aplAnt=a&&!vig&&(a.ap==='no'||a.resto==='res')?a:null;
  if(!vig||o.excluida)return;
  if(a.ap==='no'){ if(o.fAplica!=null)o.confirma=true; else { o.ap='no'; o.haM=0; o.haRes=o.area; o.estado='restr'; } return; }
  var ha=num(a.ha); if(a.ap==='parcial'&&ha>0&&ha<o.area-0.004){ o.ap='parcial'; o.resto=a.resto; o.haM=ha; o[a.resto==='sem'?'haSem':'haRes']=o.area-ha; }
}
/* Semillero pendiente por dividir en el OSA: m.div = {ha, area, cic, herm:[lotes con el mismo número al marcar], no}.
   Si la suerte llega con menos área y aparece otra con letra (216 → 216A), o.divide trae la pregunta. Nunca se decide solo. */
function divisiones(filas){
  filas.forEach(function(o){ if(!o.div)return; var n=/^\d+/.exec(nlote(o.lote)), ao=o.areaOsa==null?o.area:o.areaOsa; if(!n||!(ao<num(o.div.area)-0.004))return;
    var h=o.div.herm||[], l=hermanas(filas,o).filter(function(x){ return h.indexOf(nlote(x.lote))<0; }); if(!l.length)return;
    var f=ao.toFixed(2)+'|'+l.map(function(x){return nlote(x.lote);}).join(','); if(o.div.no===f)return;
    o.divide={firma:f,area:ao,l:l}; });
}
function hermanas(filas,o){ var n=(/^\d+/.exec(nlote(o.lote))||[''])[0]; return n?filas.filter(function(x){ return x!==o&&x.hda===o.hda&&(/^\d+/.exec(nlote(x.lote))||[''])[0]===n; }):[]; }
/* Estado de la aplicación respecto a hoy */
function estado(o,hoy){
  if(o.renovOSA)return 'renov';
  if(o.fAplica!=null)return 'aplicada';
  if(o.fMad==null)return 'sin';
  var d=o.fMad-hoy;
  if(d<0)return 'vencido'; if(d<=7)return 'semana'; if(d<=14)return 'urgente'; if(d<=31)return 'proximo'; return 'programado';
}
/* Razón por la que falta una dosis */
function faltaDosis(o,campo){ if(o.ap==='no')return 'Con restricción: no se aplica'; if(o.excluida)return o.renovAps?'En renovación según el Resumen APS':'En renovación según el OSA'; if(o.tch==null)return o.tchViejo!=null?'Recién sembrada: falta el TCH nuevo':'Falta el TCH presupuestado'; if(!o.dosis)return 'Variedad sin dosis en la tabla'; if(o.dosis[campo]==null||o.dosis[campo]==='')return 'La tabla no trae este dato (ND)'; return ''; }

window.MOTOR={tchPpto:tchPpto,hermanas:hermanas,MES:MES,DOSIS0:DOSIS0,CONFIG0:CONFIG0,config:config,calcular:calcular,estado:estado,faltaDosis:faltaDosis,buscarDosis:buscarDosis,
  keyOf:keyOf,nlote:nlote,num:num,hoySerial:hoySerial,fechaDe:fechaDe,mesDe:mesDe,anioDe:anioDe,nvar:nvar,RENAME:RENAME};
})();
