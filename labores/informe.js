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
    tx(x,k,132,38,cabe(k,430,23,function(z){return fb(z,1);},14),'#17603A'); tx(x,n,132,91,cabe(n,410,50,fh,26),TI); tx(x,fecha,132,122,fb(20),GR); tx(x,abajo,132,147,fb(20),GR); }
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
    function filaR(f,j){ var N=f.notas.map(function(z){return {k:z[1],l:lineas(z[0],FN,720)};}), Q=f.dosis&&f.dosis.length?f.dosis:null, HD=108, h=78+(Q?HD+9:0)+(N.length?1+N.reduce(function(s,z){return s+z.l.length*27+15;},0):0);
      if(esp(h)){ nueva(); titulo(true); cabeza(); }
      put(h,function(x,y){ var or=String(f.ord||'–'), lo=String(f.lote), di=String(f.dias), ar=o.ha(f.h), c=o.sem&&f.o?OC[f.o.k]||OC.na:null; if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h); } x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2);
        if(f.ord){ x.fillStyle=AZ; rr(x,38,y+10,56,56,14); x.fill(); } else { x.strokeStyle='#8C988F'; x.lineWidth=2; x.setLineDash([6,5]); rr(x,39,y+11,54,54,14); x.stroke(); x.setLineDash([]); }
        tx(x,or,66,y+51,cabe(or,48,36,fh),f.ord?'#fff':GR,'center'); tx(x,lo,110,y+54,cabe(lo,96,44,fh),TI); doble(x,f.finca,f.ste,214,y,198,GR); doble(x,f.lab,f.imp||'por definir',422,y,230,f.imp?TI:'#B3372C',bo);
        if(c){ x.fillStyle=c[0]; rr(x,662,y+7,98,62,12); x.fill(); tx(x,di,711,y+37,cabe(di,86,32,fh),c[1],'center'); tx(x,f.o.t,711,y+59,cabe(f.o.t,90,19,bo),c[1],'center'); } else tx(x,di,711,y+50,cabe(di,86,33,fh),TI,'center');
        tx(x,ar,858,y+50,cabe(ar,88,33,fh),TI,'right');
        var b=y+73; if(Q){ /* dosis por hectárea y total del lote, un producto por columna */
          var n=Q.length, a0=112, w0=W-M-a0-10, cw=Math.min(130,(w0-206)/n), w=206+cw*n, V='#17522E'; x.fillStyle='#DFEDDB'; rr(x,a0,b,w,HD,10); x.fill(); x.fillStyle='#fff'; x.fillRect(a0+6,b+32,w-12,37);
          tx(x,'Bultos',a0+16,b+23,fb(19),V); tx(x,'Por hectárea',a0+16,b+58,bo(23),V); tx(x,'Total del lote',a0+16,b+96,bo(20),V);
          Q.forEach(function(p,i){ var d=a0+206+cw*(i+1)-16, z=cw-14; tx(x,p[0],d,b+23,cabe(p[0],z,19,bo,11),V,'right'); tx(x,p[1],d,b+61,cabe(p[1],z,32,fh),TI,'right'); tx(x,p[2],d,b+98,cabe(p[2],z,26,fh),TI,'right'); }); b+=HD+9; }
        N.forEach(function(z){ var w=Math.max.apply(null,z.l.map(function(t){return mt(t,FN);}))+26, a=z.l.length*27+7, K2={ok:['#DFEDDB','#17522E'],falta:['#fff','#B3372C'],com:['#E3EAF2',AZ]}[z.k]; x.fillStyle=K2[0]; if(z.k==='falta'){ rr(x,113,b+1,w-2,a-2,9); x.fill(); x.strokeStyle='#B3372C'; x.lineWidth=2; x.stroke(); } else { rr(x,112,b,w,a,9); x.fill(); } z.l.forEach(function(t,i){ tx(x,t,125,b+25+i*27,FN,K2[1]); }); b+=a+8; }); }); }
    put(180,function(x){ cabG(x,o.t,o.nom,o.fecha,'Zona Norte · Producciones Agrícolas CAVI'); }); titulo(false); cabeza(); L.forEach(filaR);
    if(esp(58)){ nueva(); titulo(true); cabeza(); } put(58,function(x,y){ x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,58); tx(x,'Total',M+14,y+38,bo(24),TI); tx(x,tot,858,y+40,fh(33),TI,'right'); });
    if(o.bul&&o.bul.l.length){ var S=lineas(o.bul.sub,fb(20),AN), C=o.bul.l.concat([['Total',o.bul.tot,1]]), cw=(AN-24)/3, nt='Bultos para toda la ruta';
      if(esp(57+S.length*25+12+92))nueva(); put(57+S.length*25,function(x,y){ tx(x,nt,M,y+49,fh(36),TI); S.forEach(function(t,i){tx(x,t,M,y+76+i*25,fb(20),GR);}); });
      for(var i=0;i<C.length;i+=3)(function(F){ if(esp(104)){ nueva(); put(58,function(x,y){ tx(x,nt,M,y+48,fh(32),TI); tx(x,'(continúa)',M+mt(nt,fh(32))+8,y+48,fh(21),TI); }); } put(104,function(x,y){ F.forEach(function(c,k){ var a=M+k*(cw+12), n=String(c[1]); x.fillStyle=c[2]?'#E3EAF2':'#EDF5E9'; x.strokeStyle=c[2]?'#B9C6D6':'#A9CC8E'; x.lineWidth=2; rr(x,a+1,y+13,cw-2,90,14); x.fill(); x.stroke(); tx(x,n,a+18,y+60,cabe(n,cw-36,46,fh),TI); var u=c[3]?mt(c[3],fb(19))+8:0; tx(x,c[0],a+18,y+88,cabe(c[0],cw-36-u,22,bo),TI); if(u)tx(x,c[3],a+cw-18,y+88,fb(19),TI,'right'); }); }); })(C.slice(i,i+3)); }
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
  /* Año cerrado (26-dic-2026): una hoja de resumen, lo que pasa al año siguiente (31-dic-2026; propuesta: propuestas-informes/cierre-labores/) y una por labor, con el cuadrante de suelo y oportunidad */
  function anual(o){ var K=2.4, H=1165, bo=function(z){return fb(z,1);}, LO=o.L.filter(function(l){return l.t!=='mal';}), PG=[], VE='#6E9A40', no=[['IDEAL','Ideal','ok'],['NORMAL','Normal','warn'],['TARDIO','Tardío','bad']], MS=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    function nueva(){ var c=document.createElement('canvas'); c.width=Math.round(W*K); c.height=Math.round(H*K); var x=c.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,H+1); PG.push(c); return x; }
    function caja(x,a,b,w,h){ x.strokeStyle=LI; x.lineWidth=2; rr(x,a+1,b+1,w-2,h-2,14); x.stroke(); }
    function tit(x,t,a,y,w,s){ tx(x,t,a,y,cabe(t,w,27,fh,17),TI); if(s)tx(x,s,a,y+23,cabe(s,w,17,fb,12),GR); }
    function barra(x,v,a,y,w,h){ var t=v.reduce(function(s,z){return s+z[0];},0), p=a; if(!(t>0)){ x.fillStyle='#E3E7E1'; rr(x,a,y,w,h,8); x.fill(); return; } x.save(); rr(x,a,y,w,h,8); x.clip(); var e=v.map(function(z){return z[0]/t*100;}), f=e.map(Math.floor), fa=100-f.reduce(function(s,z){return s+z;},0); e.map(function(z,i){return [z-f[i],i];}).sort(function(a,b){return b[0]-a[0];}).slice(0,fa).forEach(function(z){f[z[1]]++;}); v.forEach(function(z,i){ var q=w*z[0]/t; x.fillStyle=OC[z[1]][0]; x.fillRect(p,y,q+0.5,h); var s=f[i]+'%'; var fz=q>mt(s,bo(18))+4?18:14; if(q>mt(s,bo(fz))+2)tx(x,s,p+q/2,y+h/2+fz/3,bo(fz),OC[z[1]][1],'center'); p+=q; }); x.restore(); }
    function pie(x,n){ var t='Datos guardados al cerrar '+o.a+', el '+o.fecha+(o.corr.length?', con '+o.corr.length+(o.corr.length===1?' corrección hecha':' correcciones hechas')+' después':'')+'.'; tx(x,t,M,H-14,cabe(t,AN-90,16,fb,11),GR); tx(x,n+' de '+PG.length,W-M,H-14,fb(16),GR,'right'); }
    /* Resumen */
    var x=nueva(), y=200, ce=o.L.filter(function(l){return l.cerr>0.001;}), rh=ce.length?41:46; cabG(x,'Labores de campo','Año '+o.a,'Zona Norte','Producciones Agrícolas CAVI');
    tit(x,'Realizado y por hacer',M,y+10,AN,'Hectáreas realizadas en '+o.a+' y lo que quedó por hacer el 31 de diciembre'); y+=48;
    x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); [['Labor',M+16,'left'],['Realizadas ha',520,'right'],['Por hacer ha',700,'right'],['Avance',W-M-16,'right']].forEach(function(c){ tx(x,c[0],c[1],y+29,bo(20),'#fff',c[2]); }); y+=44;
    o.L.forEach(function(l,i){ if(i%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,rh); } x.fillStyle=LI; x.fillRect(M,y+rh-2,AN,2); tx(x,l.n,M+16,y+30,cabe(l.n,330,21,bo,14),TI); tx(x,o.ha(l.real),520,y+32,fh(27),TI,'right'); tx(x,o.ha(l.pend),700,y+32,fh(27),TI,'right'); tx(x,l.real+l.pend>0?o.pf(l.real/(l.real+l.pend)*100):'—',W-M-16,y+30,bo(20),TI,'right'); y+=rh; });
    if(ce.length){ var tc='Además se cerraron sin realizar: '+ce.map(function(l){return l.n+' '+o.ha(l.cerr)+' ha';}).join(', ')+'.'; tx(x,tc,M,y+22,cabe(tc,AN,17,fb,11),GR); y+=24; }
    var lx=600; y+=46; no.forEach(function(n){ x.fillStyle=OC[n[2]][0]; rr(x,lx,y-18,20,20,5); x.fill(); tx(x,n[1],lx+27,y-2,fb(18),TI); lx+=n[1].length*9+48; }); tit(x,'¿Se hizo a tiempo?',M,y,AN,'Oportunidad de lo realizado en '+o.a+', en porcentaje de hectáreas'); y+=36;
    o.L.forEach(function(l){ var v=no.map(function(n){return [l.op[n[0]],n[2]];}), s=v.reduce(function(a,b){return a+b[0];},0); tx(x,l.n,M,y+27,cabe(l.n,245,20,bo,13),TI); if(l.sf>l.real/2){ var ts=o.ha(l.sf)+' de '+o.ha(l.real)+' ha no tienen fecha, así que no se sabe si fueron a tiempo.'; tx(x,ts,280,y+27,cabe(ts,W-M-280,18,fb,11),GR); } else if(s>0)barra(x,v,280,y+3,W-M-280,34); else tx(x,'Sin labores realizadas.',280,y+27,fb(18),GR); y+=44; });
    y+=44;
    tit(x,'Condición del suelo y oportunidad',M,y,AN,'Hectáreas realizadas. Oportuno reúne Ideal y Normal. El porcentaje es dentro de cada suelo.'); y+=40;
    x.fillStyle=AZ; rr(x,M,y,AN,40.5,[12,0]); x.fill(); [['Labor',M+16,'left'],['Friable oportuno',395,'right'],['Friable tardío',550,'right'],['Húmedo oportuno',722,'right'],['Húmedo tardío',W-M-12,'right']].forEach(function(c){ tx(x,c[0],c[1],y+27,bo(17),'#fff',c[2]); }); y+=40;
    LO.forEach(function(l){ x.fillStyle=LI; x.fillRect(M,y+40,AN,2); tx(x,l.n,M+16,y+27,cabe(l.n,200,18,bo,12),TI); [['FRIABLE|OPORTUNO',395],['FRIABLE|TARDIO',550],['HUMEDO|OPORTUNO',722],['HUMEDO|TARDIO',W-M-12]].forEach(function(c){ var s=c[0].split('|')[0], t=(l.q[s+'|OPORTUNO']||0)+(l.q[s+'|TARDIO']||0), v=l.q[c[0]]||0, z=o.ha(v)+(t>0?' ('+Math.round(v/t*100)+'%)':''); tx(x,z,c[1],y+27,cabe(z,145,18,fb,12),TI,'right'); }); y+=42; });
    /* Lo que pasa al año siguiente (él, 31-dic-2026): oportunidad de lo que quedó por hacer, por labor y por técnico, y la lista de suertes */
    var FI=[], ON=no.concat([['','Sin plazo','na']]), a1=o.a+1; o.L.forEach(function(l){ l.f.forEach(function(q){ if(q.pend>0)FI.push(Object.assign({},q,{t:l.t,op:q.po})); }); });
    function su(l,f){ return l.reduce(function(s,q){ return s+(f&&!f(q)?0:q.pend); },0); } function ko(t){ return ({Ideal:'IDEAL',Normal:'NORMAL','Tardío':'TARDIO'})[t]||''; }
    function nst(l){ return Object.keys(l.reduce(function(z,q){ z[q.l+'|'+q.s+'|'+q.c]=1; return z; },{})).length; }
    function cabT(x,y,C,h){ x.fillStyle=AZ; rr(x,M,y,AN,h+.5,[12,0]); x.fill(); C.forEach(function(c){ tx(x,c[0],c[1],y+h/2+6,bo(17),'#fff',c[2]); }); }
    function hoja2027(){ var x=nueva(), y=104, w=(AN-36)/4, td=FI.filter(function(q){return ko(q.op)==='TARDIO';}), T=su(FI); cabC(x,'Lo que pasa a '+a1,'Zona Norte');
      [['Suertes con labores por hacer',String(nst(FI)),''],['Labores por hacer',String(FI.length),''],['Por hacer, sumando labores',o.ha(T),'ha'],['Ya están tardías',o.ha(su(td)),'ha']].forEach(function(k,i){ var a=M+i*(w+12), u=k[2]?' '+k[2]:'', f; caja(x,a,y,w,96); tx(x,k[0],a+14,y+31,cabe(k[0],w-28,17,fb,11),GR); f=cabe(k[1]+u,w-28,38,fh,20); tx(x,k[1],a+14,y+76,f,TI); if(u)tx(x,u,a+14+mt(k[1],f),y+76,fb(17),TI); }); y+=136;
      tit(x,'¿Cómo está lo que falta?',M,y,AN,'Oportunidad al 31 de diciembre de '+o.a+', en porcentaje de hectáreas por hacer'); y+=36;
      barra(x,ON.map(function(n){return [su(FI,function(q){return ko(q.op)===n[0];}),n[2]];}),M,y,AN,42); y+=58;
      ON.forEach(function(n,i){ var a=M+i*(AN/4), t=n[1]+' '+o.ha(su(FI,function(q){return ko(q.op)===n[0];}))+' ha'; x.fillStyle=OC[n[2]][0]; rr(x,a,y,20,20,5); x.fill(); tx(x,t,a+28,y+16,cabe(t,AN/4-40,19,bo,12),TI); }); y+=62;
      tit(x,'Por labor',M,y,AN,'Hectáreas por hacer'); y+=38; var XC=[430,530,630,730,W-M-14], CC=['Ideal','Normal','Tardío','Sin plazo','Total ha'];
      cabT(x,y,[['Labor',M+16,'left'],['Labores',330,'right']].concat(CC.map(function(c,i){return [c,XC[i],'right'];})),42); y+=42;
      function fila(n,l,tt){ if(tt){ x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,44); } else { x.fillStyle=LI; x.fillRect(M,y+42,AN,2); } tx(x,n,M+16,y+28,cabe(n,226,19,bo,12),TI); tx(x,String(l.length),330,y+28,fb(19),TI,'right');
        ON.forEach(function(c,i){ var v=su(l,function(q){return ko(q.op)===c[0];}); tx(x,v>0?o.ha(v):'—',XC[i],y+28,fb(19,tt),TI,'right'); }); tx(x,o.ha(su(l)),XC[4],y+30,fh(25),TI,'right'); y+=44; }
      o.L.forEach(function(l){ fila(l.n,FI.filter(function(q){return q.t===l.t;})); }); fila('Total',FI,1); y+=54;
      var TC={}; o.L.forEach(function(l){ l.f.forEach(function(q){ var n=q.tec||'Sin técnico', z=TC[n]=TC[n]||{r:0,b:0,d:0,p:[]}; z.r+=q.real; if(q.real>0&&ko(q.op)){ z.d+=q.real; if(ko(q.op)!=='TARDIO')z.b+=q.real; } if(q.pend>0)z.p.push(q); }); });
      var K=Object.keys(TC).sort(function(a,b){return TC[b].r-TC[a].r;}), h=Math.min(44,(H-50-y-80)/Math.max(K.length,1));
      tit(x,'Por técnico',M,y,AN,'Oportuno reúne Ideal y Normal, de lo realizado que tiene fecha y plazo. Hectáreas sumando labores.'); y+=38;
      cabT(x,y,[['Técnico',M+16,'left'],['Realizadas '+o.a+' ha',415,'right'],['Oportuno',530,'right'],['Suertes que pasan',705,'right'],['Pasa a '+a1+' ha',W-M-14,'right']],42); y+=42;
      K.forEach(function(n){ var z=TC[n], b=y+h/2+6; x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2); tx(x,n,M+16,b,cabe(n,205,19,bo,12),TI); tx(x,o.ha(z.r),415,b,fb(19),TI,'right'); tx(x,z.d>0?Math.round(z.b/z.d*100)+'%':'—',530,b,fb(19),TI,'right'); tx(x,String(nst(z.p)),705,b,fb(19),TI,'right'); tx(x,o.ha(su(z.p)),W-M-14,b+2,fh(25),TI,'right'); y+=h; }); }
    function lista2027(){ var G={}, R, x, y, h, XL=[408,506,604,702,800], cw=90, TT=o.L.map(function(l){return l.t;}); FI.forEach(function(q){ var k=q.l+'|'+q.s+'|'+q.c, g=G[k]=G[k]||{l:q.l,s:q.s,tec:q.tec,tipo:q.tipo,c:q.c,v:{}}, c=g.v[q.t]=g.v[q.t]||{h:0,op:''}; c.h+=q.pend; if(!c.op||ko(q.op)==='TARDIO')c.op=ko(q.op); });
      R=Object.keys(G).map(function(k){return G[k];}).sort(function(a,b){return a.c-b.c||String(a.l).localeCompare(String(b.l),'es',{numeric:true});}); var mx=31, n1=Math.min(mx,R.length), i0=0; h=Math.min(38,(H-50-84-66-58-34)/n1);
      while(i0<R.length){ x=nueva(); cabC(x,'Suertes que pasan a '+a1,'Zona Norte'); y=124; tit(x,nst(FI)+(nst(FI)===1?' suerte':' suertes')+' · '+FI.length+(FI.length===1?' labor':' labores')+' por hacer',M,y,AN,'Hectáreas por hacer de cada labor. Color: oportunidad al 31 de diciembre. Primero la de más días.'); y+=36;
        x.fillStyle=AZ; rr(x,M,y,AN,58.5,[12,0]); x.fill(); [['Lote',M+12,'left'],['Técnico',104,'left'],['Corte o',314,'right'],['Días',358,'right']].forEach(function(c,i){ tx(x,c[0],c[1],y+(i===2?25:35),bo(16),'#fff',c[2]); }); tx(x,'siembra',314,y+45,bo(16),'#fff','right');
        [['1ra','roturación'],['2da','roturación'],['Fertiliz.','única o 1ra'],['2da','fertiliz.'],['Malezas','']].forEach(function(c,i){ tx(x,c[0],XL[i],y+(c[1]?25:35),bo(16),'#fff','center'); if(c[1])tx(x,c[1],XL[i],y+45,cabe(c[1],cw+4,16,bo,11),'#fff','center'); }); y+=58;
        R.slice(i0,i0+mx).forEach(function(g,j){ var b=y+h/2; if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h); } x.fillStyle=LI; x.fillRect(M,y+h-1.5,AN,1.5); tx(x,g.l,M+12,b+8,cabe(g.l,64,24,fh),TI); var nt=g.tec||'Sin técnico', L2=mt(nt,fb(13))>112?lineas(nt,fb(12.5),112):[nt]; if(L2.length<2)tx(x,nt,104,b+6,cabe(nt,112,16,fb,12.5),TI); else [L2[0],L2.slice(1).join(' ')].forEach(function(z,q){ tx(x,z,104,b-1+q*13,cabe(z,112,12.5,fb,11),TI); }); tx(x,o.dia(g.c),314,b+6,fb(16),TI,'right'); tx(x,String(o.fin-g.c),358,b+6,bo(17),TI,'right');
          TT.forEach(function(t,i){ var c=g.v[t]; if(c)pas(x,o.ha(c.h),XL[i]-40,b-Math.min(26,h-6)/2-1,80,Math.min(26,h-6),7,bo(16),({IDEAL:'ok',NORMAL:'warn',TARDIO:'bad'})[c.op]||'na'); }); y+=h; });
        i0+=mx; } x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,34); tx(x,'Total ha',M+12,y+23,bo(18),TI); TT.forEach(function(t,i){ tx(x,o.ha(su(FI,function(q){return q.t===t;})),XL[i],y+23,bo(17),TI,'center'); }); }
    if(FI.length){ hoja2027(); lista2027(); }
    /* Una hoja por labor */
    LO.forEach(function(l){ var x=nueva(), y=104, w=(AN-36)/4, im=l.fe?'Por tipo de fertilización':'Por implemento'; cabC(x,l.n+' · '+o.a,'Zona Norte');
      [['Realizadas',o.ha(l.real),'ha'],['Quedaron por hacer',o.ha(l.pend),'ha'],['Avance',l.real+l.pend>0?o.pf(l.real/(l.real+l.pend)*100):'—',''],['Promedio después del corte',l.dias?o.ha(Math.round(l.dias*10)/10).replace(/0$/,''):'—','días']].forEach(function(k,i){ var a=M+i*(w+12), f, u=k[2]?' '+k[2]:''; caja(x,a,y,w,96); tx(x,k[0],a+14,y+31,cabe(k[0],w-28,17,fb,11),GR); f=cabe(k[1]+u,w-28,38,fh,20); tx(x,k[1],a+14,y+76,f,TI); if(u)tx(x,u,a+14+mt(k[1],f),y+76,fb(17),TI); }); y+=130;
      tit(x,'¿Se hizo a tiempo?',M,y,AN); y+=16; barra(x,no.map(function(n){return [l.op[n[0]],n[2]];}),M,y,AN,42); y+=58;
      no.forEach(function(n,i){ var a=M+i*(AN/3), t=n[1]+' '+o.ha(l.op[n[0]])+' ha'; x.fillStyle=OC[n[2]][0]; rr(x,a,y,20,20,5); x.fill(); tx(x,t,a+28,y+16,cabe(t,AN/3-40,20,bo,12),TI); }); y+=54;
      /* cuadrante */
      tit(x,'Condición del suelo y oportunidad',M,y,AN,'Hectáreas realizadas. El anillo es el porcentaje dentro de cada condición de suelo.'); y+=40; var cw=(AN-90)/2, ch=94;
      ['Oportuno','Tardío'].forEach(function(t,i){ tx(x,t,M+90+cw*(i+.5),y+18,bo(19),TI,'center'); }); y+=28;
      [['FRIABLE','Friable'],['HUMEDO','Húmedo']].forEach(function(s){ var t=(l.q[s[0]+'|OPORTUNO']||0)+(l.q[s[0]+'|TARDIO']||0); tx(x,s[1],M,y+ch/2+6,bo(19),TI);
        ['OPORTUNO','TARDIO'].forEach(function(g,i){ var v=l.q[s[0]+'|'+g]||0, a=M+90+cw*i, cx=a+cw/2-82, cy=y+ch/2, p=t>0?v/t:0; x.strokeStyle=LI; x.lineWidth=1.5; x.strokeRect(a,y,cw,ch); x.lineWidth=11; x.strokeStyle='#E3E7E1'; x.beginPath(); x.arc(cx,cy,37,0,7); x.stroke(); if(p>0){ x.strokeStyle=OC[i?'bad':'ok'][0]; x.beginPath(); x.arc(cx,cy,37,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(p,.99999)); x.stroke(); } tx(x,t>0?Math.round(p*100)+'%':'—',cx,cy+8,fh(23),TI,'center'); tx(x,o.ha(v)+' ha',cx+56,cy+10,fh(29),TI); }); y+=ch; });
      if(l.ss>0.001)tx(x,o.ha(l.ss)+' ha realizadas no tienen dato de suelo.',M,y+26,fb(17),GR); y+=60;
      /* implementos y contratistas: si no caben, los menores se suman */
      var c2=(AN-28)/2, tope=7, hy=y; [[im,l.impl],['Por contratista',l.emp]].forEach(function(b,i){ var a=M+i*(c2+28), R=b[1], mx, z; if(R.length>tope){ var re=R.slice(tope-1); R=R.slice(0,tope-1).concat([['Otros '+re.length,re.reduce(function(s,q){return s+q[1];},0)]]); } tit(x,b[0],a,y,c2); mx=Math.max.apply(null,R.map(function(q){return q[1];}).concat([1])); z=y+14; if(!R.length)tx(x,'Sin labores realizadas.',a,z+22,fb(18),GR);
        R.forEach(function(q){ var v=o.ha(q[1]); tx(x,q[0],a,z+20,cabe(q[0],160,17,fb,11),TI); x.fillStyle='#E1E6DE'; rr(x,a+168,z+5,c2-168-92,20,5); x.fill(); var bw=Math.max(3,(c2-168-92)*q[1]/mx); x.fillStyle=VE; rr(x,a+168,z+5,bw,20,Math.min(5,bw/2)); x.fill(); tx(x,v,a+c2,z+21,bo(17),TI,'right'); z+=28; }); hy=Math.max(hy,z); }); y=hy+40;
      /* meses */
      tit(x,'Hectáreas realizadas por mes',M,y,AN); y+=20; var hh=H-44-y-26, mw=AN/12, mx=Math.max.apply(null,l.mes.concat([1])); l.mes.forEach(function(v,i){ var a=M+mw*i, h=(hh-26)*v/mx; if(v>0){ x.fillStyle=VE; x.fillRect(a+mw*.18,y+hh-h,mw*.64,h); var t=v<1?o.ha(v):Math.round(v).toLocaleString('es-CO'); tx(x,t,a+mw/2,y+hh-h-7,bo(17),TI,'center'); } x.fillStyle=LI; x.fillRect(a,y+hh,mw,2); tx(x,MS[i],a+mw/2,y+hh+21,fb(17),TI,'center'); }); });
    PG.forEach(function(c,i){ pie(c.getContext('2d'),i+1); }); return PG; }
  /* Resumen de labores para compartir (27-dic-2026). Propuesta: propuestas-informes/compartir.py
     o: {d:disponible hoy, q:técnico o '', fecha, ha, S:[{n,rot,l:[{lote,ste,sector,s2,m,emp,fe,dias,h,est,ap,o}]}]}. Un cuadro por labor. */
  function resumen(o){ var H=hoja(), PIE=52, put=H.put, bo=function(z){return fb(z,1);}, N=o.d?'Disponible hoy':'Resumen general', Q=o.q||'Zona Norte', su=function(l){return l.reduce(function(s,f){return s+f.h;},0);};
    function nueva(){ H.pg.push([]); H.y=0; put(84,function(x){ cabC(x,N+' · '+Q,o.fecha); }); }
    function esp(h){ return H.y+h>MAX-PIE; }
    /* la variedad doble se parte en la barra */
    function parte(t,f,w){ if(mt(t,f)<=w)return [t]; var p=String(t).split('/'), L=[]; p.forEach(function(z,i){ L=L.concat(lineas(z.trim()+(i<p.length-1?'/':''),f,w)); }); return L; }
    put(180,function(x){ cabG(x,'Labores · '+N,Q,o.fecha,(o.q?'Zona Norte · ':'')+'Producciones Agrícolas CAVI'); });
    put(92,function(x,y){ tx(x,o.d?N:'Resumen por labor',M,y+49,fh(36),TI); tx(x,o.d?'Lo que ya se puede hacer en campo':'Labores por hacer',M,y+76,fb(20),GR); });
    put(44,function(x,y){ x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); [['Labor',M+16,'left'],['Suertes',468,'right'],['Día máx.',580,'right'],['Promedio',716,'right'],['Área ha',856,'right']].forEach(function(c){ tx(x,c[0],c[1],y+29,bo(20),'#fff',c[2]); }); });
    o.S.forEach(function(b){ var L=lineas(b.n,bo(23),330), n=b.l.length, h=L.length>1?66:56; put(h,function(x,y){ var c=y+h/2; x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2); L.forEach(function(t,i){ tx(x,t,M+16,c+8+(i-(L.length-1)/2)*26,bo(23),TI); });
      tx(x,String(n),468,c+8,fb(23),TI,'right'); tx(x,n?String(Math.max.apply(null,b.l.map(function(f){return f.dias;}))):'—',580,c+8,fb(23),TI,'right'); tx(x,n?String(Math.round(b.l.reduce(function(s,f){return s+f.dias;},0)/n)):'—',716,c+8,fb(23),TI,'right'); tx(x,o.ha(su(b.l)),856,c+10,fh(29),TI,'right'); }); });
    put(56,function(x,y){ x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,56); tx(x,'Total',M+16,y+36,bo(23),TI); tx(x,o.ha(o.S.reduce(function(s,b){return s+su(b.l);},0)),856,y+38,fh(29),TI,'right'); });
    o.S.forEach(function(b){ if(!b.l.length)return; var der=b.l.length+(b.l.length===1?' suerte':' suertes')+' · '+o.ha(su(b.l))+' ha', FB=bo(b.rot?20:23), pa=b.rot?24:26;
      var F=b.l.map(function(f){ var B=b.rot?cabe(f.m,192,20,bo,17):FB, L=parte(f.m,B,192), n=L.length*pa+22+(f.emp?22:0); return {f:f,L:L,B:B,a:n,h:Math.max(80,n+18)}; });
      function titulo(c){ put(68,function(x,y){ var f=fh(28), w=AN-mt(der,f)-18, cw=c?mt('(continúa)',fh(21))+8:0, ft=cabe(b.n,w-cw,32,fh,18); tx(x,b.n,M,y+52,ft,TI); if(c)tx(x,'(continúa)',M+mt(b.n,ft)+8,y+52,fh(21),TI); tx(x,der,W-M,y+52,f,TI,'right'); });
        put(44,function(x,y){ x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); [['Lote',M+16,'left'],[o.q?'Sector y zona':'Sector y técnico',150,'left'],[b.rot?'Contratista':'Variedad',394,'left'],['Días',640,'right'],['Área ha',732,'right'],['Estado',802,'center']].forEach(function(z){ tx(x,z[0],z[1],y+29,bo(20),'#fff',z[2]); }); }); }
      if(esp(112+F[0].h+(F[1]?F[1].h:0)))nueva(); titulo();
      F.forEach(function(r,j){ if(esp(r.h)){ nueva(); titulo(true); } put(r.h,function(x,y){ var f=r.f, h=r.h, c=y+h/2-1, z, ar=o.ha(f.h), na=f.o.k==='na';
        if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h); } x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2); if(!na){ x.fillStyle=(OC[f.o.k]||OC.na)[0]; x.fillRect(M,y,7,h-2); }
        tx(x,f.lote,M+16,c+(f.ste?5:14),cabe(f.lote,98,40,fh),TI); if(f.ste)tx(x,f.ste,M+16,c+28,cabe(f.ste,98,19,fb),GR);
        doble(x,f.sector,f.s2,150,c-38,236,GR);
        z=c-r.a/2+pa*.76; r.L.forEach(function(t){ tx(x,t,394,z,r.B,TI); z+=pa; }); z-=3; tx(x,f.fe,394,z,cabe(f.fe,192,19,fb),GR); if(f.emp)tx(x,f.emp,394,z+22,cabe(f.emp,192,19,fb),GR);
        tx(x,String(f.dias),640,c+11,cabe(String(f.dias),50,31,fh),TI,'right'); tx(x,ar,732,c+11,cabe(ar,84,31,fh),TI,'right');
        if(na){ if(f.ap&&f.est!=='Pendiente'){ tx(x,f.est,802,c-2,cabe(f.est,124,20,bo),TI,'center'); tx(x,f.ap,802,c+21,cabe(f.ap,124,18,fb),TI,'center'); } else { z=f.ap||f.est; tx(x,z,802,c+7,cabe(z,122,20,bo),TI,'center'); } }
        else { pas(x,f.o.t,742,c-33,120,36,9,cabe(f.o.t,108,21,bo),f.o.k); z=f.ap&&f.est==='Pendiente'?f.ap:f.est; tx(x,z,802,c+24,cabe(z,124,18,fb),TI,'center'); } }); }); });
    var n=H.pg.length; return H.pg.map(function(P,i){ var cv=document.createElement('canvas'), alt=i===n-1?H.y+PIE+8:MAX; cv.width=Math.round(W*K); cv.height=Math.round(alt*K); var x=cv.getContext('2d'); x.scale(K,K); x.fillStyle='#fff'; x.fillRect(0,0,W,alt); P.forEach(function(f){f(x);});
      tx(x,'Días desde el corte (socas) o la siembra (plantillas). Fuente: app Labores de campo.',M,alt-20,fb(18),GR); if(n>1)tx(x,(i+1)+' de '+n,W-M,alt-20,fb(18,1),TI,'right'); return cv; }); }
  /* Labores terminadas (27-dic-2026). Propuesta: propuestas-labores/terminadas/informe.py
     o: {q:técnico o '', quien, fecha, ha, S:[{n,mal,l:[{lote,ste,sector,s2,va,im,sub,emp,eq,fe,su,h,o}]}]}. Devuelve {n, hoja(i,k)}: cada hoja se dibuja al pedirla, porque un año son muchas. */
  function terminadas(o){ var H=hoja(), PIE=52, put=H.put, bo=function(z){return fb(z,1);}, Q=o.q||'Zona Norte', su=function(l){return l.reduce(function(s,f){return s+f.h;},0);};
    function nueva(){ H.pg.push([]); H.y=0; put(84,function(x){ cabC(x,'Labores terminadas · '+Q,o.fecha); }); }
    function esp(h){ return H.y+h>MAX-PIE; }
    function parte(t,f,w){ if(!t||mt(t,f)<=w)return t?[t]:[]; var p=String(t).split('/'), L=[]; p.forEach(function(z,i){ L=L.concat(lineas(z.trim()+(i<p.length-1?'/':''),f,w)); }); return L; }
    put(180,function(x){ cabG(x,'Labores terminadas'+(o.quien?' · '+o.quien:''),Q,o.fecha,(o.q?'Zona Norte · ':'')+'Producciones Agrícolas CAVI'); });
    function tabla(tit,C,F){ var n=C.length, w=n>3?104:124, X=C.map(function(c,i){return 728-(n-1-i)*w;}), an=X[0]-w-M-22, T=F.reduce(function(a,s){return a.concat(s.l);},[]);
      function val(l,c){ var z=l.filter(c[1]); return z.length?o.ha(su(z)):'—'; }
      var L=F.map(function(s){return lineas(s.n,bo(23),an);}); if(esp(114+L.reduce(function(s,z){return s+(z.length>1?66:56);},56)))nueva();
      put(70,function(x,y){ tx(x,tit,M,y+54,fh(32),TI); });
      put(44,function(x,y){ x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); tx(x,'Hectáreas por labor',M+16,y+29,bo(20),'#fff'); C.forEach(function(c,i){ tx(x,c[0],X[i],y+29,bo(20),'#fff','right'); if(c[2]){ x.beginPath(); x.arc(X[i]-mt(c[0],bo(20))-14,y+22,6.5,0,7); x.fillStyle=OC[c[2]][0]; x.fill(); x.strokeStyle='#fff'; x.lineWidth=2; x.stroke(); } }); tx(x,'Total ha',856,y+29,bo(20),'#fff','right'); });
      function fila(L,l,t){ var h=L.length>1?66:56; put(h,function(x,y){ var c=y+h/2; x.fillStyle=t?'#E3EAF2':LI; if(t)x.fillRect(M,y,AN,h); else x.fillRect(M,y+h-2,AN,2); L.forEach(function(z,i){ tx(x,z,M+16,c+8+(i-(L.length-1)/2)*26,bo(23),TI); }); C.forEach(function(k,i){ var z=val(l,k); tx(x,z,X[i],c+8,cabe(z,w-10,23,fb),TI,'right'); }); tx(x,o.ha(su(l)),856,c+10,cabe(o.ha(su(l)),116,29,fh),TI,'right'); }); }
      F.forEach(function(s,i){ fila(L[i],s.l); }); if(F.length>1)fila(['Total'],T,1); }
    function es(k,v){ return function(f){ return (k==='o'?f.o.k:f.su)===v; }; }
    var TT=o.S.reduce(function(a,s){return a.concat(s.l);},[]), SS=o.S.filter(function(s){return !s.mal;}), op=[['Ideal',es('o','ok'),'ok'],['Normal',es('o','warn'),'warn'],['Tardío',es('o','bad'),'bad']]; if(TT.some(es('o','na')))op.push(['Sin dato',es('o','na')]);
    tabla('¿Se hizo a tiempo?',op,o.S);
    if(SS.length){ tabla('¿Cómo estaba el suelo?',[['Friable',es('s','Friable')],['Húmedo',es('s','Húmedo')],['Sin dato',es('s','')]],SS); put(38,function(x,y){ tx(x,'Son las mismas hectáreas de la tabla anterior, vistas por suelo'+(SS.length<o.S.length?', sin contar malezas':'')+'.',M,y+27,fb(20),GR); }); }
    /* cada celda es una lista de renglones [texto, tamaño, negrita, gris], centrada en la fila */
    function alto(B){ return B.reduce(function(s,b){return s+b[1]*1.2;},0); }
    function bloque(x,B,a,c,al){ var z=c-alto(B)/2; B.forEach(function(b){ if(b[4]){ var w=mt(b[0],fb(b[1])); tx(x,b[0],a,z+b[1]*.94,fb(b[1]),GR); tx(x,b[4],a+w,z+b[1]*.94,bo(b[1]),TI); } else tx(x,b[0],a,z+b[1]*.94,fb(b[1],b[2]),b[3]?GR:TI,al); z+=b[1]*1.2; }); }
    function neg(t,w){ var n=23; while(n>18&&(lineas(t,bo(n),w).length>2||t.split(' ').some(function(p){return mt(p,bo(n))>w;})))n--; return lineas(t,bo(n),w).map(function(z){return [z,n,1];}); }
    function gris(L){ return L.map(function(z){return [z,19,0,1];}); }
    o.S.forEach(function(b){ var der=(b.l.length===1?'1 labor':b.l.length+' labores')+' · '+o.ha(su(b.l))+' ha';
      var F=b.l.map(function(f){ var A=neg(f.sector,186).concat(gris(lineas(f.s2,fb(19),186)),gris(parte(f.va,fb(19),186))), I=neg(f.im,186).concat(f.sub?gris(lineas(f.sub,fb(19),186)):[]), D=[[f.fe,f.fe.length>9?18:23,1]];
        if(f.eq){ var p=f.emp+' · '; I=I.concat(mt(p,fb(19))+mt(f.eq,bo(19))<=186?[[p,19,0,1,f.eq]]:gris([f.emp]).concat([['',19,0,1,f.eq]])); } else if(f.emp)I=I.concat(gris(lineas(f.emp,fb(19),186)));
        if(!b.mal)D.push([f.su||'Suelo —',19,0,1]); return {f:f,A:A,I:I,D:D,h:Math.ceil(Math.max(92,alto(A)+18,alto(I)+18))+(f.pa?36:0)}; });
      function titulo(c){ put(68,function(x,y){ var f=fh(28), w=AN-mt(der,f)-18, cw=c?mt('(continúa)',fh(21))+8:0, ft=cabe(b.n,w-cw,32,fh,18); tx(x,b.n,M,y+52,ft,TI); if(c)tx(x,'(continúa)',M+mt(b.n,ft)+8,y+52,fh(21),TI); tx(x,der,W-M,y+52,f,TI,'right'); });
        put(44,function(x,y){ x.fillStyle=AZ; rr(x,M,y,AN,44.5,[12,0]); x.fill(); [['Lote',M+16,'left'],['Sector y variedad',146,'left'],['Implemento',341,'left'],['Terminada',540,'left'],['Área ha',750,'right']].forEach(function(z){ tx(x,z[0],z[1],y+29,bo(20),'#fff',z[2]); }); tx(x,'Oportunidad',812,y+28,bo(17),'#fff','center'); }); }
      if(esp(112+F[0].h+(F[1]?F[1].h:0)))nueva(); titulo();
      F.forEach(function(r,j){ if(esp(r.h)){ nueva(); titulo(true); } put(r.h,function(x,y){ var f=r.f, h=r.h, c=y+(h-(f.pa?36:0))/2-1, ar=o.ha(f.h), na=f.o.k==='na'; if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h); } x.fillStyle=LI; x.fillRect(M,y+h-2,AN,2); if(!na){ x.fillStyle=OC[f.o.k][0]; x.fillRect(M,y,7,h-2); }
        if(f.pa){ x.fillStyle='#E3EAF2'; rr(x,136,y+h-42,mt(f.pa,bo(20))+20,32,8); x.fill(); tx(x,f.pa,146,y+h-19,bo(20),'#17324D'); }
        tx(x,f.lote,M+16,c+(f.ste?5:14),cabe(f.lote,94,40,fh),TI); if(f.ste)tx(x,f.ste,M+16,c+28,cabe(f.ste,94,19,fb),GR); bloque(x,r.A,146,c); bloque(x,r.I,341,c); bloque(x,r.D,540,c); tx(x,ar,750,c+11,cabe(ar,92,31,fh),TI,'right');
        if(na)tx(x,'—',812,c+8,bo(20),TI,'center'); else pas(x,f.o.t,762,c-18,100,36,9,bo(20),f.o.k); }); }); });
    var n=H.pg.length; return {n:n,hoja:function(i,k){ k=k||K; var cv=document.createElement('canvas'), alt=i===n-1?H.y+PIE+8:MAX; cv.width=Math.round(W*k); cv.height=Math.round(alt*k); var x=cv.getContext('2d'); x.scale(k,k); x.fillStyle='#fff'; x.fillRect(0,0,W,alt); H.pg[i].forEach(function(f){f(x);});
      tx(x,'Oportunidad: Ideal, Normal o Tardío según los plazos. Fuente: app Labores de campo.',M,alt-20,fb(18),GR); if(n>1)tx(x,(i+1)+' de '+n,W-M,alt-20,fb(18,1),TI,'right'); return cv; }}; }
  return {terminadas:terminadas,resumen:resumen,pendientes:pendientes,ruta:ruta,mapa:mapa,anual:anual};
})();
