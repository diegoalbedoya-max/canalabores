/* Labores CAVI · Llenar los dos Control (25-dic-2026).
   Usa como molde el archivo .xlsm de él: solo cambia las casillas que se digitan en la hoja B.D. y agrega las suertes que falten.
   Tableros, tablas dinámicas, gráficos, macros, colores, notas y fórmulas quedan como están. El archivo nunca sale del equipo. */
(function(){
'use strict';
var DIAS=45, MIN=0.05, MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function u16(b,o){return b[o]|(b[o+1]<<8);} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0;}
function nor(s){ return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,''); }
function lote(v){ v=String(v==null?'':v).trim(); return /^#/.test(v)?'':v.toUpperCase().replace(/^0+(?=\w)/,''); }
function r2(n){ return Math.round(n*100)/100; }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function des(s){ return String(s).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(_,n){return String.fromCharCode(+n);}).replace(/&amp;/g,'&'); }
function txt(b){ return new TextDecoder().decode(b); } function bin(s){ return new TextEncoder().encode(s); }

/* ---- Zip: lo que no se toca se copia tal cual, sin descomprimir ---- */
function abrirZip(buf){ var b=new Uint8Array(buf), e=-1, i, Z=[]; for(i=b.length-22;i>=Math.max(0,b.length-70000);i--)if(u32(b,i)===0x06054b50){e=i;break;}
  if(e<0)throw new Error('no parece un Excel'); var n=u16(b,e+10), off=u32(b,e+16);
  for(i=0;i<n;i++){ var nl=u16(b,off+28), lo=u32(b,off+42), ds=lo+30+u16(b,lo+26)+u16(b,lo+28), cs=u32(b,off+20);
    Z.push({n:txt(b.subarray(off+46,off+46+nl)),m:u16(b,off+10),t:u32(b,off+12),crc:u32(b,off+16),cs:cs,us:u32(b,off+24),d:b.subarray(ds,ds+cs)}); off+=46+nl+u16(b,off+30)+u16(b,off+32); } return Z; }
function flujo(d,S){ return new Response(new Blob([d]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer().then(function(x){return new Uint8Array(x);}); }
function leer(z){ if(!z)return Promise.resolve(''); if(z.m===0)return Promise.resolve(txt(z.d)); if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('este navegador es muy antiguo. Actualice Chrome o Safari')); return flujo(z.d,DecompressionStream).then(txt); }
var TC=null; function crc(b){ var i,k,c; if(!TC){ TC=[]; for(i=0;i<256;i++){ c=i; for(k=0;k<8;k++)c=c&1?(c>>>1)^0xEDB88320:c>>>1; TC[i]=c>>>0; } } c=0xFFFFFFFF; for(i=0;i<b.length;i++)c=TC[(c^b[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function poner(z,s){ var b=bin(s); z.crc=crc(b); z.us=b.length; if(typeof CompressionStream==='undefined'){ z.m=0; z.d=b; z.cs=b.length; return Promise.resolve(); } return flujo(b,CompressionStream).then(function(d){ z.m=8; z.d=d; z.cs=d.length; }); }
function cerrarZip(Z,tipo){ var P=[], C=[], off=0, cl=0; function cab(sig,z,nb,cen){ var h=new Uint8Array(cen?46:30), v=new DataView(h.buffer), o=cen?2:0; v.setUint32(0,sig,true); if(cen)v.setUint16(4,20,true); v.setUint16(4+o,20,true); v.setUint16(6+o,0x800,true); v.setUint16(8+o,z.m,true); v.setUint32(10+o,z.t,true); v.setUint32(14+o,z.crc,true); v.setUint32(18+o,z.cs,true); v.setUint32(22+o,z.us,true); v.setUint16(26+o,nb.length,true); if(cen)v.setUint32(42,off,true); return h; }
  Z.forEach(function(z){ var nb=bin(z.n), c=cab(0x02014b50,z,nb,true); C.push(c,nb); cl+=c.length+nb.length; P.push(cab(0x04034b50,z,nb,false),nb,z.d); off+=30+nb.length+z.cs; });
  var e=new Uint8Array(22), v=new DataView(e.buffer); v.setUint32(0,0x06054b50,true); v.setUint16(8,Z.length,true); v.setUint16(10,Z.length,true); v.setUint32(12,cl,true); v.setUint32(16,off,true);
  return new Blob(P.concat(C,[e]),{type:tipo||'application/vnd.ms-excel.sheet.macroEnabled.12'}); }

/* ---- Fórmulas de cada libro: mismo resultado que las suyas, para que el valor guardado ya venga bien ---- */
function yy(d){ return new Date((d-25569)*864e5).getUTCFullYear(); } function mm(d){ return MES[new Date((d-25569)*864e5).getUTCMonth()]; }
function wk(d){ var a=Math.round(Date.UTC(yy(d),0,1)/864e5)+25569, w=(a+5)%7; return Math.floor((d-a+w)/7)+1; }
function op(d,t,n){ return d>t?'TARDIO':d>n?'NORMAL':d>0?'IDEAL':''; }
function sem(d){ return d?wk(d)-(yy(d)===2023||yy(d)===2022?1:0):''; }
function n0(v){ return typeof v==='number'?v:0; } function s0(v){ return v==null?'':String(v); }
var LIB={
 rot:{nom:'Control de Roturación',hoja:'BDROTURACION',tabla:'Tabla1',
  C:{s:'A',l:'B',za:'C',sec:'D',zona:'E',neta:'G',c:'H',a:'J',f1:'N',h1:'P',i1:'R',e1:'S',f2:'Z',h2:'AB',i2:'AD',e2:'AE',s1:'AN',s2:'AO',com:'AS'},
  cab:{A:'SECTORSUERTE',B:'NUMEROPROPIO',H:'FECHADECORTE',J:'AREAPROGRAMADA',N:'FECHADEROTURACIONPRIMERA',P:'AREAREALIZADA2',R:'IMPLEMENTOPRIMERA',S:'EMPRESA1RALABOR',Z:'FECHAROTURACIONSEGUNDA',AB:'AREAREALIZADASEGUNDA',AD:'IMPLEMENTOSEGUNDA',AE:'EMPRESA2DALABOR',AN:'CONDICIONSUELOPRIMERA',AO:'CONDICIONSUELOSEGUNDA',AS:'OBSERVCION'},
  calc:function(o,hoy){ var r={}, H=n0(o.H), J=n0(o.J), N=n0(o.N), Z=n0(o.Z), AD=s0(o.AD), q=J-n0(o.P); if(Math.abs(q)<1e-9)q=0; /* Excel también lo toma como 0 */
    r.F=H?(hoy-H)/30:''; r.K=H?wk(H)-1:''; r.Q=q; r.M=q===0?'REALIZADO':'PENDIENTE'; r.O=sem(N); r.T=N>0?N-H:0; r.U=op(r.T,30,15); r.V=q>0?hoy-H:0; r.W=op(r.V,30,15);
    r.Y=AD?J:0; r.AC=AD?J-n0(o.AB):''; r.X=r.AC===''?'':r.AC>0.1?'PENDIENTE':'REALIZADO'; r.L=r.M+' '+r.X; r.AA=sem(Z); r.AF=Z?Z-H:''; r.AG=r.AF===''?'':r.AF>40?'TARDIO':r.AF>20?'NORMAL':'IDEAL'; r.AH=r.AC===''?'':r.AC>0.1?hoy-H:0; r.AI=r.AH===''?'':op(r.AH,40,20);
    r.AJ=s0(o.R)+'  '+AD; r.AK=AD?'SEGUNDA LABOR':'UNICA LABOR'; r.AP=r.U?(r.U==='TARDIO'?'TARDIO':'IDEAL- NORMAL'):''; r.AQ=r.AG?(r.AG==='TARDIO'?'TARDIO':'IDEAL- NORMAL'):''; r.AT=N?yy(N):''; r.AU=Z?yy(Z):''; r.AV=Z?mm(Z):''; r.AW=N?mm(N):''; r.AX=s0(o.R)==='NO SE ROTURO'?1:''; r.AY=r.AP+' - '+s0(o.AN); r.AZ=r.AQ+' - '+s0(o.AO); r.BB=s0(o.AR)==='NO'?'':n0(o.BA)*J; return r; }},
 fert:{nom:'Control de Fertilización',hoja:'BDFERTILIZACION',tabla:'BD.FERTILIZACIÓN',
  C:{s:'A',l:'B',za:'C',sec:'D',zona:'E',neta:'G',c:'H',t:'I',a:'J',i1:'L',nv:'M',f1:'Q',h1:'S',e1:'T',i2:'AL',f2:'AN',h2:'AP',e2:'AQ',s1:'BB',com:'CC'},
  cab:{A:'SECTORSUERTE',B:'NUMEROPROPIO',H:'FECHADECORTE',I:'PLANTILLASOCA',J:'AREAPROGRAMADA',L:'TIPODEFERTILIZACION',M:'NIVEL',Q:'FECHADEAPLICACIONUNICA',S:'AREAAPLICADAUNICA',T:'EMPRESAUNICA',AD:'AREAAPLICADAPRIMERA',AL:'TIPODEFERTILIZACIONSEGUNDA',AN:'FECHADEAPLICACIONSEGUNDA',AP:'AREAAPLICADASEGUNDA',AQ:'EMPRESASEGUNDA',BB:'CALIDADSUELOPRIMERAUNICAAPLICACION',CC:'OBSERVACIONES'},
  calc:function(o,hoy){ var r={}, H=n0(o.H), J=n0(o.J), Q=n0(o.Q), AN=n0(o.AN), AB=n0(o.AB), so=s0(o.I)==='SOCA', pl=s0(o.I)==='PLANTILLA', fr=s0(o.M)==='FRACCIONADA', e=function(d,a,b){ return so?op(d,a[0],a[1]):pl?op(d,b[0],b[1]):''; };
    r.F=H?(hoy-H)/30:''; r.K=H?wk(H)-1:''; r.P=J; r.U=J-n0(o.S); r.O=r.U>0.1?'PENDIENTE':'REALIZADO'; r.R=sem(Q); r.V=Q?Q-H:0; r.W=e(r.V,[60,45],[90,60]); r.X=r.U>0?hoy-H:0; r.Y=e(r.X,[60,45],[90,60]);
    r.AM=s0(o.AL)&&fr?J:''; r.AR=r.AM===''?0:J-n0(o.AP); r.AK=r.AM===''?'':r.AR>0?'PENDIENTE':'REALIZADO'; r.N=r.O+' '+s0(o.Z)+' '+r.AK; r.AO=sem(AN); r.AS=AN?AN-H:0; r.AT=e(r.AS,[90,75],[120,105]); r.AU=r.AR>0?hoy-H:0; r.AV=e(r.AU,[90,75],[120,105]);
    r.AW=s0(o.Z)==='REALIZADO'&&s0(o.AL)&&r.AR>0?hoy-AB:0; r.AX=r.AW>60?'TARDIO':r.AW>45?'NORMAL':r.AW>=30?'IDEAL':''; r.BC=r.W+s0(o.AH); r.BD=r.BC?(r.BC==='TARDIO'?'TARDIO':'IDEAL-NORMAL'):''; r.BE=r.BD+' - '+s0(o.BB); r.BF=s0(o.T)+s0(o.AE); r.BG=n0(o.S)>0.1?o.S:n0(o.AD)>0.1?o.AD:''; r.BH=r.V>0.1?r.V:n0(o.AG)>0.1?o.AG:'';
    r.BI=r.BH===''?'':r.BH>99.9?'>= 100':r.BH>89.9?'90 - 99':r.BH>79.9?'80 - 89':r.BH>69.9?'70 - 79':'60 - 69'; r.BJ=Q>0?Q:AB>0?AB:''; r.BK=r.BJ?mm(r.BJ).toUpperCase():''; r.BL=r.BJ?yy(r.BJ):''; r.BZ=Q?yy(Q):''; r.CA=AB?yy(AB):''; r.CB=AN?yy(AN):''; r.CD=r.F>9?'':Math.round(r.F)||(r.F?0:''); r.CG=H?H+(so?45:60):''; return r; }}};

/* ---- Lectura y cambio de filas, sobre el texto del archivo ---- */
var RC=/<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
function cs(f,cb){ return f.replace(RC,function(t,c,r,a,b){ var x=cb(c,a,b||'',t); return x==null?t:x; }); }
function valor(a,b,SS){ var m=/<v[^>]*>([\s\S]*?)<\/v>/.exec(b), t=(/ t="(\w+)"/.exec(a)||[])[1]; if(t==='inlineStr')return des((/<t[^>]*>([\s\S]*?)<\/t>/.exec(b)||[,''])[1]); if(!m||m[1]==='')return null; return t==='s'?SS[+m[1]]:t==='str'||t==='e'?des(m[1]):Number(m[1]); }
function celda(ref,a,v,f){ a=a.replace(/ t="\w+"/,''); if(v==null||v==='')return f?'<c r="'+ref+'"'+a+' t="str">'+f+'<v></v></c>':'<c r="'+ref+'"'+a+'/>';
  if(typeof v==='number')return '<c r="'+ref+'"'+a+'>'+(f||'')+'<v>'+v+'</v></c>'; var sp=/^\s|\s$|\s\s/.test(v)?' xml:space="preserve"':'';
  return f?'<c r="'+ref+'"'+a+' t="str">'+f+'<v'+sp+'>'+esc(v)+'</v></c>':'<c r="'+ref+'"'+a+' t="inlineStr"><is><t'+sp+'>'+esc(v)+'</t></is></c>'; }
function filaObj(f,SS){ var o={}; cs(f,function(c,a,b){ o[c]=valor(a,b,SS); }); return o; }
function escribir(f,n,cam,calc){ return cs(f,function(c,a,b){ var m=/<f[\s\S]*?(?:<\/f>|\/>)/.exec(b); if(c in cam)return celda(c+n,a,cam[c]); if(m&&c in calc)return celda(c+n,a,calc[c],m[0]); return null; }); }
function mover(f,de,a){ var re=new RegExp('(^|[^$A-Z0-9!\\[])([A-Z]{1,3})'+de+'(?![0-9(])','g'); return f.replace(/ hidden="1"/,'').replace(new RegExp('^<row r="'+de+'"'),'<row r="'+a+'"').replace(new RegExp('<c r="([A-Z]+)'+de+'"','g'),'<c r="$1'+a+'"').replace(/(<f[^>]*>)([\s\S]*?)(<\/f>)/g,function(_,p,x,q){ return p+x.replace(re,'$1$2'+a)+q; }); }

/* ciclos: [{l,s,za,neta,c,t,com,p:{a,h,f,e,i,su,ok,n},d:{…}|null}] (p = 1ra o única, d = 2da) */
function objetivo(q,L,o){ var C=L.C, w={}, avi=[], rot=L===LIB.rot; function dif(a,b){ return Math.abs(n0(a)-n0(b))>MIN; }
  function pon(k,v,igual){ if(!igual)w[C[k]]=v; } function tx(k,v){ pon(k,v,nor(o[C[k]])===nor(v)); }
  var p=q.p, d=q.d, ar=p.ok?p.h:r2(p.a), area=o[C.a];
  if(o.H!==q.c)w[C.c]=q.c;
  /* el área programada solo cambia si cambia lo que falta */
  var fp=p.ok?Math.abs(n0(area)-p.h)>0.1:dif(area,ar); if(fp){ w[C.a]=ar; area=ar; }
  if(p.h>0){ if(dif(o[C.h1],p.h))w[C.h1]=p.h; if(p.f)pon('f1',p.f,o[C.f1]===p.f); if(p.e)tx('e1',p.e); } else { ['h1','f1','e1'].forEach(function(k){ if(o[C[k]]!=null&&o[C[k]]!=='')w[C[k]]=null; }); }
  tx('i1',p.i||(rot?'POR DEFINIR':'GRANULADA')); if(p.su)tx('s1',p.su);
  if(!rot){ tx('t',q.t); tx('nv',d?'FRACCIONADA':'UNICA'); }
  if(d){ tx('i2',d.i||(rot?'POR DEFINIR':'')); if(!rot&&!d.i)avi.push('falta escoger cómo será la 2da fracción; en el Control sale sin 2da');
    if(d.h>0){ if(dif(o[C.h2],d.h))w[C.h2]=d.h; if(d.f)pon('f2',d.f,o[C.f2]===d.f); if(d.e)tx('e2',d.e); if(rot&&d.su)tx('s2',d.su); } else ['h2','f2','e2'].forEach(function(k){ if(o[C[k]]!=null&&o[C[k]]!=='')w[C[k]]=null; });
    var falta=n0(area)-d.h; if(d.ok?falta>0.1:dif(area,d.a))avi.push('la 1ra y la 2da tienen áreas distintas ('+r2(n0(area))+' y '+r2(d.a)+' ha) y el Control solo tiene una'); }
  else ['i2','h2','f2','e2'].forEach(function(k){ if(o[C[k]]!=null&&o[C[k]]!=='')w[C[k]]=null; });
  if(p.cerr||(d&&d.cerr))avi.push('tiene una labor cerrada sin realizar; el Control la muestra pendiente');
  if(q.com&&!s0(o[C.com]))w[C.com]=q.com;
  return {w:w,avi:avi}; }

function textos(t){ var SS=[]; (t||'').replace(/<si>([\s\S]*?)<\/si>|<si\/>/g,function(_,x){ var s=''; (x||'').replace(/<rPh[\s\S]*?<\/rPh>/g,'').replace(/<t(?: [^>]*)?>([\s\S]*?)<\/t>/g,function(_,y){s+=y;}); SS.push(des(s)); }); return SS; }
function hojasDe(wb,rel){ var h={}; wb.replace(/<sheet [^>]*>/g,function(t){ var id=/r:id="([^"]+)"/.exec(t)[1], r=new RegExp('<Relationship (?=[^>]*Id="'+id+'")[^>]*>').exec(rel)[0]; h[nor(des(/name="([^"]*)"/.exec(t)[1]))]='xl/'+/Target="([^"]+)"/.exec(r)[1].replace(/^\/?(xl\/)?/,''); }); return h; }
function recalcular(wb){ return wb.replace(/<calcPr[^>]*\/>/,function(t){return t.replace(/ fullCalcOnLoad="\d"/,'').replace('/>',' fullCalcOnLoad="1"/>');}); }
function sinCadena(t){ return t.replace(/<Relationship [^>]*calcChain[^>]*\/>/,'').replace(/<Override [^>]*calcChain[^>]*\/>/,''); }
/* Tablas dinámicas (31-dic-2026): se actualizan al abrir; el filtro de fechas del tablero (línea de tiempo puesta en un mes) se quita para que salga todo el año con lo pendiente; los de años viejos no se tocan; lo nuevo no queda escondido por un filtro viejo.
   abre: campos cuya selección se quita para que salga todo */
function pivotes(Z,ano,abre){ function serial(a,m,d){ return Math.round(Date.UTC(a,m,d)/864e5)+25569; } function campos(x){ return x.match(/<pivotField(?=[ \/>])[^>]*?(?:\/>|>[\s\S]*?<\/pivotField>)/g)||[]; }
  var m={}; Z.forEach(function(z){m[z.n]=z;}); var D=Z.filter(function(z){return /^xl\/pivotCache\/pivotCacheDefinition\d+\.xml$/.test(z.n);}), T=Z.filter(function(z){return /^xl\/pivotTables\/pivotTable\d+\.xml$/.test(z.n);}), SL=Z.filter(function(z){return /^xl\/slicerCaches\//.test(z.n);});
  return Promise.all([Promise.all(D.map(leer)),Promise.all(T.map(leer)),Promise.all(T.map(function(z){return leer(m['xl/pivotTables/_rels/'+z.n.split('/').pop()+'.rels']);})),Promise.all(SL.map(leer))]).then(function(X){ var pon=[], C={};
    D.forEach(function(z,k){ C[z.n.split('/').pop()]=(X[0][k].match(/<cacheField [^>]*name="[^"]*"/g)||[]).map(function(q){return des(/ name="([^"]*)"/.exec(q)[1]).replace(/\s+/g,' ').trim();}); pon.push(poner(z,X[0][k].replace(/<pivotCacheDefinition [^>]*>/,function(t){return t.replace(/ refreshOnLoad="\d"/,'').replace('>',' refreshOnLoad="1">');}))); });
    T.forEach(function(z,k){ var x=X[1][k], N=C[(/pivotCacheDefinition\d+\.xml/.exec(X[2][k])||[''])[0]]||[], i=-1, y=x.replace(/<pivotField(?=[ \/>])[^>]*?(?:\/>|>[\s\S]*?<\/pivotField>)/g,function(f){ i++; if(!/<item [^>]*\bh="1"/.test(f)||/^FECHA/.test(N[i]||''))return f; /* en fechas sueltas, lo nuevo desbordaría la tabla */ if(abre&&abre[N[i]])f=f.replace(/(<item [^>]*?) h="1"/g,'$1').replace(/<item h="1" /g,'<item '); return f.replace(/^<pivotField[^>]*>/,function(t){return /includeNewItemsInFilter/.test(t)?t.replace(/includeNewItemsInFilter="\d"/,'includeNewItemsInFilter="1"'):t.replace(/>$/,' includeNewItemsInFilter="1">');}); });
      if(ano)y=y.replace(/<filters count="1"><filter [^>]*type="dateBetween"[\s\S]*?<\/filters>/,function(t){ var v=/val="(\d+)"/.exec(t); return v&&+v[1]>=serial(ano-1,0,1)?'':t; });
      if(y!==x)pon.push(poner(z,y)); });
    if(abre)SL.forEach(function(z,k){ var x=X[3][k], c=/sourceName="([^"]*)"/.exec(x); if(c&&abre[des(c[1])])pon.push(poner(z,x.replace(/<i x="(\d+)"(?! s=)/g,'<i x="$1" s="1"'))); });
    return Promise.all(pon.concat(ano?Z.filter(function(z){return /^xl\/timelineCaches\//.test(z.n);}).map(function(z){ return leer(z).then(function(x){ var v=/<selection startDate="(\d+)/.exec(x); return v&&+v[1]>=ano-1?poner(z,x.replace(/<selection [^>]*\/>/,'').replace(/filterType="\w+"/,'filterType="unknown"')):null; }); }):[])); }); }

function llenar(file,tipo,ciclos,hoy){ var L=LIB[tipo], C=L.C, Z, m={}, R={nom:L.nom,igual:0,cambia:[],nueva:[],solo:[],avisos:[]};
  return file.arrayBuffer().then(function(buf){ Z=abrirZip(buf); Z.forEach(function(z){m[z.n]=z;}); if(!m['xl/workbook.xml']||!m['xl/vbaProject.bin'])throw new Error('no es el libro .xlsm con sus macros');
    return Promise.all(['xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/sharedStrings.xml','[Content_Types].xml'].map(function(n){return leer(m[n]);})); })
  .then(function(T){ var wb=T[0], rel=T[1], SS=textos(T[2]), ct=T[3], hojas=hojasDe(wb,rel);
    var ph=hojas[L.hoja]; if(!ph)throw new Error('no tiene la hoja B.D. del '+L.nom);
    var tabs=Z.filter(function(z){return /^xl\/tables\/[^\/]+\.xml$/.test(z.n);}), vis=Z.filter(function(z){return /^xl\/namedSheetViews\//.test(z.n);});
    return Promise.all([leer(m[ph]),leer(m[hojas.INVENTARIO]),Promise.all(tabs.map(leer)),Promise.all(vis.map(leer))]).then(function(X){
      var x=X[0], it=-1, i, tab, ref, h0, ult, uc; X[2].forEach(function(t,k){ if(t.indexOf('displayName="'+L.tabla+'"')>0)it=k; }); if(it<0)throw new Error('no encontré la tabla '+L.tabla);
      tab=X[2][it]; ref=/<table [^>]*? ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/.exec(tab); h0=+ref[2]; uc=ref[3]; ult=+ref[4];
      var a=x.indexOf('<sheetData>')+11, z=x.indexOf('</sheetData>'), F=x.slice(a,z).match(/<row [^>]*\/>|<row [\s\S]*?<\/row>/g)||[], num=F.map(function(f){return +/ r="(\d+)"/.exec(f)[1];}), iu=num.indexOf(ult);
      var cab=filaObj(F[num.indexOf(h0)],SS), mal=Object.keys(L.cab).filter(function(c){return nor(cab[c])!==L.cab[c];}); if(mal.length)throw new Error('cambiaron de lugar o de nombre estas columnas: '+mal.join(', '));
      if(num[num.length-1]!==ult)throw new Error('hay datos debajo de la tabla (fila '+num[num.length-1]+')');
      /* Inventario del libro, para saber qué suertes nuevas encuentran sus fórmulas */
      var INV={}; (X[1].match(/<row [\s\S]*?<\/row>/g)||[]).forEach(function(f){ var o={}; f.replace(/<c r="(B|E|H|I|BG)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,function(_,c,r,at,b){ o.r=+r; o[c]=valor(at,b||'',SS); }); if(o.r>=5&&o.r<=275&&o.B!=null&&!INV[String(o.B).trim()])INV[String(o.B).trim()]=o; });
      /* cada suerte de la app con su fila */
      var fs=[]; F.forEach(function(f,k){ if(num[k]>h0&&num[k]<=ult){ var o=filaObj(f,SS); fs.push({k:k,n:num[k],o:o,l:lote(o[C.l]),c:n0(o[C.c])}); } });
      var par=[]; fs.forEach(function(f){ ciclos.forEach(function(q){ var d=Math.abs(f.c-q.c); if(f.l&&f.l===lote(q.l)&&d<=DIAS)par.push({f:f,q:q,d:d}); }); }); par.sort(function(p,q){return p.d-q.d;}); par.forEach(function(p){ if(!p.f.q&&!p.q._f){ p.f.q=p.q; p.q._f=p.f; } });
      fs.forEach(function(f){ var cam={}, o; if(f.q&&tipo==='fert'&&n0(f.o.AD)>0){ R.avisos.push({l:f.l,t:'usa las columnas PRIMERA; esa fila quedó como estaba'}); f.q=null; f.fija=1; }
        if(f.q){ var g=objetivo(f.q,L,f.o); cam=g.w; g.avi.forEach(function(t){R.avisos.push({l:f.q.l,t:t});}); if(Object.keys(cam).length)R.cambia.push({l:f.q.l,s:f.q.s,cols:Object.keys(cam).map(function(c){return {c:String(cab[c]).trim(),de:f.o[c],a:cam[c]};})}); else R.igual++; } else if(!f.fija)R.solo.push({l:f.l||s0(f.o.A),s:s0(f.o.A),c:f.c});
        o=Object.assign({},f.o,cam); F[f.k]=escribir(F[f.k].replace(/ hidden="1"/,''),f.n,cam,L.calc(o,hoy)); });
      /* suertes nuevas: copia de la última fila que tenga todas sus fórmulas escritas */
      var mo=fs.filter(function(f){return !/t="shared"/.test(F[f.k])&&/<f[ >]/.test((new RegExp('<c r="B'+f.n+'"[\\s\\S]*?</c>').exec(F[f.k])||[''])[0]);}).pop(); if(!mo)throw new Error('no encontré una fila modelo para agregar suertes');
      var limpia={}, base=F[mo.k], nu=ult; cs(base,function(c,at,b){ if(!/<f/.test(b))limpia[c]=null; });
      ciclos.filter(function(q){return !q._f;}).sort(function(p,q){return p.c-q.c||String(p.l).localeCompare(String(q.l),'es',{numeric:true});}).forEach(function(q){ nu++; var g=objetivo(q,L,{}), cam=Object.assign({},limpia,g.w), v=INV[q.s], o, f, k, s=String(q.s||'').slice(0,4); g.avi.forEach(function(t){R.avisos.push({l:q.l,t:t});});
        cam[C.s]=q.s; if(tipo==='rot')cam.I='COSECHA'; var id={B:v?v.E:q.l,C:v?v.H:q.za,D:s,E:v?v.BG:'Zona Norte',G:v?v.I:q.neta}; if(!v||lote(v.E)!==lote(q.l))Object.assign(cam,{B:q.l,C:q.za,D:s,E:'Zona Norte',G:q.neta});
        o=Object.assign({},cam); f=L.calc(o,hoy); Object.keys(id).forEach(function(c){f[c]=id[c];}); k=escribir(mover(base,mo.n,nu),nu,cam,f); if(tipo==='fert')k=k.replace(/(<c r="C[EF]\d+"[^>]*?)(?: t="\w+")?>(<f[\s\S]*?<\/f>)<v>[\s\S]*?<\/v>/g,'$1>$2'); F.push(k); R.nueva.push({l:q.l,s:q.s,c:q.c}); });
      ciclos.forEach(function(q){delete q._f;});
      /* subtotales de la fila 3 */
      var S={}; F.forEach(function(f){ var n=+/ r="(\d+)"/.exec(f)[1]; if(n>h0)cs(f,function(c,at,b){ var v=valor(at,b,SS); if(typeof v==='number')S[c]=(S[c]||0)+v; }); });
      F=F.map(function(f){ return +/ r="(\d+)"/.exec(f)[1]===3?cs(f,function(c,at,b){ var q=/<f[^>]*>([\s\S]*?)<\/f>/.exec(b); return q&&/SUBTOTAL\(9/.test(q[1])?celda(c+'3',at,r2(S[c]||0),q[0]):null; }):f; });
      var cola=x.slice(z), rx=new RegExp('(:[A-Z]+)'+ult+'(?!\\d)','g'); if(nu>ult)cola=cola.replace(/sqref="[^"]*"|<xm:sqref>[^<]*/g,function(t){return t.replace(rx,'$1'+nu);});
      var cz=x.slice(0,a).replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)\d+"/,'$1'+nu+'"'), rf=new RegExp('ref="'+ref[1]+h0+':'+uc+ult+'"','g'), rn='ref="'+ref[1]+h0+':'+uc+nu+'"';
      tab=tab.replace(rf,rn).replace(/<filterColumn[\s\S]*?<\/filterColumn>/g,'').replace(/(<autoFilter [^>]*)><\/autoFilter>/,'$1/>');
      R.filas=nu-h0; R.suma=S;
      Z=Z.filter(function(q){return q.n!=='xl/calcChain.xml';}); /* Excel la vuelve a armar solo */
      return Promise.all([poner(m[ph],cz+F.join('')+cola),poner(tabs[it],tab),poner(m['xl/workbook.xml'],recalcular(wb)),poner(m['xl/_rels/workbook.xml.rels'],sinCadena(rel)),poner(m['[Content_Types].xml'],sinCadena(ct)),pivotes(Z,yy(hoy))]
        .concat(vis.map(function(q,k){return poner(q,X[3][k].replace(rf,rn));}))); }); })
  .then(function(){ R.blob=cerrarZip(Z); return R; }); }
/* ¿Qué libro es? 'rot', 'fert', 'prog' o null */
function cual(file){ return file.arrayBuffer().then(function(b){ var z=abrirZip(b).filter(function(q){return q.n==='xl/workbook.xml';})[0]; return leer(z); }).then(function(w){ var r=null; w.replace(/<sheet [^>]*name="([^"]*)"/g,function(_,n){ ['rot','fert'].forEach(function(k){ if(nor(des(n))===LIB[k].hoja)r=k; }); if(nor(des(n))==='CONTROLMALEZAS')r='prog'; }); return r; }); }

/* ---- El molde se recuerda solo en este equipo (IndexedDB) ---- */
function bd(){ return new Promise(function(si,no){ var q=indexedDB.open('labores-moldes',1); q.onupgradeneeded=function(){q.result.createObjectStore('m');}; q.onsuccess=function(){si(q.result);}; q.onerror=function(){no(q.error);}; }); }
function guardar(k,f,v){ return bd().then(function(d){ return new Promise(function(si,no){ var t=d.transaction('m','readwrite'); t.objectStore('m').put({n:f.name,mod:f.lastModified,b:f,v:v||''},k); t.oncomplete=si; t.onerror=function(){no(t.error);}; }); }); }
function molde(k,v){ return bd().then(function(d){ return new Promise(function(si){ var q=d.transaction('m').objectStore('m').get(k); q.onsuccess=function(){ var r=q.result; si(r&&(!v||r.v===v)?new File([r.b],r.n,{lastModified:r.mod}):null); }; q.onerror=function(){si(null);}; }); }).catch(function(){return null;}); }
window.XCTRL={llenar:llenar,cual:cual,guardar:guardar,molde:molde,LIB:LIB,_:{abrirZip:abrirZip,cerrarZip:cerrarZip,leer:leer,poner:poner,filaObj:filaObj,cs:cs,celda:celda,valor:valor,mover:mover,nor:nor,lote:lote,textos:textos,hojas:hojasDe,recalcular:recalcular,sinCadena:sinCadena,pivotes:pivotes}};
})();
