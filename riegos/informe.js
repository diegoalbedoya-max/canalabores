/* Programación de riegos · dibujo del informe por técnico (26-dic-2026). Propuesta aprobada: propuestas-informes/riegos.py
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
  /* letras cargadas antes de dibujar (sin señal, a los 4 s sigue con las del equipo) */
  var ok=false, fu=document.fonts&&document.fonts.load?Promise.race([Promise.all(['700 30px "Barlow Semi Condensed"','20px "Atkinson Hyperlegible"','700 20px "Atkinson Hyperlegible"'].map(function(f){return document.fonts.load(f);})).catch(function(){}),new Promise(function(r){setTimeout(r,4000);})]):Promise.resolve();
  fu.then(function(){ ok=true; });
  return {tecnico:tecnico,fuentes:function(){return fu;},lista:function(){return ok;}};
})();
