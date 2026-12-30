/* Labores CAVI · Óptimo de aplicación de nitrógeno por variedad (él, 29-dic-2026).
   Datos: Cenicaña, Sistema Experto de Fertilización, «Curvas de extracción», consulta del 14-oct-2026 (documento «curvas-extraccion-npk-por-variedad», 29-dic-2026).
   Solo nitrógeno: las anticipaciones de P y K están por confirmar. Solo informa: no es dosis y no impide registrar nada.
   a = % acumulado a los 30, 60 … 330 días; d10 y d25 = día en que llega a ese %; pico = día de máxima absorción; tasa = % por mes en el pico. */
(function(){
var C={
  'CC 01-1940':{a:[2.3,12.6,31.9,53.4,71.0,83.2,90.7,95.2,97.7,99.2,100.0],d10:55,d25:81,pico:98,tasa:22.03},
  'CC 01-678':{a:[0.6,10.7,38.1,66.0,83.6,92.6,96.8,98.7,99.5,99.8,100.0],d10:59,d25:78,pico:89,tasa:30.92},
  'CC 03-469':{a:[0.1,1.3,7.6,21.8,40.9,59.5,74.6,85.4,92.6,97.1,100.0],d10:97,d25:126,pico:147,tasa:19.71},
  'CC 05-430':{a:[4.1,24.9,54.7,76.9,89.3,95.2,97.9,99.1,99.7,99.9,100.0],d10:42,d25:61,pico:72,tasa:30.66},
  'CC 06-791':{a:[0.5,6.3,23.3,46.7,67.2,81.4,90.1,95.1,97.8,99.2,100.0],d10:69,d25:93,pico:108,tasa:23.79},
  'CC 10-450':{a:[0.1,1.4,7.5,20.7,38.7,56.9,72.1,83.5,91.4,96.6,100.0],d10:98,d25:128,pico:151,tasa:18.82},
  'CC 11-595':{a:[10.3,22.6,37.9,53.3,66.8,77.6,85.6,91.4,95.4,98.1,100.0],d10:30,d25:66,pico:91,tasa:15.83},
  'CC 11-600':{a:[6.0,17.4,33.8,51.2,66.4,78.1,86.5,92.2,96.0,98.4,100.0],d10:43,d25:75,pico:97,tasa:17.67},
  'CC 12-2120':{a:[14.0,46.1,73.8,88.7,95.4,98.2,99.3,99.7,99.9,100.0,100.0],d10:25,d25:42,pico:52,tasa:34.29},
  'CC 14-3296':{a:[8.9,49.8,81.8,94.4,98.3,99.5,99.9,100.0,100.0,100.0,100.0],d10:32,d25:44,pico:52,tasa:45.79},
  'CC 85-92':{a:[1.4,9.1,25.9,46.8,65.5,79.2,88.1,93.7,97.0,98.9,100.0],d10:63,d25:89,pico:107,tasa:21.21},
  'CC 93-4418':{a:[0.2,3.5,16.7,38.4,60.1,76.5,87.1,93.4,96.9,98.9,100.0],d10:78,d25:103,pico:119,tasa:23.08},
  'CC 98-72':{a:[0.2,4.0,19.2,43.1,65.2,80.6,89.9,95.0,97.8,99.2,100.0],d10:76,d25:98,pico:113,tasa:24.76}
};
var ANT=35, INI={'CC 11-595':11}, GEN={SOCA:[30,45],PLANTILLA:[30,60]}; /* anticipación; única excepción a la regla; ventana general */
function llave(v){ return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,''); }
var K={}; Object.keys(C).forEach(function(v){K[llave(v)]=v;});
var NOM={temp:'Temprano',opt:'Óptimo',sirve:'Aún sirve',tarde:'Tarde',paso:'Pasó el óptimo'};
/* Una variedad: su ventana y cómo está a los d días. Plantilla o sin curva = ventana general, que no dice hasta cuándo «aún sirve» */
function ver(v,tipo,d){ var n=K[llave(v)]||'', c=C[n]||null, pl=tipo==='PLANTILLA', o={v:n||String(v||'').trim(),c:c,pl:pl,gen:pl||!c}, g;
  if(o.gen){ g=GEN[pl?'PLANTILLA':'SOCA']; o.de=g[0]; o.a=g[1]; o.lim=null; }
  else { o.de=INI[n]!=null?INI[n]:Math.max(0,c.d10-ANT); o.a=Math.max(o.de,c.d25-ANT); o.lim=Math.max(o.a,c.pico-ANT); }
  o.e=d<o.de?'temp':d<=o.a?'opt':o.lim==null?'paso':d<=o.lim?'sirve':'tarde'; o.t=NOM[o.e]; return o; }
/* Un lote puede traer dos variedades: «CC 16-3205/CC 05-430» */
function lote(v,tipo,d){ var l=String(v||'').split('/').map(function(x){return x.trim();}).filter(Boolean); return (l.length?l:['']).map(function(x){return ver(x,tipo,d);}); }
function pct(c,d){ if(d<=0)return 0; if(d>=330)return 100; var i=Math.floor(d/30), p=[0].concat(c.a); return p[i]+(p[i+1]-p[i])*(d-i*30)/30; }
/* Curva: w = ancho en pantalla, para que la letra no se encoja en el celular */
function dibujo(o,d,w){ var ch=w<520, h=ch?270:320, L=46, R=14, T=34, B=44, X=function(x){return L+(w-L-R)*Math.min(330,Math.max(0,x))/330;}, Y=function(y){return T+(h-T-B)*(1-y/100);}, s='', i, f='font-family="Atkinson Hyperlegible,sans-serif" font-size="14"', q=pct(o.c,d), hx=X(d), t='Hoy · día '+d;
  function banda(a,b,c){ return '<rect x="'+X(a).toFixed(1)+'" y="'+T+'" width="'+Math.max(3,X(b)-X(a)).toFixed(1)+'" height="'+(h-T-B)+'" fill="'+c+'"/>'; }
  if(o.lim>o.a)s+=banda(o.a,o.lim,'#FBE48A'); s+=banda(o.de,o.a,'#A9CC8E');
  for(i=0;i<=100;i+=25)s+='<line x1="'+L+'" x2="'+(w-R)+'" y1="'+Y(i)+'" y2="'+Y(i)+'" stroke="#8C988F" stroke-opacity=".4"/><text x="'+(L-7)+'" y="'+(Y(i)+5)+'" text-anchor="end" fill="#4A574E" '+f+'>'+i+'%</text>';
  for(i=0;i<=330;i+=ch?90:30)s+='<text x="'+X(i)+'" y="'+(h-B+20)+'" text-anchor="middle" fill="#4A574E" '+f+'>'+i+'</text>';
  s+='<text x="'+(L+(w-L-R)/2)+'" y="'+(h-4)+'" text-anchor="middle" fill="#4A574E" '+f+'>Días desde '+(o.pl?'la siembra':'el corte')+'</text>';
  s+='<path d="M'+[0].concat(o.c.a).map(function(y,k){return X(k*30).toFixed(1)+' '+Y(y).toFixed(1);}).join('L')+'" fill="none" stroke="#17324D" stroke-width="3.5" stroke-linejoin="round"/>';
  var an=hx<L+58?'start':hx>w-R-58?'end':'middle'; s+='<line x1="'+hx+'" x2="'+hx+'" y1="'+(T-6)+'" y2="'+(h-B)+'" stroke="#15201A" stroke-width="2" stroke-dasharray="5 4"/><text x="'+(an==='start'?Math.max(4,hx-4):an==='end'?w-4:hx)+'" y="'+(T-14)+'" text-anchor="'+an+'" fill="#15201A" font-weight="700" '+f.replace('14','16')+'>'+t+'</text>';
  if(!o.pl)s+='<circle cx="'+hx+'" cy="'+Y(q)+'" r="6" fill="#fff" stroke="#17324D" stroke-width="3"/>';
  return '<svg class="nt-g" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Curva de absorción de nitrógeno de '+o.v+'">'+s+'</svg>'; }
window.NITRO={ver:ver,lote:lote,pct:pct,dibujo:dibujo,ORD:{temp:1,opt:2,sirve:3,paso:4,tarde:5}};
})();
