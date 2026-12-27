/* Labores CAVI · dibujo de los informes que se comparten (26-dic-2026). Propuestas aprobadas: propuestas-informes/labores.py y rutas.py
   LABINF.pendientes(o) → [canvas]. o: {q, fecha, B:[cuadros], noms, corto(t), ini}. Aquí solo se dibuja: los datos vienen de infDatos() e infRuta() en index.html.
   LABINF.ruta(o) → [canvas]. o: {t, nom, fecha, tit, sem, ha, l:[{ord,lote,finca,ste,lab,imp,dias,h,o,notas:[[texto,'ok'|'falta'|'com']]}], bul:{l:[[producto,bultos]],tot,sub}}. */
window.LABINF=(function(){
  var W=900, M=28, AN=W-2*M, MAX=1165, K=2.4, RH=78, FB='"Atkinson Hyperlegible",Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', OC={bad:['#B3372C','#fff'],warn:['#F5C518',TI],ok:['#2F6E3D','#fff'],na:['#E3E7E1',TI]};
  var me=document.createElement('canvas').getContext('2d');
  function fb(n,g){ return (g?'700 ':'400 ')+n+'px '+FB; } function fh(n){ return '700 '+n+'px '+FH; }
  function mt(t,f){ me.font=f; return me.measureText(t).width; }
  function tx(x,t,px,py,f,c,al){ x.font=f; x.fillStyle=c; x.textAlign=al||'left'; x.fillText(t,px,py); }
  /* baja la letra hasta que quepa; nunca corta el texto */
  function cabe(t,w,n,mk,mn){ while(n>(mn||12)&&mt(t,mk(n))>w)n-=0.5; return mk(n); }
  /* texto principal con su renglón gris debajo; si es muy largo, el principal va en dos renglones en vez de achicarse */
  function doble(x,t,s,a,y,w,cs,fs){ var bo=function(z){return fb(z,1);}, f=cabe(t,w,24.5,bo,20); s=[s,cabe(s,w,20,fs||fb),cs];
    if(mt(t,f)<=w){ tx(x,t,a,y+33,f,TI); tx(x,s[0],a,y+59,s[1],s[2]); return; }
    var p=t.split(' '), k=1, m=1e9; for(var i=1;i<p.length;i++){ var z=Math.max(mt(p.slice(0,i).join(' '),bo(20)),mt(p.slice(i).join(' '),bo(20))); if(z<m){ m=z; k=i; } }
    var u=p.slice(0,k).join(' '), v=p.slice(k).join(' '), g=cabe(mt(u,bo(20))>mt(v,bo(20))?u:v,w,20,bo,11); tx(x,u,a,y+23,g,TI); tx(x,v,a,y+44,g,TI); tx(x,s[0],a,y+66,s[1],s[2]); }
  function rr(x,a,b,w,h,r){ var q=typeof r==='number'?[r,r]:r; x.beginPath(); x.moveTo(a+q[0],b); x.arcTo(a+w,b,a+w,b+h,q[0]); x.arcTo(a+w,b+h,a,b+h,q[1]); x.arcTo(a,b+h,a,b,q[1]); x.arcTo(a,b,a+w,b,q[0]); x.closePath(); }
  function pas(x,t,a,b,w,h,r,f,k){ var c=OC[k]||OC.na; x.fillStyle=c[0]; rr(x,a,b,w,h,r); x.fill(); tx(x,t,a+w/2,b+h/2+parseFloat(f.match(/([\d.]+)px/)[1])*0.35,f,c[1],'center'); }
  /* Las cañas salen de los mismos dibujos de la app (dibujos.js); si no están, el informe sale sin ellas */
  function traza(x,n){ if(!n||!n.tagName)return; var t=n.tagName.toLowerCase(), g=function(a){ for(var e=n;e&&e.getAttribute;e=e.parentNode){ var v=e.getAttribute(a); if(v!==null)return v; } return null; }; x.save();
    (n.getAttribute('transform')||'').replace(/(translate|rotate|scale)\(([^)]*)\)/g,function(_,k,v){ v=v.trim().split(/[ ,]+/).map(Number); if(k==='translate')x.translate(v[0],v[1]||0); else if(k==='rotate')x.rotate(v[0]*Math.PI/180); else x.scale(v[0],v.length>1?v[1]:v[0]); });
    if(t==='use')traza(x,document.getElementById(n.getAttribute('href').slice(1)));
    else if(t==='path'){ var p=new Path2D(n.getAttribute('d')), f=g('fill'), s=g('stroke'); if(f!=='none'){ x.fillStyle=f||'#000'; x.fill(p); }
      if(s&&s!=='none'){ x.strokeStyle=s; x.lineWidth=+g('stroke-width')||1; x.setLineDash((g('stroke-dasharray')||'').split(/[ ,]+/).filter(Boolean).map(Number)); x.lineDashOffset=+g('stroke-dashoffset')||0; x.stroke(p); } }
    else [].forEach.call(n.children,function(c){traza(x,c);}); x.restore(); }
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('ciclo-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function hoja(titulo){ var o={pg:[[]],y:0};
    o.put=function(h,fn){ var y=o.y; o.pg[o.pg.length-1].push(function(x){fn(x,y);}); o.y+=h; }; return o; }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  function cabG(x,k,n,fecha,abajo){ fondo(x,180,10); x.save(); x.beginPath(); x.rect(0,0,W,170); x.clip(); canas(x,556,172); x.restore();
    x.fillStyle='#DFEDDB'; rr(x,M+1.5,44.5,81,81,20); x.fill(); x.strokeStyle='#17603A'; x.lineWidth=3; x.stroke();
    x.save(); x.translate(M+19,62); x.scale(46/32,46/32); x.lineWidth=2.2; x.lineCap=x.lineJoin='round'; x.stroke(new Path2D('M7 29L24 7M21 3.5l7 5.5-2.5 3.5C24 9.5 21 7 18 6.5zM25 29L13.5 14M4 5.500l4-2 7 8-3.500 3z')); x.restore();
    tx(x,k,132,38,fb(23,1),'#17603A'); tx(x,n,132,91,cabe(n,410,50,fh,26),TI); tx(x,fecha,132,122,fb(20),GR); tx(x,abajo,132,147,fb(20),GR); }
  function cabC(x,t,fecha){ fondo(x,84,8); tx(x,fecha,W-M,45,fb(20,1),TI,'right'); tx(x,t,M,49,cabe(t,AN-mt(fecha,fb(20,1))-24,32,fh,18),TI); }
  function cuenta(l){ return [['bad','tardía','tardías'],['warn','normal','normales'],['ok','ideal','ideales'],['na','sin plazo','sin plazo']].map(function(c){ var n=l.filter(function(f){return f.o&&f.o.k===c[0];}).length; return n?[n+' '+(n===1?c[1]:c[2]),c[0]]:0; }).filter(Boolean); }
  function pendientes(o){
    var B=o.B, q=o.q, H=hoja(), PIE=o.ini?74:52, put=H.put;
    function ha(l){ return o.ha(l.reduce(function(s,f){return s+f.h;},0))+' ha'; }
    function nS(n){ return n+(n===1?' suerte':' suertes'); }
    function cab(){ put(180,function(x){ cabG(x,'Pendientes de labores',q||'Zona Norte',o.fecha,(q?'Zona Norte · ':'')+'Producciones Agrícolas CAVI'); }); }
    function nueva(){ H.pg.push([]); H.y=0; put(84,function(x){ cabC(x,'Pendientes · '+(q||'General'),o.fecha); }); }
    function esp(h){ return H.y+h>MAX-PIE; }
    /* tres cuadros de resumen con el semáforo */
    function resumen(){ var w=(AN-24)/3, L=B.map(function(b){ var f=[[]], a=0; cuenta(b.l).forEach(function(p){ var pw=mt(p[0],fb(20,1))+18; if(a&&a+pw>w-28){ f.push([]); a=0; } f[f.length-1].push([p[0],p[1],pw]); a+=pw+8; }); return f; }), nf=Math.max.apply(null,L.map(function(f){return f.length;})), h=110+38*nf;
      put(20+h,function(x,y){ y+=20; B.forEach(function(b,i){ var a=M+i*(w+12); x.strokeStyle=LI; x.lineWidth=2; rr(x,a+1,y+1,w-2,h-2,16); x.stroke(); tx(x,b.c,a+16,y+34,fb(22,1),TI);
        var n=String(b.l.length); tx(x,n,a+16,y+88,fh(50),TI); var p=a+16+mt(n,fh(50))+6, s=b.l.length===1?'suerte':'suertes', t=ha(b.l); tx(x,s,p,y+88,fb(20),TI); tx(x,t,a+w-16,y+88,cabe(t,a+w-22-p-mt(s,fb(20)),21,function(z){return fb(z,1);}),TI,'right');
        L[i].forEach(function(f,j){ var c=a+16; f.forEach(function(z){ pas(x,z[0],c,y+103+38*j,z[2],32,8,fb(20,1),z[1]); c+=z[2]+8; }); }); }); }); }
    function titulo(t,der,sub,cont){ put(cont?64:92,function(x,y){ var f=fh(cont?28:30), w=AN-(der?mt(der,f)+18:0), c=cont?mt('(continúa)',fh(21))+8:0, ft=cabe(t,w-c,cont?32:36,fh,18); y+=cont?50:49; tx(x,t,M,y,ft,TI); if(cont)tx(x,'(continúa)',M+mt(t,ft)+8,y,fh(21),TI); if(der)tx(x,der,W-M,y,f,TI,'right'); if(!cont)tx(x,sub,M,y+27,cabe(sub,AN,20,fb),GR); }); }
    function cabeza(L){ put(44,function(x,y){ x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); L.forEach(function(c){ tx(x,c[0],c[1],y+29,cabe(c[0],c[3]||999,c[4]||20,function(z){return fb(z,1);}),'#fff',c[2]); }); }); }
    function porTecnico(){ var X=[430,617,856], h=62; if(!o.noms.length)return; titulo('Resumen por técnico','','Suertes y hectáreas pendientes. Una suerte puede estar en fertilización y en control químico.');
      var C=[['Técnico',M+16,'left']].concat(B.map(function(b,i){return [b.c,i===2?W-M-16:X[i]+28,'right'];})); cabeza(C);
      o.noms.concat([null]).forEach(function(t){ if(esp(h)){ nueva(); titulo('Resumen por técnico','','',true); cabeza(C); } put(h,function(x,y){ if(t===null){ x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,h); } x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2); var n=t===null?'Total':t; tx(x,n,M+16,y+40,cabe(n,215,29,fh),TI);
        B.forEach(function(b,i){ var l=t===null?b.l:b.l.filter(function(f){return (f.r.tec||'Sin técnico')===t;}), s=ha(l), p=C[i+1][1], f=fb(22,t===null); tx(x,s,p,y+40,f,TI,'right'); tx(x,String(l.length),p-mt(s,f)-9,y+40,fh(32),TI,'right'); }); }); }); }
    function cuadro(b,i){ var tit=nS(b.l.length)+' · '+ha(b.l), op=i<2, dp=op?653:751, ap=op?748:862, fx=op?144:170, lx=op?384:448, lw=dp-lx-60, fw=lx-fx-12, C=[['Lote',M+16,'left'],['Finca y suerte',fx,'left'],[b.k+' y fecha',lx,'left',lw+8],['Días',dp,'right'],['Área ha',ap,'right']].concat(op?[['Oportunidad',809,'center',108,18]]:[]);
      if(esp(b.l.length?92+44+RH*Math.min(2,b.l.length):166))nueva(); titulo(b.n,tit,b.s);
      if(!b.l.length){ put(74,function(x,y){ x.fillStyle='#EDF5E9'; x.strokeStyle='#A9CC8E'; x.lineWidth=2; rr(x,M+1,y+1,AN-2,58,12); x.fill(); x.stroke(); tx(x,'Sin pendientes.',M+20,y+38,fb(24,1),'#17522E'); }); return; }
      cabeza(C);
      b.l.forEach(function(f,j){ if(esp(RH)){ nueva(); titulo(b.n,tit,'',true); cabeza(C); } put(RH,function(x,y){ var r=f.r, pl=r.tipo==='PLANTILLA', I=!pl&&r.ti==='I'; if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,RH); } x.fillStyle=LI; x.fillRect(M,y+RH-2,AN,2); if(op){ x.fillStyle=(OC[f.o.k]||OC.na)[0]; x.fillRect(M,y,7,RH-2); }
        var lo=String(r.lote), fi=o.finca(r), s2=(/^Lote /.test(r.ste)?'':r.ste+' · ')+(q?(pl?'Plantilla':'Soca'):o.corto(r.tec||'Sin técnico')), fe=pl?'Siembra '+o.dia(r.corte):(I?'Corte I · ':'Corte T · ')+o.dia(r.corte), bo=function(z){return fb(z,1);};
        tx(x,lo,M+16,y+54,cabe(lo,fx-M-24,44,fh),TI); doble(x,fi,s2,fx,y,fw,GR); doble(x,f.t,fe,lx,y,lw,I?AZ:GR,I?bo:fb);
        var di=String(r.dias), ar=o.ha(f.h); tx(x,di,dp,y+50,cabe(di,56,33,fh),TI,'right'); tx(x,ar,ap,y+50,cabe(ar,84,33,fh),TI,'right'); if(op)pas(x,f.o.t,761,y+18,96,42,10,cabe(f.o.t,86,22,bo),f.o.k); }); }); }
    cab(); resumen(); if(!q)porTecnico(); B.forEach(cuadro);
    var n=H.pg.length; return H.pg.map(function(P,i){ var cv=document.createElement('canvas'), alt=i===n-1?H.y+PIE+8:MAX; cv.width=Math.round(W*K); cv.height=Math.round(alt*K); var x=cv.getContext('2d'); x.scale(K,K); x.fillStyle='#fff'; x.fillRect(0,0,W,alt); P.forEach(function(f){f(x);});
      if(o.ini)tx(x,'Corte I: corte iniciado; el área es solo la cosechada.',M,alt-44,fb(18),GR); tx(x,'Días desde el corte (socas) o la siembra (plantillas). Fuente: app Labores de campo.',M,alt-20,fb(18),GR); if(n>1)tx(x,(i+1)+' de '+n,W-M,alt-20,fb(18,1),TI,'right'); return cv; }); }
  /* renglones que quepan en w; una palabra más larga que el renglón se parte */
  function lineas(t,f,w){ var o=[], l=''; String(t).split(/\s+/).forEach(function(p){ if(l&&mt(l+' '+p,f)<=w){ l+=' '+p; return; } if(l)o.push(l); while(mt(p,f)>w){ var k=p.length-1; while(k>1&&mt(p.slice(0,k),f)>w)k--; o.push(p.slice(0,k)); p=p.slice(k); } l=p; }); if(l)o.push(l); return o; }
  /* Hoja de ruta (él, 26-dic-2026): manda el orden; roturación y fertilización con semáforo en los días, malezas sin semáforo por ahora */
  function ruta(o){
    var H=hoja(), PIE=52, put=H.put, L=o.l, tot=o.ha(L.reduce(function(s,f){return s+f.h;},0))+' ha', der=L.length+(L.length===1?' labor':' labores')+' · '+tot, sin=L.filter(function(f){return !f.ord;}).length, sub=sin?sin+' sin orden: van al final':'En el orden en que se deben hacer', bo=function(z){return fb(z,1);}, FN=fb(22,1);
    function nueva(){ H.pg.push([]); H.y=0; put(84,function(x){ cabC(x,o.t+' · '+o.nom,o.fecha); }); }
    function esp(h){ return H.y+h>MAX-PIE; }
    function titulo(cont){ var P=o.sem&&!cont?cuenta(L):[]; put(cont?64:P.length?98:92,function(x,y){ var f=fh(cont?28:30), c=cont?mt('(continúa)',fh(21))+8:0, ft=cabe(o.tit,AN-mt(der,f)-18-c,cont?32:36,fh,18), a=W-M; y+=cont?50:49; tx(x,o.tit,M,y,ft,TI); if(cont)tx(x,'(continúa)',M+mt(o.tit,ft)+8,y,fh(21),TI); tx(x,der,W-M,y,f,TI,'right'); if(cont)return;
        P.reverse().forEach(function(p){ var w=mt(p[0],bo(20))+18; a-=w; pas(x,p[0],a,y+9,w,30,8,bo(20),p[1]); a-=8; }); tx(x,sub,M,y+29,cabe(sub,a-M-8,20,fb),GR); }); }
    function cabeza(){ put(44,function(x,y){ x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); [['Orden',M+10,'left'],['Lote',110,'left'],['Finca y suerte',214,'left'],[o.col,422,'left'],['Días',711,'center'],['Área ha',858,'right']].forEach(function(c){ tx(x,c[0],c[1],y+29,bo(20),'#fff',c[2]); }); }); }
    function filaR(f,j){ var N=f.notas.map(function(z){return {k:z[1],l:lineas(z[0],FN,720)};}), h=78+(N.length?1+N.reduce(function(s,z){return s+z.l.length*27+15;},0):0);
      if(esp(h)){ nueva(); titulo(true); cabeza(); }
      put(h,function(x,y){ var or=String(f.ord||'–'), lo=String(f.lote), di=String(f.dias), ar=o.ha(f.h), c=o.sem&&f.o?OC[f.o.k]||OC.na:null; if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h); } x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2);
        if(f.ord){ x.fillStyle=AZ; rr(x,38,y+10,56,56,14); x.fill(); } else { x.strokeStyle='#8C988F'; x.lineWidth=2; x.setLineDash([6,5]); rr(x,39,y+11,54,54,14); x.stroke(); x.setLineDash([]); }
        tx(x,or,66,y+51,cabe(or,48,36,fh),f.ord?'#fff':GR,'center'); tx(x,lo,110,y+54,cabe(lo,96,44,fh),TI); doble(x,f.finca,f.ste,214,y,198,GR); doble(x,f.lab,f.imp||'por definir',422,y,230,f.imp?TI:'#B3372C',bo);
        if(c){ x.fillStyle=c[0]; rr(x,662,y+7,98,62,12); x.fill(); tx(x,di,711,y+37,cabe(di,86,32,fh),c[1],'center'); tx(x,f.o.t,711,y+59,cabe(f.o.t,90,19,bo),c[1],'center'); } else tx(x,di,711,y+50,cabe(di,86,33,fh),TI,'center');
        tx(x,ar,858,y+50,cabe(ar,88,33,fh),TI,'right');
        var b=y+73; N.forEach(function(z){ var w=Math.max.apply(null,z.l.map(function(t){return mt(t,FN);}))+26, a=z.l.length*27+7, K2={ok:['#DFEDDB','#17522E'],falta:['#fff','#B3372C'],com:['#E3EAF2',AZ]}[z.k]; x.fillStyle=K2[0]; if(z.k==='falta'){ rr(x,113,b+1,w-2,a-2,9); x.fill(); x.strokeStyle='#B3372C'; x.lineWidth=2; x.stroke(); } else { rr(x,112,b,w,a,9); x.fill(); } z.l.forEach(function(t,i){ tx(x,t,125,b+25+i*27,FN,K2[1]); }); b+=a+8; }); }); }
    put(180,function(x){ cabG(x,o.t,o.nom,o.fecha,'Zona Norte · Producciones Agrícolas CAVI'); }); titulo(false); cabeza(); L.forEach(filaR);
    if(esp(58)){ nueva(); titulo(true); cabeza(); } put(58,function(x,y){ x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,58); tx(x,'Total',M+14,y+38,bo(24),TI); tx(x,tot,858,y+40,fh(33),TI,'right'); });
    if(o.bul&&o.bul.l.length){ var S=lineas(o.bul.sub,fb(20),AN), C=o.bul.l.concat([['Total',o.bul.tot,1]]), cw=(AN-24)/3, nt='Bultos para toda la ruta';
      if(esp(57+S.length*25+12+92))nueva(); put(57+S.length*25,function(x,y){ tx(x,nt,M,y+49,fh(36),TI); S.forEach(function(t,i){tx(x,t,M,y+76+i*25,fb(20),GR);}); });
      for(var i=0;i<C.length;i+=3)(function(F){ if(esp(104)){ nueva(); put(58,function(x,y){ tx(x,nt,M,y+48,fh(32),TI); tx(x,'(continúa)',M+mt(nt,fh(32))+8,y+48,fh(21),TI); }); } put(104,function(x,y){ F.forEach(function(c,k){ var a=M+k*(cw+12), n=String(c[1]); x.fillStyle=c[2]?'#E3EAF2':'#EDF5E9'; x.strokeStyle=c[2]?'#B9C6D6':'#A9CC8E'; x.lineWidth=2; rr(x,a+1,y+13,cw-2,90,14); x.fill(); x.stroke(); tx(x,n,a+18,y+60,cabe(n,cw-36,46,fh),TI); tx(x,c[0],a+18,y+88,cabe(c[0],cw-36,22,bo),TI); }); }); })(C.slice(i,i+3)); }
    var n=H.pg.length; return H.pg.map(function(P,i){ var cv=document.createElement('canvas'), alt=i===n-1?H.y+PIE+8:MAX; cv.width=Math.round(W*K); cv.height=Math.round(alt*K); var x=cv.getContext('2d'); x.scale(K,K); x.fillStyle='#fff'; x.fillRect(0,0,W,alt); P.forEach(function(f){f(x);});
      tx(x,'Hacer los lotes en este orden. Edad en días. Fuente: app Labores de campo.',M,alt-20,fb(18),GR); if(n>1)tx(x,(i+1)+' de '+n,W-M,alt-20,fb(18,1),TI,'right'); return cv; }); }
  /* ---- Imagen del mapa (él, 26-dic-2026): hoja carta con encabezado, un cuadro por color, el mapa y la nota. Propuesta: propuestas-informes/mapas.py ----
     o: {n, neg, gris, l3, filas:[[{c:[colores],n,v,u,p}]], raya:{t} o nada, nota, gen:[fecha,quien], mapa:fn(ancho,alto,k)} */
  function mapa(o){ var K=2.2, H=1165, bo=function(z){return fb(z,1);}, cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(H*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,H+1);
    function ren(t,w,f){ var L=[], l=''; t.split(' ').forEach(function(p){ var z=l?l+' '+p:p; if(l&&mt(z,f)>w){ L.push(l); l=p; } else l=z; }); if(l)L.push(l); return L; }
    cabG(x,'Labores de campo',o.n,'',o.l3); var n=20; while(n>12&&mt(o.neg,bo(n))+mt(o.gris,fb(n))>437)n-=0.5; tx(x,o.neg,132,122,bo(n),TI); tx(x,o.gris,132+mt(o.neg,bo(n)),122,fb(n),GR);
    var y=196; o.filas.forEach(function(F){ var n=F.length, g=n>4?9:12, w=(AN-g*(n-1))/n, a=n>3?18:21, b=n>3?32:38, L;
      for(;;){ L=F.map(function(q){return ren(q.n,w-12,bo(a));}); if(a<=11||L.every(function(l){return l.length<4&&l.every(function(t){return mt(t,bo(a))<=w-12;});}))break; a-=0.5; }
      while(b>16&&F.some(function(q){return mt(q.v,fh(b))+mt(' '+q.u,fh(b*.58))>w-12;}))b-=0.5;
      var al=(a+2)*Math.max.apply(null,L.map(function(l){return l.length;})), h=al+96;
      F.forEach(function(q,i){ var s=M+i*(w+g), m=s+w/2, z, l; x.save(); rr(x,s,y,w,h,14); x.clip(); x.fillStyle='#EEF1EC'; x.fillRect(s,y,w,h); if(q.c.length>1){ z=x.createLinearGradient(s,0,s+w,0); q.c.forEach(function(k,j){z.addColorStop(j/(q.c.length-1),k);}); x.fillStyle=z; } else x.fillStyle=q.c[0]; x.fillRect(s,y,w,12); x.restore();
        l=y+20+(al-L[i].length*(a+2))/2; L[i].forEach(function(t,j){ tx(x,t,m,l+(j+1)*(a+2)-4,bo(a),TI,'center'); });
        z=mt(q.v,fh(b)); l=m-(z+mt(' '+q.u,fh(b*.58)))/2; tx(x,q.v,l,y+al+52,fh(b),TI); tx(x,' '+q.u,l+z,y+al+52,fh(b*.58),TI); tx(x,q.p,m,y+al+81,cabe(q.p,w-10,18,bo,11),TI,'center'); });
      y+=h+10; }); y+=4;
    var f=fb(16), sa=o.raya?o.raya.t:'', an=sa?26+mt(sa+' ',bo(16)):0, N=ren(o.nota,AN-an,f); if(an&&N.length>1){ var l1=N[0]; N=[l1].concat(ren(o.nota.slice(l1.length+1),AN,f)); }
    var h=H-y-20*N.length-46, im=o.mapa(AN,h,K);
    x.save(); rr(x,M,y,AN,h,14); x.clip(); x.drawImage(im,M,y,AN,h); x.restore(); x.strokeStyle=LI; x.lineWidth=1.5; rr(x,M,y,AN,h,14); x.stroke();
    y+=h+23; if(sa){ x.save(); rr(x,M,y-13,20,14,3); x.clip(); x.fillStyle='#E9ECE6'; x.fillRect(M,y-13,20,14); x.strokeStyle='#A9B2A9'; x.lineWidth=1.8; x.beginPath(); for(var i=-14;i<20;i+=5){ x.moveTo(M+i,y+1); x.lineTo(M+i+14,y-13); } x.stroke(); x.restore(); tx(x,sa,M+26,y,bo(16),TI); }
    N.forEach(function(t,i){ tx(x,t,i?M:M+an,y+i*20,f,GR); });
    tx(x,o.gen[0],M,H-12,f,GR); tx(x,o.gen[1],W-M,H-12,cabe(o.gen[1],500,16,fb,10),GR,'right'); return cv; }
  return {pendientes:pendientes,ruta:ruta,mapa:mapa};
})();
