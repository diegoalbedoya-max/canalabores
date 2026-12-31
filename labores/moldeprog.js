/* Labores CAVI · Llenar el libro de Programación (31-dic-2026).
   Usa como molde el .xlsx de él, igual que los Control: conserva sus hojas, tablas dinámicas, segmentaciones, listas desplegables, colores y fórmulas.
   Por hacer (ROTURACIÓN y FERTILIZACION): sale lo que hay en la app. Realizado y CONTROL MALEZAS: quedan sus renglones; se corrige lo que cambió y se agrega lo nuevo.
   Inventario: el OSA vigente. Formulaciones: se agregan al final las que falten. Los renglones los arma programacion.js; el zip y las celdas, control.js. */
(function(){
'use strict';
var X=window.XCTRL._, P=window.XPROG._, nor=X.nor, lote=X.lote, DIAS=45, MIN=0.1;
function r2(n){ return Math.round(n*100)/100; } function n0(v){ return typeof v==='number'?v:0; }
function L2(i){ return P.colL(i); } function ci(c){ var n=0; for(var i=0;i<c.length;i++)n=n*26+c.charCodeAt(i)-64; return n-1; }
function dos(v){ return /SEGUNDA|^2/.test(nor(v))?2:1; } function apl(v){ return +((/\d/.exec(String(v==null?'':v))||['1'])[0]); }
/* l lote · c corte · n número de labor · h hecho · p por hacer · f fecha · e empresa; guarda = lo que él escribe y la app puede no tener (una sola letra o separadas por espacio); lit = columnas que buscan en Inventario */
var TB=[
 {k:'rot', hoja:'ROTURACION',        t:'Tabla1', cab:'C_ROT', l:'F',c:'G',n:'P',h:'L',p:'M',f:'Q',e:'S',s:'B',num:dos,todo:1,guarda:'O U',lit:'CDEFXY',fila:function(x,n,h){return P.filaRot(x,n,h);}},
 {k:'fert',hoja:'FERTILIZACION',     t:'Tabla2', cab:'C_FER', l:'E',c:'F',n:'AE',h:'K',p:'L',f:'Z',e:'AB',s:'A',num:dos,todo:1,guarda:'N O P Q R S T U V',lit:'B C D E AH',fila:function(x,n,h){return P.filaFer(x,n,h);}},
 {k:'mal', hoja:'CONTROLMALEZAS',    t:'Tabla14',cab:'C_MAL', l:'F',c:'G',n:'I',h:'L',p:'M',f:'Q',e:'S',s:'B',num:apl,guarda:'O U',lit:'CDEFXY',fila:function(x,n,h){return P.filaRot(x,n,h,true);}},
 {k:'rotR',hoja:'ROTREALIZADO2024',  t:'Tabla5', cab:'C_ROTR',l:'E',c:'F',n:'O',h:'K',p:'L',f:'P',e:'R',s:'A',num:dos,val:1,guarda:'N T',tec:'W',otra:'rot',fila:function(x,n){return P.filaRotR(x,n);}},
 {k:'fertR',hoja:'FERTREALIZADO2024',t:'Tabla6', cab:'C_FERR',l:'E',c:'F',n:'AE',h:'K',p:'L',f:'Z',e:'AB',s:'A',num:dos,val:1,guarda:'N O P Q R S T U V AD',tec:'AH',otra:'fert',fila:function(x,n,h){return P.filaFer(x,n,h,true);}}];
function lista(s){ return s.indexOf(' ')>0||/^[A-Z]{2}$/.test(s)?s.split(' '):s.split(''); }
function filasDe(x){ var a=x.indexOf('<sheetData>')+11, z=x.indexOf('</sheetData>'); return {cab:x.slice(0,a),cola:x.slice(z),F:(x.slice(a,z).match(/<row [^>]*\/>|<row [\s\S]*?<\/row>/g)||[]).map(function(f){return {n:+/ r="(\d+)"/.exec(f)[1],x:f};})}; }
/* Fórmulas compartidas → escritas en cada renglón, para poder quitar o mover renglones */
function sueltas(F){ var M={}; F.forEach(function(f){ X.cs(f.x,function(c,a,b){ var m=/<f([^>]*)>([\s\S]+?)<\/f>/.exec(b), s; if(m&&/t="shared"/.test(m[1])&&(s=/si="(\d+)"/.exec(m[1])))M[s[1]]={n:f.n,x:m[2]}; }); });
  F.forEach(function(f){ if(f.x.indexOf('t="shared"')<0)return; f.x=X.cs(f.x,function(c,a,b){ var m=/<f([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/.exec(b), s; if(!m||!/t="shared"/.test(m[1])||!(s=M[/si="(\d+)"/.exec(m[1])[1]]))return null;
      var t='<f>'+s.x+'</f>'; if(f.n!==s.n)t=X.mover(t,s.n,f.n); return '<c r="'+c+f.n+'"'+a+'>'+b.replace(m[0],t)+'</c>'; }); }); }
/* Un renglón nuevo a partir de otro: v = {columna:valor o {v}}; las fórmulas siguen, salvo en sf */
function renglon(base,de,a,v,sf,mod){ var f=X.mover(base,de,a), hay={}; f=X.cs(f,function(c,at,b){ hay[c]=1; if(!(c in v))return null; var m=/<f[\s\S]*?(?:<\/f>|\/>)/.exec(b); return X.celda(c+a,at,v[c],m&&!sf(c)?m[0]:''); });
  var falta=Object.keys(v).filter(function(c){return !hay[c]&&v[c]!=null&&v[c]!=='';}); if(falta.length){ var C=[], ab=/^<row [^>]*?\/?>/.exec(f)[0]; X.cs(f,function(c,at,b,t){ C.push([ci(c),t]); return null; }); falta.forEach(function(c){ C.push([ci(c),X.celda(c+a,mod[c]||'',v[c],'')]); }); C.sort(function(p,q){return p[0]-q[0];}); f=ab.replace(/\/>$/,'>')+C.map(function(q){return q[1];}).join('')+'</row>'; }
  return f; }

/* d = lo que arma progDatos(); hoy = serial de hoy */
function llenar(file,d,hoy){ var Z, m={}, R={nom:'Programación',igual:0,cambia:0,nueva:0,quita:0,solo:[],avisos:[],hojas:{}}, SUM={};
  return file.arrayBuffer().then(function(buf){ Z=X.abrirZip(buf); Z.forEach(function(z){m[z.n]=z;}); if(!m['xl/workbook.xml'])throw new Error('no parece un Excel');
    return Promise.all(['xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/sharedStrings.xml','[Content_Types].xml'].map(function(n){return X.leer(m[n]);})); })
  .then(function(T){ var wb=T[0], rel=T[1], ct=T[3], SS=X.textos(T[2]), H=X.hojas(wb,rel), pon=[];
    var fal=TB.filter(function(t){return !H[t.hoja];}); if(fal.length||!H.INVENTARIO)throw new Error('falta la hoja '+(fal.length?fal.map(function(t){return t.hoja;}).join(', '):'Inventario')+' del libro de Programación');
    var tabs=Z.filter(function(z){return /^xl\/tables\/[^\/]+\.xml$/.test(z.n);}), HA=Object.keys(H).filter(function(k){return /^FORMULACIONES\d*ABONO$/.test(k);})[0], HH=Object.keys(H).filter(function(k){return /^FORMULACIONES\d*HERBICIDAS$/.test(k);})[0];
    return Promise.all([Promise.all(TB.map(function(t){return X.leer(m[H[t.hoja]]);})),Promise.all(tabs.map(X.leer)),X.leer(m[H.INVENTARIO]),HA?X.leer(m[H[HA]]):'',HH?X.leer(m[H[HH]]):'']).then(function(Q){
      var I=inventario(Q[2],d.inv,SS,hoy,R); pon.push([m[H.INVENTARIO],I.x]);
      var sal=TB.map(function(t,i){ return tabla(t,Q[0][i],Q[1],d,hoy,SS,I.INV,R,SUM); });
      sal.forEach(function(s,i){ s.x=s.x.replace(/(<c r="[A-Z]+[12]"[^>]*?)(?: t="\w+")?(>)(<f[^>]*>\+?SUBTOTAL\(9,(\w+)\[([^\]]+)\]\)<\/f>)<v>[^<]*<\/v>/g,function(q,a,b,f,tn,c){ var v=(SUM[tn]||{})[nor(c)]; return v==null?q:a+b+f+'<v>'+r2(v)+'</v>'; }); pon.push([m[H[TB[i].hoja]],s.x],[tabs[s.it],s.tab]); });
      if(HA)pon.push([m[H[HA]],abono(Q[3],d.abono,SS,R)]); if(HH)pon.push([m[H[HH]],herb(Q[4],d.herb,SS,R)]);
      pon.push([m['xl/workbook.xml'],X.recalcular(wb)],[m['xl/_rels/workbook.xml.rels'],X.sinCadena(rel)],[m['[Content_Types].xml'],X.sinCadena(ct)]); Z=Z.filter(function(q){return q.n!=='xl/calcChain.xml';});
      return Promise.all(pon.filter(function(p){return p[1];}).map(function(p){return X.poner(p[0],p[1]);})).then(function(){ return X.pivotes(Z,null,{'EQUIPO/EMPRESA':1}); }); }); })
  .then(function(){ R.blob=X.cerrarZip(Z,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); return R; }); }

function tabla(t,x,TX,d,hoy,SS,INV,R,SUM){ var it=-1; TX.forEach(function(q,k){ if(q.indexOf('displayName="'+t.t+'"')>0)it=k; }); if(it<0)throw new Error('no encontré la tabla '+t.t);
  var tab=TX[it], ref=/<table [^>]*? ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/.exec(tab), h0=+ref[2], ult=+ref[4], S=filasDe(x), F=S.F, C=P[t.cab].slice(0,ci(ref[3])+1);
  var cab=X.filaObj(F.filter(function(f){return f.n===h0;})[0].x,SS), mal=C.map(function(c,i){return nor(cab[L2(i)])===nor(c)?'':String(c).trim();}).filter(Boolean); if(mal.length)throw new Error('en la hoja '+t.hoja+' cambiaron de lugar o de nombre: '+mal.join(', '));
  if(F.some(function(f){return f.n>ult&&/<v>/.test(f.x);}))throw new Error('hay datos debajo de la tabla en la hoja '+t.hoja);
  var B=F.filter(function(f){return f.n>h0&&f.n<=ult;}); sueltas(B); var G=lista(t.guarda), LT=t.lit?lista(t.lit):[];
  var suyas=B.map(function(f){ var o=X.filaObj(f.x,SS); return {n:f.n,x:f.x,o:o,l:lote(o[t.l]),c:n0(o[t.c]),q:t.num(o[t.n])}; }).filter(function(f){return f.l&&f.c;}), vac=B.length-suyas.length;
  var mo=B[B.length-1], mod={}; B.slice().reverse().some(function(f){ if(t.val||/<f[ >]/.test(f.x)){ mo=f; return true; } }); X.cs(mo.x,function(c,a){ mod[c]=a.replace(/ t="\w+"/,''); return null; });
  function grupos(l){ var g=[]; l.forEach(function(x){ var y=g.filter(function(q){return q.l===lote(x.l)&&q.q===(x.num||1)&&Math.abs(q.c-x.c)<=DIAS;})[0]; if(!y)g.push(y={l:lote(x.l),q:x.num||1,c:x.c,X:[],S:[]}); y.X.push(x); }); return g; }
  var A=grupos(d[t.k]), O=t.otra?grupos(d[t.otra]):[]; function cual(l,s){ return l.filter(function(q){return q.l===s.l&&q.q===s.q&&Math.abs(q.c-s.c)<=DIAS;}).sort(function(a,b){return Math.abs(a.c-s.c)-Math.abs(b.c-s.c);})[0]; }
  var OR=t.k==='rot'?grupos(d.rotR):t.k==='fert'?grupos(d.fertR):[], sal=[];
  suyas.forEach(function(s){ s.g=cual(A,s); if(s.g)s.g.S.push(s); });
  function suma(l,f){ return l.reduce(function(a,q){return a+n0(f(q));},0); }
  A.forEach(function(g){ var h=suma(g.X,function(q){return q.real;}), p=suma(g.X,function(q){return q.pend;}), f=Math.max.apply(null,g.X.map(function(q){return q.f||0;})), fs=Math.max.apply(null,g.S.map(function(q){return n0(q.o[t.f]);}).concat(0));
    g.ok=!t.todo&&g.S.length&&Math.abs(h-suma(g.S,function(q){return q.o[t.h];}))<=MIN&&Math.abs(p-suma(g.S,function(q){return q.o[t.p];}))<=MIN&&(!f||f===fs); });
  function escribe(g){ g.X.forEach(function(q,i){ var s=g.S[Math.min(i,g.S.length-1)], n=h0+1+sal.length, a=t.fila(q,n,hoy), v={}; for(var k=0;k<C.length;k++){ var w=a[k]; v[L2(k)]=w&&typeof w==='object'?w.v:w; }
      if(s){ var ap=t.t==='Tabla2'||t.t==='Tabla6', DO='OPQRSTU', suya=ap&&!DO.split('').some(function(c){return v[c];}); /* la fórmula por hectárea es toda de la app o toda de él: nunca mezclada */
        G.forEach(function(c){ if(ap&&!suya&&DO.indexOf(c)>=0)return; if((v[c]==null||v[c]==='')&&s.o[c]!=null)v[c]=s.o[c]; }); if(t.tec&&s.o[t.tec])v[t.tec]=s.o[t.tec]; /* lo ya hecho conserva su técnico */ if(suya){ var ar=n0(v[t.todo?'L':'K']); v.X=r2(n0(v.R)*ar); v.Y=r2(n0(v.S)*ar); } var e=s.o[t.e]; if(e!=null&&e!==''&&(!v[t.e]||nor(v[t.e])==='PROPIO'&&/^\d+$/.test(nor(e))))v[t.e]=e; }
      Object.keys(v).forEach(function(c){ if(typeof v[c]==='string'&&/^\d+$/.test(v[c])&&(c===t.l||c===t.e))v[c]=+v[c]; });
      var iv=INV[String(q.s||'').trim()], ok=iv&&lote(iv)===lote(q.l); sal.push(renglon(mo.x,mo.n,n,v,function(c){return t.val||!ok&&LT.indexOf(c)>=0;},mod)); }); }
  function copia(s){ var n=h0+1+sal.length; sal.push(s.n===n?s.x.replace(/ hidden="1"/,''):X.mover(s.x,s.n,n)); }
  if(t.todo){ A.forEach(function(g){ if(g.S.length)R.igual++; else R.nueva++; escribe(g); }); suyas.forEach(function(s){ if(s.g)return; if(cual(OR,s))R.quita++; else { R.solo.push({l:s.l,h:t.hoja}); copia(s); } }); }
  else { suyas.forEach(function(s){ var g=s.g; if(!g){ if(cual(O,s))R.quita++; else { if(t.k!=='mal')R.solo.push({l:s.l,h:t.hoja}); copia(s); } return; } if(g.ok){ if(!g.ya){g.ya=1;R.igual++;} copia(s); return; } if(!g.ya){ g.ya=1; R.cambia++; escribe(g); } }); A.forEach(function(g){ if(!g.S.length){ R.nueva++; escribe(g); } }); }
  if(!sal.length){ var v0={}; X.cs(mo.x,function(c,a,b){ if(!/<f/.test(b))v0[c]=null; return null; }); sal.push(renglon(mo.x,mo.n,h0+1,v0,function(){return true;},mod)); } /* una tabla de Excel necesita al menos un renglón */
  var nu=h0+sal.length, sm=SUM[t.t]={}; sal.forEach(function(f){ X.cs(f,function(c,a,b){ var w=X.valor(a,b,SS), k=nor(cab[c]); if(typeof w==='number')sm[k]=(sm[k]||0)+w; else if(!(k in sm))sm[k]=0; return null; }); });
  R.hojas[t.k]={filas:sal.length,antes:ult-h0,vacias:vac};
  var cola=S.cola.replace(/sqref="[^"]*"|<xm:sqref>[^<]*/g,function(q){return q.replace(new RegExp('(:[A-Z]+)'+ult+'(?!\\d)','g'),'$1'+nu);});
  var rf=new RegExp('ref="'+ref[1]+h0+':'+ref[3]+ult+'"','g'); tab=tab.replace(rf,'ref="'+ref[1]+h0+':'+ref[3]+nu+'"').replace(/<filterColumn[\s\S]*?<\/filterColumn>/g,'').replace(/<sortState[\s\S]*?<\/sortState>/,'').replace(/(<autoFilter [^>]*)><\/autoFilter>/,'$1/>');
  return {it:it,tab:tab,x:S.cab.replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)\d+"/,'$1'+nu+'"')+F.filter(function(f){return f.n<=h0;}).map(function(f){return f.x;}).join('')+sal.join('')+S.cola.slice(0,0)+cola}; }

/* Inventario: OSA vigente en las filas 6 a 275 (hasta ahí buscan sus fórmulas). Primero Zona Norte, luego las suertes de él que ya no vienen, y al final Zona Sur */
function inventario(x,inv,SS,hoy,R){ var S=filasDe(x), A=6, Z=275, col=P.C_INV, INV={}, viejas=[], hay={}, by={};
  S.F.forEach(function(f){ by[f.n]=f; if(f.n>=A&&f.n<=Z)viejas.push(X.filaObj(f.x,SS)); }); if(nor(X.filaObj(by[5].x,SS).B)!=='SUERTEING')throw new Error('cambió la hoja Inventario');
  var N=(inv||[]).map(function(o){ var v={}; col.forEach(function(c,i){ var w=o[typeof c==='string'?c:c[1]]; v[L2(i)]=w==null?'':w; }); if(v.B!=='')hay[String(v.B).trim()]=1; return v; }); if(!N.length)throw new Error('no llegó el OSA');
  var nz=ci('BG'), no=N.filter(function(v){return !/SUR/.test(nor(v.BG));}), su=N.filter(function(v){return /SUR/.test(nor(v.BG));}), vi=viejas.filter(function(o){return o.B!=null&&!hay[String(o.B).trim()]&&/NORTE/.test(nor(o.BG));}).map(function(o){ var v={}; for(var i=0;i<col.length;i++)v[L2(i)]=o[L2(i)]==null?'':o[L2(i)]; return v; });
  var T=no.concat(vi,su).slice(0,Z-A+1); R.inv={norte:no.length,viejas:vi.length,sur:su.length,puestas:T.length};
  var mod={}, base=by[A].x; for(var n=A;n<=Z&&n<A+40;n++)if(by[n])X.cs(by[n].x,function(c,a){ if(!mod[c])mod[c]=a.replace(/ t="\w+"/,''); return null; });
  var out=T.map(function(v,i){ if(v.B!==''&&!INV[String(v.B).trim()])INV[String(v.B).trim()]=v.D; return renglon(base,A,A+i,v,function(){return true;},mod); });
  var f=S.F.filter(function(q){return q.n<A;}).map(function(q){ return q.n===2?q.x.replace(/<c r="C2"([^>]*?)(?:\/>|>[\s\S]*?<\/c>)/,function(_,a){return X.celda('C2',a,'OSA vigente en la aplicación',''); }):q.x; });
  return {INV:INV,x:S.cab+f.join('')+out.join('')+S.F.filter(function(q){return q.n>Z;}).map(function(q){return q.x;}).join('')+S.cola}; }

/* Formulaciones: un bloque por fórmula debajo de lo que él ya tiene, con sus mismos formatos */
function bloques(x,L,SS,R,q,arma){ if(!L||!L.length)return ''; var S=filasDe(x), u=0, max=0, tx='', by={}, hf=0;
  S.F.forEach(function(f){ var o=X.filaObj(f.x,SS); by[f.n]=f; if(Object.keys(o).some(function(k){return o[k]!=null&&o[k]!=='';}))u=f.n; if(n0(o.B)>45000&&o.B<60000&&o.B>=max){ max=o.B; hf=f.n; } if(/F[OÓ]RMULA/i.test(String(o.B||'')))tx+='|'+nor(String(o.B).replace(/f[oó]rmula/i,'')); });
  var est=function(n){ var e={}; if(by[n])X.cs(by[n].x,function(c,a){ e[c]=a.replace(/ t="\w+"/,''); return null; }); return e; }, E=[]; for(var i=0;i<12;i++)E.push(est(hf+i));
  var N=L.filter(function(d){return d.serial>max||d.serial===max&&tx.indexOf('|'+nor(P.lotesT(d)))<0;}); R[q]=N.length; if(!N.length)return ''; var n=u+2, out=[];
  N.forEach(function(d){ arma(d,E,n).forEach(function(f){ if(f)out.push('<row r="'+n+'">'+f.map(function(c){ return X.celda(c[0]+n,c[2]||'',c[1],c[3]?'<f>'+c[3]+'</f>':''); }).join('')+'</row>'); n++; }); n+=2; });
  return S.cab.replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)\d+"/,'$1'+(n-1)+'"')+S.F.filter(function(f){return f.n<=u;}).map(function(f){return f.x;}).join('')+out.join('')+S.cola; }
function abono(x,L,SS,R){ return bloques(x,L,SS,R,'abono',function(d,E,n){ var dd=!!d.apl2, ps=d.productos||[], a=n+4, z=a+Math.max(1,ps.length)-1, f=[[['B',d.serial,E[0].B]],[['B','FORMULA '+P.lotesT(d),E[1].B]],[['B',50,E[2].B],['C','BULTOS',E[2].C]],[['B','TOTAL',E[3].B],['C','1RA Mecánica',E[3].C]].concat(dd?[['D','2DA Manual',E[3].C]]:[])], t1=0, t2=0;
    ps.forEach(function(p){ var g=p.g||[], b1=P.num(p.b1), b2=P.num(p.b2); t1+=b1; t2+=b2; f.push([['B',String(p.n).trim()+(g.some(function(q){return +q>0;})?'('+g.slice(0,+g[3]>0?4:3).map(Number).join('-')+')':''),E[4].B],['C',b1,E[4].C]].concat(dd?[['D',b2,E[4].C]]:[])); }); if(!ps.length)f.push([['B','',E[4].B]]);
    f.push([['B','TOTAL',E[9].B||E[4].B],['C',r2(t1),E[9].C||E[4].C,'SUM(C'+a+':C'+z+')']].concat(dd?[['D',r2(t2),E[9].C||E[4].C,'SUM(D'+a+':D'+z+')']]:[])); return f; }); }
function herb(x,L,SS,R){ return bloques(x,L,SS,R,'herb',function(d,E){ return [[['B',d.serial,E[0].B]],[['B','Fórmula '+P.lotesT(d),E[1].B],['C',d.metodo==='dron'?'Dron '+(d.agua||'')+' LITROS':'Manual',E[1].C]]].concat((d.productos||[]).map(function(p){ return [['B',p.n,E[2].B],['C',/^l$/i.test(p.u||'L')?P.num(p.dosis):String(p.dosis).replace('.',',')+' '+(p.u==='g'?'gr':p.u),E[2].C]]; })); }); }
window.XMOLDE={llenar:llenar};
})();
