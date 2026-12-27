/* Resumen APS · pestaña Mapa (23-dic-2026). Mismo estilo del mapa de Labores: tablones, número del lote en cada tablón y nombres por fuera, con una línea.
   Dibujo en mapa-geo.js. aps.js llama APS_MAPA.html(datos) al pintar la pestaña y luego APS_MAPA.montar(). No guarda ni cambia datos.
   V.mv = {x,y: centro; u: metros por píxel}; V.ms = lote tocado; V.z = zona; V.c = color (lab, dl, var). */
(function(){
var GEO=window.APS_GEO||[], MG={s:[]}, V={mf:{h:''},mv:null,ms:null,z:null,c:'lab'}, D=null, APL={};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ha(n){return Number(n).toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2});}
function clave(l){return String(l==null?'':l).trim().toUpperCase().replace(/\s+/g,'').replace(/^0+(?=.)/,'');}
function el(id){return document.getElementById(id);}
var DIB={}; GEO.forEach(function(g){DIB[clave(g.l)]=1;});
/* Las 16 labores en 6 grupos (él los aprobó con la propuesta) */
var LC=[['ren','Renovación decidida','#A992D4'],['des','Descepada','#D9674A'],['niv','Land Plane y nivelación','#4F8FCB'],['pre','Subsuelo, rastroarada y pulida','#8A5A36'],['sur','Surcada o siembra en proceso','#F2B92E'],['sem','Sembrada','#3E9B5A']];
function grupo(l){return l==='Sembrada'?'sem':/^Surcada|^Siembra/.test(l)?'sur':/descepada/i.test(l)?'des':/Land Plane|Nivelaci/i.test(l)?'niv':/^Renovaci/.test(l)?'ren':'pre';}
var GRIS='#ECEEE9', CSEM='#C9D6CC', CPRO='#CFCFC8', COTR='#6F7B72', CSIN='#C9D3DD';
function mapaSVG(){ if(mapaSVG.h)return mapaSVG.h; var hs={};
  function d(rs){ return rs.map(function(r){ return 'M'+r.map(function(q){ return q[0]+' '+(-q[1]); }).join('L')+'Z'; }).join(''); }
  MG.s.forEach(function(s){ (hs[s.h]=hs[s.h]||[]).push(s); });
  return mapaSVG.h=
    '<g class="ms">'+MG.s.map(function(s,i){ return '<path data-ms="'+i+'" d="'+d(s.H&&s.H.length?s.r.concat(s.H):s.r)+'"/>'; }).join('')+'</g>'+
    '<g class="mb">'+MG.s.map(function(s,i){ return '<path data-mb="'+i+'" data-h="'+esc(s.h)+'" d="'+s.b.map(function(r){ return 'M'+r.map(function(q){ return q[0]+' '+(-q[1]); }).join('L'); }).join('')+'"/>'; }).join('')+'</g>'+
    '<g class="ml">'+MG.s.map(function(s){ return s.e.map(function(e){ return '<text data-h="'+esc(s.h)+'" transform="translate('+e[0]+' '+(-e[1])+')'+(e[2]?' rotate('+e[2]+')':'')+'">'+esc(s.l)+'</text>'; }).join(''); }).join('')+'</g>'+
    '<g class="mn">'+Object.keys(hs).map(function(h){ return '<g data-h="'+esc(h)+'"><path/><path class="pt"/><text>'+esc(h.toUpperCase())+'</text></g>'; }).join('')+'</g>'; }
/* Nombres de hacienda por fuera del dibujo, unidos con una línea (él, 23-dic: que no estorben). Medidas en píxeles del mapa (x/u);
   solo cambian con el acercamiento o el filtro, así no saltan al arrastrar. */
/* Puntos que sí caen dentro del lote (mitad del tramo más ancho a tres alturas) */
function dentroLote(s){ if(s.q)return s.q; var ys=[], o=[]; s.r.forEach(function(r){ r.forEach(function(q){ ys.push(q[1]); }); }); var a=Math.min.apply(null,ys), b=Math.max.apply(null,ys);
  [.25,.5,.75].forEach(function(t){ var y=a+(b-a)*t+.01, xs=[], j=null; s.r.forEach(function(r){ r.forEach(function(p,i){ var n=r[(i+1)%r.length]; if((p[1]>y)!==(n[1]>y))xs.push(p[0]+(y-p[1])*(n[0]-p[0])/(n[1]-p[1])); }); }); xs.sort(function(p,q){return p-q;});
    for(var i=0;i+1<xs.length;i+=2)if(!j||xs[i+1]-xs[i]>j[1]-j[0])j=[xs[i],xs[i+1]]; if(j)o.push([(j[0]+j[1])/2,-y]); }); return s.q=o; }
/* Número del lote: de lejos una vez por lote; de cerca, en cada tablón donde quepa (él, 23-dic). Nunca se monta sobre otro. */
function rotulosMapa(g,m){ if(rotulosMapa.u===m.u&&rotulosMapa.g===g)return; rotulosMapa.u=m.u; rotulosMapa.g=g; var u=m.u, ts=g.querySelectorAll('.ml text'), i=0, P=[], S=[], put=[];
  MG.s.forEach(function(s){ s.e.forEach(function(e,j){ (j?S:P).push({n:ts[i++],e:e,l:s.l.length,j:j,a:s.a[j]}); }); });
  P.sort(function(p,q){return (q.n.getAttribute('class')?0:1)-(p.n.getAttribute('class')?0:1)||q.a-p.a;}).concat(S).forEach(function(t){ var fs=12*u, cabe=t.e[3]>=fs, ver=t.j?cabe&&u<3.2:(u<6.5||!t.n.getAttribute('class'));
    if(ver&&!cabe){ var w=.32*t.l*fs, b=[t.e[0]-w,t.e[1]-fs/2,t.e[0]+w,t.e[1]+fs/2]; ver=!put.some(function(o){return b[0]<o[2]&&o[0]<b[2]&&b[1]<o[3]&&o[1]<b[3];}); }
    if(ver){ var A=Math.abs(t.e[2])*Math.PI/180, L=.32*t.l*fs, hx=L*Math.cos(A)+fs/2*Math.sin(A), hy=L*Math.sin(A)+fs/2*Math.cos(A); put.push([t.e[0]-hx,t.e[1]-hy,t.e[0]+hx,t.e[1]+hy]); }
    t.n.style.display=ver?'':'none'; }); }
function nombresMapa(g,m,W,H,fijas){ var h=V.mf.h, key=[m.u,h,m.todo?W+'x'+H:'',fijas?'i':''].join('|'); if(nombresMapa.k===key&&nombresMapa.g===g)return; nombresMapa.k=key; nombresMapa.g=g;
  var L=MG.s.map(function(s){ var b=[1e9,1e9,-1e9,-1e9]; s.r.forEach(function(r){ r.forEach(function(q){ var x=q[0]/m.u,y=-q[1]/m.u; b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y); }); }); return {h:s.h,x:s.x/m.u,y:-s.y/m.u,b:b,p:(function(o){ if(m.u>=6.5)return o; var k=o.filter(function(q){ return !s.e.some(function(e){ return Math.hypot(e[0]/m.u-q.x,-e[1]/m.u-q.y)<20; }); }); return k.length?k:[]; })(dentroLote(s).map(function(q){ return {x:q[0]/m.u,y:q[1]/m.u}; }))}; });
  var ocup=L.map(function(l){return l.b;}), lin=[], cx=m.x/m.u, cy=m.y/m.u, lim=null;
  if(m.todo||fijas){ lim=[cx-W/2+6,cy-H/2+6,cx+W/2-6,cy+H/2-6]; if(fijas)fijas.forEach(function(r){ ocup.push([cx-W/2+r[0],cy-H/2+r[1],cx-W/2+r[2],cy-H/2+r[3]]); }); else ['.apsmctl','.mesc','.mfiz','.nor'].forEach(function(q){ var a=document.querySelector('#apsmapw '+q).getBoundingClientRect(), w=document.getElementById('apsmapw').getBoundingClientRect(), x=a.left-w.left+cx-W/2, y=a.top-w.top+cy-H/2; ocup.push([x-6,y-8,x+a.width+6,y+a.height+6]); }); }
  function choca(a,b){ return a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]; }
  function giro(a,b,c){ return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); }
  function cruza(p,q){ return giro(p[0],p[1],q[0])*giro(p[0],p[1],q[1])<0&&giro(q[0],q[1],p[0])*giro(q[0],q[1],p[1])<0; }
  function linCaja(l,c){ return cruza(l,[[c[0],c[1]],[c[2],c[3]]])||cruza(l,[[c[0],c[3]],[c[2],c[1]]]); }
  var cajas=[]; [].slice.call(g.querySelectorAll('.mn>g')).map(function(e){ var n=e.getAttribute('data-h'), l=L.filter(function(x){return x.h===n;}), md=function(k){ var a=l.map(function(x){return x[k];}).sort(function(p,q){return p-q;}); return a[a.length>>1]; }, c=[md('x'),md('y')], ds=l.map(function(x){ return Math.hypot(x.x-c[0],x.y-c[1]); }), lm=2*ds.slice().sort(function(p,q){return p-q;})[ds.length>>1]; if(l.length>4)l=l.filter(function(x,i){ return ds[i]<=lm; }); /* sin los lotes sueltos */ return {e:e,n:n,l:l,c:c,p:[].concat.apply([],l.map(function(x){return x.p;})).filter(function(p){ return !fijas||(p.x>lim[0]&&p.x<lim[2]&&p.y>lim[1]&&p.y<lim[3]); })}; }).filter(function(q){ return !h||q.n===h; }).sort(function(a,b){ return a.c[1]-b.c[1]; }).forEach(function(q){
    var an=q.n.length*(W<600?6.7:7.6)+8, B=[1e9,1e9,-1e9,-1e9], mej=null; q.l.forEach(function(x){ B=[Math.min(B[0],x.b[0]),Math.min(B[1],x.b[1]),Math.max(B[2],x.b[2]),Math.max(B[3],x.b[3])]; }); if(fijas)B=[Math.max(B[0],lim[0]),Math.max(B[1],lim[1]),Math.min(B[2],lim[2]),Math.min(B[3],lim[3])];
    for(var x=B[0]-an/2-160;x<=B[2]+an/2+160;x+=8)for(var y=B[1]-120;y<=B[3]+120;y+=8){ var c=[x-an/2,y-9,x+an/2,y+9];
      if(lim&&(c[0]<lim[0]||c[1]<lim[1]||c[2]>lim[2]||c[3]>lim[3]))continue;
      var d=1e9, t=null; q.p.forEach(function(l){ var dx=Math.max(c[0]-l.x,0,l.x-c[2]), dy=Math.max(c[1]-l.y,0,l.y-c[3]), k=Math.hypot(dx,dy); if(k<d){ d=k; t=l; } }); if(!t)continue; var cos=d+0.15*Math.hypot(x-q.c[0],y-q.c[1]); if(mej&&cos>=mej.cos)continue;
      var hol=[c[0]-4,c[1]-4,c[2]+4,c[3]+4]; if(ocup.some(function(o){return choca(hol,o);})||cajas.some(function(o){return choca(hol,o);}))continue;
      var li=[[Math.max(c[0],Math.min(c[2],t.x)),t.y<y?c[1]+1:t.y>y?c[3]-1:y],[t.x,t.y]]; if(t.y>c[1]&&t.y<c[3])li[0]=[t.x<x?c[0]:c[2],y];
      if(lin.some(function(o){return cruza(o,li);})||cajas.some(function(o){return linCaja(li,o);})||lin.some(function(o){return linCaja(o,c);}))continue;
      mej={cos:cos,x:x,y:y,c:c,li:li}; }
    q.e.style.display=mej?'':'none'; if(!mej)return; cajas.push(mej.c); lin.push(mej.li); var T=q.e.lastChild, p=mej.li;
    T.setAttribute('x',mej.x*m.u); T.setAttribute('y',mej.y*m.u); q.e.firstChild.setAttribute('d','M'+p[0][0]*m.u+' '+p[0][1]*m.u+'L'+p[1][0]*m.u+' '+p[1][1]*m.u); q.e.childNodes[1].setAttribute('d','M'+p[1][0]*m.u+' '+p[1][1]*m.u+'h.01'); }); }
function limMapa(){ var b=[1e9,1e9,-1e9,-1e9], h=V.mf&&V.mf.h; MG.s.forEach(function(s){ if(h&&s.h!==h)return; s.r.forEach(function(r){ r.forEach(function(q){ b[0]=Math.min(b[0],q[0]); b[1]=Math.min(b[1],-q[1]); b[2]=Math.max(b[2],q[0]); b[3]=Math.max(b[3],-q[1]); }); }); }); return b; }
function todoMapa(w){ var b=limMapa(), ab=w.clientWidth<600?50:0, u=Math.max(0.8,(b[2]-b[0])/(w.clientWidth-40),(b[3]-b[1])/(w.clientHeight-40-ab)); return {x:(b[0]+b[2])/2,y:(b[1]+b[3])/2+ab*u/2,u:u,todo:true}; /* en el celular, espacio abajo para los nombres */ }
function pintarMapa(){ var w=document.getElementById('apsmapw'), g=document.getElementById('apsmap'); if(!w||!g||!w.clientWidth)return;
  if(!V.mv||V.mv.todo)V.mv=todoMapa(w); var m=V.mv, W=w.clientWidth, H=w.clientHeight, k, cajas=[], cerca=m.u<6.5;
  g.setAttribute('viewBox',[m.x-W*m.u/2,m.y-H*m.u/2,W*m.u,H*m.u].join(' ')); g.classList.toggle('cerca',cerca);
  k=g.querySelector('.ml').style; k.fontSize=(12*m.u)+'px'; k.strokeWidth=(3*m.u)+'px'; k=g.querySelector('.mn').style; k.fontSize=((W<600?11.5:13)*m.u)+'px'; k.strokeWidth=(4*m.u)+'px';
  var e=[100,200,500,1000,2000,5000].filter(function(d){ return d/m.u<=(W<600?70:130); }).pop()||100; k=document.getElementById('apsmesc'); k.style.width=(e/m.u)+'px'; k.textContent=e>=1000?(e/1000)+' km':e+' m';
  clearTimeout(pintarMapa.t); function rot(){ if(!g.isConnected)return; rotulosMapa(g,m); nombresMapa(g,m,W,H); }
  if(m.todo||nombresMapa.g!==g)rot(); else pintarMapa.t=setTimeout(rot,90); } /* los letreros se acomodan al soltar: más liviano en el celular */
function zoomMapa(f,px,py){ var w=document.getElementById('apsmapw'); if(!w||!V.mv)return; if(!f){ V.mv=null; pintarMapa(); return; }
  var m=V.mv, dx=(px==null?0:px-w.clientWidth/2), dy=(py==null?0:py-w.clientHeight/2), u=Math.max(0.4,Math.min(60,m.u*f));
  V.mv={x:m.x+dx*(m.u-u),y:m.y+dy*(m.u-u),u:u}; pintarMapa(); }
function color(a){ if(!a)return GRIS; if(V.c==='lab')return LC.filter(function(x){return x[0]===grupo(a.lab);})[0][2];
  if(V.c==='dl')return a.lab==='Sembrada'?CSEM:a.lu==null?'#FFFFFF':D.cdl(a.lu)||'#FFFFFF';
  return a.lab!=='Sembrada'?CPRO:a.v?D.cvar[a.v]||COTR:CSIN; }
function suma(l,k){return l.reduce(function(s,a){return s+a[k];},0);}
function mPct(v,t){ var p=t>0?v/t*100:0; return (p>0&&p<.5?'<1':Math.round(p))+' %'; }
function pl(n){return n+(n===1?' suerte':' suertes');}
/* D.ley = los mismos renglones para la pantalla y para la imagen */
function leyenda(){ var L=D.s.filter(function(a){return !V.z||a.z===V.z;}), sem=L.filter(function(a){return a.lab==='Sembrada';}), pro=L.filter(function(a){return a.lab!=='Sembrada';}), R=[], arr='', top=[], dias=null, T=V.c==='lab'?suma(L,'hs')+suma(L,'pen'):suma(L,'a'), ESC=['#63BE7B','#FFEB84','#F8696B'];
  function f(c,t,l,k){ if(l.length)R.push({c:[].concat(c),n:t,h:suma(l,k||'a'),q:l.length}); }
  if(V.c==='lab')LC.forEach(function(x){ var l=L.filter(function(a){return grupo(a.lab)===x[0];}); if(x[0]==='sem'){ var par=suma(pro,'hs'); if(l.length||par)R.push({c:[x[2]],n:x[1],h:suma(l,'hs')+par,q:l.length}); } else f(x[2],x[1],l,'pen'); });
  else if(V.c==='dl'){ var u=D.s.filter(function(a){return a.lab!=='Sembrada'&&a.lu!=null;}).map(function(a){return a.lu;}).sort(function(a,b){return a-b;});
    if(u.length>1){ dias=[u[0],u[u.length-1]]; arr+='<section><div class="esc"></div><p><span>'+u[0]+' días</span><span>'+u[u.length-1]+' días</span></p></section>'; }
    top=pro.filter(function(a){return a.lu!=null;}).sort(function(a,b){return b.lu-a.lu;}).slice(0,5); if(top.length)arr+='<p class="mt">Las que más días llevan</p>';
    top.forEach(function(a){arr+='<button type="button" data-mlo="'+esc(a.l)+'"><i style="background:'+D.cdl(a.lu)+'"></i><span>Lote '+esc(a.l)+' · '+esc(a.s)+'</span><b>'+a.lu+'</b><em>'+(a.lu===1?'día':'días')+'</em></button>';}); f(ESC,'En proceso',pro); f(CSEM,'Sembradas',sem); }
  else { var g={}; sem.forEach(function(a){var k=!a.v?'':D.cvar[a.v]?a.v:'~'; (g[k]=g[k]||[]).push(a);});
    Object.keys(g).filter(function(k){return k&&k!=='~';}).sort(function(p,q){return suma(g[q],'a')-suma(g[p],'a')||p.localeCompare(q);}).forEach(function(k){f(D.cvar[k],k,g[k]);});
    f(COTR,'Otras variedades',g['~']||[]); f(CSIN,'Sin variedad',g['']||[]); f(CPRO,'En proceso, sin sembrar',pro); }
  var h=arr+R.map(function(r){ return '<div><i style="background:'+(r.c.length>1?'linear-gradient(90deg,'+r.c.join()+')':r.c[0])+'"></i><span>'+esc(r.n)+'<small>'+pl(r.q)+'</small></span><b>'+ha(r.h)+' ha</b><em>'+mPct(r.h,T)+'</em></div>'; }).join('');
  el('apsmlti').innerHTML={lab:'Labor actual',dl:'Días lucro',var:'Variedad'}[V.c]; el('apsmls').textContent={lab:'De la primera labor a la siembra',dl:'Del corte hasta '+(D.cierre?'la fecha del cierre':'hoy')+', suertes en proceso',var:'Suertes ya sembradas'}[V.c];
  h+='<div class="tot"><i></i><span>Total<small>'+pl(L.length)+'</small></span><b>'+ha(T)+' ha</b><em></em></div>';
  el('apsmley').innerHTML=h; leyendaFull(); var sin=L.filter(function(a){return !DIB[clave(a.l)];}).map(function(a){return a.l;}), par2=pro.filter(function(a){return a.hs>0;});
  D.ley={R:R,T:T,n:L.length,top:top,dias:dias,par:V.c==='lab'?suma(par2,'hs'):0,sin:sin};
  el('apsmnota').innerHTML='Hectáreas de Resumen APS, no del dibujo. En gris claro, lotes que no están en Resumen APS.'+
    (V.c==='lab'&&par2.length?'<br>«Sembrada» incluye '+ha(suma(par2,'hs'))+' ha ya sembradas de las siembras en proceso.':'')+
    (V.c==='var'?'<br>Variedad: la del OSA; si no la trae, la escrita al sembrar (✎).':'')+
    (sin.length?'<br><b>Sin dibujo en el mapa:</b> '+sin.map(esc).join(', ')+'.':''); }
function pintaColor(){ var g=el('apsmap'); if(!g)return; g.querySelectorAll('.ms path').forEach(function(p){p.setAttribute('fill',color(APL[clave(MG.s[+p.getAttribute('data-ms')].l)]));}); leyenda();
  document.querySelectorAll('.apsm [data-mzo]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-mzo')===V.z));});
  document.querySelectorAll('.apsm [data-mco]').forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-mco')===V.c));}); }
function tocadoMapa(){ var c=el('apsmcard'), t=V.ms, h=''; if(!c)return;
  document.querySelectorAll('#apsmap .mb path').forEach(function(p){p.classList.toggle('on',!!t&&MG.s[+p.getAttribute('data-mb')].l===t);});
  var s=t&&MG.s.filter(function(x){return x.l===t;})[0]; if(s){ var a=APL[clave(t)];
    h='<b>Lote '+esc(s.l)+'</b><span>Suerte Ing. '+esc((a?a.c:s.c)||'—')+' · '+esc(a?a.s:s.h)+'</span>'+(a?'<span><strong>'+esc(a.lab)+'</strong> · '+ha(a.a)+' ha'+(a.lab!=='Sembrada'&&a.hs>0?' · '+ha(a.hs)+' ha ya sembradas':'')+'</span>'+
      (a.lab==='Sembrada'?'<span>Siembra '+(a.fs||'sin fecha')+' · '+esc(a.v||'sin variedad')+(a.vm?' <span title="Escrita a mano; se reemplaza con el próximo OSA">✎</span>':'')+'</span>':'<span>Corte '+(a.fc||'sin fecha')+(a.lu==null?'':' · <strong>'+a.lu+(a.lu===1?' día lucro':' días lucro')+'</strong>')+'</span>'):
      '<span>'+(D.fuera[clave(t)]?'En Resumen APS, fuera de sus haciendas':'No está en Resumen APS')+'</span>')+
      '<span>'+s.a.length+(s.a.length===1?' tablón':' tablones')+'</span>'+(a&&!D.cierre?'<button type="button" class="aps-btn pri" data-s="'+esc(a.id)+'">Abrir la ficha</button>':''); }
  c.innerHTML=h?h+'<button type="button" class="mx" data-mcx aria-label="Cerrar">✕</button>':''; c.hidden=!h; }
function armar(){ MG.s=GEO.filter(function(s){return !V.z||s.z===V.z;}); mapaSVG.h=null; rotulosMapa.g=nombresMapa.g=null; var g=el('apsmap'); if(!g)return; g.innerHTML=mapaSVG();
  g.querySelectorAll('.mb path').forEach(function(p){p.classList.toggle('act',!!APL[clave(MG.s[+p.getAttribute('data-mb')].l)]);});
  var i=0, ts=g.querySelectorAll('.ml text'); MG.s.forEach(function(s){s.e.forEach(function(){if(!APL[clave(s.l)])ts[i].setAttribute('class','gris'); i++;});}); pintaColor(); pintarMapa(); tocadoMapa(); }
/* La página pasa de largo por el mapa (él, 24-dic-2026; igual que en Suelos): un dedo o la rueda mueven la página; dos dedos, ⌘/Ctrl + rueda o pantalla completa mueven el mapa */
var MTECLA=/Mac/.test(navigator.platform||'')?'⌘':'Ctrl', MAVR=false, MAVT=null, MTAC=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
function botonFull(){ return V.mfull?'✕ Cerrar':'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg> Pantalla completa'; }
function avisoMapa(t){ var a=document.getElementById('maviso'); if(!a)return; a.textContent=t; a.classList.add('ver'); clearTimeout(MAVT); MAVT=setTimeout(function(){ a.classList.remove('ver'); },1600); }
function pantallaMapa(si){ var w=document.getElementById('apsmapw'); if(!w)return; V.mfull=si; w.classList.toggle('full',si); w.querySelector('[data-mfu]').innerHTML=botonFull(); document.getElementById('maviso').classList.remove('ver'); leyendaFull(); pintarMapa(); }
function leyendaFull(){ var d=document.getElementById('mfley'); if(!d)return; d.innerHTML=[].map.call(document.querySelectorAll('#apsmley>div:not(.tot)'),function(x){ var i=x.querySelector('i'), t=x.querySelector('span').firstChild; return i&&t?'<span>'+i.outerHTML+esc(t.textContent)+'</span>':''; }).join(''); }
function dosDedos(){ var g=document.getElementById('apsmap'); if(!g||g.dosDedos)return; g.dosDedos=true; ['touchstart','touchmove'].forEach(function(n){ g.addEventListener(n,function(e){ if(e.touches.length>1&&e.cancelable)e.preventDefault(); },{passive:false}); }); }
function html(d){ D=d; APL={}; d.s.forEach(function(a){APL[clave(a.l)]=a;}); if(V.z==null)V.z=!d.s.length||d.s.some(function(a){return a.z==='Norte';})?'Norte':'Sur';
  function bs(at,l){return '<div class="mseg">'+l.map(function(x){return '<button type="button" '+at+'="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</div>';}
  function sv(d,n){return '<svg viewBox="0 0 24 24" width="'+n+'" height="'+n+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';}
  return '<div class="apsm"><div class="mfil"><div><b>Zona</b>'+bs('data-mzo',[['Norte','Norte'],['Sur','Sur'],['','Todas']])+'</div><div><b>Color del mapa</b>'+bs('data-mco',[['lab','Labor'],['dl','Días lucro'],['var','Variedad']])+'</div></div>'+
    '<div class="mcu"><div class="miz"><div class="mw'+(V.mfull?' full':'')+'" id="apsmapw"><svg id="apsmap" role="img" aria-label="Mapa de las suertes en Resumen APS"></svg><div class="nor" aria-hidden="true">N<i></i></div><div class="apsmctl"><button type="button" data-mz="0.7" aria-label="Acercar">'+sv('<path d="M12 5v14M5 12h14"/>',23)+'</button><button type="button" data-mz="1.43" aria-label="Alejar">'+sv('<path d="M5 12h14"/>',23)+'</button><button type="button" data-mz="0" aria-label="Ver todo el mapa">'+sv('<path d="M9 4L3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500L9 4zM9 4v13.500M15 6.500V20"/>',22)+'</button></div><div class="mfiz"><button type="button" data-mfu>'+botonFull()+'</button><div class="mfley" id="mfley"></div></div><div class="maviso" id="maviso" aria-live="polite"></div><div class="mesc" id="apsmesc"></div><div class="mcard" id="apsmcard" aria-live="polite" hidden></div></div>'+
    '<p class="mtip">Toque una suerte para ver sus datos. '+(MTAC?'Mueva y acerque el mapa con dos dedos, o ábralo en pantalla completa.':'Arrastre para moverse; acerque con + y − o con '+MTECLA+' y la rueda.')+'</p></div>'+
    '<aside class="mder"><section class="mle"><h3 id="apsmlti"></h3><p class="ms-s" id="apsmls"></p><div class="mley" id="apsmley"></div></section><button type="button" class="mimg" data-mimg>'+sv('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 17l5-5 4 4 3-3 6 5"/><circle cx="9" cy="9" r="1.5"/>',21)+' Imagen del mapa</button><p class="mdice" id="apsmdice" role="status"></p><p id="apsmnota"></p></aside></div></div>'; }
/* El mapa para la imagen que se comparte: los mismos colores y la misma vista de la pantalla, dibujados al tamaño de la hoja */
function mapaLienzo(w,h,k){ var vivo=document.getElementById('apsmap'), z=document.getElementById('apsmapw'), g=document.createElementNS('http://www.w3.org/2000/svg','svg'), m=V.mv, S='.ms path,.mb path,.ml text,.mn>g', cv=document.createElement('canvas'), x=cv.getContext('2d');
  g.innerHTML=mapaSVG(); var A=vivo.querySelectorAll(S); [].forEach.call(g.querySelectorAll(S),function(n,i){ var a=A[i]; n.setAttribute('class',(a.getAttribute('class')||'').replace(/\bon\b/,'').trim()); if(a.hasAttribute('fill'))n.setAttribute('fill',a.getAttribute('fill')); });
  m=m.todo?todoMapa({clientWidth:w,clientHeight:h}):{x:m.x,y:m.y,u:Math.max(z.clientWidth*m.u/w,z.clientHeight*m.u/h)}; var u=m.u, cerca=u<6.5;
  rotulosMapa(g,m); nombresMapa(g,m,w,h,[[0,h-52,160,h],[w-44,0,w,52]]); rotulosMapa.g=nombresMapa.g=null;
  cv.width=Math.round(w*k); cv.height=Math.round(h*k); x.scale(k,k); x.fillStyle='#F7F8F4'; x.fillRect(0,0,w,h); x.lineJoin=x.lineCap='round';
  function X(a){return (a-m.x)/u+w/2;} function Y(a){return (a-m.y)/u+h/2;} function fu(n){return /\bfuera\b/.test(n.getAttribute('class')||'');}
  x.save(); x.translate(w/2,h/2); x.scale(1/u,1/u); x.translate(-m.x,-m.y);
  [].forEach.call(g.querySelectorAll('.ms path'),function(n){ var p=new Path2D(n.getAttribute('d')), f=n.getAttribute('fill'); x.globalAlpha=fu(n)?.18:1; x.fillStyle=/^url/.test(f)?'#E9ECE6':f; x.fill(p,'evenodd');
    if(/^url/.test(f)){ x.save(); x.clip(p,'evenodd'); x.translate(m.x,m.y); x.scale(u,u); x.strokeStyle='#B4BDB4'; x.lineWidth=2; x.beginPath(); for(var i=-w/2-h;i<w/2+h;i+=9.9){ x.moveTo(i,h/2); x.lineTo(i+h,-h/2); } x.stroke(); x.restore(); }
    x.strokeStyle='rgba(21,32,26,.45)'; x.lineWidth=.6*u; x.stroke(p); });
  [].forEach.call(g.querySelectorAll('.mb path'),function(n){ x.globalAlpha=fu(n)?.18:1; x.strokeStyle='#15201A'; x.lineWidth=(/\bact\b/.test(n.getAttribute('class')||'')?(cerca?2.4:1.3):(cerca?1.2:.4))*u; x.stroke(new Path2D(n.getAttribute('d'))); }); x.restore();
  function letra(t,a,b,f,c,an,gi){ x.save(); x.translate(a,b); if(gi)x.rotate(gi*Math.PI/180); x.font=f; x.textAlign='center'; x.textBaseline='middle'; x.strokeStyle='rgba(255,255,255,.92)'; x.lineWidth=an; x.strokeText(t,0,0); x.fillStyle=c; x.fillText(t,0,0); x.restore(); }
  [].forEach.call(g.querySelectorAll('.ml text'),function(n){ if(n.style.display==='none'||fu(n))return; var q=n.getAttribute('transform').match(/-?[\d.]+(?:e-?\d+)?/g).map(Number), gr=n.getAttribute('class')==='gris'; letra(n.textContent,X(q[0]),Y(q[1]),(gr?'400':'700')+' 12px "Atkinson Hyperlegible",Arial,sans-serif',gr?'#66736B':'#15201A',3,q[2]||0); });
  [].forEach.call(g.querySelectorAll('.mn>g'),function(n){ if(n.style.display==='none'||fu(n))return; var q=n.firstChild.getAttribute('d'), t=n.lastChild; if(!q)return; q=q.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number); x.strokeStyle=x.fillStyle='#17324D'; x.lineWidth=1.2; x.beginPath(); x.moveTo(X(q[0]),Y(q[1])); x.lineTo(X(q[2]),Y(q[3])); x.stroke(); x.beginPath(); x.arc(X(q[2]),Y(q[3]),3,0,7); x.fill();
    letra(t.textContent,X(+t.getAttribute('x')),Y(+t.getAttribute('y')),'700 13px "Barlow Semi Condensed","Arial Narrow",sans-serif','#17324D',4); });
  var e=[100,200,500,1000,2000,5000].filter(function(d){return d/u<=130;}).pop()||100, l=e/u; x.fillStyle='rgba(247,248,244,.88)'; x.fillRect(6,h-46,Math.max(l,50)+16,40); x.fillRect(w-38,8,32,44); x.fillStyle='#15201A'; x.fillRect(14,h-18,l,4); x.font='14px "Atkinson Hyperlegible",Arial,sans-serif'; x.textAlign='left'; x.fillText(e>=1000?(e/1000)+' km':e+' m',14,h-25);
  x.font='700 14px "Atkinson Hyperlegible",Arial,sans-serif'; x.textAlign='center'; x.fillText('N',w-22,24); x.beginPath(); x.moveTo(w-22,31); x.lineTo(w-28,44); x.lineTo(w-16,44); x.fill(); return cv; }
/* En el celular se comparte y en el computador se descarga. Si el celular pide otro toque, la imagen ya queda lista. */
var MIMG=null;
function mandarImagen(clave,arma,nombre,baja,dice){ var cel=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)&&!!navigator.canShare;
  function va(F){ if(cel&&navigator.canShare({files:[F]})){ navigator.share({files:[F]}).then(function(){MIMG=null; dice('');},function(e){ if(e&&e.name==='AbortError'){ dice(''); return; } dice('La imagen está lista. Toque otra vez el botón para compartirla.'); }); return; } MIMG=null; baja(F,F.name); dice('Imagen descargada'); }
  if(MIMG&&MIMG.k===clave){ va(MIMG.f); return; } try{ arma().toBlob(function(b){ if(!b){ dice('No se pudo armar la imagen. Intente de nuevo.'); return; } MIMG={k:clave,f:new File([b],nombre,{type:'image/png'})}; va(MIMG.f); },'image/png'); }catch(e){ console.error(e); dice('No se pudo armar la imagen. Cierre la aplicación y vuelva a abrirla.'); } }
function imagenMapa(){ var Y=D.ley, z=V.z?'Zona '+V.z:'Zonas Norte y Sur', N={lab:'labor',dl:'días lucro',var:'variedad'}[V.c], F=[], n=Y.R.length, i, k=n>6?Math.ceil(n/Math.ceil(n/5)):n, C=Y.R.map(function(r){return {c:r.c,n:r.n,v:ha(r.h),u:'ha',p:pl(r.q)+' · '+mPct(r.h,Y.T)};});
  for(i=0;i<n;i+=k)F.push(C.slice(i,i+k)); if(V.c==='dl'&&Y.top.length)F.push(Y.top.map(function(a){return {c:[D.cdl(a.lu)],n:'Lote '+a.l,v:String(a.lu),u:a.lu===1?'día':'días',p:a.s};}));
  mandarImagen(JSON.stringify([V.z,V.c,V.mv,D.fecha]),function(){ return APSINF.mapa({n:'Mapa por '+N,neg:z,gris:' · '+pl(Y.n)+' · '+ha(Y.T)+' ha',l3:D.fecha+' · Producciones Agrícolas CAVI',filas:F,
    nota:'Hectáreas de Resumen APS, no del dibujo. En gris claro, los lotes que no están en Resumen APS.'+(V.c==='dl'&&Y.dias?' Días lucro de '+Y.dias[0]+' (verde) a '+Y.dias[1]+' (rojo); en la segunda fila, las que más días llevan.':'')+(Y.par?' «Sembrada» incluye '+ha(Y.par)+' ha de siembras en proceso.':'')+(V.mv.todo?'':' Mapa acercado: las hectáreas son de toda la zona.')+(Y.sin.length?' Sin dibujo en el mapa: '+Y.sin.join(', ')+'.':''),
    gen:['Generado '+D.gen,D.quien],mapa:mapaLienzo}); },'Mapa APS '+(V.z?V.z+' ':'')+N+' '+D.gen.replace(/\//g,'-')+'.png',D.bajar,function(m){ el('apsmdice').textContent=m; }); }
document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('.apsm button'); if(!b)return;
  if(b.hasAttribute('data-mimg'))imagenMapa();
  else if(b.hasAttribute('data-mfu'))pantallaMapa(!V.mfull);
  else if(b.hasAttribute('data-mz'))zoomMapa(+b.getAttribute('data-mz'));
  else if(b.hasAttribute('data-mzo')){ V.z=b.getAttribute('data-mzo'); V.mv=null; V.ms=null; armar(); }
  else if(b.hasAttribute('data-mco')){ V.c=b.getAttribute('data-mco'); pintaColor(); }
  else if(b.hasAttribute('data-mcx')){ V.ms=null; tocadoMapa(); }
  else if(b.hasAttribute('data-mlo')){ var k=clave(b.getAttribute('data-mlo')), s=MG.s.filter(function(x){return clave(x.l)===k;})[0]; if(s){ V.ms=s.l; V.mv={x:s.x,y:-s.y+(el('apsmapw').clientWidth<600?330:0),u:3}; /* en el celular, el lote queda arriba de la ficha */ pintarMapa(); tocadoMapa(); el('apsmapw').scrollIntoView({block:'nearest'}); } } });
(function(){ var pt={}, mov=0, ini=null, x0=0;
  function svg(e){return e.target.closest&&e.target.closest('#apsmap');}
  function pos(e){var r=el('apsmapw').getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top];}
  document.addEventListener('wheel',function(e){ if(!svg(e))return; var c=e.ctrlKey||e.metaKey; if(!V.mfull&&!c){ if(!MAVR){ MAVR=true; avisoMapa('Para acercar el mapa use '+MTECLA+' y la rueda'); } return; } e.preventDefault(); var p=pos(e), dy=e.deltaY*(e.deltaMode===1?33:1); zoomMapa(Math.max(.8,Math.min(1.25,Math.exp(dy*(e.ctrlKey?.01:.002)))),p[0],p[1]); },{passive:false});
  document.addEventListener('pointerdown',function(e){ if(!svg(e))return; if(!Object.keys(pt).length){mov=0; ini=e.target; x0=pos(e)[0];} pt[e.pointerId]=pos(e); });
  document.addEventListener('pointermove',function(e){ var a=pt[e.pointerId]; if(!a||!el('apsmapw')||!V.mv)return; var b=pos(e), ids=Object.keys(pt), m=V.mv;
    if(ids.length===1){ mov+=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]); pt[e.pointerId]=b; if(!V.mfull&&e.pointerType!=='mouse'){ if(Math.abs(b[0]-x0)>24)avisoMapa('Use dos dedos para mover el mapa'); return; } if(mov>6){ V.mv={x:m.x-(b[0]-a[0])*m.u,y:m.y-(b[1]-a[1])*m.u,u:m.u}; pintarMapa(); } return; }
    var o=pt[ids.filter(function(i){return i!==String(e.pointerId);})[0]], d0=Math.hypot(a[0]-o[0],a[1]-o[1]), d1=Math.hypot(b[0]-o[0],b[1]-o[1]); mov=99; pt[e.pointerId]=b; V.mv={x:m.x-(b[0]-a[0])/2*m.u,y:m.y-(b[1]-a[1])/2*m.u,u:m.u}; if(d0>10&&d1>10)zoomMapa(d0/d1,(b[0]+o[0])/2,(b[1]+o[1])/2); });
  function fin(e){ if(!pt[e.pointerId])return; delete pt[e.pointerId]; if(e.type==='pointercancel'||mov>6||!ini||Object.keys(pt).length)return; var s=ini.closest('[data-ms]'); V.ms=s&&MG.s[+s.getAttribute('data-ms')]?MG.s[+s.getAttribute('data-ms')].l:null; tocadoMapa(); }
  document.addEventListener('pointerup',fin); document.addEventListener('pointercancel',fin); window.addEventListener('keydown',function(e){ if(e.key!=='Escape'||!V.mfull||!el('apsmap'))return; if([].some.call(document.querySelectorAll('.aps-drawer,.aps-modal'),function(x){return x.getClientRects().length;}))return; e.stopPropagation(); pantallaMapa(false); },true); window.addEventListener('resize',function(){if(el('apsmap'))pintarMapa();}); })();
var css=document.createElement('style'); css.textContent=
'.apsm{display:grid;gap:12px;grid-template-columns:minmax(0,1fr) 340px}.apsm .mw{position:relative;overflow:hidden;background:#F7F8F4;color:#15201A;border:1px solid var(--line);border-radius:14px;height:calc(100vh - 185px);min-height:440px}'+
'#apsmap{position:absolute;inset:0;width:100%;height:100%;cursor:grab;user-select:none;-webkit-user-select:none}#apsmap:active{cursor:grabbing}'+
'#apsmap .ms path{fill-rule:evenodd;stroke:rgba(21,32,26,.45);stroke-width:.6;vector-effect:non-scaling-stroke;cursor:pointer}'+
'#apsmap .mb path{fill:none;stroke:#15201A;stroke-width:.4;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke;pointer-events:none}#apsmap .mb path.act{stroke-width:1.3}#apsmap.cerca .mb path{stroke-width:1.2}#apsmap.cerca .mb path.act{stroke-width:2.4}#apsmap .mb path.on,#apsmap.cerca .mb path.on{stroke:#17324D;stroke-width:4.5}'+
'#apsmap text{pointer-events:none;paint-order:stroke;stroke:rgba(255,255,255,.92);stroke-linejoin:round;text-anchor:middle;dominant-baseline:central}#apsmap .ml{fill:#15201A;font-family:var(--f-body);font-weight:700}#apsmap .ml .gris{fill:#66736B;font-weight:400}'+
'#apsmap .mn{fill:#17324D;font-family:var(--f-head);font-weight:700}#apsmap .mn path{fill:none;stroke:#17324D;stroke-width:1.2;vector-effect:non-scaling-stroke;pointer-events:none}#apsmap .mn .pt{stroke-width:6;stroke-linecap:round}'+
'.apsm .mesc{position:absolute;left:14px;bottom:12px;border:solid #15201A;border-width:0 2px 2px;font-size:12px;font-weight:700;text-align:center;line-height:1.5;pointer-events:none}'+
'.apsmctl{position:absolute;right:10px;top:10px;display:grid;gap:8px}.apsmctl button{width:48px;height:48px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:700 22px var(--f-body);cursor:pointer}'+
'.apsm .mcard{position:absolute;right:10px;bottom:10px;width:min(340px,calc(100% - 20px));background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:0 6px 20px -8px rgba(10,20,14,.4);padding:12px 48px 12px 14px;display:grid;gap:3px;font-size:14px;color:var(--ink-2)}.apsm .mcard[hidden]{display:none}.apsm .mcard>b{font-family:var(--f-head);font-size:21px;color:var(--ink)}.apsm .mcard strong{color:var(--ink)}.apsm .mcard .aps-btn{margin-top:6px;justify-self:start}.apsm .mcard .mx{position:absolute;right:2px;top:2px;width:44px;height:44px;border:0;background:transparent;font-size:16px;cursor:pointer}'+
'.apsm .mpan{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:16px;align-content:start}.apsm .mseg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}.apsm .mseg button{min-height:44px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font:700 14px var(--f-body);cursor:pointer}.apsm .mseg button[aria-pressed="true"]{background:var(--brand);color:var(--brand-ink);border-color:var(--brand)}'+
'.apsm .mley{display:grid;gap:8px;font-size:14px}.apsm .mley>div,.apsm .mley>button{display:grid;grid-template-columns:18px minmax(0,1fr) auto 66px;gap:8px;align-items:center;text-align:left}.apsm .mley>button{border:0;background:transparent;padding:0;min-height:36px;cursor:pointer;font:inherit}.apsm .mley i{width:18px;height:18px;border-radius:4px;border:1px solid rgba(0,0,0,.15)}.apsm .mley em{font-style:normal;color:var(--ink-3);font-size:13px;text-align:right}.apsm .mley .tot{border-top:1px solid var(--line);padding-top:8px;font-weight:700}.apsm .mley .tot i{visibility:hidden}.apsm .mley .tot em{font-weight:400}'+
'.apsm .esc{background:linear-gradient(90deg,#63BE7B,#FFEB84,#F8696B)}.apsm div.esc{height:16px;border-radius:5px;border:1px solid rgba(0,0,0,.15)}.apsm .mley p{margin:3px 0 0;display:flex;justify-content:space-between;font-size:13px;color:var(--ink-2)}.apsm .mley p.mt{font-weight:700}#apsmnota{margin:12px 0 0;font-size:13px;color:var(--ink-2)}'+
'@media (max-width:899px){.apsm{grid-template-columns:minmax(0,1fr)}.apsm .mw:not(.full){height:52vh;min-height:330px}.apsm .mpan{display:contents}.apsm .mop{order:-1}.apsm .mle{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px}.apsmctl{top:auto;bottom:10px;grid-auto-flow:column}.apsm .mcard{bottom:66px}}';
css.textContent+='.apsm .mw.full{position:fixed;inset:0;z-index:40;height:auto;min-height:0;border:0;border-radius:0}#apsmap{touch-action:pan-y}.apsm .mw.full #apsmap{touch-action:none}.apsm .mw .mfiz{position:absolute;left:10px;top:10px;display:grid;gap:8px;justify-items:start;pointer-events:none}.apsm .mw.full .mfiz{left:max(10px,env(safe-area-inset-left,0px));top:max(10px,env(safe-area-inset-top,0px))}.apsm .mw .mfiz button{pointer-events:auto;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:700 15px var(--f-body);cursor:pointer}.apsm .mw .mfley{display:none;pointer-events:auto;max-height:45vh;overflow:auto;background:rgba(255,255,255,.93);color:#15201A;border:1px solid var(--line);border-radius:10px;padding:8px 10px;gap:4px;font-size:13px}.apsm .mw.full .mfley{display:grid}.apsm .mw .mfley span{display:flex;align-items:center;gap:6px}.apsm .mw .mfley i{width:14px;height:14px;border-radius:3px;flex:none;border:1px solid rgba(0,0,0,.15)}.apsm .mw .maviso{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:4;pointer-events:none;background:rgba(21,32,26,.86);color:#fff;font-weight:700;border-radius:12px;padding:12px 16px;text-align:center;width:max-content;max-width:80%;opacity:0;transition:opacity .2s}.apsm .mw .maviso.ver{opacity:1}';
document.head.appendChild(css);
window.APS_MAPA={html:html,montar:function(){ dosDedos(); armar(); }};
})();
