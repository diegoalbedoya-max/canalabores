/* Formulaciones · dibujo del informe que se comparte: imagen y PDF (26-dic-2026). Propuesta aprobada: propuestas-informes/formulaciones.py
   FORINF.hoja(o) → [canvas]. Aquí solo se dibuja: los textos y las cifras llegan listos de informeDe() en formulaciones.js.
   carta=true: hojas tamaño carta para el PDF; si no, una sola imagen (se parte solo si pasa de ALTO).
   Las ayudas salieron de riegos-app/informe.js; es copia propia: se cambia aquí. */
window.FORINF=(function(){
  var W=900, M=28, AN=W-2*M, MAX=1165, PIE=58, FB='"Atkinson Hyperlegible","Segoe UI",Roboto,Arial,sans-serif', FH='"Barlow Semi Condensed","Arial Narrow",sans-serif';
  var TI='#15201A', GR='#4A574E', AZ='#17324D', LI='#D5DCD2', RO='#B3372C', CB='#F4F6F2';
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
  function canas(x,a,b){ [['maco',40,.5,1],['maco',98,.62,-1],['ca',156,.3,1],['ca',204,.33,-1],['cm',252,.33,1],['cm',300,.34,-1]].forEach(function(c){ var n=document.getElementById('for-d-'+c[0]); if(!n)return; x.save(); x.translate(a+c[1],b); x.scale(c[3]*c[2],c[2]); traza(x,n); x.restore(); }); }
  function fondo(x,h,l){ var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#F7F9F5'); g.addColorStop(1,'#DFE8E0'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle=AZ; x.fillRect(0,h-l,W,l); }
  var ALTO=3800;
  function env(t,f,w){ var o=[], l=''; String(t).split(/\s+/).forEach(function(p){ if(!p)return; var s=l?l+' '+p:p; if(l&&mt(s,f)>w){ o.push(l); l=p; } else l=s; }); if(l)o.push(l); return o.length?o:['']; }
  /* nombre largo en dos renglones parejos */
  function dos(t,n,w,mk){ var p=String(t).split(/\s+/), m=1e9, o=[String(t)]; for(var i=1;i<p.length;i++){ var a=p.slice(0,i).join(' '), b=p.slice(i).join(' '), k=Math.max(mt(a,mk(n)),mt(b,mk(n))); if(k<m){ m=k; o=[a,b]; } } return o; }
  function marco(x,a,b,w,h,r,c,l){ x.strokeStyle=c; x.lineWidth=l; rr(x,a+l/2,b+l/2,w-l,h-l,r); x.stroke(); }
  /* en carta, si apretando un poco las filas sobra una hoja (p. ej. la que traía solo la firma), se aprieta */
  function hoja(o){ var a=arma(o,0); if(!o.carta||a.length<2)return pinta(o,a); var b=arma(o,1); return pinta(o,b.length<a.length?b:a); }
  function arma(o,den){
    var pg=[{f:[],h:0}], Y=0, C=o.col, D=o.claro, TOPE=o.carta?MAX:ALTO;
    function put(h,fn){ var y=Y; if(fn)pg[pg.length-1].f.push(function(x){ fn(x,y); }); Y+=h; pg[pg.length-1].h=Y; }
    function esp(h){ return Y+h>TOPE-PIE; }
    function nueva(){ pg.push({f:[],h:0}); Y=0; put(84,function(x){ fondo(x,84,8); var d='Formulada: '+o.fecha, t=o.nombre+' · continuación'; tx(x,d,W-M,45,bo(20),TI,'right'); tx(x,t,M,49,cabe(t,AN-mt(d,bo(20))-24,32,fh),TI); }); }
    function pon(h,fn){ if(esp(h))nueva(); put(h,fn); }
    function sec(t,d){ put(56,function(x,y){ tx(x,t,M,y+49,cabe(t,AN-mt(d,fh(30))-18,36,fh),TI); tx(x,d,W-M,y+49,fh(30),TI,'right'); }); }
    /* tabla: título, encabezado y filas; en hoja nueva se repiten. cs: [texto, x, alineación, ancho] */
    function tabla(t,d,cs,hc,filas){
      function cab(){ put(hc+12,function(x,y){ y+=12; caja(x,M,y,AN,hc,12,AZ); cs.forEach(function(c){ var f=cabe(c[0],c[3],c[5]||20,bo,16), l=c[4]&&mt(c[0],f)>c[3]?dos(c[0],16,c[3],bo):[c[0]], z=l.length>1?10:0; l.forEach(function(s,i){ tx(x,s,c[1],y+(c[4]?hc/2-2:hc/2+7)-z+i*18,l.length>1?cabe(s,c[3],16,bo):f,'#fff',c[2]); }); if(c[4])tx(x,c[4],c[1],y+hc/2+18+z*.8,fb(18),'#fff',c[2]); }); }); }
      if(esp(56+hc+12+(filas[0]?filas[0].h:0)))nueva(); sec(t,d); cab();
      filas.forEach(function(q,i){ if(esp(q.h)){ nueva(); sec(t+' (continúa)',d); cab(); } put(q.h,function(x,y){ if(i%2&&!q.liso){ x.fillStyle=CB; x.fillRect(M,y,AN,q.h); } linea(x,y+q.h-2); x.fillStyle=q.c||C; x.fillRect(M,y,7,q.h-2); q.d(x,y,(q.h-2)/2); }); }); }

    /* encabezado */
    var TT=[o.tipo].concat(o.etapa?[o.etapa]:[]), TC=[]; o.tecs.forEach(function(n,i){ var l=TC[TC.length-1], s=n+(i<o.tecs.length-1?',':''); if(l&&mt(l+' '+s,bo(25))<=400)TC[TC.length-1]=l+' '+s; else TC.push(s); });
    var ea=18+28+52*TT.length+25+30*TC.length+18, eh=Math.max(180,ea+10);
    put(eh,function(x){ fondo(x,eh,10); x.save(); x.beginPath(); x.rect(0,0,W,eh-10); x.clip(); canas(x,556,eh-8); x.restore();
      var c=(eh-10)/2, y=c-(ea-36)/2; caja(x,M,c-42,84,84,20,C); x.save(); x.translate(M+16,c-26); x.scale(52/24,52/24); x.strokeStyle='#fff'; x.lineWidth=1.8; x.lineCap=x.lineJoin='round'; o.ico.forEach(function(p){ x.stroke(new Path2D(p)); }); x.restore();
      tx(x,'Formulación'+(o.carta?' · Producciones Agrícolas CAVI':''),132,y+22,bo(23),C); TT.forEach(function(t,i){ tx(x,t,132,y+68+i*52,cabe(t,440,50,fh),TI); }); y+=28+52*TT.length;
      tx(x,'Zona Norte · '+o.quien,132,y+19,fb(20),GR); TC.forEach(function(l,i){ tx(x,l,132,y+48+i*30,cabe(l,420,25,bo),TI); });
      if(o.prueba){ caja(x,W-M-190,14,190,34,17,'#FDECEA'); tx(x,'DATOS DE PRUEBA',W-M-95,38,bo(18),RO,'center'); } });
    if(o.parcial){ var pa=env(o.parcial,fb(21),AN-36); put(30+pa.length*27,function(x,y){ caja(x,M,y+14,AN,16+pa.length*27,12,'#E3EAF2'); pa.forEach(function(l,i){ tx(x,l,M+18,y+43+i*27,fb(21),AZ); }); }); }
    /* fecha de formulación */
    put(132,function(x,y){ y+=20; caja(x,M,y,AN,112,16,'#FFF1C2'); marco(x,M,y,AN,112,15,'#E3A917',3); tx(x,'Fecha de formulación',M+23,y+36,bo(21),TI); tx(x,o.fecha,M+23,y+90,cabe(o.fecha,AN-46,52,fh),TI); });
    /* fórmula ajustada */
    if(o.ajuste){ var cs=[]; o.ajuste.cambios.forEach(function(c){ env(c,bo(24),AN-86).forEach(function(l,i){ cs.push([l,!i]); }); }); var s2=env(o.ajuste.sub,fb(22),AN-46), ha=62+s2.length*28+cs.length*31+10;
      put(ha+14,function(x,y){ y+=14; caja(x,M,y,AN,ha,16,'#FBE9E7'); marco(x,M,y,AN,ha,15,RO,3); tx(x,o.ajuste.t,M+23,y+44,cabe(o.ajuste.t,AN-46,32,fh),RO); s2.forEach(function(l,i){ tx(x,l,M+23,y+73+i*28,fb(22),TI); }); var z=y+73+s2.length*28+3; cs.forEach(function(c,i){ if(c[1])tx(x,'•',M+30,z+i*31,bo(24),TI); tx(x,c[0],M+52,z+i*31,bo(24),TI); }); }); }
    /* nombre */
    var nl=env(o.nombre,fh(40),AN); put(18+nl.length*43,function(x,y){ nl.forEach(function(l,i){ tx(x,l,M,y+52+i*43,cabe(l,AN,40,fh),TI); }); });
    /* parte del área, con su mapa */
    if(o.parte){ var P=o.parte, av=env(P.aviso,fb(22),AN-46), dn=P.donde?env('Dónde va: '+P.donde,bo(24),AN-46):[], h1=50+12+av.length*29+dn.length*31, ms=P.mapas.length?P.mapas:[null];
      ms.forEach(function(m,k){ var tm=m?env(m.t,bo(24),AN-46):[], h=(k?14:h1)+tm.length*31+(m?m.h+24:0)+12;
        if(esp(h+14))nueva(); put(h+14,function(x,y){ y+=14; var z=y+(k?14:h1); if(!k){ caja(x,M,y,AN,50,[15,0],C); tx(x,P.t,M+22,y+37,cabe(P.t,AN-44,32,fh),'#fff'); av.forEach(function(l,i){ tx(x,l,M+22,y+82+i*29,fb(22),TI); }); dn.forEach(function(l,i){ tx(x,l,M+22,y+84+av.length*29+i*31,bo(24),TI); }); }
          tm.forEach(function(l,i){ tx(x,l,M+22,z+23+i*31,bo(24),TI); });
          if(m){ x.save(); x.translate(M+4,z+tm.length*31+12); [0,1].forEach(function(v){ m.pz.forEach(function(q){ if(!!q.on!==!!v)return; x.beginPath(); q.r.forEach(function(p,i){ if(i)x.lineTo(p[0],p[1]); else x.moveTo(p[0],p[1]); }); x.closePath(); x.fillStyle=q.on?C:'#E4E8E3'; x.fill(); x.lineWidth=3; x.lineJoin='round'; x.strokeStyle=q.on?'#fff':'#8C988F'; x.stroke(); }); });
            m.pz.forEach(function(q){ if(!q.an)return; q.txt.some(function(t){ var f=fh(q.on?30:21); if(mt(t,f)>q.an)return false; tx(x,t,q.c[0],q.c[1]+(q.on?10:7),f,q.on?'#fff':TI,'center'); return true; }); });
            x.fillStyle=TI; x.beginPath(); x.moveTo(800,14); x.lineTo(812,46); x.lineTo(800,38); x.lineTo(788,46); x.closePath(); x.fill(); tx(x,'N',800,70,fh(22),TI,'center'); x.restore(); }
          marco(x,M,y,AN,h,15,C,3); }); }); }
    /* cómo se aplica */
    var mb=[]; (o.metodo.b||[]).forEach(function(t){ env(t,bo(25),AN-40).forEach(function(l){ mb.push(l); }); }); var mh=(o.metodo.chico?32:0)+44+mb.length*31+24;
    pon(mh+16,function(x,y){ y+=16; caja(x,M,y,AN,mh,16,C); var z=y+13; if(o.metodo.chico){ tx(x,o.metodo.chico,M+20,z+24,bo(25),'#fff'); z+=32; } tx(x,o.metodo.a,M+20,z+36,cabe(o.metodo.a,AN-40,38,fh),'#fff'); mb.forEach(function(l,i){ tx(x,l,M+20,z+70+i*31,bo(25),'#fff'); }); });
    pon(116,function(x,y){ y+=14; var w=(AN-24)/3; o.kpi.forEach(function(k,i){ var a=M+i*(w+12); caja(x,a,y,w,102,16,D); tx(x,k[0],a+w/2,y+55,cabe(k[0],w-20,48,fh),C,'center'); tx(x,k[1],a+w/2,y+86,cabe(k[1],w-16,22,fb),TI,'center'); }); });

    function suertes(b){ tabla('Suertes',b.d,[['Lote',46,'left',96],['Sector y suerte',162,'left',250],['Variedad',554,'center',230],['Área ha',772,'center',170]],46,b.L.map(function(s){ var va=String(s.va||'').split('/').map(function(v,i,l){ return v.trim()+(i<l.length-1?'/':''); }), v2=mt(va.join(''),fb(23))>236; if(!v2)va=[va.join('')]; return {h:Math.max(den?60:66,(den?8:16)+va.length*27),d:function(x,y,m){
      tx(x,s.lote,46,y+m+14,cabe(s.lote,104,40,fh),TI); if(s.ing){ tx(x,s.sec,162,y+m-3,cabe(s.sec,264,24,bo),TI); tx(x,s.ing,162,y+m+21,cabe(s.ing,264,20,fb),GR); } else tx(x,s.sec,162,y+m+8,cabe(s.sec,264,24,bo),TI);
      va.forEach(function(v,i){ tx(x,v,554,y+m+8+(i-(va.length-1)/2)*27,cabe(v,236,23,fb),TI,'center'); }); if(s.de){ tx(x,s.a,772,y+m+3,cabe(s.a,170,32,fh),TI,'center'); tx(x,'de '+s.de,772,y+m+25,fb(20),GR,'center'); } else tx(x,s.a,772,y+m+11,cabe(s.a,170,32,fh),TI,'center'); }}; })); }
    /* productos: el total resalta con el color del tipo */
    function prod(b){ var ab=b.ab, X=ab?[406,552,744,232]:[420,538,729,262]; tabla(b.t,b.d,[['Producto',46,'left',300]].concat(b.h2?[[b.h2,X[0],'center',130]]:[],[[b.h3,ab?X[1]:X[1],'center',126],[b.h4,X[2],'center',X[3]-10]]),46,b.L.map(function(p){ return {h:p.t2?(den?80:86):den?62:74,liso:true,c:p.agua?AZ:0,d:function(x,y,m){ var k=p.agua?AZ:C, w=X[3], n=p.n, wn=X[0]-(ab?74:62)-46, f=cabe(n,wn-(p.ac?80:0),32,fh,22), nn=mt(n,f)>wn-(p.ac?80:0)?dos(n,24,wn-(p.ac?80:0),fh):null; if(nn)nn.forEach(function(l,i){ tx(x,l,46,y+m-4+i*25,cabe(l,wn-(p.ac?80:0),24,fh),TI); }); else tx(x,n,46,y+m+11,f,p.agua?AZ:TI); if(p.ac&&nn)tx(x,'(acond.)',X[0]-(ab?74:62)-76,y+m+10,fb(20),GR); else if(p.ac)tx(x,'(acond.)',46+mt(n,f)+6,y+m+10,fb(20),GR);
      if(p.v2)tx(x,p.v2,X[0],y+m+10,cabe(p.v2,ab?140:112,ab?25:28,ab?fb:bo),ab?GR:p.agua?AZ:TI,'center'); if(p.v3)tx(x,p.v3,X[1],y+m+10,cabe(p.v3,ab?124:94,ab?28:25,ab?bo:fb),p.agua?AZ:TI,'center');
      caja(x,X[2]-w/2,y+m-(p.t2?37:den?26:30),w,p.t2?74:den?52:60,12,p.agua?'#E3EAF2':D); tx(x,p.t,X[2],y+m+(p.t2?2:13),cabe(p.t,w-16,36,fh),k,'center'); if(p.t2)tx(x,p.t2,X[2],y+m+29,fh(24),k,'center'); }}; })); }
    function por(b){ var N=6, G=Math.ceil(b.P.length/N); for(var g=0;g<G;g++)(function(g){ var ps=b.P.slice(g*N,g*N+N), w=(AN-166)/ps.length, cx=function(i){ return M+164+w*i+w/2; };
        tabla('Por suerte'+(G>1?' ('+(g+1)+' de '+G+')':''),b.d,[['Lote',46,'left',110]].concat(ps.map(function(p,i){ return [p.n,cx(i),'center',w-8,p.u,19]; })),ps.some(function(p){ return mt(p.n,bo(16))>w-8; })?76:58,b.L.map(function(s){ return {h:den?58:64,d:function(x,y,m){ tx(x,s.lote,46,y+m+2,cabe(s.lote,140,32,fh),TI); tx(x,s.a+' ha',46,y+m+24,fb(19),GR); ps.forEach(function(p,i){ var v=s.v[g*N+i]; tx(x,v,cx(i),y+m+9,cabe(v,w-8,25,bo),TI,'center'); }); }}; })); })(g);
      nota(b.nota); }
    function nota(t){ var l=env(t,fb(19),AN); pon(10+l.length*25,function(x,y){ l.forEach(function(s,i){ tx(x,s,M,y+26+i*25,fb(19),GR); }); }); }
    function bloque(b){
      if(b.k==='suertes')return suertes(b); if(b.k==='prod')return prod(b); if(b.k==='por')return por(b); if(b.k==='nota')return nota(b.t);
      if(b.k==='aviso'){ if(esp(400))nueva(); return put(124,function(x,y){ y+=26; caja(x,M,y,AN,98,16,'#F5C518'); tx(x,b.t,M+20,y+45,cabe(b.t,AN-40,34,fh),TI); tx(x,b.s,M+20,y+78,cabe(b.s,AN-40,22,fb),TI); }); }
      if(b.k==='nut'){ if(esp(168))nueva(); sec(b.t,b.d); return put(112,function(x,y){ y+=12; var w=(AN-36)/4; b.L.forEach(function(n,i){ var a=M+i*(w+12); caja(x,a,y,w,96,16,'#FDF0D0'); tx(x,n[0],a+w/2,y+51,cabe(n[0],w-14,44,fh),'#8A5A00','center'); tx(x,n[1],a+w/2,y+82,bo(21),TI,'center'); }); }); }
      if(b.k==='sem'){ if(esp(56+212))nueva(); sec(b.t,b.d); b.L.forEach(function(f){ var u1=env(f.t,bo(25),AN-60-mt(f.lote,fh(44))-mt(f.a,fh(32))-30), u2=env(f.s,fb(21),AN-60-mt(f.lote,fh(44))-mt(f.a,fh(32))-30), hc=Math.max(76,20+u1.length*29+u2.length*27), h=hc+104;
          if(esp(h+12)){ nueva(); sec(b.t+' (continúa)',b.d); } put(h+12,function(x,y){ y+=12; x.save(); rr(x,M,y,AN,h,16); x.clip(); x.fillStyle=D; x.fillRect(M,y+hc,AN,h-hc); x.restore(); marco(x,M,y,AN,h,15,LI,2); var a=M+20+mt(f.lote,fh(44))+16, z=y+(hc-u1.length*29-u2.length*27)/2; tx(x,f.lote,M+20,y+hc/2+15,fh(44),TI); u1.forEach(function(l,i){ tx(x,l,a,z+22+i*29,bo(25),TI); }); u2.forEach(function(l,i){ tx(x,l,a,z+u1.length*29+20+i*27,fb(21),GR); }); tx(x,f.a,W-M-20,y+hc/2+11,fh(32),TI,'right');
            var c=y+hc; [[f.l,'lote',152],[f.v,'voluntarios',416]].forEach(function(q){ tx(x,q[0],q[2],c+55,cabe(q[0],190,44,fh),C,'center'); tx(x,q[1],q[2],c+84,bo(21),TI,'center'); }); tx(x,'+',284,c+62,fh(36),C,'center'); tx(x,'=',548,c+62,fh(36),C,'center');
            caja(x,590,c+10,262,84,12,C); tx(x,f.tot,721,c+55,cabe(f.tot,240,44,fh),'#fff','center'); tx(x,'total',721,c+84,bo(21),'#fff','center'); }); }); return; }
      if(b.k==='trat'){ var ls=[]; b.L.forEach(function(t){ env(t,fb(23),AN-40).forEach(function(l){ ls.push(l); }); }); var h=24+46+ls.length*29; if(esp(56+h+12))nueva(); sec(b.t,b.d); return put(h+12,function(x,y){ y+=12; caja(x,M,y,AN,h,16,D); tx(x,b.a,M+20,y+50,cabe(b.a,AN-40,42,fh),C); ls.forEach(function(l,i){ tx(x,l,M+20,y+82+i*29,fb(23),TI); }); }); }
      if(b.k==='obs'){ var os=[]; String(b.s).split(/\n/).forEach(function(p){ env(p,fb(23),AN-40).forEach(function(l){ os.push(l); }); }); if(esp(56+12+58))nueva(); sec(b.t,''); os.forEach(function(l){ pon(30,function(x,y){ tx(x,l,M+6,y+32,fb(23),TI); }); }); return put(8); }
    }
    o.B.forEach(bloque);
    pon(98,function(x,y){ x.fillStyle=AZ; x.fillRect(M,y+24,AN,3); tx(x,o.firma[0],M,y+62,cabe(o.firma[0],AN,25,bo),TI); tx(x,o.firma[1],M,y+88,cabe(o.firma[1],AN,20,fb),GR); });
    return pg; }
  function pinta(o,pg){
    var np=pg.length; return pg.map(function(P,i){ var alt=o.carta?MAX:P.h+PIE+12, K=o.carta?1.92:Math.min(o.escala||1.6,Math.sqrt(15e6/(W*alt))), cv=document.createElement('canvas'); cv.width=Math.round(W*K); cv.height=Math.round(alt*K); var x=cv.getContext('2d'); x.scale(K,K); x.textBaseline='alphabetic'; x.fillStyle='#fff'; x.fillRect(0,0,W,alt); P.f.forEach(function(f){ f(x); });
      tx(x,o.pie,M,alt-37,cabe(o.pie,570,18,fb),GR); tx(x,'Generado '+o.gen,M,alt-14,fb(18),GR); tx(x,np>1?(o.carta?'Página ':'Imagen ')+(i+1)+' de '+np:'Producciones Agrícolas CAVI',W-M,alt-37,bo(18),TI,'right'); return cv; });
  }
  /* letras cargadas antes de dibujar (sin señal, a los 4 s sigue con las del equipo) */
  var ok=false, fu=document.fonts&&document.fonts.load?Promise.race([Promise.all(['700 30px "Barlow Semi Condensed"','20px "Atkinson Hyperlegible"','700 20px "Atkinson Hyperlegible"'].map(function(f){return document.fonts.load(f);})).catch(function(){}),new Promise(function(r){setTimeout(r,4000);})]):Promise.resolve();
  fu.then(function(){ ok=true; });
  return {hoja:hoja,fuentes:function(){return fu;},lista:function(){return ok;}};
})();
