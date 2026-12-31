/* Labores CAVI · Descargar el Excel de Programación (25-dic-2026).
   Arma desde cero un .xlsx con las mismas hojas y columnas del libro «PROGRAMACION DE ROTURACION Y FERTILIZACIÓN CAVI» que él llevaba a mano.
   Aquí solo se da formato: los datos los reúne index.html (buscar «Descargar Excel»). No guarda ni cambia nada.
   Escritor de .xlsx adaptado de suelos-app/xlsx.js (apps independientes: es una copia). */
(function(){
'use strict';
/* ---- zip ---- */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zip(files){ var enc=new TextEncoder(), parts=[], cen=[], off=0, d=new Date();
  var dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF, dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  files.forEach(function(f){ var nm=enc.encode(f[0]), data=enc.encode(f[1]), crc=crc32(data), h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true); parts.push(new Uint8Array(h.buffer),nm,data);
    var c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true); cen.push(new Uint8Array(c.buffer),nm); off+=30+nm.length+data.length; });
  var cs=cen.reduce(function(s,x){return s+x.length;},0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(cen,[new Uint8Array(e.buffer)]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); }
function xe(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''); }
function colL(c){ var s='',n=c+1; while(n){ var m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=(n-m-1)/26; } return s; }

/* Estilos: 0 normal · 1 encabezado · 2 fecha · 3 0,00 · 4 título · 5 negrita · 6 negrita 0,00 · 7 nota */
var N='http://schemas.openxmlformats.org/spreadsheetml/2006/main', CAB='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
var ESTILOS=CAB+'<styleSheet xmlns="'+N+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>'+
 '<fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="13"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><i/><sz val="9"/><color rgb="FF5F6B62"/><name val="Arial"/></font></fonts>'+
 '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17324D"/><bgColor indexed="64"/></patternFill></fill></fills>'+
 '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
 '<cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+
 '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'+
 '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'+
 '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>'+
 '<xf numFmtId="2" fontId="3" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'+
 '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/* hoja: {nombre, filas:[[celda]], anchos:[], fijar:n, tabla:{nombre,fila,cols}}   celda: valor | {v,s,f} (f = fórmula, v = valor ya calculado) */
function hojaXml(h,SS){ var x=CAB+'<worksheet xmlns="'+N+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"'+(h.activa?' tabSelected="1"':'')+'>'+
    (h.fijar?'<pane ySplit="'+h.fijar+'" topLeftCell="A'+(h.fijar+1)+'" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews>';
  if(h.anchos)x+='<cols>'+h.anchos.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>';}).join('')+'</cols>';
  x+='<sheetData>'+h.filas.map(function(f,r){ if(!f||!f.length)return ''; return '<row r="'+(r+1)+'">'+f.map(function(c,i){ if(c==null||c==='')return ''; var o=typeof c==='object'?c:{v:c}, v=o.v, s=o.s?' s="'+o.s+'"':'', p='<c r="'+colL(i)+(r+1)+'"'+s, fx=o.f?'<f>'+xe(o.f)+'</f>':'';
      if(v==null||v==='')return fx?p+' t="str">'+fx+'<v></v></c>':(s?p+'/>':'');
      if(typeof v==='number'&&isFinite(v))return p+'>'+fx+'<v>'+v+'</v></c>';
      return fx?p+' t="str">'+fx+'<v>'+xe(v)+'</v></c>':p+' t="s"><v>'+SS(v)+'</v></c>'; }).join('')+'</row>'; }).join('')+'</sheetData>';
  return x+'<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape"/>'+(h.tabla?'<tableParts count="1"><tablePart r:id="rId1"/></tableParts>':'')+'</worksheet>'; }
function libro(hojas){ var R='http://schemas.openxmlformats.org/officeDocument/2006/relationships', P='http://schemas.openxmlformats.org/package/2006/relationships', M='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  var ss=[], si={}, usos=0, f=[], ct='', nt=0; function SS(v){ v=String(v); usos++; if(si['$'+v]==null){ si['$'+v]=ss.length; ss.push(v); } return si['$'+v]; }
  hojas.forEach(function(h,i){ f.push(['xl/worksheets/sheet'+(i+1)+'.xml',hojaXml(h,SS)]); ct+='<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+M+'worksheet+xml"/>';
    if(h.tabla){ nt++; var t=h.tabla, ref='A'+t.fila+':'+colL(t.cols.length-1)+Math.max(h.filas.length,t.fila+1);
      f.push(['xl/worksheets/_rels/sheet'+(i+1)+'.xml.rels',CAB+'<Relationships xmlns="'+P+'"><Relationship Id="rId1" Type="'+R+'/table" Target="../tables/table'+nt+'.xml"/></Relationships>']);
      f.push(['xl/tables/table'+nt+'.xml',CAB+'<table xmlns="'+N+'" id="'+nt+'" name="'+t.nombre+'" displayName="'+t.nombre+'" ref="'+ref+'" totalsRowShown="0"><autoFilter ref="'+ref+'"/><tableColumns count="'+t.cols.length+'">'+t.cols.map(function(c,k){return '<tableColumn id="'+(k+1)+'" name="'+xe(c)+'"/>';}).join('')+'</tableColumns><tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>']);
      ct+='<Override PartName="/xl/tables/table'+nt+'.xml" ContentType="'+M+'table+xml"/>'; } });
  var act=Math.max(0,hojas.findIndex(function(h){return h.activa;}));
  f.push(['xl/sharedStrings.xml',CAB+'<sst xmlns="'+N+'" count="'+usos+'" uniqueCount="'+ss.length+'">'+ss.map(function(s){return '<si><t xml:space="preserve">'+xe(s)+'</t></si>';}).join('')+'</sst>'],['xl/styles.xml',ESTILOS]);
  return zip([['[Content_Types].xml',CAB+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+M+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+M+'styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="'+M+'sharedStrings+xml"/>'+ct+'</Types>'],
    ['_rels/.rels',CAB+'<Relationships xmlns="'+P+'"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml',CAB+'<workbook xmlns="'+N+'" xmlns:r="'+R+'"><bookViews><workbookView activeTab="'+act+'"/></bookViews><sheets>'+hojas.map(function(h,i){return '<sheet name="'+xe(h.nombre)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
    ['xl/_rels/workbook.xml.rels',CAB+'<Relationships xmlns="'+P+'">'+hojas.map(function(h,i){return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>';}).join('')+'<Relationship Id="rId'+(hojas.length+1)+'" Type="'+R+'/styles" Target="styles.xml"/><Relationship Id="rId'+(hojas.length+2)+'" Type="'+R+'/sharedStrings" Target="sharedStrings.xml"/></Relationships>']].concat(f)); }

/* ---- Hojas ---- */
var ZN='Zona Norte';
function r2(n){ return Math.round(n*100)/100; }
function H(n){ return {v:r2(n||0),s:3}; } function F(d){ return d?{v:d,s:2}:''; }
function semana(d){ var a=new Date(Date.UTC(1899,11,30)+d*864e5).getUTCFullYear(), e=Math.round((Date.UTC(a,0,1)-Date.UTC(1899,11,30))/864e5); return Math.floor((d-e+(e-1)%7)/7)+1; }
function ruta(o){ return o==null||o===''?'':/^\d+$/.test(o)?+o:o; }
function suma(l,k){ return r2(l.reduce(function(s,x){return s+(x[k]||0);},0)); }
function cab(cols){ return cols.map(function(c){return {v:c,s:1};}); }
function anchos(cols,m){ return cols.map(function(c){ return m[c]||Math.max(10,Math.min(16,c.length+3)); }); }
var ANCH={'SECTOR-SUERTE':15,'FINCA':17,'DESCRIPCION DE LABOR':26,'COMENTARIOS':34,'Tecnico':19,'TECNICO':19,'TECNOLOGO':19,'EQUIPO/EMPRESA':17,'EMPRESA':17,'filtro realizado':12,'NUMERO DE LABOR':17,'OTROS PRODUCTOS':22,'BULTOS DE LA SUERTE':38,'FRACCIONAMIENTO':16,'Fraccionamiento':16,'REALIZADO PENDIENTE':14};
function subt(l,k,c,a,b){ return {v:suma(l,k),s:6,f:'SUBTOTAL(9,'+c+a+':'+c+b+')'}; }
function hojaTabla(nombre,tn,cols,arriba,filas,o){ var n=arriba.length, h=Object.assign({nombre:nombre,filas:arriba.concat([cab(cols)],filas),anchos:anchos(cols,ANCH),fijar:n+1,tabla:{nombre:tn,fila:n+1,cols:cols}},o||{}); return h; }

/* Renglón común: {s,l,finca,ai,c,tipo,ti,prog,real,pend,ruta,num,impl,emp,com,f1,tec,za,f,ab,rot,dos,otros,bul,ap}  (f = fecha realizado, c = fecha de corte) */
var C_ROT=['filtro realizado','SECTOR-SUERTE','FINCA','ZONA','AREA INVENTARIO','LOTE','FECHA CORTE','EDAD (DIAS)','DESCRIPCION DE LABOR','T-I','AREA PROG','AREA REALIZADA','AREA PENDIENTE','REALIZADO PENDIENTE','RUTA','NUMERO DE LABOR','FECHA REALIZADO','SEMANA','EQUIPO/EMPRESA','VERIFICACIÓN','COMENTARIOS','FECHA PRIMERA','DIAS ENTRE LA 1RA Y HOY','TECNOLOGO','ZA'];
var C_MAL=C_ROT.slice(0,18).concat(['EMPRESA'],C_ROT.slice(19),['Abonada']);
var C_ROTR=C_ROT.slice(1); C_ROTR[17]='EMPRESA';
function filaRot(x,n,hoy,mal){ var est=x.pend>0?'PENDIENTE':'REALIZADO', nl=mal?'':x.num===2?'SEGUNDA LABOR':'PRIMERA LABOR', na=mal||x.num!==2;
  var o=[{v:x.s+nl+est,f:'B'+n+'&P'+n+'&N'+n},x.s,x.finca,ZN,H(x.ai),x.l,F(x.c),{v:hoy-x.c,f:'TODAY()-G'+n},mal?x.num+(x.num===2?'da':x.num===1||x.num===3?'ra':'ta')+' Aplicación':x.impl||'POR DEFINIR',x.ti,H(x.prog),x.real?H(x.real):'',H(x.pend),{v:est,f:'IF(M'+n+'=0,"REALIZADO","PENDIENTE")'},ruta(x.ruta),nl,F(x.f),
    {v:x.f?semana(x.f):'',f:'IF(Q'+n+'="","",WEEKNUM(Q'+n+',1))'},x.emp,{v:est==='REALIZADO'?'OK':'',f:'IF(N'+n+'="REALIZADO","OK","")'},x.com,na?'No Aplica':F(x.f1),
    na?{v:hoy-x.c,f:'H'+n}:x.f1?{v:hoy-x.f1,f:'TODAY()-V'+n}:'',x.tec,x.za];
  if(mal)o.push(x.ab?'Abonada':'Sin Abonar'); return o; }
function filaRotR(x,n){ var na=x.num!==2, g=x.f?{v:x.f-x.c,f:'P'+n+'-F'+n}:'';
  return [x.s,x.finca,ZN,H(x.ai),x.l,F(x.c),g,x.impl||'POR DEFINIR',x.ti,H(x.prog),H(x.real),H(0),'REALIZADO',ruta(x.ruta),na?'PRIMERA LABOR':'SEGUNDA LABOR',F(x.f),{v:x.f?semana(x.f):'',f:'IF(P'+n+'="","",WEEKNUM(P'+n+',1))'},x.emp,'OK',x.com,na?'No Aplica':F(x.f1),na?(x.f?{v:x.f-x.c,f:'G'+n}:''):x.f1&&x.f?{v:x.f-x.f1,f:'P'+n+'-U'+n}:'',x.tec,x.za]; }
/* Dosis por ha en la columna donde él la escribe (comprobado contra su hoja FERT. REALIZADO): urea 46 → Nitro Xtend XP (antes de junio de 2026, en UREA 46N), urea 40 → UREA 40N, Top-Phos → MAP */
var DCOL={SAM:0,MENORES:1,NITROXTENDXP:2,KCL:4,MAP:5,TOPPHOS:5,NUTRIHUMIC:6,NHUMIC:6};
function nor(s){ return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,''); }
function dosis(l,f){ var d=['','','','','','',''], o=[]; (l||[]).forEach(function(p){ var k=nor(p.n), i=k==='UREA'?(+((p.g||[])[0])===40||(f&&f<46174)?3:2):DCOL[k], v=Math.round(p.d*100)/100; if(i==null)o.push(p.n+' '+String(v).replace('.',',')); else d[i]=(d[i]||0)+v; }); return {d:d,o:o.join(', ')}; }
var C_FER=['SECTOR-SUERTE','FINCA','ZONA','AREA INVENTARIO','LOTE','FECHA CORTE','EDAD HOY','SOCA/PLANTILLA','T-I','AREA PROGRAMADA','AREA REALIZADA','AREA PENDIENTE','REALIZADO PENDIENTE','RUTA','SAM (BULTOS)','MENORES (BULTOS)','Nitro Xtend XP (BULTOS)','UREA 40N (BULTOS)','KCL (BULTOS)','MAP (BULTOS)','Nutrihumic','FERTIRIO (m3)','ESTADO ROTURACIÓN','TOTAL UREA (KG)','TOTAL KCL (KG)','FECHA REALIZADO','SEMANA','EMPRESA',' ','Vinaza','FRACCIONAMIENTO','Fecha Primera','Días entre la 1ra y hoy','Tecnico','TIPO DE FERTILIZACIÓN','COMENTARIOS','OTROS PRODUCTOS'];
var C_FERR=C_FER.slice(); C_FERR[17]='UREA 46N (BULTOS)'; C_FERR[30]='Fraccionamiento'; C_FERR[33]='TECNICO';
function filaFer(x,n,hoy,hecha){ var D=dosis(x.dos,hecha?x.f:0), d=D.d, na=x.num!==2, a=hecha?x.real:x.pend, c=hecha?'K':'L';
  return [x.s,x.finca,ZN,H(x.ai),x.l,F(x.c),hecha?(x.f?{v:x.f-x.c,f:'Z'+n+'-F'+n}:''):{v:hoy-x.c,f:'TODAY()-F'+n},x.tipo,x.ti,H(x.prog),x.real?H(x.real):'',H(x.pend),{v:hecha?'REALIZADO':'PENDIENTE',f:'IF(L'+n+'=0,"REALIZADO","PENDIENTE")'},ruta(x.ruta)].concat(d,['',x.rot?'OK':'PENDIENTE',
    {v:r2((d[3]||0)*a),f:'R'+n+'*'+c+n},{v:r2((d[4]||0)*a),f:'S'+n+'*'+c+n},F(x.f),{v:x.f?semana(x.f):'',f:'IF(Z'+n+'="","",WEEKNUM(Z'+n+',1))'},x.emp,'','',na?'':'2DA FRACCIÓN',na?'No Aplica':F(x.f1),
    na?'1RA FRACCIÓN':x.f1?(hecha?(x.f?{v:x.f-x.f1,f:'Z'+n+'-AF'+n}:''):{v:hoy-x.f1,f:'TODAY()-AF'+n}):'',x.tec,x.impl,x.com,D.o]); }
var C_RR=['EQUIPO/EMPRESA','RUTA','ZONA','EDAD (DIAS)','SECTOR-SUERTE','LOTE','FINCA','DESCRIPCION DE LABOR','COMENTARIOS','AREA PENDIENTE','NUMERO DE LABOR'];
var C_RF=['EMPRESA','RUTA','ZONA','ESTADO ROTURACIÓN','SECTOR-SUERTE','LOTE','EDAD HOY','Nutrihumic','MENORES (BULTOS)','SAM (BULTOS)','Nitro Xtend XP (BULTOS)','KCL (BULTOS)','MAP (BULTOS)','UREA 40N (BULTOS)','Área (Has)','BULTOS DE LA SUERTE','COMENTARIOS'];
function porRuta(a,b){ return (!a.emp)-(!b.emp)||String(a.emp).localeCompare(String(b.emp),'es',{numeric:true})||(!a.ruta)-(!b.ruta)||String(a.ruta||'').localeCompare(String(b.ruta||''),'es',{numeric:true})||a.c-b.c; }
function lotesT(d){ var l=(d.lotes&&d.lotes.length?d.lotes:(d.suertes||[]).map(function(s){return s.lote;})).filter(function(x,i,a){return a.indexOf(x)===i;}); return l.length>1?l.slice(0,-1).join(', ')+' y '+l[l.length-1]:l.join(''); }
function num(v){ var n=typeof v==='number'?v:parseFloat(String(v==null?'':v).replace(',','.')); return isNaN(n)?0:n; }
function hojaAbono(R){ var f=[[],[]]; R.forEach(function(d){ var dos=!!d.apl2, t1=0, t2=0, ps=d.productos||[];
    f.push(['',F(d.serial)],['',{v:'FORMULA '+lotesT(d),s:5}],['',50,'BULTOS'],['',{v:'TOTAL',s:1},{v:'1RA Mecánica',s:1}].concat(dos?[{v:'2DA Manual',s:1}]:[]));
    ps.forEach(function(p){ var g=p.g||[], a=num(p.b1), b=num(p.b2), n=String(p.n).trim(), gr=g.some(function(x){return +x>0;})?'('+g.slice(0,+g[3]>0?4:3).map(Number).join('-')+')':''; t1+=a; t2+=b; f.push(['',n+gr,a].concat(dos?[b]:[])); });
    f.push(['',{v:'TOTAL',s:5},{v:r2(t1),s:5}].concat(dos?[{v:r2(t2),s:5}]:[]),[],[]); });
  f[0]=['',{v:'Bultos de 50 kg por hectárea, según las fórmulas de abono de la app Formulaciones',s:7}]; return {nombre:'Formulaciones 2026 Abono',filas:f,anchos:[3,34,15,15]}; }
function hojaHerb(R){ var f=[['',{v:'Dosis por hectárea, según las fórmulas de herbicidas de la app Formulaciones',s:7}],[]], g={}, o=[];
  R.forEach(function(d){ if(!g[d.serial]){ g[d.serial]=[]; o.push(d.serial); } g[d.serial].push(d); });
  o.forEach(function(k){ f.push(['',F(k)]); for(var i=0;i<g[k].length;i+=3){ var t=g[k].slice(i,i+3), m=Math.max.apply(null,t.map(function(d){return (d.productos||[]).length;})), a=[''];
      t.forEach(function(d){ a.push({v:'Fórmula '+lotesT(d),s:5},{v:d.metodo==='dron'?'Dron '+(d.agua||'')+' LITROS':'Manual',s:5},''); }); f.push(a);
      for(var j=0;j<m;j++){ var b=['']; t.forEach(function(d){ var p=(d.productos||[])[j]; b.push(p?p.n:'',p?(/^l$/i.test(p.u||'L')?num(p.dosis):String(p.dosis).replace('.',',')+' '+(p.u==='g'?'gramos':p.u)):'',''); }); f.push(b); } f.push([]); } f.push([]); });
  return {nombre:'Formulaciones 2026 Herbicidas',filas:f,anchos:[3,34,17,3,34,17,3,34,17]}; }
var LISTAS=[['Tipo Implemento',['TRIPLE','TOPO','TANDEM','CENITANDEM','SENCILLO','ESCARIFICACIÓN','CONVENCIONAL','CONVENCIONAL - TOPO','CONVENCIONAL - TOPO 6 SURCO','TANDEM SEGUIDO LABRANZA RED.','SUBESCA','DOBLE','MINI TANDEM','MODIFICADO 4 VÁSTAGOS','POR DEFINIR']],['Número de Labor',['PRIMERA LABOR','SEGUNDA LABOR','UNICA LABOR']],['Empresa',[]],['Labor',['CONTROL MALEZAS','RODEO','BIOESTIMULACIÓN']],
  ['Labor Preparación',['DESCEPADA 1','DESCEPADA 2','DESCEPADA 3','NIVELACIÓN','SUBSUELO 1','SUBSUELO 2','RASTROARADA 1','RASTROARADA 2','PULIDA 1','PULIDA 2','SURCADO','LIMPIEZA','LAND PLANE']],['Aplicaciones Herbicidas',['1ra Aplicación','2da Aplicación']]];
function hojaListas(emp){ var f=[[],[]], m=0; LISTAS.forEach(function(l){ m=Math.max(m,l[0]==='Empresa'?emp.length:l[1].length); }); for(var i=0;i<m;i++)f.push([]);
  LISTAS.forEach(function(l,k){ var c=2+k*2, v=l[0]==='Empresa'?emp:l[1]; f[1][c]={v:l[0],s:1}; v.forEach(function(x,i){f[2+i][c]=x;}); });
  f=f.map(function(r){ var o=[]; for(var i=0;i<r.length;i++)o.push(r[i]==null?'':r[i]); return o; }); return {nombre:'Lista Desplegable',filas:f,anchos:[4,4,32,4,18,4,18,4,20,4,20,4,24]}; }
/* Columnas de su hoja Inventario; segundo dato = nombre en el OSA cuando es distinto */
var C_INV=['Hda','Suerte Ing.','Sector','Lote',['Tecnologo','*tec'],'Orden de Suelo','Serie Suelo','Z. Agro','Area','Variedad','Fecha Siembra','Numero Cortes','Fecha Ult. Cosecha','Edad Cos. Anterior',['TCH Ant.','TCH ant.'],'TCHM','Rdto.','Edad a fecha reporte','1ra Apl.','2da Apl.','N/Ha. ','P/Ha. ','K/Ha. ','Pre-Emer.',['1ra Apl.','1ra Apl.2'],['2da Apl.','2da Apl.3'],'Riegos Recibidos','F. Ultimo Riego','F. est Cosecha yyyy | mm','Estimada a sembrar','Distancia Siembra','Z. Agro','Equivalencia Suerte','Madurante Sem DDA 6-10','Planta Cosecha','Toneladas Estimadas','TCH Estimado','F. est Cosecha yyyy|mm|dd','Mes-Semana ','Rango Riego','Rango Edad mas un mes','Rango Lab Cultivo ','mm Ciclo','mm ultimos 30 dias','F. ultima lluvia','Subsuelo DDC','Re Siembra DDC','Rodeo DDC','Control P&E DDC',['TCH anterior','TCH ant.'],'Riego Ultimo Mes','Días desde Ultimo Riego','mm ultimos 15 dias','Consociación de Suelos','Consociación de Suelos (Símbolo)','Profundidad Subsuelo','Implemento Subsuelo','Hrs Maq Subsuelo','Mayordomía','Diff TCH Est. / TCH Anterior','Hrs Maq Fertiliza Niv 1','# Jornales Riego','Edad Estimada cosecha','Pluviometro','Grupo de Humedad','Lara de 60','DD ultima lluvia','DD penultima lluvia','mm ultima lluvia','mm penultima lluvia','DD lluvia 15 dias vs Lara','Despaje ','Tipo cosecha','Vulnerabilidad','Vinaza Dosis'];
function hojaInv(I){ var n=C_INV.map(function(c){return typeof c==='string'?c:c[0];});
  return {nombre:'Inventario',fijar:5,anchos:n.map(function(c,i){return i===0?28:i===4?19:13;}),filas:[[],['','',{v:'OSA vigente en el Inventario, con sus correcciones',s:7}],[],[{v:'Inventario de Suertes Hacienda: ',s:4}],cab(n)].concat(I.map(function(o){ return C_INV.map(function(c){ var k=typeof c==='string'?c:c[1], v=o[k]; if(v==null)return ''; return typeof v==='number'&&v>20000&&v<60000&&/^(Fecha|F\. )/.test(k)?{v:v,s:2}:v; }); }))}; }

/* d: {hoy, rot,rotR,fert,fertR,mal:[renglones], abono,herb:[fórmulas con serial], empresas:[], inv:[objetos del OSA]} */
function hojas(d){ var h=d.hoy, A=d.rot.slice().sort(porRuta), B=d.fert.slice().sort(porRuta), nR=d.rot.length, nF=d.fert.length, nM=d.mal.length;
  var tr=['','','',''], tf=['','','','','','','','','','','','','','']; tr=tr.concat([{v:'AREA PENDIENTE',s:5}]); while(tr.length<9)tr.push(''); tr.push(subt(A,'pend','J',4,3+Math.max(1,nR))); tf.push(subt(B,'pend','O',4,3+Math.max(1,nF))); tf[13]={v:'AREA',s:5};
  var nota={v:'Ordenada por equipo o empresa y por ruta. Filtre en el encabezado: el total de arriba cambia con el filtro.',s:7};
  function sub(a,n,col,l,k){ var o=[]; col.forEach(function(c,i){ o[c[0]]=subt(l,c[1],colL(c[0]),a,a-1+Math.max(1,n)); }); var z=[]; for(var i=0;i<o.length;i++)z.push(o[i]||''); return z; }
  var K=[[10,'prog'],[11,'real'],[12,'pend']], KF=[[9,'prog'],[10,'real'],[11,'pend']];
  return [
    hojaTabla('RUTA FERTILIZACIÓN','RutaFertilizacion',C_RF,[[nota],tf],B.map(function(x,i){ var D=dosis(x.dos).d; return [x.emp||'Sin asignar',ruta(x.ruta),ZN,x.rot?'OK':'PENDIENTE',x.s,x.l,{v:h-x.c,f:'TODAY()-'+x.c},D[6],D[1],D[0],D[2],D[4],D[5],D[3],H(x.pend),x.bul||'',x.com]; })),
    hojaTabla('RUTA ROTURACIÓN','RutaRoturacion',C_RR,[[nota],tr],A.map(function(x){ return [x.emp||'Sin asignar',ruta(x.ruta),ZN,{v:h-x.c,f:'TODAY()-'+x.c},x.s,x.l,x.finca,x.impl||'POR DEFINIR',x.com,H(x.pend),x.num===2?'SEGUNDA LABOR':'PRIMERA LABOR']; }),{activa:true}),
    hojaTabla('ROT. REALIZADO 2024','Tabla5',C_ROTR,[],d.rotR.map(function(x,i){return filaRotR(x,i+2);})),
    hojaTabla('FERTILIZACION','Tabla2',C_FER,[sub(3,nF,KF,d.fert)],d.fert.map(function(x,i){return filaFer(x,i+3,h);})),
    hojaTabla('CONTROL MALEZAS','Tabla14',C_MAL,[[],sub(4,nM,K,d.mal)],d.mal.map(function(x,i){return filaRot(x,i+4,h,true);})),
    hojaTabla('ROTURACIÓN','Tabla1',C_ROT,[sub(4,nR,K,d.rot),[]],d.rot.map(function(x,i){return filaRot(x,i+4,h);})),
    hojaTabla('FERT. REALIZADO 2024','Tabla6',C_FERR,[sub(3,d.fertR.length,KF,d.fertR)],d.fertR.map(function(x,i){return filaFer(x,i+3,h,true);})),
    hojaAbono(d.abono),hojaHerb(d.herb),hojaListas(d.empresas),hojaInv(d.inv)]; }
/* Año cerrado (26-dic-2026): resumen, cuadrante de suelo y oportunidad, detalle por suerte y correcciones */
function anual(d){ function n(v){return {v:r2(v),s:3};} function b(v){return {v:v,s:5};} function p(v,t){ return t>0?Math.round(v/t*1000)/10:''; }
  var R=[[{v:'Labores de campo '+d.a+' · Zona Norte · Producciones Agrícolas CAVI',s:4}],[{v:'Datos guardados al cerrar '+d.a+', el '+d.fecha+'. Por hacer: lo que faltaba el 31 de diciembre.',s:7}],[]], C1=['Labor','Realizadas ha','Por hacer ha','Cerradas sin realizar ha','Avance %','Ideal ha','Normal ha','Tardío ha','Sin plazo o sin fecha ha','Promedio días'];
  R.push(cab(C1)); d.L.forEach(function(l){ var o=l.op; R.push([b(l.n),n(l.real),n(l.pend),n(l.cerr),p(l.real,l.real+l.pend),n(o.IDEAL),n(o.NORMAL),n(o.TARDIO),n(Math.max(0,l.real-o.IDEAL-o.NORMAL-o.TARDIO)),l.dias?Math.round(l.dias*10)/10:'']); });
  var MS=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']; R.push([],[{v:'Hectáreas realizadas por mes',s:4}],cab(['Labor'].concat(MS,['Sin fecha']))); d.L.forEach(function(l){ R.push([b(l.n)].concat(l.mes.map(n),[n(l.sf)])); });
  var Q=[[{v:'Condición del suelo y oportunidad · '+d.a,s:4}],[{v:'Hectáreas realizadas. Oportuno reúne Ideal y Normal. El porcentaje es dentro de cada condición de suelo.',s:7}],[],cab(['Labor','Suelo','Oportuno ha','Oportuno %','Tardío ha','Tardío %','Total ha'])];
  d.L.forEach(function(l){ if(l.t==='mal')return; [['FRIABLE','Friable'],['HUMEDO','Húmedo']].forEach(function(s){ var o=l.q[s[0]+'|OPORTUNO']||0, t=l.q[s[0]+'|TARDIO']||0; Q.push([b(l.n),s[1],n(o),p(o,o+t),n(t),p(t,o+t),n(o+t)]); }); Q.push([b(l.n),'Sin dato de suelo','','','','',n(l.ss)]); });
  Q.push([],[{v:'Por implemento, tipo y contratista',s:4}],cab(['Labor','Grupo','Nombre','Realizadas ha'])); d.L.forEach(function(l){ l.impl.forEach(function(x){Q.push([b(l.n),l.t.indexOf('rot')===0?'Implemento':'Tipo',x[0],n(x[1])]);}); l.emp.forEach(function(x){Q.push([b(l.n),'Contratista',x[0],n(x[1])]);}); });
  var CD=['Labor','Lote','Suerte','Tecnico','Zona agroecologica','Soca o plantilla','Corte o siembra','Fecha de la labor','Implemento o tipo','Contratista','Realizada ha','Por hacer ha','Cerrada sin realizar ha','Dias','Oportunidad','Suelo'], f=[];
  d.L.forEach(function(l){ l.f.forEach(function(x){ f.push([l.n,x.l,x.s,x.tec,x.za,x.tipo,F(x.c),F(x.f),x.im,x.em,n(x.real),n(x.pend),n(x.cerr),x.dias||'',x.op,x.su]); }); });
  var o=[{nombre:'Resumen',filas:R,anchos:[28,14,13,13,11,11,11,11,13,11,9,9,9,11],activa:true},{nombre:'Suelo y oportunidad',filas:Q,anchos:[28,20,24,14,12,11,12]},hojaTabla('Detalle','Detalle'+d.a,CD,[],f,{anchos:[26,8,12,22,12,12,13,13,24,18,12,12,14,8,12,10]})];
  if(d.corr.length)o.push({nombre:'Correcciones',filas:[cab(['Fecha','Quién','Lote','Labor','Qué cambió','Total antes ha','Total después ha'])].concat(d.corr.map(function(c){return [c.cuando,c.por,c.l,c.n,c.que,n(c.t0),n(c.t1)];})),anchos:[14,20,8,26,60,14,16],fijar:1});
  return o; }
window.XPROG={anual:anual,hojas:hojas,libro:libro,armar:function(d){return libro(hojas(d));},semana:semana,_:{colL:colL,filaRot:filaRot,filaRotR:filaRotR,filaFer:filaFer,C_ROT:C_ROT,C_ROTR:C_ROTR,C_MAL:C_MAL,C_FER:C_FER,C_FERR:C_FERR,C_INV:C_INV,lotesT:lotesT,num:num}};
})();
