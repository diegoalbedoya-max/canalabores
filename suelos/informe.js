/* Análisis de suelos · dibujo de la imagen del mapa que se comparte (26-dic-2026).
   Propuesta aprobada: propuestas-informes/suelos.py
   SUEINF.mapa(o) → un canvas carta vertical de 1980×2563. Aquí solo se dibuja: los textos, las hectáreas y el mapa llegan de MAPA_PNG en suelos.js.
   Las ayudas salieron de aps-app/informe.js; es copia propia: se cambia aquí. */
window.SUEINF=(function(){
  var W=900, H=1165, K=2.2, M=28, AN=W-2*M, FB='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', VE='#17603A', VM='#DFEDDB';
  var me=document.createElement('canvas').getContext('2d');
  function fb(n,g){ return (g?'700 ':'400 ')+n+'px '+FB; } function bo(n){ return fb(n,1); } function fh(n){ return '700 '+n+'px '+FH; }
  function mt(t,f){ me.font=f; return me.measureText(t).width; }
  function tx(x,t,px,py,f,c,al){ x.font=f; x.fillStyle=c; x.textAlign=al||'left'; x.fillText(String(t),px,py); }
  /* baja la letra hasta que quepa; nunca corta el texto */
  function cabe(t,w,n,mk,mn){ while(n>(mn||8)&&mt(t,mk(n))>w)n-=0.5; return mk(n); }
  function rr(x,a,b,w,h,r){ x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
  function caja(x,a,b,w,h,r,c){ x.fillStyle=c; rr(x,a,b,w,h,r); x.fill(); }
  /* Las cañas salen de los mismos dibujos de la app (dibujos.js); si no están, el informe sale sin ellas */
  function traza(x,n){ if(!n||!n.tagName)return; var t=n.tagName.toLowerCase(), g=function(a){ for(var e=n;e&&e.getAttribute;e=e.parentNode){ var v=e.getAttribute(a); if(v!==null)return v; } return null; }; x.save();
    (n.getAttribute('transform')||'').replace(/(translate|rotate|scale)\(([^)]*)\)/g,function(_,k,v){ v=v.trim().split(/[ ,]+/).map(Number); if(k==='translate')x.translate(v[0],v[1]||0); else if(k==='rotate')x.rotate(v[0]*Math.PI/180); else x.scale(v[0],v.length>1?v[1]:v[0]); });
    if(t==='use')traza(x,document.getElementById(n.getAttribute('href').slice(1)));
    else if(t==='path'){ var p=new Path2D(n.getAttribute('d')), f=g('fill'), s=g('stroke'); if(f!=='none'){ x.fillStyle=f||'#000'; x.fill(p); }
      if(s&&s!=='none'){ x.strokeStyle=s; x.lineWidth=+g('stroke-width')||1; x.setLineDash((g('stroke-dasharray')||'').split(/[ ,]+/).filter(Boolean).map(Number)); x.lineDashOffset=+g('stroke-dashoffset')||0; x.stroke(p); } }
    else [].forEach.call(n.children,function(c){traza(x,c);}); x.restore(); }
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('sue-d-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  var IC=['M12 11V5M12 7c0-2 1.500-4 5-4 0 3-2 4-5 4zM12 9C12 7 10.500 5 7 5c0 3 2 4 5 4z','M3 12h18M3 12v8h18v-8M3 16c3-1.500 6 1.500 9 0s6-1.500 9 0']; /* el ícono de la aplicación */
  function renglones(t,w,f){ var L=[], l=''; t.split(' ').forEach(function(p){ var z=l?l+' '+p:p; if(l&&mt(z,f)>w){ L.push(l); l=p; } else l=z; }); if(l)L.push(l); return L; }
  function cabeza(x,o){ fondo(x,180,10); x.save(); x.beginPath(); x.rect(0,0,W,170); x.clip(); canas(x,556,172); x.restore();
    caja(x,M,43,84,84,20,VE); caja(x,M+3,46,78,78,17,VM); x.save(); x.translate(M+17,60); x.scale(50/24,50/24); x.strokeStyle=VE; x.lineWidth=1.7; x.lineCap=x.lineJoin='round'; IC.forEach(function(d){ x.stroke(new Path2D(d)); }); x.restore();
    var u=o.u?' ('+o.u+')':'', n=50; while(n>20&&mt(o.n,fh(n))+mt(u,fh(n*.62))>430)n-=0.5; tx(x,'Análisis de suelos',132,39,bo(21),VE); tx(x,o.n,132,91,fh(n),TI); if(u)tx(x,u,132+mt(o.n,fh(n)),91,fh(n*.62),TI);
    n=20; while(n>12&&mt(o.lugar,bo(n))+mt(o.modo,fb(n))>437)n-=0.5; tx(x,o.lugar,132,120,bo(n),TI); tx(x,o.modo,132+mt(o.lugar,bo(n)),120,fb(n),GR); tx(x,'Producciones Agrícolas CAVI',132,145,fb(20),GR); }
  /* un cuadro por rango: nombre, hectáreas y porcentaje */
  function cuadros(x,o,y){ var n=o.k.length, g=n>4?8:12, w=(AN-g*(n-1))/n, a=21, b=38;
    while(a>11&&o.k.some(function(c){return mt(c.n,bo(a))+(c.r?mt(' '+c.r,fb(a)):0)>w-12;}))a-=0.5;
    while(b>16&&o.k.some(function(c){return mt(c.ha,fh(b))+mt(' ha',fh(b*.58))>w-12;}))b-=0.5;
    o.k.forEach(function(c,i){ var q=M+i*(w+g), m=q+w/2, z, l; x.save(); rr(x,q,y,w,127,14); x.clip(); x.fillStyle='#EEF1EC'; x.fillRect(q,y,w,127); x.fillStyle=c.c; x.fillRect(q,y,w,12); x.restore();
      z=mt(c.n,bo(a)); l=m-(z+(c.r?mt(' '+c.r,fb(a)):0))/2; tx(x,c.n,l,y+41,bo(a),TI); if(c.r)tx(x,' '+c.r,l+z,y+41,fb(a),GR);
      z=mt(c.ha,fh(b)); l=m-(z+mt(' ha',fh(b*.58)))/2; tx(x,c.ha,l,y+82,fh(b),TI); tx(x,' ha',l+z,y+82,fh(b*.58),TI); tx(x,c.p,m,y+110,bo(20),TI,'center'); }); }
  function mapa(o){ var cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(H*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,H+1);
    cabeza(x,o); cuadros(x,o,196);
    var f=fb(16), sa=o.sin?'Sin análisis.':'', an=sa?26+mt(sa+' ',bo(16)):0, R=renglones(o.nota,AN-an,f); if(an&&R.length>1){ var l1=R[0]; R=[l1].concat(renglones(o.nota.slice(l1.length+1),AN,f)); }
    var y=337, h=H-y-20*R.length-46, m=o.mapa(AN,h,K);
    x.save(); rr(x,M,y,AN,h,14); x.clip(); x.drawImage(m,M,y,AN,h); x.restore(); x.strokeStyle=LI; x.lineWidth=1.5; rr(x,M,y,AN,h,14); x.stroke();
    y+=h+23; if(sa){ x.save(); rr(x,M,y-13,20,14,3); x.clip(); x.fillStyle='#E4E7E0'; x.fillRect(M,y-13,20,14); x.strokeStyle='#9FA99F'; x.lineWidth=1.6; x.beginPath(); for(var i=-14;i<20;i+=5){ x.moveTo(M+i,y+1); x.lineTo(M+i+14,y-13); } x.stroke(); x.restore(); tx(x,sa,M+26,y,bo(16),TI); }
    R.forEach(function(t,i){ tx(x,t,i?M:M+an,y+i*20,f,GR); });
    tx(x,o.gen[0],M,H-12,f,GR); tx(x,o.gen[1],W-M,H-12,cabe(o.gen[1],500,16,fb),GR,'right'); return cv; }
  return {mapa:mapa};
})();
