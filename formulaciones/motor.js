/* Formulaciones CAVI · motor de cálculo (sin pantalla). Reglas tomadas del Excel de él
   «Formulaciones Agroquímicos y cantidad de paquetes siembra.xlsx» y de sus respuestas (2026-12-12):
   · HERBICIDA: dosis por ha × área de las suertes = total a sacar, redondeado a 1 decimal (REDONDEAR(x;1)).
     Método: Manual (200 L de agua/ha) o Dron (30 o 40 L/ha). El acondicionador de agua (Trionex) depende del agua:
     tabla fija por volumen 200 L → 350 cc/ha, 30 L → 51 cc/ha, 40 L → 68 cc/ha (sugerida y editable).
   · ABONO: bultos de 50 kg por ha en dos aplicaciones (1ra Mecánica y 2da Manual). Total = REDONDEAR(bultos/ha × área; 0).
     Nutrientes kg/ha = bultos/ha × 50 × grado ÷ 100 (grado N-P-K-S del producto: UREA 46-0-0, SAM 21-0-0-24, KCL 0-0-60, MAP 11-52-0).
   · SIEMBRA: paquetes/ha = 10.000 ÷ distancia entre surcos (1,65 o 1,75 m) ÷ bandereo (9 o 10 m); voluntarios 3 %;
     total = REDONDEAR(paquetes suerte + voluntarios; 0). Tratamiento de semilla (Vitavax): 100 g en bomba de 20 L
     alcanza para 600 paquetes → gramos = paquetes totales ÷ 600 × 100 (y en kilos). Otro producto: nombre, cantidad por bomba, paquetes por bomba.
   Fechas como seriales de Excel (días desde 1899-12-30), igual que las otras apps. */
(function(){
"use strict";

/* Catálogo inicial de productos (sale del Excel). tipo: h = herbicida, a = abono. unidad de la dosis por ha. */
var PRODUCTOS0=[
 {n:'Diuron',t:'h',u:'L'},{n:'Ametrina',t:'h',u:'L'},{n:'Terbutrina',t:'h',u:'L'},{n:'Atrazina',t:'h',u:'L'},
 {n:'Becano',t:'h',u:'L'},{n:'Ficloram',t:'h',u:'L'},{n:'Amina',t:'h',u:'L'},{n:'Mesotrione',t:'h',u:'L'},{n:'Lektor',t:'h',u:'L'},
 {n:'Lignok',t:'h',u:'L'},{n:'Cadus',t:'h',u:'g'},{n:'Meritus',t:'h',u:'g'},{n:'Envoke',t:'h',u:'g'},{n:'Metsulfuron 60wg',t:'h',u:'g'},
 {n:'Trionex',t:'h',u:'cc',acond:true},
 {n:'UREA',t:'a',g:[46,0,0,0]},{n:'SAM',t:'a',g:[21,0,0,24]},{n:'KCL',t:'a',g:[0,0,60,0]},{n:'MAP',t:'a',g:[11,52,0,0]},
 {n:'MENORES',t:'a',g:[0,0,0,0]},{n:'N Humic',t:'a',g:[0,0,0,0]},{n:'Nutrihumic',t:'a',g:[0,0,0,0]},{n:'Zinc',t:'a',g:[0,0,0,0]},{n:'Basifos',t:'a',g:[0,0,0,0]}
];
var ACOND0=[{agua:200,dosis:350},{agua:30,dosis:51},{agua:40,dosis:68}];
var TRAT0=[{n:'Vitavax',cant:100,u:'g',paq:600}];
var CONFIG0={productos:PRODUCTOS0,acond:ACOND0,trat:TRAT0,bulto:50,volunt:3,tecnicos:{}};
var UNIDADES=['L','kg','g','cc'];
var METODOS=[{k:'manual',t:'Manual',agua:200},{k:'dron',t:'Dron',agua:30},{k:'dron',t:'Dron',agua:40}];

function num(v){ if(typeof v==='number')return v; if(v==null)return NaN; var s=String(v).trim().replace(/\s/g,''); if(!s)return NaN; if(/^-?\d{1,3}(\.\d{3})*,\d+$/.test(s))s=s.replace(/\./g,'').replace(',','.'); else s=s.replace(',','.'); var n=Number(s); return isFinite(n)?n:NaN; }
/* REDONDEAR de Excel (mitades se alejan de cero) */
function red(x,d){ if(x==null||isNaN(x))return null; var p=Math.pow(10,d||0), y=Math.abs(x)*p; y=Math.round(y+1e-9); return (x<0?-y:y)/p; }
function hoySerial(){ var d=new Date(); return Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(1899,11,30))/864e5); }
function fechaDe(s){ return new Date(Date.UTC(1899,11,30)+Math.floor(s)*864e5); }
function serialDeISO(iso){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||''); if(!m)return null; return Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(1899,11,30))/864e5); }
function isoDe(s){ var d=fechaDe(s); return d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2)+'-'+('0'+d.getUTCDate()).slice(-2); }
function nlote(l){ var s=String(l==null?'':l).trim(); return /^\d+$/.test(s)?String(parseInt(s,10)):s.toUpperCase(); }
function keyOf(h,l){ return h+'|'+nlote(l); }
/* Clave de técnico: nombre de la hacienda | lote (p. ej. «033  Media Luna (Base 3)» + 310 → media luna|310).
   Por nombre y no por código: Riegos usa otros códigos de hacienda (Media Luna 003 en Riegos, 033 en el OSA). */
function nomHda(h){ return norm(String(h==null?"":h).replace(/^\s*\d+\s*/,"").replace(/\s*\(.*\)\s*$/,"")); }
function claveTec(hda,lote){ var n=nomHda(hda), l=nlote(lote); if(n)return n+"|"+l; var m=/^\s*(\d+)/.exec(String(hda==null?"":hda)); return (m?("000"+parseInt(m[1],10)).slice(-3):"")+"|"+l; }
function claveTecK(k){ var i=String(k||"").lastIndexOf("|"); return i<0?"":claveTec(k.slice(0,i),k.slice(i+1)); }
/* Mapa de Riegos (técnicos del Excel + cambios hechos en la app de Riegos) con claves normalizadas */
function mapaRiegos(base,app,hdas){ var o={}; hdas=hdas||{}; [base||{},app||{}].forEach(function(m){ Object.keys(m).forEach(function(k){ var i=k.indexOf("|"); if(i<0||!m[k])return; var c=k.slice(0,i).trim(), cod=/^\d+$/.test(c)?("000"+parseInt(c,10)).slice(-3):c; o[claveTec(hdas[cod]||c,k.slice(i+1))]=String(m[k]).trim(); }); }); return o; }
function norm(s){ return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim(); }

function config(c){ c=c||{}; var o={}; Object.keys(CONFIG0).forEach(function(k){ o[k]=c[k]!=null&&c[k]!==''?c[k]:CONFIG0[k]; });
  if(!Array.isArray(o.productos)||!o.productos.length)o.productos=PRODUCTOS0;
  if(!Array.isArray(o.acond)||!o.acond.length)o.acond=ACOND0;
  if(!Array.isArray(o.trat)||!o.trat.length)o.trat=TRAT0;
  if(!o.tecnicos||typeof o.tecnicos!=="object"||Array.isArray(o.tecnicos))o.tecnicos={};
  o.bulto=num(o.bulto)>0?num(o.bulto):50; o.volunt=num(o.volunt)>=0?num(o.volunt):3; return o; }
function producto(cfg,nombre){ var n=norm(nombre); for(var i=0;i<cfg.productos.length;i++)if(norm(cfg.productos[i].n)===n)return cfg.productos[i]; return null; }
/* Acondicionador sugerido para un volumen de agua (tabla fija; si el volumen no está, proporcional a 1,7 cc por litro) */
function acondPara(cfg,agua){ agua=num(agua); if(isNaN(agua)||agua<=0)return null; for(var i=0;i<cfg.acond.length;i++)if(num(cfg.acond[i].agua)===agua)return num(cfg.acond[i].dosis); return red(agua*1.7,0); }

/* ---------------- Suertes del OSA vigente (Zona Norte) ---------------- */
var RENAME={'TCHM':'TCHM2','TCH anterior':'TCH ant.','TCH Ant.':'TCH ant.','TCH ant':'TCH ant.'};
function same(a,b){ if(a==null&&b==null)return true; if(typeof a==='number'||typeof b==='number')return Math.abs(num(a)-num(b))<1e-9; return String(a==null?'':a).trim()===String(b==null?'':b).trim(); }
function numArea(v){ if(typeof v==='number')return v; var s=String(v==null?'':v).replace(/\s/g,'').replace(/^=/,'').replace(/,/g,'.'); if(!/^[+-]?[0-9.]+([+-][0-9.]+)*$/.test(s))return NaN; return s.match(/[+-]?[0-9.]+/g).reduce(function(a,b){return a+Number(b);},0); }
function suertes(E){
  var out=[]; if(!E||!E.osa||!E.osa.cols)return out;
  var cols=E.osa.cols.map(function(h){ return RENAME[h]||h; }), idx={}; cols.forEach(function(h,i){ if(idx[h]==null)idx[h]=i; });
  function val(r,h){ var i=idx[h]; return i==null?null:r[i]; }
  var norte={}; E.osa.rows.forEach(function(r){ if(String(val(r,'Mayordomía')||'').trim()==='Zona Norte')norte[val(r,'Hda')]=1; });
  E.osa.rows.forEach(function(r){
    var hda=val(r,'Hda'); if(!norte[hda])return;
    var lote=val(r,'Lote'), k=keyOf(hda,lote), ed=(E.edits||{})[k]||{}, v={};
    ['Sector','Suerte Ing.','Area','Variedad','Numero Cortes','Z. Agro','TCH ant.','Fecha Ult. Cosecha'].forEach(function(h){ v[h]=val(r,h); });
    Object.keys(ed).forEach(function(f){ if(f in v&&same(ed[f].base,val(r,f)))v[f]=ed[f].v; });
    var area=numArea(v['Area']), ao=num(val(r,'Area')), campo=!isNaN(area)&&Math.abs(area-(isNaN(ao)?0:ao))>0.005; /* área de campo del Inventario (él, 23-dic-2026) */
    out.push({k:k,hda:hda,hdaCorta:String(hda||'').replace(/^\d+\s+/,'').replace(/\s*\(.*\)\s*$/,''),sector:v['Sector'],lote:nlote(lote),
      suerte:v['Suerte Ing.'],area:isNaN(area)?0:red(area,2),variedad:v['Variedad'],cortes:num(v['Numero Cortes']),za:v['Z. Agro'],tchAnt:num(v['TCH ant.']),fUlt:num(v['Fecha Ult. Cosecha']),campo:campo,areaOsa:isNaN(ao)?null:red(ao,2)});
  });
  out.sort(function(a,b){ return String(a.hdaCorta).localeCompare(String(b.hdaCorta))||String(a.lote).localeCompare(String(b.lote),'es',{numeric:true}); });
  return out;
}

/* ---------------- Cálculos por tipo ---------------- */
function areaDe(l){ return red((l||[]).reduce(function(s,x){ var a=num(x.area); return s+(isNaN(a)?0:a); },0),2); }

/* Herbicida: d = {suertes:[{k,hda,lote,area}], metodo, agua, productos:[{n,dosis,u,acond}]} */
function calcHerbicida(d){
  var ss=d.suertes||[], area=areaDe(ss), agua=num(d.agua);
  var prods=(d.productos||[]).filter(function(p){ return p&&String(p.n||'').trim(); }).map(function(p){
    var dos=num(p.dosis), ok=!isNaN(dos);
    return {n:p.n,u:p.u||'L',acond:!!p.acond,dosis:ok?dos:null,total:ok?red(dos*area,1):null,
      por:ss.map(function(s){ var a=num(s.area); return ok&&!isNaN(a)?red(dos*a,1):null; })};
  });
  return {area:area,agua:isNaN(agua)?null:agua,aguaTotal:isNaN(agua)?null:red(agua*area,0),productos:prods,suertes:ss};
}
/* Abono: d = {suertes, apl2:bool, productos:[{n,g:[N,P,K,S],b1,b2}]}
   Refuerzo: igual, con d.forma (una sola aplicación). En las formas líquidas b1 son LITROS por ha: total a 1 decimal y sin nutrientes (falta la densidad). */
function esLiquida(d){ return !!d&&(d.forma==='mecliq'||d.forma==='manliq'); }
function calcAbono(d,cfg){
  cfg=cfg||config(); var ss=d.suertes||[], area=areaDe(ss), kg=cfg.bulto, nut=[0,0,0,0], t1=0, t2=0, th1=0, th2=0, liq=esLiquida(d), D=liq?1:0;
  var prods=(d.productos||[]).filter(function(p){ return p&&String(p.n||'').trim(); }).map(function(p){
    var b1=num(p.b1), b2=d.apl2?num(p.b2):NaN, g=(p.g||[0,0,0,0]).map(function(x){ var n=num(x); return isNaN(n)?0:n; });
    var bh=(isNaN(b1)?0:b1)+(isNaN(b2)?0:b2);
    if(!liq)g.forEach(function(x,i){ nut[i]+=bh*kg*x/100; });
    var o={n:p.n,g:g,b1:isNaN(b1)?null:b1,b2:isNaN(b2)?null:b2,bh:bh,
      tot1:isNaN(b1)?null:red(b1*area,D),tot2:isNaN(b2)?null:red(b2*area,0),
      por:ss.map(function(s){ var a=num(s.area); if(isNaN(a))return null; return {t1:isNaN(b1)?null:red(b1*a,D),t2:isNaN(b2)?null:red(b2*a,0)}; })};
    o.total=(o.tot1||0)+(o.tot2||0);
    if(!isNaN(b1)){ th1+=b1; t1+=o.tot1; } if(!isNaN(b2)){ th2+=b2; t2+=o.tot2; }
    return o;
  });
  return {area:area,productos:prods,suertes:ss,bh1:red(th1,2),bh2:red(th2,2),tot1:red(t1,D),tot2:t2,total:red(t1+t2,D),liq:liq,
    nut:nut.map(function(x){ return red(x,1); }),kgHa:red((th1+th2)*kg,1)};
}
/* Siembra: d = {filas:[{suerte,tablon,finca,area,variedad,origen,surco,bandereo}], volunt, trat:{n,cant,u,paq}} */
function paqHa(surco,band){ surco=num(surco); band=num(band); return surco>0&&band>0?10000/surco/band:null; }
function calcSiembra(d,cfg){
  cfg=cfg||config(); var vp=num(d.volunt); if(isNaN(vp))vp=cfg.volunt;
  var tot={area:0,suerte:0,volunt:0,total:0};
  var filas=(d.filas||[]).map(function(f){
    var ph=paqHa(f.surco,f.bandereo), a=num(f.area), ps=ph!=null&&!isNaN(a)?ph*a:null, vo=ps!=null?ps*vp/100:null;
    var o=Object.assign({},f,{paqHa:ph==null?null:red(ph,1),paqSuerte:ps==null?null:red(ps,0),volunt:vo==null?null:red(vo,0),total:ps==null?null:red(ps+vo,0)});
    if(!isNaN(a))tot.area+=a; if(o.total!=null){ tot.suerte+=ps; tot.volunt+=vo; tot.total+=o.total; }
    return o;
  });
  tot.area=red(tot.area,2); tot.suerte=red(tot.suerte,0); tot.volunt=red(tot.volunt,0);
  var t=d.trat||null, trat=null;
  if(t&&String(t.n||'').trim()){ var c=num(t.cant), q=num(t.paq);
    if(c>0&&q>0){ var cant=tot.total/q*c, u=t.u||'g';
      trat={n:t.n,cant:c,u:u,paq:q,bombas:red(tot.total/q,1),total:u==='g'||u==='cc'?red(cant,0):red(cant,2),
        mayor:u==='g'?{v:red(cant/1000,2),u:'kg'}:u==='cc'?{v:red(cant/1000,2),u:'L'}:null}; } else trat={n:t.n,falta:true}; }
  return {filas:filas,tot:tot,volunt:vp,trat:trat};
}
/* Equivalencia de un total en unidad mayor (cc → L, g → kg) */
function mayor(v,u){ if(v==null)return null; if(u==='cc')return {v:red(v/1000,2),u:'L'}; if(u==='g')return {v:red(v/1000,2),u:'kg'}; return null; }
function nuevoId(){ return Date.now().toString(36)+Math.random().toString(36).slice(2,8); }

window.MOTOR={CONFIG0:CONFIG0,PRODUCTOS0:PRODUCTOS0,ACOND0:ACOND0,TRAT0:TRAT0,UNIDADES:UNIDADES,METODOS:METODOS,
  config:config,producto:producto,acondPara:acondPara,suertes:suertes,calcHerbicida:calcHerbicida,calcAbono:calcAbono,esLiquida:esLiquida,calcSiembra:calcSiembra,
  paqHa:paqHa,areaDe:areaDe,mayor:mayor,num:num,red:red,norm:norm,nlote:nlote,keyOf:keyOf,claveTec:claveTec,claveTecK:claveTecK,mapaRiegos:mapaRiegos,hoySerial:hoySerial,fechaDe:fechaDe,serialDeISO:serialDeISO,isoDe:isoDe,nuevoId:nuevoId};
})();
