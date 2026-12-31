/* Programación de riegos · dibujo de los informes por técnico y Resumen gerencial (26-dic-2026). Propuesta aprobada: propuestas-informes/riegos.py
   RIEINF.tecnico(o) → [canvas]. Aquí solo se dibuja: los datos y el orden vienen de nvBloques() en riegos.js.
   o: {t, zonas, hdas, dia, fecha, carta, nota, B:[bloques], res:{conP,late,sinP,reg,tot (cada uno {n,ha}), L:[{p,n,ha,late}]}, pc, pd, ha(n)}.
   carta=true: hojas tamaño carta para el PDF; si no, una sola imagen (máx. 4000 px de alto, para WhatsApp).
   Las ayudas salieron de labores-app/informe.js; es copia propia: se cambia aquí. */
window.RIEINF=(function(){
  var W=900, M=28, AN=W-2*M, MAX=1165, PIE=58, FB='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', RO='#B3372C', VE='#17522E';
  var me=document.createElement('canvas').getContext('2d');
  function fb(n,g){ return (g?'700 ':'400 ')+n+'px '+FB; } function bo(n){ return fb(n,1); } function fh(n){ return '700 '+n+'px '+FH; }
  function mt(t,f){ me.font=f; return me.measureText(t).width; }
  function tx(x,t,px,py,f,c,al){ x.font=f; x.fillStyle=c; x.textAlign=al||'left'; x.fillText(String(t),px,py); }
  /* baja la letra hasta que quepa; nunca corta el texto */
  function cabe(t,w,n,mk,mn){ while(n>(mn||11)&&mt(t,mk(n))>w)n-=0.5; return mk(n); }
  function rr(x,a,b,w,h,r){ var q=typeof r==='number'?[r,r]:r; x.beginPath(); x.moveTo(a+q[0],b); x.arcTo(a+w,b,a+w,b+h,q[0]); x.arcTo(a+w,b+h,a,b+h,q[1]); x.arcTo(a,b+h,a,b,q[1]); x.arcTo(a,b,a+w,b,q[0]); x.closePath(); }
  function caja(x,a,b,w,h,r,c){ x.fillStyle=c; rr(x,a,b,w,h,r); x.fill(); }
  function linea(x,y){ x.fillStyle=LI; x.fillRect(M,y,AN,2); }
  function lineas(t,f,w){ var o=[], l=''; t.split(' · ').forEach(function(p){ var s=l?l+' · '+p:p; if(l&&mt(s,f)>w){ o.push(l); l=p; } else l=s; }); if(l)o.push(l); return o; }
  /* Las cañas salen de los mismos dibujos de la app (dibujos.js); si no están, el informe sale sin ellas */
  function traza(x,n){ if(!n||!n.tagName)return; var t=n.tagName.toLowerCase(), g=function(a){ for(var e=n;e&&e.getAttribute;e=e.parentNode){ var v=e.getAttribute(a); if(v!==null)return v; } return null; }; x.save();
    (n.getAttribute('transform')||'').replace(/(translate|rotate|scale)\(([^)]*)\)/g,function(_,k,v){ v=v.trim().split(/[ ,]+/).map(Number); if(k==='translate')x.translate(v[0],v[1]||0); else if(k==='rotate')x.rotate(v[0]*Math.PI/180); else x.scale(v[0],v.length>1?v[1]:v[0]); });
    if(t==='use')traza(x,document.getElementById(n.getAttribute('href').slice(1)));
    else if(t==='path'){ var p=new Path2D(n.getAttribute('d')), f=g('fill'), s=g('stroke'); if(f!=='none'){ x.fillStyle=f||'#000'; x.fill(p); }
      if(s&&s!=='none'){ x.strokeStyle=s; x.lineWidth=+g('stroke-width')||1; x.setLineDash((g('stroke-dasharray')||'').split(/[ ,]+/).filter(Boolean).map(Number)); x.lineDashOffset=+g('stroke-dashoffset')||0; x.stroke(p); } }
    else [].forEach.call(n.children,function(c){traza(x,c);}); x.restore(); }
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('rie-d-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  function nS(n){ return n+(n===1?' suerte':' suertes'); }
  function tecnico(o){
    var pg=[[]], Y=0, secc=null, enTabla=false, j=0, R=o.res, ha=function(n){ return o.ha(n)+' ha'; };
    function put(h,fn){ var y=Y; pg[pg.length-1].push(function(x){fn(x,y);}); Y+=h; }
    function esp(h){ return o.carta&&Y+h>MAX-PIE; }
    function cabeza(){ enTabla=true; put(64,function(x,y){ y+=20; caja(x,M,y,AN,44,12,AZ); [['Suerte',46,'left'],['Sector y variedad',164,'left'],['Edad',518,'center'],['Área ha',668,'right'],['Próximo riego',860,'right']].forEach(function(c){ tx(x,c[0],c[1],y+29,bo(20),'#fff',c[2]); }); }); }
    function barra(b,cont){ put(68,function(x,y){ y+=12; var c=b.p>=1&&b.p<=7?o.pc[b.p]:['#E3EAF2',AZ], a=46, s=b.sub, w=mt(s,fh(25)); caja(x,M,y,AN,56,[12,0],c[0]);
      if(b.p>=1&&b.p<=7){ caja(x,M+10,y+8,40,40,10,'#fff'); tx(x,b.p,M+30,y+38,fh(28),TI,'center'); a=M+64; }
      var t=b.t+(cont?' (continúa)':''); tx(x,t,a,y+38,cabe(t,856-w-16-a,28,fh),c[1]); tx(x,s,856,y+37,fh(25),c[1],'right'); }); }
    function subt(t){ put(53,function(x,y){ tx(x,t,46,y+35,cabe(t,814,23,bo),AZ); x.fillStyle=AZ; x.fillRect(M,y+50,AN,3); }); }
    function nueva(){ pg.push([]); Y=0; put(84,function(x){ fondo(x,84,8); tx(x,o.fecha,W-M,45,bo(20),TI,'right'); var t=o.t+' · continuación'; tx(x,t,M,49,cabe(t,AN-mt(o.fecha,bo(20))-24,32,fh),TI); }); }
    function seguir(){ nueva(); if(enTabla)cabeza(); if(secc)barra(secc,true); }
    /* encabezado */
    var hd=o.zonas+(o.zonas&&o.hdas?' · ':'')+o.hdas, LH=lineas(hd,fb(20),420), eh=180+(LH.length-1)*25;
    put(eh,function(x){ fondo(x,eh,10); x.save(); x.beginPath(); x.rect(0,0,W,eh-10); x.clip(); canas(x,556,eh-8); x.restore();
      caja(x,M+1.5,44.5,81,81,20,'#DFEDDB'); x.strokeStyle='#17603A'; x.lineWidth=3; x.stroke();
      x.save(); x.translate(M+19,62); x.scale(46/32,46/32); x.lineWidth=2.2; x.lineCap=x.lineJoin='round'; x.stroke(new Path2D('M16 4c5 6.5 9 10.5 9 15.5a9 9 0 0 1-18 0C7 14.5 11 10.5 16 4zM12 20a4 4 0 0 0 4 4')); x.restore();
      tx(x,'Programación de riegos'+(o.carta?' · Producciones Agrícolas CAVI':''),132,38,bo(23),'#17603A'); tx(x,o.t,132,91,cabe(o.t,410,50,fh,26),TI); tx(x,'Balance hídrico al '+o.dia,132,122,cabe('Balance hídrico al '+o.dia,420,20,fb),GR); LH.forEach(function(l,i){ tx(x,l,132,147+i*25,cabe(l,420,20,fb),GR); }); });
    /* tres cuadros */
    put(126,function(x,y){ var w=(AN-24)/3; y+=20; [['Con prioridad',R.conP],['Atrasadas',R.late,1],['Sin prioridad',R.sinP]].forEach(function(c,i){ var a=M+i*(w+12), at=c[2]&&c[1].n, k=at?RO:TI, n=String(c[1].n), s=c[1].n===1?'suerte':'suertes', t=ha(c[1].ha), p=a+16+mt(n,fh(50))+6; x.strokeStyle=at?RO:LI; x.lineWidth=2; rr(x,a+1,y+1,w-2,104,16); x.stroke();
      tx(x,c[0],a+16,y+34,bo(22),k); tx(x,n,a+16,y+88,fh(50),k); tx(x,s,p,y+88,fb(20),k); tx(x,t,a+w-16,y+88,cabe(t,a+w-24-p-mt(s,fb(20)),22,bo),k,'right'); }); });
    /* barra y tabla por prioridad */
    put(101,function(x,y){ var d=o.ha(R.conP.ha)+' de '+ha(R.tot.ha); tx(x,'Área con prioridad de riego',M,y+49,cabe('Área con prioridad de riego',AN-mt(d,fh(30))-18,36,fh),TI); tx(x,d,W-M,y+49,fh(30),TI,'right');
      tx(x,'Cada color es una prioridad: 1 es la más urgente y 7 la menos. El gris es el área sin prioridad',M,y+76,cabe('Cada color es una prioridad: 1 es la más urgente y 7 la menos. El gris es el área sin prioridad',AN,20,fb),GR); tx(x,'(faltan 7 días o más).',M,y+99,fb(19.5),GR); });
    var S=R.L.map(function(q){return {p:q.p,ha:q.ha};}).concat(R.sinP.ha>0?[{p:8,ha:R.sinP.ha}]:[],R.reg.ha>0?[{p:9,ha:R.reg.ha}]:[]).filter(function(q){return q.ha>0;});
    put(58,function(x,y){ y+=12; x.save(); rr(x,M,y,AN,46,12); x.clip(); var tt=S.reduce(function(s,q){return s+q.ha;},0), li=AN-3*Math.max(0,S.length-1), a=M; if(!S.length){ x.fillStyle=o.pc[8][0]; x.fillRect(M,y,AN,46); }
      S.forEach(function(q){ var w=q.ha/tt*li, c=q.p===9?['#BFD9B4',VE]:o.pc[q.p]; x.fillStyle=c[0]; x.fillRect(a,y,w,46); if(q.p<8&&w>=26)tx(x,q.p,a+w/2,y+32,fh(24),c[1],'center'); a+=w+3; }); x.restore(); });
    function renglon(p,nom,cu,at,h){ put(46,function(x,y){ if(p===9)tx(x,'✓',M+17,y+32,bo(26),VE,'center'); else { var c=o.pc[p]; caja(x,M,y+5,34,34,9,c[0]); if(p<8)tx(x,p,M+17,y+30,fh(22),c[1],'center'); }
      tx(x,nom,M+48,y+30,cabe(nom,380,23,bo),TI); tx(x,cu,476,y+30,cabe(cu,252,22,at?bo:fb),at?RO:TI); tx(x,h,W-M,y+31,cabe(h,134,27,fh),TI,'right'); linea(x,y+44); }); }
    put(8,function(){});
    R.L.forEach(function(q){ renglon(q.p,o.pd[q.p]||'',nS(q.n)+(q.late?' · '+q.late+(q.late===1?' atrasada':' atrasadas'):''),q.late,ha(q.ha)); });
    if(R.sinP.n)renglon(8,'Sin prioridad de riego',nS(R.sinP.n),0,ha(R.sinP.ha)); if(R.reg.n)renglon(9,'Ya regadas (app)',nS(R.reg.n),0,ha(R.reg.ha));
    /* suertes */
    function alto(b){ return !b?0:{row:74,q1:62,res:54,reg:54,sub:53,sec:68,vacio:90}[b.k]||0; }
    var L=o.B.filter(function(b){return b.k!=='resumen';});
    L.forEach(function(b,i){ var h=alto(b), nx=L[i+1];
      if(b.k==='sec'){ var ta=b.p>0, n2=L[i+2], hh=68+alto(nx)+(nx&&nx.k==='sub'?alto(n2):0), abre=ta&&!enTabla; if(esp(hh+(abre?64:0))){ secc=null; nueva(); if(ta)cabeza(); } else if(abre)cabeza(); if(!ta)enTabla=false; secc=b; j=0; barra(b); return; }
      if(b.k==='vacio'){ put(h,function(x,y){ caja(x,M,y+20,AN,58,12,'#F4F6F2'); tx(x,'Sin suertes asignadas',W/2,y+57,bo(24),GR,'center'); }); return; }
      if(b.k==='sub'){ if(esp(h+alto(nx)))seguir(); j=0; subt(b.t); return; }
      if(esp(h)){ seguir(); j=0; } var z=j++;
      put(h,function(x,y){ if(z%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h); } linea(x,y+h-2);
        if(b.k==='res'){ tx(x,b.h_,46,y+35,cabe(b.h_,320,22,bo),TI); tx(x,nS(b.n),530,y+35,fb(22),TI,'right'); tx(x,b.ha+' ha',660,y+35,cabe(b.ha+' ha',122,22,fb),TI,'right'); if(b.prox)tx(x,'próxima '+b.prox,860,y+35,fb(22),TI,'right'); return; }
        var f=b.f, ch=b.k==='q1'; if(b.k==='reg'){ tx(x,'✓',46,y+35,bo(24),VE); tx(x,f.suerte,78,y+38,cabe(f.suerte,84,32,fh),TI); var s=f.sector+' · '+f.edad+' meses · '+f.area+' ha'; tx(x,s,174,y+35,cabe(s,450,22,fb),TI); tx(x,'Regada '+f.regada,860,y+35,bo(23),VE,'right'); return; }
        x.fillStyle=(o.pc[f.prio]||o.pc[8])[0]; x.fillRect(M,y,7,h-2); var m=(h-2)/2;
        tx(x,f.suerte,46,y+m+(ch?12:14),cabe(f.suerte,106,ch?34:40,fh),TI); tx(x,f.sector,164,y+m-4,cabe(f.sector,296,24,bo),TI); tx(x,f.det,164,y+m+22,cabe(f.det,296,20,fb),GR);
        var eh=ch?50:58; caja(x,474,y+m-eh/2,88,eh,10,'#DFEDDB'); tx(x,f.edad,518,y+m+(ch?0:1),cabe(f.edad,80,ch?25:29,fh),VE,'center'); tx(x,'meses',518,y+m+(ch?17:20),bo(17),VE,'center');
        tx(x,f.area,668,y+m+(ch?10:11),cabe(f.area,92,ch?27:31,fh),TI,'right');
        if(f.dias<0){ var w=mt(f.falta,bo(24))+18, fo=cabe(f.falta,166,24,bo); w=Math.min(w,184); caja(x,860-w,y+m-28,w,32,8,RO); tx(x,f.falta,860-w/2,y+m-4,fo,'#fff','center'); } else tx(x,f.falta,860,y+m-4,cabe(f.falta,178,24,bo),TI,'right');
        if(f.riego)tx(x,'riego '+f.riego,860,y+m+22,fb(20),GR,'right'); }); });
    var np=pg.length; return pg.map(function(P,i){ var alt=o.carta?MAX:Y+PIE+8, K=o.carta?2.2:Math.min(2,4000/alt), cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(alt*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,alt); P.forEach(function(f){f(x);});
      tx(x,o.nota,M,alt-20,cabe(o.nota,np>1?560:590,18,fb),GR); tx(x,np>1?'Página '+(i+1)+' de '+np:'Producciones Agrícolas CAVI',W-M,alt-20,bo(18),TI,'right'); return cv; });
  }
  /* ===== Resumen gerencial (26-dic-2026). Propuesta aprobada: propuestas-informes/gerencia.py =====
     RIEINF.resumen(o) → [canvas]. Los datos vienen de gerInforme() en riegos.js; aquí solo se dibuja. */
  function rayas(x,a,b,w,h){ x.save(); x.beginPath(); x.rect(a,b,w,h); x.clip(); x.fillStyle='#F2F5F0'; x.fillRect(a,b,w,h); x.strokeStyle=LI; x.lineWidth=3; for(var i=-h;i<w;i+=11.3){ x.beginPath(); x.moveTo(a+i,b+h); x.lineTo(a+i+h,b); x.stroke(); } x.restore(); }
  /* renglones con partes [[texto, negrita, color]] */
  function parrafo(ps,n,w){ var ls=[[]], a=0; ps.forEach(function(p){ String(p[0]).split(/( +)/).forEach(function(t){ if(!t)return; var e=!t.trim(), tw=mt(t,fb(n,p[1])); if(!e&&a&&a+tw>w){ ls.push([]); a=0; } if(e&&!a)return; ls[ls.length-1].push({t:t,a:a,f:fb(n,p[1]),c:p[2]||TI}); a+=tw; }); }); return ls; }
  function pinta(x,ls,a,y,lh){ ls.forEach(function(l,i){ l.forEach(function(p){ tx(x,p.t,a+p.a,y+i*lh,p.f,p.c); }); }); }
  /* barra por tramos: el número va adentro si cabe; si no, debajo con una rayita de su color */
  function tramos(seg,sp,ancho,txt,pc){
    var it=seg.map(function(a,i){return {a:a,c:pc[i+1],t:txt(a)};}).filter(function(q){return q.a>0;}); if(sp>0)it.push({a:sp,sp:1,t:txt(sp)}); if(!it.length)return {h:50,d:function(){}};
    var tt=it.reduce(function(s,q){return s+q.a;},0), li=Math.max(0,ancho-3*(it.length-1)-3*it.length), a=0, prev=-1e9, fu=[];
    it.forEach(function(q){ q.x=a; q.w=3+q.a/tt*li; a+=q.w+3; var w=mt(q.t,fh(24)); q.d=w+(q.sp?20:8)<=q.w; if(!q.d)fu.push(q); });
    fu.forEach(function(q){ var w=mt(q.t,fh(22)); q.m=q.x+q.w/2; q.lx=Math.max(q.m,prev+w/2+12,w/2); prev=q.lx+w/2; });
    return {h:50+(fu.length?34:0),d:function(x,x0,y){ it.forEach(function(q){ if(q.sp)rayas(x,x0+q.x,y,q.w,50); else { x.fillStyle=q.c[0]; x.fillRect(x0+q.x,y,q.w,50); }
        if(!q.d)return; var m=x0+q.x+q.w/2; if(q.sp){ var w=mt(q.t,fh(24))+16; caja(x,m-w/2,y+9,w,32,6,'#fff'); tx(x,q.t,m,y+34,fh(24),GR,'center'); } else tx(x,q.t,m,y+34,fh(24),q.c[1],'center'); });
      fu.forEach(function(q){ x.fillStyle=q.sp?'#8C988F':q.c[0]; x.fillRect(x0+q.m-1.5,y+52,3,9); tx(x,q.t,x0+q.lx,y+79,fh(22),TI,'center'); }); }};
  }
  /* la misma torta de la pantalla (gDona), con las letras del informe */
  function dona(x,cx,cy,k,ps,tot,cen,sub,fs){
    x.save(); x.translate(cx,cy); x.scale(k,k); var a0=0, nz=ps.filter(function(p){return p.v>0;}).length, fu=[], lado={};
    if(!(tot>0)){ x.beginPath(); x.arc(0,0,58.5,0,7); x.lineWidth=27; x.strokeStyle='#F2F5F0'; x.stroke(); }
    ps.forEach(function(p){ if(!(p.v>0)||!tot)return; var f=p.v/tot, gap=nz>1?2/58.5:0, i=a0*2*Math.PI-Math.PI/2, m=(a0+f/2)*2*Math.PI-Math.PI/2; x.beginPath(); x.arc(0,0,58.5,i,i+Math.max(f*2*Math.PI-gap,.012)); x.lineWidth=27; x.strokeStyle=p.c[0]; x.stroke();
      if(f>=.1)tx(x,p.l,58.5*Math.cos(m),58.5*Math.sin(m)+4.5,bo(fs),p.c[1],'center'); else fu.push({m:m,l:p.l,c:p.c[0]}); a0+=f; });
    fu.forEach(function(q){ var dx=Math.cos(q.m), dy=Math.sin(q.m), d=dx>=0?1:-1, y=85*dy; (lado[d]||[]).forEach(function(v){ if(Math.abs(y-v)<13)y=v+(y>=v?13:-13); }); (lado[d]=lado[d]||[]).push(y);
      x.beginPath(); x.moveTo(73*dx,73*dy); x.lineTo(81*dx,y); x.lineTo(81*dx+d*6,y); x.lineWidth=1.5; x.strokeStyle=q.c; x.stroke(); tx(x,q.l,81*dx+d*8,y+4.5,bo(fs),TI,d>0?'left':'right'); });
    tx(x,cen,0,2,cabe(cen,78,18,fh),TI,'center'); tx(x,sub,0,19,fb(10),GR,'center'); x.restore(); }
  function resumen(o){
    var pg=[[]], Y=0, LIM=MAX-PIE-6, nf=o.nf, P=o.P, C=o.carta, u1=function(a){return nf(a,1);}, SG=['#D5DBD6','#1A1F1C'];
    function pon(b){ var y=Y; pg[pg.length-1].push(function(x){b.d(x,y);}); Y+=b.h; }
    function put(h,d){ pon({h:h,d:d}); }
    function nueva(){ pg.push([]); Y=0; put(84,function(x){ fondo(x,84,8); tx(x,o.fecha,W-M,45,bo(20),TI,'right'); tx(x,'Informe gerencial de riego · continuación',M,49,fh(32),TI); }); }
    function titulo(t,s,cont){ var l=s?parrafo([[s,0,GR]],20,AN):[], v=t+(cont?' (continúa)':''); return {h:74+l.length*26,d:function(x,y){ tx(x,v,M,y+62,cabe(v,AN,36,fh),TI); pinta(x,l,M,y+91,26); }}; }
    /* cada sección se deja entera si cabe; las largas (partir) siguen en la otra hoja con su título y sus colores */
    function seccion(t,s,it,z){ z=z||{}; var ti=titulo(t,s), fi=z.fin||{h:0,d:function(){}}, ca=z.cab||{h:0,d:function(){}}, H=ti.h+ca.h+fi.h+it.reduce(function(a,b){return a+b.h;},0);
      if(o.carta&&Y+H>LIM){ var m=ti.h+ca.h+fi.h+(it[0]?it[0].h:0)+(it[1]&&z.partir!==1?it[1].h:0); if(!((z.partir||H>LIM-84)&&Y+m<=LIM))nueva(); }
      pon(ti); pon(ca); it.forEach(function(b,i){ if(o.carta&&i&&Y+b.h+fi.h>LIM){ pon(fi); nueva(); pon(titulo(t,'',1)); pon(ca); } pon(b); }); pon(fi); }
    function cuadros(cs){ var al=cs[0][0]?132:104; return {h:al+16,d:function(x,y){ y+=16; var w=(AN-24)/3; cs.forEach(function(c,i){ var a=M+i*(w+12), k=c[3]?RO:TI, b=c[0]?y+84:y+56; x.strokeStyle=c[3]?RO:LI; x.lineWidth=2; rr(x,a+1,y+1,w-2,al-2,16); x.stroke();
      if(c[0])tx(x,c[0],a+16,y+34,cabe(c[0],w-28,22,bo),k); tx(x,c[1],a+16,b,cabe(c[1],w-28,50,fh),k); tx(x,c[2],a+16,b+31,cabe(c[2],w-28,20,fb),GR); }); }}; }
    function leyenda(d,sp){ var q=[], a=0, r=0; [1,2,3,4,5,6,7].concat(sp?[8]:[]).forEach(function(p){ var t=p===8?'Sin prioridad':d?p+' · '+o.pd[p]:String(p), w=28+mt(t,fb(20)); if(a+w>AN){a=0;r++;} q.push({p:p,t:t,a:a,r:r}); a+=w+20; });
      return {h:16+30*(r+1),d:function(x,y){ q.forEach(function(k){ var b=y+18+k.r*30; if(k.p===8)rayas(x,M+k.a,b,20,20); else caja(x,M+k.a,b,20,20,5,o.pc[k.p][0]); tx(x,k.t,M+k.a+28,b+17,fb(20),TI); }); }}; }
    /* encabezado */
    var LH=lineas(o.sub,fb(20),420), eh=180+(LH.length-1)*25;
    put(eh,function(x){ fondo(x,eh,10); x.save(); x.beginPath(); x.rect(0,0,W,eh-10); x.clip(); canas(x,556,eh-8); x.restore();
      caja(x,M+1.5,44.5,81,81,20,'#DFEDDB'); x.strokeStyle='#17603A'; x.lineWidth=3; x.stroke();
      x.save(); x.translate(M+19,62); x.scale(46/32,46/32); x.lineWidth=2.2; x.lineCap=x.lineJoin='round'; x.stroke(new Path2D('M16 4c5 6.5 9 10.5 9 15.5a9 9 0 0 1-18 0C7 14.5 11 10.5 16 4zM12 20a4 4 0 0 0 4 4')); x.restore();
      tx(x,'Producciones Agrícolas CAVI',132,38,bo(23),'#17603A'); tx(x,'Informe gerencial de riego',132,88,fh(44),TI); tx(x,'Balance hídrico al '+o.dia,132,120,cabe('Balance hídrico al '+o.dia,420,20,fb),GR); LH.forEach(function(l,i){ tx(x,l,132,145+i*25,cabe(l,420,20,fb),GR); }); });
    /* frase y cuadros */
    var fr=[[u1(o.cp)+' ha ('+o.pct(o.cp,o.tot)+' %)',1],[' necesitan riego en menos de 7 días',0]]; if(o.nlate)fr.push([', de ellas ',0],[u1(o.late)+(o.nlate===1?' ha ya está atrasada':' ha ya están atrasadas'),1,RO],[' ('+nS(o.nlate)+')',0]); fr.push(['.',0]);
    if(o.T[0]&&o.T[0].cp>0)fr.push([' El técnico con más área prioritaria es ',0],[o.T[0].t,1],[': '+u1(o.T[0].cp)+' ha ('+o.pct(o.T[0].cp,o.T[0].tot)+' % de su área).',0]);
    var fl=parrafo(fr,25,AN-40); put(fl.length*35+48,function(x,y){ caja(x,M,y+16,AN,fl.length*35+32,14,'#E3EAF2'); pinta(x,fl,M+20,y+58,35); });
    pon(cuadros([['Área total',u1(o.tot),'ha · '+nS(o.n)],['Con prioridad (1–7)',u1(o.cp),'ha · '+o.pct(o.cp,o.tot)+' % del área'],['Atrasadas',u1(o.late),'ha · '+nS(o.nlate)+', al '+o.corto,o.nlate]]));
    /* por técnico */
    if(o.tipo==='pie'){
      var Z={t:'Total ('+o.T.length+' técnicos)',n:0,tot:0,cp:0,sp:0,seg:[0,0,0,0,0,0,0]}; o.T.forEach(function(q){Z.n+=q.n;Z.tot+=q.tot;Z.cp+=q.cp;Z.sp+=q.sp;q.seg.forEach(function(a,i){Z.seg[i]+=a;});});
      var L=(o.T.length>1?[Z]:[]).concat(o.T), fs=[]; /* en carta, un poco más compactas: caben dos filas por hoja */ for(var i=0;i<L.length;i+=2)fs.push(L.slice(i,i+2));
      seccion('Área con prioridad por técnico','Cada torta es el área del técnico, agrupada por urgencia: rojo prioridades 1–2, zapote 3–4, amarillo 5–6, azul 7 y gris sin prioridad.',fs.map(function(f){ return {h:C?470:546,d:function(x,y){ y+=12; f.forEach(function(q,k){ var a=M+k*428, s=nS(q.n)+' · '+u1(q.tot)+' ha', ps=o.gr.map(function(g){ var v=g.k?g.p.reduce(function(m,p){return m+q.seg[p-1];},0):q.sp; return {n:g.n,v:v,c:g.k?o.pc[g.k]:SG,l:P?Math.max(1,Math.round(v/q.tot*100))+' %':nf(v,0)}; });
        x.strokeStyle=LI; x.lineWidth=2; rr(x,a+1,y+1,414,C?456:532,16); x.stroke(); tx(x,q.t,a+18,y+41,cabe(q.t,380,25,bo),TI); tx(x,s,a+18,y+69,cabe(s,380,20,fb),GR);
        dona(x,a+208,y+(C?190:222),C?1.26:1.6,ps,q.tot,P?o.pct(q.cp,q.tot)+' %':u1(q.cp),P?'con prioridad':'ha con prioridad',P?11:12.5);
        ps.forEach(function(p,j){ var b=y+(C?326+j*28:398+j*31); caja(x,a+18,b-16,18,18,5,p.c[0]); tx(x,p.n,a+47,b,fb(20),TI); tx(x,p.v>0?u1(p.v)+' ha':'—',a+327,b+1,fh(23),TI,'right'); if(p.v>0)tx(x,o.pct(p.v,q.tot)+' %',a+398,b+1,fh(23),TI,'right'); }); }); }}; }),{partir:1});
    } else {
      var mx=Math.max.apply(null,o.T.map(function(q){return q.tot;}).concat([1]));
      seccion('Área con prioridad por técnico',P?'Cada barra es el 100 % del área del técnico; los colores son las prioridades 1 a 7 y el gris, la parte sin prioridad.':'Cada barra es el área total del técnico; los colores son las prioridades 1 a 7 y el gris, el área sin prioridad.',o.T.map(function(q){
        var tr=tramos(q.seg,q.sp,(P?1:q.tot/mx)*AN,function(a){ if(!P)return u1(a); var v=q.tot?a/q.tot*100:0; return (v>0&&v<1?'<1':Math.round(v))+' %'; },o.pc), d=P?o.pct(q.cp,q.tot)+' % con prioridad':u1(q.cp)+' ha', d2=P?u1(q.cp)+' de '+u1(q.tot)+' ha':o.pct(q.cp,q.tot)+' % de '+u1(q.tot), h=q.hdas.join(', ')+' · '+nS(q.n);
        return {h:80+tr.h,d:function(x,y){ tx(x,q.t,M,y+43,cabe(q.t,AN-mt(d,fh(32))-20,25,bo),TI); tx(x,d,W-M,y+43,fh(32),TI,'right'); tx(x,h,M,y+69,cabe(h,AN-mt(d2,fb(20))-20,20,fb),GR); tx(x,d2,W-M,y+69,fb(20),GR,'right'); tr.d(x,M,y+78); }}; }),{partir:2,fin:leyenda(1,1)});
    }
    /* tabla por prioridad y técnico */
    var S=function(f){return o.T.reduce(function(s,q){return s+f(q);},0);}, CX=[0,1,2,3,4,5,6].map(function(i){return M+180+58*(i+1)-3;}).concat([M+667,M+751,W-M-12]);
    var tz=o.T.concat(o.T.length>1?[{t:'Total',z:1,n:o.n,tot:o.tot,seg:[0,1,2,3,4,5,6].map(function(i){return S(function(q){return q.seg[i];});}),cp:S(function(q){return q.cp;}),sp:S(function(q){return q.sp;}),late:S(function(q){return q.late;})}]:[]);
    seccion('Área por prioridad y técnico (ha)','Debajo de cada nombre: suertes y qué parte de su área total está con prioridad.',tz.map(function(q,j){ return {h:92,d:function(x,y){ if(q.z||j%2){ x.fillStyle=q.z?'#E3EAF2':'#F4F6F2'; x.fillRect(M,y,AN,92); } linea(x,y+90); tx(x,q.t,M+14,y+28,cabe(q.t,190,19,bo),TI); tx(x,nS(q.n),M+14,y+51,fb(17.5),GR); var s=o.pct(q.cp,q.tot)+' % de '+u1(q.tot)+' ha'; tx(x,s,M+14,y+73,cabe(s,166,17.5,fb),GR);
      q.seg.map(function(a){return [a];}).concat([[q.cp,1],[q.late,0,1],[q.sp,1]]).forEach(function(c,i){ var v=c[0]>0||c[1]?u1(c[0]):'—'; tx(x,v,CX[i],y+54,cabe(v,i<7?54:76,23,fh),v==='—'?'#8C988F':c[2]?RO:TI,'right'); }); }}; }),{cab:{h:70,d:function(x,y){ y+=12; caja(x,M,y,AN,58,[12,0],AZ); tx(x,'Técnico',M+14,y+36,bo(20),'#fff'); [1,2,3,4,5,6,7].forEach(function(p){ var a=CX[p-1]-34; caja(x,a,y+12,34,34,9,o.pc[p][0]); tx(x,p,a+17,y+37,fh(22),o.pc[p][1],'center'); });
      [['Con','prioridad'],['Atra-','sadas'],['Sin','prioridad']].forEach(function(t,i){ tx(x,t[0],CX[7+i],y+26,bo(16.5),'#fff','right'); tx(x,t[1],CX[7+i],y+44,bo(16.5),'#fff','right'); }); }}});
    /* por prioridad */
    var mp=Math.max.apply(null,o.pri.map(function(q){return q.a;}).concat([1]));
    seccion('Área por prioridad de riego',nf(o.tot,2)+' ha en '+nS(o.n),o.pri.map(function(q){ return {h:C?40:52,d:function(x,y){ if(C)y-=6; var c=o.pc[q.p]; linea(x,y+(C?44:50)); caja(x,M,y+8,34,34,9,c[0]); tx(x,q.p,M+17,y+33,fh(22),c[1],'center'); var t=q.p===8?'Sin prioridad':o.pdesc[q.p]; tx(x,t,M+48,y+33,cabe(t,292,22,fb),TI); if(q.a>0){ var w=Math.max(3,q.a/mp*348); x.fillStyle=c[0]; if(w>16)caja(x,M+354,y+11,w,28,7,c[0]); else x.fillRect(M+354,y+11,w,28); } tx(x,u1(q.a)+' ha',W-M,y+34,fh(27),TI,'right'); }}; }));
    /* por hacienda */
    var mh=Math.max.apply(null,o.hac.map(function(q){return q.t;}).concat([1]));
    seccion('Área con prioridad por hacienda','Prioridades 1 a 7 (menos de 7 días para riego)',o.hac.map(function(q){ var tr=tramos(q.s,0,q.t/mh*540,u1,o.pc); return {h:(C?6:12)+tr.h,d:function(x,y){ if(C)y-=6; tx(x,q.h,M,y+45,cabe(q.h,152,23,bo),TI); tr.d(x,M+160,y+12); tx(x,u1(q.t)+' ha',W-M,y+46,fh(28),TI,'right'); }}; }),{fin:leyenda(0,0)});
    /* por fecha */
    var F=o.fec, nf0=F.l.length, mf=Math.max.apply(null,F.l.map(function(q){return q.a;}).concat([1])), it=[cuadros([['',u1(F.ve),'ha con fecha vencida',F.ve>0],['',u1(F.se),'ha en los próximos 7 días'],['',u1(F.de),'ha después']])];
    if(nf0)it.push({h:372,d:function(x,y){ var c=AN/nf0, w=Math.min(40,c*.78), sz=Math.min(20,Math.max(9,c*.75)), b=y+290; F.l.forEach(function(q,i){ var a=M+c*(i+.5), h=Math.max(3,q.a/mf*190); x.fillStyle=q.f<F.hoy?'#D7301F':q.f===F.hoy?AZ:'#7FB0DC'; x.fillRect(a-w/2,b-h,w,h);
      [[u1(q.a),b-h-6,fh(sz),TI,'left'],[q.t,b+8,fb(Math.min(18,sz)),GR,'right']].forEach(function(s){ x.save(); x.translate(a+sz*.35,s[1]); x.rotate(-Math.PI/2); tx(x,s[0],0,0,s[2],s[3],s[4]); x.restore(); }); }); x.fillStyle=LI; x.fillRect(M,b,AN,2); }});
    seccion('Área próxima a regar','Por fecha estimada del próximo riego, vista el '+F.dia+'. Rojo = fecha ya pasada · azul oscuro = hoy. No es igual a «Atrasadas», que se cuenta al día del balance.',it);
    var np=pg.length; return pg.map(function(Q,i){ var alt=o.carta?MAX:Y+PIE+8, K=o.carta?2.2:Math.min(2,Math.sqrt(15e6/(W*alt))), cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(alt*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,alt); Q.forEach(function(f){f(x);});
      tx(x,o.nota,M,alt-20,cabe(o.nota,560,18,fb),GR); tx(x,np>1?'Página '+(i+1)+' de '+np:'Producciones Agrícolas CAVI',W-M,alt-20,bo(18),TI,'right'); return cv; });
  }
  /* «Balance por actualizar» (31-dic-2026): lo que debe corregir quien ingresa los datos en Cenicaña. o: {R: BAL.comparar(), dia, B: BAL} */
  function balance(o){
    var pg=[[]], Y=0, R=o.R, B=o.B, FIN=MAX-PIE, sigue=null, j=0, nS=function(n){return n+(n===1?' suerte':' suertes');};
    function put(h,fn){ var y=Y; pg[pg.length-1].push(function(x){fn(x,y);}); Y+=h; }
    function nueva(){ pg.push([]); Y=0; put(84,function(x){ fondo(x,84,8); tx(x,'Balance por actualizar',M,49,fh(34),TI); tx(x,o.dia,W-M,45,bo(20),TI,'right'); }); }
    function libre(h){ if(Y+h<=FIN)return; nueva(); j=0; if(sigue)sigue(); }
    function sec(t,l,cab){ put(64+l.length*25,function(x,y){ tx(x,t,M,y+51,fh(36),TI); l.forEach(function(s,i){ tx(x,s,M,y+79+i*25,cabe(s,AN,20,fb),GR); }); }); if(cab)cab(); }
    function seccion(t,l,cab,alto){ sigue=null; if(Y>350&&Y+64+l.length*25+alto>FIN)nueva(); sec(t,l,cab); j=0; sigue=function(){ sec(t+' (sigue)',l.slice(0,1),cab); }; }
    function total(l,f){ return l.reduce(function(s,q){return s+f(q);},0); } /* una parte que no cabe entera empieza en hoja nueva */
    function cabeza(c){ return function(){ put(66,function(x,y){ y+=20; caja(x,M,y,AN,46,12,AZ); c.forEach(function(k){ tx(x,k[0],k[1],y+30,bo(20),'#fff',k[2]); }); }); }; }
    function franja(x,y,h){ if(j%2){ x.fillStyle='#F4F6F2'; x.fillRect(M,y,AN,h-2); } linea(x,y+h-2); }
    /* encabezado y cuatro cuadros */
    put(180,function(x){ fondo(x,180,10); canas(x,556,172); caja(x,M+1.5,44.5,81,81,20,'#DFEDDB'); x.strokeStyle='#17603A'; x.lineWidth=3; x.stroke();
      x.save(); x.translate(M+19,62); x.scale(46/32,46/32); x.lineWidth=2.2; x.lineCap=x.lineJoin='round'; x.stroke(new Path2D('M16 4c5 6.5 8.5 10.5 8.5 15.500a8.500 8.500 0 0 1-17 0C7.500 14.500 11 10.500 16 4z')); x.restore();
      tx(x,'Programación de riegos',132,38,bo(23),'#17603A'); tx(x,'Balance por actualizar',132,91,cabe('Balance por actualizar',450,50,fh),TI); tx(x,'Balance hídrico al '+o.dia,132,122,cabe('Balance hídrico al '+o.dia,420,20,fb),GR); tx(x,'Edad de 1,5 a 10,5 meses, según el Inventario',132,147,cabe('Edad de 1,5 a 10,5 meses, según el Inventario',420,20,fb),GR); });
    var aF=R.faltan.reduce(function(s,q){return s+q.area;},0);
    put(156,function(x,y){ y+=20; var w=(AN-36)/4; [['No están',R.faltan.length,B.n2(aF)+' ha'],['Renovadas',R.renov.length,'sin actualizar'],['Otros datos',R.otros.length,'por corregir'],['Sin riegos',R.sinr.length,'por revisar']].forEach(function(c,i){ var a=M+i*(w+12); x.strokeStyle=LI; x.lineWidth=2; rr(x,a+1,y+1,w-2,133,14); x.stroke();
      tx(x,c[0],a+16,y+34,bo(22),TI); tx(x,c[1],a+16,y+86,fh(50),TI); tx(x,c[1]===1?'suerte':'suertes',a+16+mt(String(c[1]),fh(50))+7,y+86,fb(20),TI); tx(x,c[2],a+16,y+114,cabe(c[2],w-30,22,fb),TI); }); });
    /* numeración corrida: si una parte no tiene nada, no sale */
    var N=0, num=function(){ return (++N)+'. '; };
    if(R.faltan.length){ var G=B.grupos(R.faltan);
      seccion(num()+'Suertes que no están en el balance',['Hay que agregarlas o registrar su último corte o siembra.'],cabeza([['Suerte',44,'left'],['Sector y variedad',162,'left'],['Edad',494,'center'],['Área ha',654,'right'],['Corte o siembra',858,'right']]),190);
      var s1=cabeza([['Suerte',44,'left'],['Sector y variedad',162,'left'],['Edad',494,'center'],['Área ha',654,'right'],['Corte o siembra',858,'right']]); G.forEach(function(g){ var barra=function(c){ put(64,function(x,y){ y+=12; caja(x,M,y,AN,52,[12,0],'#E3EAF2'); tx(x,g.h+(c?' (sigue)':''),44,y+36,fh(26),AZ); tx(x,nS(g.l.length)+' · '+B.n2(g.a)+' ha',856,y+35,fh(23),AZ,'right'); }); };
        sigue=s1; libre(64+59*g.l.length>FIN-150?190:64+59*g.l.length); barra(); j=0; sigue=function(){ s1(); barra(true); };
        g.l.forEach(function(q){ libre(59); var z=j; put(59,function(x,y){ var k=j; j=z; franja(x,y,59); j=k; tx(x,q.s,44,y+42,cabe(q.s,106,34,fh),TI); tx(x,q.sector,162,y+26,cabe(q.sector,290,22,bo),TI); tx(x,q.variedad,162,y+49,cabe(q.variedad,290,19,fb),GR);
          tx(x,B.n1(q.edad),494,y+27,fh(27),TI,'center'); tx(x,'meses',494,y+50,fb(19),GR,'center'); tx(x,B.n2(q.area),654,y+39,fh(27),TI,'right'); tx(x,B.dmy(q.fecha),858,y+26,bo(22),TI,'right'); tx(x,q.tipo,858,y+49,fb(19),GR,'right'); }); j++; }); }); }
    if(R.renov.length){ var al=function(q){return 16+106+18+28*q.q.length+4;}; seccion(num()+'Renovadas sin actualizar',['En el balance siguen como la soca vieja.'],null,total(R.renov,al));
      R.renov.forEach(function(q){ var h=al(q); libre(h); put(h,function(x,y){ y+=16; var H=h-18, hq=18+28*q.q.length; x.save(); rr(x,M+1,y+1,AN-2,H-2,14); x.clip(); x.fillStyle='#E3EAF2'; x.fillRect(M,y+H-hq,AN,hq); x.restore(); x.strokeStyle=LI; x.lineWidth=2; rr(x,M+1,y+1,AN-2,H-2,14); x.stroke();
        var u=q.sector&&q.sector!==q.hda?q.hda+' · '+q.sector:q.hda; tx(x,q.s,46,y+58,fh(42),TI); tx(x,u,46,y+82,cabe(u,230,19,fb),GR);
        [['Hoy en el balance',q.b1,q.b2,290],['Según el Inventario',q.i1,q.i2,579]].forEach(function(c){ tx(x,c[0],c[3],y+31,fb(19),GR); tx(x,c[1],c[3],y+59,cabe(c[1],272,26,bo),TI); tx(x,c[2],c[3],y+87,cabe(c[2],272,20,fb),TI); });
        q.q.forEach(function(s,i){ tx(x,s,46,y+H-hq+30+i*28,cabe(s,808,21,bo),AZ); }); }); }); }
    if(R.otros.length){ var ao=function(q){ return Math.max(q.sector&&q.sector!==q.hda?62:58,10+30*q.d.length)+(q.nota?31:0); };
      seccion(num()+'Otros datos por corregir',['Todo lo que no coincide entre el balance y el Inventario.'],cabeza([['Suerte',44,'left'],['Hacienda y sector',162,'left'],['Dato',380,'left'],['En el balance',524,'left'],['Inventario',698,'left']]),66+total(R.otros,ao));
      R.otros.forEach(function(q){ var h=ao(q); libre(h); var z=j; put(h,function(x,y){ var k=j; j=z; franja(x,y,h); j=k; var c=y+(h-2-(q.nota?31:0))/2, dos=q.sector&&q.sector!==q.hda; tx(x,q.s,44,c+12,cabe(q.s,106,34,fh),TI); tx(x,q.hda,162,c+(dos?-3:8),cabe(q.hda,206,22,bo),TI); if(dos)tx(x,q.sector,162,c+21,cabe(q.sector,206,19,fb),GR);
        q.d.forEach(function(d,i){ var b=c+8+(i-(q.d.length-1)/2)*30; tx(x,d[0],380,b,fb(22),TI); tx(x,d[1],524,b,cabe(d[1],164,22,fb),TI); tx(x,d[2],698,b,cabe(d[2],164,22,bo),TI); }); if(q.nota)tx(x,q.nota,162,y+h-13,cabe(q.nota,694,19,bo),AZ); }); j++; }); }
    if(R.sinr.length){ var P=7, ar=function(g){ return 68+53*Math.ceil(g.l.length/P); }, GS=B.grupos(R.sinr), n=R.sinr.length; seccion(num()+'Sin riegos registrados',[(n===1?'1 suerte de 4 meses o más aparece':n+' suertes de 4 meses o más aparecen')+' con cero riegos. Revisar si falta registrarlos.','Al lado de cada suerte va su edad en meses.'],null,total(GS,ar));
      GS.forEach(function(g){ var L=g.l.slice(), pri=true; while(L.length){ if(Y+ar({l:L})>FIN&&(L.length<=P*14||Y>400)&&Y+121>FIN)libre(1e4); var q=Math.max(1,Math.min(Math.ceil(L.length/P),Math.floor((FIN-Y-68)/53)));
          (function(l,h,c){ put(h,function(x,y){ y+=12; x.strokeStyle=LI; x.lineWidth=2; rr(x,M+1,y+1,AN-2,h-13,14); x.stroke(); tx(x,g.h+(c?' (sigue)':''),46,y+36,fh(26),AZ); tx(x,nS(g.l.length)+' · '+B.n2(g.a)+' ha',854,y+33,fh(22),AZ,'right');
            var w=(808-7*(P-1))/P; l.forEach(function(s,i){ var a=46+(i%P)*(w+7), b=y+45+Math.floor(i/P)*53, e=s.edad.toLocaleString('es-CO',{maximumFractionDigits:1}), f=fh(28), f2=fb(19), t=mt(s.s,f)+6+mt(e,f2); if(t>w-8){ f=fh(24); f2=fb(16); t=mt(s.s,f)+6+mt(e,f2); } x.strokeStyle=LI; x.lineWidth=2; rr(x,a+1,b+1,w-2,45,10); x.stroke(); tx(x,s.s,a+(w-t)/2,b+34,f,TI); tx(x,e,a+(w+t)/2,b+34,f2,GR,'right'); }); }); })(L.splice(0,q*P),68+53*q,!pri); pri=false; } }); }
    var np=pg.length; return pg.map(function(Q,i){ var K=2.2, cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(MAX*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,MAX); Q.forEach(function(f){f(x);});
      tx(x,'Página '+(i+1)+' de '+np,M,MAX-20,fb(18),GR); tx(x,'Producciones Agrícolas CAVI',W-M,MAX-20,bo(18),TI,'right'); return cv; });
  }
  /* letras cargadas antes de dibujar (sin señal, a los 4 s sigue con las del equipo) */
  var ok=false, fu=document.fonts&&document.fonts.load?Promise.race([Promise.all(['700 30px "Barlow Semi Condensed"','20px "Atkinson Hyperlegible"','700 20px "Atkinson Hyperlegible"'].map(function(f){return document.fonts.load(f);})).catch(function(){}),new Promise(function(r){setTimeout(r,4000);})]):Promise.resolve();
  fu.then(function(){ ok=true; });
  return {tecnico:tecnico,resumen:resumen,balance:balance,fuentes:function(){return fu;},lista:function(){return ok;}};
})();
