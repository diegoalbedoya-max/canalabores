/* Resumen APS · dibujo de los informes que se comparten: imagen para WhatsApp y PDF (26-dic-2026).
   Propuesta aprobada: propuestas-informes/aps.py
   APSINF.imagen(o) → un canvas (una sola tira); APSINF.hojas(o) → [canvas], hojas carta vertical de 1980×2563.
   Aquí solo se dibuja: los textos y las cifras llegan listos de infDatos() en aps.js. Las tablas conservan las columnas y el orden de siempre.
   Las ayudas salieron de inventario-app/informe.js; es copia propia: se cambia aquí. */
window.APSINF=(function(){
  var W=900, H=1165, M=28, AN=W-2*M, LIM=1106, FB='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', VE='#17522E', VC='#E7F0E6', VM='#DFEDDB', AC='#E3EAF2', VT='#1E6A2E', VP='#2F7D3B', RO='#B3261E', NA='#D99400', PZ='#6E8BA8';
  var me=document.createElement('canvas').getContext('2d');
  function fb(n,g){ return (g?'700 ':'400 ')+n+'px '+FB; } function bo(n){ return fb(n,1); } function fh(n){ return '700 '+n+'px '+FH; }
  function mt(t,f){ me.font=f; return me.measureText(t).width; }
  function tx(x,t,px,py,f,c,al){ x.font=f; x.fillStyle=c; x.textAlign=al||'left'; x.fillText(String(t),px,py); }
  /* baja la letra hasta que quepa; nunca corta el texto */
  function cabe(t,w,n,mk,mn){ while(n>(mn||8)&&mt(t,mk(n))>w)n-=0.5; return mk(n); }
  function rr(x,a,b,w,h,r){ var q=typeof r==='number'?[r,r]:r; x.beginPath(); x.moveTo(a+q[0],b); x.arcTo(a+w,b,a+w,b+h,q[0]); x.arcTo(a+w,b+h,a,b+h,q[1]); x.arcTo(a,b+h,a,b,q[1]); x.arcTo(a,b,a+w,b,q[0]); x.closePath(); }
  function caja(x,a,b,w,h,r,c){ x.fillStyle=c; rr(x,a,b,w,h,r); x.fill(); }
  /* Las cañas salen de los mismos dibujos de la app (dibujos.js); si no están, el informe sale sin ellas */
  function traza(x,n){ if(!n||!n.tagName)return; var t=n.tagName.toLowerCase(), g=function(a){ for(var e=n;e&&e.getAttribute;e=e.parentNode){ var v=e.getAttribute(a); if(v!==null)return v; } return null; }; x.save();
    (n.getAttribute('transform')||'').replace(/(translate|rotate|scale)\(([^)]*)\)/g,function(_,k,v){ v=v.trim().split(/[ ,]+/).map(Number); if(k==='translate')x.translate(v[0],v[1]||0); else if(k==='rotate')x.rotate(v[0]*Math.PI/180); else x.scale(v[0],v.length>1?v[1]:v[0]); });
    if(t==='use')traza(x,document.getElementById(n.getAttribute('href').slice(1)));
    else if(t==='path'){ var p=new Path2D(n.getAttribute('d')), f=g('fill'), s=g('stroke'); if(f!=='none'){ x.fillStyle=f||'#000'; x.fill(p); }
      if(s&&s!=='none'){ x.strokeStyle=s; x.lineWidth=+g('stroke-width')||1; x.setLineDash((g('stroke-dasharray')||'').split(/[ ,]+/).filter(Boolean).map(Number)); x.lineDashOffset=+g('stroke-dashoffset')||0; x.stroke(p); } }
    else [].forEach.call(n.children,function(c){traza(x,c);}); x.restore(); }
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('aps-d-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  var IC=['M16 21a6 6 0 1 1-12 0a6 6 0 1 1 12 0M11.5 21a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0M28.5 23.5a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0M6 15.5V6h9l3 8h9v6M16 21h5.5M23 14V8M6 6H4']; /* el tractor de la aplicación */

  /* put(alto, dibujo) va bajando; nueva() abre otra hoja con el encabezado corto */
  function lienzo(o){ var S={pg:[[]],Y:0};
    S.put=function(h,fn){ var y=S.Y; S.pg[S.pg.length-1].push(function(x){ fn(x,y); }); S.Y+=h; };
    S.nueva=function(t){ S.pg.push([]); S.Y=0; S.put(84,function(x){ fondo(x,84,8); var f=cabe(o.der,330,20,bo); tx(x,o.der,W-M,45,f,TI,'right'); tx(x,t,M,49,cabe(t,AN-30-mt(o.der,f),32,fh),TI); }); };
    return S; }
  function pie(x,o,y,pag){ var a=pag?mt(pag,bo(13.8))+14:0, g=mt(o.gen,cabe(o.gen,300,13.8,fb))+14; tx(x,o.pie[0],M,y,cabe(o.pie[0],AN-a,13.8,fb),GR); tx(x,o.pie[1],M,y+19,cabe(o.pie[1],AN-g,13.8,fb),GR); if(pag)tx(x,pag,W-M,y,bo(13.8),TI,'right'); tx(x,o.gen,W-M,y+19,cabe(o.gen,300,13.8,fb),GR,'right'); }
  function tira(S,o,K,alto){ return S.pg.map(function(P,i){ var h=alto||H, k=Math.min(K,Math.sqrt(16e6/(W*h))) /* tope de tamaño del iPhone */, cv=document.createElement('canvas'); cv.width=Math.round(W*k); cv.height=Math.round(h*k); var x=cv.getContext('2d'); x.scale(k,k); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,h+1);
      P.forEach(function(f){ f(x); }); pie(x,o,h-36,alto?'':'Página '+(i+1)+' de '+S.pg.length); return cv; }); }
  function cabeza(S,o){ S.put(180,function(x){ fondo(x,180,10); x.save(); x.beginPath(); x.rect(0,0,W,170); x.clip(); canas(x,556,172); x.restore();
      caja(x,M,43,84,84,20,'#17603A'); caja(x,M+3,46,78,78,17,VM); x.save(); x.translate(M+19,62); x.scale(46/32,46/32); x.strokeStyle='#17603A'; x.lineWidth=2.2; x.lineCap=x.lineJoin='round'; IC.forEach(function(d){ x.stroke(new Path2D(d)); }); x.restore();
      tx(x,o.sobre||'Adecuación, preparación y siembra',132,39,bo(21),'#17603A'); tx(x,o.titulo,132,91,cabe(o.titulo,430,50,fh),TI); var n=20; while(n>12&&mt(o.neg,bo(n))+mt(o.gris,fb(n))>437)n-=0.5; tx(x,o.neg,132,120,bo(n),TI); tx(x,o.gris,132+mt(o.neg,bo(n)),120,fb(n),GR); tx(x,o.l3||'Producciones Agrícolas CAVI',132,145,fb(20),GR); }); }
  function titulo(S,t,s,c,m){ S.put(m+44,function(x,y){ y+=m; tx(x,t,M,y+27,fh(30),c); tx(x,s,W-M,y+27,cabe(s,AN-mt(t,fh(30))-16,18.5,fb),GR,'right'); }); }

  /* cuadros, barra de composición, comparación con el año anterior y tabla por zona */
  function resumen(S,o){
    S.put(137,function(x,y){ y+=16; var w=(AN-24)/3; o.cuadros.forEach(function(c,i){ var q=M+i*(w+12), z=[[AZ,'#fff','#fff'],[VC,VE,TI],['#FAEFD6','#7A4B00',TI]][i], u=mt(' ha',fh(25)), f=cabe(c[1],w-24-u,46,fh), a=mt(c[1],f), l=q+(w-a-u)/2; caja(x,q,y,w,121,16,z[0]); tx(x,c[0],q+w/2,y+28,bo(20),z[1],'center'); tx(x,c[1],l,y+77,f,z[1]); tx(x,' ha',l+a,y+77,fh(25),z[1]); tx(x,c[2],q+w/2,y+103,cabe(c[2],w-16,18.5,fb),z[2],'center'); }); });
    S.put(94,function(x,y){ y+=16; var co=[VP,NA,PZ], P=o.comp.map(function(c,i){return {v:c.v,c:co[i]};}).filter(function(c){return c.v>0;}), T=P.reduce(function(a,c){return a+c.v;},0), q=M, u=AN-3*(P.length-1);
      x.save(); rr(x,M,y,AN,22,6); x.clip(); if(!P.length){ x.fillStyle='#EEF1EC'; x.fillRect(M,y,AN,22); } P.forEach(function(c){ var w=c.v/T*u; x.fillStyle=c.c; x.fillRect(q,y,w,22); q+=w+3; }); x.restore();
      var L=o.comp.map(function(c){return 23+Math.max(mt(c.n,fb(18.5)),mt(c.p,bo(20))+mt(c.t,fb(18.5)));}), g=(AN-L[0]-L[1]-L[2])/2; q=M; o.comp.forEach(function(c,i){ caja(x,q,y+35,16,16,4,co[i]); tx(x,c.n,q+23,y+49,fb(18.5),TI); tx(x,c.p,q+23,y+73,bo(20),TI); tx(x,c.t,q+23+mt(c.p,bo(20)),y+73,fb(18.5),TI); q+=L[i]+g; }); });
    if(o.cmp)S.put(32,function(x,y){ var n=19; while(n>11&&mt(o.cmp.t+o.cmp.d,bo(n))>AN)n-=0.5; tx(x,o.cmp.t,M,y+25,bo(n),TI); tx(x,o.cmp.d,M+mt(o.cmp.t,bo(n)),y+25,bo(n),o.cmp.mas?VT:RO); });
    titulo(S,'Resumen por zona',o.suertes+' · hectáreas',TI,22);
    var cb=[['Sembrada'],['Surcada sin','sembrar'],['Preparación y','nivelación'],['En','proceso'],['Total','APS']], cl=['#7CC48A','#F0B84A','#A9C1D8'], X=[276,394,518,656], P=[394,518,656,760,858];
    S.put(56,function(x,y){ caja(x,M,y,AN,56,[12,0],AZ); tx(x,'Zona',M+14,y+30,bo(17),'#fff'); cb.forEach(function(l,i){ if(cl[i]){ x.fillStyle=cl[i]; x.fillRect(X[i],y+51,X[i+1]-X[i],5); } l.forEach(function(t,j){ tx(x,t,P[i],y+(l.length>1?22+j*18:30),bo(17),'#fff','right'); }); }); });
    o.zonas.forEach(function(z,k){ var ul=k===o.zonas.length-1; S.put(56,function(x,y){ if(ul)caja(x,M,y,AN,56,[0,12],AC); else { x.fillStyle=LI; x.fillRect(M,y+54.5,AN,1.5); } tx(x,z.n,M+14,y+25,bo(23),TI); tx(x,z.s,M+14,y+47,cabe(z.s,232,16.5,fb),GR);
      z.v.forEach(function(v,i){ var w=i<4?(i?P[i]-P[i-1]:118)-8:96; tx(x,v,P[i],y+36,cabe(v,w,i===4?23:22,ul||i===4?bo:fb),TI,'right'); }); }); }); }

  /* siembra por mes: una barra, o dos si hay año anterior */
  function meses(S,o){ var m=o.meses; titulo(S,'Avance de siembra '+m.anio,'hectáreas sembradas en cada mes, según la fecha de siembra · total '+m.tot+' ha',TI,22);
    S.put(LIM-S.Y,function(x,y){ var ley=m.ant?30:0, B=Math.min(y+260,LIM-36-ley), A=B-y-34, sw=AN/12, mx=1; m.act.concat(m.ant||[]).forEach(function(v){ if(v>mx)mx=v; }); x.fillStyle='#8C988F'; x.fillRect(M,B-1,AN,2);
      m.nom.forEach(function(t,i){ var c=M+(i+0.5)*sw, va=m.act[i]||0, vp=m.ant?m.ant[i]||0:0, w=m.ant?24:44, q=m.ant?c+1.5:c-22, h; if(vp>0){ h=vp/mx*A; caja(x,c-1.5-w,B-h,w,h,[Math.min(4,h/2),0],'#B7C0BA'); if(m.txtAnt)tx(x,m.txtAnt[i],va>0?c-3:c-1.5-w/2,B-h-8,bo(17),'#5B6760',va>0?'right':'center'); }
        if(va>0){ h=va/mx*A; caja(x,q,B-h,w,h,[Math.min(4,h/2),0],VP); tx(x,m.txt[i],vp>0?c+3:q+w/2,B-h-8,bo(m.ant?17:19),TI,vp>0?'left':'center'); } tx(x,t,c,B+25,fb(19,i<m.n),i<m.n?TI:'#8C988F','center'); });
      if(ley){ var q=M; [[VP,String(m.anio)],['#B7C0BA',(m.anio-1)+' (mismo mes)']].forEach(function(l){ caja(x,q,B+43,16,16,4,l[0]); tx(x,l[1],q+23,B+57,fb(17),TI); q+=50+mt(l[1],fb(17)); }); } }); }

  /* columnas: [título, ancho (0 = lo que sobre), alineación, clave] */
  var COL={
    pr:{n:18.5,e:17,p:12,g:11,h:36,hc:36,lo:24,dl:[70,28,20],c:[['Lote',58,'l','lote'],['Suerte Ing.',92,'l','suerte'],['Sector',152,'l','sector'],['Área (ha)',74,'r','area'],['Labor actual',0,'l','labor'],['Fecha corte',88,'c','fc'],['Días lucro',80,'c','dias']]},
    s2:{n:17,e:15.5,p:9,g:8,h:33,hc:36,lo:21,c:[['Lote',49,'l','lote'],['Suerte Ing.',82,'l','suerte'],['Sector',0,'l','sector'],['Área',47,'r','area'],['Siembra',72,'r','fs']]},
    pd:{n:17,e:15,p:9,g:10,h:0,hc:30,lo:20.5,dl:[64,20,17],c:[['#',18,'r','i'],['Lote',50,'l','lote'],['Suerte Ing.',88,'l','suerte'],['Sector',160,'l','sector'],['Área (ha)',68,'r','area'],['Labor actual',0,'l','labor'],['Fecha corte',80,'c','fcL'],['Días lucro',72,'c','dias']]},
    se:{n:17,e:15.5,p:12,g:10,h:0,hc:30,lo:20.5,c:[['#',20,'r','i'],['Lote',80,'l','lote'],['Suerte Ing.',140,'l','suerte'],['Sector',0,'l','sector'],['Área (ha)',90,'r','area'],['Fecha de siembra',170,'c','fsL']]}};
  function cols(T,x0,w){ var fijo=T.c.reduce(function(a,c){return a+c[1];},0), li=w-2*T.p-T.g*(T.c.length-1)-fijo, q=x0+T.p; return T.c.map(function(c){ var a=c[1]||li, r={t:c[0],a:c[2],k:c[3],x:q,w:a}; if(c[3]==='labor'){ r.x+=12; r.w-=12; } q+=a+T.g; r.px=r.a==='r'?r.x+r.w:r.a==='c'?r.x+r.w/2:r.x; r.al={l:'left',r:'right',c:'center'}[r.a]; return r; }); }
  function cabT(x,y,T,x0,w,c){ caja(x,x0,y,w,T.hc,[12,0],c); cols(T,x0,w).forEach(function(k){ tx(x,k.t,k.px,y+T.hc/2+5.5,cabe(k.t,k.w+(k.k==='i'?4:6),T.e,bo),'#fff',k.al); }); }
  function filaT(x,y,h,T,x0,w,f){ x.fillStyle='#E6EBE3'; x.fillRect(x0,y+h-1.5,w,1.5); var n=T.n, b=y+h/2+n*0.33;
    cols(T,x0,w).forEach(function(k){ var v=f[k.k]; if(v==null||v==='')return;
      if(k.k==='lote')tx(x,v,k.px,y+h/2+T.lo*0.34,cabe(v,k.w+3,T.lo,fh),TI);
      else if(k.k==='dias'){ var d=T.dl; if(f.color)caja(x,k.px-d[0]/2,y+(h-1.5-d[1])/2,d[0],d[1],7,f.color); tx(x,v,k.px,y+h/2+d[2]*0.33,cabe(v,d[0]-8,d[2],bo),TI,'center'); }
      else if(k.k==='labor'){ var L=T.h&&f.laborC?[f.laborC]:[].concat(v), fu=f.res?bo:fb, m=L.length>1?n-1.5:n, F=L.map(function(t){return cabe(t,k.w-(f.res?6:0),m,fu);}), an=Math.max.apply(null,L.map(function(t,i){return mt(t,F[i]);})), a2=L.length>1?h-5:Math.min(h-4,n+9);
        if(f.res)caja(x,k.x-8,y+(h-1.5-a2)/2,an+16,a2,7,'#FAEFD6'); L.forEach(function(t,i){ tx(x,t,k.x,L.length>1?y+h/2-3+i*(m+2):b,F[i],f.res?'#6B4700':TI); }); }
      else tx(x,v,k.px,b,cabe(v,k.w+(k.a==='l'?3:4),n,fb),k.k==='i'?GR:TI,k.al); }); }
  function altoF(f,rh){ return f.labor&&f.labor.length>1&&typeof f.labor!=='string'?Math.max(rh,38):rh; }
  function vacia(S,t){ S.put(40,function(x,y){ tx(x,t,M+12,y+27,fb(18.5),GR); }); }

  /* imagen: una sola tira */
  function imagen(o){ var S=lienzo(o); cabeza(S,o); resumen(S,o);
    o.sec.forEach(function(s){ titulo(S,s.pro.t,s.pro.s,TI,22); S.put(36,function(x,y){ cabT(x,y,COL.pr,M,AN,AZ); }); if(!s.pro.f.length)vacia(S,'Sin suertes en proceso'); s.pro.f.forEach(function(f){ S.put(36,function(x,y){ filaT(x,y,36,COL.pr,M,AN,f); }); });
      titulo(S,s.sem.t,s.sem.s,VT,22); var F=s.sem.f, k=Math.ceil(F.length/2), w=(AN-16)/2; if(!F.length){ vacia(S,'Ninguna'); return; }
      /* dos columnas: se lee la izquierda completa y luego la derecha */
      S.put(36,function(x,y){ cabT(x,y,COL.s2,M,w,VT); if(F.length>1)cabT(x,y,COL.s2,M+w+16,w,VT); });
      for(var i=0;i<k;i++)(function(a,b){ S.put(33,function(x,y){ filaT(x,y,33,COL.s2,M,w,a); if(b)filaT(x,y,33,COL.s2,M+w+16,w,b); }); })(F[i],F[i+k]); });
    return tira(S,o,2,S.Y+66)[0]; }

  /* PDF: hoja 1 con el resumen y la siembra por mes; luego una hoja por zona (o las dos juntas si caben). Si no cabe, sigue en otra con los títulos repetidos */
  function hojas(o){ var S=lienzo(o), MN=22; cabeza(S,o); resumen(S,o); meses(S,o);
    function fijo(s,m){ return 2*(m+44)+2*30+(s.pro.f.length?30:40)+(s.sem.f.length?30:40)+s.pro.f.reduce(function(a,f){return a+altoF(f,0);},0); } function nf(s){ return s.sem.f.length+s.pro.f.filter(function(f){return !altoF(f,0);}).length; }
    var F=o.sec.reduce(function(a,s){return a+fijo(s,22);},0), N=o.sec.reduce(function(a,s){return a+nf(s);},0), jun=o.sec.length>1&&(LIM-84-F)/Math.max(N,1)>=26, rj=Math.min(34,(LIM-84-F)/Math.max(N,1));
    if(jun)S.nueva(o.titulo+' · detalle por zona');
    o.sec.forEach(function(s){ var ho=o.titulo+' · '+s.z; if(!jun)S.nueva(ho); var m=22, rh=rj; if(!jun){ rh=(LIM-84-fijo(s,22))/Math.max(nf(s),1); if(rh<24){ m=14; rh=(LIM-84-fijo(s,14))/Math.max(nf(s),1); } if(rh<MN){ m=22; rh=26; } rh=Math.min(34,rh); }
      [[s.pro,COL.pd,AZ,TI,AC,'Sin suertes en proceso'],[s.sem,COL.se,VT,VT,'#DDEEDB','Ninguna']].forEach(function(t){ var q=t[0], T=t[1], f=q.f, n=f.length; function cab(){ S.put(T.hc,function(x,y){ cabT(x,y,T,M,AN,t[2]); }); }
        if(S.Y+m+44+T.hc+Math.min(n,3)*rh+30>LIM+0.5)S.nueva(ho); titulo(S,q.t,q.s,t[3],m); cab(); if(!n){ vacia(S,t[5]); return; }
        f.forEach(function(r,i){ var h=altoF(r,rh), sig=i===n-2?altoF(f[n-1],rh)+30:i===n-1?30:0; if(S.Y+h+sig>LIM+0.5&&i){ S.nueva(ho); titulo(S,q.t+' (continuación)',q.s,t[3],m); cab(); } S.put(h,function(x,y){ filaT(x,y,h,T,M,AN,r); }); });
        S.put(30,function(x,y){ x.fillStyle=t[4]; x.fillRect(M,y,AN,30); tx(x,q.tot[0],M+14,y+21,bo(18),TI); tx(x,q.tot[1],M+40+mt(q.tot[0],bo(18)),y+21,bo(18),TI); }); }); });
    return tira(S,o,2.2); }
  /* pide las letras desde que abre la aplicación, para que estén listas al dibujar */
  if(document.fonts&&document.fonts.load)['700 30px "Barlow Semi Condensed"','20px "Atkinson Hyperlegible"','700 20px "Atkinson Hyperlegible"'].forEach(function(f){ document.fonts.load(f).catch(function(){}); });
  /* ---- Imagen del mapa (él, 26-dic-2026): hoja carta con encabezado, un cuadro por color, el mapa y la nota. Propuesta: propuestas-informes/mapas.py ----
     o: {n, neg, gris, l3, filas:[[{c:[colores],n,v,u,p}]], raya:{t} o nada, nota, gen:[fecha,quien], mapa:fn(ancho,alto,k)} */
  function mapa(o){ var K=2.2, H=1165, cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(H*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,H+1);
    function ren(t,w,f){ var L=[], l=''; t.split(' ').forEach(function(p){ var z=l?l+' '+p:p; if(l&&mt(z,f)>w){ L.push(l); l=p; } else l=z; }); if(l)L.push(l); return L; }
    cabeza({put:function(a,fn){fn(x,0);}},{sobre:'Resumen APS',titulo:o.n,neg:o.neg,gris:o.gris,l3:o.l3});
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
  return {imagen:imagen,hojas:hojas,mapa:mapa};
})();
