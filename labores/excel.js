/* Labores CAVI · Cargar Excel (25-dic-2026). Temporal: mientras él lleva los 3 libros (Control de Roturación, Control de Fertilización, Programación).
   Este archivo solo lee y compara; no guarda nada. La ventana y el guardado están en index.html (buscar «Cargar Excel»).
   Reglas (él, 25-dic): manda el Excel; lo que solo está en la app se conserva; en lo pendiente el área es la de la app (OSA) y lo hecho conserva la suya;
   en malezas, área digitada = terminada, aunque no tenga fecha. Entre los dos Control y Programación mandan los Control, salvo una labor hecha que falte en ellos. */
(function(){
'use strict';
var DIAS=45, MIN=0.05;
function u16(b,o){return b[o]|(b[o+1]<<8);} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0;}
function unzip(buf){ var b=new Uint8Array(buf), e=-1, i, k, F={}; for(i=b.length-22;i>=Math.max(0,b.length-70000);i--)if(u32(b,i)===0x06054b50){e=i;break;}
  if(e<0)throw new Error('no parece un Excel (.xlsx o .xlsm)'); var n=u16(b,e+10), off=u32(b,e+16);
  for(k=0;k<n;k++){ var nl=u16(b,off+28), lo=u32(b,off+42), ds=lo+30+u16(b,lo+26)+u16(b,lo+28); F[new TextDecoder().decode(b.subarray(off+46,off+46+nl))]={m:u16(b,off+10),data:b.subarray(ds,ds+u32(b,off+20))}; off+=46+nl+u16(b,off+30)+u16(b,off+32); } return F; }
function inflar(f){ if(f.m===0)return Promise.resolve(new TextDecoder().decode(f.data)); if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('este navegador es muy antiguo para leer Excel. Actualice Chrome o Safari'));
  return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
function xml(t){return new DOMParser().parseFromString(t,'application/xml');} function tg(n,t){return n.getElementsByTagName(t);}
function col(r){var m=/^[A-Z]+/.exec(r)[0],n=0;for(var i=0;i<m.length;i++)n=n*26+m.charCodeAt(i)-64;return n-1;}
function nor(s){ return String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,''); }
function num(v){ if(typeof v==='number')return Math.round(v*100)/100; if(typeof v==='string'&&/^\s*-?\d+([.,]\d+)?\s*$/.test(v))return Math.round(parseFloat(v.replace(',','.'))*100)/100; return 0; }
function fec(v){ v=num(v); return v>40000&&v<60000?Math.floor(v):null; }
function txt(v){ v=String(v==null?'':v).trim(); return /^#/.test(v)?'':v; }
function lote(v){ return txt(v).toUpperCase().replace(/^0+(?=\w)/,''); }
function r2(n){ return Math.round(n*100)/100; }

/* Hojas que se usan, por nombre (sin tildes ni signos) */
var HOJAS=[['rot',/^BDROTURACION$/],['fert',/^BDFERTILIZACION$/],['mal',/^CONTROLMALEZAS$/],['rotH',/^ROTREALIZADO/],['fertH',/^FERTREALIZADO/],['rotP',/^ROTURACION$/]];
var LIBRO={rot:'Control de Roturación',fert:'Control de Fertilización',mal:'Programación'};
var COLS={
 rot:{s:'SECTORSUERTE',l:'NUMEROPROPIO',za:'ZA',c:'FECHADECORTE',a:'AREAPROGRAMADA',f1:'FECHADEROTURACIONPRIMERA',h1:'AREAREALIZADA2',p1:'AREAPENDIENTE',i1:'IMPLEMENTOPRIMERA',e1:'EMPRESA1RALABOR',d1:'DIASENTREPROGRAMACIONYROTURACION',o1:'OPORTUNIDAD1RALABOR',
      a2:'AREAPROGRAMADASEGUNDALABOR',f2:'FECHAROTURACIONSEGUNDA',h2:'AREAREALIZADASEGUNDA',p2:'AREAPENDIENTESEGUNDA',i2:'IMPLEMENTOSEGUNDA',e2:'EMPRESA2DALABOR',d2:'DIASENTRESEGUNDAROTURACIONYPRUIMERA',o2:'OPORTUNIDADDELALABORSEGUNDA',s1:'CONDICIONSUELOPRIMERA',s2:'CONDICIONSUELOSEGUNDA'},
 fert:{s:'SECTORSUERTE',l:'NUMEROPROPIO',za:'ZA',c:'FECHADECORTE',t:'PLANTILLASOCA',a:'AREAPROGRAMADA',i1:'TIPODEFERTILIZACION',nv:'NIVEL',f1:'FECHADEAPLICACIONUNICA',h1:'AREAAPLICADAUNICA',e1:'EMPRESAUNICA',p1:'AREAPENDIENTEUNICA',d1:'DIASENTRELAPROGRAMACIONYLAAPLICACIONUNICA',o1:'OPORTUNIDADDELALABORUNICA',
      fb:'FECHADEAPLICACIONPRIMERA',hb:'AREAAPLICADAPRIMERA',eb:'EMPRESAPRIMERA',pb:'AREAPENDIENTEPRIMERA',db:'DIASENTRELAPROGRAMACIONYLAAPLICACIONPRIMERA',ob:'OPORTUNIDADDELALABORPRIMERA',
      i2:'TIPODEFERTILIZACIONSEGUNDA',a2:'AREAPROGRAMADASEGUNDA',f2:'FECHADEAPLICACIONSEGUNDA',h2:'AREAAPLICADASEGUNDA',e2:'EMPRESASEGUNDA',p2:'AREAPENDIENTESEGUNDA',d2:'DIASENTRELAPROGRAMACIONYLAAPLICACIONSEGUNDA',o2:'OPORTUNIDADDELALABORSEGUNDA',s1:'CALIDADSUELOPRIMERAUNICAAPLICACION'},
 mal:{s:'SECTORSUERTE',l:'LOTE',c:'FECHACORTE',n:'DESCRIPCIONDELABOR',a:'AREAPROG',h:'AREAREALIZADA',f:'FECHAREALIZADO',e:'EMPRESA'},
 rotH:{s:'SECTORSUERTE',l:'LOTE',c:'FECHACORTE',i:'DESCRIPCIONDELABOR',h:'AREAREALIZADA',n:'NUMERODELABOR',f:'FECHAREALIZADO',e:'EMPRESA'},
 fertH:{s:'SECTORSUERTE',l:'LOTE',c:'FECHACORTE',h:'AREAREALIZADA',f:'FECHAREALIZADO',e:'EMPRESA',n:'FRACCIONAMIENTO'},
 rotP:{s:'SECTORSUERTE',l:'LOTE',c:'FECHACORTE',i:'DESCRIPCIONDELABOR',n:'NUMERODELABOR'}};
function hoja(t,ss){ var g=[], R=tg(xml(t),'row'); for(var i=0;i<R.length;i++){ var a=[], cs=tg(R[i],'c'); for(var j=0;j<cs.length;j++){ var c=cs[j], q=c.getAttribute('t'), v=tg(c,'v')[0], x=null;
    if(q==='inlineStr')x=tg(c,'t')[0]?tg(c,'t')[0].textContent:null; else if(v&&v.textContent!=='')x=q==='s'?ss[+v.textContent]:(q==='str'||q==='e')?v.textContent:Number(v.textContent); a[col(c.getAttribute('r'))]=x; } a.n=+R[i].getAttribute('r'); g.push(a); } return g; }
function tabla(tipo,g,nom){ var h=-1, i, m={}; for(i=0;i<Math.min(g.length,15);i++)if(g[i].some(function(v){return nor(v)==='SECTORSUERTE';})){h=i;break;}
  if(h<0)throw new Error('en la hoja «'+nom+'» no encontré la fila de encabezados (SECTOR-SUERTE)');
  g[h].forEach(function(v,k){ var q=nor(v); if(q&&m[q]==null)m[q]=k; }); var C=COLS[tipo], falta=Object.keys(C).filter(function(k){return m[C[k]]==null;});
  if(falta.length)throw new Error('en la hoja «'+nom+'» falta o cambió de nombre: '+falta.map(function(k){return C[k];}).join(', '));
  return g.slice(h+1).map(function(f){ var o={n:f.n}; Object.keys(C).forEach(function(k){o[k]=f[m[C[k]]];}); return o; }).filter(function(o){return lote(o.l)&&fec(o.c);}); }
function libro(buf){ var z=unzip(buf), get=function(p){return z[p]?inflar(z[p]):Promise.resolve(null);};
  if(!z['xl/workbook.xml'])throw new Error('no parece un Excel (.xlsx o .xlsm)');
  return Promise.all([get('xl/workbook.xml'),get('xl/_rels/workbook.xml.rels'),get('xl/sharedStrings.xml')]).then(function(r){ var ss=[], rel={}, si, i, k, s, out={}, ps=[];
    if(r[2]){ si=tg(xml(r[2]),'si'); for(i=0;i<si.length;i++){ var ts=tg(si[i],'t'); s=''; for(k=0;k<ts.length;k++)s+=ts[k].textContent; ss.push(s); } }
    var rl=tg(xml(r[1]),'Relationship'); for(i=0;i<rl.length;i++)rel[rl[i].getAttribute('Id')]=rl[i].getAttribute('Target');
    var sh=tg(xml(r[0]),'sheet'); [].forEach.call(sh,function(x){ var nom=x.getAttribute('name'), H=HOJAS.filter(function(q){return q[1].test(nor(nom));})[0]; if(!H)return;
      var t=(rel[x.getAttribute('r:id')]||'').replace(/^\/?(xl\/)?/,''); ps.push(get('xl/'+t).then(function(y){ if(y)out[H[0]]=tabla(H[0],hoja(y,ss),nom); })); });
    return Promise.all(ps).then(function(){return out;}); }); }

/* files: lista de File. Devuelve {rot,fert,mal,rotH,fertH,rotP,arch:[{nombre,libro,mod}]} con lo que haya */
function leer(files){ var T={arch:[]}; return [].slice.call(files).reduce(function(p,f){ return p.then(function(){ return f.arrayBuffer(); }).then(libro).then(function(o){
    var ti=['rot','fert','mal'].filter(function(k){return o[k];}); if(!ti.length)throw new Error('no tiene ninguna de las hojas que se usan (B.D. ROTURACIÓN, B.D. FERTILIZACIÓN o CONTROL MALEZAS)');
    ti.forEach(function(k){ if(T[k])throw new Error('hay dos archivos de '+LIBRO[k]+'. Deje solo el más reciente'); }); Object.keys(o).forEach(function(k){T[k]=o[k];}); T.arch.push({nombre:f.name,libro:LIBRO[ti[0]],mod:f.lastModified}); })
    .catch(function(e){ throw new Error('«'+f.name+'»: '+(e&&e.message||e)+'.'); }); },Promise.resolve()).then(function(){return T;}); }

/* ---- De filas a labores: {lab,num,l,s,c,za,t,a,h,p,f,d,e,su,op,di,nv} ---- */
function impl(v){ v=txt(v).toUpperCase().replace(/\s+/g,' '); if(v==='CENITADEM')v='CENITANDEM'; if(nor(v)==='TOPO6TOSURCO')v='CONVENCIONAL - TOPO 6 SURCO'; return nor(v)==='PORDEFINIR'?'':v; }
function labores(T){ var L=[], K={}, rep=[];
  function pon(o){ o.l=lote(o.l); o.s=txt(o.s); o.c=fec(o.c); o.za=txt(o.za); o.a=num(o.a); o.h=num(o.h); o.p=Math.max(0,num(o.p)); o.f=fec(o.f); o.d=impl(o.d); o.e=txt(o.e).toUpperCase(); o.su=txt(o.su).toUpperCase(); o.op=txt(o.op); o.di=num(o.di);
    var k=[o.l,o.c,o.lab,o.num].join('|'), y=K[k]; if(y){ y.a=r2(y.a+o.a); y.h=r2(y.h+o.h); y.p=r2(y.p+o.p); if(!y.f||(o.f&&o.f>y.f))y.f=o.f; if(rep.indexOf(o.l)<0)rep.push(o.l); return; } K[k]=o; L.push(o); }
  (T.rot||[]).forEach(function(r){ var dos=!!txt(r.i2); pon({lab:'rot',num:1,l:r.l,s:r.s,c:r.c,za:r.za,a:r.a,h:r.h1,p:r.p1,f:r.f1,d:r.i1,e:r.e1,su:r.s1,op:r.o1,di:r.d1,nv:dos?'DOBLE':impl(r.i1)?'ÚNICA':''});
    if(dos)pon({lab:'rot',num:2,l:r.l,s:r.s,c:r.c,za:r.za,a:num(r.a2)||r.a,h:r.h2,p:r.p2,f:r.f2,d:r.i2,e:r.e2,su:r.s2,op:r.o2,di:r.d2,nv:'DOBLE'}); });
  (T.fert||[]).forEach(function(r){ var fx=nor(r.nv)==='FRACCIONADA', fr=fx&&(!!impl(r.i2)||num(r.h2)>0) /* única es lo predeterminado: fraccionada solo si ya se escogió cómo será la 2da (él, 25-dic) */, b=!(num(r.h1)>0)&&num(r.hb)>0, ti=nor(r.t)==='PLANTILLA'?'PLANTILLA':'SOCA';
    pon({lab:'fert',num:1,l:r.l,s:r.s,c:r.c,za:r.za,t:ti,a:r.a,h:b?r.hb:r.h1,p:b?r.pb:r.p1,f:b?r.fb:r.f1,d:r.i1,e:b?r.eb:r.e1,su:r.s1,op:b?r.ob:r.o1,di:b?r.db:r.d1,nv:fr?'FRACCIONADA':'UNICA',fx:fx&&!fr});
    if(fr)pon({lab:'fert',num:2,l:r.l,s:r.s,c:r.c,za:r.za,t:ti,a:num(r.a2)||r.a,h:r.h2,p:r.p2,f:r.f2,d:r.i2,e:r.e2,op:r.o2,di:r.d2,nv:'FRACCIONADA'}); });
  (T.mal||[]).forEach(function(r){ var h=num(r.h), a=num(r.a); pon({lab:'mal',num:+((/\d/.exec(txt(r.n))||['1'])[0]),l:r.l,s:r.s,c:r.c,a:a,h:h,p:h>0?a-h:a,f:r.f,e:r.e}); });
  return {L:L,K:K,rep:rep}; }

/* ctx: {items, eventos, hoy, op(item,fecha), libro(item)→datos de lo hecho en los libros, area(lote,tipo,corte), filas(), eco()} */
function comparar(T,ctx){
  var X=labores(T), L=X.L, K=X.K, C=[], A=[], I=ctx.items, n=0, dif=function(a,b){return Math.abs(a-b)>MIN;}, usados={};
  function vivos(l,lab,num){ return I.filter(function(x){return x.labor===lab&&(x.num||1)===num&&x.ciclo===l;}); }
  var cic={}; I.forEach(function(x){ if(x.labor==='prep')return; var l=lote(x.lote); (cic[l]=cic[l]||{})[x.ciclo]=x.corte; });
  function ciclo(l,c){ var m=cic[l]||{}, k=Object.keys(m).filter(function(q){return Math.abs(m[q]-c)<=DIAS;}).sort(function(a,b){return Math.abs(m[a]-c)-Math.abs(m[b]-c);})[0]; return k||null; }
  function cam0(g,v,que,ops,nota,ha){ C.push({id:'c'+(n++),g:g,l:v.l,s:v.s,lab:v.lab,num:v.num,que:que,ha:ha,f:v.f,d:v.d,e:v.e,nota:nota||'',ops:ops}); }
  /* Año cerrado (26-dic-2026): lo realizado en ese año, o sin fecha, no se carga; se avisa */
  function cam(g,v,que,ops,nota,ha,otro,ids){ var z=ctx.cerrado, m='';
    if(z&&(g==='hec'||g==='mal'||g==='cor'||(g==='nue'&&v.h>MIN))){ if(!v.f&&g!=='cor')m='está hecha en el Excel, pero sin fecha; póngale la fecha para cargarla'; else if(v.f&&z(v.f)||otro&&z(otro))m=(g==='cor'?que.charAt(0).toLowerCase()+que.slice(1):'el Excel dice '+ctx.ha(v.h)+' ha el '+ctx.dia(v.f))+'; ese año ya está cerrado, use «Corregir» en el Tablero'; else if(g!=='cor'&&ids&&z(null,ids))m='tiene avance en un año ya cerrado; registre en su ventana las '+ctx.ha(ha)+' ha que faltan'; }
    if(m){ avi(v.l,ctx.nom(v)+': '+m,'cie'); return; } cam0(g,v,que,ops,nota,ha); }
  function avi(l,t,k){ if(!A.some(function(a){return a.l===l&&a.t===t;}))A.push({l:l,t:t,k:k||''}); }
  function lb(v,x){ var o={f:v.f,emp:v.e,dias:v.f?v.f-x.corte:0,op:v.op||(v.f?ctx.op(x,v.f):''),suelo:v.su||'',y:ctx.ano}; if(v.f&&v.di>0&&v.lab!=='mal')o.dias=v.di; return o; }
  X.rep.forEach(function(l){ avi(l,'está repetido en el Excel con el mismo corte; se sumaron sus áreas','rep'); });

  /* Programación: labores hechas que faltan en los Control, e implementos por definir */
  function cruza(H,lab,nu,de){ var m={}; (H||[]).forEach(function(r){ var h=num(r.h), k=[lote(r.l),fec(r.c),lab,nu(r)].join('|'); if(!(h>0)||!K[k])return; var y=m[k]=m[k]||{h:0,f:null,e:'',d:''}; y.h=r2(y.h+h); y.f=Math.max(y.f||0,fec(r.f)||0)||null; y.e=txt(r.e).toUpperCase(); if(r.i)y.d=impl(r.i); });
    Object.keys(m).forEach(function(k){ var v=K[k], y=m[k]; if(v.h<=MIN){ v.h=Math.min(y.h,v.a||y.h); v.p=Math.max(0,r2(v.a-v.h)); v.f=y.f; v.e=y.e; if(y.d)v.d=y.d; v.di=0; v.op=''; v.via='Está en Programación y falta en el '+de; }
      else if(y.d&&v.d&&nor(y.d)!==nor(v.d))v.otro=y.d; }); }
  cruza(T.rotH,'rot',function(r){return /SEGUNDA/.test(nor(r.n))?2:1;},LIBRO.rot);
  cruza(T.fertH,'fert',function(r){return /^2/.test(nor(r.n))?2:1;},LIBRO.fert);
  (T.rotP||[]).forEach(function(r){ var v=K[[lote(r.l),fec(r.c),'rot',/SEGUNDA/.test(nor(r.n))?2:1].join('|')]; if(v&&!v.d&&impl(r.i))v.d=impl(r.i); });

  var est={}; ctx.filas().forEach(function(r){est[r.k]=r;}); var nuevas={}, visto={}, quiereUnica={};
  function nuevo(v,k,base,a){ return {id:'X'+v.l+'-'+(base?base.corte:v.c)+'-'+v.lab.charAt(0)+v.num,labor:v.lab,num:v.num,ste:base?base.ste:v.s||('Lote '+v.l),lote:base?base.lote:v.l,za:base?base.za:v.za,corte:base?base.corte:v.c,area:a,pend:a,hecho:0,fecha:null,det:v.d||'',tipo:base?base.tipo||'SOCA':v.t||'SOCA',finca:base?base.finca||'':'',ciclo:k}; }
  function hecho(x,v){ x.hecho=v.h; x.pend=v.p>MIN?Math.max(0,r2(x.area-v.h)):0; if(!x.pend)x.area=v.h; x.fecha=v.f; if(v.d)x.det=v.d; x.lb=lb(v,x); if(!x.pend){ var im=v.d||(x.asig&&x.asig.impl)||'', em=v.e||(v.lab==='mal'&&x.asig&&x.asig.emp)||''; x.lb.emp=em; if(em)x.asig={emp:em,impl:im,fecha:ctx.hoy,por:'Excel'}; else delete x.asig; } }
  L.forEach(function(v){ var k=ciclo(v.l,v.c), kn=v.s+'|'+v.c;
    if(!k){ var q=v.l+'|'+v.c; if(v.lab==='mal'&&!nuevas[q]){ avi(v.l,'tiene malezas en el Excel, pero no hay una suerte con ese corte en la app','sin'); return; }
      var t=v.t||(L.filter(function(y){return y.l===v.l&&y.c===v.c&&y.t;})[0]||{}).t||'SOCA', aa=v.h>MIN&&!(v.p>MIN)?v.h:(ctx.area(v.l,t,v.c)||v.a); nuevas[q]=1;
      cam('nue',v,'Suerte nueva en la app',[function(J){ var x=nuevo(v,kn,null,aa); x.tipo=t; if(v.lab==='rot')x.rtipo=v.nv||'DOBLE'; if(v.lab==='fert')x.nv=v.nv; J.push(x); if(v.h>MIN)hecho(x,v); }],'',aa); return; }
    visto[k+'|'+v.lab+v.num]=1; usados[k]=1;
    var G=vivos(k,v.lab,v.num), base=I.filter(function(x){return x.ciclo===k&&x.labor!=='prep';})[0], R=est[k], ids=G.map(function(x){return x.id;});
    var pend=I.filter(function(x){return x.ciclo===k&&(x.labor==='rot'||x.labor==='fert')&&x.pend>0.1&&!x.parte&&!x.cerrada;})[0], ar=pend?pend.area:(ctx.area(v.l,base.tipo,base.corte)||v.a);
    var c1=v.lab==='fert'?'f':v.lab.charAt(0);
    if(v.lab!=='mal'&&v.num===1&&base.corte!==v.c)avi(v.l,'corte en la app '+ctx.dia(base.corte)+' y en el Excel '+ctx.dia(v.c)+'; queda el de la app','corte');
    if(v.lab==='fert'&&v.num===1&&v.t!==(base.tipo||'SOCA'))avi(v.l,'en el Excel es '+v.t.toLowerCase()+' y en la app '+String(base.tipo||'SOCA').toLowerCase()+'; queda como en la app','tipo');
    if(v.fx&&!vivos(k,'fert',2).length)avi(v.l,'el Excel dice fraccionada, pero no cómo será la 2da; queda única hasta que usted la fraccione al programar','frac');
    if(v.otro)avi(v.l,ctx.nom(v)+': implemento '+ctx.imp(v.d)+' en el Control y '+ctx.imp(v.otro)+' en Programación; se toma el del Control','impl');
    if(!G.length){
      if(v.h>MIN){ cam(v.lab==='mal'?'mal':'hec',v,'',[function(J){ var b=J.filter(function(x){return x.ciclo===k;})[0]||base, x=nuevo(v,k,b,v.h); sello(x,v,J,k); J.push(x); hecho(x,v); }],v.via,v.h); return; }
      var a0=v.lab==='mal'&&R&&R.estado==='TERMINADO'?v.a:ar;
      cam(v.lab==='mal'&&R&&R.estado==='TERMINADO'?'vue':'pen',v,v.lab==='mal'?'Aplicación pendiente':v.lab==='rot'?'Pasa a doble: falta la 2da':'Pasa a fraccionada'+(v.d?'':'; falta escoger cómo será la 2da'),[function(J){ var b=J.filter(function(x){return x.ciclo===k;})[0]||base, x=nuevo(v,k,b,a0); if(v.lab==='fert')x.det=v.d||''; sello(x,v,J,k); J.push(x); }],'',a0); return; }
    var viv=G.filter(function(x){return !x.cerrada;}), hA=r2(G.reduce(function(s,x){return s+(x.hecho||0);},0)), pA=r2(viv.reduce(function(s,x){return s+x.pend;},0));
    if(v.h>hA+MIN){
      if(viv.length!==G.length||(G.length>1&&hA>0.1)){ avi(v.l,ctx.nom(v)+': el Excel dice '+ctx.ha(v.h)+' ha hechas y la app '+ctx.ha(hA)+', repartidas o cerradas; revísela en su ventana','rev'); return; }
      var nt=[v.via||'']; var as=G.map(function(x){return x.asig&&x.asig.emp;}).filter(Boolean); if(v.e&&as.length&&as.some(function(e){return nor(e)!==nor(v.e);}))nt.push('En la app estaba asignada a '+as.map(ctx.emp).join(' y '));
      if(v.lab!=='mal'&&!(v.p>MIN)&&dif(pA+hA,v.h))nt.push('La app tenía '+ctx.ha(r2(pA+hA))+' ha; queda terminada con '+ctx.ha(v.h));
      var to=ctx.tocada?ctx.tocada(ids):'', n0=C.length; if(to)nt.unshift(to);
      cam(v.lab==='mal'?'mal':'hec',v,'',[function(J){ var g=J.filter(function(x){return ids.indexOf(x.id)>=0;}), x=g.filter(function(y){return !y.parte;})[0]||g[0]; if(!x)return; g.forEach(function(y){ if(y!==x)J.splice(J.indexOf(y),1); }); hecho(x,v); }],nt.filter(Boolean).join('. '),r2(v.h-hA),null,ids); if(to&&C.length>n0)C[n0].an=1; /* no sale marcada */
      return; }
    if(hA>v.h+MIN){ avi(v.l,ctx.nom(v)+': la app tiene '+ctx.ha(hA)+' ha hechas y el Excel '+ctx.ha(v.h)+'; se conserva lo de la app','app'); return; }
    if(v.h>MIN){ var x0=G[0], b0=G.length===1&&!ctx.eventos.some(function(e){return e.item===x0.id&&e.area>0;})&&ctx.libro(x0); if(b0){ var ds=[];
        if(v.f&&v.f!==b0.f)ds.push('fecha '+(b0.f?ctx.dia(b0.f):'sin fecha')+' → '+ctx.dia(v.f)); if(v.e&&nor(v.e)!==nor(b0.emp))ds.push('contratista '+(b0.emp?ctx.emp(b0.emp):'sin dato')+' → '+ctx.emp(v.e)); if(v.d&&nor(v.d)!==nor(x0.det))ds.push((v.lab==='fert'?'tipo ':'implemento ')+(x0.det?ctx.imp(x0.det):'sin dato')+' → '+ctx.imp(v.d)); if(v.su&&nor(v.su)!==nor(b0.suelo))ds.push('suelo '+(b0.suelo?b0.suelo.toLowerCase():'sin dato')+' → '+v.su.toLowerCase());
        if(ds.length)cam('cor',v,'Corrige: '+ds.join('; '),[function(J){ var x=J.filter(function(y){return y.id===x0.id;})[0]; if(!x)return; var ph=x.pend, pa=x.area; hecho(x,Object.assign({},v,{e:v.e||b0.emp,d:v.d||x.det,su:v.su||b0.suelo})); x.pend=ph; x.area=pa; }],'',0,b0.f); } return; }
    /* pendiente en los dos */
    if(v.lab!=='mal'&&v.num===1&&dif(v.a,pA)&&pA>0)avi(v.l,'área '+ctx.ha(pA)+' ha en la app (OSA) y '+ctx.ha(v.a)+' en el Excel; en lo pendiente queda la de la app','area');
    if(v.d){ var ca=viv.filter(function(x){return !x.asig&&nor(x.det)!==nor(v.d);}); if(ca.length&&v.lab!=='mal'){ var ic=ca.map(function(x){return x.id;}), an=ca[0].det&&nor(ca[0].det)!=='PORDEFINIR'?ctx.imp(ca[0].det):'por definir'; cam('pen',v,an+' → '+ctx.imp(v.d),[function(J){ J.forEach(function(x){ if(ic.indexOf(x.id)>=0)x.det=v.d; }); }],'',pA); } } });
  function sello(x,v,J,k){ var g=J.filter(function(y){return y.ciclo===k&&y.labor===v.lab;}); if(v.lab==='rot'){ x.rtipo='DOBLE'; g.forEach(function(y){y.rtipo='DOBLE';}); } if(v.lab==='fert'){ x.nv='FRACCIONADA'; g.forEach(function(y){y.nv='FRACCIONADA';}); }
    var z=J.filter(function(y){return y.ciclo===k&&y.labor!=='prep';})[0]; if(z)['org','pz','apz','ti'].forEach(function(p){ if(z[p])x[p]=z[p]; }); }

  /* Lo que la app tiene y el Excel no */
  var nivel={}; L.forEach(function(v){ if(v.num===1&&v.lab!=='mal'){ var k=ciclo(v.l,v.c); if(k)nivel[k+'|'+v.lab]=v; } });
  Object.keys(usados).forEach(function(k){ ['rot','fert'].forEach(function(lab){ var v=nivel[k+'|'+lab], g=vivos(k,lab,2); if(!v||!g.length||visto[k+'|'+lab+'2'])return; var w=Object.assign({},v,{num:2,f:null,d:'',e:''}), p=r2(g.reduce(function(s,x){return s+x.pend;},0));
      if(lab==='fert'){ if(!v.fx)avi(v.l,'el Excel dice abono único y la app tiene una 2da fracción de '+ctx.ha(p)+' ha; se conserva','unica'); return; }
      if(!v.nv||v.nv!=='ÚNICA'){ avi(v.l,'en el Excel el implemento está por definir; se conserva la roturación doble','doble'); return; }
      if(!g.every(function(x){return !(x.hecho>0.1)&&!x.cerrada&&!x.asig&&!x.parte;})){ avi(v.l,'el Excel dice roturación única, pero la 2da de la app ya tiene contratista o avance; se conserva','unica'); return; }
      var ids=g.map(function(x){return x.id;}); cam('pen',w,'Pasa a única: se quita la 2da',[function(J){ for(var i=J.length-1;i>=0;i--)if(ids.indexOf(J[i].id)>=0)J.splice(i,1); J.forEach(function(x){ if(x.ciclo===k&&x.labor==='rot')x.rtipo='ÚNICA'; }); }],'',-p); }); });
  ctx.filas().forEach(function(r){ var fa=r.pendLabs.filter(function(x){ return T[x.labor]&&!visto[r.k+'|'+x.labor+(x.num||1)]&&!((x.labor==='rot'||x.labor==='fert')&&x.num===2&&nivel[r.k+'|'+x.labor]); }); if(!fa.length)return; var m=fa.filter(function(x){return x.labor==='mal';}).length, o=fa.length-m;
    avi(lote(r.lote),(o?'labores pendientes':m===1?'una aplicación de malezas pendiente':m+' aplicaciones de malezas pendientes')+' que no '+(o||m>1?'están':'está')+' en el Excel; se conserva'+(o||m>1?'n':''),'solo'); });
  return {cambios:C,avisos:A,L:L}; }
function aplicar(J,cs){ var o={nue:0,hec:1,mal:2,cor:3,pen:4,vue:5}; cs.slice().sort(function(a,b){return o[a.g]-o[b.g];}).forEach(function(c){ c.ops.forEach(function(f){f(J);}); }); return J; }
function sumas(items){ var s={}; ['rot1','rot2','fert1','fert2','mal'].forEach(function(k){s[k]=[0,0];}); items.forEach(function(x){ if(x.labor==='prep')return; var k=x.labor==='mal'?'mal':x.labor+(x.num===2?2:1); if(!s[k])return; s[k][0]+=x.hecho||0; if(!x.cerrada&&x.pend>0.1)s[k][1]+=x.pend; }); return s; }
function sumasExcel(L){ return sumas(L.map(function(v){return {labor:v.lab,num:v.num,hecho:v.h,pend:v.p};})); }
window.XLAB={leer:leer,comparar:comparar,aplicar:aplicar,sumas:sumas,sumasExcel:sumasExcel};
})();
