/* Control labores campo · dibujos (íconos, implemento, mapa y gráfica). Solo dibuja; diseño aprobado por él el 1-ene-2027 (propuestas-control/). */
(function(){
"use strict";
var M=window.CTM, n1=function(x){ return M.num(x); };
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function svg(d,n){ return '<svg aria-hidden="true" width="'+(n||24)+'" height="'+(n||24)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'; }
var I={ok:['<path d="M5 12.5l4.5 4.5L19 7.5"/>',20],no:['<path d="M6 6l12 12M18 6L6 18"/>',20],atras:['<path d="M15 5l-7 7 7 7"/>',24],gps:['<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',22],reloj:['<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/>',20],lupa:['<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',22],
 logo:['<path d="M9 4h6v3H9zM7 5.5H5V21h14V5.5h-2M8.5 13.5l2.5 2.5 4.5-5"/>',30],info:['<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.1"/>',22],camara:['<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',22],comp:['<path d="M12 15V4M8 8l4-4 4 4M5 12v8h14v-8"/>',22],borrar:['<path d="M9 6h11v12H9l-6-6zM12 9.5l5 5M17 9.5l-5 5"/>',24]};
function ic(k,n){ return svg(I[k][0],n||I[k][1]); }
/* El implemento visto de frente entre las cepas, a escala. f = distancia señalada */
function implemento(k,f,D){
  var s0=M.separacion(k,D), v=s0.v, p=s0.pares, o=s0.debe, X=function(c){ return 25+c*165/D; }, s='';
  [0,D,2*D].forEach(function(c){ var x=X(c); s+='<path d="M'+x+' 104Q'+(x-20)+' 78 '+(x-22)+' 62M'+x+' 104Q'+(x-6)+' 70 '+(x-7)+' 48M'+x+' 104Q'+(x+6)+' 70 '+(x+8)+' 50M'+x+' 104Q'+(x+20)+' 80 '+(x+22)+' 64" fill="none" stroke="#5E8F33" stroke-width="5" stroke-linecap="round"/>'; });
  s+='<path d="M0 105H380V134H0z" fill="#EFE2CC"/><path d="M0 105H380" stroke="#9A6A2A" stroke-width="3"/><path d="M'+X(v[0]-8)+' 28H'+X(v[v.length-1]+8)+'" stroke="#4A574E" stroke-width="7" stroke-linecap="round"/>';
  v.forEach(function(c,i){ var on=p[f].indexOf(i)>=0, x=X(c); s+='<path d="M'+x+' 28V126l-5 -9M'+x+' 126l5 -9" fill="none" stroke="'+(on?'#1F66AD':'#6B776F')+'" stroke-width="'+(on?5:3)+'" stroke-linecap="round" stroke-linejoin="round"/><text x="'+x+'" y="17" text-anchor="middle" font-size="18" font-weight="700" fill="#15201A">'+M.LET[i]+'</text>'; });
  p.forEach(function(q,i){ var a=X(v[q[0]]), b=X(v[q[1]]), on=i===f; s+='<path d="M'+(a+1)+' 146H'+(b-1)+'M'+(a+6)+' 141l-5 5 5 5M'+(b-6)+' 141l5 5 -5 5" fill="none" stroke="'+(on?'#1F66AD':'#8C988F')+'" stroke-width="'+(on?3:1.5)+'"/>'; if(on)s+='<text x="'+(a+b)/2+'" y="171" text-anchor="middle" font-size="19" font-weight="700" fill="#1F66AD">'+n1(o)+' cm</text>'; });
  return '<svg role="img" aria-label="'+M.IMPL[k].n+' visto de frente entre las cepas. Se mide '+M.parTxt(p[f]).toLowerCase()+': '+n1(o)+' cm" width="100%" viewBox="0 0 380 178" style="display:block">'+s+'</svg>'; }
/* La cuenta de su formato, en un solo entresurco */
function cuenta(D){ var X=function(z){ return 20+z*297/D; }, s='<path d="M0 62H337V84H0z" fill="#EFE2CC"/><path d="M0 62H337" stroke="#9A6A2A" stroke-width="3"/>';
  [0,D].forEach(function(z){ var x=X(z); s+='<path d="M'+x+' 61Q'+(x-14)+' 36 '+(x-15)+' 22M'+x+' 61Q'+(x-5)+' 30 '+(x-5)+' 10M'+x+' 61Q'+(x+6)+' 30 '+(x+6)+' 12M'+x+' 61Q'+(x+18)+' 38 '+(x+26)+' 24" fill="none" stroke="#5E8F33" stroke-width="5" stroke-linecap="round"/>'; });
  [[45,'C'],[D-45,'D']].forEach(function(z){ var x=X(z[0]); s+='<path d="M'+x+' 20V80l-5 -9M'+x+' 80l5 -9" fill="none" stroke="#1F66AD" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><text x="'+x+'" y="14" text-anchor="middle" font-size="16" font-weight="700" fill="#15201A">'+z[1]+'</text>'; });
  [[0,25,'#5E8F33'],[25,45,'#9A6A2A'],[45,D-45,'#1F66AD'],[D-45,D-25,'#9A6A2A'],[D-25,D,'#5E8F33']].forEach(function(q){ s+='<path d="M'+(X(q[0])+1)+' 96H'+(X(q[1])-1)+'" stroke="'+q[2]+'" stroke-width="7"/><text x="'+X((q[0]+q[1])/2)+'" y="119" text-anchor="middle" font-size="17" font-weight="700" fill="#15201A">'+n1(q[1]-q[0])+'</text>'; });
  return '<svg role="img" aria-label="Entre dos cepas: 25 más 20 más '+n1(D-90)+' más 20 más 25 dan '+n1(D)+' centímetros" width="100%" viewBox="0 0 337 124" style="display:block">'+s+'</svg>'; }
/* Profundidad: la varilla se mide desde la cepa */
var PC={Cabecera:['#1F66AD','entra el agua'],Centro:['#6A3D9A','la mitad'],Recibidora:['#B97A0A','sale el agua']};
function marca(x,y,k,r){ r=r||7; var c=PC[k][0], s='stroke="#fff" stroke-width="1.5" stroke-linejoin="round"', f=function(n){ return n.toFixed(1); };
  if(k==='Centro')return '<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+r+'" fill="'+c+'" '+s+'/>';
  if(k==='Cabecera')return '<path d="M'+f(x)+' '+f(y-r-1)+'l'+(r+1)+' '+(2*r)+'h-'+(2*r+2)+'z" fill="'+c+'" '+s+'/>';
  return '<rect x="'+f(x-r+1)+'" y="'+f(y-r+1)+'" width="'+(2*r-2)+'" height="'+(2*r-2)+'" fill="'+c+'" '+s+'/>'; }
/* ---------------- Mapa ---------------- */
var GEO=window.CTL_GEO||[], PORL={}; GEO.forEach(function(q){ PORL[M.nLote(q.l)]=q; });
function lote(l){ return PORL[M.nLote(l)]||null; }
function caja(q){ var b=[1e9,1e9,-1e9,-1e9]; q.r.forEach(function(r){ r.forEach(function(p){ b[0]=Math.min(b[0],p[0]); b[1]=Math.min(b[1],p[1]); b[2]=Math.max(b[2],p[0]); b[3]=Math.max(b[3],p[1]); }); }); return b; }
/* Vista que encuadra el lote (y, si se pide, a la persona). u = metros por píxel */
function encuadre(q,w,h,yo,mx){ var b=caja(q).slice(); if(yo){ b[0]=Math.min(b[0],yo[0]); b[1]=Math.min(b[1],yo[1]); b[2]=Math.max(b[2],yo[0]); b[3]=Math.max(b[3],yo[1]); } var g=mx||24; return {w:w,h:h,cx:(b[0]+b[2])/2,cy:(b[1]+b[3])/2,u:Math.max((b[2]-b[0])/(w-2*g),(b[3]-b[1])/(h-2*g),.25)}; }
function aX(v,x){ return (x-v.cx)/v.u+v.w/2; } function aY(v,y){ return v.h/2-(y-v.cy)/v.u; }
function deXY(v,px,py){ return [(px-v.w/2)*v.u+v.cx,v.cy-(py-v.h/2)*v.u]; }
function camino(v,r){ return 'M'+r.map(function(p){ return aX(v,p[0]).toFixed(1)+' '+aY(v,p[1]).toFixed(1); }).join('L')+'Z'; }
function cerca(v){ var mx=v.w*v.u/2+900, my=v.h*v.u/2+900; return GEO.filter(function(q){ return Math.abs(q.x-v.cx)<mx&&Math.abs(q.y-v.cy)<my; }); }
/* o = {sel, yo, pts:[{x,y,p,m}], linea, num:[lo,hi], tablon, alto} */
function mapa(v,o){ var s='', sel=o.sel?M.nLote(o.sel):null, X=function(x){return aX(v,x);}, Y=function(y){return aY(v,y);};
  cerca(v).forEach(function(q){ var on=M.nLote(q.l)===sel; s+='<path d="'+q.r.map(function(r){return camino(v,r);}).join('')+'" fill="'+(on?'#CFE3BF':'#E6EBE2')+'" stroke="'+(on?'#17324D':'#A9B4AA')+'" stroke-width="'+(on?2:1)+'"/>';
    if(on&&o.tablon&&q.r[o.tablon-1]&&q.r.length>1)s+='<path d="'+camino(v,q.r[o.tablon-1])+'" fill="#B9D7A2" stroke="#17324D" stroke-width="3"/>';
    if(!on||!(o.pts&&o.pts.length||o.esp&&o.esp.length||o.rec&&o.rec.length||o.rie||o.cana||o.tablones&&q.r.length>1)){ var e=q.e&&q.e[0]||[q.x,q.y]; s+='<text x="'+X(e[0]).toFixed(1)+'" y="'+(Y(e[1])+5).toFixed(1)+'" text-anchor="middle" font-size="'+(on?20:15)+'" font-weight="700" fill="'+(on?'#15201A':'#4A574E')+'">'+esc(q.l)+'</text>'; }
    if(on&&o.tablones&&q.r.length>1)q.e.forEach(function(e,i){ s+='<text x="'+X(e[0]).toFixed(1)+'" y="'+(Y(e[1])+5).toFixed(1)+'" text-anchor="middle" font-size="15" font-weight="700" fill="#4A574E" opacity=".75">T'+(i+1)+'</text>'; }); });
  var P=(o.pts||[]).filter(function(p){return p.x!=null;});
  if(o.linea&&P.length)s+='<path d="M'+P.concat(o.yo?[{x:o.yo[0],y:o.yo[1]}]:[]).map(function(p){return X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1);}).join('L')+'" fill="none" stroke="#17324D" stroke-width="1.5" stroke-dasharray="4 4"/>';
  P.forEach(function(p){ if(o.num){ s+='<circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="'+(o.r||13)+'" fill="'+color(p.m[0],o.num[0],o.num[1])+'" stroke="#fff" stroke-width="1.5"/><text x="'+X(p.x).toFixed(1)+'" y="'+(Y(p.y)+4.3).toFixed(1)+'" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">'+n1(p.m[0])+'</text>'; } else s+=marca(X(p.x),Y(p.y),p.p); });
  /* Resiembra: surcos cerrados (línea; punto si falta un extremo), el que va midiendo (va, a trazos) y espacios sin caña (círculo según el largo) */
  var lin=function(a,b,mas){ return '<path d="M'+X(a[0]).toFixed(1)+' '+Y(a[1]).toFixed(1)+'L'+X(b[0]).toFixed(1)+' '+Y(b[1]).toFixed(1)+'" fill="none" stroke-linecap="round" '+mas+'/>'; };
  if(o.va&&o.va.x!=null&&o.yo)s+=lin([o.va.x,o.va.y],o.yo,'stroke="#17324D" stroke-width="2.4" stroke-dasharray="6 5"');
  (o.surc||[]).forEach(function(p){ if(p.x!=null&&p.a)s+=lin(p.a,[p.x,p.y],'stroke="#17603A" stroke-width="'+(2*(o.ke||1)).toFixed(1)+'"'); else if(p.x!=null)s+='<circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="'+2.6*(o.ke||1)+'" fill="#17603A" stroke="#fff" stroke-width=".8"/>'; });
  /* Fertilización: recorridos del tractor con su número (1 ida, 2 vuelta); punto si falta un extremo */
  (o.rec||[]).forEach(function(r){ var k=o.ke||1, a=r.a, b=r.b, p=a&&b?[a[0]+(b[0]-a[0])*.3,a[1]+(b[1]-a[1])*.3]:a||b; if(!p)return; if(a&&b)s+=lin(a,b,'stroke="'+r.c+'" stroke-width="'+(3.5*k).toFixed(1)+'"'); s+='<circle cx="'+X(p[0]).toFixed(1)+'" cy="'+Y(p[1]).toFixed(1)+'" r="'+(10*k).toFixed(1)+'" fill="'+r.c+'" stroke="#fff" stroke-width="1.8"/><text x="'+X(p[0]).toFixed(1)+'" y="'+(Y(p[1])+4.3*k).toFixed(1)+'" text-anchor="middle" font-size="'+(12*k).toFixed(1)+'" font-weight="700" fill="#fff">'+r.n+'</text>'; });
  (o.esp||[]).slice().sort(function(a,b){return b.m[0]-a.m[0];}).forEach(function(p){ if(p.x!=null)s+='<circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="'+(Math.min(14,2.9*Math.sqrt(p.m[0]))*(o.ke||1)).toFixed(1)+'" fill="#B3541E" fill-opacity=".82" stroke="#fff" stroke-width="1"/>'; });
  /* Caña dejada: sitios sugeridos (blancos; amarillo el que sigue), tomados (oscuros, en orden) y, en el resultado, círculos según los kilos */
  if(o.cana){ var k=o.cana, K=k.res||1, F=function(x){return x.toFixed(1);}, L=function(l){return 'M'+l.map(function(p){return F(X(p.x))+' '+F(Y(p.y));}).join('L');}, cir=function(p,r,c,b,t,n){ return '<circle cx="'+F(X(p.x))+'" cy="'+F(Y(p.y))+'" r="'+F(r)+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+(b==='#fff'?1.5:2)+'"/><text x="'+F(X(p.x))+'" y="'+F(Y(p.y)+4.3*K)+'" text-anchor="middle" font-size="'+F(12*K)+'" font-weight="700" fill="'+t+'">'+n+'</text>'; }, us={};
    k.pts.forEach(function(p){us[p.sg]=1;}); var ql=k.sug?k.sug.filter(function(p,i){return !us[i+1];}):[], ru=k.pts.concat(ql); if(!k.res&&ru.length>1)s+='<path d="'+L(ru)+'" fill="none" stroke="#17324D" stroke-width="1.5" stroke-dasharray="4 4"/>';
    if(k.ir&&o.yo)s+='<path d="'+L([{x:o.yo[0],y:o.yo[1]},k.ir])+'" stroke="#2B6CB0" stroke-width="4"/>';
    (k.sug||[]).forEach(function(p,i){ if(!us[i+1])s+=cir(p,i===k.on?13:11,i===k.on?'#EBB03A':'#fff','#15201A','#15201A',k.pts.length+ql.indexOf(p)+1); });
    k.pts.slice().sort(function(a,b){return M.kgSitio(b)-M.kgSitio(a);}).forEach(function(p){ s+=k.res?cir(p,K*Math.min(22,8+.75*M.kgSitio(p)),'#B3541E','#fff','#fff',p.n):cir(p,11,'#17324D','#fff','#fff',p.n); }); }
  /* Riego: cuadro azul = caudal, círculo verde = velocidad de avance, con su número y la escala */
  if(o.rie){ var ke=o.ke||1, nr=function(p){ return '<text x="'+X(p.x).toFixed(1)+'" y="'+(Y(p.y)+4.5*ke).toFixed(1)+'" text-anchor="middle" font-size="'+13*ke+'" font-weight="700" fill="#fff">'+p.n+'</text>'; }; o.rie.cau.forEach(function(p){ s+='<rect x="'+(X(p.x)-11*ke).toFixed(1)+'" y="'+(Y(p.y)-11*ke).toFixed(1)+'" width="'+22*ke+'" height="'+22*ke+'" rx="5" fill="#2B6CB0" stroke="#fff" stroke-width="2"/>'+nr(p); }); o.rie.ava.forEach(function(p){ s+='<circle cx="'+X(p.x).toFixed(1)+'" cy="'+Y(p.y).toFixed(1)+'" r="'+11.5*ke+'" fill="#17603A" stroke="#fff" stroke-width="2"/>'+nr(p); });
    var me=[10,20,50,100,200,500].filter(function(x){return x/v.u>=32;})[0]||1000, an=me/v.u; s+='<path d="M12 '+(v.h-17)+'v6h'+an.toFixed(1)+'v-6" fill="none" stroke="#15201A" stroke-width="2"/><text x="'+(12+an/2).toFixed(1)+'" y="'+(v.h-20)+'" text-anchor="middle" font-size="13" font-weight="700" fill="#15201A">'+me+' m</text>'; }
  if(o.yo)s+='<circle cx="'+X(o.yo[0]).toFixed(1)+'" cy="'+Y(o.yo[1]).toFixed(1)+'" r="22" fill="#2B6CB0" fill-opacity=".2"/><circle cx="'+X(o.yo[0]).toFixed(1)+'" cy="'+Y(o.yo[1]).toFixed(1)+'" r="9" fill="#2B6CB0" stroke="#fff" stroke-width="3"/>';
  return '<svg role="img" aria-label="Mapa de la suerte '+esc(o.sel||'')+' y sus vecinas" viewBox="0 0 '+v.w+' '+v.h+'" width="100%" style="display:block;background:#F4F6F2">'+s+'</svg>'; }
function color(m,lo,hi){ return m<lo?'#B3372C':m<=hi?'#2F6E3D':'#B9770E'; }
/* ---------------- Un círculo por punto; franja = rango; línea = promedio ---------------- */
function escala(v,lo,hi){ var a=Math.min(lo-10,Math.min.apply(null,v)), b=Math.max(hi+10,Math.max.apply(null,v)); return [Math.floor(a/5)*5,Math.ceil(b/5)*5]; }
function bolas(v,w,lo,hi){ var x=escala(v,lo,hi), e=(w-24)/(x[1]-x[0]), c={}, mx=0, red=v.map(function(q){return Math.round(q);}); red.forEach(function(q){ c[q]=(c[q]||0)+1; mx=Math.max(mx,c[q]); });
  var r=Math.min(4.3,Math.max(1.6,e*.47),mx>18?76/mx:9), h=Math.max(70,mx*(2*r+.6)+8), pos=[], k={}; v.slice().sort(function(a,b){return a-b;}).forEach(function(q){ var z=Math.round(q); k[z]=(k[z]||0)+1; pos.push({x:12+(z-x[0])*e,y:22+h-r-2-(k[z]-1)*(2*r+.6),c:color(q,lo,hi)}); });
  var paso=(x[1]-x[0])/5*((w-24)/((x[1]-x[0])/5))<1?10:((x[1]-x[0])/5>9?10:5), m=v.reduce(function(a,b){return a+b;},0)/v.length, t=[]; for(var q=x[0];q<=x[1];q+=paso)t.push([12+(q-x[0])*e,q]);
  return {w:w,h:h,H:h+48,r:r,pos:pos,t:t,fx:12+(lo-x[0])*e,fw:(hi-lo)*e,mx:12+(m-x[0])*e}; }
function grafica(v,w,lo,hi){ var g=bolas(v,w,lo,hi), s='<rect x="'+g.fx.toFixed(1)+'" y="22" width="'+g.fw.toFixed(1)+'" height="'+g.h.toFixed(1)+'" fill="#DFEDDB"/><text x="'+(g.fx+g.fw/2).toFixed(1)+'" y="15" text-anchor="middle" font-size="14" font-weight="700" fill="#17522E">'+n1(lo)+' a '+n1(hi)+'</text>';
  g.pos.forEach(function(p){ s+='<circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="'+g.r.toFixed(1)+'" fill="'+p.c+'"/>'; });
  s+='<path d="M12 '+(22+g.h).toFixed(1)+'H'+(w-12)+'" stroke="#8C988F" stroke-width="1.5"/><path d="M'+g.mx.toFixed(1)+' 20V'+(22+g.h).toFixed(1)+'" stroke="#15201A" stroke-width="2" stroke-dasharray="5 3"/>'+g.t.map(function(t){ return '<text x="'+t[0].toFixed(1)+'" y="'+(g.h+40).toFixed(1)+'" text-anchor="middle" font-size="14" fill="#4A574E">'+t[1]+'</text>'; }).join('');
  return '<svg role="img" aria-label="Profundidad de cada punto, en centímetros" width="100%" viewBox="0 0 '+w+' '+g.H.toFixed(1)+'" style="display:block">'+s+'</svg>'; }
window.CTD={esc:esc,ic:ic,implemento:implemento,cuenta:cuenta,PC:PC,marca:marca,lote:lote,GEO:GEO,encuadre:encuadre,mapa:mapa,deXY:deXY,aX:aX,aY:aY,cerca:cerca,color:color,bolas:bolas,grafica:grafica};
})();
