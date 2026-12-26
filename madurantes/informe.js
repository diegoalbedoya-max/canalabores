/* Madurantes · dibujo del informe que se comparte: imagen y PDF (26-dic-2026). Propuesta aprobada: propuestas-informes/madurantes.py
   MADINF.informe(o) → [canvas], hojas carta horizontal de 2200×1700. Aquí solo se dibuja: los textos y las cifras llegan listos de informeDe() en madurantes.js.
   El detalle por suerte conserva las columnas y el orden de siempre (él, 26-dic): solo cambiaron los colores.
   Las ayudas salieron de formulaciones-app/informe.js; es copia propia: se cambia aquí. */
window.MADINF=(function(){
  var W=1400, H=1082, K=2200/1400, M=28, AN=W-2*M, LIM=1022, FB='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', VE='#17522E', VC='#E7F0E6', VM='#DFEDDB';
  var EST={vencido:['#B3261E','#fff'],semana:['#EE5A2B',TI],urgente:['#F2A33A',TI],proximo:['#F2D04B',TI],programado:['#DDE2DE',TI],aplicada:['#1F5C3A','#fff'],atr:['#FCE8E6','#B3261E'],restr:['#5B7083','#fff'],sin:['#E1E6E2',GR]};
  var EDAD={rojo:['#FCE8E6','#B3261E'],amar:['#FDF0C4','#5A3E00'],verde:[VC,VE],nada:['#E1E6E2',GR]};
  var me=document.createElement('canvas').getContext('2d');
  function fb(n,g){ return (g?'700 ':'400 ')+n+'px '+FB; } function bo(n){ return fb(n,1); } function fh(n){ return '700 '+n+'px '+FH; }
  function mt(t,f){ me.font=f; return me.measureText(t).width; }
  function tx(x,t,px,py,f,c,al){ x.font=f; x.fillStyle=c; x.textAlign=al||'left'; x.fillText(String(t),px,py); }
  /* baja la letra hasta que quepa; nunca corta el texto */
  function cabe(t,w,n,mk,mn){ while(n>(mn||9)&&mt(t,mk(n))>w)n-=0.5; return mk(n); }
  function rr(x,a,b,w,h,r){ var q=typeof r==='number'?[r,r]:r; x.beginPath(); x.moveTo(a+q[0],b); x.arcTo(a+w,b,a+w,b+h,q[0]); x.arcTo(a+w,b+h,a,b+h,q[1]); x.arcTo(a,b+h,a,b,q[1]); x.arcTo(a,b,a+w,b,q[0]); x.closePath(); }
  function caja(x,a,b,w,h,r,c){ x.fillStyle=c; rr(x,a,b,w,h,r); x.fill(); }
  function linea(x,y){ x.fillStyle=LI; x.fillRect(M,y,AN,1.5); }
  function partes(t,f,w){ var o=[], l=''; t.split(' · ').forEach(function(p){ var s=l?l+' · '+p:p; if(l&&mt(s,f)>w){ o.push(l); l=p; } else l=s; }); if(l)o.push(l); return o; }
  /* Las cañas salen de los mismos dibujos de la app (dibujos.js); si no están, el informe sale sin ellas */
  function traza(x,n){ if(!n||!n.tagName)return; var t=n.tagName.toLowerCase(), g=function(a){ for(var e=n;e&&e.getAttribute;e=e.parentNode){ var v=e.getAttribute(a); if(v!==null)return v; } return null; }; x.save();
    (n.getAttribute('transform')||'').replace(/(translate|rotate|scale)\(([^)]*)\)/g,function(_,k,v){ v=v.trim().split(/[ ,]+/).map(Number); if(k==='translate')x.translate(v[0],v[1]||0); else if(k==='rotate')x.rotate(v[0]*Math.PI/180); else x.scale(v[0],v.length>1?v[1]:v[0]); });
    if(t==='use')traza(x,document.getElementById(n.getAttribute('href').slice(1)));
    else if(t==='path'){ var p=new Path2D(n.getAttribute('d')), f=g('fill'), s=g('stroke'); if(f!=='none'){ x.fillStyle=f||'#000'; x.fill(p); }
      if(s&&s!=='none'){ x.strokeStyle=s; x.lineWidth=+g('stroke-width')||1; x.setLineDash((g('stroke-dasharray')||'').split(/[ ,]+/).filter(Boolean).map(Number)); x.lineDashOffset=+g('stroke-dashoffset')||0; x.stroke(p); } }
    else [].forEach.call(n.children,function(c){traza(x,c);}); x.restore(); }
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('mad-d-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  /* título de columna en dos renglones: se parte en el último espacio */
  function titulo(t,w,n){ var i=t.lastIndexOf(' '); return i<0||mt(t,bo(n))<=w?[t]:[t.slice(0,i),t.slice(i+1)]; }
  /* en dos renglones: variedades dobles (por la barra) y nombres largos de sector o planta (por el espacio más parejo) */
  function dobles(v,k){ v=String(v); if(k==='nombre'){ if(mt(v,fb(17))<=128)return [v]; var q=v.split(' '), m=1e9, o=[v]; for(var i=1;i<q.length;i++){ var a=q.slice(0,i).join(' '), b=q.slice(i).join(' '), z=Math.max(mt(a,fb(14)),mt(b,fb(14))); if(z<m){ m=z; o=[a,b]; } } return o; }
    var p=v.split('/'); if(p.length<2)return [v]; var c=Math.ceil(p.length/2); return [p.slice(0,c).join('/')+'/',p.slice(c).join('/')]; }

  /* Ancho de cada columna según lo que trae; si no cabe todo, baja la letra de toda la tabla */
  function columnas(o){
    var R=[]; o.secs.forEach(function(s){ R=R.concat(s.filas); });
    for(var n=17;;n-=0.5){ var pd=n>15.5?6:4, C=o.cols.map(function(c,j){ var w=0, t=c.t;
        R.forEach(function(r){ var v=r.v[j], z;
          if(c.k==='lote')z=mt(v,fh(n*1.35)); else if(c.k==='estado')z=Math.max(mt(v[0],bo(n-1.5))+18,v[1]?mt(v[1],fb(n-4)):0); else if(c.k==='semana')z=Math.max(mt(v[0],bo(n)),v[1]?mt(v[1],fb(n-3.5)):0);
          else if(c.k==='variedad'||c.k==='nombre'){ var d=dobles(v,c.k); z=d.length>1?Math.max(mt(d[0],fb(n-3)),mt(d[1],fb(n-3))):mt(v,fb(n)); } else if(c.k==='edad'||c.k==='fmad')z=mt(v,bo(n))+12; else z=mt(v,c.k==='dosis'?bo(n):fb(n));
          w=Math.max(w,z); });
        titulo(t,w,n-1).forEach(function(l){ w=Math.max(w,mt(l,bo(n-1))); }); return {c:c,w:w+2*pd+(j?0:10)}; });
      var s=C.reduce(function(a,c){return a+c.w;},0);
      if(s<=AN||n<=11){ var e=(AN-s)/C.length, q=M; if(e<0)C.forEach(function(c){ c.w*=AN/s; }); C.forEach(function(c){ c.x=q; if(e>0)c.w+=e; q+=c.w; }); return {n:n,pd:pd,C:C}; } } }

  function informe(o){
    var pg=[{f:[]}], Y=0, T=columnas(o), n=T.n, pd=T.pd;
    function put(h,fn){ var y=Y; pg[pg.length-1].f.push(function(x){ fn(x,y); }); Y+=h; }
    function nueva(){ pg.push({f:[]}); Y=0; put(80,function(x){ fondo(x,66,8); var d=o.zona+' · OSA '+o.osa; tx(x,'Madurante · '+o.titulo,M,40,fh(30),TI); tx(x,d,W-M,36,bo(20),TI,'right'); prueba(x,W/2); }); }
    function cabe2(h){ return Y+h<=LIM; }
    function prueba(x,cx){ if(!o.prueba)return; caja(x,cx-95,14,190,32,16,'#FDECEA'); tx(x,'DATOS DE PRUEBA',cx,36,bo(18),'#B3261E','center'); }
    /* encabezado */
    put(144,function(x){ fondo(x,144,8); canas(x,1056,138); caja(x,M,26,84,84,20,'#17603A'); caja(x,M+3,29,78,78,17,VM); x.save(); x.translate(M+17,43); x.scale(50/24,50/24); x.strokeStyle='#17603A'; x.lineWidth=1.8; x.lineCap=x.lineJoin='round'; x.stroke(new Path2D('M12 21V8M12 8c0-3 2-5 5-5 0 3-2 5-5 5zM12 12c0-3-2-5-5-5 0 3 2 5 5 5z')); x.restore();
      tx(x,'Programación de madurante',132,28,bo(23),'#17603A'); tx(x,o.titulo,132,73,fh(42),TI); tx(x,o.zona,132,100,bo(20),TI); tx(x,' · OSA '+o.osa,132+mt(o.zona,bo(20)),100,fb(20),GR); tx(x,'Producciones Agrícolas CAVI',132,123,fb(20),GR); prueba(x,W/2+100); });
    /* cuadros */
    put(87,function(x,y){ y+=12; var u=[1,1,1.32,1.06], s=(AN-36)/4.38, q=M; o.cuadros.forEach(function(c,i){ var w=u[i]*s, a=mt(c[0],fh(38)), b=c[1]?mt(' '+c[1],fh(23)):0, z=q+(w-a-b)/2; caja(x,q,y,w,75,16,VC); tx(x,c[0],z,y+38,fh(38),VE); if(c[1])tx(x,' '+c[1],z+a,y+38,fh(23),VE); tx(x,c[2],q+w/2,y+62,cabe(c[2],w-16,20,fb),TI,'center'); q+=w+12; }); });
    var pl=partes(o.param,fb(18),AN); put(10+pl.length*24+(o.aparte?26:0),function(x,y){ pl.forEach(function(l,i){ tx(x,l,M,y+25+i*24,cabe(l,AN,18,fb),GR); }); if(o.aparte)tx(x,o.aparte,M,y+25+pl.length*24,bo(18),TI); });
    /* área por estado */
    var ha=o.estados.reduce(function(s,e){return s+e.ha;},0), sb=(AN-3*Math.max(0,o.estados.filter(function(e){return e.ha>0;}).length-1));
    var le=[[]], lw=0; o.estados.forEach(function(e){ e.chico=!(ha&&sb*e.ha/ha>=70); var t=e.t+(e.chico&&e.ha>0?' · '+e.haT+' ha':''), w=28+mt(t,fb(18))+20; if(lw+w>AN+20&&lw){ le.push([]); lw=0; } le[le.length-1].push([e,t,w]); lw+=w; });
    if(ha>0)put(40,function(x,y){ var q=M; o.estados.forEach(function(e){ if(!(e.ha>0))return; var w=sb*e.ha/ha, c=EST[e.k]; caja(x,q,y+4,w,36,Math.min(3,w/2),c[0]); if(!e.chico)tx(x,e.haT+' ha',q+w/2,y+31,fh(24),c[1],'center'); q+=w+3; }); });
    put(6+le.length*27,function(x,y){ le.forEach(function(l,i){ var q=M; l.forEach(function(e){ caja(x,q,y+9+i*27,20,20,5,EST[e[0].k][0]); tx(x,e[1],q+28,y+25+i*27,fb(18),TI); q+=e[2]; }); }); });
    /* totales por mes: el área va escrita sobre su barra (él, 26-dic) */
    var mc=o.meses.cols, np=mc.length, pw=np>3?118:155, ax=M+400, aw=AN-400-pw*np-12, mx=Math.max.apply(null,o.meses.filas.map(function(f){return f.ha;}).concat([1]));
    function px(i){ return W-M-pw*(np-i)+pw/2; }
    function cabM(){ put(44,function(x,y){ caja(x,M,y,AN,44,[12,0],AZ); tx(x,'Mes',M+14,y+28,bo(18),'#fff'); tx(x,'Suertes',M+327,y+28,bo(18),'#fff','center'); tx(x,'Área ha',ax+12,y+28,bo(18),'#fff'); mc.forEach(function(t,i){ tx(x,t[0],px(i),y+18,bo(18),'#fff','center'); tx(x,t[1],px(i),y+37,bo(18),'#fff','center'); }); }); }
    put(40,function(x,y){ tx(x,'Totales por mes de aplicación',M,y+32,fh(28),TI); }); cabM();
    o.meses.filas.concat([o.meses.total]).forEach(function(f,i){ var tot=i===o.meses.filas.length; if(!cabe2(36)){ nueva(); cabM(); }
      put(36,function(x,y){ if(tot){ x.fillStyle='#E3EAF2'; x.fillRect(M,y,AN,36); } linea(x,y+34.5); tx(x,f.t,M+14,y+24,bo(20),TI); tx(x,f.n,M+327,y+26,fh(24),TI,'center'); if(!tot&&f.ha>0)caja(x,ax,y+2.5,Math.max(8,aw*f.ha/mx),30,7,'#B9DBBB'); tx(x,f.haT,ax+12,y+26,fh(24),TI); f.p.forEach(function(v,j){ tx(x,v,px(j),y+26,fh(24),TI,'center'); }); }); });
    /* detalle por suerte */
    function cab(){ put(44,function(x,y){ caja(x,M,y,AN,44,[12,0],AZ); T.C.forEach(function(c,j){ var a=c.c.a, q=a==='r'?c.x+c.w-pd:a==='c'?c.x+c.w/2:c.x+pd+(j?0:10), al=a==='r'?'right':a==='c'?'center':'left', l=titulo(c.c.t,c.w-2*pd,n-1); l.forEach(function(t,i){ tx(x,t,q,y+(l.length>1?19+i*17:28),cabe(t,c.w-2*pd+2,n-1,bo),'#fff',al); }); }); }); }
    function sec(s,k){ put(38,function(x,y){ x.fillStyle=VM; x.fillRect(M,y,AN,36.5); linea(x,y+36.5); tx(x,s.t,M+16,y+28,fh(25),VE); tx(x,k?'continuación':s.sub,W-M-16,y+25,bo(17),VE,'right'); }); }
    function fila(r){ put(36,function(x,y){ var ce=EST[r.k]; x.fillStyle=ce[0]; x.fillRect(M,y,7,34.5); linea(x,y+34.5);
      T.C.forEach(function(c,j){ var v=r.v[j], k=c.c.k, a=c.c.a, w=c.w-2*pd-(j?0:10), q=a==='r'?c.x+c.w-pd:a==='c'?c.x+c.w/2:c.x+pd+(j?0:10), al=a==='r'?'right':a==='c'?'center':'left', d;
        if(k==='lote')tx(x,v,q,y+25,cabe(v,w,n*1.35,fh),TI);
        else if(k==='edad'||k==='fmad'){ d=k==='edad'?EDAD[r.e]:EDAD.verde; if(!v)return; caja(x,c.x+pd,y+3.5,c.w-2*pd,28,7,d[0]); tx(x,v,q,y+23.5,cabe(v,w-6,n,bo),d[1],'center'); }
        else if(k==='semana'){ tx(x,v[0],q,y+(v[1]?16:23.5),cabe(v[0],w,n,bo),TI); if(v[1])tx(x,v[1],q,y+30.5,cabe(v[1],w,n-3.5,fb),GR); }
        else if(k==='estado'){ d=Math.min(w,mt(v[0],bo(n-1.5))+18); caja(x,q,y+(v[1]?2:4.5),d,v[1]?18.5:26,v[1]?9:13,ce[0]); tx(x,v[0],q+d/2,y+(v[1]?16:23),cabe(v[0],w-12,v[1]?Math.min(14.5,n-1.5):n-1.5,bo),ce[1],'center'); if(v[1])tx(x,v[1],q,y+31.5,cabe(v[1],w,n-4,fb),TI); }
        else if((k==='variedad'||k==='nombre')&&(d=dobles(v,k)).length>1)d.forEach(function(t,i){ tx(x,t,q,y+15.5+i*15,cabe(t,w,n-3,fb),TI); });
        else tx(x,v,q,y+23.5,cabe(v,w,n,k==='dosis'?bo:fb),TI,al); }); }); }
    if(!o.secs.length)return pinta(o,pg);
    if(!cabe2(14+44+38+36))nueva(); else put(14,function(){}); cab();
    o.secs.forEach(function(s){ if(!cabe2(38+36)){ nueva(); cab(); } sec(s); s.filas.forEach(function(r){ if(!cabe2(36)){ nueva(); cab(); sec(s,1); } fila(r); }); });
    return pinta(o,pg); }
  function pie(x,o,i,np){ var q=M, y=1045; function ley(t,l){ tx(x,t,q,y,bo(14.5),TI); q+=mt(t,bo(14.5))+12; l.forEach(function(e){ caja(x,q,y-13,15,15,4,e[0]); tx(x,e[1],q+20,y,fb(14.5),GR); q+=20+mt(e[1],fb(14.5))+12; }); q+=10; }
    ley('Estado',o.leyenda.map(function(e){return [EST[e[0]][0],e[1]];})); ley('Edad actual',[['#B3261E','pasó edad cosecha'],['#E0A800','≤ 1 mes'],['#17603A','falta más']]);
    tx(x,o.nota,M,y+21,cabe(o.nota,AN-200,14.5,fb),GR); tx(x,'Página '+(i+1)+' de '+np,W-M,y,bo(14.5),TI,'right'); tx(x,'Generado '+o.gen,W-M,y+21,fb(14.5),GR,'right'); }
  function pinta(o,pg){ return pg.map(function(P,i){ var cv=document.createElement('canvas'); cv.width=2200; cv.height=1700; var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,H+1); P.f.forEach(function(f){ f(x); }); pie(x,o,i,pg.length); return cv; }); }
  /* letras cargadas antes de dibujar (sin señal, a los 4 s sigue con las del equipo) */
  var ok=false, fu=document.fonts&&document.fonts.load?Promise.race([Promise.all(['700 30px "Barlow Semi Condensed"','20px "Atkinson Hyperlegible"','700 20px "Atkinson Hyperlegible"'].map(function(f){return document.fonts.load(f);})).catch(function(){}),new Promise(function(r){setTimeout(r,4000);})]):Promise.resolve();
  fu.then(function(){ ok=true; });
  return {informe:informe,fuentes:function(){return fu;}};
})();
