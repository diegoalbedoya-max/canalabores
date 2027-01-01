/* Control labores campo · leer y escribir Excel (.xlsx) sin librerías. Lector adaptado de madurantes-app (apps independientes).
   El escritor admite fórmulas con valor ya calculado, listas desplegables y gráficos combinados (columnas + línea en eje secundario). */
(function(){
"use strict";
/* ---------------- Lectura ---------------- */
function u16(b,o){return b[o]|(b[o+1]<<8);} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0;}
function unzip(buf){ var b=new Uint8Array(buf), e=-1;
  for(var i=b.length-22;i>=Math.max(0,b.length-70000);i--){if(u32(b,i)===0x06054b50){e=i;break;}}
  if(e<0)throw new Error('No se pudo leer el archivo. ¿Es un Excel .xlsx?');
  var n=u16(b,e+10), off=u32(b,e+16), files={};
  for(var k=0;k<n;k++){ var m=u16(b,off+10), cs=u32(b,off+20), nl=u16(b,off+28), xl=u16(b,off+30), cl=u16(b,off+32), lo=u32(b,off+42);
    var name=new TextDecoder().decode(b.subarray(off+46,off+46+nl)), ds=lo+30+u16(b,lo+26)+u16(b,lo+28);
    files[name]={m:m,data:b.subarray(ds,ds+cs)}; off+=46+nl+xl+cl; }
  return files; }
function inflate(f){ if(f.m===0)return Promise.resolve(new TextDecoder().decode(f.data));
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('Este navegador es muy antiguo para leer Excel. Actualice Chrome o Safari.'));
  return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
function xml(t){return new DOMParser().parseFromString(t,'application/xml');}
function tags(n,t){return n.getElementsByTagName(t);}
function colIdx(ref){var m=/^([A-Z]+)/.exec(ref)[1],n=0;for(var i=0;i<m.length;i++)n=n*26+(m.charCodeAt(i)-64);return n-1;}
function leer(buf){
  var z=unzip(buf); function get(p){return z[p]?inflate(z[p]):Promise.resolve(null);}
  return Promise.all([get('xl/workbook.xml'),get('xl/_rels/workbook.xml.rels'),get('xl/sharedStrings.xml')]).then(function(r){
    if(!r[0])throw new Error('No se pudo leer el archivo. ¿Es un Excel .xlsx?');
    var wb=xml(r[0]), rels=xml(r[1]||'<x/>'), ss=[];
    if(r[2]){var si=tags(xml(r[2]),'si');for(var i=0;i<si.length;i++){var ts=tags(si[i],'t'),s='';for(var j=0;j<ts.length;j++)s+=ts[j].textContent;ss.push(s);}}
    var rmap={}, rl=tags(rels,'Relationship'); for(var a=0;a<rl.length;a++)rmap[rl[a].getAttribute('Id')]=rl[a].getAttribute('Target');
    var sh=tags(wb,'sheet'), hojas=[];
    for(var q=0;q<sh.length;q++){ var rid=sh[q].getAttribute('r:id')||sh[q].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'); var tg=(rmap[rid]||'').replace(/^\/?xl\//,'').replace(/^\//,''); hojas.push({nombre:sh[q].getAttribute('name'),ruta:'xl/'+tg,oculta:sh[q].getAttribute('state')==='hidden'}); }
    return Promise.all(hojas.map(function(s){ return get(s.ruta).then(function(t){ s.grid=t?rejilla(t,ss):[]; return s; }); }));
  }); }
function rejilla(t,ss){ var d=xml(t), rows=tags(d,'row'), g=[];
  for(var i=0;i<rows.length;i++){ var rn=+rows[i].getAttribute('r'), cs=tags(rows[i],'c'), arr=[];
    for(var j=0;j<cs.length;j++){ var c=cs[j], ty=c.getAttribute('t'), v=tags(c,'v')[0], val=null;
      if(ty==='s')val=v?ss[+v.textContent]:null; else if(ty==='inlineStr'){var ts=tags(c,'t'),x='';for(var k=0;k<ts.length;k++)x+=ts[k].textContent;val=x;}
      else if(ty==='str'||ty==='e')val=v?v.textContent:null; else if(ty==='b')val=v?v.textContent==='1':null; else val=v&&v.textContent!==''?Number(v.textContent):null;
      arr[colIdx(c.getAttribute('r'))]=val; }
    g[rn-1]=arr; }
  return g; }

/* ---------------- Escritura ---------------- */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zip(files){ var enc=new TextEncoder(), parts=[], cen=[], off=0, d=new Date();
  var dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF, dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  files.forEach(function(f){ var nm=enc.encode(f[0]), data=enc.encode(f[1]), crc=crc32(data), h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    var c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nm); off+=30+nm.length+data.length; });
  var cs=cen.reduce(function(s,x){return s+x.length;},0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(cen,[new Uint8Array(e.buffer)]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); }
function xe(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''); }
function colL(c){ var s='',n=c+1; while(n){ var m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=(n-m-1)/26; } return s; }
function cref(c,r){ return colL(c)+(r+1); }

/* Estilos (índice s): 0 normal · 1 encabezado · 2 fecha · 3 0.00 · 4 título · 5 0.0 · 6 0 · 7 0.0% · 8 encabezado oscuro
   9 total 0.00 (negrita) · 10 total 0.0% (negrita) · 11 negrita · 12 celda para escoger (amarilla, negrita) · 13 nota gris (cursiva) · 14 0.000 */
var ESTILOS='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
 '<numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.0"/><numFmt numFmtId="166" formatCode="0.000"/></numFmts>'+
 '<fonts count="6"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="14"/><color rgb="FF17324D"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><i/><sz val="9"/><color rgb="FF6F7B72"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts>'+
 '<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EAF2"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17324D"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF1CC"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F0"/></patternFill></fill></fills>'+
 '<borders count="2"><border/><border><top style="thin"><color rgb="FF8A958E"/></top></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>'+
 '<cellXfs count="15"><xf/>'+
 '<xf fontId="1" fillId="2" applyFont="1" applyFill="1"><alignment wrapText="1" vertical="center"/></xf>'+
 '<xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="2" applyNumberFormat="1"/>'+
 '<xf fontId="2" applyFont="1"/>'+
 '<xf numFmtId="165" applyNumberFormat="1"/><xf numFmtId="1" applyNumberFormat="1"/><xf numFmtId="10" applyNumberFormat="1"/>'+
 '<xf fontId="3" fillId="3" applyFont="1" applyFill="1"><alignment wrapText="1" vertical="center"/></xf>'+
 '<xf numFmtId="2" fontId="1" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="10" fontId="1" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"/>'+
 '<xf fontId="1" applyFont="1"/><xf fontId="5" fillId="4" applyFont="1" applyFill="1"/><xf fontId="4" applyFont="1"/><xf numFmtId="166" applyNumberFormat="1"/>'+
 '</cellXfs></styleSheet>';

/* hoja: {nombre, anchos:[], filas:[[celda]], fijar:n, filtro:bool, listas:[{ref,formula}], graficos:[{...}], oculta:bool}
   celda: valor | {v, s, f}  (f = fórmula sin «=», v = valor ya calculado) */
function hojaXml(h,idDibujo){ var nc=0, x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">';
  h.filas.forEach(function(f){ if(f)nc=Math.max(nc,f.length); });
  x+='<sheetViews><sheetView workbookViewId="0"'+(h.sinCuadricula?' showGridLines="0"':'')+'>'+(h.fijar?'<pane ySplit="'+h.fijar+'" topLeftCell="A'+(h.fijar+1)+'" activePane="bottomLeft" state="frozen"/>':'')+'</sheetView></sheetViews>';
  if(h.anchos)x+='<cols>'+h.anchos.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>';}).join('')+'</cols>';
  x+='<sheetData>'+h.filas.map(function(f,r){ if(!f||!f.length)return ''; return '<row r="'+(r+1)+'">'+f.map(function(c,i){ if(c==null||c==='')return ''; var v=c, s=0, fo=null; if(typeof c==='object'){ v=c.v; s=c.s||0; fo=c.f||null; }
      var ref=cref(i,r), fx=fo?'<f>'+xe(fo)+'</f>':'';
      if(v==null||v===''){ return fo?'<c r="'+ref+'"'+(s?' s="'+s+'"':'')+' t="str">'+fx+'<v></v></c>':(s?'<c r="'+ref+'" s="'+s+'"/>':''); }
      if(typeof v==='number'&&isFinite(v))return '<c r="'+ref+'"'+(s?' s="'+s+'"':'')+'>'+fx+'<v>'+v+'</v></c>';
      if(fo)return '<c r="'+ref+'"'+(s?' s="'+s+'"':'')+' t="str">'+fx+'<v>'+xe(v)+'</v></c>';
      return '<c r="'+ref+'" t="inlineStr"'+(s?' s="'+s+'"':'')+'><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'; }).join('')+'</row>'; }).join('')+'</sheetData>';
  if(h.filtro&&h.filas.length)x+='<autoFilter ref="A'+(h.filtro)+':'+cref(nc-1,h.filas.length-1)+'"/>';
  if(h.listas&&h.listas.length)x+='<dataValidations count="'+h.listas.length+'">'+h.listas.map(function(l){ return '<dataValidation type="list" allowBlank="1" showInputMessage="1" sqref="'+l.ref+'"><formula1>'+xe(l.formula)+'</formula1></dataValidation>'; }).join('')+'</dataValidations>';
  x+='<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>';
  if(idDibujo)x+='<drawing r:id="rId1"/>';
  return x+'</worksheet>'; }

/* Gráfico combinado: columnas (área, eje izq.) + línea (% de área, eje der.). g = {hoja, titulo, cat:'B5:B7', area:'C5:C7', pct:'D5:D7', serA, serP, colores:[hex], desde:[col,fila], hasta:[col,fila]} */
function graficoXml(g){
  var H="'"+g.hoja.replace(/'/g,"''")+"'!", C='http://schemas.openxmlformats.org/drawingml/2006/chart', A='http://schemas.openxmlformats.org/drawingml/2006/main';
  function abs(r){ return r.split(':').map(function(p){ var m=/^([A-Z]+)(\d+)$/.exec(p); return '$'+m[1]+'$'+m[2]; }).join(':'); }
  function tx(t){ return '<c:tx><c:v>'+xe(t)+'</c:v></c:tx>'; }
  function txt(t,sz,b){ return '<c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="'+sz+'" b="'+(b?1:0)+'"/></a:pPr><a:r><a:rPr lang="es-CO" sz="'+sz+'" b="'+(b?1:0)+'"><a:solidFill><a:srgbClr val="15201A"/></a:solidFill></a:rPr><a:t>'+xe(t)+'</a:t></a:r></a:p></c:rich></c:tx>'; }
  function lbls(fmt,pos){ return '<c:dLbls>'+(fmt?'<c:numFmt formatCode="'+fmt+'" sourceLinked="0"/>':'')+'<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900" b="1"/></a:pPr><a:endParaRPr lang="es-CO"/></a:p></c:txPr>'+(pos?'<c:dLblPos val="'+pos+'"/>':'')+'<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>'; }
  var pts=(g.colores||[]).map(function(c,i){ return '<c:dPt><c:idx val="'+i+'"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="'+c.replace('#','')+'"/></a:solidFill></c:spPr></c:dPt>'; }).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="'+C+'" xmlns:a="'+A+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/><c:chart>'+
   '<c:title>'+txt(g.titulo,1300,true)+'<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>'+
   '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/>'+tx(g.serA||'Área (ha)')+
     '<c:spPr><a:solidFill><a:srgbClr val="17324D"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>'+pts+lbls('#,##0.0','outEnd')+
     '<c:cat><c:strRef><c:f>'+H+abs(g.cat)+'</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>'+H+abs(g.area)+'</c:f></c:numRef></c:val></c:ser>'+
     '<c:gapWidth val="70"/><c:axId val="101"/><c:axId val="102"/></c:barChart>'+
   '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/><c:ser><c:idx val="1"/><c:order val="1"/>'+tx(g.serP||'% de área')+
     '<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="B57A00"/></a:solidFill><a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="7"/><c:spPr><a:solidFill><a:srgbClr val="B57A00"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:marker>'+lbls('0.0%','t')+
     '<c:cat><c:strRef><c:f>'+H+abs(g.cat)+'</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>'+H+abs(g.pct)+'</c:f></c:numRef></c:val><c:smooth val="0"/></c:ser>'+
     '<c:marker val="1"/><c:axId val="103"/><c:axId val="104"/></c:lineChart>'+
   '<c:catAx><c:axId val="101"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900" b="1"/></a:pPr><a:endParaRPr lang="es-CO"/></a:p></c:txPr><c:crossAx val="102"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>'+
   '<c:valAx><c:axId val="102"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="D5DCD2"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:title>'+txt('ha',900,false)+'<c:overlay val="0"/></c:title><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="101"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>'+
   '<c:catAx><c:axId val="103"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="1"/><c:axPos val="b"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="104"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>'+
   '<c:valAx><c:axId val="104"/><c:scaling><c:orientation val="minMax"/><c:max val="1"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="r"/><c:numFmt formatCode="0%" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="103"/><c:crosses val="max"/><c:crossBetween val="between"/></c:valAx>'+
   '</c:plotArea><c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>'+
   '<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="9525"><a:solidFill><a:srgbClr val="D5DCD2"/></a:solidFill></a:ln></c:spPr></c:chartSpace>'; }
function dibujoXml(gs,base){ return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'+
  gs.map(function(g,i){ return '<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>'+g.desde[0]+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+g.desde[1]+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>'+g.hasta[0]+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>'+g.hasta[1]+'</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>'+
    '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="'+(i+2)+'" name="Gráfico '+(i+1)+'"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId'+(i+1)+'"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>'; }).join('')+'</xdr:wsDr>'; }

function libro(hojas){
  var R='http://schemas.openxmlformats.org/officeDocument/2006/relationships', P='http://schemas.openxmlformats.org/package/2006/relationships';
  var ct=['<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'];
  var f=[], nd=0, ng=0, nombres=[];
  hojas.forEach(function(h,i){
    ct.push('<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
    var tieneG=h.graficos&&h.graficos.length;
    f.push(['xl/worksheets/sheet'+(i+1)+'.xml',hojaXml(h,tieneG)]);
    if(tieneG){ nd++;
      f.push(['xl/worksheets/_rels/sheet'+(i+1)+'.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="'+P+'"><Relationship Id="rId1" Type="'+R+'/drawing" Target="../drawings/drawing'+nd+'.xml"/></Relationships>']);
      ct.push('<Override PartName="/xl/drawings/drawing'+nd+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
      var rels=[];
      h.graficos.forEach(function(g,j){ ng++; g.hoja=h.nombre; f.push(['xl/charts/chart'+ng+'.xml',graficoXml(g)]);
        ct.push('<Override PartName="/xl/charts/chart'+ng+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>');
        rels.push('<Relationship Id="rId'+(j+1)+'" Type="'+R+'/chart" Target="../charts/chart'+ng+'.xml"/>'); });
      f.push(['xl/drawings/drawing'+nd+'.xml',dibujoXml(h.graficos)]);
      f.push(['xl/drawings/_rels/drawing'+nd+'.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="'+P+'">'+rels.join('')+'</Relationships>']);
    }
    if(h.filtro){ var nc=0; h.filas.forEach(function(r){ if(r)nc=Math.max(nc,r.length); }); nombres.push('<definedName name="_xlnm._FilterDatabase" localSheetId="'+i+'" hidden="1">\''+xe(h.nombre.replace(/'/g,"''"))+'\'!$A$'+h.filtro+':$'+colL(nc-1)+'$'+h.filas.length+'</definedName>'); }
  });
  var activa=Math.max(0,hojas.findIndex(function(h){ return h.activa; }));
  f.unshift(['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+ct.join('')+'</Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="'+P+'"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="'+R+'"><bookViews><workbookView activeTab="'+activa+'"/></bookViews><sheets>'+
      hojas.map(function(h,i){return '<sheet name="'+xe(h.nombre)+'" sheetId="'+(i+1)+'"'+(h.oculta?' state="hidden"':'')+' r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets>'+
      (nombres.length?'<definedNames>'+nombres.join('')+'</definedNames>':'')+'<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="'+P+'">'+hojas.map(function(h,i){return '<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>';}).join('')+'<Relationship Id="rId'+(hojas.length+1)+'" Type="'+R+'/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml',ESTILOS]);
  return zip(f); }

window.CTL_XLSX={leer:leer,libro:libro,colL:colL,cref:cref};
})();
