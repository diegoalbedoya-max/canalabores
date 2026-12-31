/* Inventario · dibujo de los informes que se comparten: Suertes, Semilleros, Cosechas preliminares y Resumen, imagen y PDF (26-dic-2026).
   Propuestas aprobadas: propuestas-informes/inventario.py e inventario2.py
   INVINF.suertes(o) (también Semilleros y Bioestimular, con o.sem y o.tit), INVINF.cosechas(o) e INVINF.resumen(o) → [canvas], hojas carta horizontal de 2200×1700. Aquí solo se dibuja:
   los textos y las cifras llegan listos de infSuertes(), infCosechas() e infResumen() en inventario.js.
   Las tablas conservan las columnas y el orden de siempre. Las ayudas salieron de madurantes-app/informe.js; es copia propia: se cambia aquí. */
window.INVINF=(function(){
  var W=1400, H=1082, K=2200/1400, M=28, AN=W-2*M, LIM=1016, FB='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', VE='#17522E', VC='#E7F0E6', VM='#DFEDDB', AC='#E3EAF2', RO='#B3261E', CS='#DCEFDD', VP='#2F7D3B', VT='#1E6A2E';
  var PL={r:[AC,AZ],t:['#DDF1EA','#085041'],o:['#EEEDE6','#444441']};
  var me=document.createElement('canvas').getContext('2d');
  function fb(n,g){ return (g?'700 ':'400 ')+n+'px '+FB; } function bo(n){ return fb(n,1); } function fh(n){ return '700 '+n+'px '+FH; }
  function mt(t,f){ me.font=f; return me.measureText(t).width; }
  function tx(x,t,px,py,f,c,al){ x.font=f; x.fillStyle=c; x.textAlign=al||'left'; x.fillText(String(t),px,py); }
  /* baja la letra hasta que quepa; nunca corta el texto */
  function cabe(t,w,n,mk,mn){ while(n>(mn||9)&&mt(t,mk(n))>w)n-=0.5; return mk(n); }
  function rr(x,a,b,w,h,r){ var q=typeof r==='number'?[r,r]:r; x.beginPath(); x.moveTo(a+q[0],b); x.arcTo(a+w,b,a+w,b+h,q[0]); x.arcTo(a+w,b+h,a,b+h,q[1]); x.arcTo(a,b+h,a,b,q[1]); x.arcTo(a,b,a+w,b,q[0]); x.closePath(); }
  function caja(x,a,b,w,h,r,c){ x.fillStyle=c; rr(x,a,b,w,h,r); x.fill(); }
  function linea(x,y){ x.fillStyle=LI; x.fillRect(M,y,AN,1.5); }
  /* Las cañas salen de los mismos dibujos de la app (dibujos.js); si no están, el informe sale sin ellas */
  function traza(x,n){ if(!n||!n.tagName)return; var t=n.tagName.toLowerCase(), g=function(a){ for(var e=n;e&&e.getAttribute;e=e.parentNode){ var v=e.getAttribute(a); if(v!==null)return v; } return null; }; x.save();
    (n.getAttribute('transform')||'').replace(/(translate|rotate|scale)\(([^)]*)\)/g,function(_,k,v){ v=v.trim().split(/[ ,]+/).map(Number); if(k==='translate')x.translate(v[0],v[1]||0); else if(k==='rotate')x.rotate(v[0]*Math.PI/180); else x.scale(v[0],v.length>1?v[1]:v[0]); });
    if(t==='use')traza(x,document.getElementById(n.getAttribute('href').slice(1)));
    else if(t==='path'){ var p=new Path2D(n.getAttribute('d')), f=g('fill'), s=g('stroke'); if(f!=='none'){ x.fillStyle=f||'#000'; x.fill(p); }
      if(s&&s!=='none'){ x.strokeStyle=s; x.lineWidth=+g('stroke-width')||1; x.setLineDash((g('stroke-dasharray')||'').split(/[ ,]+/).filter(Boolean).map(Number)); x.lineDashOffset=+g('stroke-dashoffset')||0; x.stroke(p); } }
    else [].forEach.call(n.children,function(c){traza(x,c);}); x.restore(); }
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('inv-d-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  function titulo(t){ return t.split('|'); }
  /* variedades dobles o triples en dos renglones, partidas por la barra */
  function dobles(v){ var p=String(v).split('/'); if(p.length<2)return [String(v)]; var c=Math.ceil(p.length/2); return [p.slice(0,c).join('/')+'/',p.slice(c).join('/')]; }
  /* Ancho de cada columna según lo que trae. Si no cabe: primero baja la letra, luego parte las variedades dobles y sigue bajando */
  function columnas(cols,filas,n0,alto,tot){
    function prueba(n,dos){ var pd=n>=15?5:3.5, C=cols.map(function(c,j){ var w=0;
        filas.forEach(function(r){ var v=r.v[j], z; if(v===''||v==null)return;
          if(c.k==='lote')z=mt(v,fh(n*1.34)); else if(c.k==='planta')z=mt(v,bo(n-1.3))+20; else if(c.k==='edad')z=mt(v,bo(n))+22; else if(c.k==='var'&&dos){ var d=dobles(v); z=d.length>1?Math.max(mt(d[0],fb(n-2.5)),mt(d[1],fb(n-2.5))):mt(v,fb(n)); } else z=mt(v,c.k==='neg'||c.k==='dif'?bo(n):fb(n));
          if(c.k==='var'&&r.mz)z+=MZ;
          w=Math.max(w,z); });
        if(tot&&tot[j])w=Math.max(w,mt(tot[j],bo(n))); titulo(c.t).forEach(function(l){ w=Math.max(w,mt(l,bo(n-1.2))); });
        return {c:c,pi:j?(c.a==='l'&&cols[j-1].a==='r'?pd+7:pd):14,pd:j===cols.length-1?8:pd,w0:w}; });
      C.forEach(function(c){ c.w=c.w0+c.pi+c.pd; }); return {n:n,C:C,s:C.reduce(function(a,c){return a+c.w;},0),dos:dos}; }
    var T, n; for(n=n0;n>=14&&!T;n-=0.4){ T=prueba(n); if(T.s>AN)T=null; } for(n=n0;n>=9&&!T;n-=0.4){ T=prueba(n,1); if(T.s>AN)T=null; } if(!T)T=prueba(9,1);
    T.h=T.dos&&filas.some(function(r){return cols.some(function(c,j){return c.k==='var'&&dobles(r.v[j]).length>1;});})?Math.max(alto,34):alto;
    var e=(AN-T.s)/T.C.length, q=M; T.C.forEach(function(c){ if(e<0)c.w*=AN/T.s; else c.w+=e; c.x=q; q+=c.w; }); return T; }
  var MZ=66; /* ancho de la etiqueta «mezcla» con su espacio */
  function lado(c){ var a=c.c.a; return a==='r'?[c.x+c.w-c.pd,'right']:a==='c'?[c.x+c.w/2,'center']:[c.x+c.pi,'left']; }
  function cabTabla(x,y,T){ caja(x,M,y,AN,44,[12,0],AZ); T.C.forEach(function(c){ var q=lado(c), l=titulo(c.c.t); l.forEach(function(t,i){ tx(x,t,q[0],y+(l.length>1?19+i*16:27),cabe(t,c.w-c.pi-c.pd+3,T.n-1.2,bo),'#fff',q[1]); }); }); }
  function signo(d){ return d<0?RO:d>0?VT:TI; }
  function filaTabla(x,y,T,r){ var h=T.h, n=T.n, b=y+h/2+n*0.35; if(r.cs){ x.fillStyle=CS; x.fillRect(M,y,AN,h); } linea(x,y+h-1.5);
    T.C.forEach(function(c,j){ var v=r.v[j], k=c.c.k, q=lado(c), w=c.w-c.pi-c.pd+1, co=r.ed&&r.ed[j]?'#8A5A00':TI, d; if(v===''||v==null)return;
      if(k==='var'&&r.mz){ d=T.dos?dobles(v):[v]; w-=MZ; var lm=d.length>1?Math.max(mt(d[0],cabe(d[0],w,n-2.5,fb)),mt(d[1],cabe(d[1],w,n-2.5,fb))):mt(v,cabe(v,w,n,fb)); caja(x,q[0]+lm+8,y+h/2-10.5,MZ-8,21,9,'#F6E8C9'); tx(x,'mezcla',q[0]+lm+8+(MZ-8)/2,y+h/2+4.5,bo(14),'#6B4700','center'); }
      if(k==='lote')tx(x,v,q[0],y+h/2+n*0.47,cabe(v,w,n*1.34,fh),co);
      else if(k==='planta'){ d=PL[r.pl]||PL.o; var f=cabe(v,w-18,n-1.3,bo), a=mt(v,f)+20; caja(x,q[0],y+h/2-12.5,a,24,12,d[0]); tx(x,v,q[0]+a/2,b-0.5,f,d[1],'center'); }
      else if(k==='edad'){ a=Math.min(62,c.w-4); caja(x,q[0]-a/2,y+h/2-12.5,a,24,7,r.cs?'#fff':r.ren?'#EEF1EC':VC); tx(x,v,q[0],b,cabe(v,a-6,n,bo),r.ren?GR:VE,'center'); }
      else if(k==='var'&&T.dos&&(d=dobles(v)).length>1)d.forEach(function(t,i){ tx(x,t,q[0],y+h/2-2.5+i*(n-0.5),cabe(t,w,n-2.5,fb),co); });
      else tx(x,v,q[0],b,cabe(v,w,n,k==='neg'||k==='dif'?bo:fb),k==='dif'?signo(r.dif):co,q[1]); }); }
  /* páginas: put(alto, dibujo) va bajando; nueva() abre otra hoja con el encabezado corto */
  function hojas(o,corto,der){ var S={pg:[[]],Y:0};
    S.put=function(h,fn){ var y=S.Y; S.pg[S.pg.length-1].push(function(x){ fn(x,y); }); S.Y+=h; };
    S.cabe=function(h){ return S.Y+h<=LIM; };
    S.nueva=function(){ S.pg.push([]); S.Y=0; S.put(80,function(x){ fondo(x,66,8); var f=cabe(der,560,20,bo); tx(x,der,W-M,36,f,TI,'right'); tx(x,corto,M,40,cabe(corto,AN-30-mt(der,f),30,fh),TI); }); };
    S.fin=function(){ return S.pg.map(function(P,i){ var cv=document.createElement('canvas'); cv.width=2200; cv.height=1700; var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,H+1); P.forEach(function(f){ f(x); });
      var y=1045; if(o.verde){ caja(x,M,y-13,15,15,4,'#CFE8D2'); tx(x,o.pie[0],M+20,y,fb(14.5),GR); } else tx(x,o.pie[0],M,y,cabe(o.pie[0],AN-190,14.5,fb),GR); tx(x,o.pie[1],M,y+21,fb(14.5),GR);
      tx(x,'Página '+(i+1)+' de '+S.pg.length,W-M,y,bo(14.5),TI,'right'); tx(x,'Generado '+o.gen,W-M,y+21,fb(14.5),GR,'right'); return cv; }); };
    return S; }
  /* encabezado grande: título, renglón en negrita + gris, y empresa */
  function cabeza(S,ico,h1,neg,gris,emp){ S.put(144,function(x){ fondo(x,144,8); canas(x,1056,138); caja(x,M,26,84,84,20,'#17603A'); caja(x,M+3,29,78,78,17,VM); x.save(); x.translate(M+17,43); x.scale(50/24,50/24); x.strokeStyle='#17603A'; x.lineWidth=1.8; x.lineCap=x.lineJoin='round'; ico.forEach(function(d){ x.stroke(new Path2D(d)); }); x.restore();
      tx(x,'Inventario de suertes',132,28,bo(23),'#17603A'); tx(x,h1,132,73,cabe(h1,900,42,fh),TI); var n=20; while(n>11&&mt(neg,bo(n))+mt(gris,fb(n))>905)n-=0.5; tx(x,neg,132,100,bo(n),TI); tx(x,gris,132+mt(neg,bo(n)),100,fb(n),GR); tx(x,emp,132,123,cabe(emp,905,20,fb),GR); }); }
  function cuadros(S,L,alto){ S.put(alto+12,function(x,y){ y+=12; var w=(AN-12*(L.length-1))/L.length; L.forEach(function(c,i){ var q=M+i*(w+12), f=cabe(c[0],w-20-(c[1]?mt(' '+c[1],fh(24)):0),38,fh,14), a=mt(c[0],f), b=c[1]?mt(' '+c[1],fh(24)):0, z=q+(w-a-b)/2, co=c[4]===undefined?VE:signo(c[4]);
      caja(x,q,y,w,alto,16,VC); tx(x,c[0],z,y+38,f,co); if(c[1])tx(x,' '+c[1],z+a,y+38,fh(24),co); tx(x,c[2],q+w/2,y+61,fb(18),TI,'center'); if(c[3])tx(x,c[3],q+w/2,y+79,cabe(c[3],w-14,14.5,fb),GR,'center'); }); }); }
  function rotulo(S,t,s){ S.put(48,function(x,y){ tx(x,t,M,y+37,fh(27),TI); tx(x,s,M+mt(t,fh(27))+14,y+37,fb(18),GR); }); }
  var IC1=['M7 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z','M9 4V2.8h6V4M8.5 10l1.2 1.2L12 9M8.5 15.5l1.2 1.2 2.3-2.2M14 10.5h2M14 16h2'], IC2=['M4 18h16M4 14h16M4 10h16M7 10v4M13 14v4M16 10v4M9 6h11M4 6h1'], IC3=['M4 4v16h16M8 16v-5M12 16V7M16 16v-7'];

  function suertes(o){ var S=hojas(o,o.sem?o.tit+' · '+o.sem:'Inventario de suertes · '+o.zona+(o.filtros?' · '+o.filtros:''),'OSA '+o.osa), T=columnas(o.cols,o.filas,o.sem?18:15.6,30.5), F=o.filas;
    var f=o.filtros, sub='OSA '+o.osa+(o.orden?' · '+o.orden:''); if(o.sem)cabeza(S,IC1,o.tit,o.sem,' · '+f+' · OSA '+o.osa,'Producciones Agrícolas CAVI'); else cabeza(S,IC1,o.zona,f||'',f?'':sub,f?sub+' · Producciones Agrícolas CAVI':'Producciones Agrícolas CAVI');
    cuadros(S,o.cuadros,72); S.put(14,function(){});
    function cab(){ S.put(44,function(x,y){ cabTabla(x,y,T); }); } cab();
    if(!F.length)S.put(60,function(x,y){ tx(x,'No hay suertes con esos filtros.',M+14,y+36,fb(20),GR); });
    F.forEach(function(r,i){ if(!S.cabe(T.h+(i===F.length-1?46:0))){ S.nueva(); cab(); } S.put(T.h,function(x,y){ filaTabla(x,y,T,r); }); });
    if(F.length)S.put(46,function(x,y){ x.fillStyle=AC; x.fillRect(M,y,AN,44); var q=M+16; [[o.total[0],bo(20)],[o.total[1],bo(20)]].forEach(function(t){ tx(x,t[0],q,y+29,t[1],TI); q+=mt(t[0],t[1])+28; }); tx(x,o.total[2],q,y+29,cabe(o.total[2],W-M-16-q,20,fb),TI); });
    /* o.grupos: [{t,s,filas}] = las mismas suertes repartidas por técnico, debajo de la tabla general (Bioestimular, 31-dic-2026) */
    var G=o.grupos||[]; G.forEach(function(g,i){ var alto=(i?18:74)+48+44+T.h*Math.min(3,g.filas.length);
      function rot(t){ rotulo(S,t,g.s); cab(); }
      if(!S.cabe(alto))S.nueva(); else if(!i)S.put(26,function(){}); if(!i)S.put(48,function(x,y){ tx(x,'Por técnico',M,y+37,fh(34),VE); }); else if(S.Y>80)S.put(18,function(){});
      rot(g.t); g.filas.forEach(function(r){ if(!S.cabe(T.h)){ S.nueva(); rot(g.t+' (sigue)'); } S.put(T.h,function(x,y){ filaTabla(x,y,T,r); }); }); });
    return S.fin(); }

  /* ---- Resumen y gráficos. o.sec: {t,neg,fin,hasta,nota,filas:[{n,c,p,a,v,top,ren}]} con v = proporción de la barra más larga (0 a 1) */
  function renglones(neg,fin,w,n){ var L=[[]], a=0, es=mt(' ',fb(n)); function pon(t,f){ t.split(' ').forEach(function(p){ var m=mt(p,f); if(a&&a+m>w){ L.push([]); a=0; } L[L.length-1].push([p,f,a]); a+=m+es; }); } if(neg)pon(neg,bo(n)); if(fin)pon(fin,fb(n)); return neg||fin?L:[]; }
  function raya50(x,x1,x2,y){ x.save(); x.strokeStyle=AZ; x.lineWidth=2; x.setLineDash([6,4]); x.beginPath(); x.moveTo(x1,y); x.lineTo(x2,y); x.stroke(); x.restore(); }
  function trama(x,a,b,w,h){ x.save(); rr(x,a,b,w,h,Math.min(4,w/2)); x.clip(); x.fillStyle='#EEF1EC'; x.fillRect(a,b,w,h); x.strokeStyle='#6F7B72'; x.lineWidth=2; for(var s=-h;s<w+h;s+=7){ x.beginPath(); x.moveTo(a+s,b+h); x.lineTo(a+s+h,b); x.stroke(); } x.restore(); }
  function barra(x,e,q,y,w,h,g){ var b=y+h/2+6, xs=q+g[0]+12+g[1], bx=xs+12, xh=q+w, xp=xh-g[3]-10, bw=xp-g[2]-12-bx, al=Math.min(19,h*0.56), an=Math.max(e.a0>0?2:0,e.v*bw), f=g[4], co=e.top?AZ:TI;
    x.fillStyle='#E6EBE3'; x.fillRect(q,y+h-1.5,w,1.5); tx(x,e.n,q,b,cabe(e.n,g[0]+6,f,bo),co); tx(x,e.c,xs,b,cabe(e.c,g[1],f,fb),GR,'right');
    caja(x,bx,y+(h-al)/2,bw,al,4,'#EEF1EC'); if(an>0){ if(e.ren)trama(x,bx,y+(h-al)/2,an,al); else caja(x,bx,y+(h-al)/2,an,al,Math.min(4,an/2),e.top?AZ:'#B7C0BA'); }
    tx(x,e.p,xp,b,cabe(e.p,g[2],f,bo),TI,'right'); tx(x,e.a,xh,b,cabe(e.a,g[3],f,fb),GR,'right'); }
  function tramo(S,G,RM,RX){ var dos=G.length>1, w=dos?(AN-36)/2:AN, g=dos?[100,86,66,84,18]:[225,92,74,92,17], CT=24;
    var tx0=G.map(function(s){return renglones(s.neg,s.fin,w,18);}), nl=Math.max.apply(null,tx0.map(function(l){return l.length;})), cab=44+nl*23+8, i=0, N=Math.max.apply(null,G.map(function(s){return s.filas.length;})), seg=0;
    while(i<N||!seg){ var hc=seg?52:cab, li=LIM-S.Y-hc-34, q=N-i, RH=Math.min(RX,(li-CT)/Math.max(q,1));
      if(RH<RM){ RH=RM; q=Math.floor((li-CT)/RM); if(q<Math.min(6,N-i)){ if(S.Y>80){ S.nueva(); continue; } q=Math.max(1,q); } }
      (function(i,q,RH,hc,seg){ var alto=hc+q*RH+CT+34; S.put(alto,function(x,y){ var fin=y;
        G.forEach(function(s,k){ var a=M+k*(w+36), yy=y+hc; if(seg&&i>=s.filas.length)return; tx(x,s.t+(seg?' (continuación)':''),a,y+36,fh(27),TI); if(!seg)tx0[k].forEach(function(l,j){ l.forEach(function(p){ tx(x,p[0],a+p[2],y+60+j*23,p[1],TI); }); });
          s.filas.slice(i,i+q).forEach(function(e,j){ var r=s.filas[i+j-1]; if(r&&r.top&&!e.top&&!e.ren){ var t='Hasta aquí, el '+s.hasta+' del área'; raya50(x,a,a+w-mt(t,bo(15))-10,yy+CT/2-1); tx(x,t,a+w,yy+CT/2+4,bo(15),AZ,'right'); yy+=CT; } barra(x,e,a,yy,w,RH,g); yy+=RH; }); fin=Math.max(fin,yy); });
        /* leyenda: solo lo que aparece */
        var T=[].concat.apply([],G.map(function(s){return s.filas;})), nt=G.map(function(s){return s.nota;}).filter(Boolean)[0], z=M; [[T.some(function(e){return e.top;}),AZ,'Forman el 50 % del área'],[T.some(function(e){return !e.top&&!e.ren;}),'#B7C0BA','Resto'],[T.some(function(e){return e.ren;}),'','Renovación'+(nt?' ('+nt+')':'')]].forEach(function(l){ if(!l[0])return; if(l[1])caja(x,z,fin+13,16,16,4,l[1]); else trama(x,z,fin+13,16,16); tx(x,l[2],z+24,fin+27,fb(16),TI); z+=50+mt(l[2],fb(16)); }); }); })(i,q,RH,hc,seg);
      i+=q; seg++; if(i<N)S.nueva(); } }
  function resumen(o){ var S=hojas(o,'Resumen del inventario',o.filtro+' · OSA '+o.osa); cabeza(S,IC3,'Resumen del inventario',o.filtro,' · OSA '+o.osa,'Producciones Agrícolas CAVI'); cuadros(S,o.cuadros,90);
    tramo(S,[o.sec[0]],24.5,37); var n=Math.max(o.sec[1].filas.length,o.sec[2].filas.length); if(!S.cabe(44+46+8+24+34+n*30))S.nueva(); tramo(S,[o.sec[1],o.sec[2]],24.5,37); return S.fin(); }

  function cosechas(o){ var S=hojas(o,'Cosechas preliminares',o.filtro+' · OSA '+o.osa), T=columnas(o.cols,o.filas,16.5,38,o.total), F=o.filas;
    cabeza(S,IC2,'Cosechas preliminares',o.filtro,' · OSA '+o.osa+' · cosechas digitadas que el OSA aún no trae','Producciones Agrícolas CAVI');
    cuadros(S,o.cuadros,90); rotulo(S,'Detalle por suerte','más reciente primero');
    function cab(){ S.put(44,function(x,y){ cabTabla(x,y,T); }); } cab();
    F.forEach(function(r,i){ if(!S.cabe(T.h+(i===F.length-1?T.h:0))){ S.nueva(); rotulo(S,'Detalle por suerte','continuación'); cab(); } S.put(T.h,function(x,y){ filaTabla(x,y,T,r); }); });
    S.put(T.h,function(x,y){ x.fillStyle=AC; x.fillRect(M,y,AN,T.h); tx(x,o.totalT,M+14,y+T.h/2+6,bo(T.n),TI); T.C.forEach(function(c,j){ var t=o.total[j], q=lado(c); if(t)tx(x,t,q[0],y+T.h/2+6,cabe(t,c.w-6,T.n,bo),c.c.k==='dif'?signo(o.dif):TI,q[1]); }); });
    o.hist.forEach(function(h,i){ var B=historico(h), t=i?0:52; if(!S.cabe(B.h+t)){ S.nueva(); rotulo(S,'Histórico de TCH por suerte',i?'continuación':'con la cosecha preliminar ✱'); } else if(!i)rotulo(S,'Histórico de TCH por suerte','con la cosecha preliminar ✱'); S.put(B.h,B.f); });
    return S.fin(); }

  /* una suerte: gráfica a la izquierda (desde cero) y tabla a la derecha. s: {y,v,tchm,ed,c,ciclo,nuevo,prom} */
  function historico(h){ var s=h.serie, n=s.length, RH=n>12?Math.max(19,324/n):27, GA=820, X0=M, TX=M+GA+24, TW=AN-GA-24, CU=n?s[n-1].ciclo:0, alto=56+Math.max(372,32+n*RH)+12;
    return {h:alto,f:function(x,y){
      x.fillStyle=AZ; x.fillRect(M,y,AN,4); tx(x,h.lote,M,y+46,fh(40),TI); var a=M+mt(h.lote,fh(40))+14; tx(x,h.suerte,a,y+25,bo(18),TI); tx(x,h.desc,a,y+46,cabe(h.desc,W-M-a-(h.rep?mt(h.rep,fb(16)):0)-20,16,fb),GR);
      tx(x,h.res,W-M,y+26,bo(20),h.dif==null?TI:signo(h.dif),'right'); if(h.rep)tx(x,h.rep,W-M,y+46,fb(16),GR,'right');
      var yt=y+56, L=X0+46, PT=yt+34, PB=yt+312, R=X0+GA-8;
      /* tabla */
      caja(x,TX,yt,TW,32,[10,0],AZ); var co=[TX+12,TX+TW*0.425,TX+TW*0.615,TX+TW*0.825,TX+TW-12]; ['Año','TCH','TCHM','Edad (m)','Corte'].forEach(function(t,j){ tx(x,t,co[j],yt+21.5,bo(15.5),'#fff',j?'right':'left'); });
      if(!n)tx(x,'Sin histórico en el reporte.',TX+12,yt+60,fb(17),GR);
      s.forEach(function(e,i){ var yy=yt+32+i*RH, fs=Math.min(17,RH*0.63), b=yy+RH/2+fs*0.36, c=e.nuevo?VT:e.ciclo===CU?TI:GR, ca=e.nuevo?VT:e.ciclo===CU?AZ:GR; if(e.nuevo){ x.fillStyle=CS; x.fillRect(TX,yy,TW,RH); } else { x.fillStyle=LI; x.fillRect(TX,yy+RH-1.5,TW,1.5); }
        if(i&&e.ciclo!==s[i-1].ciclo){ x.save(); x.strokeStyle=GR; x.lineWidth=2; x.setLineDash([6,4]); x.beginPath(); x.moveTo(TX,yy-0.5); x.lineTo(TX+TW,yy-0.5); x.stroke(); x.restore(); }
        tx(x,e.y+(e.nuevo?' ✱':''),co[0],b,bo(fs),ca); [e.vT,e.tT,e.eT,e.cT].forEach(function(v,j){ tx(x,v,co[j+1],b,e.nuevo||!j?bo(fs):fb(fs),j?c:ca,'right'); }); });
      if(!n){ tx(x,'Sin datos para graficar.',X0+GA/2,yt+170,fb(18),GR,'center'); return; }
      /* gráfica */
      var mx=0; s.forEach(function(e){ mx=Math.max(mx,e.v||0,e.prom||0); }); mx=Math.max(mx,h.ppto||0,10); var paso=[5,10,20,25,30,40,50,60,75,100,150,200,250,500,1000].filter(function(p){return p*4>=mx*1.04;})[0]||mx/3.8, hi=paso*4;
      var pw=(R-L)/n, bw=Math.min(46,pw*0.72); function X(i){ return L+(i+0.5)*pw; } function Y(v){ return PB-v/hi*(PB-PT); }
      function raya(x1,y1,x2,y2,c,w,d){ x.save(); x.strokeStyle=c; x.lineWidth=w; if(d)x.setLineDash(d); x.beginPath(); x.moveTo(x1,y1); x.lineTo(x2,y2); x.stroke(); x.restore(); }
      for(var k=0;k<=4;k++){ raya(L,Y(k*paso),R,Y(k*paso),k?'#DDE3DB':GR,k?1:1.4); tx(x,h.nf(k*paso),L-7,Y(k*paso)+5,cabe(h.nf(k*paso),38,15,fb),GR,'right'); }
      s.forEach(function(e,i){ if(i&&e.ciclo!==s[i-1].ciclo){ var xr=(X(i)+X(i-1))/2, t=pw*2<90?'Renov.':'Renovación', der=xr+6+mt(t,fb(14))>R; raya(xr,PT-20,xr,PB,GR,1,[4,4]); tx(x,t,der?xr-6:xr+6,PT-9,fb(14),GR,der?'right':'left'); } });
      s.forEach(function(e,i){ var c=e.nuevo?VP:e.ciclo===CU?AZ:'#B7C0BA', t=e.nuevo?VT:e.ciclo===CU?AZ:GR, al=Math.max(1,PB-Y(e.v)), f=cabe(h.nf(e.v),bw-4,18,bo); caja(x,X(i)-bw/2,PB-al,bw,al,[Math.min(4,al/2),0],c);
        tx(x,h.nf(e.v),X(i),al>26?PB-10:PB-al-6,f,al>26&&c!=='#B7C0BA'?'#fff':TI,'center'); tx(x,e.y+(e.nuevo?'✱':''),X(i),PB+19,cabe(e.y+(e.nuevo?'✱':''),pw-3,15,bo),t,'center'); var ct=pw<54?'C'+(e.c==null?'?':e.c):e.c==null?'sin corte':'corte '+e.c; tx(x,ct,X(i),PB+36,cabe(ct,pw-3,13.5,fb),t,'center'); });
      if(h.ppto>0)raya(L,Y(h.ppto),R,Y(h.ppto),'#C0352B',2.5,[8,5]);
      var P=[]; s.forEach(function(e,i){ if(e.prom!=null)P.push([X(i),Y(e.prom)]); });
      if(P.length>1)[['#fff',6],['#D99400',3]].forEach(function(z){ x.strokeStyle=z[0]; x.lineWidth=z[1]; x.lineJoin='round'; x.beginPath(); P.forEach(function(p,i){ if(i)x.lineTo(p[0],p[1]); else x.moveTo(p[0],p[1]); }); x.stroke(); });
      P.forEach(function(p){ x.beginPath(); x.arc(p[0],p[1],4.5,0,7); x.fillStyle='#D99400'; x.fill(); x.strokeStyle='#fff'; x.lineWidth=1.5; x.stroke(); });
      /* leyenda: solo lo que aparece en la gráfica */
      var le=[]; if(s.some(function(e){return e.ciclo===CU&&!e.nuevo;}))le.push([AZ,'Ciclo actual',0]); if(s.some(function(e){return e.ciclo!==CU;}))le.push(['#B7C0BA','Ciclos anteriores',0]); if(P.length)le.push(['#D99400','Promedio '+h.hda,1]); if(h.ppto>0)le.push(['#C0352B','PPTO 2027: '+h.pptoT,2]); if(s.some(function(e){return e.nuevo;}))le.push([VP,'✱ Cosecha preliminar',0]);
      var fl=16, anc; do{ fl-=0.5; anc=le.reduce(function(a,l){return a+(l[2]?30:22)+mt(l[1],fb(fl))+16;},0); }while(anc>GA+16&&fl>10); var q=X0, yl=yt+371; le.forEach(function(l){ if(l[2]){ raya(q,yl-5,q+24,yl-5,l[0],3,l[2]===2?[8,5]:null); q+=30; } else { caja(x,q,yl-13,16,16,4,l[0]); q+=22; } tx(x,l[1],q,yl,fb(fl),TI); q+=mt(l[1],fb(fl))+16; }); }}; }
  /* letras cargadas antes de dibujar (sin señal, a los 4 s sigue con las del equipo) */
  var ok=false, fu=document.fonts&&document.fonts.load?Promise.race([Promise.all(['700 30px "Barlow Semi Condensed"','20px "Atkinson Hyperlegible"','700 20px "Atkinson Hyperlegible"'].map(function(f){return document.fonts.load(f);})).catch(function(){}),new Promise(function(r){setTimeout(r,4000);})]):Promise.resolve();
  fu.then(function(){ ok=true; });
  return {suertes:suertes,cosechas:cosechas,resumen:resumen,fuentes:function(){return fu;}};
})();
