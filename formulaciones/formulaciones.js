/* Formulaciones CAVI · pantalla (app independiente, creada 2026-12-12). Diseño: DISENO.md. Cálculos: motor.js. Base: nube.js.
   Qué hace: registra las formulaciones de herbicida, abono y paquetes de semilla de siembra por suerte (una o varias), con la
   FECHA DE FORMULACIÓN arriba de cada recomendación, calcula el total de cada insumo a sacar (dosis/ha × área del OSA vigente),
   guarda el historial y descarga cada recomendación como imagen (para WhatsApp) o PDF, con el estilo del reporte de Madurantes. */
(function(){
"use strict";
var M=window.MOTOR, NB=window.NUBE, app=document.getElementById('app');
var MESES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
var MESESL=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
var DIAS=['dom','lun','mar','mié','jue','vie','sáb'], DIASL=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
var TIPOS={herbicida:{t:'Herbicida',pl:'Herbicidas',ayuda:'Mezcla para controlar malezas',col:'#0B5E8A',claro:'#E3F1FA'},
  bioestimulacion:{t:'Bioestimulación',pl:'Fórmulas de bioestimulación',ayuda:'Bioestimulantes para la caña, usualmente con dron',col:'#6A3D9A',claro:'#F1E9F9'},
  insecticida:{t:'Insecticida',pl:'Insecticidas',ayuda:'Mezcla para controlar plagas, usualmente con dron',col:'#A12A5E',claro:'#FBE8F0'},
  abono:{t:'Abono',pl:'Abonos',ayuda:'Bultos por hectárea',col:'#8A5A00',claro:'#FDF0D0'},
  refuerzo:{t:'Refuerzo',pl:'Refuerzos',ayuda:'Refuerzo de abono, bultos por hectárea',col:'#0F6B6B',claro:'#DDF3F1'},
  siembra:{t:'Siembra',pl:'Siembra',ayuda:'Paquetes de semilla',col:'#13692A',claro:'#E3F4E6'}};
var KU='canalabores-formulaciones-ui', KB='canalabores-formulaciones-borrador';

/* ---------------- Utilidades ---------------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d,max){ if(v==null||v===''||isNaN(v))return '—'; return Number(v).toLocaleString('es-CO',{minimumFractionDigits:d||0,maximumFractionDigits:max==null?(d||0):max}); }
function nfx(v){ return nf(v,0,3); } /* dosis: tal cual se escribió */
function fechaIso(iso){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(iso||''); return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3])):null; }
function fdc(iso){ var d=fechaIso(iso); return d?d.getUTCDate()+' '+MESES[d.getUTCMonth()]+' '+d.getUTCFullYear():'Sin fecha'; }
function fdl(iso){ var d=fechaIso(iso); return d?DIAS[d.getUTCDay()]+' '+fdc(iso):'Sin fecha'; }
function fdLarga(iso){ var d=fechaIso(iso); return d?DIASL[d.getUTCDay()]+' '+fdc(iso):'Sin fecha'; }
function hoyISO(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function ahora(){ var d=new Date(); return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function fechaHora(iso){ if(!iso)return ''; var d=new Date(iso); if(isNaN(d))return ''; var h=d.getHours(), ap=h<12?'a. m.':'p. m.'; h=h%12||12; return d.getDate()+' '+MESES[d.getMonth()]+' '+d.getFullYear()+', '+h+':'+('0'+d.getMinutes()).slice(-2)+' '+ap; }
function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ if(v==null)localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function puede(){ try{ return !!(window.CLAPP&&window.CLAPP.puede&&window.CLAPP.puede('editar')); }catch(e){ return false; } }
function quien(){ var u=window.CLAPP&&window.CLAPP.me&&window.CLAPP.me(); return u?u.nombre:''; }
function clon(o){ return JSON.parse(JSON.stringify(o)); }
function y_(l){ l=l.filter(Boolean); return l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1]; }
function I(n,c){ var P={
  bajar:'<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', nube:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>',
  mas:'<circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>', cerrar:'<path d="M6 6l12 12M18 6L6 18"/>',
  lupa:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>', cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  ojo:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', copiar:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  lapiz:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', borrar:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  pdf:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 14h6M9 18h4"/>', img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
  mas2:'<path d="M12 5v14M5 12h14"/>', reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>', alerta:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  compartir:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  herbicida:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M12 17c0-3 2-5 4-6"/>', abono:'<path d="M6 7l2-3h8l2 3v13H6z"/><path d="M6 7h12M10 12h4"/>', refuerzo:'<path d="M6 7l2-3h8l2 3v13H6z"/><path d="M6 7h12M12 10.5v6M9 13.5h6"/>',
  bioestimulacion:'<path d="M5 19C4 10 10 4 20 4c0 10-6 16-15 15z"/><path d="M4 21c3-6 7-9 11-11"/>',
  insecticida:'<path d="M8 9h8v6a4 4 0 0 1-8 0z"/><path d="M9 9a3 3 0 0 1 6 0M12 9v10M10 6 8 3M14 6l2-3M8 11 4 9M8 14H3M8 17l-4 3M16 11l4-2M16 14h5M16 17l4 3"/>',
  dividir:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M13 5v14"/>',
  siembra:'<path d="M12 21V8M12 8c0-3 2-5 5-5 0 3-2 5-5 5zM12 12c0-3-2-5-5-5 0 3 2 5 5 5z"/>', agua:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  frasco:'<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 14h9"/>', salir:'<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  ok:'<path d="M5 12l5 5L20 7"/>', persona:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7"/>', atras:'<path d="M15 6l-6 6 6 6"/>', sig:'<path d="M9 6l6 6-6 6"/>'
  }; return '<svg class="i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||'')+'</svg>'; }
var tst=null;
function toast(m,accion,fn){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='toast'; tst.setAttribute('role','status');
  tst.innerHTML='<span>'+esc(m)+'</span>'+(accion?'<button>'+esc(accion)+'</button>':''); document.body.appendChild(tst); var t=tst;
  if(accion)t.querySelector('button').onclick=function(){ t.remove(); fn(); }; setTimeout(function(){ if(t.parentNode)t.remove(); },accion?6500:3500); }
/* Con una hoja abierta, el fondo queda quieto (en iPhone el dedo movía la lista de atrás) */
var FONDO_Y=null;
function fijarFondo(){ var hay=!!document.querySelector('.velo')||!!(edEl&&!edEl.hidden), b=document.body; /* también con el editor abierto (iPhone, 13-dic-2026) */
  if(hay&&FONDO_Y===null){ FONDO_Y=window.scrollY||0; b.style.position='fixed'; b.style.top=(-FONDO_Y)+'px'; b.style.left='0'; b.style.right='0'; b.style.overflow='hidden'; }
  else if(!hay&&FONDO_Y!==null){ var y=FONDO_Y; FONDO_Y=null; b.style.position=b.style.top=b.style.left=b.style.right=b.style.overflow=''; window.scrollTo(0,y); } }
new MutationObserver(fijarFondo).observe(document.body,{childList:true});
/* Bioestimulación (21-dic-2026): igual que herbicida (método, agua, acondicionador, dosis por ha) pero sin pre/posemergencia */
/* Insecticida (23-dic-2026): igual, con Dron 20 L por defecto; conserva la aplicación manual */
/* Refuerzo = mismas reglas, pasos y productos que abono; solo cambia el nombre (24-dic-2026) */
function esAbono(t){ return t==='abono'||t==='refuerzo'; }
/* Forma de aplicar el refuerzo: una sola, y los líquidos van en litros por ha (él, 24-dic-2026). Sin forma = guardado antes, se muestra como abono */
var FORMAS_R=[['mangra','Manual granulado','Bultos por hectárea'],['mecgra','Mecánica granulada','Bultos por hectárea'],['mecliq','Mecánica líquida','Litros por hectárea'],['manliq','Manual líquido','Litros por hectárea']];
function formaR(d){ var x=d&&d.forma?FORMAS_R.filter(function(f){ return f[0]===d.forma; })[0]:null; return x?x[1]:''; }
function uAb(d){ return M.esLiquida(d)?'L':'bultos'; }
function cantAb(d,v){ return M.esLiquida(d)?nf(v,0,1)+' L':nf(v,0)+' bultos'; }
function esMezcla(t){ return t==='herbicida'||t==='bioestimulacion'||t==='insecticida'; }
/* Formas de aplicación con botón propio. Bioestimulación: solo dron (20, 30 o 40 L), sin bomba de espalda */
function formas(t){ var man=['manual',200,'Manual · bomba de espalda','200 L de agua por ha'], dr=function(a){ return ['dron',a,'Dron',a+' L de agua por ha']; }; return t==='bioestimulacion'?[dr(20),dr(30),dr(40)]:t==='insecticida'?[dr(20),dr(30),dr(40),man]:[man,dr(30),dr(40)]; }
function esForma(t,m,a){ return formas(t).some(function(x){ return x[0]===m&&x[1]===M.num(a); }); }
function metodosDe(t,m){ return [['manual','Manual'],['dron','Dron'],['tractor','Tractor']].filter(function(x){ return t!=='bioestimulacion'||x[0]!=='manual'||m==='manual'; }); }
function otroTxt(t){ return t==='bioestimulacion'?'Dron o tractor con otro volumen de agua':'Manual, dron o tractor con otro volumen de agua'; }
/* Tabla del acondicionador para mostrar; en bioestimulación por regla de tres desde 30 L → 51 cc (20 L → 34 cc) */
function tablaAcond(t){ return (t!=='herbicida'?formas(t).map(function(x){ return {agua:x[1],dosis:M.acondPara(CFG,x[1])}; }):CFG.acond).map(function(a){ return nf(a.agua,0)+' L → '+nf(a.dosis,0)+' cc/ha'; }).join(' · '); }
var LETRA={herbicida:'h',bioestimulacion:'b',insecticida:'i',abono:'a',refuerzo:'a'};
/* Producto del catálogo: primero el de la misma categoría; si no está, el de otra */
function prodCat(t,n){ var k=M.norm(n), l=CFG.productos.filter(function(p){ return p.t===LETRA[t]&&M.norm(p.n)===k; }); return l[0]||M.producto(CFG,n); }
/* Etapa del herbicida (13-dic-2026): preemergencia o posemergencia; «ambas» solo mientras se formula */
var ETAPAS={pre:'Preemergencia',pos:'Posemergencia'};
function etapaDe(r){ return r&&r.tipo==='herbicida'&&r.d&&ETAPAS[r.d.etapa]?r.d.etapa:''; }
function tipoTit(r){ var e=etapaDe(r); return TIPOS[r.tipo].t+(e?' · '+ETAPAS[e]:''); }
function dividirAmbas(d){ var act=ED&&ED.act||'pre', pre=act==='pos'?d.productos2:d.productos, pos=act==='pos'?d.productos:d.productos2, a=clon(d), b=clon(d);
  delete a.productos2; delete b.productos2; a.etapa='pre'; a.productos=clon(pre||[]); b.etapa='pos'; b.productos=clon(pos||[]); return [a,b]; }
var OTRO_P='✏️ Otro: escribir a mano';
function velo(html,clase,alCerrar){ var v=document.createElement('div'); v.className='velo'+(clase==='centro'?' c':'');
  v.innerHTML='<div class="hoja'+(clase?' '+clase:'')+'" role="dialog">'+html+'</div>'; document.body.appendChild(v);
  v.addEventListener('click',function(ev){ if(ev.target===v||ev.target.closest('[data-cerrar]')){ v.remove(); if(alCerrar)alCerrar(); } }); return v; }
var BX='<button class="x" data-cerrar aria-label="Cerrar">'+I('cerrar')+'<span>Cerrar</span></button>';
function DB(k){ return window.DIB&&window.DIB[k]||''; } /* caña del diseño (dibujos.js) */
function cab(t,s){ return '<header class="hcab"><div><h2>'+t+'</h2>'+(s?'<div class="ayuda">'+s+'</div>':'')+'</div>'+BX+'</header>'; }
function preguntar(tit,txt,si,no,fnSi,fnNo,peligro){ var v=velo('<h2>'+esc(tit)+'</h2>'+(txt?'<p style="margin:0">'+esc(txt)+'</p>':'')+
  '<div class="fila-b" style="justify-content:flex-end"><button class="btn" data-r="no">'+esc(no)+'</button><button class="btn '+(peligro?'malf':'pri')+'" data-r="si">'+esc(si)+'</button></div>','centro');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-r]'); if(!b)return; v.remove(); if(b.getAttribute('data-r')==='si'){ if(fnSi)fnSi(); } else if(fnNo)fnNo(); }); }
function menu(ancla,html,fn){ var m=document.createElement('div'); m.className='menu'; m.innerHTML=html; document.body.appendChild(m);
  var r=ancla.getBoundingClientRect(); m.style.top=Math.min(r.bottom+6,window.innerHeight-m.offsetHeight-8)+'px'; m.style.left=Math.max(8,Math.min(r.right-m.offsetWidth,window.innerWidth-m.offsetWidth-8))+'px';
  function fuera(ev){ if(!m.contains(ev.target)){ m.remove(); document.removeEventListener('click',fuera,true); } }
  setTimeout(function(){ document.addEventListener('click',fuera,true); },0);
  m.addEventListener('click',function(ev){ var b=ev.target.closest('[data-m]'); if(!b)return; m.remove(); document.removeEventListener('click',fuera,true); fn(b.getAttribute('data-m')); }); }

/* ---------------- Estado ---------------- */
var E=null, CFG=M.config(null), SU=[], SUK={}, TR={}, CEN={}, ABIERTO=false, SEL=null;
var U=Object.assign({tab:'todas',q:'',orden:'recientes',tec:''},leer(KU,{}));
function guardarU(){ escribir(KU,{tab:U.tab,q:U.q,orden:U.orden,tec:U.tec}); }
function recalcular(){ E=NB.estado(); CFG=M.config(E&&E.config); SU=M.suertes(E); TR=M.mapaRiegos(E&&E.tecRiegos&&E.tecRiegos.base,E&&E.tecRiegos&&E.tecRiegos.app,E&&E.tecRiegos&&E.tecRiegos.hdas); CEN={}; (E&&E.tecLista||[]).forEach(function(x){ if(x&&x.tecnico)CEN[M.claveTec(x.hda,x.lote)]=String(x.tecnico).trim(); }); Object.keys(CEN).forEach(function(k){ TR[k]=CEN[k]; }); SUK={}; SU.forEach(function(s){ SUK[s.k]=s; }); SECT=tecPorSector(); }
/* Lotes que no están en Riegos (p. ej. siembras nuevas como La Floresta 284B o 286): se toma el técnico del mismo sector del OSA, si en Riegos ese sector tiene un solo técnico (14-dic-2026) */
var SECT={};
function tecPorSector(){ var o={}, r={}; SU.forEach(function(s){ var t=TR[M.claveTecK(s.k)]; if(!t||!s.sector)return; var c=M.norm(s.hdaCorta+'|'+s.sector); (o[c]=o[c]||{})[t]=1; });
  Object.keys(o).forEach(function(c){ var l=Object.keys(o[c]); if(l.length===1)r[c]=l[0]; }); return r; }
function secDe(s){ var o=s&&s.k&&SUK[s.k]; return o&&o.sector?M.norm(o.hdaCorta+'|'+o.sector):''; }
function registros(){ var o=E&&E.reg||{}; return Object.keys(o).map(function(id){ var r=o[id]; return {id:id,tipo:r.tipo,d:r.datos||{},pend:!!r.pend,por:r.por,act:r.act}; }).filter(function(r){ return TIPOS[r.tipo]; }); }
function regDe(id){ var r=E&&E.reg&&E.reg[id]; return r?{id:id,tipo:r.tipo,d:r.datos||{},pend:!!r.pend,por:r.por,act:r.act}:null; }
function calc(tipo,d){ return esMezcla(tipo)?M.calcHerbicida(d):esAbono(tipo)?M.calcAbono(d,CFG):M.calcSiembra(d,CFG); }
/* Siembra: la hacienda sale del OSA por la clave de la suerte, no del texto del Excel (el Excel traía p. ej. «Medialuna» en el lote 603 de Lucerna; 13-dic-2026) */
function fincaDe(f){ var o=f&&f.k&&SUK[f.k]; return o?o.hdaCorta:(f&&f.finca||''); }
function suertesDe(tipo,d){ if(tipo==='siembra')return (d.filas||[]).map(function(f){ return {k:f.k,hdaCorta:fincaDe(f),lote:f.suerte,tablon:f.tablon,area:f.area,variedad:f.variedad}; }); return d.suertes||[]; }
function lotesTxt(tipo,d){ var l=suertesDe(tipo,d).map(function(s){ return s.lote; }); if(!l.length&&d.lotes)l=d.lotes; var u=[]; l.forEach(function(x){ if(u.indexOf(x)<0)u.push(x); }); return u; }
/* Dividir por área (21-dic-2026): cada parte es una fórmula con su propia mezcla; van unidas por d.parte.g.
   d.parte={g,n,de,donde}; en cada suerte, area = lo de esta parte y areaT = área completa de la suerte */
function hermanas(g){ return registros().filter(function(r){ return r.d.parte&&r.d.parte.g===g; }).sort(function(a,b){ return a.d.parte.n-b.d.parte.n; }); }
function parteInfo(r){ var p=r&&r.d&&r.d.parte; if(!p)return null; var n=p.n, de=p.de;
  if(r.id&&!r.vista){ var hs=hermanas(p.g), i=-1; hs.forEach(function(x,j){ if(x.id===r.id)i=j; }); if(i>=0){ n=i+1; de=hs.length; } }
  var a=0, t=0; (r.d.suertes||[]).forEach(function(s){ var x=M.num(s.area)||0; a+=x; t+=M.num(s.areaT)||x; });
  return {n:n,de:de,donde:String(p.donde||'').trim(),a:M.red(a,2),t:M.red(t,2),corta:de>1?'Parte '+n+' de '+de:'Parte del área'}; }
function parteTxt(r){ var p=parteInfo(r); return p?p.corta+' · '+nf(p.a,2)+' de '+nf(p.t,2)+' ha':''; }
/* --- Mapa de la suerte (solo para dividir por área; 21-dic-2026) ---
   d.parte.mapa = {claveSuerte:[{r:[[x,y]…], p:parte}]}. Solo hay mapa si el dibujo coincide con el OSA (10 % o menos). */
var PCOL=['#1F5F99','#C8590B','#6A3D9A','#1B7A43','#A3195B','#5C5C00'];
function pcol(n){ return PCOL[(Math.max(1,n)-1)%PCOL.length]; }
function areaPol(a){ var s=0; a.forEach(function(p,i){ var q=a[(i+1)%a.length]; s+=p[0]*q[1]-q[0]*p[1]; }); return Math.abs(s)/2/10000; }
function geoDe(k){ var o=SUK[k], G=window.SUERTES_GEO||[]; if(!o||!(o.area>0))return null; var l=G.filter(function(g){ return M.norm(g.s)===M.norm(String(o.lote))&&g.c===String(o.suerte||''); }); if(l.length!==1)return null;
  var a=l[0].r.reduce(function(x,p){ return x+areaPol(p); },0); return Math.abs(a-o.area)/o.area<=0.1?l[0]:null; }
function dentro(p,a){ var c=false; for(var i=0,j=a.length-1;i<a.length;j=i++){ if((a[i][1]>p[1])!==(a[j][1]>p[1])&&p[0]<(a[j][0]-a[i][0])*(p[1]-a[i][1])/(a[j][1]-a[i][1])+a[i][0])c=!c; } return c; }
function dSeg(p,a,b){ var x=b[0]-a[0], y=b[1]-a[1], L=x*x+y*y, t=L?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/L)):0; return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y); }
/* Punto interior más alejado del borde: ahí va el letrero */
function centroPol(a){ var b=cajaPol([a]), m=null, md=-1, N=16; for(var i=1;i<N;i++)for(var j=1;j<N;j++){ var p=[b[0]+(b[2]-b[0])*i/N,b[1]+(b[3]-b[1])*j/N]; if(!dentro(p,a))continue; var d=1e9; for(var k=0;k<a.length;k++)d=Math.min(d,dSeg(p,a[k],a[(k+1)%a.length])); if(d>md){ md=d; m=p; } }
  return m||[(b[0]+b[2])/2,(b[1]+b[3])/2]; }
function cajaPol(l){ var b=[1e9,1e9,-1e9,-1e9]; l.forEach(function(a){ a.forEach(function(p){ b[0]=Math.min(b[0],p[0]); b[1]=Math.min(b[1],p[1]); b[2]=Math.max(b[2],p[0]); b[3]=Math.max(b[3],p[1]); }); }); return b; }
/* Lado izquierdo (sg=1) o derecho (sg=-1) de la recta A-B */
function medio(a,A,B,sg){ var f=function(p){ return sg*((B[0]-A[0])*(p[1]-A[1])-(B[1]-A[1])*(p[0]-A[0])); }, o=[]; a.forEach(function(p,i){ var q=a[(i+1)%a.length], u=f(p), v=f(q); if(u>=0)o.push(p); if((u>0&&v<0)||(u<0&&v>0)){ var t=u/(u-v); o.push([M.red(p[0]+(q[0]-p[0])*t,1),M.red(p[1]+(q[1]-p[1])*t,1)]); } }); return o; }
/* Se corta el pedazo que la línea atraviesa casi de lado a lado */
function cruza(a,A,B){ var L=Math.hypot(B[0]-A[0],B[1]-A[1]); if(L<5)return false; var tot=0, den=0, b=cajaPol([a]), R=Math.hypot(b[2]-b[0],b[3]-b[1])+L, u=[(B[0]-A[0])/L,(B[1]-A[1])/L], n=600;
  for(var i=0;i<=n;i++){ var t=-R+(2*R+L)*i/n; if(dentro([A[0]+u[0]*t,A[1]+u[1]*t],a)){ tot++; if(t>=0&&t<=L)den++; } } return tot>0&&den/tot>=0.6; }
/* Ancho libre (m) a la altura del letrero */
function anchoPol(a,c){ var b=cajaPol([a]), st=(b[2]-b[0])/80||1, x0=c[0], x1=c[0]; while(x0>b[0]&&dentro([x0-st,c[1]],a))x0-=st; while(x1<b[2]&&dentro([x1+st,c[1]],a))x1+=st; return 2*Math.min(c[0]-x0,x1-c[0]); }
/* Letreros y dibujo comunes para pantalla, imagen y PDF */
function mapaListo(pz,n){ return !!pz&&pz.length>0&&pz.some(function(x){ return x.p===n; }); }
function encaje(pz,W,H,m){ var b=cajaPol(pz.map(function(x){ return x.r; })), e=Math.min((W-2*m)/(b[2]-b[0]||1),(H-2*m)/(b[3]-b[1]||1)), ox=(W-(b[2]-b[0])*e)/2, oy=(H-(b[3]-b[1])*e)/2;
  return {e:e,f:function(p){ return [ox+(p[0]-b[0])*e,oy+(b[3]-p[1])*e]; },inv:function(p){ return [b[0]+(p[0]-ox)/e,b[3]-(p[1]-oy)/e]; }}; }
function altoMapa(pz,W,mx,m){ var b=cajaPol(pz.map(function(x){ return x.r; })); return Math.round(Math.max(mx*0.45,Math.min(mx,(W-2*m)*(b[3]-b[1])/(b[2]-b[0]||1)+2*m))); }
/* o: {sel:true (editor), propia:n (reporte)} */
function mapaSVG(pz,o){ var W=640, H=altoMapa(pz,W,480,26), E0=encaje(pz,W,H,26);
  return '<svg class="mapa-s" viewBox="0 0 '+W+' '+H+'" '+(o.at||'')+' role="img" aria-label="Mapa de la suerte">'+pz.map(function(x,i){ var on=!o.propia||x.p===o.propia, c=x.p?pcol(x.p):'#8a938c'; return '<polygon points="'+x.r.map(function(p){ return E0.f(p).map(function(v){ return v.toFixed(1); }).join(); }).join(' ')+'" fill="'+c+'" fill-opacity="'+(on?0.88:0.16)+'" stroke="'+(on?'#fff':c)+'" stroke-width="3" stroke-linejoin="round"'+(o.sel?' data-pz="'+i+'"':'')+'/>'; }).join('')+
    pz.map(function(x,ix){ var ce=centroPol(x.r), c=E0.f(ce), an=anchoPol(x.r,ce)*E0.e, on=!o.propia||x.p===o.propia, ar=areaPol(x.r), le=o.ar?letraPz(ix)+' · ':''; if(ar*E0.e*E0.e<0.18)return ''; return '<text x="'+c[0].toFixed(0)+'" y="'+(c[1]+(o.ar&&o.ar(x)!=null?-2:8)).toFixed(0)+'" text-anchor="middle" fill="'+(on?'#fff':pcol(x.p))+'" font-size="24" font-weight="800" pointer-events="none">'+le+(x.p?(an<(o.ar?130:92)?'P'+x.p:'Parte '+x.p):'')+(o.ar&&an>70&&o.ar(x)!=null?'<tspan x="'+c[0].toFixed(0)+'" dy="26" font-size="21" font-weight="600">'+nf(o.ar(x),2)+' ha</tspan>':'')+'</text>'; }).join('')+
    '<g transform="translate('+(W-24)+',30)" pointer-events="none"><path d="M0,-20 L8,4 L0,-2 L-8,4 Z" fill="#1c2a20"/><text y="24" text-anchor="middle" font-size="18" font-weight="800" fill="#1c2a20">N</text></g><line class="corte" stroke="#111" stroke-width="5" stroke-dasharray="12 7" stroke-linecap="round" visibility="hidden"/></svg>'; }
/* Mapas de una parte guardada: solo si se pintó y esta parte tiene al menos un pedazo */
function mapasDe(r){ var p=r.d.parte; if(!p||!p.mapa)return []; return (r.d.suertes||[]).filter(function(s){ return mapaListo(p.mapa[s.k],p.n); }).map(function(s){ return {s:s,pz:p.mapa[s.k]}; }); }
function mapasHTML(r){ var l=mapasDe(r); return l.map(function(m){ return '<figure class="mapa-f">'+(l.length>1||(r.d.suertes||[]).length>1?'<figcaption>Lote '+esc(m.s.lote)+'</figcaption>':'')+mapaSVG(m.pz,{propia:r.d.parte.n})+'</figure>'; }).join(''); }
/* Hectáreas de las suertes que ninguna parte cubre */
function faltaArea(ds){ var t={}, a={}; ds.forEach(function(d){ (d.suertes||[]).forEach(function(s){ t[s.k]=Math.max(t[s.k]||0,M.num(s.areaT)||M.num(s.area)||0); a[s.k]=(a[s.k]||0)+(M.num(s.area)||0); }); });
  return M.red(Object.keys(t).reduce(function(x,k){ return x+Math.max(0,t[k]-a[k]); },0),2); }
function nombreDe(r){ var p=parteInfo(r); return nombreBase(r)+(p?' · '+p.corta:''); }
function nombreBase(r){ var d=r.d; if(d.nombre)return String(d.nombre).replace(/(\d{2,}[A-Za-z]?),(?=\d{2,})/g,'$1, '); var l=lotesTxt(r.tipo,d); return (r.tipo==='siembra'?'Siembra ':'Fórmula ')+(l.length?y_(l.map(String)):'sin suertes'); }
function metodoTxt(d){ var m=d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual'; return m+(d.metodo==='manual'?' · bomba de espalda':''); }
/* Ajustes de una fórmula ya guardada (13-dic-2026): se conserva la fecha de formulación y queda el registro de qué cambió */
function aplTxt(d){ return (d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' '+nf(d.agua,0)+' L'; }
function ultAjuste(d){ return d&&d.ajustes&&d.ajustes.length?d.ajustes[d.ajustes.length-1]:null; }
function vacio(v){ return v==null||v===''||isNaN(M.num(v)); }
function difAjuste(tipo,a,b){ var o=[], N=function(p){ return M.norm(String(p.n||'').trim()); }, V=function(v){ return vacio(v)?'—':nfx(v); };
  if(esMezcla(tipo)&&(a.metodo!==b.metodo||M.num(a.agua)!==M.num(b.agua)))o.push(aplTxt(a)+' → '+aplTxt(b));
  if(tipo==='refuerzo'&&(a.forma||'')!==(b.forma||''))o.push((formaR(a)||'1ra Mecánica'+(a.apl2?' y 2da Manual':''))+' → '+(formaR(b)||'sin indicar'));
  else if(esAbono(tipo)&&!!a.apl2!==!!b.apl2)o.push(b.apl2?'se agregó la 2da Manual':'se quitó la 2da Manual');
  if(tipo!=='siembra'){ var pa={}, pb={}, orden=[];
    (a.productos||[]).forEach(function(p){ if(String(p.n||'').trim())pa[N(p)]=p; });
    (b.productos||[]).forEach(function(p){ if(String(p.n||'').trim()){ pb[N(p)]=p; orden.push(N(p)); } });
    var cmp=esAbono(tipo)?(b.forma?[['b1','']]:[['b1','1ra '],['b2','2da ']]):[['dosis','']], uD=esAbono(tipo)&&uAb(a)!==uAb(b);
    orden.forEach(function(k){ var x=pb[k], y=pa[k], u=esAbono(tipo)?' '+uAb(b)+'/ha':' '+(x.u||'')+'/ha';
      if(!y){ o.push('nuevo: '+x.n+' '+cmp.filter(function(c){ return !vacio(x[c[0]]); }).map(function(c){ return c[1]+V(x[c[0]]); }).join(' · ')+u); return; }
      var ch=cmp.filter(function(c){ return vacio(x[c[0]])!==vacio(y[c[0]])||(!vacio(x[c[0]])&&M.num(x[c[0]])!==M.num(y[c[0]])); }).map(function(c){ return c[1]+V(y[c[0]])+(uD?' '+uAb(a)+'/ha':'')+' → '+V(x[c[0]]); });
      if(esMezcla(tipo)&&(x.u||'')!==(y.u||''))ch.push((y.u||'—')+' → '+(x.u||'—'));
      if(ch.length)o.push(x.n+' '+ch.join(' · ')+u); });
    Object.keys(pa).forEach(function(k){ if(!pb[k])o.push('se quitó '+pa[k].n); });
    var ks=function(d){ return (d.suertes||[]).map(function(x){ return x.k+'='+M.num(x.area); }).sort().join(); };
    if(ks(a)!==ks(b)){ var aa=calc(tipo,a).area, ab=calc(tipo,b).area; o.push(Math.abs(aa-ab)>0.005?'área '+nf(aa,2)+' → '+nf(ab,2)+' ha':'cambiaron las suertes'); }
    var do_=function(d){ return String(d.parte&&d.parte.donde||'').trim(); }; if(do_(a)!==do_(b)&&do_(b))o.push('va en: '+do_(b));
    var zo=function(m){ return JSON.stringify(Object.keys(m).sort().map(function(k){ return [k,m[k].map(function(q){ return [q.r,q.p]; })]; })); }; if(a.parte&&a.parte.mapa&&b.parte&&b.parte.mapa&&zo(a.parte.mapa)!==zo(b.parte.mapa))o.push('cambió la zona marcada en el mapa'); }
  else { if(JSON.stringify(a.filas||[])!==JSON.stringify(b.filas||[]))o.push('cambiaron los datos de siembra');
    if(M.num(a.volunt)!==M.num(b.volunt)&&!(vacio(a.volunt)&&vacio(b.volunt)))o.push('voluntarios '+V(a.volunt)+' → '+V(b.volunt)+' %');
    if(JSON.stringify(a.trat||null)!==JSON.stringify(b.trat||null))o.push('cambió el tratamiento de semilla'); }
  return o; }
function conAjuste(d0,d,tipo){ var dif=difAjuste(tipo,d0,d); if(dif.length)d.ajustes=(d0.ajustes||[]).concat([{f:hoyISO(),cambios:dif,u:quien(),t:new Date().toISOString()}]); return dif; }
function ajusteListo(id,r,dif){ var v=velo('<div style="text-align:center;display:grid;gap:10px;justify-items:center"><span style="color:var(--ok)">'+I('ok')+'</span><h2>Fórmula ajustada</h2><p style="margin:0">'+esc(nombreDe(r))+' · formulada el '+esc(fdc(r.d.fecha))+' · ajustada hoy</p>'+
    '<ul class="aj-l" style="text-align:left;margin:0">'+dif.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>'+
    '<p class="ayuda" style="margin:0">La imagen, el PDF y el mensaje llevan el aviso «Fórmula ajustada» para que el técnico bote la anterior.</p>'+
    '<button class="btn pri ancho" data-s="img">'+I('compartir')+' Compartir o descargar</button><button class="btn ancho" data-s="ok">Listo</button></div>','centro');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-s]'); if(!b)return; v.remove(); if(b.getAttribute('data-s')==='img')menuEnviar([id]); }); }
/* Cambio rápido del método/agua de un herbicida guardado: el acondicionador se recalcula con la tabla */
function cambiarAplic(id){ var r=regDe(id); if(!r||!esMezcla(r.tipo))return; var d0=r.d, sel={m:d0.metodo||'manual',a:M.num(d0.agua)}, MAN={}, otro=false;
  var nuevoD=function(){ var d=clon(d0), igual=sel.m===d0.metodo&&sel.a===M.num(d0.agua), sug=M.acondPara(CFG,sel.a); d.metodo=sel.m; d.agua=sel.a;
    (d.productos||[]).forEach(function(p){ if(!p.acond)return; var k=M.norm(p.n); if(MAN[k]!=null)p.dosis=MAN[k]; else if(!igual&&sug!=null){ p.dosis=sug; p.sug=sug; } }); return d; };
  var v=velo('','ancha'), pintar=function(){ var d=nuevoD(), c0=calc('herbicida',d0), c=calc('herbicida',d), esOtro=otro||!esForma(r.tipo,sel.m,sel.a);
    var op=function(m,a,tit,sub){ var on=!esOtro&&sel.m===m&&sel.a===a; return '<button class="op" data-am="'+m+'" data-aa="'+a+'" aria-pressed="'+on+'"><b>'+tit+'</b><small>'+sub+'</small></button>'; };
    var h=cab('Cambiar aplicación',esc(nombreDe(r))+' · formulada el '+esc(fdc(d0.fecha)))+
      '<div class="caja-t">'+I('agua','s')+' Ahora: '+esc(aplTxt(d0))+' de agua por ha</div><h3>¿Cómo se va a aplicar?</h3><div class="ops">'+
      formas(r.tipo).map(function(x){ return op(x[0],x[1],x[2],x[3]); }).join('')+
      '<button class="op" data-am="otro" aria-pressed="'+esOtro+'"><b>Otro volumen</b><small>'+otroTxt(r.tipo)+'</small></button></div>';
    if(esOtro)h+='<div class="fila-b"><div class="seg" role="group" aria-label="Método">'+metodosDe(r.tipo,sel.m).map(function(m){ return '<button data-am2="'+m[0]+'" aria-pressed="'+(sel.m===m[0])+'">'+m[1]+'</button>'; }).join('')+'</div>'+
      '<label class="fl" style="flex:0 0 200px"><span>Litros de agua por ha</span><input class="in num" id="ca-agua" inputmode="decimal" value="'+esc(isNaN(sel.a)?'':sel.a)+'"></label></div>';
    var ac=c.productos.filter(function(p){ return p.acond; }), ac0={}; c0.productos.forEach(function(p){ if(p.acond)ac0[M.norm(p.n)]=p; });
    h+='<h3>Qué cambia</h3><div class="cambios">'+ac.map(function(p){ var k=M.norm(p.n), q=ac0[k]||{}; return '<div class="cb"><div><b>'+esc(p.n)+'</b> <small class="ayuda">(acondicionador)</small></div>'+
        '<div class="cb-f"><span class="ayuda">Antes</span><span>'+nfx(q.dosis)+' '+esc(p.u)+'/ha</span><span class="ayuda">total '+esc(totU(q.total,p.u))+'</span></div>'+
        '<div class="cb-f"><span class="ayuda">Ahora</span><label class="cb-in"><input class="in num" data-ac="'+esc(k)+'" inputmode="decimal" value="'+esc(p.dosis==null?'':p.dosis)+'" aria-label="Dosis por ha de '+esc(p.n)+'"> '+esc(p.u)+'/ha</label><b class="tot">total '+esc(totU(p.total,p.u))+'</b></div></div>'; }).join('')+
      '<div class="cb"><div><b>Agua</b></div><div class="cb-f"><span class="ayuda">Antes</span><span>'+nf(d0.agua,0)+' L/ha</span><span class="ayuda">total '+nf(c0.aguaTotal,0)+' L</span></div><div class="cb-f"><span class="ayuda">Ahora</span><span>'+nf(d.agua,0)+' L/ha</span><b class="tot">total '+nf(c.aguaTotal,0)+' L</b></div></div></div>'+
      (ac.length?'<p class="ayuda" style="margin:0">El acondicionador se pone con la tabla: '+tablaAcond(r.tipo)+'. Puede cambiarlo a mano. Los demás productos quedan igual.</p>':'<p class="ayuda" style="margin:0">Esta fórmula no lleva acondicionador de agua; solo cambia el método y el agua. Para agregar productos use «Editar».</p>')+
      '<div class="acc"><button class="btn" data-ca="editar">'+I('lapiz')+' Cambiar también dosis o productos</button><button class="btn pri" data-ca="guardar">Guardar cambio</button></div>';
    v.querySelector('.hoja').innerHTML=h; };
  pintar();
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-am],[data-am2],[data-ca]'); if(!b)return;
    if(b.hasAttribute('data-am')){ var m=b.getAttribute('data-am'); if(m==='otro'){ otro=true; } else { otro=false; sel.m=m; sel.a=M.num(b.getAttribute('data-aa')); } MAN={}; pintar(); return; }
    if(b.hasAttribute('data-am2')){ sel.m=b.getAttribute('data-am2'); MAN={}; pintar(); return; }
    var a=b.getAttribute('data-ca');
    if(a==='editar'){ v.remove(); abrirEditor({id:id,d:nuevoD()}); return; }
    if(a==='guardar'){ if(isNaN(sel.a)||sel.a<=0){ toast('Escriba los litros de agua por ha'); return; }
      var d=nuevoD(), dif=conAjuste(d0,d,r.tipo); if(!dif.length){ toast('No cambió nada: escoja otra forma de aplicación'); return; }
      d.t=new Date().toISOString(); d.u=quien(); NB.guardarRegistro(id,r.tipo,clon(d)); recalcular(); v.remove(); render(); ajusteListo(id,regDe(id)||{tipo:r.tipo,d:d},dif); } });
  v.addEventListener('change',function(ev){ var x=ev.target;
    if(x.id==='ca-agua'){ sel.a=M.num(x.value); MAN={}; pintar(); return; }
    if(x.hasAttribute('data-ac')){ var n=M.num(x.value); MAN[x.getAttribute('data-ac')]=isNaN(n)?null:n; pintar(); } }); }
function comoTxt(r){ var d=r.d;
  if(esMezcla(r.tipo))return (etapaDe(r)?ETAPAS[etapaDe(r)]+' · ':'')+(d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' · '+nf(d.agua,0)+' L de agua por ha';
  if(formaR(d))return formaR(d);
  if(esAbono(r.tipo))return '1ra Mecánica'+(d.apl2?' · 2da Manual':'');
  var f=d.filas||[], s={}, b={}; f.forEach(function(x){ s[x.surco]=1; b[x.bandereo]=1; }); var ks=Object.keys(s), kb=Object.keys(b);
  return (ks.length===1?'Surco '+nf(+ks[0],2)+' m':'Surco varía')+' · '+(kb.length===1?'bandereo '+nf(+kb[0],0)+' m':'bandereo varía'); }
function queTxt(r,c){ c=c||calc(r.tipo,r.d);
  if(r.tipo==='siembra')return nf(c.tot.total,0)+' paquetes'+(c.trat&&!c.trat.falta?' · '+c.trat.n+' '+(c.trat.mayor?nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:nf(c.trat.total,0)+' '+c.trat.u):'');
  return (r.d.productos||[]).map(function(p){ return p.n; }).filter(Boolean).join(', '); }
function dondeTxt(r){ var s=suertesDe(r.tipo,r.d), por={}; s.forEach(function(x){ var h=x.hdaCorta||'(sin hacienda)'; (por[h]=por[h]||[]).push(x.lote+(x.tablon?' '+x.tablon:'')); });
  return Object.keys(por).map(function(h){ return h+' '+por[h].join(', '); }).join(' · '); }
function areaTxt(r,c){ c=c||calc(r.tipo,r.d); var n=suertesDe(r.tipo,r.d).length, a=r.tipo==='siembra'?c.tot.area:c.area;
  return n+(n===1?(r.tipo==='siembra'?' lote':' suerte'):(r.tipo==='siembra'?' lotes':' suertes'))+' · '+nf(a,2)+' ha'; }
function totU(v,u,dec){ if(v==null)return '—'; var my=M.mayor(v,u); return nf(v,dec==null?0:dec,dec==null?1:dec)+' '+u+(my&&v>=1000?' ('+nf(my.v,0,2)+' '+my.u+')':''); }
function gradoTxt(g){ g=g||[0,0,0,0]; var s=g.slice(0,3).map(function(x){ return nf(x,0,2); }).join('-'); return s+(g[3]?'-'+nf(g[3],0,2):''); }

/* ---------------- Técnico de cada suerte (de Riegos; o puesto a mano aquí) ---------------- */
var SINTEC='Sin técnico';
function claveS(s){ return s.k&&String(s.k).indexOf('|')>=0?M.claveTecK(s.k):M.claveTec(s.hda||s.hdaCorta,s.lote); }
function tecS(s){ var k=claveS(s); if(CEN[k])return {t:CEN[k],src:'lista',k:k}; var m=CFG.tecnicos[k]; if(m)return {t:m,src:'manual',k:k}; if(TR[k])return {t:TR[k],src:'riegos',k:k}; var sc=secDe(s); return sc&&SECT[sc]?{t:SECT[sc],src:'sector',k:k,sec:SUK[s.k].sector}:{t:'',src:'',k:k}; }
function tecsDe(r){ var o=[]; suertesDe(r.tipo,r.d).forEach(function(s){ var t=tecS(s).t||SINTEC; if(o.indexOf(t)<0)o.push(t); }); return o.sort(function(a,b){ return a===SINTEC?1:b===SINTEC?-1:a.localeCompare(b,'es'); }); }
function listaTecnicos(){ var o={}; Object.keys(TR).forEach(function(k){ o[TR[k]]=1; }); Object.keys(CFG.tecnicos).forEach(function(k){ o[CFG.tecnicos[k]]=1; }); return Object.keys(o).sort(function(a,b){ return a.localeCompare(b,'es'); }); }
/* La fórmula solo con las suertes de un técnico; los totales se recalculan con su área */
function partir(r,tec){ var d=clon(r.d), ok=function(s){ return (tecS(s).t||SINTEC)===tec; }, n0=suertesDe(r.tipo,r.d).length;
  if(r.tipo==='siembra')d.filas=(d.filas||[]).filter(function(f){ return ok({k:f.k,hdaCorta:fincaDe(f),lote:f.suerte}); });
  else d.suertes=(d.suertes||[]).filter(ok);
  var n=suertesDe(r.tipo,d).length; if(n<n0){ d.nombreOrig=nombreBase(r); d.nombre=(r.tipo==='siembra'?'Siembra ':'Fórmula ')+y_(lotesTxt(r.tipo,d).map(String)); }
  return {id:r.id,tipo:r.tipo,d:d,pend:r.pend,por:r.por,act:r.act,tec:tec,parcial:n<n0?{n:n,de:n0}:null}; }
function tecHTML(r){ var l=tecsDe(r); return l.map(function(t){ return t===SINTEC?'<span class="sin-tec">'+SINTEC+'</span>':esc(t); }).join(', '); }

function filtrados(){
  var q=M.norm(U.q), l=registros();
  if(U.tab!=='todas')l=l.filter(function(r){ return r.tipo===U.tab; });
  if(U.etapa&&(U.tab==='todas'||U.tab==='herbicida'))l=l.filter(function(r){ return r.tipo==='herbicida'&&(U.etapa==='sin'?!etapaDe(r):etapaDe(r)===U.etapa); });
  if(U.tec)l=l.filter(function(r){ return tecsDe(r).indexOf(U.tec)>=0; }).map(function(r){ return partir(r,U.tec); });
  if(q)l=l.filter(function(r){ var d=r.d, t=[nombreDe(r),d.nota,d.formulo].concat(lotesTxt(r.tipo,d)).concat(suertesDe(r.tipo,d).map(function(s){ return [s.hdaCorta,s.suerte,s.variedad].join(' '); }))
    .concat((d.productos||[]).map(function(p){ return p.n; })).concat(d.trat?[d.trat.n]:[]).join(' '); return M.norm(t).indexOf(q)>=0; });
  l.sort(function(a,b){ if(U.orden==='nombre')return nombreDe(a).localeCompare(nombreDe(b),'es',{numeric:true});
    var fa=a.d.fecha||'', fb=b.d.fecha||''; var c=fa<fb?-1:fa>fb?1:0; if(!c)c=String(a.d.t||'')<String(b.d.t||'')?-1:1; return U.orden==='antiguas'?c:-c; });
  return l; }
/* Pinta el HTML nuevo sin sacar de la pantalla la casilla de búsqueda que se está escribiendo:
   si se reemplaza, el celular reinicia el teclado (vuelve a letras) en cada número (15-dic-2026) */
function pintar(cont,h){ var a=document.activeElement;
  if(!(a&&a.id&&a.type==='search'&&cont.contains(a))){ cont.innerHTML=h; return; }
  var tmp=cont.cloneNode(false); tmp.innerHTML=h; if(!tmp.querySelector('#'+a.id)){ cont.innerHTML=h; return; } parche(cont,tmp,a); }
function parche(a,b,keep){ var ac=[].slice.call(a.childNodes), bc=[].slice.call(b.childNodes), id='#'+keep.id;
  var ia=ac.findIndex(function(n){ return n===keep||(n.nodeType===1&&n.contains(keep)); }), ib=bc.findIndex(function(n){ return n.nodeType===1&&(n.id===keep.id||n.querySelector(id)); });
  if(ia<0||ib<0){ a.innerHTML=b.innerHTML; return; }
  var ancla=ac[ia]; ac.forEach(function(n,i){ if(i!==ia)n.remove(); });
  bc.slice(0,ib).forEach(function(n){ a.insertBefore(n,ancla); }); bc.slice(ib+1).forEach(function(n){ a.appendChild(n); });
  if(ancla!==keep)parche(ancla,bc[ib],keep); }
function render(){
  if(!ABIERTO)return;
  var ed=puede(), who=window.CLAPP&&window.CLAPP.etiqueta?window.CLAPP.etiqueta():'', todos=registros().filter(function(r){ return !U.tec||tecsDe(r).indexOf(U.tec)>=0; }), l=filtrados(), cuentas={todas:todos.length,herbicida:0,bioestimulacion:0,insecticida:0,abono:0,refuerzo:0,siembra:0};
  todos.forEach(function(r){ cuentas[r.tipo]++; });
  var h='<header class="top"><span class="logo">'+I('frasco')+'</span><h1>Formulaciones<small>Zona Norte<span class="solo-c">'+(E&&E.osa&&E.osa.fecha?' · OSA '+esc(fdc(M.isoDe(E.osa.fecha))):'')+(who?' · '+esc(who):'')+'</span></small></h1>'+DB('pl')+
    '<button class="red" data-a="red" id="red"></button>'+
    '<button class="hb" data-a="menu" aria-label="Salir" title="Volver al menú de aplicaciones">'+I('salir')+'<span>Salir</span></button>'+
    '<button class="hb" data-a="mas" aria-label="Más opciones">'+I('menu')+'<span>Más</span></button></header>'+
    '<nav class="tabs tipos" role="group" aria-label="Tipo">'+[['todas','Todas'],['herbicida','Herbicidas'],['bioestimulacion','Bioestimulación'],['insecticida','Insecticidas'],['abono','Abonos'],['refuerzo','Refuerzos'],['siembra','Siembra']].map(function(t){
    return '<button class="'+(t[0]!=='todas'?'tipo-'+t[0]:'todas')+'" data-tab="'+t[0]+'" aria-pressed="'+(U.tab===t[0])+'">'+(t[0]!=='todas'?I(t[0]):'')+'<b>'+t[1]+'</b> <span>'+cuentas[t[0]]+'</span></button>'; }).join('')+'</nav>';
  if(NB.prueba)h+='<div class="banda" style="background:#fdecea;border-color:#b3261e">'+I('alerta')+'<span>Copia de prueba: datos simulados, no se guarda nada en la base.</span></div>';
  if(E&&E.sinTabla)h+='<div class="banda">'+I('alerta')+'<span>La base de datos todavía no tiene las tablas de Formulaciones. Lo que guarde queda <b>solo en este equipo</b> hasta que se creen.</span></div>';
  if(!ed)h+='<div class="banda gris">'+I('ojo')+'<span>Modo consulta: puede ver y descargar las fórmulas. Las crea el jefe de zona.</span></div>';
  var bor=leer(KB,null); if(ed&&bor&&bor.d)h+='<div class="banda">'+I('lapiz')+'<span style="flex:1">Tiene un borrador de '+esc(TIPOS[bor.tipo]?TIPOS[bor.tipo].t.toLowerCase():'fórmula')+(bor.d.nombre?' «'+esc(bor.d.nombre)+'»':'')+'.</span><button class="btn sec" data-a="borrador">Continuar</button><button class="lnk" data-a="sinborrador">Descartar</button></div>';
  h+='<main class="wrap">';
  if(SEL)h+='<div class="banda" style="margin:0 0 12px;background:var(--verde-claro);border-color:var(--verde)"><b style="flex:1">'+SEL.length+(SEL.length===1?' elegida':' elegidas')+' para el reporte · toque las tarjetas</b><button class="btn" data-a="selno">Cancelar</button><button class="btn" data-a="selpdf"'+(SEL.length?'':' disabled')+'>'+I('pdf')+' PDF</button><button class="btn pri" data-a="selimg"'+(SEL.length?'':' disabled')+'>'+I('img')+' Imagen</button></div>';
  var nT=U.tab==='todas'?'fórmulas':TIPOS[U.tab].pl.toLowerCase(), rec=l.filter(function(r){return r.d.fecha;}).map(function(r){return r.d.fecha;}).sort().pop();
  h+='<div class="barra"><div class="fila-b acc-l">'+(ed?'<button class="btn pri" data-a="nueva">'+I('mas2')+' Nueva formulación</button>':'')+'<button class="btn" data-a="portec" title="Imagen o PDF con las fórmulas de un técnico">'+I('persona')+' Por técnico</button><button class="btn" data-a="descargar" title="Elegir fórmulas para la imagen o el PDF">'+I('bajar')+' Descargar</button></div>'+
    (E&&l.length?'<p class="cuenta">'+l.length+' '+nT+(rec?' · la más reciente formulada el '+fdc(rec):'')+'</p>':'');
  h+='<div class="busca"><label class="campo-q">'+I('lupa')+'<input id="f-q" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="'+(window.innerWidth<1000?'Buscar suerte, fórmula o producto':'Buscar por suerte, hacienda, fórmula o producto')+'" value="'+esc(U.q)+'" aria-label="Buscar">'+(U.q?'<button data-a="qno" aria-label="Borrar búsqueda">'+I('cerrar','s')+'</button>':'')+'</label>'+
    '<select class="sel" id="f-orden" aria-label="Ordenar"><option value="recientes"'+(U.orden==='recientes'?' selected':'')+'>Más recientes</option><option value="antiguas"'+(U.orden==='antiguas'?' selected':'')+'>Más antiguas</option><option value="nombre"'+(U.orden==='nombre'?' selected':'')+'>Por nombre</option></select>'+selTecHTML()+(U.tab==='todas'||U.tab==='herbicida'?'<select class="sel" id="f-etapa" aria-label="Pre o posemergencia"><option value="">Pre y posemergencia</option><option value="pre"'+(U.etapa==='pre'?' selected':'')+'>Solo preemergencia</option><option value="pos"'+(U.etapa==='pos'?' selected':'')+'>Solo posemergencia</option><option value="sin"'+(U.etapa==='sin'?' selected':'')+'>Herbicida sin indicar</option></select>':'')+'</div></div>';
  if(U.tec)h+='<div class="banda" style="margin:0 0 12px">'+I('persona')+'<span style="flex:1">Viendo solo las suertes de <b>'+esc(U.tec)+'</b>: las fórmulas con suertes de otros técnicos se muestran partidas, con los totales de su área.</span><button class="btn sec" data-a="portec">Reporte de '+esc(U.tec)+'</button><button class="lnk" data-a="tecno">Ver todos</button></div>';
  if(!E){ h+='<div class="vacio card"><b>Cargando formulaciones…</b><span>Si no hay señal, conéctese una vez a internet para bajar el OSA.</span></div>'; }
  else if(!todos.length){ h+='<div class="vacio card">'+I('herbicida')+'<b>Todavía no hay fórmulas</b><span>'+(ed?'Cree la primera con el botón Nueva, o cargue el historial del Excel en ☰ Más.':'El jefe de zona aún no ha guardado fórmulas.')+'</span>'+(ed?'<button class="btn pri" data-a="nueva">'+I('mas2')+' Nueva formulación</button>':'')+'</div>'; }
  else if(!l.length){ h+='<div class="vacio card"><b>Ninguna fórmula'+(U.q?' tiene «'+esc(U.q)+'»':' de este tipo')+'</b>'+(U.q?'<button class="lnk" data-a="qno">Borrar búsqueda</button>':'')+'</div>'; }
  else {
    var mes=null, abierto=false;
    l.forEach(function(r){ var k=U.orden==='nombre'?'':(r.d.fecha?r.d.fecha.slice(0,7):'sin');
      if(k!==mes){ if(abierto)h+='</div>'; mes=k; if(k)h+='<div class="mes-g">'+(k==='sin'?'Sin fecha (tomadas del Excel)':MESESL[+k.slice(5,7)-1]+' '+k.slice(0,4))+'</div>'; h+='<div class="lista">'; abierto=true; }
      h+=tarjeta(r); });
    if(abierto)h+='</div>';
  }
  h+='</main>';
  h+='<nav class="barra-inf">'+(SEL?'<button data-a="selno">'+I('cerrar')+'Cancelar</button><button data-a="selpdf">'+I('pdf')+'PDF ('+SEL.length+')</button><button class="pri" data-a="selimg">'+I('img')+'Imagen ('+SEL.length+')</button>':
    (ed?'<button class="pri" data-a="nueva">'+I('mas2')+'Nueva</button>':'')+'<button data-a="buscar">'+I('lupa')+'Buscar</button><button data-a="portec">'+I('persona')+'Técnico</button><button data-a="descargar">'+I('bajar')+'Descargar</button>')+'</nav>';
  pintar(app,h); pintarRed();
}
function tarjeta(r){ var c=calc(r.tipo,r.d), ed=puede(), sel=SEL&&SEL.indexOf(r.id)>=0;
  return '<article class="rc tipo-'+r.tipo+(sel?' sel':'')+'" data-ver="'+esc(r.id)+'">'+
    (SEL?'<input type="checkbox" class="ck-rc" tabindex="-1" aria-label="Elegir para el reporte"'+(sel?' checked':'')+'>':'')+
    '<div class="fecha-f"><div class="tx"><small>Formulada'+(ultAjuste(r.d)?' · <span class="ajus">Ajustada '+esc(fdc(ultAjuste(r.d).f))+'</span>':'')+(r.pend?' · <span class="pend">'+I('reloj','s')+' Por subir</span>':'')+'</small><b>'+esc(fdl(r.d.fecha))+'</b></div>'+(SEL?'':'<span class="chip-t">'+I(r.tipo,'s')+TIPOS[r.tipo].t+'</span>')+'</div>'+
    '<h3>'+esc(nombreDe(r))+'</h3>'+
    '<div class="como">'+I(esMezcla(r.tipo)?'agua':r.tipo,'s')+esc(comoTxt(r))+'</div>'+
    '<div class="donde"><b>'+esc(areaTxt(r,c))+'</b><small>'+esc(dondeTxt(r))+'</small></div>'+(r.d.parte?'<div class="parte-l">'+esc(parteTxt(r))+(parteInfo(r).donde?' · '+esc(parteInfo(r).donde):'')+'</div>':'')+
    '<div class="que">'+esc(queTxt(r,c))+'</div>'+
    '<div class="tec-rc">'+I('persona','s')+'<span>'+(r.parcial?'Solo '+esc(r.tec)+' · '+r.parcial.n+' de '+r.parcial.de+' suertes':tecHTML(r))+'</span>'+(ed&&!SEL&&tecsDe(r).indexOf(SINTEC)>=0?'<button class="lnk" data-asig="'+esc(r.id)+'">Poner técnico</button>':'')+'</div>'+
    '<div class="pie-rc"><span class="quien">'+(r.d.origen==='excel'?'Tomada del Excel 2026':'Formuló: '+esc(r.d.formulo||r.por||'—'))+'</span>'+
    (SEL?'':'<button class="ibt" data-ver2="'+esc(r.id)+'" aria-label="Ver">'+I('ojo')+'</button>'+(ed?'<button class="ibt" data-copiar="'+esc(r.id)+'" aria-label="Repetir fórmula" title="Repetir fórmula: crea una nueva igual a esta, con fecha de hoy">'+I('copiar')+'</button><button class="ibt" data-opc="'+esc(r.id)+'" aria-label="Más">'+I('mas')+'</button>':'<button class="ibt" data-img="'+esc(r.id)+'" aria-label="Descargar imagen">'+I('bajar')+'</button>'))+'</div></article>'; }
function pintarRed(){ var b=document.getElementById('red'); if(!b)return; var e=NB.estadoRed&&NB.estadoRed(), n=NB.pendientes();
  if(e==='sin señal'){ b.className='red aviso'; b.textContent=n?'Sin señal · '+n:'Sin señal'; }
  else if(e==='sincronizando'){ b.className='red'; b.textContent='Subiendo…'; }
  else if(n){ b.className='red aviso'; b.textContent=n+' por subir'; }
  else { b.className='red'; b.innerHTML=I('nube')+'<span>Guardado</span>'; b.title='Todo guardado en la base'; } }

/* ---------------- Detalle (lo mismo que va en el reporte) ---------------- */
function tecTd(x){ var t=tecS(x); return t.t?esc(t.t)+(t.src==='manual'?' <small class="ayuda">(a mano)</small>':t.src==='sector'?' <small class="ayuda">(por sector)</small>':''):'<span class="sin-tec">'+SINTEC+'</span>'; }
/* En el celular el técnico va debajo del lote: así la tabla cabe completa */
function tablaSuertes(tipo,d){ var s=suertesDe(tipo,d); if(tipo==='siembra')return '';
  return '<div class="tw"><table class="t"><thead><tr><th scope="col">Lote</th><th scope="col">Variedad</th><th scope="col" class="dk">Técnico</th><th scope="col" class="r">Área (ha)</th></tr></thead><tbody>'+
    s.map(function(x){ return '<tr><td><b class="lt">'+esc(x.lote)+'</b><small class="sub">'+esc(x.hdaCorta||'—')+(x.suerte?' · '+esc(x.suerte):'')+'</small><small class="sub mv">'+tecTd(x)+'</small></td><td>'+esc(x.variedad||'')+(x.fuera?' <small class="ayuda">(no está en el OSA vigente)</small>':'')+'</td><td class="dk">'+tecTd(x)+'</td><td class="r">'+nf(x.area,2)+'</td></tr>'; }).join('')+
    '<tr class="suma"><td>Total · '+s.length+(s.length===1?' suerte':' suertes')+'</td><td></td><td class="dk"></td><td class="r">'+nf(M.areaDe(s),2)+'</td></tr></tbody></table></div>'; }
function rr2(a,b){ return '<div class="rr"><span>'+a+'</span><b>'+b+'</b></div>'; }
/* Ficha: a = dónde va, b = qué se saca, f = por suerte y firma, w = tablas anchas. conX = lleva el botón Cerrar */
function detHTML(r,conX){ var d=r.d, c=calc(r.tipo,d), h, a, b='', f='', w='';
  h='<div class="det tipo-'+r.tipo+'"><div class="det-h"><div class="tit"><h2 class="nom">'+esc(nombreDe(r))+'</h2><span class="chip-t">'+I(r.tipo,'s')+esc(tipoTit(r))+'</span></div>'+
    '<div class="fecha-f"><div class="tx"><small>Fecha de formulación</small><b>'+esc(fdLarga(d.fecha))+'</b></div></div>'+(conX?DB('pm')+BX:'')+'</div>';
  a='<p class="tec-d">'+I('persona')+'<span>Técnico: '+tecHTML(r)+'</span></p>'+parteCaja(r)+ajustesHTML(d);
  if(esMezcla(r.tipo)){
    a+='<h3>Suertes</h3>'+tablaSuertes(r.tipo,d);
    b='<h3>Productos · total a sacar</h3><div class="caja-t">'+I('agua','s')+'<span>'+esc(metodoTxt(d))+' · '+nf(d.agua,0)+' L de agua por ha → '+nf(c.aguaTotal,0)+' L para '+nf(c.area,2)+' ha</span></div>'+
      '<div class="tw"><table class="t"><thead><tr><th scope="col">Producto</th><th scope="col" class="r">Dosis por ha</th><th scope="col" class="r">Total a sacar</th></tr></thead><tbody>'+
      c.productos.map(function(p){ return '<tr><td><b>'+esc(p.n)+'</b>'+(p.acond?'<small class="sub">acondicionador</small>':'')+'</td><td class="r">'+nfx(p.dosis)+' '+esc(p.u)+'</td><td class="r tot"><span class="nb">'+esc(totU(p.total,p.u)).replace(' (','</span> <span class="nb eq">(')+'</span></td></tr>'; }).join('')+
      '<tr class="agua"><td><b>Agua</b></td><td class="r">'+nf(d.agua,0)+' L</td><td class="r tot">'+nf(c.aguaTotal,0)+' L</td></tr></tbody></table></div>';
    if(c.suertes.length>1){ var ps='<h3>Por suerte</h3><div class="tw"><table class="t'+(c.productos.length>2?' apila pl':'')+'"><thead><tr><th>Lote</th><th class="r">ha</th>'+c.productos.map(function(p){ return '<th class="r">'+esc(p.n)+' ('+esc(p.u)+')</th>'; }).join('')+'</tr></thead><tbody>'+
      c.suertes.map(function(s,i){ return '<tr><td><b>'+esc(s.lote)+'</b><small class="sub">'+esc(sectorS(s))+'</small></td><td class="r" data-l="ha">'+nf(s.area,2)+'</td>'+c.productos.map(function(p){ return '<td class="r" data-l="'+esc(p.n)+' ('+esc(p.u)+')">'+nf(p.por[i],1)+'</td>'; }).join('')+'</tr>'; }).join('')+
      '<tr class="suma"><td>Total</td><td class="r" data-l="ha">'+nf(c.area,2)+'</td>'+c.productos.map(function(p){ return '<td class="r" data-l="'+esc(p.n)+' ('+esc(p.u)+')">'+nf(p.total,1)+'</td>'; }).join('')+'</tr></tbody></table></div><p class="ayuda">Los totales por suerte están redondeados; el total general se calcula con el área completa.</p>';
      if(c.productos.length>3)w=ps; else f=ps; }
  } else if(esAbono(r.tipo)){
    a+='<h3>Suertes</h3>'+tablaSuertes(r.tipo,d);
    var caja='<div class="caja-t">'+I(r.tipo,'s')+'<span>'+(d.forma?'Aplicación: ':'Aplicaciones: ')+esc(comoTxt(r))+(c.liq?' · dosis en litros por ha':' · bultos de '+nf(CFG.bulto,0)+' kg')+'</span></div>';
    if(c.liq)b='<h3>'+esc(formaR(d))+' · total a sacar</h3>'+caja+'<div class="tw"><table class="t"><thead><tr><th>Producto</th><th class="r">Litros por ha</th><th class="r">Total litros</th></tr></thead><tbody>'+
      c.productos.map(function(p){ return '<tr><td><b>'+esc(p.n)+'</b></td><td class="r">'+nfx(p.b1)+'</td><td class="r tot">'+nf(p.tot1,0,1)+' L</td></tr>'; }).join('')+'</tbody></table></div>';
    else [['b1','tot1',formaR(d)||'1ra Mecánica']].concat(d.apl2?[['b2','tot2','2da Manual']]:[]).forEach(function(q,n){
      var ps=c.productos.filter(function(p){ return p[q[0]]!=null; });
      b+='<h3>'+q[2]+' · total a sacar</h3>'+(n?'':caja)+'<div class="tw"><table class="t"><thead><tr><th>Producto</th><th class="r">Bultos por ha</th><th class="r">Total bultos</th><th class="r">kg</th></tr></thead><tbody>'+
        ps.map(function(p){ return '<tr><td><b>'+esc(p.n)+'</b><small class="sub">'+esc(gradoTxt(p.g))+'</small></td><td class="r">'+nfx(p[q[0]])+'</td><td class="r tot">'+nf(p[q[1]],0)+'</td><td class="r">'+nf(p[q[1]]*CFG.bulto,0)+'</td></tr>'; }).join('')+
        '<tr class="suma"><td>Total</td><td class="r">'+nf(q[0]==='b1'?c.bh1:c.bh2,0,2)+'</td><td class="r">'+nf(q[0]==='b1'?c.tot1:c.tot2,0)+'</td><td class="r">'+nf((q[0]==='b1'?c.tot1:c.tot2)*CFG.bulto,0)+'</td></tr></tbody></table></div>'; });
    if(!c.liq)b+='<h3>Nutrientes por hectárea (kg/ha)</h3><div class="nut">'+['N','P₂O₅','K₂O','S'].map(function(n,i){ return '<div><b>'+nf(c.nut[i],1)+'</b><small>'+n+'</small></div>'; }).join('')+'</div>'+
      '<details class="ver"><summary>'+I('abono')+'<span><b>Ver nutrientes por producto</b><small>Cuánto aporta cada uno y cómo se calcula</small></span>'+I('sig')+'</summary><div class="tw"><table class="t junta"><thead><tr><th>Producto</th><th class="r">Bultos por ha</th><th class="r">N</th><th class="r">P₂O₅</th><th class="r">K₂O</th><th class="r">S</th></tr></thead><tbody>'+
      c.productos.map(function(p){ return '<tr><td><b>'+esc(p.n)+'</b><small class="sub">'+esc(gradoTxt(p.g))+'</small></td><td class="r">'+nf(p.bh,0,2)+'</td>'+p.g.map(function(x){ return '<td class="r">'+nf(p.bh*CFG.bulto*x/100,1)+'</td>'; }).join('')+'</tr>'; }).join('')+
      '<tr class="suma"><td>Total por ha</td><td class="r">'+nf(c.bh1+c.bh2,0,2)+'</td>'+c.nut.map(function(x){ return '<td class="r">'+nf(x,1)+'</td>'; }).join('')+'</tr></tbody></table></div><p class="ayuda">Nutriente = bultos × '+nf(CFG.bulto,0)+' kg × grado ÷ 100. N = nitrógeno, P₂O₅ = fósforo, K₂O = potasio, S = azufre.</p></details>';
    if(c.suertes.length>1){ var pb='<h3>Por suerte ('+(c.liq?'litros':'bultos')+')</h3><div class="tw"><table class="t'+(c.productos.length>(d.apl2?2:3)?' apila pl':'')+'"><thead><tr><th>Lote</th><th class="r">ha</th>'+c.productos.map(function(p){ return '<th class="r">'+esc(p.n)+'</th>'; }).join('')+'</tr></thead><tbody>'+
      c.suertes.map(function(s,i){ return '<tr><td><b>'+esc(s.lote)+'</b><small class="sub">'+esc(sectorS(s))+'</small></td><td class="r" data-l="ha">'+nf(s.area,2)+'</td>'+c.productos.map(function(p){ var x=p.por[i]; return '<td class="r" data-l="'+esc(p.n)+'">'+(x?(x.t1!=null?nf(x.t1,0,c.liq?1:0):'')+(x.t2!=null?' + '+nf(x.t2,0):''):'—')+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>';
      if(d.apl2&&c.productos.length>3)w=pb; else f=pb; }
  } else { var varios=c.filas.length>1;
    a+='<div class="caja-t">'+I('siembra','s')+'<span>'+esc(comoTxt(r))+' · voluntarios '+nf(c.volunt,0,1)+' %</span></div><h3>'+(varios?'Lotes':'Lote')+'</h3>'+
      c.filas.map(function(x){ return '<div class="tw rs"><div class="rr l1"><span><b class="lt">'+esc(x.suerte)+(x.tablon?' · '+esc(x.tablon):'')+'</b><small class="sub">'+esc(fincaDe(x))+'</small></span><b>'+nf(x.area,2)+' ha</b></div>'+
        rr2('Variedad',esc(x.variedad||'—'))+rr2('Origen de la semilla',esc(x.origen||'—'))+rr2('Distancia entre surcos',nf(x.surco,2)+' m')+rr2('Bandereo',nf(x.bandereo,0)+' m')+
        rr2('Paquetes por ha',nf(x.paqHa,1))+rr2('Paquetes',nf(x.paqSuerte,0))+rr2('Voluntarios ('+nf(c.volunt,0,1)+' %)',nf(x.volunt,0))+'<div class="rr t1"><span>Total</span><b>'+nf(x.total,0)+' paquetes</b></div></div>'; }).join('');
    b='<h3>Paquetes de semilla</h3><div class="tw rs"><div class="gran"><b>'+nf(c.tot.total,0)+'</b><span>paquetes en total<small>para '+nf(c.tot.area,2)+' ha</small></span></div>'+rr2('Paquetes',nf(c.tot.suerte,0))+rr2('Voluntarios ('+nf(c.volunt,0,1)+' %)',nf(c.tot.volunt,0))+'</div>'+
      '<h3>Tratamiento de semilla</h3>'+(c.trat&&!c.trat.falta?'<div class="tw rs"><div class="gran"><b>'+(c.trat.mayor?nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:nf(c.trat.total,0,2)+' '+esc(c.trat.u))+'</b><span>de '+esc(c.trat.n)+'<small>'+(c.trat.mayor?nf(c.trat.total,0,2)+' '+esc(c.trat.u)+' ':'')+'para '+nf(c.tot.total,0)+' paquetes</small></span></div>'+
        rr2('Bombas de 20 L',nf(c.trat.bombas,1))+rr2(esc(c.trat.n)+' por bomba',nf(c.trat.cant,0,2)+' '+esc(c.trat.u))+rr2('Una bomba alcanza para',nf(c.trat.paq,0)+' paquetes')+'</div>':'<p class="ayuda">Sin tratamiento de semilla.</p>');
  }
  if(d.nota)f+='<h3>Observaciones</h3><p class="nota">'+esc(d.nota)+'</p>';
  f+='<div class="firma">'+(d.origen==='excel'?'Tomada del Excel de formulaciones 2026 · área del OSA vigente':'Formuló: <b>'+esc(d.formulo||r.por||'—')+'</b>'+(d.t?' · guardada el '+esc(fechaHora(d.t)):''))+'</div>';
  return h+'<div class="det-c"><div class="da">'+a+'</div><div class="db">'+b+'</div>'+(w?'<div class="dw">'+w+'</div>':'')+'<div class="df">'+f+'</div></div></div>'; }
function parteCaja(r){ var p=parteInfo(r); if(!p)return ''; var hs=r.vista?[]:hermanas(r.d.parte.g), fa=hs.length?faltaArea(hs.map(function(x){ return x.d; })):0;
  return '<div class="parte-c"><b>'+esc(parteTxt(r))+'</b>'+(puede()&&r.id&&!r.vista&&!r.parcial?'<button class="btn" data-d="dividir">'+I('lapiz')+' Editar el área de las partes</button>':'')+(p.donde?'<span>Dónde va: <b>'+esc(p.donde)+'</b></span>':'')+mapasHTML(r)+(p.de>1?'<small>El resto del área lleva otra formulación.</small>':'')+(fa>0&&!r.parcial?'<small class="err">Quedan '+nf(fa,2)+' ha sin formular.</small>':'')+'</div>'; }
function ajustesHTML(d){ if(!ultAjuste(d))return ''; var l=d.ajustes.slice().reverse();
  return '<div class="ajuste"><b>Fórmula ajustada el '+esc(fdc(l[0].f))+'</b><ul>'+l[0].cambios.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>'+
    (l.length>1?'<details><summary>Ajustes anteriores ('+(l.length-1)+')</summary>'+l.slice(1).map(function(a){ return '<p><b>'+esc(fdc(a.f))+':</b> '+esc(a.cambios.join('; '))+'</p>'; }).join('')+'</details>':'')+'</div>'; }
function detalle(id){ var r=regDe(id); if(!r)return; var ed=puede();
  var v=velo(detHTML(r,true)+'<div class="acc acc-det"><div class="env"><button class="btn pri" data-d="enviar">'+I('compartir')+' Compartir o descargar</button></div><div class="mas-d">'+
    (ed?'<button class="btn" data-d="editar">'+I('lapiz')+' Editar</button><button class="btn" data-d="copiar" title="Crea una fórmula nueva igual a esta, con fecha de hoy, para cambiar lo que haga falta">'+I('copiar')+' Repetir fórmula</button><button class="btn" data-d="tec">'+I('persona')+' Técnico</button>':'')+
    (ed&&r.tipo!=='siembra'?'<button class="btn" data-d="dividir" title="Una formulación para una parte del área y otra para el resto">'+I('dividir')+(r.d.parte&&hermanas(r.d.parte.g).length>1?' Editar áreas y mapa':' Dividir por área')+'</button>':'')+
    (ed&&esMezcla(r.tipo)?'<button class="btn" data-d="aplic" title="Cambiar dron, manual o litros de agua">'+I('agua')+' Cambiar aplicación</button>':'')+
    (ed?'<button class="btn mal" data-d="borrar">'+I('borrar')+' Borrar</button>':'')+'</div></div>','ancha ficha tipo-'+r.tipo);
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-d]'); if(!b)return; var a=b.getAttribute('data-d');
    if(a==='enviar'){ menuEnviar([id]); return; }
    v.remove(); if(a==='aplic'){ cambiarAplic(id); return; } if(a==='tec'){ asignarTec(id); return; } if(a==='dividir'){ abrirEditor({id:id,dividir:true}); return; } if(a==='copiar')abrirEditor({copiaDe:id}); if(a==='editar')abrirEditor({id:id}); if(a==='borrar')borrar(id); }); }
function borrar(id){ var r=regDe(id); if(!r)return;
  preguntar('¿Borrar la '+nombreDe(r)+'?','Formulada el '+fdc(r.d.fecha)+'. Se quita del historial.'+(r.d.parte&&hermanas(r.d.parte.g).length>1?' Las otras partes no se borran.':''),'Borrar','Cancelar',function(){
    var copia=clon(r.d); NB.borrarRegistro(id,r.tipo); recalcular(); render();
    toast('Fórmula borrada','Deshacer',function(){ NB.guardarRegistro(id,r.tipo,copia); recalcular(); render(); }); },null,true); }

/* ---------------- Editor paso a paso ---------------- */
var ED=null, edEl=null;
function pasosDe(t){ return t==='siembra'?['Tipo','Suertes','Datos de siembra','Tratamiento','Revisar']:['Tipo','Suertes',t==='abono'?'Aplicaciones':'¿Cómo se aplica?','Productos','Revisar']; }
function dVacio(t){ var d={fecha:hoyISO(),nombre:'',formulo:quien(),nota:'',suertes:[]};
  if(esMezcla(t)){ d.metodo='dron'; d.agua=t==='herbicida'?30:20; d.productos=[]; }
  if(esAbono(t)){ d.apl2=false; d.productos=[]; }
  if(t==='siembra'){ d.filas=[]; d.volunt=CFG.volunt; d.trat=clon(CFG.trat[0]); }
  return d; }
function abrirEditor(o){ o=o||{};
  if(o.borrador){ ED=leer(KB,null); if(!ED){ render(); return; } if(ED.partes)ED.d=ED.partes[ED.pa||0].d; }
  else if(o.id){ var r=regDe(o.id); if(!r)return; ED={id:o.id,tipo:r.tipo,d:o.d?clon(o.d):clon(r.d),d0:clon(r.d),paso:o.d?3:4,orig:JSON.stringify([r.d.productos,r.d.filas,r.d.trat,r.d.agua,r.d.suertes])};
    if(r.d.parte&&hermanas(r.d.parte.g).length>1)cargarPartes(); else if(o.dividir)dividirEd(); if(o.dividir){ ED.paso=1; ED.irPartes=true; } }
  else if(o.copiaDe){ var c=regDe(o.copiaDe); if(!c)return; var d=clon(c.d); d.fecha=hoyISO(); d.nombre=d.nombre?d.nombre+' (copia)':''; d.formulo=quien(); delete d.t; delete d.u; delete d.origen; delete d.lotes; delete d.ajustes; delete d.parte; (d.suertes||[]).forEach(function(s){ if(s.areaT!=null){ s.area=s.areaT; delete s.areaT; } });
    ED={tipo:c.tipo,d:d,paso:1,copia:{nombre:nombreDe(c),fecha:c.d.fecha}}; }
  else ED={tipo:o.tipo||null,d:o.tipo?dVacio(o.tipo):null,paso:0};
  if(!edEl){ edEl=document.createElement('div'); edEl.className='ed'; document.body.appendChild(edEl); enlazarEd(); }
  edEl.hidden=false; fijarFondo(); renderEd(); verPartes(); }
/* Baja hasta las partes: la lista de suertes queda arriba y no las deja ver */
function verPartes(){ if(!ED||!ED.irPartes)return; delete ED.irPartes; var h=edEl.querySelector('#partes-t'); if(!h)return; var t=edEl.querySelector(window.innerWidth<900?'.ed-fecha':'.ed-h'); edEl.scrollTop+=h.getBoundingClientRect().top-edEl.getBoundingClientRect().top-(t?t.offsetHeight:0)-70; }
/* --- Partes en el editor: ED.partes=[{id,d,d0}], ED.pa = la que se está llenando (ED.d apunta a ella) --- */
function acondNuevo(d){ var a=CFG.productos.filter(function(p){ return p.acond&&!p.inactivo; })[0], sug=M.acondPara(CFG,d.agua); return a&&sug!=null?[{n:a.n,dosis:sug,u:a.u||'cc',acond:true,sug:sug}]:[]; }
function activarParte(i){ ED.pa=i; ED.d=ED.partes[i].d; ED.otro=false; ED.act=null; ED.acondPuesto=true; }
function sumaParte(d){ return M.red((d.suertes||[]).reduce(function(x,s){ return x+(M.num(s.area)||0); },0),2); }
function repartido(k,sin){ return M.red(ED.partes.reduce(function(x,p,j){ if(j===sin)return x; var s=p.d.suertes.filter(function(q){ return q.k===k; })[0]; return x+(s&&M.num(s.area)||0); },0),2); }
function parteNueva(d){ var c=clon(d); ['t','u','origen','lotes','ajustes','parte','productos2'].forEach(function(k){ delete c[k]; }); c.nota=''; c.formulo=quien(); if(ED.id)c.fecha=hoyISO();
  c.productos=esMezcla(ED.tipo)?acondNuevo(c):[]; return c; }
function dividirEd(){ var d=ED.d; if(!(d.suertes||[]).length){ toast('Elija primero la suerte'); return; }
  if(d.etapa==='ambas'){ toast('Para dividir, escoja solo preemergencia o solo posemergencia'); return; }
  ED.g=d.parte&&d.parte.g||M.nuevoId(); d.suertes.forEach(function(s){ var a=M.num(s.area)||0; s.areaT=Math.max(M.num(s.areaT)||0,a); });
  var n=parteNueva(d); n.suertes.forEach(function(s){ s.area=null; }); d.suertes.forEach(function(s){ if(!((M.num(s.area)||0)<s.areaT-0.001))s.area=null; }); /* vacías: las escribe él, no salen del dibujo (regla del 23-dic-2026) */
  ED.partes=[{id:ED.id,d:d,d0:ED.d0},{d:n}]; ED.mapa={}; MZ={modo:'pintar',p:2,ant:[]}; activarParte(0); sincPartes(); }
function cargarPartes(){ var hs=hermanas(ED.d.parte.g), pa=0; ED.g=ED.d.parte.g;
  ED.partes=hs.map(function(r,j){ if(r.id===ED.id){ pa=j; return {id:r.id,d:ED.d,d0:ED.d0}; } return {id:r.id,d:clon(r.d),d0:clon(r.d)}; });
  ED.partes.forEach(function(p){ p.d.suertes.forEach(function(s){ if(!ED.d.suertes.some(function(x){ return x.k===s.k; })){ var y=clon(s); y.area=0; ED.d.suertes.push(y); } }); });
  ED.mapa={}; MZ={modo:'pintar',p:2,ant:[]}; hs.forEach(function(r,j){ var mm=r.d.parte.mapa||{}; Object.keys(mm).forEach(function(k){ if(!ED.mapa[k])ED.mapa[k]={u:true,pz:clon(mm[k]).map(function(q){ var i=-1; hs.forEach(function(x,z){ if(x.d.parte.n===q.p)i=z; }); q.p=i+1; return q; })}; }); });
  activarParte(pa); sincPartes(); }
/* Las partes comparten las mismas suertes (con 0 ha donde no aplica) y el nombre */
function sincPartes(){ if(!ED||!ED.partes)return; var ps=ED.partes, base=ED.d.suertes, nuevas={};
  base.forEach(function(s){ if(s.areaT==null){ s.areaT=M.num(s.area)||0; nuevas[s.k]=1; s.area=null; } });
  ps.forEach(function(p,j){ if(p.d!==ED.d){ var viejas=p.d.suertes||[]; p.d.suertes=base.map(function(s){ var x=viejas.filter(function(q){ return q.k===s.k; })[0]; if(x){ x.areaT=s.areaT; return x; } var y=clon(s); y.area=nuevas[s.k]?null:0; return y; });
      p.d.nombre=ED.d.nombre; if(!ED.id)p.d.fecha=ED.d.fecha; }
    p.d.parte=Object.assign(p.d.parte||{donde:''},{g:ED.g,n:j+1,de:ps.length}); p.d.parte.donde=p.d.parte.donde||''; }); }
function limpiaP(d){ var c=clon(d); if(ED&&ED.partes){ c.suertes=(c.suertes||[]).filter(function(s){ return M.num(s.area)>0; }); var m={}, hay=false;
    c.suertes.forEach(function(s){ var x=(ED.mapa||{})[s.k]; if(x&&x.u){ m[s.k]=clon(x.pz); hay=true; } }); if(hay)c.parte.mapa=m; else delete c.parte.mapa; } return c; }
/* Mapa en el editor: ED.mapa[k]={pz,u}; u = ya lo pintaron (si no, solo se escribieron las hectáreas) */
var MZ={modo:'pintar',p:2,ant:[]};
function mapaDe(k){ ED.mapa=ED.mapa||{}; if(ED.mapa[k])return ED.mapa[k]; var g=geoDe(k); if(!g)return null; return ED.mapa[k]={pz:g.r.map(function(a){ return {r:a,p:1}; }),u:false}; }
function guardaMapa(k){ MZ.ant.push([k,JSON.stringify(ED.mapa[k]),ED.partes.map(function(p){ var s=p.d.suertes.filter(function(x){ return x.k===k; })[0]; return s?s.area:0; }),(ED.partes[0].d.suertes.filter(function(x){ return x.k===k; })[0]||{}).areaT]); if(MZ.ant.length>30)MZ.ant.shift(); }
function letraPz(i){ return String.fromCharCode(65+i%26); }
/* Regla de él (23-dic-2026): el mapa solo marca dónde va cada parte. Ninguna hectárea sale del dibujo: o la escribe en la parte, o escribe la de TODOS los tablones y la app las suma. */
function mapaCompleto(k){ var m=ED.mapa&&ED.mapa[k]; return !!m&&m.pz.every(function(q){ return q.a!=null; }); }
function suertesK(k){ return ED.partes.map(function(p){ return p.d.suertes.filter(function(x){ return x.k===k; })[0]; }); }
function sumaMapa(k){ if(!mapaCompleto(k))return; var m=ED.mapa[k], l=suertesK(k), T=M.red(m.pz.reduce(function(x,q){ return x+q.a; },0),2); if(!(T>0))return;
  if(m.u){ l.forEach(function(s,j){ s.area=M.red(m.pz.reduce(function(x,q){ return x+(q.p===j+1?q.a:0); },0),2); }); m.rev=false; } l.forEach(function(s){ s.areaT=T; }); }
function sinPintar(k){ var m=ED.mapa&&ED.mapa[k]; return !!m&&!m.u&&ED.partes.some(function(p,j){ var s=p.d.suertes.filter(function(x){ return x.k===k; })[0]; return j>0&&s&&M.num(s.area)>0; }); }
function areaPedazo(k,i,v){ if(v!=null&&v<0){ toast('Escriba el área del tablón en hectáreas'); return; } guardaMapa(k); ED.mapa[k].pz[i].a=v==null?null:M.red(v,2); sumaMapa(k); }
/* Si lo repartido pasa del total, el total crece al salir del paso (renovaciones): nunca se bloquea */
function ajustarTotales(){ if(!ED.partes)return; ED.d.suertes.forEach(function(s){ var r=repartido(s.k); if(r>(M.num(s.areaT)||0)+0.001){ suertesK(s.k).forEach(function(x){ if(x)x.areaT=r; }); toast('El lote '+s.lote+' queda con '+nf(r,2)+' ha en total'); } }); }
/* Advertencia final: el área formulada no es la del OSA (no impide guardar) */
function avisoOsa(){ var t=ED.tipo, a={}, l=[]; if(t==='siembra')(ED.d.filas||[]).forEach(function(f){ a[f.k]=(a[f.k]||0)+(M.num(f.area)||0); }); else (ED.d.suertes||[]).forEach(function(s){ a[s.k]=ED.partes?M.num(s.areaT)||0:M.num(s.area)||0; });
  Object.keys(a).forEach(function(k){ var o=SUK[k], x=M.red(a[k],2); if(o&&o.area>0&&x>0&&Math.abs(x-o.area)>0.011)l.push('Lote '+o.lote+': usted puso '+nf(x,2)+' ha y '+(o.campo?'el área de campo es ':'el OSA tiene ')+nf(o.area,2)+' ha ('+(x>o.area?'+':'−')+nf(Math.abs(x-o.area),2)+' ha)'); });
  return l.length?'<div class="banda aviso-osa" style="margin:0">'+I('alerta')+'<div><b>El área no coincide con la vigente</b><br>'+l.map(esc).join('<br>')+'<br>Puede guardar así, por ejemplo si es una renovación con área nueva.</div></div>':''; }
function pintarPz(k,i){ var m=ED.mapa[k], q=m&&m.pz[i]; if(!q)return; if(MZ.p>ED.partes.length)MZ.p=ED.partes.length; if(q.p===MZ.p&&m.u)return; guardaMapa(k); q.p=MZ.p; m.u=true; if(mapaCompleto(k))sumaMapa(k); else m.rev=suertesK(k).some(function(z){ return z&&z.area!=null; }); renderEd(); }
function cortar(k,A,B){ var m=ED.mapa[k], out=[], n=0; m.pz.forEach(function(q){ if(!cruza(q.r,A,B)){ out.push(q); return; } var a=medio(q.r,A,B,1), b=medio(q.r,A,B,-1); if(a.length<3||b.length<3||areaPol(a)<0.03||areaPol(b)<0.03){ out.push(q); return; } n++; var qa={r:a,p:q.p}, qb={r:b,p:q.p}; out.push(qa,qb); });
  if(!n){ toast('Trace la línea de lado a lado del pedazo que quiere cortar'); renderEd(); return; } guardaMapa(k); m.pz=out; MZ.modo='pintar'; toast('Pedazo cortado. Ahora toque el que va en la Parte '+MZ.p); renderEd(); }
function mapaEdHTML(s,i){ var m=mapaDe(s.k); if(!m)return '<p class="ayuda" style="margin:0">El lote '+esc(s.lote)+' no tiene un dibujo confiable: escriba las hectáreas de cada parte.</p>'; if(MZ.p>ED.partes.length)MZ.p=ED.partes.length;
  var man=sinPintar(s.k), pz=man?m.pz.map(function(q){ return {r:q.r,p:0,a:q.a}; }):m.pz, cor=MZ.modo==='cortar';
  return '<div class="mapa-e"><b>Mapa del lote '+esc(s.lote)+'</b><div class="mapa-b" role="group" aria-label="Parte que va a marcar">'+ED.partes.map(function(p,j){ return '<button data-e="mzp" data-i="'+(j+1)+'" aria-pressed="'+(!cor&&MZ.p===j+1)+'" style="--pc:'+pcol(j+1)+'"><i></i>Parte '+(j+1)+'</button>'; }).join('')+'<button data-e="mzcor" aria-pressed="'+cor+'" style="--pc:#1c2a20">'+I('dividir')+' Cortar</button></div>'+
    '<p class="ayuda" style="margin:0">'+(cor?'Trace con el dedo una línea <b>de lado a lado</b> del pedazo que quiere cortar.':'Toque los pedazos que van en la <b>Parte '+MZ.p+'</b>. Las hectáreas las escribe usted abajo.')+'</p>'+
    mapaSVG(pz,{sel:true,ar:function(q){ return q.a; },at:'data-mapa="'+esc(s.k)+'"'+(cor?' data-cortar="1"':'')})+
    '<div class="pz-l"><b>Área de cada tablón (opcional)</b>'+pz.map(function(q,z){ return '<label class="parte-h"><span><i style="background:'+(q.p?pcol(q.p):'#8a938c')+'">'+letraPz(z)+'</i>'+(q.p?'Parte '+q.p:'Sin marcar')+'</span><input class="in num" id="pz-'+i+'-'+z+'" inputmode="decimal" data-pza="'+z+'" data-pk="'+esc(s.k)+'" value="'+esc(q.a==null?'':String(q.a).replace('.',','))+'" aria-label="Área del tablón '+letraPz(z)+' en ha"><span>ha</span></label>'; }).join('')+'<p class="ayuda" style="margin:0">Si escribe la de todos, la app suma las hectáreas de cada parte y el total. Si no, déjelas vacías y escriba abajo las de cada parte.</p></div>'+
    (m.u&&mapaCompleto(s.k)&&ED.partes.some(function(p,j){ var g=pz.reduce(function(x,q){ return x+(q.p===j+1?q.a:0); },0); return Math.abs(g-(M.num(p.d.suertes[i].area)||0))>0.011; })?'<p class="err" style="margin:0">Las hectáreas de las partes no son las que escribió en los tablones. Revise antes de guardar.</p>':m.rev?'<p class="err" style="margin:0">Cambió lo marcado en el mapa: revise las hectáreas de cada parte.</p>':'')+
    '<div class="fila-b">'+(MZ.ant.length?'<button class="lnk" data-e="mzdes">Deshacer</button>':'')+(m.u||m.pz.some(function(q){ return q.a!=null; })||m.pz.length!==((geoDe(s.k)||{r:m.pz}).r.length)?'<button class="lnk" data-e="mzini" data-i="'+i+'">Empezar el mapa de nuevo</button>':'')+'</div></div>'; }
/* Trazar la línea de corte con el dedo o el mouse */
function enlazarMapa(){ var T=null, pt=function(ev,sv){ var b=sv.getBoundingClientRect(), v=sv.viewBox.baseVal; return [(ev.clientX-b.left)*v.width/b.width,(ev.clientY-b.top)*v.height/b.height]; };
  edEl.addEventListener('pointerdown',function(ev){ var sv=ev.target.closest&&ev.target.closest('svg[data-cortar]'); if(!sv||!ED)return; ev.preventDefault(); T={sv:sv,a:pt(ev,sv),id:ev.pointerId}; T.b=T.a; try{ sv.setPointerCapture(ev.pointerId); }catch(e){} });
  edEl.addEventListener('pointermove',function(ev){ if(!T||ev.pointerId!==T.id)return; T.b=pt(ev,T.sv); var l=T.sv.querySelector('.corte'); [['x1',T.a[0]],['y1',T.a[1]],['x2',T.b[0]],['y2',T.b[1]],['visibility','visible']].forEach(function(z){ l.setAttribute(z[0],z[1]); }); });
  edEl.addEventListener('pointerup',function(ev){ if(!T||ev.pointerId!==T.id)return; var t=T, k=t.sv.getAttribute('data-mapa'), v=t.sv.viewBox.baseVal, m=ED&&ED.mapa&&ED.mapa[k]; T=null; if(!m)return; var e=encaje(m.pz,v.width,v.height,26); cortar(k,e.inv(t.a),e.inv(t.b)); });
  edEl.addEventListener('pointercancel',function(){ if(T){ T=null; renderEd(); } });
  edEl.addEventListener('click',function(ev){ var g=ev.target.closest&&ev.target.closest('[data-pz]'); if(!g||!ED||!ED.partes||MZ.modo!=='pintar')return; pintarPz(g.closest('svg').getAttribute('data-mapa'),+g.getAttribute('data-pz')); }); }
/* Hectáreas de una parte: solo las que él escribe; lo que falte o sobre se avisa junto al total */
function ponerHa(j,i,v){ var s=ED.partes[j].d.suertes[i], m=ED.mapa&&ED.mapa[s.k]; if(v!=null&&v<0){ toast('Escriba las hectáreas de la parte'); return; } s.area=v==null?null:M.red(v,2); if(m)m.rev=false; }
function ponerTotal(i,v){ if(!(v>0)){ toast('Escriba el área total de la suerte'); return; } ED.partes.forEach(function(p){ p.d.suertes[i].areaT=M.red(v,2); }); }
function quitarParte(j){ var ps=ED.partes, p=ps[j], fin=function(){ if(p.id)(ED.quitadas=ED.quitadas||[]).push(p.id);
    p.d.suertes.forEach(function(s,i){ var x=ps[0].d.suertes[i]; x.area=x.area==null&&s.area==null?null:M.red((M.num(x.area)||0)+(M.num(s.area)||0),2); }); ps.splice(j,1); Object.keys(ED.mapa||{}).forEach(function(k){ ED.mapa[k].pz.forEach(function(q){ if(q.p===j+1)q.p=1; else if(q.p>j+1)q.p--; }); }); MZ.ant=[]; activarParte(0);
    if(ps.length===1){ ED.d.suertes.forEach(function(s){ s.area=s.areaT; delete s.areaT; }); delete ED.d.parte; ED.mapa=null; ED.id=ps[0].id; ED.d0=ps[0].d0; ED.partes=null; }
    renderEd(); };
  if(!p.id){ fin(); return; } preguntar('¿Quitar la Parte '+(j+1)+'?','Esa parte ya estaba guardada. Se borra del historial cuando guarde, y sus hectáreas pasan a la Parte 1.','Quitar','Cancelar',fin,null,true); }
function partesHTML(){ var ps=ED.partes, ss=ps[0].d.suertes, val=function(x){ return esc(x==null?'':String(x).replace('.',',')); };
  return '<h3 id="partes-t">Área dividida en '+ps.length+' partes</h3><div class="elegidas">'+ss.map(function(s,i){ var f=M.red((M.num(s.areaT)||0)-repartido(s.k),2);
      return '<div class="eleg"><span><b>Lote '+esc(s.lote)+' · '+esc(s.hdaCorta||'')+'</b><small>'+(f>0?'<span class="err">Faltan '+nf(f,2)+' ha por repartir</span>':f<0?'<span class="err">Las partes suman '+nf(-f,2)+' ha más. Si sigue así, el total queda en '+nf(repartido(s.k),2)+' ha</span>':'Área total de la suerte, toda repartida')+(SUK[s.k]&&Math.abs(SUK[s.k].area-(M.num(s.areaT)||0))>0.011?' · OSA: '+nf(SUK[s.k].area,2)+' ha':'')+'</small></span><input class="in num" id="pt-'+i+'" inputmode="decimal" data-ptot="'+i+'" value="'+val(s.areaT)+'" aria-label="Área total en ha"><button class="ibt" data-e="squitar" data-i="'+i+'" aria-label="Quitar">'+I('cerrar')+'</button></div>'+mapaEdHTML(s,i); }).join('')+'</div>'+
    ps.map(function(p,j){ return '<div class="parte-e" style="--t:'+pcol(j+1)+'"><div class="parte-t"><b>Parte '+(j+1)+' · '+nf(sumaParte(p.d),2)+' ha</b>'+(j?'<button class="lnk" data-e="parno" data-i="'+j+'">Quitar parte</button>':'')+'</div>'+
      p.d.suertes.map(function(s,i){ return '<label class="parte-h"><span>Lote '+esc(s.lote)+'</span><input class="in num" id="pa-'+j+'-'+i+'" inputmode="decimal" data-pha="'+i+'" data-pj="'+j+'" value="'+val(s.area)+'" placeholder="Escriba" aria-label="Hectáreas del lote '+esc(s.lote)+' en la parte '+(j+1)+'"><span>ha</span></label>'; }).join('')+
      '<label class="fl"><span>¿Dónde va? (opcional)</span><input class="in" id="pd-'+j+'" data-pdonde="'+j+'" value="'+esc(p.d.parte.donde)+'" placeholder="Ej.: tablones 1 a 4, lado del callejón"></label></div>'; }).join('')+
    '<p class="ayuda" style="margin:0">Escriba las hectáreas de cada parte. El mapa solo muestra dónde va cada una. En los pasos siguientes llena los productos de cada una.</p><button class="btn" data-e="parmas">'+I('mas2')+' Agregar otra parte</button>'; }
function partesBar(){ return '<div class="et-tog"><div class="seg seg-et" role="group" aria-label="Parte">'+ED.partes.map(function(p,j){ return '<button data-e="parte" data-i="'+j+'" aria-pressed="'+(ED.pa===j)+'">Parte '+(j+1)+' · '+nf(sumaParte(p.d),2)+' ha</button>'; }).join('')+'</div><p class="ayuda" style="margin:0">Está llenando la <b>Parte '+(ED.pa+1)+'</b>'+(ED.d.parte.donde?' ('+esc(ED.d.parte.donde)+')':'')+'. Cada parte tiene su propia mezcla.</p></div>'; }
function guardarPartes(){ var ids=[], t=ED.tipo, cambios=0; ED.partes.forEach(function(p,j){ var d=limpiaP(p.d); d.productos=(d.productos||[]).filter(function(x){ return String(x.n||'').trim(); });
    var id=p.id||M.nuevoId()+'p'+(j+1); ids.push(id); if(p.id&&p.d0){ conAjuste(p.d0,d,t); if(JSON.stringify(d)===JSON.stringify(p.d0))return; }
    d.t=new Date().toISOString(); d.u=quien(); NB.guardarRegistro(id,t,clon(d)); cambios++; });
  (ED.quitadas||[]).forEach(function(id){ NB.borrarRegistro(id,t); });
  var nom=nombreBase({tipo:t,d:ED.partes[0].d}), n=ids.length, editada=!!ED.id; escribir(KB,null); recalcular(); cerrarEd();
  var v=velo('<div style="text-align:center;display:grid;gap:10px;justify-items:center"><span style="color:var(--ok)">'+I('ok')+'</span><h2>'+n+' partes guardadas</h2><p style="margin:0">'+esc(nom)+'</p><ul class="aj-l" style="text-align:left;margin:0">'+ids.map(function(id){ var r=regDe(id), p=parteInfo(r); return '<li>'+esc(parteTxt(r)+(p.donde?' · '+p.donde:''))+'</li>'; }).join('')+'</ul>'+
    (editada?'<p class="ayuda" style="margin:0">La que ya estaba guardada lleva el aviso «Fórmula ajustada» para que el técnico bote la anterior.</p>':'')+
    '<button class="btn pri ancho" data-s="img">'+I('compartir')+' Compartir o descargar las '+n+' partes</button><button class="btn ancho" data-s="ver">Ver en el historial</button></div>','centro');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-s]'); if(!b)return; v.remove(); if(b.getAttribute('data-s')==='img')menuEnviar(ids); else { U.tab=t; U.q=''; render(); } }); }
function cerrarEd(){ if(edEl){ edEl.hidden=true; edEl.innerHTML=''; } fijarFondo(); ED=null; render(); }
function guardarBorrador(){ if(ED&&ED.d&&!ED.id)escribir(KB,ED); }
function salirEd(){ if(!ED||!ED.d||(ED.paso===0&&!ED.d.nombre)){ escribir(KB,null); cerrarEd(); return; }
  preguntar('¿Salir sin guardar?',ED.id?'Los cambios de esta fórmula se pierden.':'El borrador queda en este equipo para continuarlo después.','Salir sin guardar','Seguir editando',function(){ if(ED.id)escribir(KB,null); else guardarBorrador(); cerrarEd(); }); }
function renderEd(){ sincPartes();
  var t=ED.tipo, d=ED.d, P=pasosDe(t||'herbicida'), h='';
  h+='<div class="ed-h"><div class="ed-top"><button class="hb" data-e="salir" aria-label="Salir">'+I('atras')+' <span class="solo-c">Salir</span></button><h1>'+(ED.id?'Editar':'Nueva')+(t?' · '+TIPOS[t].t.toLowerCase():' formulación')+'</h1>'+DB('pl')+'</div>';
  if(d)h+='<div class="ed-fecha"><span class="tx">Fecha de formulación'+(ED.partes&&ED.id?' (Parte '+(ED.pa+1)+')':'')+'<b>'+esc(fdl(d.fecha))+'</b></span><label class="sr" for="e-fecha">Cambiar fecha</label><input type="date" id="e-fecha" value="'+esc(d.fecha||'')+'" max="'+hoyISO()+'"></div>';
  h+='</div>';
  if(ED.copia)h+='<div class="banda" style="background:var(--herb-claro);border-color:var(--herb)">'+I('copiar')+'<span>Repetición de «'+esc(ED.copia.nombre)+'» (formulada el '+esc(fdc(ED.copia.fecha))+'). La nueva queda con fecha de hoy, '+esc(fdc(hoyISO()))+'.</span></div>';
  h+='<nav class="pasos" aria-label="Pasos">'+P.map(function(n,i){ return '<button data-paso="'+i+'"'+(i===ED.paso?' aria-current="step"':'')+(i<ED.paso?' class="hecho"':'')+(t||i===0?'':' disabled')+'><i></i><span>'+(i+1)+'. '+n+'</span></button>'; }).join('')+'<p>Paso '+(ED.paso+1)+' de '+P.length+' · <b>'+P[ED.paso]+'</b></p></nav>';
  h+='<div class="ed-cuerpo'+(t?' tipo-'+t:'')+'"><section class="paso">'+pasoHTML()+'</section>'+(t&&d?'<aside class="resumen card">'+resumenHTML()+'</aside>':'')+'</div>';
  var ult=ED.paso===P.length-1;
  h+='<div class="ed-acc">'+(ED.paso>0?'<button class="btn" data-e="atras">'+I('atras')+' Atrás</button>':'')+(ult?(puede()?'<button class="btn pri" data-e="guardar">'+I('ok')+' Guardar formulación</button>':''):(t?'<button class="btn pri" data-e="sig">Siguiente'+(ED.partes&&ED.paso===3&&ED.pa<ED.partes.length-1?': Parte '+(ED.pa+2):'')+' '+I('sig')+'</button>':''))+'</div>';
  var y=edEl.scrollTop; pintar(edEl,h); edEl.scrollTop=y; guardarBorrador(); }
/* Al cambiar dosis, bultos o unidad: solo se actualizan totales y resumen, sin redibujar las casillas
   (redibujar todo cerraba el teclado y hacía saltar la pantalla en el celular) */
function renderParcial(){ if(!edEl||!ED)return; var tmp=document.createElement('div'); tmp.innerHTML=pasoHTML();
  var a=edEl.querySelectorAll('.paso .pr'), b=tmp.querySelectorAll('.pr');
  if(!a.length||a.length!==b.length){ renderEd(); return; }
  a.forEach(function(el,i){ var n=b[i]; ['.tot','.ins','.seg'].forEach(function(sel){ var x=el.querySelector(sel), y=n.querySelector(sel);
    if(x&&y){ if(x.innerHTML!==y.innerHTML)x.innerHTML=y.innerHTML; } else if(x)x.remove(); else if(y)el.appendChild(y); }); });
  var nu=edEl.querySelector('.paso .nut'), nn=tmp.querySelector('.nut'); if(nu&&nn)nu.innerHTML=nn.innerHTML;
  var rs=edEl.querySelector('.resumen'); if(rs)rs.innerHTML=resumenHTML(); guardarBorrador(); }
function resumenHTML(){ var t=ED.tipo, d=limpiaP(ED.d), c=calc(t,d), h='<h2>Resumen'+(ED.partes?' · Parte '+(ED.pa+1):'')+'</h2>';
  var rr=function(a,b){ return '<div class="rr"><span>'+a+'</span><b>'+b+'</b></div>'; };
  h+=rr('Formulada',esc(fdc(d.fecha)));
  if(t==='siembra'){ h+=rr('Lotes',(d.filas||[]).length)+rr('Área',nf(c.tot.area,2)+' ha')+rr('Paquetes',nf(c.tot.total,0)); if(c.trat&&!c.trat.falta)h+=rr(esc(c.trat.n),nf(c.trat.total,0,2)+' '+esc(c.trat.u)+(c.trat.mayor?' = '+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:'')); return h; }
  h+=rr('Suertes',(d.suertes||[]).length)+rr('Área',nf(c.area,2)+' ha');
  if(esMezcla(t)){ h+=rr('Agua',(d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' '+nf(d.agua,0)+' L/ha'); c.productos.forEach(function(p){ h+=rr(esc(p.n),esc(totU(p.total,p.u))); }); h+=rr('Agua total',nf(c.aguaTotal,0)+' L'); }
  else { c.productos.forEach(function(p){ h+=rr(esc(p.n),cantAb(d,p.total)); }); if(t==='refuerzo')h+=rr('Aplicación',esc(formaR(d)||'Sin escoger')); if(!c.liq)h+=rr('N · P₂O₅ · K₂O · S (kg/ha)',c.nut.map(function(x){ return nf(x,0); }).join(' · ')); }
  return h; }
function pasoHTML(){ return (ED.partes&&(ED.paso===0||ED.paso===2||ED.paso===3)?partesBar():'')+pasoHTML0(); }
function pasoHTML0(){ var t=ED.tipo, d=ED.d, p=ED.paso;
  if(p===0){ var h='<h2>¿Qué va a formular?</h2><div class="ops tres">'+Object.keys(TIPOS).map(function(k){ return '<button class="op tipo tipo-'+k+'" data-tipo="'+k+'" aria-pressed="'+(t===k)+'"'+(ED.id&&t!==k?' disabled':'')+'><i class="ico">'+I(k)+'</i><span><b>'+TIPOS[k].t+'</b><small>'+TIPOS[k].ayuda+'</small></span></button>'; }).join('')+'</div>';
    if(t)h+='<label class="fl"><span>Nombre de la fórmula</span><input class="in" id="e-nombre" value="'+esc(d.nombre)+'" placeholder="'+(t==='siembra'?'Ej.: Siembra Lucerna 607':'Ej.: Fórmula 247, 264 y 265')+'"><span class="ayuda">Si lo deja vacío se pone solo con los lotes: «'+esc(nombreDe({tipo:t,d:Object.assign({},d,{nombre:''})}))+'».</span></label>'+
      '<label class="fl"><span>Formuló</span><input class="in" id="e-formulo" value="'+esc(d.formulo)+'"></label>'+
      '<label class="fl"><span>Observaciones (opcional)</span><textarea class="in" id="e-nota" placeholder="'+(t==='herbicida'?'Ej.: malezas de hoja ancha, altura 20 cm':'Ej.: aplicar temprano en la mañana')+'">'+esc(d.nota||'')+'</textarea></label>';
    return h; }
  if(p===1)return selectorHTML();
  if(p===2&&esMezcla(t))return metodoHTML();
  if(p===2&&t==='refuerzo')return '<h2>¿Cómo se va a aplicar?</h2><div class="ops">'+FORMAS_R.map(function(f){ return '<button class="op" data-forma="'+f[0]+'" aria-pressed="'+(d.forma===f[0])+'"><b>'+f[1]+'</b><small>'+f[2]+'</small></button>'; }).join('')+'</div>';
  if(p===2&&esAbono(t))return '<h2>Aplicaciones</h2><p class="ayuda" style="margin:0">Bultos de '+nf(CFG.bulto,0)+' kg por hectárea.</p><label class="sw"><input type="checkbox" checked disabled> 1ra Mecánica</label><label class="sw"><input type="checkbox" id="e-apl2"'+(d.apl2?' checked':'')+'> 2da Manual</label>';
  if(p===2&&t==='siembra')return siembraHTML();
  if(p===3&&t==='siembra')return tratHTML();
  if(p===3)return productosHTML();
  if(p===4&&ED.partes){ var fp=faltantes(), fr=faltaArea(ED.partes.map(function(x){ return x.d; }));
    return '<h2>Revisar · '+ED.partes.length+' partes</h2><button class="btn" data-e="verpartes">'+I('lapiz')+' Editar el área de las partes</button>'+(fp.length?'<div class="banda" style="margin:0">'+I('alerta')+'<div>'+fp.map(esc).join('<br>')+'</div></div>':'<p class="ayuda" style="margin:0">Se guardan '+ED.partes.length+' fórmulas unidas, una por parte.</p>')+
      (fr>0&&!ED.partes.some(function(x){ return x.d.suertes.some(function(q){ return q.area==null; }); })?'<div class="banda" style="margin:0">'+I('alerta')+'<div>Quedan '+nf(fr,2)+' ha sin formular. Puede guardar así, o volver al paso Suertes para repartirlas.</div></div>':'')+avisoOsa()+
      ED.partes.map(function(x){ return '<div class="card">'+detHTML({vista:true,tipo:t,d:limpiaP(x.d)})+'</div>'; }).join(''); }
  if(p===4&&t==='herbicida'&&d.etapa==='ambas'){ var fa=faltantes(), ds=dividirAmbas(d);
    return '<h2>Revisar · dos fórmulas</h2>'+(fa.length?'<div class="banda" style="margin:0">'+I('alerta')+'<div>'+fa.map(esc).join('<br>')+'</div></div>':'<p class="ayuda" style="margin:0">Se guardan dos fórmulas: preemergencia y posemergencia, con las mismas suertes.</p>')+avisoOsa()+
      ds.map(function(x){ return '<div class="card">'+detHTML({tipo:t,d:x})+'</div>'; }).join(''); }
  if(p===4){ var falt=faltantes(), r={id:ED.id,tipo:t,d:d};
    return '<h2>Revisar</h2>'+(falt.length?'<div class="banda" style="margin:0">'+I('alerta')+'<div>'+falt.map(esc).join('<br>')+'</div></div>':'<p class="ayuda" style="margin:0">Así queda la recomendación (y así sale en la imagen y el PDF).</p>')+avisoOsa()+'<div class="card">'+detHTML(r)+'</div>'; }
  return ''; }
function faltantes(){ if(!ED.partes)return faltantes0(); if(!(ED.d.suertes||[]).length)return ['Elija al menos una suerte'];
  var act=ED.d, f=[]; ED.partes.forEach(function(p,j){ ED.d=p.d; var va=p.d.suertes.filter(function(s){ return s.area==null; }).map(function(s){ return String(s.lote); }); if(va.length)f.push('Parte '+(j+1)+': escriba las hectáreas de'+(va.length>1?' los lotes ':'l lote ')+y_(va)+(p.d.suertes.length>1?' (0 si no va en esta parte)':'')+' (paso Suertes)'); else if(!(sumaParte(p.d)>0))f.push('Parte '+(j+1)+': escriba sus hectáreas (paso Suertes)'); if((p.d.productos||[]).some(function(x){ return String(x.n||'').trim(); })&&!p.d.productos.some(function(x){ return !x.acond&&String(x.n||'').trim(); }))f.push('Parte '+(j+1)+': solo tiene el acondicionador, agregue los productos'); faltantes0().forEach(function(x){ f.push('Parte '+(j+1)+': '+x.charAt(0).toLowerCase()+x.slice(1)); }); }); ED.d=act; return f; }
function faltantes0(){ var t=ED.tipo, d=ED.d, f=[];
  if(!d.fecha)f.push('Falta la fecha de formulación');
  if(t==='siembra'){ if(!(d.filas||[]).length)f.push('Elija al menos un lote para sembrar'); (d.filas||[]).forEach(function(x){ if(!(M.num(x.area)>0))f.push('Falta el área del lote '+x.suerte); }); return f; }
  if(!(d.suertes||[]).length)f.push('Elija al menos una suerte');
  if(!ED.partes)(d.suertes||[]).forEach(function(s){ if(!(M.num(s.area)>0))f.push('Falta el área de la suerte '+s.lote); });
  var ps=(d.productos||[]).filter(function(x){ return String(x.n||'').trim(); }); if(!ps.length)f.push('Agregue al menos un producto');
  ps.forEach(function(x){ if(esMezcla(t)&&!(M.num(x.dosis)>0))f.push('Falta la dosis de '+x.n); if(esAbono(t)&&!(M.num(x.b1)>=0)&&!(d.apl2&&M.num(x.b2)>=0))f.push('Faltan los '+(M.esLiquida(d)?'litros':'bultos')+' de '+x.n); });
  if(t==='refuerzo'&&!d.forma)f.unshift('Escoja cómo se va a aplicar el refuerzo');
  if(esMezcla(t)&&!(M.num(d.agua)>0))f.push('Falta el agua por hectárea');
  if(t==='herbicida'&&!ED.id&&!d.etapa)f.unshift('Escoja si es preemergencia, posemergencia o ambas');
  if(t==='herbicida'&&d.etapa==='ambas'){ var otra=(ED.act||'pre')==='pre'?'posemergencia':'preemergencia', p2=(d.productos2||[]).filter(function(x){ return String(x.n||'').trim(); });
    if(!p2.length)f.push('Agregue al menos un producto de la '+otra); p2.forEach(function(x){ if(!(M.num(x.dosis)>0))f.push('Falta la dosis de '+x.n+' ('+otra+')'); }); }
  return f; }

/* «14,08 ha (campo) · OSA 14,27 ha» cuando el Inventario tiene un área de campo */
function areaLoteTxt(o){ return nf(o.area,2)+' ha'+(o.campo?' (campo)'+(o.areaOsa!=null?' · OSA '+nf(o.areaOsa,2)+' ha':''):''); }
/* Paso 2: suertes del OSA */
var SQ={q:'',hda:''};
function selectorHTML(){ var d=ED.d, t=ED.tipo, elegidas=t==='siembra'?selSiembra():d.suertes, ks={}; elegidas.forEach(function(s){ ks[s.k]=1; });
  var hdas={}; SU.forEach(function(s){ hdas[s.hdaCorta]=(hdas[s.hdaCorta]||0)+1; });
  var q=M.norm(SQ.q), l=SU.filter(function(s){ return (!SQ.hda||s.hdaCorta===SQ.hda)&&(!q||M.norm([s.lote,s.suerte,s.hdaCorta,s.variedad].join(' ')).indexOf(q)>=0); });
  var h='<h2>¿A qué suertes va?</h2><div class="sel-s">';
  if(!SU.length)h+='<div class="banda" style="margin:0">'+I('alerta')+' Todavía no hay un OSA cargado en este equipo (se carga desde la app Inventario). Puede escribir las suertes a mano.</div>';
  else h+='<p class="ayuda" style="margin:0">OSA vigente'+(E.osa.fecha?' del '+esc(fdc(M.isoDe(E.osa.fecha))):'')+' · '+nf(SU.length,0)+' suertes de Zona Norte</p>'+
    '<div class="fila-b"><label class="campo-q" style="flex:1 1 220px">'+I('lupa')+'<input id="s-q" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Buscar lote o suerte" value="'+esc(SQ.q)+'"></label>'+
    '<select class="sel" id="s-hda"><option value="">Todas las haciendas</option>'+Object.keys(hdas).sort().map(function(x){ return '<option'+(SQ.hda===x?' selected':'')+'>'+esc(x)+'</option>'; }).join('')+'</select></div>'+
    (SQ.hda?'<button class="lnk" data-e="todashda">Marcar todas las de '+esc(SQ.hda)+' ('+l.length+')</button>':'')+
    '<div class="lst">'+(l.length?l.slice(0,300).map(function(s){ var on=!!ks[s.k]; return '<label class="s'+(on?' on':'')+'"><input type="checkbox" data-sk="'+esc(s.k)+'"'+(on?' checked':'')+'><span><b>Lote '+esc(s.lote)+'</b><small>'+(s.suerte?'Suerte '+esc(s.suerte)+' · ':'')+esc(s.hdaCorta)+' · '+areaLoteTxt(s)+' · '+esc(s.variedad||'')+'</small></span></label>'; }).join('')+(l.length>300?'<p class="ayuda" style="padding:8px">Hay '+l.length+' suertes: busque para ver menos.</p>':''):'<p class="ayuda" style="padding:12px">Ninguna suerte con «'+esc(SQ.q)+'».</p>')+'</div>';
  h+='<div class="suma-s"><span>'+elegidas.length+(elegidas.length===1?' suerte':' suertes')+' · '+nf(ED.partes?elegidas.reduce(function(x,s){ return x+(M.num(s.areaT)||0); },0):M.areaDe(elegidas),2)+' ha</span></div>';
  if(ED.partes)h+=partesHTML();
  else if(t!=='siembra'&&elegidas.length)h+='<div class="elegidas">'+elegidas.map(function(s,i){ var o=SUK[s.k];
    return '<div class="eleg"><span><b>Lote '+esc(s.lote)+' · '+esc(s.hdaCorta||'')+'</b><small>'+(o&&Math.abs(o.area-M.num(s.area))>0.001?(o.campo?'Vigente: '+areaLoteTxt(o):'OSA: '+nf(o.area,2)+' ha')+' · <button class="lnk" data-e="areaosa" data-i="'+i+'">Usar la '+(o.campo?'de campo':'del OSA')+'</button>':(s.fuera?'No está en el OSA vigente':o&&o.campo?areaLoteTxt(o):'Área a aplicar'))+'</small></span><input class="in num" inputmode="decimal" data-sarea="'+i+'" value="'+esc(s.area==null?'':String(s.area).replace('.',','))+'" aria-label="Área a aplicar en ha"><button class="ibt" data-e="squitar" data-i="'+i+'" aria-label="Quitar">'+I('cerrar')+'</button></div>'; }).join('')+'</div><button class="btn" data-e="dividir">'+I('dividir')+' Dividir por área (una mezcla para cada parte)</button>';
  h+='<button class="btn" data-e="amano">'+I('mas2')+' Escribir una suerte a mano</button></div>';
  return h; }
function selSiembra(){ var v={}, out=[]; (ED.d.filas||[]).forEach(function(f){ if(!v[f.k]){ v[f.k]=1; out.push({k:f.k,lote:f.suerte,hdaCorta:fincaDe(f),area:f.area}); } }); return out; }
function sDe(o){ return {k:o.k,hda:o.hda,hdaCorta:o.hdaCorta,lote:o.lote,suerte:o.suerte,variedad:o.variedad,area:o.area}; }
function filaDe(s){ var u=(ED.d.filas||[]).slice(-1)[0]; return {k:s.k,finca:s.hdaCorta,suerte:s.lote,tablon:'',area:s.area,variedad:s.variedad||'',origen:u?u.origen:'',surco:u?u.surco:1.65,bandereo:u?u.bandereo:10}; }
function marcar(k,si){ var d=ED.d, o=SUK[k]; if(!o)return;
  if(ED.tipo==='siembra'){ d.filas=d.filas||[]; if(si){ if(!d.filas.some(function(f){return f.k===k;}))d.filas.push(filaDe(o)); } else d.filas=d.filas.filter(function(f){ return f.k!==k; }); return; }
  if(si){ if(!d.suertes.some(function(s){return s.k===k;}))d.suertes.push(sDe(o)); } else d.suertes=d.suertes.filter(function(s){ return s.k!==k; }); }
function aMano(){ var v=velo(cab('Suerte escrita a mano','Para una suerte que no está en el OSA vigente')+
  '<label class="fl"><span>Hacienda</span><input class="in" id="m-h"></label><label class="fl"><span>Lote</span><input class="in" id="m-l"></label><label class="fl"><span>Área (ha)</span><input class="in num" id="m-a" inputmode="decimal"></label><label class="fl"><span>Variedad (opcional)</span><input class="in" id="m-v"></label>'+
  '<p class="err" id="m-e"></p><div class="fila-b" style="justify-content:flex-end"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" id="m-ok">Agregar</button></div>','centro');
  v.querySelector('#m-ok').onclick=function(){ var g=function(i){ return v.querySelector('#'+i).value.trim(); }, a=M.num(g('m-a'));
    if(!g('m-l')||!(a>0)){ v.querySelector('#m-e').textContent='Escriba el lote y un área mayor que 0.'; return; }
    var s={k:'man-'+M.nuevoId(),hda:g('m-h'),hdaCorta:g('m-h'),lote:M.nlote(g('m-l')),area:M.red(a,2),variedad:g('m-v'),manual:true};
    if(ED.tipo==='siembra')ED.d.filas.push(filaDe(s)); else ED.d.suertes.push(s); v.remove(); renderEd(); }; }

/* Paso 3 herbicida y bioestimulación: método y agua (la etapa solo en herbicida) */
function metodoHTML(){ var d=ED.d, c=calc('herbicida',d), otro=!esForma(ED.tipo,d.metodo,d.agua);
  var op=function(m,a,tit,sub){ var on=!otro&&d.metodo===m&&d.agua==a; return '<button class="op" data-met="'+m+'" data-agua="'+a+'" aria-pressed="'+on+'"><b>'+tit+'</b><small>'+sub+'</small></button>'; };
  var opE=function(e,tit,sub){ return '<button class="op op-et" data-et="'+e+'" aria-pressed="'+(d.etapa===e)+'"><b>'+tit+'</b><small>'+sub+'</small></button>'; };
  var h=ED.tipo!=='herbicida'?'':'<h2>¿Preemergencia o posemergencia?</h2><div class="ops">'+opE('pre','Preemergencia','Antes de que nazcan las malezas')+opE('pos','Posemergencia','Sobre malezas ya nacidas')+
    (ED.id||ED.partes?'':opE('ambas','Ambas','Las dos para las mismas suertes: se llenan los productos de cada una y quedan como dos fórmulas'))+'</div>'+
    (ED.id&&!d.etapa?'<p class="ayuda" style="margin:0">Esta fórmula no tiene la etapa indicada (viene del Excel). Puede dejarla así o escogerla.</p>':'');
  h+='<h2>¿Cómo se va a aplicar?</h2><div class="ops">'+formas(ED.tipo).map(function(x){ return op(x[0],x[1],x[2],x[3]); }).join('')+
    '<button class="op" data-met="otro" aria-pressed="'+otro+'"><b>Otro volumen</b><small>'+otroTxt(ED.tipo)+'</small></button></div>';
  if(otro||ED.otro)h+='<div class="fila-b"><div class="seg" role="group" aria-label="Método">'+metodosDe(ED.tipo,d.metodo).map(function(m){ return '<button data-met2="'+m[0]+'" aria-pressed="'+(d.metodo===m[0])+'">'+m[1]+'</button>'; }).join('')+'</div>'+
    '<label class="fl" style="flex:0 0 200px"><span>Litros de agua por ha</span><input class="in num" id="e-agua" inputmode="decimal" value="'+esc(d.agua==null?'':d.agua)+'"></label></div>';
  h+='<div class="caja-t">'+esc(metodoTxt(d))+' · '+nf(d.agua,0)+' L/ha → '+nf(c.aguaTotal,0)+' L de agua para '+nf(c.area,2)+' ha</div><p class="ayuda" style="margin:0">El acondicionador de agua (Trionex) se ajusta solo a este volumen: '+tablaAcond(ED.tipo)+'.</p>';
  return h; }
function ponerAgua(m,a){ var d=ED.d, antes=M.acondPara(CFG,d.agua); d.metodo=m; d.agua=a; var sug=M.acondPara(CFG,a);
  (d.productos||[]).concat(d.productos2||[]).forEach(function(p){ if(!p.acond||sug==null)return;
    if(p.dosis==null||M.num(p.dosis)===antes||M.num(p.dosis)===M.num(p.sug)){ p.dosis=sug; p.sug=sug; }
    else { var pp=p; toast('Cambió el agua a '+nf(a,0)+' L/ha. ¿Poner '+pp.n+' en '+nf(sug,0)+' cc/ha?','Sí, cambiar',function(){ pp.dosis=sug; pp.sug=sug; renderEd(); }); } }); }

/* Paso 4: productos */
function productosHTML(){ var h=productosHTML0(), d=ED.d; if(ED.tipo!=='herbicida'||d.etapa!=='ambas')return h; var act=ED.act||'pre', n=function(l){ return (l||[]).filter(function(p){ return String(p.n||'').trim(); }).length; };
  var cuenta={}; cuenta[act]=n(d.productos); cuenta[act==='pre'?'pos':'pre']=n(d.productos2);
  return '<div class="et-tog"><div class="seg seg-et" role="group" aria-label="Etapa">'+['pre','pos'].map(function(e){ return '<button data-e="etact" data-v="'+e+'" aria-pressed="'+(act===e)+'">'+ETAPAS[e]+' · '+cuenta[e]+'</button>'; }).join('')+'</div>'+
    '<p class="ayuda" style="margin:0">Está llenando los productos de la <b>'+ETAPAS[act].toLowerCase()+'</b>. Toque la otra para llenar la suya. Se guardan como dos fórmulas con las mismas suertes y la misma agua.</p></div>'+h; }
function productosHTML0(){ var t=ED.tipo, d=ED.d, c=calc(t,d);
  if(esMezcla(t)){ if(!ED.acondPuesto&&!(d.productos||[]).some(function(p){return p.acond;})){ var a=CFG.productos.filter(function(p){ return p.acond&&!p.inactivo; })[0], sug=M.acondPara(CFG,d.agua);
      if(a&&sug!=null)d.productos.push({n:a.n,dosis:sug,u:a.u||'cc',acond:true,sug:sug}); } ED.acondPuesto=true; c=calc(t,d);
    if(!d.productos.length)d.productos.push({n:'',dosis:null,u:'L'});
    return '<h2>Productos y dosis por hectárea</h2><div class="caja-t">'+esc(metodoTxt(d))+' · '+nf(d.agua,0)+' L de agua por ha · '+nf(c.area,2)+' ha</div><div class="prods">'+d.productos.map(function(p,i){ var cp=c.productos.filter(function(x){ return x.n===p.n; })[0];
      return '<div class="pr"><div class="cmp cmp-p"><small>Producto</small><input class="in pn" autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" aria-expanded="false" data-pn="'+i+'" value="'+esc(p.n)+'" placeholder="Producto" aria-label="Producto"></div><label class="cmp"><small>Dosis por ha</small><input class="in num" inputmode="decimal" data-pd="'+i+'" value="'+esc(p.dosis==null?'':String(p.dosis).replace('.',','))+'" placeholder="0" aria-label="Dosis por ha"></label>'+
        '<div class="cmp cmp-u"><small>Unidad</small><div class="seg" role="group" aria-label="Unidad">'+M.UNIDADES.map(function(u){ return '<button data-pu="'+i+'" data-u="'+u+'" aria-pressed="'+(p.u===u)+'">'+u+'</button>'; }).join('')+'</div></div>'+
        '<div class="tot">'+(cp&&cp.total!=null?esc(totU(cp.total,p.u)):'—')+'<small>total a sacar</small></div><button class="ibt" data-e="pquitar" data-i="'+i+'" aria-label="Quitar producto">'+I('cerrar')+'</button>'+
        (p.acond?'<div class="ins">'+(p.sug!=null&&M.num(p.dosis)!==M.num(p.sug)?'<span class="badge paja">Cambiado a mano · sugerido '+nf(p.sug,0)+' cc</span><button class="lnk" data-e="usarsug" data-i="'+i+'">Usar sugerido</button>':'<span class="badge">Acondicionador sugerido para '+esc(d.metodo==='dron'?'Dron':d.metodo==='tractor'?'Tractor':'Manual')+' '+nf(d.agua,0)+' L</span>')+'</div>':'')+'</div>'; }).join('')+'</div>'+
      '<button class="btn sec ancho" data-e="pmas">'+I('mas2')+' Agregar producto</button>'; }
  if(!d.productos.length)d.productos.push({n:'',g:[0,0,0,0],b1:null,b2:null});
  var liq=c.liq, fr=formaR(d), l1=liq?'Litros por ha':fr?'Bultos por ha':'1ra Mecánica';
  var fila=function(p,i){ var cp=c.productos.filter(function(x){ return x.n===p.n; })[0], cat=prodCat(t,p.n), dif=!liq&&cat&&cat.g&&gradoTxt(cat.g)!==gradoTxt(p.g);
    return '<div class="pr pra"><div class="cmp cmp-p"><small>Producto</small><input class="in pn" autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" aria-expanded="false" data-pn="'+i+'" value="'+esc(p.n)+'" placeholder="Producto" aria-label="Producto"></div>'+
      (liq?'<span class="cmp-g"></span>':'<div class="cmp cmp-g"><small>Grado N-P-K-S</small><button class="grado" data-e="grado" data-i="'+i+'" title="Grado N-P₂O₅-K₂O-S">'+esc(gradoTxt(p.g))+' ✎</button></div>')+
      '<label class="cmp"><small>'+l1+'</small><input class="in num" inputmode="decimal" data-pb1="'+i+'" value="'+esc(p.b1==null?'':String(p.b1).replace('.',','))+'" placeholder="0" aria-label="'+(fr?l1:'Bultos por ha 1ra Mecánica')+'"></label>'+
      (d.apl2?'<label class="cmp cmp-2"><small>2da Manual</small><input class="in num" inputmode="decimal" data-pb2="'+i+'" value="'+esc(p.b2==null?'':String(p.b2).replace('.',','))+'" placeholder="0" aria-label="Bultos por ha 2da Manual"></label>':'<span class="cmp-2"></span>')+
      '<div class="tot"><span class="tl">Total a sacar:</span> '+(cp?cantAb(d,cp.total):'—')+(cp&&d.apl2?'<small>1ra '+(cp.tot1?nf(cp.tot1,0):'0')+' · 2da '+(cp.tot2?nf(cp.tot2,0):'0')+'</small>':'')+'</div><button class="ibt" data-e="pquitar" data-i="'+i+'" aria-label="Quitar producto">'+I('cerrar')+'</button>'+
      (dif?'<div class="ins"><span class="badge paja">Grado cambiado: '+esc(gradoTxt(p.g))+' (catálogo '+esc(gradoTxt(cat.g))+')</span></div>':'')+'</div>'; };
  return '<h2>Productos · '+(liq?'litros':'bultos')+' por hectárea</h2>'+(fr?'':'<p class="ayuda" style="margin:0">Columnas: producto · grado · bultos/ha 1ra Mecánica'+(d.apl2?' · bultos/ha 2da Manual':'')+' · total.</p>')+'<div class="apl"><h3>'+(fr||(d.apl2?'1ra Mecánica y 2da Manual':'1ra Mecánica'))+'</h3><div class="prods">'+d.productos.map(fila).join('')+'</div></div>'+
    '<button class="btn sec ancho" data-e="pmas">'+I('mas2')+' Agregar producto</button>'+
    (liq?'':'<div class="nut">'+['N','P₂O₅','K₂O','S'].map(function(n,i){ return '<div><b>'+nf(c.nut[i],1)+'</b><small>'+n+' kg/ha</small></div>'; }).join('')+'</div>'); }
/* Cambiar de granulado a líquido borra las dosis: el mismo número no vale en bultos y en litros */
function ponerForma(f){ var d=ED.d, antes=M.esLiquida(d), ps=d.productos||[], hay=function(k){ return ps.some(function(p){ return p[k]!=null; }); };
  d.forma=f; var cambia=antes!==M.esLiquida(d)&&hay('b1'), seg=d.apl2&&hay('b2'); if(cambia)ps.forEach(function(p){ p.b1=null; });
  if(d.apl2){ d.apl2=false; ps.forEach(function(p){ p.b2=null; }); }
  renderEd(); if(cambia)toast('Escriba de nuevo las dosis: ahora van en '+(M.esLiquida(d)?'litros':'bultos')+' por ha'); else if(seg)toast('Se quitó la 2da Manual: haga otro refuerzo para esa aplicación'); }
/* Lista de productos propia (24-dic-2026): la del navegador (datalist) en el iPhone solo muestra 3 sugerencias sobre el teclado y no se despliega.
   Va flotando debajo de la casilla, así no mueve la pantalla ni redibuja la casilla mientras se escribe. */
function ponerProd(k,val){ var d=ED.d, p=d.productos[k]; if(!p)return; var cat=prodCat(ED.tipo,val); p.n=cat?cat.n:String(val||'').trim();
  if(esMezcla(ED.tipo)){ if(cat){ p.u=cat.u||p.u; p.acond=!!cat.acond; if(cat.acond){ p.sug=M.acondPara(CFG,d.agua); if(p.dosis==null)p.dosis=p.sug; } } renderEd(); }
  else { p.g=cat&&cat.g?cat.g.slice():[0,0,0,0]; renderEd(); if(p.n&&!M.esLiquida(d))confirmarGrado(k,cat?true:false); } }
function prodsLista(){ var t=ED.tipo; return CFG.productos.filter(function(p){ return (p.t===(LETRA[t]||'h')||(p.acond&&esMezcla(t)))&&!p.inactivo; }).map(function(p){ return p.n; }); }
function cerrarLista(){ if(!edEl)return; [].forEach.call(edEl.querySelectorAll('.lp'),function(l){ l.remove(); }); [].forEach.call(edEl.querySelectorAll('.pn[aria-expanded="true"]'),function(x){ x.setAttribute('aria-expanded','false'); }); }
function abrirLista(x,filtrar){ cerrarLista(); if(x.dataset.mano)return; var q=filtrar?M.norm(x.value.trim()):'', l=prodsLista().filter(function(n){ return !q||M.norm(n).indexOf(q)>=0; }), v=document.createElement('div');
  v.className='lp'; v.setAttribute('role','listbox'); v.setAttribute('aria-label','Lista de productos');
  v.innerHTML=(l.length?'':'<p>No está en la lista</p>')+l.map(function(n){ return '<button type="button" role="option" tabindex="-1" data-lp="'+esc(n)+'"'+(M.norm(n)===M.norm(x.value.trim())?' aria-selected="true"':'')+'>'+esc(n)+'</button>'; }).join('')+'<button type="button" role="option" tabindex="-1" class="otro" data-lp="'+OTRO_P+'">'+OTRO_P+'</button>';
  v.style.top=(x.offsetTop+x.offsetHeight+4)+'px'; v.style.left=x.offsetLeft+'px'; v.style.width=x.offsetWidth+'px'; x.parentNode.appendChild(v); x.setAttribute('aria-expanded','true'); }
function elegirLista(x,n){ cerrarLista(); if(n===OTRO_P){ x.dataset.mano='1'; x.placeholder='Escriba el producto'; x.focus(); return; }
  var k=+x.getAttribute('data-pn'); x.removeAttribute('data-pn'); x.blur(); ponerProd(k,n); }
function enlazarLista(){ var casilla=function(v){ return v.parentNode.querySelector('.pn'); };
  edEl.addEventListener('focusin',function(ev){ var x=ev.target; if(x.hasAttribute&&x.hasAttribute('data-pn')){ if(x.getAttribute('aria-expanded')!=='true')abrirLista(x); } else if(!(x.closest&&x.closest('.lp')))cerrarLista(); });
  edEl.addEventListener('focusout',function(ev){ var x=ev.target; if(!x.hasAttribute||!x.hasAttribute('data-pn'))return; setTimeout(function(){ if(!x.isConnected||document.activeElement===x)return; cerrarLista(); if(x.dataset.mano){ delete x.dataset.mano; x.placeholder='Producto'; } },200); });
  edEl.addEventListener('mousedown',function(ev){ if(ev.target.closest&&ev.target.closest('.lp'))ev.preventDefault(); });
  edEl.addEventListener('click',function(ev){ var t=ev.target, b=t.closest&&t.closest('[data-lp]'); if(b){ ev.stopImmediatePropagation(); elegirLista(casilla(b.parentNode),b.getAttribute('data-lp')); return; }
    if(t.hasAttribute&&t.hasAttribute('data-pn')&&t.getAttribute('aria-expanded')!=='true')abrirLista(t); });
  edEl.addEventListener('keydown',function(ev){ var x=ev.target; if(!x.hasAttribute||!x.hasAttribute('data-pn'))return; var v=x.parentNode.querySelector('.lp'); if(!v)return;
    var bs=[].slice.call(v.querySelectorAll('[data-lp]')), i=bs.findIndex(function(b){ return b.classList.contains('act'); });
    if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ ev.preventDefault(); if(i>=0)bs[i].classList.remove('act'); i=i<0?(ev.key==='ArrowDown'?0:bs.length-1):(i+(ev.key==='ArrowDown'?1:-1)+bs.length)%bs.length; bs[i].classList.add('act'); bs[i].scrollIntoView({block:'nearest'}); }
    else if(ev.key==='Enter'&&i>=0){ ev.preventDefault(); ev.stopImmediatePropagation(); elegirLista(x,bs[i].getAttribute('data-lp')); }
    else if(ev.key==='Escape'){ ev.stopPropagation(); cerrarLista(); } }); }
function confirmarGrado(i,nuevo){ var p=ED.d.productos[i]; if(!p)return; var cat=prodCat('abono',p.n); if(nuevo&&cat&&cat.g)p.g=cat.g.slice();
  var sin=!(p.g||[]).some(function(x){ return x>0; }), editar=!cat||nuevo===false;
  var v=velo('',' centro'), pintar=function(ed){ v.querySelector('.hoja').innerHTML='<h2>'+(sin&&!ed?'¿'+esc(p.n)+' no tiene grado N-P-K?':'¿Este es el grado de '+esc(p.n||'este producto')+'?')+'</h2>'+
    '<div class="nut">'+['N','P₂O₅','K₂O','S'].map(function(n,k){ return '<div>'+(ed?'<input class="in num" data-g="'+k+'" inputmode="decimal" value="'+esc(String((p.g||[])[k]||0).replace('.',','))+'" aria-label="'+n+'">':'<b>'+nf((p.g||[])[k]||0,0,2)+'</b>')+'<small>'+n+'</small></div>'; }).join('')+'</div>'+
    '<p class="ayuda" style="margin:0">N = nitrógeno · P₂O₅ = fósforo · K₂O = potasio · S = azufre (el 4.º número, como en SAM 21-0-0-24).</p>'+
    (ed?'<label class="sw"><input type="checkbox" id="g-cat"> Guardar este grado en el catálogo</label><button class="btn pri ancho" data-g2="listo">Listo</button>':
      '<button class="btn pri ancho" data-g2="si">'+(sin?'Sí, está bien':'Sí, es '+esc(gradoTxt(p.g)))+'</button><button class="btn ancho" data-g2="cambiar">'+(sin?'Ponerle grado':'Cambiar grado')+'</button>'); };
  v.querySelector('.hoja').className='hoja centro'; v.className='velo c'; pintar(editar);
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-g2]'); if(!b)return; var a=b.getAttribute('data-g2');
    if(a==='si'){ v.remove(); renderEd(); return; }
    if(a==='cambiar'){ pintar(true); return; }
    if(a==='listo'){ p.g=[0,1,2,3].map(function(k){ var n=M.num(v.querySelector('[data-g="'+k+'"]').value); return isNaN(n)?0:n; });
      if(v.querySelector('#g-cat').checked&&puede()){ var cfg=M.config(E&&E.config), l=cfg.productos.slice(), j=-1; l.forEach(function(x,ix){ if(x.t==='a'&&M.norm(x.n)===M.norm(p.n))j=ix; });
        if(j>=0)l[j]=Object.assign({},l[j],{g:p.g.slice()}); else l.push({n:p.n,t:'a',g:p.g.slice()}); cfg.productos=l; NB.guardarConfig(cfg); recalcular(); toast('Grado guardado en el catálogo'); }
      v.remove(); renderEd(); } }); }

/* Paso 3 siembra: datos por lote */
function opt(l,v,fmt){ return l.map(function(x){ return '<option value="'+x+'"'+(M.num(v)===x?' selected':'')+'>'+fmt(x)+'</option>'; }).join(''); }
function siembraHTML(){ var d=ED.d, c=calc('siembra',d);
  if(!d.filas.length)return '<h2>Datos de la siembra</h2><p>Primero elija en el paso 2 los lotes que se van a sembrar.</p>';
  var vars={}; SU.forEach(function(s){ if(s.variedad)vars[s.variedad]=1; });
  var h='<h2>Datos de la siembra</h2><datalist id="dl-var">'+Object.keys(vars).sort().map(function(v){ return '<option value="'+esc(v)+'">'; }).join('')+'</datalist>';
  h+=d.filas.map(function(f,i){ var cf=c.filas[i];
    return '<div class="sb"><div class="fila-b" style="justify-content:space-between"><b style="font-size:18px">'+esc(fincaDe(f))+' · Lote '+esc(f.suerte)+(f.tablon?' · '+esc(f.tablon):'')+'</b><span><button class="lnk" data-e="tablon" data-i="'+i+'">Dividir en tablones</button>'+(d.filas.length>1?'<button class="ibt" data-e="fquitar" data-i="'+i+'" aria-label="Quitar">'+I('cerrar')+'</button>':'')+'</span></div><div class="g">'+
      (f.tablon!=null&&f.tablon!==''?'<label class="fl"><span>Tablón</span><input class="in" data-f="tablon" data-i="'+i+'" value="'+esc(f.tablon)+'"></label>':'')+
      '<label class="fl"><span>Área (ha)</span><input class="in num" inputmode="decimal" data-f="area" data-i="'+i+'" value="'+esc(f.area==null?'':String(f.area).replace('.',','))+'"></label>'+
      '<label class="fl"><span>Variedad</span><input class="in" list="dl-var" data-f="variedad" data-i="'+i+'" value="'+esc(f.variedad||'')+'"></label>'+
      '<label class="fl"><span>Origen de la semilla</span><input class="in" data-f="origen" data-i="'+i+'" value="'+esc(f.origen||'')+'" placeholder="Ej.: 316 Media Luna"></label>'+
      '<label class="fl"><span>Distancia entre surcos</span><select class="in" data-f="surco" data-i="'+i+'">'+opt([1.65,1.75],f.surco,function(x){ return nf(x,2)+' m'; })+'</select></label>'+
      '<label class="fl"><span>Bandereo</span><select class="in" data-f="bandereo" data-i="'+i+'">'+opt([9,10],f.bandereo,function(x){ return x+' m'; })+'</select></label></div>'+
      '<div class="calc">'+nf(cf.paqHa,1)+' paquetes/ha × '+nf(f.area,2)+' ha = '+nf(cf.paqSuerte,0)+' + '+nf(c.volunt,0,1)+' % voluntarios '+nf(cf.volunt,0)+' = <b>'+nf(cf.total,0)+' paquetes</b></div></div>'; }).join('');
  h+=(d.filas.length>1?'<button class="btn" data-e="copiatodas">Copiar surco, bandereo y origen del primero a todos</button>':'')+
    '<label class="fl" style="max-width:240px"><span>Voluntarios (%)</span><input class="in num" id="e-volunt" inputmode="decimal" value="'+esc(String(d.volunt==null?CFG.volunt:d.volunt).replace('.',','))+'"></label>'+
    '<div class="suma-s"><span>Total: '+nf(c.tot.area,2)+' ha · '+nf(c.tot.total,0)+' paquetes</span></div>';
  return h; }
function tratHTML(){ var d=ED.d, c=calc('siembra',d), t=d.trat, esCat=t&&CFG.trat.some(function(x){ return M.norm(x.n)===M.norm(t.n); }), otro=t&&(!esCat||ED.tratOtro);
  var h='<h2>¿Con qué va a tratar la semilla?</h2><div class="ops">'+CFG.trat.map(function(x,i){ return '<button class="op" data-trat="'+i+'" aria-pressed="'+(!!t&&!otro&&M.norm(t.n)===M.norm(x.n))+'"><b>'+esc(x.n)+'</b><small>'+nf(x.cant,0,2)+' '+esc(x.u)+' en bomba de 20 L para '+nf(x.paq,0)+' paquetes</small></button>'; }).join('')+
    '<button class="op" data-trat="otro" aria-pressed="'+!!otro+'"><b>Otro producto</b><small>Escriba el nombre y la dosis</small></button></div><button class="lnk" data-trat="no">'+(t?'Sin tratamiento':'✓ Sin tratamiento')+'</button>';
  if(otro)h+='<div class="sb"><div class="g"><label class="fl"><span>Nombre del producto</span><input class="in" data-t="n" value="'+esc(t.n)+'"></label>'+
    '<label class="fl"><span>Cantidad por bomba de 20 L</span><input class="in num" inputmode="decimal" data-t="cant" value="'+esc(t.cant==null?'':String(t.cant).replace('.',','))+'"></label>'+
    '<label class="fl"><span>Unidad</span><select class="in" data-t="u">'+['g','kg','cc','L'].map(function(u){ return '<option'+(t.u===u?' selected':'')+'>'+u+'</option>'; }).join('')+'</select></label>'+
    '<label class="fl"><span>Paquetes que alcanza una bomba</span><input class="in num" inputmode="decimal" data-t="paq" value="'+esc(t.paq==null?'':t.paq)+'"></label></div></div>';
  if(c.trat&&!c.trat.falta)h+='<div class="trat">Para '+nf(c.tot.total,0)+' paquetes: <b>'+nf(c.trat.total,0,2)+' '+esc(c.trat.u)+' de '+esc(c.trat.n)+'</b>'+(c.trat.mayor?' = <b>'+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u+'</b>':'')+'<br><span class="ayuda">'+nf(c.trat.bombas,1)+' bombas de 20 L</span></div>';
  else if(t)h+='<p class="err">Escriba la cantidad por bomba y los paquetes que alcanza una bomba.</p>';
  return h; }

function irPaso(p){ var t=ED.tipo; if(!t)return; if(ED.paso===1&&p!==1)ajustarTotales(); ED.paso=Math.max(0,Math.min(pasosDe(t).length-1,p)); renderEd(); edEl.scrollTop=0; }
/* Productos escritos a mano que no están en el catálogo: al guardar se ofrece agregarlos a la lista (13-dic-2026) */
function productosNuevos(){ var d=ED.d, t=ED.tipo, vistos={}, l=ED.partes?ED.partes.reduce(function(x,p){ return x.concat(p.d.productos||[]); },[]):(d.productos||[]).concat(d.etapa==='ambas'?(d.productos2||[]):[]);
  return l.filter(function(p){ var n=String(p.n||'').trim(), k=M.norm(n); var c=prodCat(t,n); if(!n||vistos[k]||(c&&(c.t===LETRA[t]||c.acond||(t!=='bioestimulacion'&&t!=='insecticida'))))return false; vistos[k]=1; return true; })
    .map(function(p){ return esAbono(t)?{n:String(p.n).trim(),t:'a',g:(p.g||[0,0,0,0]).slice()}:{n:String(p.n).trim(),t:LETRA[t]||'h',u:p.u||'L'}; }); }
function agregarCat(nv){ var cfg=M.config(E&&E.config); cfg.productos=cfg.productos.concat(nv); NB.guardarConfig(cfg); recalcular();
  toast(nv.length===1?'«'+nv[0].n+'» quedó en la lista de productos':nv.length+' productos quedaron en la lista'); }
function guardarEd(listo){ var f=faltantes(); if(f.length){ toast(f[0]); return; }
  if(!listo&&ED.tipo!=='siembra'&&puede()){ var nv=productosNuevos(); if(nv.length){ var nom=nv.map(function(x){ return x.n; });
    preguntar(nv.length===1?'¿Agregar «'+nom[0]+'» a la lista de productos?':'¿Agregar '+y_(nom)+' a la lista de productos?',
      'No está'+(nv.length>1?'n':'')+' en la lista desplegable. Si lo'+(nv.length>1?'s':'')+' agrega, aparece'+(nv.length>1?'n':'')+' en las próximas fórmulas'+(M.esLiquida(ED.d)?'':esAbono(ED.tipo)?' con el grado que puso':' con la unidad que usó')+'.',
      'Sí, agregar','No, solo en esta fórmula',function(){ agregarCat(nv); guardarEd(true); },function(){ guardarEd(true); }); return; } }
  if(ED.partes){ guardarPartes(); return; }
  if(ED.tipo==='herbicida'&&ED.d.etapa==='ambas'){ var ids=[], ds=dividirAmbas(ED.d), nom=nombreDe({tipo:'herbicida',d:ds[0]}), fec=ds[0].fecha;
    ds.forEach(function(x){ x.productos=x.productos.filter(function(p){ return String(p.n||'').trim(); }); var id=M.nuevoId()+x.etapa; x.t=new Date().toISOString(); x.u=quien(); NB.guardarRegistro(id,'herbicida',clon(x)); ids.push(id); });
    escribir(KB,null); recalcular(); cerrarEd();
    var vv=velo('<div style="text-align:center;display:grid;gap:10px;justify-items:center"><span style="color:var(--ok)">'+I('ok')+'</span><h2>Dos formulaciones guardadas</h2><p style="margin:0">'+esc(nom)+' · preemergencia y posemergencia · formuladas el '+esc(fdc(fec))+'</p>'+
      '<button class="btn pri ancho" data-s="img">'+I('compartir')+' Compartir o descargar las dos</button><button class="btn ancho" data-s="ver">Ver en el historial</button></div>','centro');
    vv.addEventListener('click',function(ev){ var b=ev.target.closest('[data-s]'); if(!b)return; vv.remove(); if(b.getAttribute('data-s')==='img')menuEnviar(ids); else { U.tab='herbicida'; U.q=''; render(); } }); return; }
  var d=ED.d, t=ED.tipo; d.productos&&(d.productos=d.productos.filter(function(p){ return String(p.n||'').trim(); }));
  if(t==='siembra')delete d.suertes;
  var dif=ED.id&&ED.d0?conAjuste(ED.d0,d,t):[];
  var fin=function(){ var id=ED.id||M.nuevoId(); d.t=new Date().toISOString(); d.u=quien(); NB.guardarRegistro(id,t,clon(d)); (ED.quitadas||[]).forEach(function(q){ NB.borrarRegistro(q,t); }); escribir(KB,null); recalcular(); var nuevo=!ED.id; cerrarEd(); if(dif.length){ ajusteListo(id,{tipo:t,d:d},dif); return; }
    var v=velo('<div style="text-align:center;display:grid;gap:10px;justify-items:center"><span style="color:var(--ok)">'+I('ok')+'</span><h2>Formulación guardada</h2><p style="margin:0">'+esc(nombreDe({tipo:t,d:d}))+' · formulada el '+esc(fdc(d.fecha))+'</p>'+
      '<button class="btn pri ancho" data-s="img">'+I('img')+' Descargar imagen para WhatsApp</button><button class="btn ancho" data-s="ver">Ver en el historial</button></div>','centro');
    v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-s]'); if(!b)return; v.remove(); if(b.getAttribute('data-s')==='img')vistaPrevia([id],'img'); else { U.tab=t; U.q=''; render(); } }); };
  fin(); }
function num0(v){ var n=M.num(v); return isNaN(n)?null:n; }
function enlazarEd(){
  edEl.addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b||b.disabled||!ED)return; var d=ED.d, i=+b.getAttribute('data-i'), e=b.getAttribute('data-e');
    if(b.hasAttribute('data-forma')){ ponerForma(b.getAttribute('data-forma')); return; }
    if(b.hasAttribute('data-tipo')){ var t=b.getAttribute('data-tipo'); if(ED.tipo!==t){ var viejo=ED.d; ED.tipo=t; ED.partes=null; ED.acondPuesto=false; ED.act=null; ED.otro=false; ED.d=dVacio(t); if(viejo){ ED.d.fecha=viejo.fecha; ED.d.nombre=viejo.nombre; ED.d.nota=viejo.nota; ED.d.formulo=viejo.formulo; } } irPaso(1); return; }
    if(b.hasAttribute('data-paso')){ irPaso(+b.getAttribute('data-paso')); return; }
    if(b.hasAttribute('data-et')){ var v=b.getAttribute('data-et'), act=ED.act||'pre';
      if(v==='ambas'){ if(d.etapa!=='ambas'){ d.productos2=[]; ED.act=d.etapa==='pos'?'pos':'pre'; } }
      else if(d.etapa==='ambas'){ if(v!==act){ var tm2=d.productos; d.productos=d.productos2||[]; d.productos2=tm2; } delete d.productos2; ED.act=null; }
      d.etapa=v; renderEd(); return; }
    if(e==='etact'){ var nv=b.getAttribute('data-v'); if(nv!==(ED.act||'pre')){ var tm3=d.productos; d.productos=d.productos2||[]; d.productos2=tm3; ED.act=nv; if(!d.productos.length)ED.acondPuesto=false; } renderEd(); return; }
    if(b.hasAttribute('data-met')){ var m=b.getAttribute('data-met'); if(m==='otro'){ ED.otro=true; if(esForma(ED.tipo,d.metodo,d.agua))ponerAgua(d.metodo,25); } else { ED.otro=false; ponerAgua(m,+b.getAttribute('data-agua')); } renderEd(); return; }
    if(b.hasAttribute('data-met2')){ d.metodo=b.getAttribute('data-met2'); renderEd(); return; }
    if(b.hasAttribute('data-pu')){ d.productos[+b.getAttribute('data-pu')].u=b.getAttribute('data-u'); renderParcial(); return; }
    if(b.hasAttribute('data-trat')){ var k=b.getAttribute('data-trat'); if(k==='no'){ d.trat=null; ED.tratOtro=false; } else if(k==='otro'){ ED.tratOtro=true; d.trat={n:'',cant:null,u:'g',paq:null}; } else { ED.tratOtro=false; d.trat=clon(CFG.trat[+k]); } renderEd(); return; }
    if(e==='salir'){ salirEd(); return; } if(e==='dividir'){ dividirEd(); renderEd(); return; } if(e==='verpartes'){ ED.paso=1; ED.irPartes=true; renderEd(); verPartes(); return; } if(e==='mzp'){ MZ.p=i; MZ.modo='pintar'; renderEd(); return; } if(e==='mzcor'){ MZ.modo=MZ.modo==='cortar'?'pintar':'cortar'; renderEd(); return; }
    if(e==='mzdes'){ var de=MZ.ant.pop(); if(de&&ED.partes){ var co=mapaCompleto(de[0]); ED.mapa[de[0]]=JSON.parse(de[1]); if(co)ED.partes.forEach(function(p,j){ p.d.suertes.forEach(function(s){ if(s.k===de[0]){ s.area=de[2][j]==null?null:de[2][j]; if(de[3]!=null)s.areaT=de[3]; } }); }); } renderEd(); return; }
    if(e==='mzini'){ delete ED.mapa[ED.partes[0].d.suertes[i].k]; MZ.ant=[]; MZ.modo='pintar'; renderEd(); return; } if(e==='parte'){ activarParte(i); renderEd(); return; } if(e==='parno'){ quitarParte(i); return; }
    if(e==='parmas'){ var np=parteNueva(ED.partes[0].d); np.suertes.forEach(function(s){ s.area=null; }); ED.partes.push({d:np}); renderEd(); return; }
    if(e==='sig'&&ED.partes&&ED.paso===1){ var kp=-1; ED.partes.forEach(function(p,j){ if(kp<0&&!(p.d.productos||[]).some(function(x){ return !x.acond&&String(x.n||'').trim(); }))kp=j; }); activarParte(kp<0?0:kp); }
    if(e==='sig'&&ED.partes&&ED.paso===3&&ED.pa<ED.partes.length-1){ activarParte(ED.pa+1); irPaso(2); return; }
    if(e==='sig'){ irPaso(ED.paso+1); return; } if(e==='atras'){ irPaso(ED.paso-1); return; } if(e==='guardar'){ guardarEd(); return; }
    if(e==='todashda'){ SU.filter(function(s){ return s.hdaCorta===SQ.hda; }).forEach(function(s){ marcar(s.k,true); }); renderEd(); return; }
    if(e==='squitar'){ d.suertes.splice(i,1); renderEd(); return; }
    if(e==='areaosa'){ var s=d.suertes[i], o=SUK[s.k]; if(o)s.area=o.area; renderEd(); return; }
    if(e==='amano'){ aMano(); return; }
    if(e==='pmas'){ d.productos.push(esAbono(ED.tipo)?{n:'',g:[0,0,0,0],b1:null,b2:null}:{n:'',dosis:null,u:'L'}); renderEd(); var x=edEl.querySelectorAll('[data-pn]'); if(x.length)x[x.length-1].focus(); return; }
    if(e==='pquitar'){ var q=d.productos.splice(i,1)[0]; renderEd(); if(q&&q.n)toast(q.n+' quitado','Deshacer',function(){ d.productos.splice(i,0,q); renderEd(); }); return; }
    if(e==='usarsug'){ d.productos[i].dosis=d.productos[i].sug; renderEd(); return; }
    if(e==='grado'){ confirmarGrado(i,false); return; }
    if(e==='tablon'){ var f=d.filas[i], a=M.num(f.area), n=d.filas.filter(function(x){ return x.k===f.k; }).length;
      if(!f.tablon)f.tablon='Tablón 1'; var nf_=Object.assign({},f,{tablon:'Tablón '+(n+1),area:isNaN(a)?null:M.red(a/2,2)}); if(!isNaN(a))f.area=M.red(a-nf_.area,2); d.filas.splice(i+1,0,nf_);
      renderEd(); return; }
    if(e==='fquitar'){ d.filas.splice(i,1); renderEd(); return; }
    if(e==='copiatodas'){ var p0=d.filas[0]; d.filas.forEach(function(f){ f.surco=p0.surco; f.bandereo=p0.bandereo; f.origen=p0.origen; }); renderEd(); return; }
  });
  edEl.addEventListener('change',function(ev){ var x=ev.target; if(!ED)return; var d=ED.d, i=+x.getAttribute('data-i');
    if(x.id==='e-fecha'){ if(x.value&&x.value>hoyISO()){ toast('La fecha de formulación no puede ser futura.'); x.value=d.fecha; return; } d.fecha=x.value||d.fecha; renderEd(); return; }
    if(x.hasAttribute('data-sk')){ marcar(x.getAttribute('data-sk'),x.checked); renderEd(); return; }
    if(x.id==='s-hda'){ SQ.hda=x.value; renderEd(); return; }
    if(x.id==='e-apl2'){ d.apl2=x.checked; renderEd(); return; }
    if(x.id==='e-agua'){ ponerAgua(d.metodo,num0(x.value)); renderEd(); return; }
    if(x.id==='e-volunt'){ d.volunt=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-pha')){ ponerHa(+x.getAttribute('data-pj'),+x.getAttribute('data-pha'),num0(x.value)); renderEd(); return; }
    if(x.hasAttribute('data-pza')){ areaPedazo(x.getAttribute('data-pk'),+x.getAttribute('data-pza'),num0(x.value)); renderEd(); return; }
    if(x.hasAttribute('data-ptot')){ ponerTotal(+x.getAttribute('data-ptot'),num0(x.value)); renderEd(); return; }
    if(x.hasAttribute('data-sarea')){ d.suertes[+x.getAttribute('data-sarea')].area=num0(x.value); renderEd(); return; }
    if(x.hasAttribute('data-pn')){ if(x.dataset.mano&&!x.value.trim())return; ponerProd(+x.getAttribute('data-pn'),x.value); return; }
    if(x.hasAttribute('data-pd')){ d.productos[+x.getAttribute('data-pd')].dosis=num0(x.value); renderParcial(); return; }
    if(x.hasAttribute('data-pb1')){ d.productos[+x.getAttribute('data-pb1')].b1=num0(x.value); renderParcial(); return; }
    if(x.hasAttribute('data-pb2')){ d.productos[+x.getAttribute('data-pb2')].b2=num0(x.value); renderParcial(); return; }
    if(x.hasAttribute('data-f')){ var c=x.getAttribute('data-f'), f=d.filas[i]; f[c]=c==='area'?num0(x.value):(c==='surco'||c==='bandereo')?M.num(x.value):x.value; renderEd(); return; }
    if(x.hasAttribute('data-t')){ var tc=x.getAttribute('data-t'); d.trat[tc]=tc==='cant'||tc==='paq'?num0(x.value):x.value; renderEd(); return; }
  });
  enlazarLista();
  var tq=null;
  edEl.addEventListener('input',function(ev){ var x=ev.target; if(!ED)return;
    if(x.hasAttribute('data-pn')){ abrirLista(x,true); return; }
    if(x.id==='s-q'){ SQ.q=x.value; clearTimeout(tq); tq=setTimeout(function(){ renderEd(); },250); return; }
    if(x.hasAttribute('data-pdonde')){ ED.partes[+x.getAttribute('data-pdonde')].d.parte.donde=x.value; guardarBorrador(); return; }
    if(x.id==='e-nombre'){ ED.d.nombre=x.value; guardarBorrador(); } if(x.id==='e-formulo'){ ED.d.formulo=x.value; guardarBorrador(); } if(x.id==='e-nota'){ ED.d.nota=x.value; guardarBorrador(); } });
  enlazarMapa();
  edEl.addEventListener('keydown',function(ev){ if(ev.key==='Enter'&&ev.target.matches('input.in'))ev.target.blur(); });
}

/* ---------------- Catálogo y tablas ---------------- */
function catalogo(tab){ tab=tab||'h'; var ed=puede(), cfg=M.config(E&&E.config), l=clon(cfg.productos), ac=clon(cfg.acond), tr=clon(cfg.trat);
  var v=velo('','ancha'), pintar=function(){ var h=cab('Catálogo de productos',ed?'Lo que cambie aquí no altera las fórmulas ya guardadas.':'Solo el jefe de zona puede cambiar el catálogo.')+
    '<div class="tabs cat">'+[['h','Herbicidas'],['b','Bioestimulación'],['i','Insecticidas'],['a','Abonos y refuerzos'],['t','Tratamiento de semilla'],['c','Acondicionador']].map(function(x){ return '<button data-ct="'+x[0]+'" aria-pressed="'+(tab===x[0])+'">'+x[1]+'</button>'; }).join('')+'</div>';
    var dis=ed?'':' disabled';
    if((tab==='b'||tab==='i')&&!l.some(function(p){ return p.t===tab; }))h+='<p class="ayuda">Todavía no hay '+(tab==='i'?'insecticidas':'productos de bioestimulación')+'. Agréguelos aquí, o escríbalos con «Otro» al formular y la app ofrece guardarlos.</p>';
    if(tab==='h'||tab==='b'||tab==='i')h+='<div class="tw"><table class="t apila"><thead><tr><th>Producto</th><th>Unidad de la dosis</th><th>Acondicionador de agua</th><th>Activo</th></tr></thead><tbody>'+l.map(function(p,i){ if(p.t!==tab)return '';
      return '<tr><td><input class="in" data-c="n" data-i="'+i+'" value="'+esc(p.n)+'"'+dis+'></td><td data-l="Unidad de la dosis"><select class="in" data-c="u" data-i="'+i+'"'+dis+'>'+M.UNIDADES.map(function(u){ return '<option'+(p.u===u?' selected':'')+'>'+u+'</option>'; }).join('')+'</select></td><td class="ck" data-l="Acondicionador de agua"><input type="checkbox" aria-label="Acondicionador de agua" data-c="acond" data-i="'+i+'"'+(p.acond?' checked':'')+dis+'></td><td class="ck" data-l="Activo"><input type="checkbox" aria-label="Activo" data-c="act" data-i="'+i+'"'+(p.inactivo?'':' checked')+dis+'></td></tr>'; }).join('')+'</tbody></table></div>';
    if(tab==='a')h+='<div class="tw"><table class="t apila"><thead><tr><th>Producto</th><th>N</th><th>P₂O₅</th><th>K₂O</th><th>S</th><th>Activo</th></tr></thead><tbody>'+l.map(function(p,i){ if(p.t!=='a')return '';
      return '<tr><td><input class="in" data-c="n" data-i="'+i+'" value="'+esc(p.n)+'"'+dis+'></td>'+[0,1,2,3].map(function(k){ return '<td class="g4" data-l="'+['N','P₂O₅','K₂O','S'][k]+'"><input class="in num" inputmode="decimal" data-c="g'+k+'" data-i="'+i+'" value="'+esc(String((p.g||[])[k]||0).replace('.',','))+'"'+dis+'></td>'; }).join('')+'<td class="ck" data-l="Activo"><input type="checkbox" aria-label="Activo" data-c="act" data-i="'+i+'"'+(p.inactivo?'':' checked')+dis+'></td></tr>'; }).join('')+'</tbody></table></div><p class="ayuda">Bultos de '+nf(cfg.bulto,0)+' kg.</p>';
    if(tab==='t')h+='<div class="tw"><table class="t apila"><thead><tr><th>Producto</th><th>Cantidad por bomba de 20 L</th><th>Unidad</th><th>Paquetes por bomba</th></tr></thead><tbody>'+tr.map(function(p,i){
      return '<tr><td><input class="in" data-tc="n" data-i="'+i+'" value="'+esc(p.n)+'"'+dis+'></td><td data-l="Cantidad por bomba de 20 L"><input class="in num" inputmode="decimal" data-tc="cant" data-i="'+i+'" value="'+esc(String(p.cant).replace('.',','))+'"'+dis+'></td><td data-l="Unidad"><select class="in" data-tc="u" data-i="'+i+'"'+dis+'>'+['g','kg','cc','L'].map(function(u){ return '<option'+(p.u===u?' selected':'')+'>'+u+'</option>'; }).join('')+'</select></td><td data-l="Paquetes por bomba"><input class="in num" inputmode="numeric" data-tc="paq" data-i="'+i+'" value="'+esc(p.paq)+'"'+dis+'></td></tr>'; }).join('')+'</tbody></table></div>';
    if(tab==='c')h+='<div class="tw"><table class="t apila"><thead><tr><th>Agua (L/ha)</th><th>Acondicionador (cc/ha)</th></tr></thead><tbody>'+ac.map(function(a,i){
      return '<tr><td data-l="Agua (L/ha)"><input class="in num" inputmode="decimal" data-ac="agua" data-i="'+i+'" value="'+esc(a.agua)+'"'+dis+'></td><td data-l="Acondicionador (cc/ha)"><input class="in num" inputmode="decimal" data-ac="dosis" data-i="'+i+'" value="'+esc(a.dosis)+'"'+dis+'></td></tr>'; }).join('')+'</tbody></table></div><p class="ayuda">Otro volumen que no esté en la tabla: 1,7 cc por litro de agua (se puede cambiar en cada fórmula).</p>';
    if(ed)h+='<div class="acc">'+(tab!=='c'||true?'<button class="btn" data-cc="mas">'+I('mas2')+' Agregar '+(tab==='c'?'volumen':'producto')+'</button>':'')+'<button class="btn pri" data-cc="guardar">Guardar catálogo</button></div>';
    v.querySelector('.hoja').innerHTML=h; };
  pintar();
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-ct],[data-cc]'); if(!b)return;
    if(b.hasAttribute('data-ct')){ tab=b.getAttribute('data-ct'); pintar(); return; }
    if(b.getAttribute('data-cc')==='mas'){ if(tab==='h'||tab==='b'||tab==='i')l.push({n:'',t:tab,u:'L'}); if(tab==='a')l.push({n:'',t:'a',g:[0,0,0,0]}); if(tab==='t')tr.push({n:'',cant:null,u:'g',paq:null}); if(tab==='c')ac.push({agua:null,dosis:null}); pintar(); return; }
    if(b.getAttribute('data-cc')==='guardar'){ var c2=M.config(E&&E.config); c2.productos=l.filter(function(p){ return String(p.n||'').trim(); }); c2.trat=tr.filter(function(p){ return String(p.n||'').trim()&&p.cant>0&&p.paq>0; });
      c2.acond=ac.filter(function(a){ return a.agua>0&&a.dosis>0; }); NB.guardarConfig(c2); recalcular(); v.remove(); toast('Catálogo guardado'); } });
  v.addEventListener('change',function(ev){ var x=ev.target, i=+x.getAttribute('data-i'), c=x.getAttribute('data-c'), tc=x.getAttribute('data-tc'), a=x.getAttribute('data-ac');
    if(c){ var p=l[i]; if(c==='n')p.n=x.value.trim(); else if(c==='u')p.u=x.value; else if(c==='acond')p.acond=x.checked; else if(c==='act'){ if(x.checked)delete p.inactivo; else p.inactivo=true; } else { p.g=p.g||[0,0,0,0]; var n=M.num(x.value); p.g[+c.slice(1)]=isNaN(n)?0:n; } }
    if(tc){ tr[i][tc]=tc==='cant'||tc==='paq'?num0(x.value):x.value.trim(); }
    if(a){ ac[i][a]=num0(x.value); } }); }
function comoSeCalcula(){ velo(cab('Cómo se calcula','Las mismas reglas del Excel de formulaciones')+
  '<div class="card"><h2>Herbicida, bioestimulación e insecticida</h2><p>Total a sacar = dosis por ha × área de las suertes, redondeado a 1 decimal (como REDONDEAR de Excel). Agua total = litros de agua por ha × área. El acondicionador de agua depende del volumen: '+CFG.acond.map(function(a){ return nf(a.agua,0)+' L → '+nf(a.dosis,0)+' cc/ha'; }).join(', ')+'.</p></div>'+
  '<div class="card"><h2>Abono y refuerzo</h2><p>Total de bultos = bultos por ha × área, redondeado sin decimales, por cada aplicación (1ra Mecánica y 2da Manual). Bulto de '+nf(CFG.bulto,0)+' kg. Nutriente (kg/ha) = bultos × '+nf(CFG.bulto,0)+' × grado ÷ 100 (grados N-P₂O₅-K₂O-S, p. ej. UREA 46-0-0, SAM 21-0-0-24).</p></div>'+
  '<div class="card"><h2>Siembra</h2><p>Paquetes por ha = 10.000 ÷ distancia entre surcos (1,65 o 1,75 m) ÷ bandereo (9 o 10 m). Paquetes = paquetes por ha × área; voluntarios = '+nf(CFG.volunt,0)+' %; total redondeado sin decimales. Tratamiento: Vitavax 100 g en bomba de 20 L alcanza para 600 paquetes → gramos = paquetes ÷ 600 × 100.</p></div>'+
  '<div class="card"><h2>Área</h2><p>El área sale del OSA vigente del Inventario (Zona Norte) y se puede cambiar en cada fórmula.</p></div>','ancha'); }

/* ---------------- Historial del Excel ---------------- */
function importarHistorial(){ var H=window.HISTORIAL||[]; if(!H.length){ toast('No se encontró el historial.'); return; }
  var ya=Object.keys(E&&E.reg||{}).filter(function(k){ return /^excel-/.test(k); }).length, porLote={};
  SU.forEach(function(s){ (porLote[s.lote]=porLote[s.lote]||[]).push(s); });
  var nH=H.filter(function(x){ return x.tipo==='herbicida'; }).length, nA=H.filter(function(x){ return x.tipo==='abono'; }).length, nS=H.length-nH-nA;
  preguntar('¿Cargar el historial del Excel?',nH+' herbicidas, '+nA+' abonos y '+nS+' siembras de 2026, con su fecha de formulación. Las suertes se buscan en el OSA vigente por el lote.'+(ya?' Ya se habían cargado: se vuelven a escribir (no se duplican).':''),'Sí, cargar','Cancelar',function(){
    var sinOsa=0, l=H.map(function(x,i){ var d=clon(x.d);
      if(x.tipo!=='siembra'){ d.suertes=(d.lotes||[]).map(function(lt){ var n=M.nlote(lt), m=porLote[n]||[]; if(m.length===1)return sDe(m[0]);
          if(m.length>1){ var s=sDe(m[0]); s.amb=true; return s; } sinOsa++; return {k:'man-'+n,lote:n,hdaCorta:'',area:null,fuera:true}; }); }
      else { d.filas=d.filas.map(function(f){ var m=(porLote[M.nlote(f.suerte)]||[])[0]; return Object.assign({k:m?m.k:'man-'+f.suerte},f); }); }
      d.formulo=''; d.t=new Date().toISOString(); d.u=quien(); return {id:'excel-'+x.tipo+'-'+i,tipo:x.tipo,d:d}; });
    NB.guardarRegistros(l); recalcular(); render(); toast(l.length+' fórmulas cargadas'+(sinOsa?' · '+sinOsa+' lotes no están en el OSA vigente (quedan sin área)':'')); }); }

/* ---------------- Reporte (imagen vertical y PDF), estilo del reporte de Madurantes ---------------- */
var RV={green:'#1F5C3A',lime:'#B9E58A',ink:'#17201B',mute:'#56625B',line:'#E1E6E2',soft:'#E8F1EA',red:'#B3261E',paja:'#F2B705',pajaC:'#FFF6D6',
  font:'"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'};
var PW=1080, ML=48, MR=1032, CW=984, PIE=104;
function rvTools(g){ var o={};
  o.F=function(sz,w){ g.font=(w||400)+' '+sz+'px '+RV.font; };
  o.W=function(s){ return g.measureText(String(s)).width; };
  o.fit=function(s,w){ s=String(s); if(o.W(s)<=w)return s; while(s.length>1&&o.W(s+'…')>w)s=s.slice(0,-1); return s+'…'; };
  o.T=function(s,x,y,col,al,w){ g.fillStyle=col||RV.ink; g.textAlign=al||'left'; g.fillText(w?o.fit(s,w):String(s),x,y); };
  o.RR=function(x,y,w,h,r,fill,stroke,lw){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); if(fill){g.fillStyle=fill; g.fill();} if(stroke){g.strokeStyle=stroke; g.lineWidth=lw||2; g.stroke();} };
  o.HL=function(x,y,w){ g.fillStyle=RV.line; g.fillRect(x,y,w,2); };
  o.wrap=function(s,w){ var out=[], cur=''; String(s).split(/\s+/).forEach(function(p){ var t=cur?cur+' '+p:p; if(o.W(t)>w&&cur){ out.push(cur); cur=p; } else cur=t; }); if(cur)out.push(cur); return out.length?out:['']; };
  return o; }
var MED=(function(){ var c=document.createElement('canvas').getContext('2d'); return rvTools(c); })();
/* Bloques del reporte de una recomendación: {h, d(t,g,y)} */
function bloques(r){ var d=r.d, c=calc(r.tipo,d), T=TIPOS[r.tipo], B=[], add=function(h,fn,keep){ B.push({h:h,d:fn,keep:keep}); };
  var sec=function(tit,sub){ add(84,function(t,g,y){ t.RR(ML,y+14,CW,58,14,RV.green); t.F(30,800); t.T(tit,ML+24,y+54,'#fff'); t.F(23,700); t.T(sub||'',MR-24,y+54,RV.lime,'right'); },true); };
  var fila=function(cols,y,t,o){ o=o||{}; cols.forEach(function(k){ t.F(k.sz||26,k.w||400); t.T(k.s,k.r?k.x+k.ww-8:k.x+8,y,k.col||RV.ink,k.r?'right':'left',k.ww-14); }); };
  /* Tipo + zona */
  add(84,function(t,g,y){ t.F(26,800); var tt=tipoTit(r).toUpperCase(), w=t.W(tt)+60; t.RR(ML,y+16,w,52,26,T.col); t.T(tt,ML+w/2,y+51,'#fff','center'); t.F(24,400); t.T('Zona Norte',MR,y+50,RV.mute,'right'); });
  /* Técnico: «Para» en el reporte por técnico; si no, los técnicos de las suertes */
  var tl=r.tec?[r.tec]:tecsDe(r); MED.F(30,800); var tw=MED.wrap(tl.join(', '),CW-260).slice(0,2);
  add(34+tw.length*40+(r.parcial?34:0),function(t,g,y){ t.F(22,700); t.T(r.tec?'PARA EL TÉCNICO':(tl.length>1?'TÉCNICOS':'TÉCNICO'),ML,y+40,RV.mute); t.F(30,800); tw.forEach(function(l,i){ t.T(l,ML+240,y+40+i*40,RV.ink); });
    if(r.parcial){ t.F(21,400); t.T('Solo sus suertes: '+r.parcial.n+' de '+r.parcial.de+' de «'+(d.nombreOrig||'la fórmula')+'» (las demás son de otros técnicos)',ML+240,y+40+tw.length*40,RV.mute,'left',CW-240); } });
  /* FECHA DE FORMULACIÓN */
  add(176,function(t,g,y){ t.RR(ML,y+10,CW,152,18,RV.pajaC,RV.paja,3); t.F(24,700); t.T('FECHA DE FORMULACIÓN',ML+30,y+56,RV.mute); t.F(64,800); t.T(fdLarga(d.fecha),ML+30,y+132,RV.ink,'left',CW-60); });
  /* Fórmula ajustada: reemplaza la enviada antes */
  var ua=ultAjuste(d); if(ua){ MED.F(26,400); var al=[]; ua.cambios.forEach(function(x){ MED.wrap('• '+x,CW-70).forEach(function(l){ al.push(l); }); }); al=al.slice(0,8);
    add(132+al.length*36,function(t,g,y){ t.RR(ML,y+10,CW,112+al.length*36,18,'#FDECEA',RV.red,3); t.F(30,800); t.T('FÓRMULA AJUSTADA EL '+fdc(ua.f).toUpperCase(),ML+30,y+56,RV.red,'left',CW-60);
      t.F(22,400); t.T('Reemplaza la versión enviada antes (formulada el '+fdc(d.fecha)+'). Bote la anterior.',ML+30,y+90,RV.ink,'left',CW-60);
      t.F(26,400); al.forEach(function(l,i){ t.T(l,ML+30,y+128+i*36,RV.ink,'left',CW-60); }); }); }
  /* Nombre */
  MED.F(44,800); var nl=MED.wrap(nombreDe(r),CW).slice(0,3); add(nl.length*54+24,function(t,g,y){ t.F(44,800); nl.forEach(function(s,i){ t.T(s,ML,y+58+i*54,RV.ink); }); });
  /* Parte del área */
  var pI=parteInfo(r); if(pI){ MED.F(28,700); var pl=pI.donde?MED.wrap('Dónde va: '+pI.donde,CW-60).slice(0,3):[]; add(110+pl.length*38,function(t,g,y){ t.RR(ML,y+10,CW,88+pl.length*38,14,'#fff',T.col,3); t.F(34,800); t.T(pI.corta.toUpperCase()+' · '+nf(pI.a,2)+' DE '+nf(pI.t,2)+' HA',ML+30,y+52,T.col,'left',CW-60);
      t.F(28,700); pl.forEach(function(l,i){ t.T(l,ML+30,y+90+i*38,RV.ink,'left',CW-60); }); t.F(21,400); t.T(pI.de>1?'El resto del área lleva otra formulación: no use esta mezcla en toda la suerte.':'Esta mezcla no es para toda la suerte.',ML+30,y+82+pl.length*38,RV.mute,'left',CW-60); }); }
  /* Mapa de la suerte con la parte marcada */
  if(pI)mapasDe(r).forEach(function(m){ var hm=altoMapa(m.pz,CW,360,24), nP=r.d.parte.n; add(hm+76,function(t,g,y){ t.RR(ML,y+10,CW,hm+56,14,'#F4F7F4','#C9D3CB',2); t.F(24,800); t.T('Lote '+m.s.lote+': aplique solo en la zona de color fuerte',ML+24,y+44,RV.ink,'left',CW-100); var e=encaje(m.pz,CW,hm,24), y0=y+54;
      m.pz.forEach(function(q){ var on=q.p===nP; g.beginPath(); q.r.forEach(function(p,i){ var z=e.f(p); if(i)g.lineTo(ML+z[0],y0+z[1]); else g.moveTo(ML+z[0],y0+z[1]); }); g.closePath(); g.globalAlpha=on?1:0.15; g.fillStyle=pcol(q.p); g.fill(); g.globalAlpha=1; g.lineWidth=3; g.lineJoin='round'; g.strokeStyle=on?'#fff':pcol(q.p); g.stroke(); });
      m.pz.forEach(function(q){ if(areaPol(q.r)*e.e*e.e<0.35)return; var ce=centroPol(q.r), z=e.f(ce), on=q.p===nP, an=anchoPol(q.r,ce)*e.e-10; t.F(on?26:22,on?800:600); (on?['PARTE '+pI.n,'P'+pI.n]:['Otra fórmula','Otra']).some(function(x){ if(t.W(x)>an)return false; t.T(x,ML+z[0],y0+z[1]+9,on?'#fff':RV.ink,'center'); return true; }); });
      g.fillStyle=RV.ink; g.beginPath(); g.moveTo(MR-34,y+24); g.lineTo(MR-24,y+52); g.lineTo(MR-34,y+45); g.lineTo(MR-44,y+52); g.closePath(); g.fill(); t.F(20,800); t.T('N',MR-34,y+74,RV.ink,'center'); }); });
  /* Método */
  if(esMezcla(r.tipo))add(136,function(t,g,y){ t.RR(ML,y+10,CW,114,14,T.claro); g.fillStyle=T.col; g.fillRect(ML,y+10,10,114); t.F(36,800); var m=d.metodo==='dron'?'DRON':d.metodo==='tractor'?'TRACTOR':'MANUAL · BOMBA DE ESPALDA'; t.T(m,ML+34,y+58,T.col);
    t.F(28,700); t.T(nf(d.agua,0)+' L de agua por hectárea · '+nf(c.aguaTotal,0)+' L en total',ML+34,y+102,RV.ink,'left',CW-60); });
  else { /* Siembra: el origen de la semilla va en la franja, completo y en negrita (15-dic-2026) */
    var ol=[]; if(r.tipo==='siembra'){ var fo=(d.filas||[]).filter(function(f){ return f.origen&&String(f.origen).trim(); }), uo={};
      fo.forEach(function(f){ uo[String(f.origen).trim()]=1; }); var lu=Object.keys(uo);
      MED.F(26,700); if(lu.length===1)ol=MED.wrap('Semilla de: '+lu[0],CW-60);
      else if(lu.length>1)fo.forEach(function(f){ MED.wrap('Semilla Lote '+f.suerte+': '+String(f.origen).trim(),CW-60).forEach(function(l){ ol.push(l); }); });
      ol=ol.slice(0,6); }
    var hb=88+ol.length*36;
    add(hb+22,function(t,g,y){ t.RR(ML,y+10,CW,hb,14,T.claro); g.fillStyle=T.col; g.fillRect(ML,y+10,10,hb); t.F(30,800);
      t.T(esAbono(r.tipo)?(d.forma?'Aplicación: ':'Aplicaciones: ')+comoTxt(r):comoTxt(r)+' · voluntarios '+nf(c.volunt,0,1)+' %',ML+34,y+66,T.col,'left',CW-60);
      t.F(26,700); ol.forEach(function(l,i){ t.T(l,ML+34,y+104+i*36,RV.ink,'left',CW-60); }); }); }
  /* Cifras */
  var cif=esMezcla(r.tipo)?[[nf(c.area,2),'hectáreas'],[String(c.suertes.length),c.suertes.length===1?'suerte':'suertes'],[String(c.productos.length),'productos']]:
    esAbono(r.tipo)?[[nf(c.area,2),'hectáreas'],[nf(c.total,0,c.liq?1:0),(c.liq?'litros':'bultos')+' en total'],c.liq?[String(c.productos.length),c.productos.length===1?'producto':'productos']:[nf(c.nut[0],0),'kg N por ha']]:
    [[nf(c.tot.area,2),'hectáreas'],[nf(c.tot.total,0),'paquetes'],[c.trat&&!c.trat.falta?(c.trat.mayor?nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:nf(c.trat.total,0)+' '+c.trat.u):'—',c.trat&&!c.trat.falta?c.trat.n:'sin tratamiento']];
  add(156,function(t,g,y){ var w=(CW-2*20)/3; cif.forEach(function(x,i){ var X=ML+i*(w+20); t.RR(X,y+14,w,128,18,RV.soft); t.F(48,800); t.T(x[0],X+w/2,y+80,RV.green,'center',w-20); t.F(22,400); t.T(x[1],X+w/2,y+118,RV.mute,'center',w-20); }); });
  /* Suertes */
  if(r.tipo!=='siembra'){ sec('Suertes',c.suertes.length+' · '+nf(c.area,2)+' ha');
    c.suertes.forEach(function(s){ add(56,function(t,g,y){ t.RR(ML,y+10,8,36,4,T.col); fila([{s:sectorS(s)||'—',x:ML+20,ww:300},{s:'Lote '+s.lote+(s.suerte?' · '+s.suerte:''),x:ML+320,ww:300,w:700},{s:s.variedad||'',x:ML+620,ww:pI?130:220,sz:22,col:RV.mute},pI?{s:nf(s.area,2)+' de '+nf(s.areaT==null?s.area:s.areaT,2)+' ha',x:ML+750,ww:234,r:true,w:700}:{s:nf(s.area,2)+' ha',x:ML+840,ww:144,r:true,w:700}],y+38,t); t.HL(ML+20,y+54,CW-20); }); }); }
  /* Productos */
  var cabP=function(cols){ add(60,function(t,g,y){ t.RR(ML,y+6,CW,48,12,RV.soft); cols.forEach(function(k){ t.F(21,700); t.T(k.s,k.r?k.x+k.ww-8:k.x+8,y+38,RV.green,k.r?'right':'left',k.ww-14); }); },true); };
  if(esMezcla(r.tipo)){ sec('Productos · total a sacar',nf(c.area,2)+' ha');
    var X=[ML+10,ML+420,ML+580,ML+680], WW=[410,160,100,304];
    cabP([{s:'Producto',x:X[0],ww:WW[0]},{s:'Dosis/ha',x:X[1],ww:WW[1],r:true},{s:'Unidad',x:X[2],ww:WW[2]},{s:'TOTAL A SACAR',x:X[3],ww:WW[3],r:true}]);
    c.productos.forEach(function(p){ add(70,function(t,g,y){ t.RR(X[3],y+8,WW[3],54,12,RV.soft); fila([{s:p.n+(p.acond?' (acond.)':''),x:X[0],ww:WW[0],sz:30,w:700},{s:nfx(p.dosis),x:X[1],ww:WW[1],r:true,sz:28},{s:p.u,x:X[2],ww:WW[2],sz:28},{s:totU(p.total,p.u),x:X[3],ww:WW[3],r:true,sz:32,w:800,col:RV.green}],y+46,t); t.HL(ML,y+68,CW); }); });
    add(66,function(t,g,y){ g.font='italic 700 28px '+RV.font; g.fillStyle=T.col; g.textAlign='left'; g.fillText('Agua',X[0]+8,y+44); g.textAlign='right'; g.fillText(nf(d.agua,0),X[1]+WW[1]-8,y+44); g.textAlign='left'; g.fillText('L',X[2]+8,y+44); g.textAlign='right'; g.fillText(nf(c.aguaTotal,0)+' L',X[3]+WW[3]-8,y+44); });
  }
  if(esAbono(r.tipo)){ var XA=[ML+10,ML+330,ML+520,ML+690], WA=[320,190,170,294];
    [['b1','tot1',formaR(d)||'1ra Mecánica',c.tot1]].concat(d.apl2?[['b2','tot2','2da Manual',c.tot2]]:[]).forEach(function(a){
      if(a[0]==='b2')add(112,function(t,g,y){ t.RR(ML,y+14,CW,88,16,RV.pajaC,RV.paja,3); t.F(27,800); t.T('⚠ SEGUNDA FRACCIÓN: NO se aplica ahora',ML+24,y+52,'#8A5A00','left',CW-48); t.F(22,400); t.T('Tome nota de estos bultos para la próxima aplicación (2da Manual).',ML+24,y+86,RV.ink,'left',CW-48); },true);
      sec(a[2]+(a[0]==='b2'?' · aplicación futura':' · total a sacar'),cantAb(d,a[3]));
      cabP([{s:'Producto',x:XA[0],ww:WA[0]},{s:c.liq?'':'Grado',x:XA[1],ww:WA[1]},{s:c.liq?'Litros/ha':'Bultos/ha',x:XA[2],ww:WA[2],r:true},{s:c.liq?'TOTAL LITROS':'TOTAL BULTOS',x:XA[3],ww:WA[3],r:true}]);
      c.productos.filter(function(p){ return p[a[0]]!=null; }).forEach(function(p){ add(70,function(t,g,y){ t.RR(XA[3],y+8,WA[3],54,12,RV.soft); fila([{s:p.n,x:XA[0],ww:WA[0],sz:30,w:700},{s:c.liq?'':gradoTxt(p.g),x:XA[1],ww:WA[1],sz:24,col:RV.mute},{s:nfx(p[a[0]]),x:XA[2],ww:WA[2],r:true,sz:28},{s:cantAb(d,p[a[1]]),x:XA[3],ww:WA[3],r:true,sz:32,w:800,col:RV.green}],y+46,t); t.HL(ML,y+68,CW); }); }); });
    if(!c.liq){ sec('Nutrientes por hectárea','kg/ha');
    add(150,function(t,g,y){ var w=(CW-3*16)/4; ['N','P₂O₅','K₂O','S'].forEach(function(n,i){ var X=ML+i*(w+16); t.RR(X,y+12,w,126,16,'#FDF0D0'); t.F(44,800); t.T(nf(c.nut[i],1),X+w/2,y+74,'#8A5A00','center',w-16); t.F(22,700); t.T(n+' kg/ha',X+w/2,y+114,RV.mute,'center'); }); });
    add(40,function(t,g,y){ t.F(20,400); t.T('Nutriente = bultos × '+nf(CFG.bulto,0)+' kg × grado ÷ 100 · N nitrógeno, P₂O₅ fósforo, K₂O potasio, S azufre',ML,y+28,RV.mute,'left',CW); }); }
  }
  if(r.tipo==='siembra'){ sec('Paquetes de semilla',nf(c.tot.total,0)+' paquetes');
    /* Por lote: paquetes del lote + voluntarios = total, los tres en verde y del mismo tamaño. Voluntarios = total − lote para que la suma cuadre con el redondeo (14-dic-2026) */
    c.filas.forEach(function(f){ MED.F(22,400); add(132,function(t,g,y){ var X0=MR-480, vo=f.total!=null&&f.paqSuerte!=null?f.total-f.paqSuerte:f.volunt;
      t.RR(ML,y+12,8,108,4,T.col); t.RR(X0,y+12,480,96,14,RV.soft);
      t.F(30,800); t.T(sectorS({k:f.k,hdaCorta:fincaDe(f)})+' · Lote '+f.suerte+(f.tablon?' · '+f.tablon:''),ML+22,y+48,RV.ink,'left',X0-ML-40);
      t.F(22,400); t.T(nf(f.area,2)+' ha'+(f.variedad?' · '+f.variedad:''),ML+22,y+84,RV.mute,'left',X0-ML-40);
      t.T('Surco '+nf(f.surco,2)+' m · bandereo '+nf(f.bandereo,0)+' m · '+nf(f.paqHa,1)+' paq/ha',ML+22,y+114,RV.mute,'left',X0-ML-40);
      [[nf(f.paqSuerte,0),'lote',X0+88],[nf(vo,0),'voluntarios',X0+248],[nf(f.total,0),'total',X0+400]].forEach(function(q){ t.F(34,800); t.T(q[0],q[2],y+62,RV.green,'center',140); t.F(18,700); t.T(q[1],q[2],y+92,RV.mute,'center',140); });
      t.F(30,700); t.T('+',X0+170,y+60,RV.green,'center'); t.T('=',X0+326,y+60,RV.green,'center'); t.HL(ML+20,y+128,CW-20); }); });
    add(70,function(t,g,y){ t.RR(ML,y+8,CW,56,12,RV.green); t.F(28,800); t.T('Total · '+nf(c.tot.area,2)+' ha',ML+24,y+46,'#fff'); t.T(nf(c.tot.total,0)+' paquetes',MR-24,y+46,'#fff','right'); });
    sec('Tratamiento de semilla',c.trat&&!c.trat.falta?c.trat.n:'');
    add(c.trat&&!c.trat.falta?200:70,function(t,g,y){ if(!(c.trat&&!c.trat.falta)){ t.F(28,700); t.T('Sin tratamiento de semilla',ML+10,y+46,RV.mute); return; }
      t.RR(ML,y+12,CW,178,18,'#E3F4E6'); t.F(46,800); t.T(nf(c.trat.total,0,2)+' '+c.trat.u+(c.trat.mayor?' = '+nf(c.trat.mayor.v,2)+' '+c.trat.mayor.u:'')+' de '+c.trat.n,ML+28,y+76,'#13692A','left',CW-56);
      t.F(24,400); t.T('Para '+nf(c.tot.total,0)+' paquetes · '+nf(c.trat.bombas,1)+' bombas de 20 L',ML+28,y+122,RV.mute,'left',CW-56);
      t.T(nf(c.trat.cant,0,2)+' '+c.trat.u+' en una bomba de 20 L alcanzan para '+nf(c.trat.paq,0)+' paquetes',ML+28,y+156,RV.mute,'left',CW-56); });
  }
  /* Por suerte */
  if(r.tipo!=='siembra'&&c.suertes.length>1){ sec('Por suerte','total a sacar');
    c.suertes.forEach(function(s,i){ var partes=c.productos.map(function(p){ var x=p.por[i]; if(esMezcla(r.tipo))return p.n+' '+(x==null?'—':nf(x,1)+' '+p.u); return x?p.n+' '+(x.t1!=null?nf(x.t1,0,c.liq?1:0):'')+(x.t2!=null?' + '+nf(x.t2,0):'')+' '+uAb(d):p.n+' —'; });
      MED.F(22,400); var ls=MED.wrap(partes.join(' · '),CW-40);
      add(52+ls.length*30,function(t,g,y){ t.F(26,800); t.T('Lote '+s.lote+' · '+sectorS(s)+' · '+nf(s.area,2)+' ha',ML+10,y+38,RV.ink,'left',CW-20); t.F(22,400); ls.forEach(function(l,k){ t.T(l,ML+30,y+70+k*30,RV.mute); }); t.HL(ML+10,y+52+ls.length*30-2,CW-10); }); });
    add(40,function(t,g,y){ t.F(19,400); t.T('Los totales por suerte están redondeados; el total general se calcula con el área completa.',ML,y+28,RV.mute,'left',CW); }); }
  /* Observaciones y firma */
  if(d.nota){ MED.F(24,400); var nn=MED.wrap(d.nota,CW-20).slice(0,8); add(60+nn.length*32,function(t,g,y){ t.F(24,800); t.T('Observaciones',ML,y+38,RV.green); t.F(24,400); nn.forEach(function(l,k){ t.T(l,ML,y+72+k*32,RV.ink); }); }); }
  add(120,function(t,g,y){ g.fillStyle=RV.ink; g.fillRect(ML,y+24,CW,2); t.F(28,700); t.T(d.origen==='excel'?'Tomada del Excel de formulaciones 2026':'Formuló: '+(d.formulo||r.por||'—'),ML,y+70,RV.ink,'left',CW);
    t.F(22,400); t.T(d.origen==='excel'?'Áreas del OSA vigente':(d.t?'Guardada el '+fechaHora(d.t):''),ML,y+104,RV.mute,'left',CW); });
  return B; }
function formulaPie(tipo,d){ return M.esLiquida(d)?'Total = litros por ha × área, redondeado a 1 decimal':esMezcla(tipo)?'Total = dosis × área, redondeado a 1 decimal · Agua = L/ha × área':esAbono(tipo)?'Bultos de '+nf(CFG.bulto,0)+' kg · total redondeado sin decimales':'Paquetes/ha = 10.000 ÷ surco ÷ bandereo · voluntarios '+nf(CFG.volunt,0)+' %'; }
function bandaRV(t,g,cont,r){ g.fillStyle=RV.green; g.fillRect(0,0,PW,96); t.F(26,700); t.T('PRODUCCIONES AGRÍCOLAS CAVI S.A.',ML,60,'#fff'); t.T('FORMULACIÓN',MR,60,RV.lime,'right');
  if(NB.prueba){ t.F(18,800); var w=t.W('DATOS DE PRUEBA')+28; t.RR(PW/2-w/2,122,w,34,17,'#FDECEA'); t.T('DATOS DE PRUEBA',PW/2,145,RV.red,'center'); }
  if(cont){ t.F(26,800); t.T(nombreDe(r)+' · continuación',ML,140,RV.ink,'left',640); t.F(24,700); t.T('Formulada: '+fdLarga(r.d.fecha),MR,140,RV.mute,'right',360); t.HL(ML,160,CW); } }
function pieRV(t,g,H,r,ip,np){ var fy=H-PIE; t.HL(ML,fy+6,CW); t.F(20,400); t.T(formulaPie(r.tipo,r.d),ML,fy+44,RV.mute,'left',640); t.T('Generado '+ahora(),ML,fy+76,RV.mute);
  t.F(21,700); t.T('Página '+(ip+1)+' de '+np,MR,fy+44,RV.ink,'right'); }
/* Paginación: alto fijo (PDF, carta 1080×1398) o variable (imagen para WhatsApp, máx. 2400 por imagen) */
function paginar(r,fijo){ var B=bloques(r), ini=104, iniC=176, pags=[], cur=null, H=fijo||2400;
  function nueva(){ cur={b:[],y:pags.length?iniC:ini}; pags.push(cur); }
  nueva();
  B.forEach(function(b,i){ var sig=B[i+1], need=b.h+(b.keep&&sig?sig.h:0); if(cur.y+need>H-PIE-10&&cur.b.length){ nueva(); } cur.b.push({b:b,y:cur.y}); cur.y+=b.h; });
  return pags.map(function(p,ip){ var h=fijo||Math.max(1350,p.y+PIE+16), S=fijo?1.6:1, cv=document.createElement('canvas'); cv.width=Math.round(PW*S); cv.height=Math.round(h*S);
    var g=cv.getContext('2d'); g.scale(S,S); g.fillStyle='#fff'; g.fillRect(0,0,PW,h); g.textBaseline='alphabetic'; var t=rvTools(g);
    bandaRV(t,g,ip>0,r); p.b.forEach(function(x){ x.b.d(t,g,x.y); }); pieRV(t,g,h,r,ip,pags.length); return cv; }); }
function cvJpeg(cv){ return new Promise(function(ok,ko){ cv.toBlob(function(b){ if(!b)return ko(new Error('imagen vacía')); b.arrayBuffer().then(function(buf){ ok({d:new Uint8Array(buf),w:cv.width,h:cv.height}); },ko); },'image/jpeg',0.9); }); }
function pdfTxt(s){ var h='FEFF'; for(var i=0;i<s.length;i++)h+=('000'+s.charCodeAt(i).toString(16).toUpperCase()).slice(-4); return '<'+h+'>'; }
function pdfArmar(imgs,titulo){ /* carta vertical, una imagen por página */
  var enc=new TextEncoder(), parts=[], off=0, xref=[], n=imgs.length, W=612, H=792;
  function put(x){ var b=typeof x==='string'?enc.encode(x):x; parts.push(b); off+=b.length; }
  function obj(k,fn){ xref[k]=off; put(k+' 0 obj\n'); fn(); put('\nendobj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>');});
  var kids=[]; for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
  obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
  obj(3,function(){put('<< /Title '+pdfTxt(titulo)+' /Producer (Formulaciones CAVI) >>');});
  imgs.forEach(function(im,i){ var pg=4+i*3, c=pg+1, x=pg+2, cs='q '+W+' 0 0 '+H+' 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 '+x+' 0 R >> >> /Contents '+c+' 0 R >>');});
    obj(c,function(){put('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');});
    obj(x,function(){put('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');put(im.d);put('\nendstream');}); });
  var tot=3+n*3, xo=off, s='xref\n0 '+(tot+1)+'\n0000000000 65535 f \n';
  for(var k=1;k<=tot;k++)s+=('000000000'+xref[k]).slice(-10)+' 00000 n \n';
  put(s+'trailer\n<< /Size '+(tot+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'}); }
function bajar(blob,nombre){ var url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); },8000); }
function slug(s){ return String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'formula'; }
function nombreImg(r,k,n){ return (r.tec?slug(r.tec)+'_':'')+TIPOS[r.tipo].t+'_'+slug(nombreDe(r))+'_'+(r.d.fecha||'sin-fecha')+(n>1?'_'+(k+1)+'de'+n:'')+'.png'; }
/* Texto para WhatsApp: qué suertes van en el mensaje (para buscar en el chat) y aviso de la 2da fracción de abono */
/* En el mensaje y en la imagen las suertes van por SECTOR del OSA (La Teja 284B), no por hacienda (14-dic-2026) */
function sectorS(s){ var o=s&&s.k&&SUK[s.k]; return (o&&o.sector)||(s&&s.hdaCorta)||''; }
function suertesTxt(rs){ var por={}, orden=[]; rs.forEach(function(r){ suertesDe(r.tipo,r.d).forEach(function(s){ var h=sectorS(s)||'(sin sector)'; if(!por[h]){ por[h]=[]; orden.push(h); } var l=String(s.lote)+(s.tablon?' '+s.tablon:''); if(por[h].indexOf(l)<0)por[h].push(l); }); });
  return orden.map(function(h){ return h+' '+y_(por[h]); }).join(' · '); }
function mensajeDe(rs,tec){ var L=[], hoy=fdc(hoyISO()), TT={herbicida:'🌿 Herbicida',bioestimulacion:'🍃 Bioestimulación',insecticida:'🐛 Insecticida',abono:'🧪 Abono',refuerzo:'💪 Refuerzo',siembra:'🌱 Paquetes para siembra'};
  rs.forEach(function(r){ var ua=ultAjuste(r.d); if(!ua)return;
    L.push('⚠️ *FÓRMULA AJUSTADA* · '+TIPOS[r.tipo].t+(etapaDe(r)?' '+ETAPAS[etapaDe(r)].toLowerCase():'')+' · suertes '+suertesTxt([r])+' (formulada '+fdc(r.d.fecha)+', ajustada '+fdc(ua.f)+'): '+ua.cambios.join('; ')+'. Reemplaza la que se envió antes.'); });
  if(L.length)L.push('');
  L.push('*Formulaciones Zona Norte*'+(tec&&tec!==SINTEC?' · para '+tec:'')+' · '+hoy);
  var tipos=['herbicida','bioestimulacion','insecticida','abono','refuerzo','siembra'].filter(function(t){ return rs.some(function(r){ return r.tipo===t; }); });
  L.push(rs.every(function(r){ return r.tipo==='siembra'; })?'Este mensaje contiene paquetes para siembra y fungicida requerido:':'Este mensaje contiene fórmulas de:');
  tipos.forEach(function(t){ var de=rs.filter(function(r){ return r.tipo===t; });
    (t==='herbicida'?['pre','pos','']:['']).forEach(function(e){ var g=t==='herbicida'?de.filter(function(r){ return etapaDe(r)===e; }):de; if(!g.length)return;
      var fm=t==='refuerzo'?g.map(function(r){ return formaR(r.d); }).filter(function(x,i,a){ return x&&a.indexOf(x)===i; }):[];
      L.push(TT[t]+(e?' '+ETAPAS[e].toLowerCase():'')+(fm.length?' ('+y_(fm).toLowerCase()+')':'')+' · suertes '+suertesTxt(g)+' · formulada'+(g.length>1?'s':'')+' '+y_(g.map(function(r){ return fdc(r.d.fecha); }).filter(function(x,i,a){ return a.indexOf(x)===i; })));
      g.filter(function(r){ return r.d.parte; }).forEach(function(r){ var p=parteInfo(r); L.push('   • '+(rs.length>1?nombreBase(r)+' · ':'')+parteTxt(r)+(p.donde?': '+p.donde:'')+(esMezcla(t)?' ('+aplTxt(r.d)+')':'')); }); }); });
  rs.filter(function(r){ return esAbono(r.tipo)&&r.d.apl2; }).forEach(function(r){ var c=calc('abono',r.d), ps=c.productos.filter(function(p){ return p.b2!=null&&p.tot2; });
    if(!ps.length)return;
    L.push(''); L.push('⚠️ *SEGUNDA FRACCIÓN DE '+TIPOS[r.tipo].t.toUpperCase()+' · '+suertesTxt([r])+'*: esta parte NO se aplica ahora. Tome nota para la próxima aplicación (2da Manual): '+ps.map(function(p){ return p.n+' '+nf(p.tot2,0)+' bultos'; }).join(', ')+'.'); });
  return L.join('\n'); }
function aRegistros(l){ return l.map(function(x){ return typeof x==='string'?regDe(x):x; }).filter(Boolean); }
/* Botón único «Compartir o descargar»: enviar por WhatsApp (celular) o descargar, imagen o PDF */
function puedeCompartir(){ try{ return !!(navigator.canShare&&window.File&&navigator.canShare({files:[new File([new Blob(['x'])],'a.png',{type:'image/png'})]})); }catch(e){ return false; } }
function menuEnviar(ids,opt){ opt=opt||{}; var sh=puedeCompartir(), una=ids.length===1&&typeof ids[0]==='string'&&!opt.tec?regDe(ids[0]):null, todas=una&&una.d.parte?hermanas(una.d.parte.g).map(function(x){ return x.id; }):[];
  function op(a,ic,t,sub){ return '<button class="op-env" data-m="'+a+'">'+I(ic)+'<span><b>'+t+'</b><small>'+sub+'</small></span></button>'; }
  var v=velo(cab('Compartir o descargar','El mensaje para WhatsApp va listo para buscar las suertes')+(todas.length>1?'<label class="sw"><input type="checkbox" id="env-p" checked> Enviar las '+todas.length+' partes juntas</label>':'')+'<div class="ops-env">'+
    (sh?op('share-img','compartir','Enviar imagen','Abre WhatsApp u otra app con la imagen y el mensaje')+op('share-pdf','compartir','Enviar PDF','Abre WhatsApp u otra app con el PDF y el mensaje'):'')+
    op('png','img','Descargar imagen','Queda guardada en el equipo')+op('pdf','pdf','Descargar PDF','Hoja carta, para imprimir o guardar')+
    op('ver','ojo','Ver antes y copiar el mensaje','Vista previa con el texto para WhatsApp')+'</div>','centro');
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-m]'); if(!b)return; var m=b.getAttribute('data-m'), cp=v.querySelector('#env-p'); if(cp&&cp.checked)ids=todas; v.remove();
    var o=Object.assign({},opt);
    if(m==='share-img'){ o.auto='share'; vistaPrevia(ids,'img',o); } else if(m==='share-pdf'){ o.auto='share'; vistaPrevia(ids,'pdf',o); }
    else if(m==='png'){ o.auto='png'; vistaPrevia(ids,'img',o); } else if(m==='pdf'){ o.auto='pdf'; vistaPrevia(ids,'pdf',o); } else vistaPrevia(ids,'img',o); }); }
function vistaPrevia(ids,fmt,opt){ opt=opt||{}; var rs=aRegistros(ids); if(!rs.length){ toast('Elija al menos una fórmula.'); return; }
  var pdf=fmt==='pdf', imgs=[]; rs.forEach(function(r){ var p=paginar(r,pdf?1398:0); p.forEach(function(cv,k){ imgs.push({cv:cv,r:r,k:k,n:p.length}); }); });
  var tec=opt.tec||(rs.every(function(r){ return r.tec&&r.tec===rs[0].tec; })?rs[0].tec:''), msj=mensajeDe(rs,tec);
  var titulo=rs.length===1?nombreDe(rs[0]):'Formulaciones Zona Norte', base=(tec?'Formulaciones_'+slug(tec)+'_'+hoyISO():(rs.length===1?TIPOS[rs[0].tipo].t+'_'+slug(nombreDe(rs[0]))+'_'+(rs[0].d.fecha||''):'Formulaciones_ZonaNorte_'+hoyISO()));
  var comparte=navigator.canShare&&window.File&&(function(){ try{ return navigator.canShare({files:[new File([new Blob(['x'])],pdf?'a.pdf':'a.png',{type:pdf?'application/pdf':'image/png'})]}); }catch(e){ return false; } })();
  var v=velo(cab('Vista previa'+(tec?' · '+esc(tec):''),rs.length+(rs.length===1?' recomendación':' recomendaciones')+' · '+imgs.length+(pdf?(imgs.length===1?' página carta':' páginas carta'):(imgs.length===1?' imagen':' imágenes')))+
    '<div class="msj"><div class="msj-t"><b>Mensaje para WhatsApp</b><span class="ayuda">'+(comparte?'Va con la imagen al tocar Compartir. ':'')+'Sirve para buscar estas suertes en el chat.</span></div><pre>'+esc(msj)+'</pre><button class="btn" data-f="copiar">'+I('copiar')+' Copiar mensaje</button></div>'+
    '<div class="prev" style="display:grid;gap:12px">'+imgs.map(function(x,i){ return '<img alt="'+(pdf?'Página ':'Imagen ')+(i+1)+'" src="'+x.cv.toDataURL('image/jpeg',0.75)+'">'; }).join('')+'</div>'+
    '<div class="acc"><button class="btn" data-cerrar>Volver</button>'+(comparte?'<button class="btn" data-f="share">'+I('compartir')+' Compartir'+(pdf?' PDF':' imagen')+'</button>':'')+
    (pdf?'<button class="btn pri" data-f="pdf">'+I('pdf')+' Descargar PDF</button>':'<button class="btn pri" data-f="png">'+I('img')+(imgs.length>1?' Descargar imágenes ('+imgs.length+')':' Descargar imagen')+'</button>')+'</div>','ancha');
  function pdfBlob(){ return Promise.all(imgs.map(function(x){ return cvJpeg(x.cv); })).then(function(im){ return pdfArmar(im,tec?'Formulaciones · '+tec:titulo); }); }
  if(opt.auto)setTimeout(function(){ var b=v.querySelector('[data-f="'+opt.auto+'"]'); if(b)b.click(); },60);
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-f]'); if(!b)return; var f=b.getAttribute('data-f');
    if(f==='copiar'){ (navigator.clipboard?navigator.clipboard.writeText(msj):Promise.reject()).then(function(){ toast('Mensaje copiado: péguelo en WhatsApp'); },function(){ toast('No se pudo copiar; selecciónelo y cópielo a mano.'); }); return; }
    if(f==='pdf'){ pdfBlob().then(function(bl){ bajar(bl,base+'.pdf'); toast('PDF descargado'); if(opt.auto)v.remove(); }); return; }
    if(f==='share'){ var pf=pdf?pdfBlob().then(function(bl){ return [new File([bl],base+'.pdf',{type:'application/pdf'})]; }):
        Promise.all(imgs.map(function(x){ return new Promise(function(ok){ x.cv.toBlob(function(bl){ ok(new File([bl],nombreImg(x.r,x.k,x.n),{type:'image/png'})); },'image/png'); }); }));
      pf.then(function(files){ if(navigator.clipboard)navigator.clipboard.writeText(msj).catch(function(){});
        navigator.share({files:files,text:msj,title:titulo}).then(function(){ if(opt.auto)v.remove(); },function(e){ if(e&&e.name!=='AbortError')toast('Toque «Compartir» para enviar.'); }); }); return; }
    var i=0; (function sig(){ if(i>=imgs.length){ toast(imgs.length>1?imgs.length+' imágenes descargadas':'Imagen descargada'); if(opt.auto)v.remove(); return; } var x=imgs[i++]; x.cv.toBlob(function(bl){ bajar(bl,nombreImg(x.r,x.k,x.n)); setTimeout(sig,400); },'image/png'); })(); }); }

/* ---------------- Técnicos: filtro, poner a mano y reporte por técnico ---------------- */
function selTecHTML(){ var l=listaTecnicos(), hay=registros().some(function(r){ return tecsDe(r).indexOf(SINTEC)>=0; });
  return '<select class="sel" id="f-tec" aria-label="Técnico"><option value="">Todos los técnicos</option>'+l.map(function(t){ return '<option'+(U.tec===t?' selected':'')+'>'+esc(t)+'</option>'; }).join('')+
    (hay?'<option value="'+SINTEC+'"'+(U.tec===SINTEC?' selected':'')+'>'+SINTEC+'</option>':'')+'</select>'; }
function asignarTec(id){ var r=regDe(id); if(!r)return; var ed=puede(), l=listaTecnicos(), ss=suertesDe(r.tipo,r.d), vistos={}, filas=[];
  ss.forEach(function(s){ var t=tecS(s); if(vistos[t.k])return; vistos[t.k]=1; filas.push({s:s,t:t}); });
  var v=velo(cab('Técnico de cada suerte',esc(nombreDe(r))+' · el técnico sale de la lista de técnicos del Inventario (o de Riegos); si no aparece, póngalo aquí')+
    '<div class="tw"><table class="t apila"><thead><tr><th>Suerte</th><th>Técnico</th><th>De dónde sale</th></tr></thead><tbody>'+filas.map(function(x,i){ var t=x.t;
      return '<tr><td><b>'+esc(x.s.lote)+'</b> '+esc(x.s.hdaCorta||'')+'</td><td data-l="Técnico">'+(ed&&t.src!=='lista'?'<select class="sel" data-i="'+i+'"><option value="">— '+SINTEC+' —</option>'+l.map(function(n){ return '<option'+(t.t===n?' selected':'')+'>'+esc(n)+'</option>'; }).join('')+'<option value="__otro">Otro (escribir)…</option></select><input class="in" data-o="'+i+'" placeholder="Nombre del técnico" hidden>':esc(t.t||SINTEC))+'</td>'+
        '<td class="ayuda" data-l="De dónde sale">'+(t.src==='lista'?'Lista de técnicos (Inventario)':t.src==='riegos'?'Riegos':t.src==='sector'?'Sector '+esc(t.sec)+' (no está en Riegos)':t.src==='manual'?'Puesto a mano aquí':'No está en Riegos')+'</td></tr>'; }).join('')+'</tbody></table></div>'+
    '<p class="ayuda" style="margin:0">Lo que se pone aquí solo cambia Formulaciones (no toca la app de Riegos) y vale para todas las fórmulas de esa suerte.</p>'+
    (ed?'<div class="acc"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" data-g>'+I('ok')+' Guardar</button></div>':''),'ancha');
  v.addEventListener('change',function(ev){ var e=ev.target; if(e.hasAttribute('data-i')){ var o=v.querySelector('[data-o="'+e.getAttribute('data-i')+'"]'); o.hidden=e.value!=='__otro'; if(!o.hidden)o.focus(); } });
  v.addEventListener('click',function(ev){ if(!ev.target.closest('[data-g]'))return; var cfg=M.config(E&&E.config); cfg.tecnicos=Object.assign({},cfg.tecnicos);
    filas.forEach(function(x,i){ var sel=v.querySelector('[data-i="'+i+'"]'); if(!sel)return; var val=sel.value==='__otro'?v.querySelector('[data-o="'+i+'"]').value.trim():sel.value, k=x.t.k;
      if(!val||val===TR[k])delete cfg.tecnicos[k]; else cfg.tecnicos[k]=val; });
    NB.guardarConfig(cfg); recalcular(); v.remove(); render(); toast('Técnicos guardados'); }); }
/* Fórmulas (partidas) de un técnico */
function deTecnico(tec){ return registros().filter(function(r){ return tecsDe(r).indexOf(tec)>=0; }).map(function(r){ return partir(r,tec); })
  .sort(function(a,b){ var fa=a.d.fecha||'', fb=b.d.fecha||''; return fa<fb?1:fa>fb?-1:0; }); }
function haceDias(n){ var d=new Date(); d.setDate(d.getDate()-n); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function reportePorTec(){ var l=listaTecnicos(); if(registros().some(function(r){ return tecsDe(r).indexOf(SINTEC)>=0; }))l.push(SINTEC);
  if(!l.length){ toast('Todavía no hay técnicos: se toman de Riegos.'); return; }
  var st={tec:U.tec&&l.indexOf(U.tec)>=0?U.tec:l[0],desde:haceDias(7),sel:null};
  var v=velo(cab('Reporte por técnico','Cada técnico recibe solo sus suertes, con los totales de su área')+'<div id="rt"></div>','ancha');
  function pintar(){ var fs=deTecnico(st.tec); if(!st.sel){ st.sel={}; fs.forEach(function(r){ if(r.d.fecha&&r.d.fecha>=st.desde)st.sel[r.id]=1; }); }
    var n=fs.filter(function(r){ return st.sel[r.id]; }).length;
    v.querySelector('#rt').innerHTML='<div class="fila-b" style="flex-wrap:wrap;gap:12px;align-items:end"><label class="campo" style="flex:1;min-width:220px"><span>Técnico</span><select class="sel" id="rt-tec">'+l.map(function(t){ return '<option'+(t===st.tec?' selected':'')+'>'+esc(t)+'</option>'; }).join('')+'</select></label>'+
      '<label class="campo"><span>Formuladas desde</span><input class="in" type="date" id="rt-desde" value="'+st.desde+'"></label></div>'+
      '<p class="ayuda" style="margin:0">'+n+' de '+fs.length+' fórmulas elegidas · toque para quitar o agregar.</p>'+
      '<div class="rt-l">'+(fs.length?fs.slice(0,80).map(function(r){ return '<label class="rt-f tipo-'+r.tipo+'"><input type="checkbox" data-id="'+esc(r.id)+'"'+(st.sel[r.id]?' checked':'')+'><span><b>'+esc(nombreDe(r))+'</b><small>'+esc(TIPOS[r.tipo].t)+' · formulada '+esc(fdc(r.d.fecha))+' · '+esc(areaTxt(r))+(r.parcial?' (de '+r.parcial.de+')':'')+'</small><small>'+esc(dondeTxt(r))+'</small></span></label>'; }).join(''):'<p class="ayuda">Este técnico no tiene fórmulas.</p>')+'</div>'+
      '<div class="acc"><button class="btn" data-r="todos" title="Un PDF por técnico con lo formulado desde la fecha">'+I('pdf')+' PDF todos los técnicos</button><button class="btn" data-r="pdf"'+(n?'':' disabled')+'>'+I('pdf')+' PDF</button><button class="btn pri" data-r="img"'+(n?'':' disabled')+'>'+I('img')+' Imagen</button></div>'; }
  v.addEventListener('change',function(ev){ var e=ev.target; if(e.id==='rt-tec'){ st.tec=e.value; st.sel=null; } else if(e.id==='rt-desde'){ st.desde=e.value||haceDias(7); st.sel=null; } else if(e.hasAttribute('data-id')){ if(e.checked)st.sel[e.getAttribute('data-id')]=1; else delete st.sel[e.getAttribute('data-id')]; } pintar(); });
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-r]'); if(!b||b.disabled)return; var a=b.getAttribute('data-r');
    if(a==='todos'){ v.remove(); pdfTodos(st.desde,l); return; }
    var rs=deTecnico(st.tec).filter(function(r){ return st.sel[r.id]; }); v.remove(); vistaPrevia(rs,a,{tec:st.tec}); });
  pintar(); }
/* Un PDF por técnico con sus fórmulas formuladas desde una fecha */
function pdfTodos(desde,l){ var tareas=l.map(function(t){ return {t:t,rs:deTecnico(t).filter(function(r){ return r.d.fecha&&r.d.fecha>=desde; })}; }).filter(function(x){ return x.rs.length; });
  if(!tareas.length){ toast('No hay fórmulas desde el '+fdc(desde)+'.'); return; }
  toast('Armando '+tareas.length+(tareas.length===1?' PDF…':' PDF, uno por técnico…')); var i=0;
  (function sig(){ if(i>=tareas.length){ toast(tareas.length+(tareas.length===1?' PDF descargado':' PDF descargados, uno por técnico')); return; } var x=tareas[i++], cvs=[];
    x.rs.forEach(function(r){ paginar(r,1398).forEach(function(cv){ cvs.push(cv); }); });
    Promise.all(cvs.map(cvJpeg)).then(function(im){ bajar(pdfArmar(im,'Formulaciones · '+x.t),'Formulaciones_'+slug(x.t)+'_'+hoyISO()+'.pdf'); setTimeout(sig,700); }); })(); }

/* ---------------- Menús y eventos del inicio ---------------- */
function menuMas(b){ var ed=puede(); menu(b,
  (ed?'<button data-m="nueva"><span><b>Nueva formulación</b><small>Herbicida, bioestimulación, insecticida, abono, refuerzo o siembra</small></span></button>':'')+
  '<button data-m="portec"><span><b>Reporte por técnico</b><small>Imagen o PDF con las suertes de cada técnico</small></span></button>'+
  '<button data-m="cat"><span><b>Catálogo de productos</b><small>Unidades, grados y acondicionador'+(ed?'':' (solo ver)')+'</small></span></button>'+
  '<button data-m="calc"><span><b>Cómo se calcula</b><small>Reglas de los totales</small></span></button>'+
  (ed?'<button data-m="hist"><span><b>Cargar historial del Excel</b><small>Fórmulas de 2026 del cuadro de formulaciones</small></span></button>':'')+
  '<button data-m="sync"><span><b>Actualizar ahora</b><small>Bajar el OSA y las fórmulas</small></span></button>'+
  (window.CLAPP&&window.CLAPP.cambiarClave?'<button data-m="clave"><span><b>Cambiar contraseña</b></span></button>':'')+
  '<button data-m="salir"><span><b>Cerrar sesión</b></span></button>',
  function(m){ if(m==='nueva')abrirEditor({}); if(m==='portec')reportePorTec(); if(m==='cat')catalogo(); if(m==='calc')comoSeCalcula(); if(m==='hist')importarHistorial(); if(m==='sync')NB.sincronizar();
    if(m==='clave')window.CLAPP.cambiarClave(); if(m==='salir')window.CLAPP.salir(); }); }
var tq2=null;
app.addEventListener('input',function(ev){ if(ev.target.id==='f-q'){ U.q=ev.target.value; clearTimeout(tq2); tq2=setTimeout(function(){ guardarU(); render(); },250); } });
app.addEventListener('change',function(ev){ if(ev.target.id==='f-orden'){ U.orden=ev.target.value; guardarU(); render(); } if(ev.target.id==='f-tec'){ U.tec=ev.target.value; SEL=SEL&&[]; guardarU(); render(); } if(ev.target.id==='f-etapa'){ U.etapa=ev.target.value; SEL=SEL&&[]; guardarU(); render(); } });
app.addEventListener('click',function(ev){
  var t=ev.target.closest('button,[data-ver]'); if(!t||t.disabled)return; var a=t.getAttribute('data-a');
  if(t.hasAttribute('data-tab')){ U.tab=t.getAttribute('data-tab'); guardarU(); render(); return; }
  if(t.hasAttribute('data-asig')){ asignarTec(t.getAttribute('data-asig')); return; }
  if(t.hasAttribute('data-copiar')){ abrirEditor({copiaDe:t.getAttribute('data-copiar')}); return; }
  if(t.hasAttribute('data-img')){ vistaPrevia([t.getAttribute('data-img')],'img'); return; }
  if(t.hasAttribute('data-ver2')){ detalle(t.getAttribute('data-ver2')); return; }
  if(t.hasAttribute('data-opc')){ var id=t.getAttribute('data-opc'); menu(t,'<button data-m="ver"><b>Ver</b></button><button data-m="img"><b>Descargar imagen</b></button><button data-m="pdf"><b>Descargar PDF</b></button>'+(esMezcla((regDe(id)||{}).tipo)?'<button data-m="aplic"><b>Cambiar aplicación</b></button>':'')+'<button data-m="editar"><b>Editar</b></button><button data-m="borrar" style="color:var(--error)"><b>Borrar</b></button>',
      function(m){ if(m==='ver')detalle(id); if(m==='img'||m==='pdf')vistaPrevia([id],m); if(m==='aplic')cambiarAplic(id); if(m==='editar')abrirEditor({id:id}); if(m==='borrar')borrar(id); }); return; }
  if(t.hasAttribute('data-ver')){ var k=t.getAttribute('data-ver'); if(SEL){ var i=SEL.indexOf(k); if(i>=0)SEL.splice(i,1); else SEL.push(k); render(); } else detalle(k); return; }
  if(a==='nueva')abrirEditor({});
  else if(a==='menu'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; }
  else if(a==='mas')menuMas(t);
  else if(a==='portec')reportePorTec();
  else if(a==='tecno'){ U.tec=''; guardarU(); render(); }
  else if(a==='red'){ toast(NB.pendientes()?'Las fórmulas se guardan en este equipo y se suben solas cuando haya señal.':'Todo guardado en la base de datos.'); NB.sincronizar(); }
  else if(a==='descargar'){ SEL=[]; render(); toast('Toque las fórmulas que van en el reporte.'); }
  else if(a==='selno'){ SEL=null; render(); }
  else if(a==='selimg'||a==='selpdf'){ if(!SEL||!SEL.length){ toast('Elija al menos una fórmula.'); return; } var l=aRegistros(SEL.slice()); if(U.tec)l=l.map(function(r){ return partir(r,U.tec); }); vistaPrevia(l,a==='selpdf'?'pdf':'img',U.tec?{tec:U.tec}:null); }
  else if(a==='qno'){ U.q=''; guardarU(); render(); }
  else if(a==='buscar'){ var q=document.getElementById('f-q'); if(q){ q.scrollIntoView({block:'center'}); q.focus(); } }
  else if(a==='borrador')abrirEditor({borrador:true});
  else if(a==='sinborrador'){ escribir(KB,null); render(); }
});

/* ---------------- Conexión con acceso.js y nube.js ---------------- */
NB.conectar({
  estado:function(){ pintarRed(); },
  cambio:function(){ recalcular(); if(!ED&&!document.querySelector('.velo'))render(); },
  aviso:function(m){ toast(m); },
  sesionVencida:function(){ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }
});
window.FOR={
  open:function(){ ABIERTO=true; app.hidden=false; recalcular(); render(); NB.sincronizar(); },
  refrescar:function(){ recalcular(); if(!ED)render(); },
  ocultar:function(){ ABIERTO=false; app.hidden=true; }
};
})();
