/* Control labores campo · reglas y cálculos (sin pantalla). Reglas acordadas con él el 1-ene-2027: docs/REGLAS-NEGOCIO.md */
(function(){
"use strict";
/* ---------------- Reglas de roturación (las que se pueden cambiar quedan copiadas en cada evaluación) ---------------- */
var IMPL={
  tandem:{n:'Tándem',f:'uno'}, triple:{n:'Triple',f:'tres'}, mod4:{n:'Modificado 4 vástagos',f:'dos'}, topo:{n:'Topo',f:'uno'},
  mini:{n:'Mini tándem',f:'uno'}, ceni:{n:'Cenitándem',f:'uno'}, conv:{n:'Convencional',f:'uno'}
}, ORDEN=['tandem','triple','mod4','topo','mini','ceni','conv'];
var BASE={ver:1,tol:5,metros:20,dias:8,pausa:20,diasCorte:60,var1:10,var2:20,op1:[15,30],op2:[20,40],
  prof:{tandem:[50,60],triple:[40,45],mod4:[50,60],topo:[50,60],mini:[50,60],ceni:[50,60],conv:[50,60]},
  metas:[{desde:'2027-1',v:90}],
  /* Porcentaje de resiembra (él, 1-ene-2027): surcos (mínimo minS; ha por hectárea hasta «hasta» ha; después, mas por ha), espacio que se cuenta (m), tope de conforme (%), edad ideal y material */
  resi:{ha:5,hasta:8,mas:1,minS:20,min:.8,max:5,soca:[30,50],plant:[30,60],tallos:2,paq:30,mac:1,fecha:120},
  /* Caña dejada en campo (él, 1-ene-2027): tope (t/ha), sitio normal (surcos × m), área mínima del sitio (m²), cercanía al sugerido y entre sitios (m), pesada que se pregunta (kg) */
  cana:{max:2,sur:6,lar:3,min:29.7,llega:20,junto:30,mucho:20,pausa:25},
  /* Fertilización granulada (él, 1-ene-2027): tolerancia de los sinfines y de la dosis (%), aviso si las salidas 2 y 3 son distintas (%), cambio que se pregunta entre descargas (%: sin ajustar, ajustada), días para abonar (soca, plantilla) y pausa */
  fert:{tol:12,dosis:5,dif:12,raro:[30,50],pausa:25},
  /* Riego por gravedad (él, 2-ene-2027): velocidad que cumple y la que se busca (m/min), metros entre marcas, minutos de espera y metros al borde de la canaleta. Avisos, propuestos por Claude y aceptados: sitios juntos (m), caudal distinto (%), avance raro (min en 10 m), set parejo (%), cambio grande de ventanas (%) */
  riego:{v:[.7,1.5],obj:1,met:10,espera:2,borde:7,junto:5,raro:50,ava:[3,40],par:10,cambio:50}};
var TABLA=[[4,23],[5,26],[6,29],[7,32],[8,35],[9,38],[10,41],[11,44],[12,46],[1e9,50]]; /* menos de X ha → puntos (renglón de abajo) */
var PARTES=['Cabecera','Centro','Recibidora'], LET='ABCDEF';
function clon(o){ return o==null?o:JSON.parse(JSON.stringify(o)); }
function reglas(g){ var r=clon(BASE); if(g){ Object.keys(g).forEach(function(k){ r[k]=clon(g[k]); }); r.prof=Object.assign(clon(BASE.prof),g.prof||{}); } return r; }
function r1(n){ return Math.round((n+1e-9)*10)/10; }
function r2(n){ return Math.round((n+1e-9)*100)/100; }
function puntosDe(ha){ for(var i=0;i<TABLA.length;i++)if(r2(ha)<TABLA[i][0])return TABLA[i][1]; return 50; }
function porParte(n){ var b=Math.floor(n/3), s=n%3; return {Cabecera:b+(s>0?1:0),Centro:b+(s>1?1:0),Recibidora:b}; }
/* Separación entre vástagos para una siembra D (cm). Ecuación de su formato: D = (25+20)×2 + lo que queda */
function separacion(k,D){ var f=IMPL[k].f;
  if(f==='uno')return {debe:D,pares:[[0,1]],v:[D/2,D*1.5]};
  if(f==='tres')return {debe:(D-90)/2,pares:[[0,1],[1,2],[3,4],[4,5]],v:[45,D/2,D-45,D+45,D*1.5,2*D-45]};
  return {debe:D-90,pares:[[0,1],[2,3]],v:[45,D-45,D+45,2*D-45]}; }
function parTxt(p){ return 'De '+LET[p[0]]+' a '+LET[p[1]]; }

/* ---------------- Resultado ---------------- */
function estad(v,lo,hi){ var n=v.length; if(!n)return null; var s=v.reduce(function(a,b){return a+b;},0), m=s/n, d=n>1?Math.sqrt(v.reduce(function(a,x){return a+(x-m)*(x-m);},0)/(n-1)):0;
  return {n:n,prom:r1(m),m:m,desv:d,cv:m?100*d/m:0,min:Math.min.apply(null,v),max:Math.max.apply(null,v),baj:v.filter(function(x){return x<lo;}).length,en:v.filter(function(x){return x>=lo&&x<=hi;}).length,alt:v.filter(function(x){return x>hi;}).length}; }
function nivel(cv,r){ r=r||BASE; cv=r1(cv); return cv<r.var1?'Pareja':cv<=r.var2?'Variable':'Dispareja'; }
function medidas(pts,parte){ var o=[]; (pts||[]).forEach(function(p){ if(!parte||p.p===parte)o=o.concat(p.m); }); return o; }
/* ev: evaluación con su regla propia (ev.regla). Devuelve {imp:{…}|null, lab:{…}|null} */
function resultado(ev){ if(ev.labor==='resiembra')return {imp:null,lab:resiembra(ev)}; if(ev.labor==='cana')return {imp:null,lab:cana(ev)}; if(ev.labor==='fert')return fert(ev); if(ev.labor==='riego')return {imp:null,lab:riego(ev)};
  var r=reglas(ev.regla), out={imp:null,lab:null}, s, lo, hi;
  if(ev.que.imp){ s=separacion(ev.implemento,ev.siembra); lo=s.debe-r.tol; hi=s.debe+r.tol;
    var mal=[]; (ev.sep||[]).forEach(function(x,i){ if(x<lo||x>hi)mal.push({par:s.pares[i],dif:r1(x<lo?lo-x:x-hi),alto:x>hi}); });
    out.imp={ok:!mal.length,debe:s.debe,lo:lo,hi:hi,mal:mal}; }
  if(ev.que.lab){ var g=r.prof[ev.implemento], e=estad(medidas(ev.puntos),g[0],g[1]);
    if(e){ out.lab={ok:e.prom>=g[0]&&e.prom<=g[1],lo:g[0],hi:g[1],e:e,nivel:nivel(e.cv,r),partes:{}};
      out.lab.solo=out.lab.ok&&e.en*2<e.n; PARTES.forEach(function(p){ out.lab.partes[p]=estad(medidas(ev.puntos,p),g[0],g[1]); }); } }
  return out; }
/* ---------------- Porcentaje de resiembra ---------------- */
/* ev.tab = [{n: surcos por medir, h: medidos, l: largo del surco (m)}]; ev.puntos = un renglón por espacio {t: tablón, s: surco, m:[metros]} */
function surcosDe(area,r){ var q=r.resi, a=r2(area), sube=function(x){return Math.ceil(r2(x)-1e-9);}, h=q.hasta;
  return Math.max(q.minS||1,h&&a>h?sube(q.ha*h)+sube(q.mas*(a-h)):sube(q.ha*a)); }
function muestraT(r){ var q=r.resi; return q.hasta?num(q.ha)+' surcos por ha hasta '+num(q.hasta)+' ha; después, '+num(q.mas)+' más por ha. Mínimo '+num(q.minS):num(q.ha)+' surcos por ha'; }
/* Reparte n surcos según el peso de cada tablón (mayores restos), mínimo uno por tablón */
function reparte(n,w){ var k=w.length, t=w.reduce(function(a,b){return a+b;},0), q=w.map(function(x){return t?n*x/t:n/k;}), o=q.map(Math.floor), f=n-o.reduce(function(a,b){return a+b;},0);
  q.map(function(x,i){return [x-o[i],i];}).sort(function(a,b){return b[0]-a[0]||a[1]-b[1];}).slice(0,f).forEach(function(x){ o[x[1]]++; }); return o.map(function(x){return Math.max(1,x);}); }
/* De cada cuántos surcos se mide uno para abarcar el tablón. ha = área del tablón si se conoce */
function cadaCuantos(n,largo,ha,D){ if(!(largo>0&&n>0&&ha>0))return null; return Math.max(1,Math.round(ha*10000/(D/100)/largo/n)); }
function resiembra(ev){ var r=reglas(ev.regla).resi, S=0, N=0, t=ev.tab.map(function(x,i){ var p=ev.puntos.filter(function(q){return q.t===i+1;}), s=p.reduce(function(a,q){return a+q.m[0];},0), m=x.h*x.l, con={}; p.forEach(function(q){con[q.s]=1;}); S+=s; N+=m; return {n:x.h,l:x.l,m:r2(m),s:r2(s),e:p.length,sin:x.h-Object.keys(con).length,p:m?100*s/m:0}; });
  if(!N)return null; var p=100*S/N, h=10000/(ev.siembra/100)*p/100, ok=S/N*100<r.max-1e-9, sube=function(x){return Math.ceil(x-1e-9);};
  return {ok:ok,p:p,s:r2(S),m:r2(N),max:r.max,t:t,mal:t.map(function(x,i){return x.p>=r.max-1e-9?i+1:0;}).filter(Boolean),ph:h*r.tallos/r.paq,ps:sube(h*r.tallos/r.paq*ev.area),mh:h*r.mac,ms:sube(h*r.mac*ev.area)}; }
function mil(x,d){ var p=num(x,d).split(','); p[0]=p[0].replace(/\B(?=(\d{3})+$)/g,'.'); return p.join(','); }
/* Porcentaje con dos decimales, sin que el redondeo lo pase del 5 % (4,996 no se muestra como 5,00 conforme) */
function pctR(p,max){ var v=r2(p); if(max!=null&&p<max-1e-9&&v>=max)v=max-.01; return num(v,2)+' %'; }
/* Edad de la caña: último corte o siembra que conocen Labores de campo y el OSA */
function edades(docs,suertes,hoy){ var L={}; ((docs&&docs.items)||[]).forEach(function(x){ var c=deSerial(x.corte), l=nLote(x.lote); if(c&&c<=hoy&&(!L[l]||c>L[l].corte))L[l]={corte:c,tipo:x.tipo==='PLANTILLA'?'PLANTILLA':'SOCA'}; });
  var o={}; suertes.forEach(function(s){ var g=s.zona==='Norte'?L[s.lote]:null, c=s.corte, t=s.cortes!=null&&s.cortes!==''&&+s.cortes===0?'PLANTILLA':'SOCA', de='OSA'; if(g&&(!c||g.corte>c)){ c=g.corte; t=g.tipo; de='Labores de campo'; } o[s.lote]={corte:c,tipo:t,de:de,edad:c?dias(c,hoy):null}; }); return o; }
function ideal(tipo,r){ return tipo==='PLANTILLA'?r.resi.plant:r.resi.soca; }
function yaResi(evs,lote,corte){ return evs.filter(function(e){ return valida(e)&&nLote(e.lote)===lote&&e.corte&&corte&&Math.abs(dias(e.corte,corte))<=20; })[0]||null; }
/* {sug: en edad ideal sin evaluar, prox: les falta poco, pas: se pasaron hace menos de 30 días} */
function progResi(suertes,ed,evs,r){ var P={sug:[],prox:[],pas:[]}; suertes.forEach(function(s){ var e=ed[s.lote]; if(!e||e.edad==null||e.edad<0)return; var g=ideal(e.tipo,r), o={k:s.lote+'|'+e.corte+'|R',lote:s.lote,hda:s.hda,cod:s.cod,tec:s.tec,zona:s.zona,area:s.area,corte:e.corte,tipo:e.tipo,edad:e.edad,quedan:g[1]-e.edad,falta:g[0]-e.edad};
    if(!(s.area>0)||o.falta>15||o.quedan<-30||yaResi(evs,s.lote,e.corte))return; (o.falta>0?P.prox:o.quedan<0?P.pas:P.sug).push(o); });
  P.sug.sort(function(a,b){return a.quedan-b.quedan||b.area-a.area;}); P.prox.sort(function(a,b){return a.falta-b.falta||b.area-a.area;}); P.pas.sort(function(a,b){return b.quedan-a.quedan||b.area-a.area;}); return P; }
/* ---------------- Caña dejada en campo (reglas de él, 1-ene-2027) ---------------- */
/* ev.puntos = un renglón por sitio {n, p:{tipo:[[báscula, costal],…]}, seca:[cantidad, kg], cepa:[cantidad, kg], x, y, fin, …}; ev.sur surcos × ev.lar metros × siembra = área de cada sitio */
var TCANA=[['cs','Corta sin cortar','Tocón de 6 a 50 cm, pegado a la cepa','La altura de corte puede estar muy alta.'],['cc','Corta cortada','Trozo de 6 a 50 cm, suelto en el suelo','Los vagones pueden ir muy llenos o la cosechadora puede estar botando trozos.'],
  ['ls','Larga sin cortar','Más de 50 cm, todavía en pie','La cepa puede estar muy grande o la caña muy caída. Revise la velocidad de la máquina.'],['lc','Larga cortada','Más de 50 cm, suelta en el suelo','El personal del repique pudo no recogerla, o la caña estaba muy caída.'],
  ['co','Adherida al cogollo','Tallo que quedó pegado al cogollo','El descogollador puede no estar funcionando.'],['ap','Aplastada','Tallo pisado por las máquinas','Puede haber mucha caña: los rodillos no la empujan bien hacia adentro y la máquina la pisa.'],
  ['de','Desfibrada','Tallo roto o rajado','Las cuchillas pueden no dar un corte limpio y dañar la caña por el golpe.']];
function tiposDe(ev){ return TCANA.filter(function(t){return ev.corteT!=='man'||t[0]!=='de';}); }
function sitiosDe(area){ var a=r2(area); return a<1?3:a<=5?5:10; }
function m2Sitio(ev){ return ev.sur*ev.lar*ev.siembra/100; }
function neto(z){ return r2(z[0]-z[1]); }
function kgTipo(p,k){ return r2(((p.p||{})[k]||[]).reduce(function(s,z){return s+neto(z);},0)); }
function kgSitio(p){ return r2(TCANA.reduce(function(s,t){return s+kgTipo(p,t[0]);},0)); }
function cana(ev){ var r=reglas(ev.regla).cana, P=ev.puntos.filter(function(p){return p.fin;}), n=P.length; if(!n)return null; var m2=n*m2Sitio(ev), K=10/m2;
  var t=tiposDe(ev).map(function(x){ var k=r2(P.reduce(function(s,p){return s+kgTipo(p,x[0]);},0)); return {k:x[0],n:x[1],kg:k,th:k*K}; }), kg=r2(t.reduce(function(s,x){return s+x.kg;},0)), th=kg*K, o=function(c){ return P.reduce(function(s,p){ var z=p[c]||[0,0]; return [s[0]+(z[0]||0),r2(s[1]+(z[1]||0))]; },[0,0]); };
  t.forEach(function(x){ x.pc=kg?100*x.kg/kg:0; }); var or=t.filter(function(x){return x.kg>0;}).sort(function(a,b){return b.kg-a.kg;});
  return {ok:r2(th)<=r.max,th:th,kg:kg,m2:r2(m2),n:n,max:r.max,t:t,top:or.slice(0,2).map(function(x){return x.k;}),ton:th*ev.area,pt:ev.tch>0?100*th/ev.tch:null,seca:o('seca'),cepa:o('cepa')}; }
function causa(k){ return TCANA.filter(function(t){return t[0]===k;})[0]; }
/* TCH de ESA cosecha: 1) cosechas preliminares; 2) OSA, solo si su fecha de corte es la misma y el OSA es de 25 días después o más: entre los OSA del 24-nov y el 10-dic-2026 el TCH cambió, con el mismo corte, en 11 suertes cortadas 23 días antes o menos. Si no, null. */
function tchDe(s,co,corte){ if(!corte||!s)return null; var ce=function(f){ return f&&Math.abs(dias(f,corte))<=15; };
  if(co&&co.ton>0&&co.ti!=='I'&&s.area>0&&[co.fecha].concat((co.partes||[]).map(function(p){return p.f;})).some(function(f){return ce(deSerial(f));}))return {v:r1(co.ton/s.area),de:'Cosechas preliminares'};
  if(s.tch>0&&ce(s.corteR)&&s.osaF&&dias(s.corteR,s.osaF)>=25)return {v:r1(s.tch),de:'OSA'}; return null; }
/* Zona Norte: cortadas y sin la primera roturación. Recién cortadas primero. */
/* Corte de la cosecha preliminar. Iniciada (I) no sirve: falta caña por cortar. */
function cortePre(c){ if(!c||c.ti==='I')return null; return [c.fecha].concat((c.partes||[]).map(function(p){return p.f;})).filter(Boolean).map(deSerial).sort().pop()||null; }
/* Guía: 1) cosechas preliminares; 2) socas de Labores de campo; 3) corte del OSA sin labores (ren: puede estar en renovación; las de variedad Renovación no salen). Plantillas no: su fecha es de siembra. */
function progCana(rot,por,evs,hoy,r,cos){ cos=cos||{}; var U={}, O=[]; rot.g.forEach(function(g){ if(g.corte&&g.corte<=hoy&&por[g.lote]&&(!U[g.lote]||g.corte>U[g.lote].corte))U[g.lote]=g; });
  Object.keys(por).forEach(function(l){ var s=por[l], g=U[l], co=cos[l], c=null, de='', cp=cortePre(co); if(s.zona!=='Norte'||!(s.area>0))return;
    if(cp&&cp<=hoy&&(!g||g.corte<=cp||dias(cp,g.corte)<=15)){ c=cp; de='Cosechas preliminares'; } else if(co&&co.ti==='I'&&co.fecha&&(!g||Math.abs(dias(deSerial(co.fecha),g.corte))<=15))return;
    else if(g&&g.tipo!=='PLANTILLA'){ c=g.corte; de='Labores de campo'; }
    if(s.corteR&&s.corteR<=hoy&&!/renovaci/i.test(s.variedad)&&(!c||dias(c,s.corteR)>15)&&(!g||dias(g.corte,s.corteR)>15)){ c=s.corteR; de='OSA'; }
    if(!c)return; var d=dias(c,hoy), m=g&&Math.abs(dias(g.corte,c))<=15?g:null; if(d>r.diasCorte||yaResi(evs,l,c))return;
    if(m){ var a=m.p[1]; if(m.tipo==='PLANTILLA'||!a||a.ini||a.pend<=.1||m.p[2]&&m.p[2].ini)return; }
    O.push({k:l+'|'+c+'|C',lote:l,hda:s.hda,cod:s.cod,tec:s.tec,zona:s.zona,area:s.area,cortes:s.cortes,corte:c,dias:d,de:de,ren:de==='OSA'}); });
  return O.sort(function(a,b){return (b.de==='Cosechas preliminares')-(a.de==='Cosechas preliminares')||a.dias-b.dias||b.area-a.area;}); }
/* Reparte n sitios por tamaño. Si alcanza, cada tablón lleva por lo menos uno; el total nunca cambia. */
function reparteS(n,w){ var k=w.length, t=w.reduce(function(a,b){return a+b;},0), q=w.map(function(x){return t?n*x/t:n/k;}), o=q.map(Math.floor), f=n-o.reduce(function(a,b){return a+b;},0);
  q.map(function(x,i){return [x-o[i],i];}).sort(function(a,b){return b[0]-a[0]||a[1]-b[1];}).slice(0,f).forEach(function(x){o[x[1]]++;}); if(n>=k)for(var z=o.indexOf(0);z>=0;z=o.indexOf(0)){ o[o.indexOf(Math.max.apply(null,o))]--; o[z]++; } return o; }
/* Sitios al azar: cada tablón se parte en franjas de igual área y sale un punto al azar en cada una, lejos del borde. Orden para caminar menos desde «yo». */
function sugeridos(q,n,yo,azar){ var R=azar||Math.random, w=q.a&&q.a.length===q.r.length?q.a.map(Number):q.r.map(function(){return 1;}), F=[];
  reparteS(n,w).forEach(function(c,t){ if(!c)return; var r=q.r[t], b=[1e12,1e12,-1e12,-1e12], l=[], z=0; r.forEach(function(p){ b=[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])]; });
    while(l.length<1200&&z++<60000){ var x=b[0]+R()*(b[2]-b[0]), y=b[1]+R()*(b[3]-b[1]); if(dentro(x,y,r))l.push([x,y]); } if(!l.length)return;
    var mx=0,my=0,sx=0,sy=0,xy=0; l.forEach(function(p){mx+=p[0]/l.length;my+=p[1]/l.length;}); l.forEach(function(p){sx+=(p[0]-mx)*(p[0]-mx);sy+=(p[1]-my)*(p[1]-my);xy+=(p[0]-mx)*(p[1]-my);}); var an=.5*Math.atan2(2*xy,sx-sy), C=Math.cos(an), S=Math.sin(an); l.sort(function(a,b){return a[0]*C+a[1]*S-b[0]*C-b[1]*S;});
    for(var i=0;i<c;i++){ var f=l.slice(Math.floor(i*l.length/c),Math.floor((i+1)*l.length/c)), g=[20,12,6,0].map(function(m){return f.filter(function(p){return aBorde(p[0],p[1],r)>=m;});}).filter(function(x){return x.length;})[0]; F.push({t:t+1,l:g}); } });
  var mejor=null, md=-1; for(var k=0;k<400&&md<45;k++){ var P=F.map(function(f){ var p=f.l[Math.floor(R()*f.l.length)]; return {x:r1(p[0]),y:r1(p[1]),t:f.t}; }), d=1e9; P.forEach(function(a,i){ for(var j=0;j<i;j++)d=Math.min(d,Math.hypot(a.x-P[j].x,a.y-P[j].y)); }); if(d>md){ md=d; mejor=P; } }
  return ordena(mejor||[],yo); }
function ordena(P,yo){ var o=[], l=P.slice(), a=yo||l[0]; while(l.length){ l.sort(function(u,v){return Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(v.x-a.x,v.y-a.y);}); a=l.shift(); o.push(a); }
  var T=function(q){ return q.reduce(function(s,p,i){ var z=i?q[i-1]:yo; return z?s+Math.hypot(p.x-z.x,p.y-z.y):s; },0); }, me=true; while(me){ me=false; for(var i=0;i<o.length-1;i++)for(var j=i+1;j<o.length;j++){ var q=o.slice(0,i).concat(o.slice(i,j+1).reverse(),o.slice(j+1)); if(T(q)<T(o)-1e-6){ o=q; me=true; } } } return o; }
/* ---------------- Fertilización granulada (reglas de él, 1-ene-2027) ---------------- */
/* ev.puntos = un renglón por descarga {n, f: 1 sinfines | 2 dosis, b:[báscula ×4], c:[costal ×4], t: segundos, hora}. res.imp = condición de la suerte; res.lab = sinfines; res.dosis = kg/ha (no califica) */
function confF(ev){ var d=ev.despaje; return d==='2x1'?{ns:3,w:[1,.5,.5,1],n:'2x1'}:d==='4x1'&&(ev.lado===1||ev.lado===4)?{ns:2.5,w:ev.lado===4?[.5,.5,.5,1]:[1,.5,.5,.5],n:'4x1'}:d==='pl'?{ns:2,w:[.5,.5,.5,.5],n:'Plantilla'}:null; }
function areaF(ev){ var q=confF(ev); return q&&ev.largo>0?ev.largo*ev.siembra/100*q.ns/10000:null; }
function tiempoF(ev){ return ev.ida>0&&ev.vuelta>0?(ev.ida+ev.vuelta)/2:null; }
function velF(ev){ var t=tiempoF(ev); return t&&ev.largo>0?ev.largo/t*3.6:null; }
function mmss(s){ var m=Math.floor(s/60), x=s-m*60, k=Math.round((x-Math.floor(x))*10); return m+':'+dos(Math.floor(x))+(k?','+k:''); }
/* Abono de cada salida, sin su costal */
function netoF(p){ return p.b.map(function(x,i){return r2(x-p.c[i]);}); }
/* d = abono de las 4 salidas. Por surco = suma real ÷ surcos; la salida media se dobla SOLO en su desviación, nunca en la suma */
function descF(d,q,tol){ var tot=d[0]+d[1]+d[2]+d[3], ps=tot/q.ns, rec=[d[0]/q.w[0],d[1]+d[2],d[3]/q.w[3]], dv=rec.map(function(x){return 100*x/ps-100;}), si=dv.map(function(x){return Math.abs(x)<=tol+1e-9;}); return {d:d,tot:tot,ps:ps,rec:rec,dv:dv,si:si,ok:si.every(Boolean)}; }
function parteF(ev,f){ return ev.puntos.filter(function(p){return p.f===f;}); }
/* Parte 1. Dos descargas; la tercera solo si una cumple y la otra no. Dos que fallan = no conforme, aunque el promedio se compense */
function sinfines(ev){ var q=confF(ev), tol=reglas(ev.regla).fert.tol, D=parteF(ev,1).map(function(p){return descF(netoF(p),q,tol);}), n=D.length; if(!n)return null;
  var g=descF([0,1,2,3].map(function(i){return D.reduce(function(s,x){return s+x.d[i];},0)/n;}),q,tol), ig=n>1&&D[0].ok===D[1].ok, mal=n===2&&!D[0].ok&&!D[1].ok;
  return {D:D,n:n,g:g,ok:mal?false:g.ok,mal:mal,tol:tol,lista:n===2?ig:n>2,otra:n===2&&!ig}; }
/* Diferencia entre las salidas 2 y 3, que van al mismo surco: la desviación las suma y no la deja ver. Solo informa */
function dif23(g){ var a=Math.min(g.d[1],g.d[2]), b=Math.max(g.d[1],g.d[2]); return a>0?{p:100*b/a-100,m:g.d[1]>=g.d[2]?2:3}:{p:b>0?Infinity:0,m:g.d[1]>=g.d[2]?2:3}; }
/* Parte 2. Empieza con los pesos reales de la última descarga de la parte 1 (nunca un promedio); manda la última medición */
function medF(ev,d){ var ha=areaF(ev), T=reglas(ev.regla).fert.dosis, tot=r2(d[0]+d[1]+d[2]+d[3]), m=ev.dosis*ha, k=tot/ha, dv=100*k/ev.dosis-100; return {d:d,tot:tot,k:k,dv:dv,ok:Math.abs(dv)<=T+1e-9,debe:r2(m),lo:Math.ceil(m*(100-T)-1e-7)/100,hi:Math.floor(m*(100+T)+1e-7)/100}; }
function dosisF(ev){ var a=parteF(ev,1); if(!a.length||!(ev.dosis>0)||!areaF(ev))return null; var L=[a[a.length-1]].concat(parteF(ev,2)).map(function(p){return medF(ev,netoF(p));}), u=L[L.length-1]; return {M:L,n:L.length,u:u,ok:u.ok,ha:areaF(ev),pide:ev.dosis}; }
function condF(ev){ var pl=ev.tipo==='PLANTILLA'; return {ok:(pl||!!ev.roturada)&&!!ev.acequias,pl:pl,mal:(!pl&&!ev.roturada?['sin roturar']:[]).concat(ev.acequias?[]:['con las acequias sin tapar'])}; }
function fert(ev){ var s=sinfines(ev), d=s&&dosisF(ev); return {imp:condF(ev),lab:s&&{ok:s.ok,n:s.n,mal:s.mal,tol:s.tol,D:s.D,g:s.g},dosis:d}; }
function condT(ev){ var i=ev.res.imp; return i.ok?(i.pl?'Plantilla, con las acequias tapadas.':'Roturada y con las acequias tapadas.'):'La suerte está '+i.mal.join(' y ')+'.'; }
/* Desviación con signo. Si al redondear a un decimal parece que cumple y no cumple, muestra más decimales */
function sig(x,lim){ var a=Math.abs(x), n=1; while(lim!=null&&a>lim+1e-9&&+a.toFixed(n)<=lim&&n<4)n++; return (+a.toFixed(n)===0?'':x>0?'+':'−')+num(a,n)+' %'; }
var SURF=['Salida 1','Salidas 2 + 3','Salida 4'];
/* Para el taller: qué salidas revisar */
function fallaF(l){ var o=[]; l.g.dv.forEach(function(x,i){ if(!l.g.si[i])o.push({n:SURF[i],t:SURF[i].toLowerCase()+': bota '+sig(Math.abs(x),l.tol).slice(1)+(x>0?' de más':' de menos')}); });
  if(!o.length&&l.mal)l.D.forEach(function(D,k){ D.dv.forEach(function(x,i){ if(!D.si[i])o.push({n:SURF[i],t:SURF[i].toLowerCase()+' en la descarga '+(k+1)+': bota '+sig(Math.abs(x),l.tol).slice(1)+(x>0?' de más':' de menos')}); }); }); return o; }
function soloF(e){ var v=velF(e); return 'Cambio '+e.cambio+' · '+mil(e.rpm)+' RPM · '+num(v,1)+' km/h'; }
function taller(e){ var l=e.res.lab; return 'Abonadora '+e.abonadora+', suerte '+e.lote+'. Sinfines no conformes.\nRevisar '+fallaF(l).map(function(x){return x.t;}).join('; ')+'.\nPromedio de '+l.n+' descargas: '+l.g.dv.map(function(x,i){return SURF[i].toLowerCase()+' '+sig(x,l.tol);}).join(', ')+'.'; }
function granulada(t){ t=norm(t); return !/liquid|manual|mano/.test(t); }
/* Fertilizaciones desde Labores de campo (solo lectura): granulada con máquina, por suerte y fracción */
function abonos(docs){ var it=(docs&&docs.items)||[], ev=(docs&&docs.eventos)||[], de={}, G={}, R={}, hechas=[]; ev.forEach(function(e){ if(e.item&&e.area>0&&!e.anulada)(de[e.item]=de[e.item]||[]).push(e); });
  it.forEach(function(x){ var l=nLote(x.lote), c=deSerial(x.corte), k=l+'|'+c+'|'+(x.tipo||'SOCA'); if(x.labor==='rot'){ if(!x.cerrada&&(x.pend||0)>.1)R[k]=1; return; } if(x.labor!=='fert')return;
    var es=de[x.id]||[], h=x.hecho||0, he=0; es.forEach(function(e){ he+=e.area; if(e.fecha&&granulada(e.det||x.det))hechas.push({pase:0,fecha:deSerial(e.fecha),ha:e.area,lote:l}); }); if(h-he>.005&&granulada(x.det)){ var fb=(x.lb&&x.lb.f)||x.fecha; if(fb)hechas.push({pase:0,fecha:deSerial(fb),ha:r2(h-he),lote:l}); }
    var n=x.num===2?2:1, g=G[k+'|'+n]=G[k+'|'+n]||{k:k+'|'+n,c:k,lote:l,corte:c,tipo:x.tipo||'SOCA',num:n,frac:n===2||x.nv==='FRACCIONADA',area:0,hecho:0,pend:0,fecha:null,emp:'',eq:'',gran:true};
    g.area=r2(g.area+(x.area||0)); g.hecho=r2(g.hecho+h); g.pend=r2(g.pend+(x.cerrada?0:x.pend||0)); if(!x.cerrada&&(x.pend||0)>.1&&!granulada((x.asig&&x.asig.impl)||x.det))g.gran=false;
    var u=es.slice().sort(function(a,b){return (a.fecha||0)-(b.fecha||0);}).pop(), f=h>.1?deSerial(Math.max(x.fecha||0,u&&u.fecha||0)):null; if(f&&(!g.fecha||f>g.fecha))g.fecha=f; var em=u&&u.empresa||(x.asig&&x.asig.emp)||''; if(x.asig&&x.asig.emp&&!x.cerrada&&(x.pend||0)>.1&&granulada(x.asig.impl||x.det))g.ruta={emp:x.asig.emp,eq:String(x.asig.eq||String(x.asig.emp).split('|')[1]||''),ord:x.asig.ord==null?'':String(x.asig.ord)}; if(em){ g.emp=empTxt(em); g.eq=u&&u.equipo||String(em).split('|')[1]||''; } });
  return {g:Object.keys(G).map(function(k){return G[k];}),rot:R,hechas:hechas}; }
function fracT(g){ return !g||!g.num?'':g.num===2?'Segunda fracción':g.frac?'Primera fracción':'Única'; }
function yaFert(evs,lote,corte,n){ return evs.filter(function(e){ return valida(e)&&nLote(e.lote)===lote&&(e.num||1)===(n||1)&&e.corte&&corte&&Math.abs(dias(e.corte,corte))<=20; }); }
/* Las que él pone en Rutas de Labores para abono granulado con máquina (él, 1-ene-2027), en el orden de la ruta. Con una evaluación ya no se sugiere; la otra abonadora se evalúa aparte */
function progFert(ab,por,evs,hoy,r){ var O=[];
  ab.g.forEach(function(g){ var s=por[g.lote], u=g.ruta; if(!s||s.zona!=='Norte'||!u||g.pend<=.1||!g.corte||yaFert(evs,g.lote,g.corte,g.num).length)return;
    O.push({k:g.k+'|F',lote:g.lote,hda:s.hda,cod:s.cod,tec:s.tec,zona:s.zona,area:g.area,corte:g.corte,tipo:g.tipo,num:g.num,frac:fracT(g),dias:dias(g.corte,hoy),ini:g.hecho>.1,hecho:g.hecho,pend:g.pend,fecha:g.fecha,emp:empTxt(u.emp),eq:u.eq,ord:u.ord}); });
  return O.sort(function(a,b){ return b.ini-a.ini||(a.emp+a.eq).localeCompare(b.emp+b.eq,'es',{numeric:true})||!a.ord-!b.ord||a.ord.localeCompare(b.ord,'es',{numeric:true})||b.dias-a.dias; }); }
/* Dos abonadoras en la misma suerte y fracción: el área cuenta una sola vez, en la primera evaluación */
function unaVez(l){ var o=[]; l.slice().sort(function(a,b){return String(a.fin&&a.fin.t).localeCompare(String(b.fin&&b.fin.t));}).forEach(function(e){ if(!valida(e))return; if(o.some(function(x){ return x.lote===e.lote&&(x.num||1)===(e.num||1)&&(x.corte&&e.corte?Math.abs(dias(x.corte,e.corte))<=20:Math.abs(dias(x.fecha,e.fecha))<=45); }))return; o.push(e); }); return o; }
function num(x,d){ if(x==null||isNaN(x))return ''; var t=d==null?String(r2(x)):Number(x).toFixed(d); return t.replace('.',','); }
function nDias(n){ return n+(n===1?' día':' días'); }
function conf(c,t){ return c+(c===1?' conforme de ':' conformes de ')+t; }
function pct(a,b){ return b?num(r1(100*a/b),1)+' %':'—'; }
function lista(l){ return l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1]; }
function falla(m){ return m.map(function(x){ return parTxt(x.par)+(x.alto?' se pasa ':' le faltan ')+num(x.dif)+' cm'; }).join('. ')+'.'; }

/* ---------------- Fechas ('AAAA-MM-DD') ---------------- */
function dos(n){ return (n<10?'0':'')+n; }
function iso(d){ return d.getFullYear()+'-'+dos(d.getMonth()+1)+'-'+dos(d.getDate()); }
function deSerial(n){ if(n==null||n===''||isNaN(n)||+n<1)return null; return new Date(Date.UTC(1899,11,30)+Math.floor(+n)*864e5).toISOString().slice(0,10); }
function aSerial(f){ return f?Math.round((Date.parse(f+'T00:00:00Z')-Date.UTC(1899,11,30))/864e5):null; }
function dias(a,b){ return aSerial(b)-aSerial(a); }
function suma(f,n){ return deSerial(aSerial(f)+n); }
var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'], MESL=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function corta(f,anio){ if(!f)return ''; return +f.slice(8)+' '+MES[+f.slice(5,7)-1]+(anio?' '+f.slice(0,4):''); }
function larga(f){ return f?+f.slice(8)+' de '+MESL[+f.slice(5,7)-1].toLowerCase()+' de '+f.slice(0,4):''; }
function hora(t){ var d=new Date(t), h=d.getHours(); return (h%12||12)+':'+dos(d.getMinutes())+(h<12?' a. m.':' p. m.'); }
function dur(min){ min=Math.max(0,Math.round(min)); var h=Math.floor(min/60); return h?h+' h '+(min%60)+' min':min+' min'; }
/* Tiempo de la evaluación sin las pausas (ev.pausas = [{ini,fin}]). Vale para cualquier labor. */
function enPausa(ev,h){ return (ev.pausas||[]).reduce(function(s,p){ return s+Math.max(0,(p.fin?Date.parse(p.fin):h)-Date.parse(p.ini)); },0)/60000; }
function activo(ev,h){ return Math.max(0,(h-Date.parse(ev.inicio.t))/60000-enPausa(ev,h)); }
function minutos(ev){ return ev.fin&&ev.inicio?activo(ev,Date.parse(ev.fin.t)):null; }
function horario(ev){ var a=new Date(ev.inicio.t), b=new Date(ev.fin.t), o=iso(a)!==iso(b), d=function(x){ return (o?corta(iso(x))+', ':'')+hora(x.toISOString()); }; return d(a)+' a '+d(b); }
function oportunidad(pase,d,r){ r=r||BASE; var g=pase===2?r.op2:r.op1; return d==null||d<0?'':d<=g[0]?'Ideal':d<=g[1]?'Normal':'Tardío'; }
function trimestre(f){ return Math.floor((+f.slice(5,7)-1)/3)+1; }
function metaDe(r,a,t){ var k=a*10+t, v=null; (r.metas||[]).slice().sort(function(x,y){return clave(x.desde)-clave(y.desde);}).forEach(function(m){ if(v==null||clave(m.desde)<=k)v=m.v; }); return v==null?90:v; }
function clave(t){ var p=t.split('-'); return +p[0]*10+(+p[1]); }

/* ---------------- Lotes, OSA e implementos ---------------- */
function nLote(l){ return String(l==null?'':l).trim().toUpperCase().replace(/^0+(?=\w)/,''); }
function norm(s){ return String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''); }
function implDe(t){ var n=norm(t).replace(/[^a-z0-9]/g,''); if(!n||n==='pordefinir')return null; if(n.indexOf('modificado')===0||n==='subsuelodoble')return 'mod4'; if(n.indexOf('mini')===0)return 'mini'; if(n.indexOf('ceni')===0)return 'ceni'; if(n.indexOf('convencional')===0)return 'conv'; if(n.indexOf('tandem')===0)return 'tandem'; if(n.indexOf('triple')===0)return 'triple'; if(n.indexOf('topo')===0)return 'topo'; return null; }
function empTxt(e){ if(!e)return ''; e=String(e).split('|')[0]; if(norm(e)==='propio')return 'Propio (Cavi)'; return e.charAt(0).toUpperCase()+e.slice(1).toLowerCase(); }
function hdaTxt(h){ return String(h==null?'':h).replace(/^\d+\s+/,'').replace(/\s*\(Base[^)]*\)\s*$/,''); }

/* ---------------- Roturaciones hechas, desde los documentos de Labores de campo (solo lectura) ---------------- */
/* Devuelve {g:[{lote,corte,tipo,p:{1:{…},2:{…}}}], hechas:[{pase,fecha,ha,lote}]}; cada pase: {area,hecho,pend,fecha,impl,emp,eq,fin,ini} */
function roturas(docs){
  var it=(docs&&docs.items)||[], ev=(docs&&docs.eventos)||[], de={}, G={}, hechas=[];
  ev.forEach(function(e){ if(e.item&&e.area>0&&!e.anulada)(de[e.item]=de[e.item]||[]).push(e); });
  it.forEach(function(x){ if(x.labor!=='rot')return; var pase=x.num===2?2:1, l=nLote(x.lote), corte=deSerial(x.corte), k=l+'|'+corte+'|'+(x.tipo||'SOCA');
    var g=G[k]=G[k]||{k:k,lote:l,corte:corte,tipo:x.tipo||'SOCA',p:{}}, es=de[x.id]||[], q=g.p[pase]=g.p[pase]||{area:0,hecho:0,pend:0,fecha:null,impl:null,emp:'',eq:''};
    var h=x.hecho||0, he=es.reduce(function(s,e){return s+e.area;},0);
    q.area=r2(q.area+(x.area||0)); q.hecho=r2(q.hecho+h); q.pend=r2(q.pend+(x.cerrada?0:(x.pend||0)));
    var u=es.slice().sort(function(a,b){return (a.fecha||0)-(b.fecha||0);}).pop(), f=h>0.1?deSerial(Math.max(x.fecha||0,u&&u.fecha||0)):null;
    if(f&&(!q.fecha||f>=q.fecha))q.fecha=f;
    var im=implDe(u&&u.det)||implDe(h>0.1?x.det:null)||implDe(x.asig&&x.asig.impl)||implDe(x.det); if(im)q.impl=im;
    var em=u&&u.empresa||(x.lb&&x.lb.emp)||(x.asig&&x.asig.emp)||'', eq=u&&u.equipo||(x.asig&&x.asig.eq)||(String(em).split('|')[1]||''); if(em)q.emp=empTxt(em); if(eq)q.eq=eq;
    es.forEach(function(e){ if(e.fecha)hechas.push({pase:pase,fecha:deSerial(e.fecha),ha:e.area,lote:l}); });
    if(h-he>0.005){ var fb=(x.lb&&x.lb.f)||x.fecha; if(fb)hechas.push({pase:pase,fecha:deSerial(fb),ha:r2(h-he),lote:l}); } });
  var l=Object.keys(G).map(function(k){ var g=G[k]; [1,2].forEach(function(n){ var q=g.p[n]; if(q){ q.ini=q.hecho>0.1; q.fin=q.ini&&q.pend<=0.1; } }); return g; });
  return {g:l,hechas:hechas}; }
/* El pase que toca: el último hecho o iniciado. Con la 2da iniciada, la 1ra ya no se evalúa (él, 1-ene-2027) */
function toca(g){ return g.p[2]&&g.p[2].ini?2:g.p[1]&&g.p[1].ini?1:0; }
/* ---------------- Riego por gravedad (él, 2-ene-2027) ---------------- */
/* Puntos: f 'c' = caudal (i de 0 a 2 en acequias; de 0 a 8 en ventanas, tres por sitio) · f 'a' = velocidad de avance (i de 0 a 2). El set va de cabecera a recibidora */
var SETC=['Inicio','Mitad','Final'], SETA=['Cabecera','Centro','Recibidora'];
function nCau(e){ return e.modo==='ven'?9:3; }
function ptR(e,f,i){ return e.puntos.filter(function(p){return p.f===f&&p.i===i;})[0]||null; }
function caudalR(p){ return p.l!=null?p.l/p.s:p.q; }
function sitioR(e,i){ return e.modo==='ven'?Math.floor(i/3):i; }
/* Surcos que deberían quedar regados en continuo: cada grupo de calles limpias seguidas moja un surco más que sus ventanas. null = no se sugiere (alterno) */
function surcosR(v,enc,tr){ return tr!=='cont'||!(v>0)||!enc?null:v+(enc==='pl'?1:Math.ceil(v/(enc==='4x1'?4:2))); }
function areaR(e){ return e.largo*e.siembra/100*e.surcos/1e4; }
function sugR(v,ve,r){ var x=v*ve, n=Math.max(1,Math.round(x/r.obj)), lo=Math.max(1,Math.ceil(x/r.v[1]-1e-9)), hi=Math.floor(x/r.v[0]+1e-9); return {n:n,lo:lo,hi:hi,mucho:100*Math.abs(n-v)/v>r.cambio,igual:n===v}; }
function riego(e){ var r=reglas(e.regla).riego, n=nCau(e), q=[], a=[], i; for(i=0;i<n;i++)if(ptR(e,'c',i))q.push(ptR(e,'c',i)); for(i=0;i<3;i++)if(ptR(e,'a',i))a.push(ptR(e,'a',i)); if(q.length<n||a.length<3)return null;
  var pr=function(l){return l.reduce(function(s,x){return s+x;},0)/l.length;}, c=pr(q.map(caudalR)), sm=pr(a.map(function(p){return p.s/p.met;})), ve=60/sm, cada=a.map(function(p){return 60*p.met/p.s;}), si=[0,1,2].map(function(k){return pr(q.filter(function(p){return sitioR(e,p.i)===k;}).map(caudalR));}), A=areaR(e), T=e.largo/ve/60, Q=c*e.vent, ok=r2(ve)>=r.v[0]&&r2(ve)<=r.v[1], im=si.indexOf(Math.max.apply(null,si)), iz=si.indexOf(Math.min.apply(null,si)), df=100*(si[im]-si[iz])/si[im];
  return {ok:ok,ve:ve,seg:sm,cada:cada,v:r.v,c:c,sit:si,Q:Q,A:A,T:T,m3:Q*3.6*T/A,par:{dif:df,mas:im,menos:iz,ok:r1(df)<=r.par},fuera:cada.map(function(x,k){return r2(x)<r.v[0]?{i:k,t:'lenta'}:r2(x)>r.v[1]?{i:k,t:'rápida'}:null;}).filter(Boolean),sug:ok?null:sugR(e.vent,ve,r)}; }
/* Cumple por el promedio, pero algún sitio queda por fuera */
function fueraT(l){ return l.ok&&l.fuera.length?'Cumple por el promedio, pero '+lista(l.fuera.map(function(x){return ['la cabecera','el centro','la recibidora'][x.i]+' va '+(x.i===1?x.t.replace('lenta','lento').replace('rápida','rápido'):x.t);}))+'.':''; }
function parejoT(l){ var N=['el inicio','la mitad','el final'], D=['del inicio','de la mitad','del final']; return l.par.ok?'Sale pareja en el set: '+(l.par.dif<.5?'no hay diferencia.':'la mayor diferencia es de '+num(l.par.dif,0)+' %.'):N[l.par.menos].charAt(0).toUpperCase()+N[l.par.menos].slice(1)+' recibe '+num(l.par.dif,0)+' % menos agua que '+N[l.par.mas]+' del set. Revise las ventanas '+D[l.par.menos]+'.'; }
function sugT(e){ var s=e.res.lab.sug; return !s?'':s.igual?'Cambiar ventanas no alcanza: hay que revisar el caudal.':'Dejar cerca de '+s.n+(s.n===1?' ventana':' ventanas')+', en vez de '+e.vent+'.'+(s.mucho?' Hacerlo por partes y comprobar con la piola: 1 metro en 1 minuto.':''); }
function modoT(e){ return e.modo==='ven'?'Gravedad ventanas':'Gravedad acequias'; }
function encT(e){ return e.enc==='pl'?'Plantilla':e.enc; }
function trT(e){ return {cont:'continuo',alt:'alterno',mod:'modificado'}[e.tr]||''; }
/* Aforo con flotador, como el formato: velocidad = 10 m ÷ promedio de tres tiempos; caudal = velocidad × sección */
function flotR(f){ if(!f||!(f.a>0)||!f.t||!f.t.every(function(x){return x>0;}))return null; var s=(f.t[0]+f.t[1]+f.t[2])/3, v=10/s; return {s:s,v:v,q:v*f.a}; }

/* ¿Ya hay evaluación de esa parte para ese pase y ese corte? */
function evaluada(evs,g,pase,parte){ var q=g.p[pase]||{}; return evs.filter(function(e){ return e.estado==='fin'&&!e.anulada&&e.que[parte||'lab']&&e.zona!=='Sur'&&nLote(e.lote)===g.lote&&e.pase===pase&&(e.corte===g.corte||(q.fecha&&Math.abs(dias(e.fecha,q.fecha))<=45)); })[0]||null; }
/* Programación: {sug:[…], proc:[…], venc:n} con los datos ya listos para pintar */
var INICIO='2027-01-01'; /* la app arranca desde cero: lo que se venció antes no se cuenta como pasado del límite */
function programacion(rot,evs,hoy,r){ r=r||BASE; var sug=[], proc=[], venc=0;
  rot.g.forEach(function(g){ var n=toca(g); if(!n)return; var q=g.p[n], a=n===2?g.p[1]:null, o={k:g.k+'|'+n,g:g,lote:g.lote,corte:g.corte,pase:n,area:q.area,fecha:q.fecha,impl:q.impl,emp:q.emp,eq:q.eq,hecho:q.hecho,pend:q.pend,ev1:n===2&&evaluada(evs,g,1),f1:g.p[1]&&g.p[1].ini?g.p[1].fecha:null};
    if(evaluada(evs,g,n))return;
    if(!q.fin){ var ult=q.fecha?dias(q.fecha,hoy):999; if(ult<=45&&ult>=0)proc.push(o); return; }
    o.dias=dias(q.fecha,hoy); o.vence=suma(q.fecha,r.dias); if(o.dias<0)return; if(o.dias>r.dias){ if(o.vence>=INICIO)venc++; return; } sug.push(o); });
  sug.sort(function(a,b){ return b.dias-a.dias||b.area-a.area; }); proc.sort(function(a,b){ return a.pend-b.pend; }); return {sug:sug,proc:proc,venc:venc}; }

/* ---------------- Mapa (metros locales) ---------------- */
var C0=Math.cos(4.2*Math.PI/180)*111320;
function aXY(lat,lon){ return [(lon+76.17)*C0,(lat-4.2)*110574]; }
function aLL(x,y){ return [y/110574+4.2,x/C0-76.17]; }
function dentro(x,y,r){ var c=false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var a=r[i],b=r[j]; if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c; } return c; }
function aBorde(x,y,r){ var m=1e12; for(var i=0,j=r.length-1;i<r.length;j=i++){ var a=r[j],b=r[i],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy,k=L?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L)):0; m=Math.min(m,Math.hypot(x-a[0]-k*dx,y-a[1]-k*dy)); } return m; }
/* Distancia al tablón más cercano (0 = dentro) y cuál es */
function distancia(x,y,q){ var d=1e12,t=0; q.r.forEach(function(r,i){ var e=dentro(x,y,r)?0:aBorde(x,y,r); if(e<d){ d=e; t=i+1; } }); return {d:d,t:t}; }
/* Punto cercano del mismo tablón al que se le puso otra parte */
function choca(pts,t,x,y,parte,m){ var b=null,bd=m||15; (pts||[]).forEach(function(p){ if(p.t!==t||p.p===parte||p.x==null)return; var d=Math.hypot(p.x-x,p.y-y); if(d<=bd){ bd=d; b=p; } }); return b; }

/* ---------------- Indicadores ---------------- */
function valida(e){ return e.estado==='fin'&&!e.anulada; }
function cuenta(l,parte){ var v=l.filter(function(e){return valida(e)&&e.que[parte]&&e.res[parte];}); return {t:v.length,c:v.filter(function(e){return e.res[parte].ok;}).length}; }
function agrupar(l,f){ var m={}; l.forEach(function(e){ var k=f(e); if(!k)return; (m[k]=m[k]||[]).push(e); }); return Object.keys(m).map(function(k){return {k:k,l:m[k]};}); }
/* Cobertura por mes: evaluada por la fecha de la evaluación; realizada por la de la labor. Total = suma ÷ suma */
function cobertura(evs,hechas,pase,desde,hasta){ var M={}, a=+desde.slice(0,4), m=+desde.slice(5,7), fin=hasta.slice(0,7), o=[];
  while(a+'-'+dos(m)<=fin&&o.length<60){ var k=a+'-'+dos(m); M[k]={k:k,real:0,eval:0}; o.push(M[k]); if(++m>12){ m=1; a++; } }
  hechas.forEach(function(h){ if(h.pase===pase&&h.fecha>=desde&&h.fecha<=hasta&&M[h.fecha.slice(0,7)])M[h.fecha.slice(0,7)].real+=h.ha; });
  evs.forEach(function(e){ if(valida(e)&&e.zona!=='Sur'&&e.que.lab&&e.pase===pase&&e.fecha>=desde&&e.fecha<=hasta&&M[e.fecha.slice(0,7)])M[e.fecha.slice(0,7)].eval+=e.area; });
  var t=o.reduce(function(s,x){ x.real=r2(x.real); x.eval=r2(x.eval); return {real:r2(s.real+x.real),eval:r2(s.eval+x.eval)}; },{real:0,eval:0}); return {m:o,t:t}; }
function motivos(l){ var o={baja:0,sep:0,alta:0}; l.filter(valida).forEach(function(e){ var r=e.res; if(r.lab&&!r.lab.ok)o[r.lab.e.prom<r.lab.lo?'baja':'alta']++; if(r.imp&&!r.imp.ok)o.sep++; }); return o; }
function mensaje(e){ if(e.labor==='riego'){ var w=e.res.lab; return 'Comparto evaluación de calidad de riego por gravedad ('+(e.modo==='ven'?'ventanas':'acequias')+') para la suerte '+e.lote+'.\nVelocidad de avance: '+(w.ok?'Conforme':'No conforme')+', '+num(w.ve,2)+' m/min.\nCaudal por ventana: '+num(w.c,2)+' L/s.\nAgua aplicada: '+num(w.m3,1)+' m³/ha.'+(w.sug?'\nSugerencia para el regador: '+sugT(e).charAt(0).toLowerCase()+sugT(e).slice(1):''); } if(e.labor==='fert'){ var k=e.res.dosis; return 'Comparto evaluación de calidad de fertilización granulada para la suerte '+e.lote+'.\nCondición de la suerte: '+(e.res.imp.ok?'Conforme':'No conforme')+'.\nSinfines: '+(e.res.lab.ok?'Conforme':'No conforme')+'.\n'+(e.nolog?'No se logró calibrar la dosis. Última medición: '+num(k.u.k,1)+' kg/ha.':'Dosis calibrada: '+num(k.u.k,1)+' kg/ha.\nSolo sirve con cambio '+e.cambio+', '+mil(e.rpm)+' RPM y '+num(velF(e),1)+' km/h.'); } if(e.labor==='cana'){ var z=e.res.lab, q=z.top.map(function(k){return causa(k)[1].toLowerCase();}); return 'Comparto evaluación de caña dejada en campo para la suerte '+e.lote+'.\nCaña dejada: '+num(z.th,2)+' t/ha. '+(z.ok?'Conforme':'No conforme')+'.\nEn toda la suerte: '+mil(z.ton,1)+' toneladas.'+(q.length?'\nLo que más pesa: '+q.join(' y ')+'.':''); } if(e.labor==='resiembra'){ var b=e.res.lab; return 'Comparto evaluación de porcentaje de resiembra en '+(e.tipo==='PLANTILLA'?'plantilla':'soca')+' para la suerte '+e.lote+'.\nResiembra: '+pctR(b.p,b.max)+'. '+(b.ok?'Conforme':'No conforme')+'.'+(b.ok&&b.mal.length?'\nRevisar: '+(b.mal.length>1?'tablones ':'tablón ')+lista(b.mal)+'.':'')+'\nPara resembrar toda la suerte: '+mil(b.ps)+(b.ps===1?' paquete':' paquetes')+', o '+mil(b.ms)+' macollos o plántulas.'; } var c=function(x){ return x?(x.ok?'Conforme':'No conforme'):'No se evaluó'; };
  return 'Comparto evaluación de calidad de subsuelo en '+(e.tipo==='PLANTILLA'?'plantillas':'socas')+' para la suerte '+e.lote+'.\nImplemento: '+c(e.res.imp)+'.\nLabor: '+c(e.res.lab)+'.'; }

/* Minutos sin registrar para pausarse sola: caña dejada lleva más, porque cada sitio se demora más */
function esperaDe(r,labor){ return labor==='cana'||labor==='fert'?(r[labor]&&r[labor].pausa)||BASE[labor].pausa:r.pausa; }
window.CTM={SETC:SETC,SETA:SETA,nCau:nCau,ptR:ptR,caudalR:caudalR,sitioR:sitioR,surcosR:surcosR,areaR:areaR,sugR:sugR,riego:riego,fueraT:fueraT,parejoT:parejoT,sugT:sugT,modoT:modoT,encT:encT,trT:trT,flotR:flotR,confF:confF,areaF:areaF,tiempoF:tiempoF,velF:velF,mmss:mmss,netoF:netoF,descF:descF,parteF:parteF,sinfines:sinfines,dif23:dif23,dosisF:dosisF,condF:condF,condT:condT,sig:sig,SURF:SURF,fallaF:fallaF,soloF:soloF,taller:taller,abonos:abonos,fracT:fracT,yaFert:yaFert,progFert:progFert,unaVez:unaVez,esperaDe:esperaDe,TCANA:TCANA,tiposDe:tiposDe,sitiosDe:sitiosDe,m2Sitio:m2Sitio,neto:neto,kgTipo:kgTipo,kgSitio:kgSitio,causa:causa,tchDe:tchDe,progCana:progCana,cortePre:cortePre,reparteS:reparteS,sugeridos:sugeridos,surcosDe:surcosDe,muestraT:muestraT,reparte:reparte,cadaCuantos:cadaCuantos,mil:mil,pctR:pctR,edades:edades,ideal:ideal,yaResi:yaResi,progResi:progResi,IMPL:IMPL,ORDEN:ORDEN,BASE:BASE,TABLA:TABLA,PARTES:PARTES,LET:LET,clon:clon,reglas:reglas,r1:r1,r2:r2,puntosDe:puntosDe,porParte:porParte,separacion:separacion,parTxt:parTxt,estad:estad,nivel:nivel,medidas:medidas,resultado:resultado,num:num,nDias:nDias,conf:conf,pct:pct,lista:lista,falla:falla,
  iso:iso,deSerial:deSerial,aSerial:aSerial,dias:dias,suma:suma,corta:corta,larga:larga,hora:hora,dur:dur,minutos:minutos,enPausa:enPausa,activo:activo,horario:horario,HONDO:80,MESL:MESL,oportunidad:oportunidad,trimestre:trimestre,metaDe:metaDe,
  nLote:nLote,norm:norm,implDe:implDe,empTxt:empTxt,hdaTxt:hdaTxt,roturas:roturas,toca:toca,evaluada:evaluada,programacion:programacion,
  aXY:aXY,aLL:aLL,dentro:dentro,distancia:distancia,choca:choca,valida:valida,cuenta:cuenta,agrupar:agrupar,cobertura:cobertura,motivos:motivos,mensaje:mensaje};
})();
