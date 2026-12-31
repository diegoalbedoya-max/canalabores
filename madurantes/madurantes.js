/* Madurantes CAVI · pantalla (app independiente, creada 2026-12-12). Diseño: DISENO.md. Cálculos: motor.js. Base: nube.js.
   Qué hace: con el OSA vigente del Inventario (Zona Norte, Zona Sur o ambas) calcula por suerte la fecha de cosecha estimada, la fecha de madurante
   y las dosis (Trinexapac, Fluazifop, seca y húmeda; Boro), permite digitar o cargar de Excel el TCH presupuestado y la renovación,
   y descarga el reporte en PDF o imagen y el OSA con las columnas nuevas en Excel. */
(function(){
"use strict";
var M=window.MOTOR, NB=window.NUBE, app=document.getElementById('app');
var MESES=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
var MESESL=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
var EST={vencido:'Vencido',semana:'Próx. 7 días',urgente:'Próx. 14 días',proximo:'Próximo',programado:'Programado',renov:'Renovación',sin:'Sin fecha',aplicada:'Aplicada',restr:'Con restricción'};
function estTxt(o){ var a=o.ap==='parcial'?'Aplicada parcial':'Aplicada'; return o.estado==='aplicada'?a+(o.atrasada?' · cosecha atrasada':''):EST[o.estado]; }
var KU='canalabores-madurantes-ui';

/* ---------------- Utilidades ---------------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function nf(v,d){ if(v==null||v===''||isNaN(v))return '—'; return Number(v).toLocaleString('es-CO',{minimumFractionDigits:d||0,maximumFractionDigits:d||0}); }
function fd(s){ if(s==null||isNaN(s))return '—'; var d=M.fechaDe(s); return d.getUTCDate()+' '+MESES[d.getUTCMonth()].toLowerCase()+' '+d.getUTCFullYear(); }
function fdn(s){ if(s==null||isNaN(s))return ''; var d=M.fechaDe(s); return ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+d.getUTCFullYear(); }
function hoyISO(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function ahora(){ var d=new Date(); return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
function leer(k,d){ try{ var t=localStorage.getItem(k); return t?JSON.parse(t):d; }catch(e){ return d; } }
function escribir(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function puede(){ try{ return !!(window.CLAPP&&window.CLAPP.puede&&window.CLAPP.puede('editar')); }catch(e){ return false; } }
function I(n,c){ var P={
  salir:'<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>', lineas:'<path d="M4 6h16M4 12h16M4 18h16"/>', lista:'<path d="M8 6h12M8 12h12M8 18h12M4 6v.1M4 12v.1M4 18v.1"/>', barras:'<path d="M4 20h16M7 20v-7M12 20V5M17 20v-11"/>', buscar:'<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>', ajuste:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', atras:'<path class="at" d="M15 5l-7 7 7 7"/>',
  menu:'<rect x="4" y="4" width="4" height="4"/><rect x="10" y="4" width="4" height="4"/><rect x="16" y="4" width="4" height="4"/><rect x="4" y="10" width="4" height="4"/><rect x="10" y="10" width="4" height="4"/><rect x="16" y="10" width="4" height="4"/><rect x="4" y="16" width="4" height="4"/><rect x="10" y="16" width="4" height="4"/><rect x="16" y="16" width="4" height="4"/>',
  bajar:'<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', subir:'<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>', nube:'<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>',
  mas:'<circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>', cerrar:'<path d="M6 6l12 12M18 6L6 18"/>',
  engr:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', abajo:'<path d="M6 9l6 6 6-6"/>',
  filtro:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', excel:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 12l6 6M15 12l-6 6"/>', pdf:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 14h6M9 18h4"/>',
  img:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>', sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  gota:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>', alerta:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', ojo:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tabla:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>', recargar:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>', reloj:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'
  }; return '<svg class="i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||'')+'</svg>'; }

/* ---------------- Estado ---------------- */
var E=null, R={cfg:M.config(null),filas:[]}, VIS=[], ABIERTO=false, cfgTimer=null, ultimaCarga=null;
var U=Object.assign({tab:'prog',zona:'norte',planta:'',verFluaz:false,verBoro:false,q:'',hda:'',mes:'',est:'todos',ocultarRen:true,orden:'fMad',desc:false,parAbierto:false,parLocal:null,sel:null},leer(KU,{}));
if(U.est==='vencido')U.est='atr'; if(['todos','atr','m0','m1','mas','aplicada','restr'].indexOf(U.est)<0)U.est='todos';
U.sel=null; U.parAbierto=false; U.filAb=false;
function guardarU(){ escribir(KU,{tab:U.tab,zona:U.zona,verFluaz:U.verFluaz,verBoro:U.verBoro,q:U.q,hda:U.hda,planta:U.planta,mes:U.mes,est:U.est,ocultarRen:U.ocultarRen,orden:U.orden,desc:U.desc,parLocal:U.parLocal}); }
/* Parámetros: los del jefe se guardan en la base (predeterminados de todos); los demás solo cambian su vista */
function cfgEfectiva(){ var c=M.config(E&&E.config); if(!puede()&&U.parLocal)['plantilla','soca','semanas','anio'].forEach(function(k){ if(U.parLocal[k]!=null)c[k]=U.parLocal[k]; }); return c; }
function recalcular(){ E=NB.estado(); var e2=E?Object.assign({},E,{config:cfgEfectiva()}):null; R=M.calcular(e2); zonaOk(); filtrar(); }
/* Zonas (12-dic-2026, él: «como jefe de zona norte y dueño de la app puedo ver todas las suertes de las dos zonas»). Lo que cada usuario ve lo limita la base (RLS por alcance). */
function zonasHay(){ var z={}; (R&&R.filas||[]).forEach(function(o){ if(o.zona)z[o.zona]=1; }); return z; }
function zonaOk(){ var z=zonasHay(); if(U.zona==='sur'&&!z['Zona Sur'])U.zona='norte'; if(U.zona==='norte'&&!z['Zona Norte']&&z['Zona Sur'])U.zona='sur'; }
function enZona(o){ if(U.zona==='todas')return true; return o.zona===(U.zona==='sur'?'Zona Sur':'Zona Norte'); }
function zonaTxt(){ return U.zona==='todas'?'Zonas Norte y Sur':U.zona==='sur'?'Zona Sur':'Zona Norte'; }
function zonaArch(){ return U.zona==='todas'?'ZonasNorteSur':U.zona==='sur'?'ZonaSur':'ZonaNorte'; }
function enAnio(o){ return enZona(o)&&!o.excluida&&o.anio===R.cfg.anio; } /* las de renovación no salen (él, 31-dic-2026) */
/* Botón en que sale cada suerte (él, 26-dic-2026): atrasadas, mes actual, mes siguiente, más adelante, aplicadas o con restricción */
function grupoEst(o){ if(o.estado==='vencido')return 'atr'; if(/^(aplicada|restr|renov|sin)$/.test(o.estado))return o.estado; var k=perMeses().indexOf(mesKey(o)); return k<0?'mas':'m'+k; }
function mesKey(o){ if(o.fMad==null)return ''; var d=M.fechaDe(o.fMad); return d.getUTCFullYear()+'-'+('0'+(d.getUTCMonth()+1)).slice(-2); }
function mesTxt(k,largo){ if(!k)return '—'; var p=k.split('-'); return (largo?MESESL:MESES)[+p[1]-1]+' '+p[0]; }
function base(){ return R.filas.filter(enAnio); }
function pasaFiltros(o){ var q=U.q.trim().toUpperCase();
  if(U.hda&&o.hda!==U.hda)return false;
  if(U.planta&&(o.planta||'(sin planta)')!==U.planta)return false;
  if(U.mes&&mesKey(o)!==U.mes)return false;
  return !(q&&String(o.lote).toUpperCase().indexOf(q)<0&&String(o.suerte||'').toUpperCase().indexOf(q)<0&&String(o.variedad||'').toUpperCase().indexOf(q)<0); }
function pasaEst(o){ if(U.est==='todos')return true; if(U.est==='urgvenc')return /^(vencido|semana|urgente)$/.test(o.estado); if(U.est==='sindosis')return sinDosis(o); return grupoEst(o)===U.est; }
function filtrar(){
  VIS=U.est==='div'?porDividir().filter(pasaFiltros):base().filter(function(o){ return pasaFiltros(o)&&pasaEst(o); });
  var c=COLS.filter(function(x){return x.k===U.orden;})[0]||COLS[0], s=U.desc?-1:1;
  VIS.sort(function(a,b){ var x=c.ord?c.ord(a):a[c.k], y=c.ord?c.ord(b):b[c.k];
    if(x==null&&y==null)return a.i-b.i; if(x==null)return 1; if(y==null)return -1;
    return (typeof x==='string'?x.localeCompare(y,'es',{numeric:true}):x-y)*s||a.i-b.i; });
}
/* Suma solo lo que se madura (haM). Semillero (haSem) y restricción (haRes) van aparte (26-dic-2026) */
function totales(l){ var t={n:0,ha:0,ts:0,th:0,fs:0,fh:0,b:0,ep:0,sinD:0,sinT:0,sinV:0,haSem:0,haRes:0,nRes:0};
  l.forEach(function(o){ if(o.excluida)return; t.haSem+=o.haSem; t.haRes+=o.haRes; if(o.ap==='no'){ t.nRes++; return; } t.n++; t.ha+=o.haM; if(o.fAplica==null){ ['ts','th','fs','fh'].forEach(function(k){ if(o[k]!=null)t[k]+=o[k]*o.haM; }); if(o.b!=null)t.b+=o.b*o.haM/1000; }
    if(o.edadPond!=null)t.ep+=o.edadPond*o.haM; if(o.tch==null)t.sinT++; else if(!o.dosis)t.sinV++; });
  t.ep=t.ha?t.ep/t.ha:null; t.sinD=t.sinT+t.sinV; return t; }

/* ---------------- Columnas de la tabla ---------------- */
function lit(o,k){ return o[k]==null||o.ap==='no'?'<span class="falta" title="'+esc(M.faltaDosis(o,k))+'">—</span>':nf(o[k],1); }
/* Variedad completa, sin partir un nombre; las dobles en dos renglones (él, 26-dic-2026) */
function vari(v){ return String(v==null?'':v).split('/').map(function(x,i,a){ return '<span class="vr">'+esc(x)+(i<a.length-1?'/':'')+'</span>'; }).join('<wbr>'); }
function edCl(e){ return e>=14?'e4':e>=12?'e3':e>=10?'e2':'e1'; }
function edad(o){ return o.edad==null||o.renovOSA?'—':'<span class="ed '+edCl(Math.round(o.edad*10)/10)+'">'+nf(o.edad,1)+'</span>'; }
/* Semana de aplicación (él, 26-dic-2026): lunes a domingo; la que cruza de año dice sus fechas */
function semRango(s){ var l=Math.floor(s)-((M.fechaDe(s).getUTCDay()+6)%7), f=function(x){ var d=M.fechaDe(x); return d.getUTCDate()+' '+MESES[d.getUTCMonth()].toLowerCase(); }; return {t:f(l)+' al '+f(l+6),cruza:M.fechaDe(l).getUTCFullYear()!==M.fechaDe(l+6).getUTCFullYear()}; }
function semana(s,siempre){ if(s==null)return ''; var r=semRango(s); return '<span class="sm">Sem '+semIso(s)[0]+'</span>'+(r.cruza||siempre?'<small class="rs">'+r.t+'</small>':''); }
var COLS=[
 {k:'lote',t:'Lote',n:'lote',l:1,fx:1,ord:function(o){return o.hdaCorta+' '+String(o.lote).padStart(6,'0');},h:function(o){return '<b>'+esc(o.lote)+'</b><small>'+esc([o.suerte,o.sector||o.hdaCorta].filter(Boolean).join(' · '))+'</small>';},cl:'lote'},
 {k:'area',t:'Área<br>(ha)',n:'área',cl:'r',h:function(o){return '<b>'+nf(o.area,2)+'</b>';}},
 {k:'variedad',t:'Variedad',n:'variedad',l:1,cl:'va',h:function(o){return vari(o.variedad);}},
 {k:'cortes',t:'Cortes',n:'cortes',h:function(o){return o.plantilla?'<span class="pt">Plantilla</span>':o.cortes;}},
 {k:'fuc',t:'Última<br>cosecha',n:'última cosecha',g:'Cosecha',cl:'nw',h:function(o){return fd(o.fuc)+(o.cosApp?' <span title="Cosecha registrada en el Inventario">✱</span>':'');}},
 {k:'edad',t:'Edad actual<br>(meses)',n:'edad actual',g:'Cosecha',h:edad},
 {k:'fEst',t:'Cosecha<br>estimada',n:'cosecha estimada',g:'Cosecha',cl:'nw',h:function(o){return '<b>'+fd(o.fEst)+'</b>';}},
 {k:'edadPond',t:'Edad cosecha<br>(meses)',n:'edad de cosecha',g:'Cosecha',h:function(o){return nf(o.edadPond,1);}},
 {k:'tch',t:'TCH ppto.',n:'TCH presupuestado',g:'Presupuesto',h:function(o){ var ed=puede(); if(!ed)return o.tch==null?'<span class="falta">—</span>':nf(o.tch,0)+(o.pend?' '+I('reloj','s pend'):'');
   return '<input class="tch'+(o.fuenteTch==='app'?' app':'')+'" data-tch="'+esc(o.k)+'" inputmode="decimal" value="'+(o.tch==null?'':esc(o.tch))+'" aria-label="TCH presupuestado lote '+esc(o.lote)+'" title="'+(o.fuenteTch==='app'?'Digitado en Madurantes':o.fuenteTch==='ppto'?'PPTO 2027 del Inventario':'Sin TCH')+'">'+(o.pend?' '+I('reloj','s pend'):''); }},
 {k:'renov',t:'Renovación',n:'renovación',g:'Presupuesto',ord:function(o){return (o.renov||o.renovOSA)?1:0;},h:function(o){ return (o.renov||o.renovOSA)?'<b class="ren-x" title="'+(o.renovAps?'Renovación según el Resumen APS':o.renovOSA?'Renovación según el OSA':'Va a renovación después del corte')+'">X</b>':''; }},
 {k:'ts',t:'Trinexapac<br>(L/ha)',n:'Trinexapac seca',g:'Temporada seca',cl:'ds',h:function(o){return lit(o,'ts');}},
 {k:'fs',t:'Fluazifop<br>(L/ha)',n:'Fluazifop seca',g:'Temporada seca',cl:'ds',h:function(o){return lit(o,'fs');}},
 {k:'th',t:'Trinexapac<br>(L/ha)',n:'Trinexapac húmeda',g:'Temporada húmeda',cl:'dh',h:function(o){return lit(o,'th');}},
 {k:'fh',t:'Fluazifop<br>(L/ha)',n:'Fluazifop húmeda',g:'Temporada húmeda',cl:'dh',h:function(o){return lit(o,'fh');}},
 {k:'b',t:'Boro<br>(g/ha)',n:'Boro',h:function(o){return o.excluida||o.ap==='no'?'—':o.b==null?'<span class="falta" title="La tabla no trae Boro para esta variedad">—</span>':nf(o.b,0);}},
 {k:'fMad',t:'Semana y fecha<br>de madurante',n:'fecha de madurante',g:'Madurante',cl:'fm',h:function(o){return o.excluida||o.fMad==null?'—':semana(o.fMad)+'<b>'+fd(o.fMad)+'</b>';}},
 {k:'estado',t:'Estado',n:'estado',g:'Madurante',cl:'es',ord:function(o){return ['vencido','semana','urgente','proximo','programado','aplicada','restr','sin','renov'].indexOf(o.estado);},h:function(o){return estadoHTML(o);}}
];
var GCL={'Temporada seca':'gs','Temporada húmeda':'gh'};
function insignia(o){ var t=estTxt(o), cl=o.estado==='aplicada'&&o.ap==='parcial'?'e-parcial':'e-'+o.estado;
  if(o.estado==='aplicada')return '<span class="ins '+cl+(o.atrasada?' atr':'')+'" title="'+esc('Aplicada el '+fd(o.fAplica)+' (OSA) · hace '+nf(o.semAplica,1)+' semanas'+(o.atrasada?' · pasó la ventana de 6 a 10 semanas: urge cosechar':''))+'">'+esc(t)+'</span>';
  return '<span class="ins '+cl+'">'+esc(t).replace(' días','&nbsp;días')+'</span>'; }
function parcTxt(o){ return nf(o.haM,2)+' de '+nf(o.area,2)+' ha'; }
function restoTxt(o){ return 'resto '+(o.resto==='sem'?'semillero':'con restricción'); }
/* Etiqueta + «hace N días» + parcial. Al aplicarse, la parcial dice solo cuánto */
function estadoHTML(o){ var c=cuando(o), h=insignia(o)+(c?'<small>'+esc(c)+'</small>':'');
  if(o.ap==='parcial')h+='<small class="pz">'+(o.fAplica!=null?parcTxt(o):'<b>Parcial</b><i class="sep"> · </i><br>'+parcTxt(o)+'<i class="sep"> · </i><br>'+restoTxt(o))+'</small>';
  return h; }
/* Texto completo para el Excel */
function estLargo(o){ var t=estTxt(o); return o.ap==='parcial'?t+' · '+(o.fAplica!=null?'':'Parcial ')+parcTxt(o)+' · '+restoTxt(o):t; }
function cuando(o){ if(o.fMad==null||o.excluida||o.ap==='no')return ''; if(o.fAplica!=null)return 'aplicada hace '+nf(o.semAplica,1)+' semanas'; var d=Math.floor(o.fMad)-R.hoy; return d<0?'hace '+(-d)+(d===-1?' día':' días'):d===0?'hoy':d===1?'mañana':'en '+d+' días'; }

/* ---------------- Pintar ---------------- */
/* Pinta sin sacar de la pantalla la casilla que se está escribiendo: si se reemplaza, el celular
   reinicia el teclado (vuelve a letras) en cada número (15-dic-2026) */
function pintaFocoM(cont,h){ var a=document.activeElement;
  if(!(a&&a.id&&a.tagName==='INPUT'&&/^(search|text|tel|number|)$/.test(a.type)&&cont.contains(a))){ cont.innerHTML=h; return; }
  var tmp=cont.cloneNode(false); tmp.innerHTML=h; if(!tmp.querySelector('#'+a.id.replace(/([^\w-])/g,'\\$1'))){ cont.innerHTML=h; return; } parcheFocoM(cont,tmp,a); }
function parcheFocoM(a,b,keep){ var ac=[].slice.call(a.childNodes), bc=[].slice.call(b.childNodes);
  var ia=-1, ib=-1, i; for(i=0;i<ac.length;i++){ if(ac[i]===keep||(ac[i].nodeType===1&&ac[i].contains(keep))){ ia=i; break; } }
  for(i=0;i<bc.length;i++){ if(bc[i].nodeType===1&&(bc[i].id===keep.id||bc[i].querySelector('#'+keep.id.replace(/([^\w-])/g,'\\$1')))){ ib=i; break; } }
  if(ia<0||ib<0){ a.innerHTML=b.innerHTML; return; }
  var ancla=ac[ia]; ac.forEach(function(n,j){ if(j!==ia)a.removeChild(n); });
  bc.slice(0,ib).forEach(function(n){ a.insertBefore(n,ancla); }); bc.slice(ib+1).forEach(function(n){ a.appendChild(n); });
  if(ancla!==keep)parcheFocoM(ancla,bc[ib],keep); }
/* Diseño del 26-dic-2026 (propuestas-madurantes/). Botones por fecha: cada suerte sale en uno solo. */
function gruposBot(){ var k=perMeses(), n=function(x){ return MESESL[+x.split('-')[1]-1]; };
  return [['todos','Todas',''],['atr','Atrasadas','#B3261E'],['m0',n(k[0]),'#EE5A2B'],['m1',n(k[1]),'#F2D04B'],['mas','Más adelante','#B8C1BB'],['aplicada','Aplicadas','#1F5C3A'],['restr','Con restricción','#5B7083']]; }
function selZona(){ return Object.keys(zonasHay()).length>1?'<select id="f-zona" aria-label="Zona">'+[['norte','Zona Norte'],['sur','Zona Sur'],['todas','Todas las zonas']].map(function(x){return '<option value="'+x[0]+'"'+(U.zona===x[0]?' selected':'')+'>'+x[1]+'</option>';}).join('')+'</select>':''; }
function cabecera(){
  var who=window.CLAPP&&window.CLAPP.etiqueta?window.CLAPP.etiqueta():'', D=window.DIB||{};
  return '<header class="top"><span class="logo">'+(D.ic?D.ic('bro',34):'')+'</span><h1>Madurantes<small>'+zonaTxt()+'<span class="solo-c">'+(E&&E.osa?' · OSA '+esc(fechaOsa().replace(/^del /,'')):'')+(who?' · '+esc(who):'')+'</span></small></h1>'+(D.pl||'')+
    '<button class="red" data-a="red" id="red"></button>'+
    '<button class="hb" data-a="menu" title="Volver al menú de aplicaciones" aria-label="Salir">'+I('salir')+'<span>Salir</span></button>'+
    '<button class="hb" data-a="mas" aria-label="Más opciones">'+I('lineas')+'<span>Más</span></button></header>'; }
function pestanas(cl){ return '<nav class="'+cl+'" aria-label="Secciones">'+[['prog','Programación','lista'],['res','Resumen y gráficos','barras']].map(function(x){ var on=(U.tab==='res')===(x[0]==='res'); return '<button data-tab="'+x[0]+'"'+(on?' aria-current="page"':'')+'>'+I(x[2])+'<span>'+x[1]+'</span></button>'; }).join('')+'</nav>'; }
function parametros(c,c0){
  function step(k,et){ var dif=c[k]!==c0[k]; return '<input class="casilla'+(dif?' dif':'')+'" id="p-'+k+'" data-pi="'+k+'" inputmode="decimal" enterkeyhint="done" value="'+nf(c[k],k==='semanas'?0:1).replace(',0','')+'" aria-label="'+et+'">'; }
  var y=new Date().getFullYear(), anios=[y-1,y,y+1,y+2]; if(anios.indexOf(c.anio)<0)anios.push(c.anio);
  var cambiado=['plantilla','soca','semanas','anio'].some(function(k){return c[k]!==c0[k];});
  return '<section class="card par'+(U.parAbierto?' abierto':'')+'" aria-label="Parámetros"><button class="par-res" data-a="par" aria-expanded="'+!!U.parAbierto+'">'+I('ajuste')+'<span><b>Cosecha '+c.anio+' · madurante '+c.semanas+' semanas antes</b><small>Plantillas '+nf(c.plantilla,1).replace(',0','')+' meses · Socas '+nf(c.soca,1).replace(',0','')+' meses</small></span>'+I('abajo')+'</button><div class="par-in">'+
    '<span class="par-g">Plantillas: cosecha a '+step('plantilla','Meses para cosecha de plantillas')+' meses</span>'+
    '<span class="par-g">Socas: cosecha a '+step('soca','Meses para cosecha de socas')+' meses</span>'+
    '<span class="par-g">Madurante: '+step('semanas','Semanas antes de la cosecha')+' semanas antes</span>'+
    '<span class="par-g"><label for="p-anio">Año a madurar</label><select id="p-anio" data-pi="anio">'+anios.sort().map(function(a){return '<option'+(a===c.anio?' selected':'')+'>'+a+'</option>';}).join('')+'</select></span>'+
    (cambiado?'<button class="lnk" data-a="restablecer">Restablecer</button>':'')+'</div></section>'; }
/* Semilleros por dividir en el OSA (él, 26-dic-2026): aviso arriba de la lista y la pregunta cuando la suerte llega dividida */
function porDividir(){ return R.filas.filter(function(o){ return o.div&&enZona(o); }); }
function avisoDividir(ed){ var l=porDividir(), h='';
  if(ed)l.filter(function(o){return o.divide;}).forEach(function(o){ h+=preguntaDiv(o); });
  if(l.length){ var ha=l.reduce(function(s,o){return s+(M.num(o.div.ha)||0);},0);
    h+='<div class="banda aviso">'+I('alerta')+'<span><b>'+l.length+(l.length===1?' suerte pendiente':' suertes pendientes')+' por dividir en el OSA</b> ('+nf(ha,2)+' ha de semillero).</span><button class="lnk" data-a="verdiv">'+(U.est==='div'?'Ver todas las suertes':l.length===1?'Ver cuál es':'Ver cuáles son')+'</button></div>'; }
  return h; }
function preguntaDiv(o){ var d=o.divide, l=d.l.map(function(x){ return 'la '+x.lote+' con '+nf(x.areaOsa==null?x.area:x.areaOsa,2)+' ha'; });
  return '<div class="banda preg"><span>«La '+esc(o.lote)+' ahora tiene '+nf(d.area,2)+' ha y '+(l.length>1?'aparecieron ':'apareció ')+esc(l.join(' y '))+'. ¿Es la división del semillero?»</span><button class="btn pri" data-div="si" data-dk="'+esc(o.k)+'">Sí, es esa</button><button class="btn" data-div="no" data-dk="'+esc(o.k)+'">No</button></div>'; }
function render(){
  if(!ABIERTO)return;
  var ed=puede(), c=R.cfg, c0=M.CONFIG0, me=window.CLAPP&&window.CLAPP.me&&window.CLAPP.me(), b=base(), t=totales(VIS), bf=b.filter(pasaFiltros);
  var hdas={}; b.forEach(function(o){hdas[o.hda]=o.hdaCorta;});
  var plantas={}; b.forEach(function(o){ plantas[o.planta||'(sin planta)']=1; });
  var meses={}; b.forEach(function(o){ if(!o.excluida&&o.fMad!=null)meses[mesKey(o)]=1; });
  var mk=Object.keys(meses).sort();
  var cuentas={todos:bf.length}; bf.forEach(function(o){ var g=grupoEst(o); cuentas[g]=(cuentas[g]||0)+1; });
  var tb=totales(b), filtrado=U.q||U.hda||U.planta||U.mes||U.est!=='todos', nFil=[U.hda,U.planta,U.mes].filter(Boolean).length;
  var k0=filtrado?VIS:b, ren=R.filas.filter(function(o){return enZona(o)&&o.excluida&&pasaFiltros(o);}).length, renM=k0.filter(function(o){return o.renov&&!o.renovOSA;}).length;
  var venc=0, sem=0, dos=0; bf.forEach(function(o){ if(o.estado==='vencido')venc++; else if(o.estado==='semana')sem++; else if(o.estado==='urgente')dos++; });
  var h=cabecera()+pestanas('tabs')+'<main>';
  if(!ed)h+='<div class="banda con">'+I('ojo')+'<span>Modo consulta: puede ver, filtrar y descargar. Los cambios los hace el jefe de zona.</span></div>';
  if(E&&E.sinTabla&&ed)h+='<div class="banda aviso">'+I('alerta')+'<span>La tabla de Madurantes aún no está creada en la base de datos: lo que digite queda guardado en este equipo y sube cuando se cree.</span></div>';
  var st=NB.estadoRed&&NB.estadoRed();
  if(st==='sin señal'&&E)h+='<div class="banda aviso">'+I('nube')+'<span>Sin señal · usando los datos guardados el '+esc(fechaHora(E.bajado))+'.</span></div>';
  if(st==='error')h+='<div class="banda err">'+I('alerta')+'<span>No se pudo leer la base de datos. Se muestran los datos guardados.</span><button class="lnk" data-a="sync">Reintentar</button></div>';
  function fin(x){ app.innerHTML=x+'</main>'+pestanas('abajo'); pintarRed(); }
  if(!E){ fin(h+(st==='sin señal'?vacio('No hay datos guardados en este equipo','Conéctese una vez a internet para descargar el OSA.','sync','Reintentar'):vacio('Leyendo el OSA vigente…','',null))); return; }
  if(!E.osa){ fin(h+vacio('Todavía no hay un OSA cargado','El OSA se carga desde la app Inventario.','inventario','Ir a Inventario')); return; }
  h+='<div class="hola"><span>'+(me?'Hola, <b>'+esc(me.nombre)+'</b>':'')+'</span><span>OSA '+esc(fechaOsa())+' · <b>'+nf(R.filas.filter(enZona).length)+' suertes</b> de '+zonaTxt()+'</span></div>';
  if(U.tab==='res'){ var dx=(app.querySelector('.g-sem')||{}).scrollLeft||0; fin(h+resumenGraf(b)); var gs=app.querySelector('.g-sem'); if(gs)gs.scrollLeft=dx; return; }
  h+=parametros(c,c0);
  /* Cuadros */
  var tk=filtrado?t:tb, suf=filtrado?' (filtrado)':'', apa=[]; if(tk.haSem>0.004)apa.push(nf(tk.haSem,2)+' ha en semillero'); if(tk.haRes>0.004)apa.push(nf(tk.haRes,2)+' ha con restricción');
  h+='<section class="kpis">'+
    '<div class="kpi"><span class="r">Suertes a madurar en '+c.anio+suf+'</span><span class="c n">'+nf(tk.n)+'</span><span class="p">'+[ren?ren+(ren===1?' lote':' lotes')+' en renovación (sin caña, no '+(ren===1?'sale':'salen')+' en la lista)':'',renM?renM+(renM===1?' va a renovación después del corte (sí se madura)':' van a renovación después del corte (sí se maduran)'):'',tk.nRes?tk.nRes+' con restricción (no se '+(tk.nRes===1?'aplica':'aplican')+')':''].filter(Boolean).join(' · ')+'</span></div>'+
    '<div class="kpi"><span class="r">Área a madurar'+suf+'</span><span class="c n">'+nf(tk.ha,1)+' ha</span><span class="p">Edad cosecha ponderada '+nf(tk.ep,1)+' meses'+(apa.length?'<br>Aparte: '+apa.join(' y '):'')+'</span></div>'+
    '<button class="kpi urg'+(U.est==='urgvenc'?' on':'')+'" data-a="urgentes" aria-pressed="'+(U.est==='urgvenc')+'"><span class="r">Próximas aplicaciones'+(U.q||U.hda||U.planta||U.mes?' (filtrado)':'')+'</span><span class="c n">'+nf(venc+sem+dos)+'</span><span class="p">'+venc+(venc===1?' vencida':' vencidas')+' · '+sem+' en 7 días · '+dos+' en 14 días</span></button></section>';
  h+=avisoDividir(ed);
  if(tb.sinD)h+='<div class="banda aviso">'+I('alerta')+'<span><b>'+tb.sinD+(tb.sinD===1?' suerte sin dosis:':' suertes sin dosis:')+'</b> '+(tb.sinT?tb.sinT+' sin TCH presupuestado':'')+(tb.sinT&&tb.sinV?', ':'')+(tb.sinV?tb.sinV+' por variedad sin tabla':'')+'.</span><button class="lnk" data-a="versindosis">'+(U.est==='sindosis'?'Ver todas las suertes':'Ver estas suertes')+'</button>'+(ed&&tb.sinV?'<button class="lnk" data-a="dosis">Agregar variedades a la tabla de dosis</button>':'')+'</div>';
  /* Filtros */
  h+='<section class="fil'+(U.filAb?' ab':'')+'"><span class="campo-q">'+I('buscar')+'<input type="search" id="f-q" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="'+(matchMedia('(max-width:767px)').matches?'Lote, suerte, variedad':'Buscar lote, suerte o variedad')+'" value="'+esc(U.q)+'" aria-label="Buscar"></span>'+
    '<button class="btn osc b-fil" data-a="filtrarm" aria-expanded="'+!!U.filAb+'">'+I('filtro')+'Filtros'+(nFil?' ('+nFil+')':'')+'</button><span class="fil-m">'+selZona()+
    '<select id="f-hda" aria-label="Hacienda"><option value="">Todas las haciendas</option>'+Object.keys(hdas).sort().map(function(k){return '<option value="'+esc(k)+'"'+(U.hda===k?' selected':'')+'>'+esc(hdas[k])+'</option>';}).join('')+'</select>'+
    '<select id="f-planta" aria-label="Planta de cosecha"><option value="">Todas las plantas</option>'+Object.keys(plantas).sort().map(function(k){return '<option value="'+esc(k)+'"'+(U.planta===k?' selected':'')+'>'+esc(k)+'</option>';}).join('')+'</select>'+
    '<select id="f-mes" aria-label="Mes de madurante"><option value="">Todos los meses</option>'+mk.map(function(k){return '<option value="'+k+'"'+(U.mes===k?' selected':'')+'>'+mesTxt(k)+'</option>';}).join('')+'</select></span></section>';
  h+='<div class="bots" role="group" aria-label="Cuándo se madura">'+gruposBot().map(function(x){ return '<button data-est="'+x[0]+'" aria-pressed="'+(U.est===x[0])+'">'+(x[2]?'<i style="background:'+x[2]+'"></i>':'')+'<span>'+x[1]+'</span><em>'+nf(cuentas[x[0]]||0)+'</em></button>'; }).join('')+'</div>';
  h+='<div class="barra2'+(U.filAb?' ab':'')+'"><span class="cuenta">Mostrando '+nf(VIS.length)+' de '+nf(b.length)+' suertes · ordenado por '+esc((COLS.filter(function(x){return x.k===U.orden;})[0]||COLS[0]).n)+({urgvenc:' · vencidas y próximos 14 días',sindosis:' · sin dosis',div:' · pendientes por dividir en el OSA'}[U.est]||'')+(filtrado?' <button class="lnk" data-a="quitar">Quitar filtros</button>':'')+'</span>'+
    '<label class="sw"><input type="checkbox" id="f-fluaz"'+(U.verFluaz?' checked':'')+'> Ver Fluazifop</label><label class="sw"><input type="checkbox" id="f-boro"'+(U.verBoro?' checked':'')+'> Ver Boro</label>'+
    (ed?'<button class="btn pri" data-a="excel">'+I('subir')+'<span>Cargar Excel<span class="solo-c"> de TCH</span></span></button>':'')+'<button class="btn" data-a="descargar" title="PDF, imagen o Excel">'+I('bajar')+'Descargar</button></div>';
  if(!b.length&&!VIS.length)h+=vacio('No hay suertes para cosechar en '+c.anio,'Con estos parámetros ninguna suerte del OSA cae en ese año.',null);
  else if(!VIS.length)h+=vacio('Ninguna suerte cumple los filtros','', 'quitar','Quitar filtros');
  else { h+=tabla(t)+'<p class="ley-ed">Edad actual en meses: '+[['menos de 10',5],['10 a 12',11],['12 a 14',13],['14 o más',15]].map(function(x){ return '<span class="ed '+edCl(x[1])+'">'+x[0]+'</span>'; }).join('')+'</p>'+(ed?'<p class="nota-t solo-c">La casilla azul es un TCH escrito a mano en Madurantes; las demás vienen del Inventario.</p>':'')+tarjetas(); }
  h+='</main>'+pestanas('abajo');
  var foco=document.activeElement&&document.activeElement.id, pos=foco&&document.activeElement.selectionStart;
  var tw=app.querySelector('.tw'), sx=tw?tw.scrollLeft:0, sy=tw?tw.scrollTop:0;
  pintaFocoM(app,h); pintarRed(); ajustarTop();
  var tw2=app.querySelector('.tw'); if(tw2){ tw2.scrollLeft=sx; tw2.scrollTop=sy; }
  /* En el celular no se devuelve el foco a una lista desplegable: la volvía a abrir */
  if(foco){ var f=document.getElementById(foco); if(f&&document.activeElement!==f&&(f.tagName!=='SELECT'||matchMedia('(pointer:fine)').matches)){ f.focus({preventScroll:true}); try{ if(pos!=null)f.setSelectionRange(pos,pos); }catch(e){} } }
}
/* ===== Pestaña «Resumen y gráficos» (12-dic-2026, él eligió: ha por mes, próximas semanas, hacienda × mes, área por estado, plantilla vs soca, por variedad) ===== */
var GE=[['vencido','Vencido','#B3261E'],['semana','Próx. 7 días','#EE5A2B'],['urgente','Próx. 14 días','#F2A33A'],['proximo','Próximo','#F2D04B'],['programado','Programado','#B8C1BB'],['aplicada','Aplicada','#1F5C3A'],['atr','Aplicada · cosecha atrasada','#E8A29C'],['sin','Sin fecha','#DDE2DE']];
function geKey(o){ return o.estado==='aplicada'&&o.atrasada?'atr':(GE.some(function(e){return e[0]===o.estado;})?o.estado:'sin'); }
function semIso(s){ var d=M.fechaDe(s), t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())), dia=(t.getUTCDay()+6)%7; t.setUTCDate(t.getUTCDate()-dia+3); var y=t.getUTCFullYear(), j=new Date(Date.UTC(y,0,4)); return [1+Math.round(((t-j)/864e5-3+((j.getUTCDay()+6)%7))/7),y]; }
function gLeyenda(items){ return '<div class="g-ley">'+items.map(function(e){ return '<span><i style="background:'+e[1]+'"></i>'+esc(e[0])+'</span>'; }).join('')+'</div>'; }
function gCard(tit,sub,cuerpo,ancha){ return '<section class="card g-card'+(ancha?' g-ancha':'')+'"><h2>'+esc(tit)+'</h2>'+(sub?'<p class="g-sub">'+esc(sub)+'</p>':'')+cuerpo+'</section>'; }
/* 12-dic-2026 (él): toda barra (y casilla del mapa) se puede tocar y abre una tabla con el detalle y un botón Cerrar */
var GD={}, GDn=0;
function gReg(t,l){ var k='g'+(GDn++); GD[k]={t:t,l:l}; return k; }
function gDetalle(k){ var g=GD[k]; if(!g)return;
  var l=g.l.slice().sort(function(a,c){ return (a.fMad==null)-(c.fMad==null)||(a.fMad-c.fMad)||a.i-c.i; }), t=totales(l);
  var h=cab(esc(g.t),nf(l.length)+(l.length===1?' suerte · ':' suertes · ')+nf(t.ha,1)+' ha')+
    '<div class="tw g-det"><table class="t"><thead><tr><th class="l">Hacienda</th><th class="l">Lote</th><th class="l">Suerte</th><th class="l">Variedad</th><th>Cortes</th><th>Área (ha)</th><th>F. cosecha estimada</th><th>F. madurante</th><th class="l">Estado</th><th>Trinex. seca</th><th>Trinex. húmeda</th></tr></thead><tbody>'+
    l.map(function(o){ return '<tr><td class="l">'+esc(o.hdaCorta)+'</td><td class="l"><b>'+esc(o.lote)+'</b></td><td class="l">'+esc(o.suerte||'')+'</td><td class="l">'+esc(o.variedad||'')+'</td><td>'+o.cortes+(o.plantilla?' P':' S')+'</td><td>'+nf(o.haM,2)+(o.ap==='parcial'?'<small>de '+nf(o.area,2)+'</small>':'')+'</td><td>'+fdn(o.fEst)+'</td><td><b>'+fdn(o.fMad)+'</b></td><td class="l">'+insignia(o)+'</td><td>'+(o.ts!=null?nf(o.ts,1):'—')+'</td><td>'+(o.th!=null?nf(o.th,1):'—')+'</td></tr>'; }).join('')+
    '</tbody><tfoot><tr><td class="l" colspan="5">Total · '+nf(l.length)+' suertes</td><td>'+nf(t.ha,1)+'</td><td colspan="5"></td></tr></tfoot></table></div>'+
    '<div class="g-det-pie"><button class="btn pri" data-cerrar>Cerrar y volver a las gráficas</button></div>';
  velo(h,true); }
function resumenGraf(b){
  GD={}; GDn=0;
  var D=b.filter(function(o){ return !o.excluida&&o.ap!=='no'&&(!U.planta||(o.planta||'(sin planta)')===U.planta); }), t=totales(D), h='';
  var plantas={}; b.forEach(function(o){ if(!o.excluida&&o.ap!=='no')plantas[o.planta||'(sin planta)']=(plantas[o.planta||'(sin planta)']||0)+1; });
  /* filtro general de planta de cosecha para todas las gráficas */
  h+='<section class="fil g-fil">'+selZona()+'<b>Planta de cosecha</b><span class="sg" role="group" aria-label="Planta de cosecha"><button data-plr="" aria-pressed="'+(!U.planta)+'">Todas</button>'+Object.keys(plantas).sort().map(function(k){ return '<button data-plr="'+esc(k)+'" aria-pressed="'+(U.planta===k)+'">'+esc(k)+' '+plantas[k]+'</button>'; }).join('')+'</span><button class="btn" data-a="descargar">'+I('bajar')+'Descargar</button></section>';
  if(!D.length)return h+vacio('No hay suertes para graficar','Con esta planta de cosecha no hay suertes para cosechar en '+R.cfg.anio+'.',null);
  var tz=totales(b.filter(function(o){ return !U.planta||(o.planta||'(sin planta)')===U.planta; })), apa=[]; if(tz.haSem>0.004)apa.push(nf(tz.haSem,2)+' ha en semillero'); if(tz.haRes>0.004)apa.push(nf(tz.haRes,2)+' ha con restricción');
  h+='<p class="g-ayuda"><b>'+nf(t.n)+' suertes · '+nf(t.ha,1)+' ha · cosecha '+R.cfg.anio+(U.planta?' · '+esc(U.planta):'')+'.</b> '+(apa.length?'Aparte, sin sumar: '+apa.join(' y ')+'. ':'')+'Toque cualquier barra para ver la tabla con el detalle de esas suertes.</p><div class="g-grid">';
  /* 1. Área a madurar por mes */
  var meses={}; D.forEach(function(o){ if(o.fMad==null)return; var k=mesKey(o); meses[k]=(meses[k]||0)+o.haM; });
  var mk=Object.keys(meses).sort(), mx=Math.max.apply(null,mk.map(function(k){return meses[k];}).concat([1])), hoyK=hoyISO().slice(0,7);
  h+=gCard('Hectáreas a madurar por mes','El número sobre cada barra son las hectáreas.',
    '<div class="barras g-barras g-mes">'+mk.map(function(k){ var v=meses[k], gk=gReg('Hectáreas a madurar · '+mesTxt(k,1),D.filter(function(o){return o.fMad!=null&&mesKey(o)===k;}));
      return '<button class="bm'+(k<hoyK?' pas':'')+(k===hoyK?' act':'')+'" data-gd="'+gk+'" title="'+esc(mesTxt(k,1)+' · '+nf(v,1)+' ha')+'"><span class="v n">'+nf(v,0)+'</span><span class="b" style="--p:'+Math.max(0.018,v/mx).toFixed(3)+'"></span><span class="m">'+mesTxt(k)+'</span></button>'; }).join('')+'</div>',true);
  /* 2. Calendario por semanas: número de semana, mes y año (el mes y el año son los del jueves de la semana, como la numeración ISO) */
  var hoy=R.hoy, lun=hoy-((M.fechaDe(hoy).getUTCDay()+6)%7), fin=lun, atr=[];
  D.forEach(function(o){ if(o.fMad==null||o.fAplica!=null)return; if(o.fMad<lun)atr.push(o); else if(o.fMad>fin)fin=o.fMad; });
  var sem=[]; for(var s0=lun;s0<=fin;s0+=7)sem.push({ini:s0,l:[],ha:0});
  D.forEach(function(o){ if(o.fMad==null||o.fAplica!=null||o.fMad<lun)return; var w=Math.floor((o.fMad-lun)/7); if(sem[w]){ sem[w].l.push(o); sem[w].ha+=o.haM; } });
  var venc=atr.reduce(function(s,o){return s+o.haM;},0), mxs=Math.max.apply(null,sem.map(function(s){return s.ha;}).concat([venc,1]));
  var dd=function(s){ var d=M.fechaDe(s); return d.getUTCDate()+' '+MESES[d.getUTCMonth()].toLowerCase()+' '+d.getUTCFullYear(); }, mesJ=function(s){ var d=M.fechaDe(s+3); return MESES[d.getUTCMonth()]; };
  h+=gCard('Hectáreas por aplicar por semana','Calendario por número de semana del año (lunes a domingo). El número sobre cada barra son las hectáreas a aplicar esa semana; la barra roja es lo atrasado sin aplicar. Deslice hacia el lado para ver más semanas.',
    '<div class="barras g-barras g-sem">'+(venc?'<button class="bm" data-gd="'+gReg('Atrasadas sin aplicar (fecha de madurante antes del '+dd(lun)+')',atr)+'" title="'+esc('Atrasadas sin aplicar · '+nf(venc,1)+' ha')+'"><span class="v n">'+nf(venc,0)+'</span><span class="b" style="--b:#B3261E;--j:#E7B9B4;--p:'+Math.max(0.018,venc/mxs).toFixed(3)+'"></span><span class="m">Atrasadas</span><span class="g-ep">sin aplicar</span></button>':'')+
    sem.map(function(s,j){ var sw=semIso(s.ini), tit='Semana '+sw[0]+' de '+sw[1]+' (del '+dd(s.ini)+' al '+dd(s.ini+6)+')', ab=s.l.length?' data-gd="'+gReg(tit,s.l)+'"':'';
      return '<'+(s.l.length?'button':'div')+' class="bm'+(j===0?' act':'')+'"'+ab+' title="'+esc(tit+' · '+s.l.length+' suertes · '+nf(s.ha,1)+' ha')+'"><span class="v n">'+(s.ha?nf(s.ha,0):'')+'</span><span class="b" style="'+(s.ha?'--p:'+Math.max(0.018,s.ha/mxs).toFixed(3):'--p:0.012;--b:#D5DCD2;--j:#D5DCD2')+'"></span><span class="m">Sem '+sw[0]+'</span><span class="g-ep">'+mesJ(s.ini)+' '+sw[1]+'</span></'+(s.l.length?'button':'div')+'>'; }).join('')+'</div>',true);
  /* 3. Área por estado */
  var ag={}; D.forEach(function(o){ var e=geKey(o); ag[e]=ag[e]||{n:0,ha:0,l:[]}; ag[e].n++; ag[e].ha+=o.haM; ag[e].l.push(o); });
  var ge=GE.filter(function(e){return ag[e[0]];}); ge.forEach(function(e){ ag[e[0]].gk=gReg('Estado: '+e[1],ag[e[0]].l); });
  h+=gCard('Área por estado','Qué tan al día va la maduración de la cosecha '+R.cfg.anio+'.',
    '<div class="g-stack">'+ge.map(function(e){ return '<button data-gd="'+ag[e[0]].gk+'" style="flex:'+ag[e[0]].ha+';background:'+e[2]+'" title="'+esc(e[1]+' · '+nf(ag[e[0]].ha,1)+' ha')+'" aria-label="'+esc(e[1])+'"></button>'; }).join('')+'</div>'+
    '<table class="g-tab"><tbody>'+ge.map(function(e){ var a=ag[e[0]]; return '<tr data-gd="'+a.gk+'"><td><i style="background:'+e[2]+'"></i>'+esc(e[1])+'</td><td class="n">'+a.n+(a.n===1?' suerte':' suertes')+'</td><td class="n"><b>'+nf(a.ha,1)+' ha</b></td><td class="n">'+nf(t.ha?a.ha/t.ha*100:0,0)+'%</td></tr>'; }).join('')+'</tbody></table>');
  /* 4. Plantilla y soca por mes, barras lado a lado con su valor */
  var ps={}; D.forEach(function(o){ if(o.fMad==null)return; var k=mesKey(o); ps[k]=ps[k]||{p:0,s:0,lp:[],ls:[]}; if(o.plantilla){ ps[k].p+=o.haM; ps[k].lp.push(o); } else { ps[k].s+=o.haM; ps[k].ls.push(o); } });
  var mxp=Math.max.apply(null,mk.map(function(k){return ps[k]?Math.max(ps[k].p,ps[k].s):0;}).concat([1])), prop=function(v){ return Math.max(0.018,v/mxp).toFixed(3); };
  var col=function(v,l,color,tit){ return v?'<button class="g-col" data-gd="'+gReg(tit,l)+'" title="'+esc(tit+' · '+nf(v,1)+' ha')+'"><span class="v n">'+nf(v,0)+'</span><span class="b" style="--p:'+prop(v)+';--b:'+color[0]+';--j:'+color[1]+'"></span></button>':'<span class="g-col nada"></span>'; };
  h+=gCard('Plantilla y soca por mes','Hectáreas de plantilla (0 cortes) y de soca en cada mes; debajo, la edad de cosecha ponderada en meses.',
    gLeyenda([['Plantilla','#EBB03A'],['Soca','#6E9A40']])+
    '<div class="barras g-barras g-ps">'+mk.map(function(k){ var x=ps[k]||{p:0,s:0,lp:[],ls:[]}, ep=totales(x.lp.concat(x.ls)).ep;
      return '<div class="bm g-par"><span class="g-dos">'+col(x.p,x.lp,['#EBB03A','#F8DFA0'],'Plantillas · '+mesTxt(k,1))+col(x.s,x.ls,['#6E9A40','#DCE6AE'],'Socas · '+mesTxt(k,1))+'</span>'+
        '<span class="m">'+mesTxt(k)+'</span><span class="g-ep">'+(ep!=null?nf(ep,1)+' meses':'')+'</span></div>'; }).join('')+'</div>',true);
  /* 5. Hacienda × mes (mapa de calor) */
  var hm={}, hn={}, mxh=0; D.forEach(function(o){ if(o.fMad==null)return; var k=mesKey(o); hm[o.hda]=hm[o.hda]||{tot:0,l:[]}; hm[o.hda][k]=(hm[o.hda][k]||0)+o.haM; hm[o.hda].tot+=o.haM; hm[o.hda].l.push(o); hn[o.hda]=o.hdaCorta; });
  Object.keys(hm).forEach(function(x){ mk.forEach(function(k){ if(hm[x][k]>mxh)mxh=hm[x][k]; }); });
  var hk=Object.keys(hm).sort(function(a,c){ return hm[c].tot-hm[a].tot; });
  h+=gCard('Hectáreas por hacienda y mes','Entre más oscuro, más hectáreas a madurar en esa hacienda ese mes. Toque una casilla para ver sus suertes.',
    '<div class="tw g-calor"><table class="t"><thead><tr><th class="l fx">Hacienda</th>'+mk.map(function(k){return '<th>'+mesTxt(k)+'</th>';}).join('')+'<th>Total</th></tr></thead><tbody>'+
    hk.map(function(x){ return '<tr><td class="l fx"><b>'+esc(hn[x])+'</b></td>'+mk.map(function(k){ var v=hm[x][k]||0, a=v?0.12+0.88*v/mxh:0;
      return '<td class="n'+(v?' g-clic':'')+'"'+(v?' data-gd="'+gReg(hn[x]+' · '+mesTxt(k,1),hm[x].l.filter(function(o){return mesKey(o)===k;}))+'"':'')+' title="'+esc(hn[x]+' · '+mesTxt(k,1)+' · '+nf(v,1)+' ha')+'" style="'+(v?'background:rgba(23,96,58,'+a.toFixed(2)+');color:'+(a>0.62?'#fff':'#15201A'):'color:#5F6B63')+'">'+(v?nf(v,0):'·')+'</td>'; }).join('')+
      '<td class="n g-clic" data-gd="'+gReg(hn[x]+' · todo el año',hm[x].l)+'"><b>'+nf(hm[x].tot,0)+'</b></td></tr>'; }).join('')+
    '</tbody></table></div>',true);
  /* 6. Por variedad */
  var vv={}; D.forEach(function(o){ var k=o.variedad||'(sin variedad)'; vv[k]=vv[k]||{ha:0,n:0,ds:0,dh:0,ad:0,l:[]}; vv[k].ha+=o.haM; vv[k].n++; vv[k].l.push(o); if(o.ts!=null&&o.th!=null){ vv[k].ds+=o.ts*o.haM; vv[k].dh+=o.th*o.haM; vv[k].ad+=o.haM; } });
  var vk=Object.keys(vv).sort(function(a,c){ return vv[c].ha-vv[a].ha; }), otras=null;
  if(vk.length>10){ otras={ha:0,n:0,ds:0,dh:0,ad:0,l:[],c:vk.length-9}; vk.slice(9).forEach(function(k){ ['ha','n','ds','dh','ad'].forEach(function(z){ otras[z]+=vv[k][z]; }); otras.l=otras.l.concat(vv[k].l); }); vk=vk.slice(0,9); }
  var filasV=vk.map(function(k){return [k,vv[k]];}); if(otras)filasV.push(['Otras ('+otras.c+' variedades)',otras]);
  var mxv=Math.max.apply(null,filasV.map(function(f){return f[1].ha;}).concat([1]));
  h+=gCard('Por variedad','Hectáreas a madurar y dosis promedio de Trinexapac (L/ha, ponderada por área).',
    '<table class="g-tab g-var"><thead><tr><th class="l">Variedad</th><th class="l">Hectáreas</th><th class="n">Seca</th><th class="n">Húmeda</th></tr></thead><tbody>'+filasV.map(function(f){ var x=f[1];
      return '<tr data-gd="'+gReg('Variedad '+f[0],x.l)+'" title="'+esc(f[0]+' · '+x.n+' suertes · '+nf(x.ha,1)+' ha')+'"><td class="l">'+(vv[f[0]]?vari(f[0]):esc(f[0]))+'</td><td class="l"><span class="g-hb"><span style="width:'+Math.max(2,Math.round(x.ha/mxv*100))+'%"></span></span><b class="n">'+nf(x.ha,1)+'</b></td><td class="n">'+(x.ad?nf(x.ds/x.ad,1):'—')+'</td><td class="n">'+(x.ad?nf(x.dh/x.ad,1):'—')+'</td></tr>'; }).join('')+'</tbody></table>');
  h+='</div>';
  return h; }
function vacio(t,s,a,b){ return '<div class="vacio card"><b>'+esc(t)+'</b>'+(s?'<span>'+esc(s)+'</span>':'')+(a?'<button class="btn pri" data-a="'+a+'">'+esc(b)+'</button>':'')+'</div>'; }
function fechaHora(iso){ if(!iso)return '—'; var d=new Date(iso); return d.getDate()+' '+MESES[d.getMonth()].toLowerCase()+' '+d.getFullYear()+', '+d.toLocaleTimeString('es-CO',{hour:'numeric',minute:'2-digit'}); }
function fechaOsa(){ var o=E&&E.osa; if(!o)return ''; return o.fecha?'del '+fd(o.fecha):(o.nombre||''); }
function tabla(t){
  var CS=COLS.filter(function(c){ return (U.verFluaz||(c.k!=='fs'&&c.k!=='fh'))&&(U.verBoro||c.k!=='b'); }); /* 12-dic-2026 (él): Fluazifop y Boro ocultos salvo que se marquen */
  var ini={}, last=null, f1='', f2=''; CS.forEach(function(c){ if(c.g!==last||!c.g)ini[c.k]=1; last=c.g; });
  function th(c,rs){ return '<th scope="col"'+(rs?' rowspan="2"':'')+' data-o="'+c.k+'" aria-sort="'+(U.orden===c.k?(U.desc?'descending':'ascending'):'none')+'" class="'+(c.l?'l ':'')+(c.cl==='r'?'r ':'')+(c.fx?'fx ':'')+(c.g&&ini[c.k]?'gi ':'')+(U.orden===c.k?'o'+(U.desc?' d':''):'')+'">'+c.t+'</th>'; }
  CS.forEach(function(c){ if(!c.g){ f1+=th(c,1); return; } f2+=th(c); if(ini[c.k])f1+='<th scope="colgroup" colspan="'+CS.filter(function(x){return x.g===c.g;}).length+'" class="gr '+(GCL[c.g]||'')+'">'+(c.g==='Temporada seca'?I('sol','s')+' ':c.g==='Temporada húmeda'?I('gota','s')+' ':'')+c.g+'</th>'; });
  var h='<div class="tw prin"><table class="t"><thead><tr class="g">'+f1+'</tr><tr class="c">'+f2+'</tr></thead><tbody>';
  h+=VIS.map(function(o){ return '<tr data-k="'+esc(o.k)+'" class="'+(o.excluida?'ren':o.ap==='no'?'rst':'')+(U.sel===o.k?' sel':'')+'">'+CS.map(function(c){ return '<td class="'+(c.l?'l ':'')+(c.fx?'fx ':'')+(c.g&&ini[c.k]?'gi ':'')+(c.cl||'')+'">'+c.h(o)+'</td>'; }).join('')+'</tr>'; }).join('');
  var L={ts:nf(t.ts,0)+' L',th:nf(t.th,0)+' L',fs:nf(t.fs,0)+' L',fh:nf(t.fh,0)+' L',b:nf(t.b,0)+' kg'};
  h+='</tbody><tfoot><tr>'+CS.map(function(c){ var k=c.k, g=c.g&&ini[k]?'gi ':'';
    if(k==='lote')return '<td class="l fx">Total · '+nf(t.n)+(t.n===1?' suerte':' suertes')+'</td>'; if(k==='area')return '<td class="r">'+nf(t.ha,1)+'</td>';
    if(k==='variedad')return '<td colspan="2"></td>'; if(k==='fuc')return '<td class="gi" colspan="4">Edad cosecha ponderada '+nf(t.ep,1)+' meses</td>'; if(k==='tch')return '<td class="gi" colspan="2"></td>'; if(k==='fMad')return '<td class="gi" colspan="2"></td>';
    return L[k]?'<td class="'+g+'nw">'+L[k]+'</td>':''; }).join('')+'</tr></tfoot></table></div>';
  return h; }
function tarjetas(){
  return '<div class="tarjetas">'+VIS.slice(0,400).map(function(o){
    var r=o.excluida, no=o.ap==='no';
    return '<article class="tj b-'+(o.estado)+(r?' ren':'')+'" data-k="'+esc(o.k)+'"><div class="tj-h"><div><h3>'+esc(o.lote)+' <span>· '+nf(o.area,2)+' ha'+(o.campo?' (campo)':'')+'</span></h3><small>'+esc([o.suerte,o.sector||o.hdaCorta].filter(Boolean).join(' · '))+'</small></div><div class="tj-e">'+estadoHTML(o)+'</div></div>'+
      '<div>'+vari(o.variedad)+(r?'':' · '+(o.plantilla?'Plantilla':'Corte '+o.cortes)+(o.tch!=null?' · TCH&nbsp;'+nf(o.tch,0):''))+(o.renov&&!r?' · <b>Va a renovación</b>':'')+'</div>'+
      (r?'':'<div class="mb"><div class="f"><small>Madurante</small>'+(o.fMad==null?'<b>—</b>':semana(o.fMad)+'<b>'+fd(o.fMad)+'</b>')+'</div><div class="s"><small>Seca</small><b>'+lit(o,'ts')+'</b><small>L/ha</small></div><div class="h"><small>Húmeda</small><b>'+lit(o,'th')+'</b><small>L/ha</small></div>'+
        (U.verFluaz?'<div class="f x">Fluazifop (L/ha)</div><div class="s x"><b>'+lit(o,'fs')+'</b></div><div class="h x"><b>'+lit(o,'fh')+'</b></div>':'')+(U.verBoro?'<div class="f x">Boro (g/ha)</div><div class="x bo"><b>'+(o.b==null||no?'—':nf(o.b,0))+'</b></div>':'')+'</div>')+
      (!r&&!no&&o.tch==null?'<div class="mal">'+(o.tchViejo!=null?'Recién sembrada: falta el TCH nuevo':'Falta el TCH presupuestado')+'</div>':!r&&!no&&!o.dosis?'<div class="mal">La variedad no está en la tabla de dosis</div>':'')+
      '<button class="btn" data-ver="'+esc(o.k)+'">'+(puede()?'Ver más y editar':'Ver más')+'</button></article>'; }).join('')+(VIS.length>400?'<div class="cuenta">Se muestran las primeras 400. Use los filtros.</div>':'')+'</div>'; }

/* Indicador de conexión */
function pintarRed(){ var b=document.getElementById('red'); if(!b)return; var e=NB.estadoRed&&NB.estadoRed(), n=NB.pendientes();
  if(e==='sin señal'){ b.className='red aviso'; b.textContent=n?'Sin señal · '+n:'Sin señal'; }
  else if(e==='sincronizando'){ b.className='red'; b.textContent='Subiendo…'; }
  else if(n){ b.className='red aviso'; b.textContent=n+' por subir'; }
  else { b.className='red'; b.innerHTML=I('nube')+'<span>Guardado</span>'; b.title='Todo guardado en la base'; } }

/* ---------------- Eventos ---------------- */
var tq=null;
app.addEventListener('input',function(ev){ var t=ev.target;
  if(t.id==='f-q'){ U.q=t.value; clearTimeout(tq); tq=setTimeout(function(){ filtrar(); guardarU(); render(); },250); } });
app.addEventListener('change',function(ev){ var t=ev.target;
  if(t.id==='f-zona'){ U.zona=t.value; U.hda=''; U.planta=''; U.mes=''; } else if(t.id==='f-hda'){ U.hda=t.value; } else if(t.id==='f-planta'){ U.planta=t.value; } else if(t.id==='f-mes'){ U.mes=t.value; } else if(t.id==='f-ren'){ U.ocultarRen=t.checked; } else if(t.id==='f-fluaz'){ U.verFluaz=t.checked; } else if(t.id==='f-boro'){ U.verBoro=t.checked; }
  else if(t.getAttribute('data-pi')){ var k=t.getAttribute('data-pi'), v=M.num(t.value); var lim={plantilla:[6,24],soca:[6,24],semanas:[1,20]}[k]; if(lim&&(isNaN(v)||v<lim[0]||v>lim[1])){ toast('Escriba un número entre '+lim[0]+' y '+lim[1]+'.'); render(); return; } if(!isNaN(v))ponerPar(k,v); else render(); return; }
  else if(t.getAttribute('data-tch')){ guardarTch(t.getAttribute('data-tch'),t.value); return; }
  else if(t.getAttribute('data-ren')){ guardarRen(t.getAttribute('data-ren'),t.checked); return; }
  else return;
  filtrar(); guardarU(); render(); });
app.addEventListener('keydown',function(ev){ var t=ev.target; if(t.getAttribute&&t.getAttribute('data-tch')&&ev.key==='Enter'){ t.blur(); } if(t.getAttribute&&t.getAttribute('data-tch')&&ev.key==='Escape'){ t.value=t.defaultValue; t.blur(); } });
app.addEventListener('click',function(ev){
  var t=ev.target.closest('[data-gd],button,[data-o],tr[data-k]'); if(!t||t.disabled)return;
  if(t.hasAttribute('data-gd')){ gDetalle(t.getAttribute('data-gd')); return; }
  if(ev.target.closest('input'))return;
  if(t.hasAttribute('data-div')){ contestarDiv(t.getAttribute('data-dk'),t.getAttribute('data-div')==='si'); return; }
  var a=t.getAttribute('data-a');
  if(t.hasAttribute('data-p')){ var k=t.getAttribute('data-p'), d=+t.getAttribute('data-d'), lim={plantilla:[9,18],soca:[9,18],semanas:[1,16]}[k], v=Math.min(lim[1],Math.max(lim[0],R.cfg[k]+d)); ponerPar(k,v); return; }
  if(t.hasAttribute('data-est')){ var e=t.getAttribute('data-est'); U.est=(U.est===e&&e!=='todos')?'todos':e; filtrar(); guardarU(); render(); return; }
  if(t.hasAttribute('data-tab')){ U.tab=t.getAttribute('data-tab'); guardarU(); render(); window.scrollTo(0,0); return; }
  if(t.hasAttribute('data-plr')){ U.planta=t.getAttribute('data-plr'); filtrar(); guardarU(); render(); return; }
  if(t.hasAttribute('data-mesr')){ U.mes=t.getAttribute('data-mesr'); U.tab='prog'; filtrar(); guardarU(); render(); var tb=app.querySelector('.cuenta'); if(tb)tb.scrollIntoView({behavior:'smooth',block:'start'}); return; }
  if(t.hasAttribute('data-mes')){ var m=t.getAttribute('data-mes'); U.mes=U.mes===m?'':m; filtrar(); guardarU(); render(); return; }
  if(t.hasAttribute('data-o')){ var o=t.getAttribute('data-o'); if(U.orden===o)U.desc=!U.desc; else { U.orden=o; U.desc=false; } filtrar(); guardarU(); render(); return; }
  if(t.hasAttribute('data-ver')){ detalle(t.getAttribute('data-ver')); return; }
  if(t.tagName==='TR'){ detalle(t.getAttribute('data-k')); return; }
  if(a==='menu'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; }
  else if(a==='red'){ toast(NB.pendientes()?'Los cambios se guardan en este equipo y se suben solos cuando haya señal.':'Todo guardado en la base de datos.'); NB.sincronizar(); }
  else if(a==='sync'){ NB.sincronizar(); }
  else if(a==='inventario'){ location.href='../'; }
  else if(a==='par'){ U.parAbierto=!U.parAbierto; render(); }
  else if(a==='restablecer'){ ['plantilla','soca','semanas','anio'].forEach(function(k){ ponerPar(k,M.CONFIG0[k],true); }); recalcular(); render(); }
  else if(a==='urgentes'){ U.est=U.est==='urgvenc'?'todos':'urgvenc'; filtrar(); guardarU(); render(); if(U.est==='urgvenc')irATabla(); }
  else if(a==='versindosis'){ U.est=U.est==='sindosis'?'todos':'sindosis'; if(U.est==='sindosis'){ U.q='';U.hda='';U.planta='';U.mes=''; } filtrar(); guardarU(); render(); if(U.est==='sindosis')irATabla(); }
  else if(a==='verdiv'){ U.est=U.est==='div'?'todos':'div'; if(U.est==='div'){ U.q='';U.hda='';U.planta='';U.mes=''; } filtrar(); guardarU(); render(); if(U.est==='div')irATabla(); }
  else if(a==='quitar'){ U.q='';U.hda='';U.planta='';U.mes='';U.est='todos'; filtrar(); guardarU(); render(); }
  else if(a==='verren'){ U.ocultarRen=false; filtrar(); guardarU(); render(); }
  else if(a==='descargar'){ menuDescargar(t); }
  else if(a==='mas'){ menuMas(t); }
  else if(a==='excel'){ cargaExcel(); }
  else if(a==='dosis'){ tablaDosis(); }
  else if(a==='filtrarm'){ U.filAb=!U.filAb; render(); }
});
function ponerPar(k,v,sinPintar){
  if(k==='anio')v=Math.round(v);
  if(puede()){ var c=M.config(E&&E.config); c[k]=v; if(E)E.config=c; clearTimeout(cfgTimer); var cc=c; cfgTimer=setTimeout(function(){ NB.guardarConfig(cc); },700); }
  else { U.parLocal=Object.assign({},U.parLocal||{}); U.parLocal[k]=v; guardarU(); }
  if(sinPintar)return; recalcularLocal(); render(); avisoVivo('Recalculado: '+VIS.length+' suertes'); }
function recalcularLocal(){ var e2=E?Object.assign({},E,{config:cfgEfectiva()}):null; R=M.calcular(e2); zonaOk(); filtrar(); }
function avisoVivo(m){ var x=document.getElementById('vivo'); if(!x){ x=document.createElement('div'); x.id='vivo'; x.className='sr'; x.setAttribute('aria-live','polite'); document.body.appendChild(x); } x.textContent=m; }
function filaDe(k){ return R.filas.filter(function(o){return o.k===k;})[0]; }
function datosMad(k){ var m=(E&&E.mad&&E.mad[k])||{}; var d={tch:m.tch==null?null:m.tch,renov:!!m.renov}; if(m.tch!=null)d.tT=m.tT||m.t||m.act||null; /* cuándo se puso el TCH */ if(m.apl)d.apl=Object.assign({},m.apl); if(m.div)d.div=Object.assign({},m.div); return d; }
function quien(){ var u=window.CLAPP&&window.CLAPP.me&&window.CLAPP.me(); return u?u.nombre:''; }
function guardarTch(k,txt){ if(!puede())return; var v=String(txt).trim(), d=datosMad(k), n=M.num(v);
  if(v===''){ d.tch=null; } else if(isNaN(n)||n<0||n>400){ toast('TCH no válido: «'+v+'». Escriba un número (ej. 120).'); render(); return; } else d.tch=n;
  d.tT=new Date().toISOString();
  var o=filaDe(k); if(o&&d.tch!=null&&o.p27Vale&&M.num(o.ppto27)===d.tch)d.tch=null; /* igual al del Inventario: no se guarda aparte */
  d.t=new Date().toISOString(); d.u=quien(); NB.guardarSuerte(k,vacia(d)?null:d); recalcular(); render(); }
function guardarRen(k,si){ if(!puede())return; var d=datosMad(k), antes=d.renov; d.renov=!!si; d.t=new Date().toISOString(); d.u=quien();
  NB.guardarSuerte(k,vacia(d)?null:d); recalcular(); render(); var o=filaDe(k);
  toast('Lote '+(o?o.lote:'')+(si?' va a renovación después del corte':' ya no va a renovación'),'Deshacer',function(){ guardarRen(k,antes); }); }

/* ---------------- Marcas de aplicación (26-dic-2026) ---------------- */
function vacia(d){ return d.tch==null&&!d.renov&&!d.apl&&!d.div; }
function guardarMad(k,d){ d.t=new Date().toISOString(); d.u=quien(); NB.guardarSuerte(k,vacia(d)?null:d); recalcular(); render(); }
/* x = null (completa) | {ap:'no',nota} | {ap:'parcial',ha,resto,nota}. El semillero deja además el pendiente por dividir en el OSA */
function ponerApl(k,x){ if(!puede())return; var o=filaDe(k), d=datosMad(k); if(!o)return;
  if(d.div&&o.apl&&o.apl.resto==='sem')delete d.div; /* era de esta misma marca */
  if(!x)delete d.apl; else { x.cic=o.fuc; x.anio=o.anio; if(x.ap==='no'){ delete x.ha; delete x.resto; } if(!x.nota)delete x.nota; d.apl=x;
    if(x.resto==='sem')d.div={ha:Math.round((o.area-x.ha)*100)/100,area:o.areaOsa==null?o.area:o.areaOsa,cic:o.fuc,herm:M.hermanas(R.filas,o).map(function(h){return M.nlote(h.lote);})}; }
  guardarMad(k,d); }
function contestarDiv(k,si){ if(!puede())return; var o=filaDe(k), d=datosMad(k), antes=JSON.parse(JSON.stringify(d)); if(!o||!o.divide||!d.div)return;
  if(si){ delete d.div; if(d.apl&&d.apl.resto==='sem')delete d.apl; } else d.div=Object.assign({},d.div,{no:o.divide.firma});
  guardarMad(k,d); toast(si?'La '+o.lote+' quedó completa con su área nueva.':'Sigue pendiente por dividir en el OSA.','Deshacer',function(){ guardarMad(k,antes); }); }

/* ---------------- Detalle de una suerte ---------------- */
function velo(html,ancha,alCerrar){ var v=document.createElement('div'); v.className='velo'; v.innerHTML='<div class="hoja'+(ancha?' ancha':'')+'" role="dialog" aria-modal="true">'+html+'</div>';
  document.body.appendChild(v); v.addEventListener('click',function(ev){ if(ev.target===v||ev.target.closest('[data-cerrar]')){ v.remove(); if(alCerrar)alCerrar(); } });
  document.addEventListener('keydown',function esc_(ev){ if(ev.key==='Escape'&&v.parentNode){ v.remove(); document.removeEventListener('keydown',esc_); if(alCerrar)alCerrar(); } });
  var f=v.querySelector('.x'); if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true}); return v; }
function cab(t,s){ return '<header><button class="x" data-cerrar aria-label="Cerrar">'+I('cerrar','ix')+I('atras','ia')+'<span>Cerrar</span></button><div><h2>'+t+'</h2>'+(s?'<div class="ayuda">'+s+'</div>':'')+'</div></header>'; }
function detalle(k){
  var o=filaDe(k); if(!o)return; U.sel=k; render();
  var F={}, tr=null, v=velo(htmlDetalle(o,F),true,function(){ clearTimeout(tr); U.sel=null; render(); }), hj=v.querySelector('.hoja'); hj.classList.add('ficha');
  v.addEventListener('input',function(ev){ var t=ev.target; if(t.id==='d-ha'){ F.ha=t.value; F.err=''; previa(); } if(t.id==='d-nota')F.nota=t.value; });
  v.addEventListener('change',function(ev){ var t=ev.target;
    if(t.id==='d-tch'){ guardarTch(k,t.value); luego(); }
    if(t.id==='d-nota'){ var a=filaDe(k).apl; if(a&&!F.ap){ ponerApl(k,Object.assign({},a,{nota:t.value.trim()})); toast('Nota guardada'); } } });
  v.addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b||b.hasAttribute('data-cerrar'))return; var a=b.getAttribute('data-d'), o=filaDe(k), ap=o.apl||{}, nota=(F.nota!=null?F.nota:ap.nota||'').trim();
    if(b.hasAttribute('data-ren')){ var si=b.getAttribute('data-ren')==='si'; if(si!==!!o.renov)guardarRen(k,si); refrescar(); return; }
    if(b.hasAttribute('data-div')){ contestarDiv(k,b.getAttribute('data-div')==='si'); refrescar(); return; }
    if(b.hasAttribute('data-ap')){ var x=b.getAttribute('data-ap');
      if(x==='parcial'){ F.ap='parcial'; refrescar(); return; }
      F={}; if(x==='si'){ if(o.apl)ponerApl(k,null); } else ponerApl(k,{ap:'no',nota:nota}); refrescar(1); return; }
    if(b.hasAttribute('data-resto')){ F.resto=b.getAttribute('data-resto'); F.err=''; [].forEach.call(v.querySelectorAll('[data-resto]'),function(y){ y.setAttribute('aria-pressed',y===b); }); previa(); return; }
    if(a==='guardarap'){ var ha=M.num(v.querySelector('#d-ha').value), re=F.resto||ap.resto;
      F.err=isNaN(ha)||ha<=0?'Escriba las hectáreas que sí se maduran.':ha>=o.area?'Debe ser menos de '+nf(o.area,2)+' ha. Si se madura toda, escoja «Sí, completa».':!re?'Escoja qué es el resto: semillero o restricción.':'';
      if(F.err){ previa(); return; } F={}; ponerApl(k,{ap:'parcial',ha:Math.round(ha*100)/100,resto:re,nota:nota}); refrescar(1); return; }
    if(a==='cancelap'){ F={}; refrescar(); return; }
    if(a==='otravez'){ var an=o.aplAnt; if(an.ap==='no'){ ponerApl(k,{ap:'no',nota:an.nota||''}); refrescar(1); } else { F={ap:'parcial',ha:String(an.ha).replace('.',','),resto:'res',nota:an.nota||''}; refrescar(); } return; }
    if(a==='quitardiv'){ var d0=datosMad(k); delete d0.div; guardarMad(k,d0); refrescar(1); return; }
    if(a==='inv'){ var d=datosMad(k); d.tch=null; guardarMad(k,d); refrescar(1); }
    if(a==='dosis'){ v.remove(); U.sel=null; tablaDosis(o.variedad); } });
  function previa(){ var p=v.querySelector('#d-prev'); if(p)p.innerHTML=htmlPrevia(filaDe(k),F); }
  function luego(){ clearTimeout(tr); tr=setTimeout(function(){ var a=document.activeElement; if(a&&a.tagName==='INPUT'&&v.contains(a)){ luego(); return; } refrescar(1); },350); }
  function refrescar(ok){ var o2=filaDe(k); if(!o2||!v.parentNode)return; var y=hj.scrollTop; hj.innerHTML=htmlDetalle(o2,F); hj.scrollTop=y; if(ok)toast('Guardado'); }
}
function htmlPrevia(o,F){ var ap=o.apl||{}, ha=M.num(F.ha!=null?F.ha:ap.ha), re=F.resto||ap.resto, h='';
  if(F.err)return '<p class="mal">'+esc(F.err)+'</p>';
  if(ha>0&&ha<o.area){ h='<p><b>'+nf(ha,2)+' de '+nf(o.area,2)+' ha.</b> Las otras '+nf(o.area-ha,2)+' ha '+(re==='sem'?'son semillero':re==='res'?'tienen restricción':'no se maduran')+'.'+(o.ts!=null||o.th!=null?'<br>Trinexapac para las '+nf(ha,2)+' ha: '+[o.ts!=null?'<b>'+nf(o.ts*ha,1)+' L</b> en temporada seca':'',o.th!=null?'<b>'+nf(o.th*ha,1)+' L</b> en húmeda':''].filter(Boolean).join(' y ')+'.':'')+'</p>'; }
  return h; }
function htmlAplicar(o,F){
  var ed=puede(), ap=o.apl||{}, on=F.ap||(o.confirma?'':o.ap), h='';
  if(o.confirma)h+='<div class="banda aviso">'+I('alerta')+'<span>Estaba <b>con restricción</b>, pero el OSA trae la fecha de aplicación. Confirme si fue completa o solo una parte.</span></div>';
  if(!ed){ if(o.ap==='si'&&!o.div&&!o.aplAnt)return h; h+='<div class="card caja"><b class="q">¿Se puede aplicar el madurante?</b><p>'+(o.ap==='no'?'No, con restricción.':o.ap==='parcial'?'Solo una parte: '+parcTxt(o)+', '+restoTxt(o)+'.':'Sí, completa.')+(ap.nota?'<br>Nota: '+esc(ap.nota):'')+'</p>'+(o.div?'<p class="pdiv"><b>Pendiente dividir en el OSA:</b> '+nf(o.div.ha,2)+' ha de semillero.</p>':'')+'</div>'; return h; }
  if(o.divide)h+=preguntaDiv(o);
  h+='<div class="card caja"><b class="q">¿Se puede aplicar el madurante?</b><div class="tres" role="group" aria-label="¿Se puede aplicar el madurante?">'+[['si','Sí, completa'],['parcial','Solo una parte'],['no','No, con restricción']].map(function(x){ return '<button data-ap="'+x[0]+'" aria-pressed="'+(on===x[0])+'">'+x[1]+'</button>'; }).join('')+'</div>';
  if(o.aplAnt&&on==='si')h+='<div class="recu"><span>En '+esc(o.aplAnt.anio||'el ciclo anterior')+(o.aplAnt.ap==='no'?' estuvo con restricción':' se aplicó solo una parte por restricción ('+nf(M.num(o.aplAnt.ha),2)+' ha)')+'.</span><button class="btn" data-d="otravez">Marcar otra vez</button></div>';
  if(on==='parcial'){ var re=F.resto||ap.resto;
    if(o.campo)h+='<div class="banda aviso">'+I('alerta')+'<span><b>Esta suerte tiene un área de campo en el Inventario.</b> El área ya está descontada. Revise antes de marcar solo una parte.</span></div>';
    h+='<label class="cam">Hectáreas que sí se maduran<input id="d-ha" inputmode="decimal" autocomplete="off" value="'+esc(F.ha!=null?F.ha:ap.ha!=null?String(ap.ha).replace('.',','):'')+'"></label><b class="q">El resto es…</b><div class="dos" role="group" aria-label="El resto es"><button data-resto="sem" aria-pressed="'+(re==='sem')+'">Semillero</button><button data-resto="res" aria-pressed="'+(re==='res')+'">Restricción</button></div><div id="d-prev" aria-live="polite">'+htmlPrevia(o,F)+'</div>'; }
  if(on==='no')h+='<p>Sale de <b>Atrasadas</b> y no suma litros. La marca vale solo hasta que se coseche.</p>';
  if(on==='parcial'||on==='no')h+='<label class="cam">Nota (opcional)<input id="d-nota" autocomplete="off" placeholder="Escriba aquí si quiere" value="'+esc(F.nota!=null?F.nota:ap.nota||'')+'"></label>';
  if(on==='parcial'&&F.ap)h+='<div class="dos"><button class="btn" data-d="cancelap">Cancelar</button><button class="btn pri" data-d="guardarap">Guardar</button></div>';
  else if(on==='parcial')h+='<div class="dos"><button class="btn pri" data-d="guardarap">Guardar cambios</button></div>';
  if(o.div&&!F.ap)h+='<div class="pdiv"><span><b>Pendiente dividir en el OSA:</b> '+nf(o.div.ha,2)+' ha de semillero.</span>'+(o.ap!=='parcial'?'<button class="lnk" data-d="quitardiv">Quitar el recordatorio</button>':'')+'</div>';
  return h+'</div>'; }
function htmlDetalle(o,F){
  F=F||{};
  var ed=puede(), c=R.cfg, n1=function(x){ return nf(x,1).replace(',0',''); }, h=cab(esc(o.lote),o.suerte?'Suerte '+esc(o.suerte):esc(o.hdaCorta)), d=o.dosis, a='', p='';
  a+='<div class="est-d">'+estadoHTML(o)+'</div><p><b>'+vari(o.variedad)+'</b> · '+nf(o.area,2)+' ha'+(o.campo?' (campo)'+(o.areaOsa!=null?' · OSA '+nf(o.areaOsa,2)+' ha':''):'')+' · '+esc(o.hdaCorta)+(o.sector&&o.sector!==o.hdaCorta?' · '+esc(o.sector):'')+'</p>';
  if(!o.excluida)a+=htmlAplicar(o,F);
  /* Dosis */
  if(o.excluida)a+='<div class="banda con">Lote en renovación según el '+(o.renovAps?'Resumen APS ('+esc(o.renovAps)+')':'OSA')+': no se calcula dosis.</div>';
  else if(o.ap!=='no'){ a+='<h3>Dosis de Trinexapac</h3>';
    if(o.tch==null)a+='<div class="banda aviso">'+I('alerta')+'<span>'+(o.tchViejo!=null?'Recién sembrada: falta el TCH de la caña nueva para calcular la dosis.':'Falta el TCH presupuestado para calcular la dosis.')+'</span></div>';
    else if(!d)a+='<div class="banda aviso">'+I('alerta')+'<span>Variedad '+esc(o.variedad)+' sin dosis en la tabla.</span>'+(ed?'<button class="lnk" data-d="dosis">Agregar a la tabla de dosis</button>':'')+'</div>';
    else { var caja=function(k,cl,ic,t){ return '<div class="'+cl+'"><h4>'+I(ic)+t+'</h4>'+(d[k]==null?'<b>—</b><small>Sin dato en la tabla (ND)</small>':'<b>'+nf(o[k],1)+' L/ha</b><small>'+nf(o[k]*o.haM,1)+' L para '+(o.ap==='parcial'?'las '+nf(o.haM,2)+' ha':'el lote')+'<br>'+n1(o.tch)+' TCH × '+n1(d[k])+' cc/Ton ÷ 1000</small>')+'</div>'; };
      var otro=function(k,t){ return '<div><span>'+t+'</span><b>'+(d[k]==null?'Sin dato en la tabla (ND)':nf(o[k],1)+' L/ha · '+nf(o[k]*o.haM,1)+' L')+'</b></div>'; };
      a+='<div class="dos-d">'+caja('ts','s','sol','Temporada seca')+caja('th','h','gota','Temporada húmeda')+'</div><div class="card ren-l">'+otro('fs','Fluazifop seca')+otro('fh','Fluazifop húmeda')+'<div><span>Boro</span><b>'+(o.b==null?'Sin dato en la tabla':nf(o.b,0)+' g/ha · '+nf(o.b*o.haM/1000,2)+' kg')+'</b></div></div>'; }
    if(o.fAplica!=null)a+='<p class="ayuda">Ya está aplicada: sus litros no suman en el total por aplicar.</p>'; }
  /* Presupuesto */
  a+='<h3>Presupuesto</h3><div class="card caja">';
  if(ed){ a+='<label class="cam">TCH presupuestado (t/ha)<input id="d-tch" inputmode="decimal" autocomplete="off" value="'+(o.tch==null?'':esc(o.tch))+'"></label><p class="ayuda">'+
      (o.fuenteTch==='app'?'Escrito en Madurantes'+((E.mad[o.k]||{}).u?' por '+esc(E.mad[o.k].u):'')+' · valor del Inventario: '+esc(o.ppto27==null?'—':M.num(o.ppto27)>=1000?o.ppto27+' (no estaba sembrada al presupuestar)':o.ppto27)+' <button class="lnk" data-d="inv">Volver al del Inventario</button>':(o.tchViejo!=null?'El TCH guardado ('+nf(o.tchViejo,0)+') es de antes de la siembra, de la caña vieja. Escriba aquí el nuevo.':M.num(o.ppto27)>=1000&&o.tch==null?'El Inventario dice «'+esc(o.ppto27)+'»: no estaba sembrada al presupuestar. Escriba aquí el TCH.':o.ppto27==null&&o.tch==null?'El Inventario no tiene PPTO 2027 para esta suerte: escríbalo aquí.':'Viene del PPTO 2027 del Inventario'))+'</p>';
    if(o.renovAps)a+='<p>En el Resumen APS está en: '+esc(o.renovAps)+'.</p>'; else if(o.renovOSA)a+='<p>El OSA ya trae esta suerte como «Renovacion».</p>';
    else a+='<b class="q">¿Va a renovación?</b><div class="dos" role="group" aria-label="¿Va a renovación?"><button data-ren="no" aria-pressed="'+!o.renov+'">No</button><button data-ren="si" aria-pressed="'+!!o.renov+'">Sí, renovar</button></div>'+(o.renov?'<p>Va a renovación después del corte. <b>'+(o.ap==='no'?'No se madura por la restricción.':'Sí se madura y suma en los totales.')+'</b></p>':'');
  } else a+='<p>TCH presupuestado: <b>'+nf(o.tch,0)+'</b> · Renovación: <b>'+((o.renov||o.renovOSA)?'Sí':'No')+'</b></p>';
  a+='</div>';
  /* Paso a paso */
  p+='<h3>Cálculo paso a paso</h3>';
  if(o.fuc==null)p+='<p>El OSA no trae fecha de última cosecha: no se puede calcular.</p>';
  else { p+='<ul class="pasos"><li>Última cosecha<b>'+fd(o.fuc)+'</b><small>'+(o.plantilla?'Plantilla (0 cortes)':'Soca ('+o.cortes+(o.cortes===1?' corte)':' cortes)'))+(o.cosApp?' · registrada en el Inventario':'')+'</small></li>'+
      '<li>+ '+n1(o.mesesCos)+' meses = cosecha estimada<b>'+fd(o.fEst)+'</b><small>'+MESES[o.mesFinal-1]+' '+o.anio+'</small></li>'+
      '<li>Edad a la cosecha<b>'+nf(o.edadPond,1)+' meses</b><small>edad hoy: '+edad(o)+' meses</small></li>'+
      '<li>− '+c.semanas+' semanas ('+nf(c.semanas*M.MES/4,1)+' días) = madurante<b class="big">'+fd(o.fMadCalc!=null?o.fMadCalc:o.fMad)+'</b><span class="sr2">'+semana(o.fMadCalc!=null?o.fMadCalc:o.fMad,true)+'</span></li>'+
      (o.fAplica!=null?'<li>Madurante aplicado (según el OSA)<b class="big">'+fd(o.fAplica)+'</b><span class="sr2">'+semana(o.fAplica,true)+'</span><small>hace '+nf(o.semAplica,1)+' semanas'+(o.atrasada?' · <b class="mal">cosecha atrasada</b>: pasó la ventana de 6 a 10 semanas':'')+'</small></li>':'')+'</ul>'; }
  return h+'<div class="fi"><div>'+a+'</div><div>'+p+'</div></div>'; }

/* ---------------- Tabla de dosis ---------------- */
function tablaDosis(agregar){
  var ed=puede(), cfg=M.config(E&&E.config), l=cfg.dosis.map(function(x){return Object.assign({},x);});
  if(agregar&&ed&&!M.buscarDosis({dosis:l},agregar))l.push({v:agregar,ts:null,th:null,fs:null,fh:null,b:null});
  var cuenta={}; R.filas.forEach(function(o){ if(enZona(o)&&!o.renovOSA){ var n=M.nvar(o.variedad); cuenta[n]=(cuenta[n]||0)+1; } });
  var faltan=Object.keys(cuenta).filter(function(n){ return !l.some(function(x){return M.nvar(x.v)===n;}); });
  var v=velo('',true);
  function campo(i,k){ var x=l[i][k]; return ed?'<input data-i="'+i+'" data-k="'+k+'" inputmode="decimal" value="'+(x==null?'ND':esc(String(x).replace('.',',')))+'" aria-label="'+k+'">':(x==null?'ND':nf(x,1).replace(',0','')); }
  function pintar(){
    v.querySelector('.hoja').innerHTML=cab('Dosis por variedad','Dosis = TCH × cc/Ton ÷ 1000. Escriba ND si la variedad no lleva ese producto en esa época. Tabla tomada del OSA (columnas CM a CR).')+
      (ed?'':'<div class="banda con">Solo el jefe de zona puede cambiar las dosis.</div>')+
      (faltan.length?'<div class="banda aviso">Faltan en la tabla: '+faltan.map(function(n){return esc(n)+' ('+cuenta[n]+')';}).join(', ')+(ed?' <button class="lnk" data-t="todas">Agregar todas</button>':'')+'</div>':'')+
      '<div class="tabla-min dosis"><table><thead><tr><th rowspan="2">Variedad</th><th colspan="2">Trinexapac-etil (cc/Ton)</th><th colspan="2">Fluazifop-p-butil (cc/Ton)</th><th rowspan="2">Boro (g/ha)</th><th rowspan="2">Suertes</th>'+(ed?'<th rowspan="2"></th>':'')+'</tr>'+
      '<tr><th class="s">Seca</th><th class="h">Húmeda</th><th class="s">Seca</th><th class="h">Húmeda</th></tr></thead><tbody>'+
      l.map(function(x,i){ return '<tr><td>'+(ed?'<input class="v" data-i="'+i+'" data-k="v" value="'+esc(x.v)+'" aria-label="Variedad">':esc(x.v))+'</td><td class="s" data-l="Trinex. seca">'+campo(i,'ts')+'</td><td class="h" data-l="Trinex. húm.">'+campo(i,'th')+'</td><td class="s" data-l="Fluaz. seca">'+campo(i,'fs')+'</td><td class="h" data-l="Fluaz. húm.">'+campo(i,'fh')+'</td><td class="bo" data-l="Boro (g/ha)">'+campo(i,'b')+'</td><td class="n cu" data-l="Suertes">'+(cuenta[M.nvar(x.v)]||0)+'</td>'+(ed?'<td><button class="btn mal" data-q="'+i+'">Quitar</button></td>':'')+'</tr>'; }).join('')+
      '</tbody></table></div>'+(ed?'<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-t="nueva">Agregar variedad</button><button class="btn" data-t="fabrica">Volver a la tabla del OSA</button></div>':''); }
  if(agregar&&ed)setTimeout(function(){ var ins=v.querySelectorAll('input.v'); if(ins.length){ ins[ins.length-1].scrollIntoView({block:'center'}); ins[ins.length-1].closest('tr').querySelector('input[data-k="ts"]').focus(); } },50);
  function guardar(){ var c=M.config(E&&E.config); c.dosis=l.filter(function(x){return String(x.v).trim();}); if(E)E.config=c; NB.guardarConfig(c); recalcular(); render(); }
  pintar();
  v.addEventListener('change',function(ev){ var t=ev.target, i=t.getAttribute('data-i'), k=t.getAttribute('data-k'); if(i==null)return;
    if(k==='v'){ l[i].v=t.value.trim(); } else { var s=t.value.trim(); if(/^nd$/i.test(s)||s===''){ l[i][k]=null; } else { var n=M.num(s); if(isNaN(n)){ toast('Valor no válido: «'+s+'». Escriba un número o ND.'); t.value=l[i][k]==null?'ND':l[i][k]; return; } l[i][k]=n; } }
    guardar(); toast('Guardado'); });
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-t],[data-q]'); if(!b)return;
    if(b.hasAttribute('data-q')){ var i=+b.getAttribute('data-q'), n=cuenta[M.nvar(l[i].v)]||0; if(n&&!confirm('¿Quitar '+l[i].v+' de la tabla? '+n+' suertes quedarán sin dosis.'))return; l.splice(i,1); guardar(); pintar(); return; }
    var a=b.getAttribute('data-t');
    if(a==='nueva'){ l.push({v:'',ts:null,th:null,fs:null,fh:null,b:null}); pintar(); var ins=v.querySelectorAll('input.v'); ins[ins.length-1].focus(); }
    if(a==='todas'){ faltan.forEach(function(n){ l.push({v:n,ts:null,th:null,fs:null,fh:null,b:null}); }); faltan=[]; guardar(); pintar(); }
    if(a==='fabrica'&&confirm('¿Volver a la tabla del OSA? Se pierden los cambios hechos a la tabla.')){ l=M.DOSIS0.map(function(x){return Object.assign({},x);}); guardar(); pintar(); } });
}

/* ---------------- Cargar Excel de TCH ---------------- */
function u16(b,o){return b[o]|(b[o+1]<<8);} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0;}
function unzip(buf){ var b=new Uint8Array(buf), e=-1;
  for(var i=b.length-22;i>=Math.max(0,b.length-70000);i--){if(u32(b,i)===0x06054b50){e=i;break;}}
  if(e<0)throw new Error('No se pudo leer el archivo. ¿Es un Excel .xlsx?');
  var n=u16(b,e+10), off=u32(b,e+16), files={};
  for(var k=0;k<n;k++){ var m=u16(b,off+10), cs=u32(b,off+20), nl=u16(b,off+28), xl=u16(b,off+30), cl=u16(b,off+32), lo=u32(b,off+42);
    var name=new TextDecoder().decode(b.subarray(off+46,off+46+nl)), ds=lo+30+u16(b,lo+26)+u16(b,lo+28);
    files[name]={m:m,data:b.subarray(ds,ds+cs)}; off+=46+nl+xl+cl; }
  return files; }
function inflate(f){ if(f.m===0)return Promise.resolve(new TextDecoder().decode(f.data));
  if(typeof DecompressionStream==='undefined')return Promise.reject(new Error('Este navegador es muy antiguo para leer Excel. Actualice Chrome o Safari.'));
  return new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
function xml(t){return new DOMParser().parseFromString(t,'application/xml');}
function tags(n,t){return n.getElementsByTagName(t);}
function colIdx(ref){var m=/^([A-Z]+)/.exec(ref)[1],n=0;for(var i=0;i<m.length;i++)n=n*26+(m.charCodeAt(i)-64);return n-1;}
function leerXlsx(buf){
  var z=unzip(buf); function get(p){return z[p]?inflate(z[p]):Promise.resolve(null);}
  return Promise.all([get('xl/workbook.xml'),get('xl/_rels/workbook.xml.rels'),get('xl/sharedStrings.xml')]).then(function(r){
    if(!r[0])throw new Error('No se pudo leer el archivo. ¿Es un Excel .xlsx?');
    var wb=xml(r[0]), rels=xml(r[1]||'<x/>'), ss=[];
    if(r[2]){var si=tags(xml(r[2]),'si');for(var i=0;i<si.length;i++){var ts=tags(si[i],'t'),s='';for(var j=0;j<ts.length;j++)s+=ts[j].textContent;ss.push(s);}}
    var rmap={}, rl=tags(rels,'Relationship'); for(var a=0;a<rl.length;a++)rmap[rl[a].getAttribute('Id')]=rl[a].getAttribute('Target');
    var sh=tags(wb,'sheet'), hojas=[];
    for(var q=0;q<sh.length;q++){ var rid=sh[q].getAttribute('r:id')||sh[q].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'); var tg=(rmap[rid]||'').replace(/^\/?xl\//,'').replace(/^\//,''); hojas.push({nombre:sh[q].getAttribute('name'),ruta:'xl/'+tg}); }
    return Promise.all(hojas.map(function(s){ return get(s.ruta).then(function(t){ s.grid=t?rejilla(t,ss):[]; return s; }); }));
  }); }
function rejilla(t,ss){ var d=xml(t), rows=tags(d,'row'), g=[];
  for(var i=0;i<rows.length;i++){ var rn=+rows[i].getAttribute('r'), cs=tags(rows[i],'c'), arr=[];
    for(var j=0;j<cs.length;j++){ var c=cs[j], ty=c.getAttribute('t'), v=tags(c,'v')[0], val=null;
      if(ty==='s')val=v?ss[+v.textContent]:null; else if(ty==='inlineStr'){var ts=tags(c,'t'),x='';for(var k=0;k<ts.length;k++)x+=ts[k].textContent;val=x;}
      else if(ty==='str'||ty==='e')val=v?v.textContent:null; else if(ty==='b')val=v?v.textContent==='1':null; else val=v&&v.textContent!==''?Number(v.textContent):null;
      arr[colIdx(c.getAttribute('r'))]=val; }
    g[rn-1]=arr; }
  return g; }
function norm(s){ return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim(); }
/* Busca la hoja con una columna «Lote»; TCH y renovación por nombre (si no, 2.ª y 3.ª columna) */
function leerTch(hojas){
  for(var s=0;s<hojas.length;s++){ var g=hojas[s].grid;
    for(var r=0;r<Math.min(g.length,20);r++){ var row=g[r]||[], il=-1, it=-1, ir=-1, ih=-1;
      for(var c=0;c<row.length;c++){ var n=norm(row[c]); if(il<0&&/^lote/.test(n))il=c; else if(it<0&&/tch/.test(n))it=c; else if(ir<0&&/renov/.test(n))ir=c; else if(ih<0&&/^(hda|hacienda)/.test(n))ih=c; }
      if(il<0)continue;
      if(it<0)it=il+1; if(ir<0&&it===il+1)ir=il+2;
      var filas=[]; for(var i=r+1;i<g.length;i++){ var x=g[i]; if(!x||x[il]==null||String(x[il]).trim()==='')continue; filas.push({lote:x[il],tch:x[it],ren:ir>=0?x[ir]:null,hda:ih>=0?x[ih]:null,fila:i+1}); }
      if(!filas.length)throw new Error('El archivo no tiene filas.');
      return {hoja:hojas[s].nombre,filas:filas,conRen:ir>=0}; } }
  throw new Error('No se encontró la columna «Lote».'); }
function planCarga(lt,reemplazarApp){
  var norte=R.filas.filter(enZona), porLote={};
  norte.forEach(function(o){ var n=M.nlote(o.lote); (porLote[n]=porLote[n]||[]).push(o); });
  var p={enc:[],no:[],cambios:[],igual:[],ren:0,app:0,malos:[]};
  lt.filas.forEach(function(f){ var c=porLote[M.nlote(f.lote)]||[];
    if(c.length>1&&f.hda){ var hn=norm(f.hda); c=c.filter(function(o){ return norm(o.hda).indexOf(hn)>=0||hn.indexOf(norm(o.hdaCorta))>=0; }); }
    if(c.length!==1){ p.no.push({lote:f.lote,por:c.length>1?'Hay '+c.length+' suertes con ese lote (agregue la columna Hacienda)':'No está en el OSA vigente de '+zonaTxt()}); return; }
    var o=c[0], d=datosMad(o.k), nd=Object.assign({},d), tchTxt=f.tch==null?'':String(f.tch).trim(), n=M.num(tchTxt);
    p.enc.push(o.k);
    if(tchTxt!==''){ if(isNaN(n)||n<0||n>400)p.malos.push({lote:f.lote,v:tchTxt}); else if(d.tch!=null&&o.fuenteTch==='app'&&!reemplazarApp&&d.tch!==n){ p.app++; } else { if(d.tch!==n||o.tchViejo!=null)nd.tT=new Date().toISOString(); nd.tch=n; } }
    if(lt.conRen&&!o.renovOSA){ var x=/^\s*x\s*$/i.test(String(f.ren==null?'':f.ren))||/^(si|sí)$/i.test(String(f.ren||'').trim()); nd.renov=x; }
    if(nd.tch!=null&&o.p27Vale&&M.num(o.ppto27)===nd.tch&&d.tch==null)nd.tch=null;
    var tAntes=o.tch, tDesp=nd.tch!=null&&(o.tchViejo==null||nd.tT!==d.tT)?nd.tch:(o.p27Vale?M.tchPpto(o.ppto27):null);
    if(nd.tch!==d.tch||nd.renov!==d.renov||(nd.tch!=null&&nd.tT!==d.tT)){ if(nd.renov&&!d.renov)p.ren++; p.cambios.push({k:o.k,o:o,antes:d,despues:nd,tA:tAntes,tD:tDesp}); } else p.igual.push(o.k); });
  /* 12-dic-2026 (él): la casilla de renovación queda marcada solo en las suertes que el Excel trae con X; las que no aparecen en el Excel quedan en blanco */
  if(lt.conRen){ var vistos={}; p.enc.forEach(function(k){vistos[k]=1;}); p.quita=0;
    norte.forEach(function(o){ if(vistos[o.k]||o.renovOSA)return; var d=datosMad(o.k); if(!d.renov)return;
      p.quita++; p.cambios.push({k:o.k,o:o,antes:d,despues:Object.assign({},d,{renov:false}),tA:o.tch,tD:o.tch}); }); }
  return p; }
function cargaExcel(){
  if(!puede())return;
  var v=velo('',true), st={paso:1,lt:null,p:null,reemp:false,err:'',tab:'c',nombre:''};
  function pintar(){ var h=cab('Cargar Excel de TCH','Lote, TCH presupuestado y renovación (X)')+'<ol class="pas3">'+['Elegir archivo','Revisar','Listo'].map(function(x,i){ return '<li'+(st.paso===i+1?' aria-current="step"':'')+'>'+(i+1)+'. '+x+'</li>'; }).join('')+'</ol>';
    if(st.paso===1){ h+='<div class="zona" id="zona">'+I('excel')+'<b>Arrastre aquí el Excel o</b><label class="btn pri" for="x-arch">Elegir archivo</label><input type="file" id="x-arch" accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="sr"></div>'+
        (st.err?'<div class="banda err">'+esc(st.err)+'</div>':'')+
        '<div><b>Formato esperado</b><div class="tabla-min"><table><thead><tr><th>Lote</th><th>TCH presupuestado</th><th>Renovación</th></tr></thead><tbody><tr><td>229</td><td>140</td><td></td></tr><tr><td>241</td><td>110</td><td>X</td></tr></tbody></table></div>'+
        '<p class="ayuda">Acepta .xlsx. Se busca la primera hoja con una columna «Lote». Renovación = X (vacío = no). Las suertes que no estén en el Excel quedan sin marcar en renovación. Si hay lotes repetidos entre haciendas, agregue una columna «Hacienda».</p><p><b>Nada se aplica hasta que confirme.</b></p></div>'; }
    if(st.paso===2){ var p=st.p;
      h+='<p class="ayuda">Archivo «'+esc(st.nombre)+'» · hoja «'+esc(st.lt.hoja)+'». Nada se aplica hasta que confirme.</p><div class="cont4"><div><b style="color:var(--verde-ink)">'+p.enc.length+'</b>encontrados</div><div><b style="color:var(--error)">'+p.no.length+'</b>no encontrados</div><div><b>'+p.cambios.length+'</b>con cambios</div><div><b style="color:var(--borrador)">'+p.ren+'</b>pasan a renovación</div></div>';
      if(p.quita)h+='<div class="banda aviso">'+p.quita+(p.quita===1?' suerte que no está en el Excel sale':' suertes que no están en el Excel salen')+' de renovación (la casilla queda en blanco).</div>';
      if(p.malos.length)h+='<div class="banda aviso">'+p.malos.length+' filas con TCH no válido (se deja el actual): '+p.malos.slice(0,8).map(function(x){return esc(x.lote)+' «'+esc(x.v)+'»';}).join(', ')+'</div>';
      if(p.app||st.reemp)h+='<label class="sw"><input type="checkbox" id="x-reemp"'+(st.reemp?' checked':'')+'> Reemplazar también los TCH escritos a mano en Madurantes ('+(st.reemp?'incluidos':p.app)+')</label>';
      h+='<div class="seg"><button data-tab="c" aria-pressed="'+(st.tab==='c')+'">Cambios ('+p.cambios.length+')</button><button data-tab="n" aria-pressed="'+(st.tab==='n')+'">No encontrados ('+p.no.length+')</button><button data-tab="i" aria-pressed="'+(st.tab==='i')+'">Sin cambio ('+p.igual.length+')</button></div>';
      if(st.tab==='c')h+='<div class="tabla-min"><table><thead><tr><th>Lote</th><th>Hacienda</th><th>TCH</th><th>Renovación</th></tr></thead><tbody>'+p.cambios.map(function(x){ return '<tr><td>'+esc(x.o.lote)+'</td><td>'+esc(x.o.hdaCorta)+'</td><td>'+(x.tA===x.tD?nf(x.tD,0):nf(x.tA,0)+' → <b>'+nf(x.tD,0)+'</b>')+'</td><td>'+(x.antes.renov===x.despues.renov?(x.despues.renov?'Sí':'No'):(x.antes.renov?'Sí':'No')+' → <b>'+(x.despues.renov?'Sí':'No')+'</b>')+'</td></tr>'; }).join('')+'</tbody></table></div>';
      if(st.tab==='n')h+='<p class="ayuda">Estos lotes no se cargan.</p><div class="tabla-min"><table><tbody>'+p.no.map(function(x){return '<tr><td>'+esc(x.lote)+'</td><td>'+esc(x.por)+'</td></tr>';}).join('')+'</tbody></table></div>';
      if(st.tab==='i')h+='<div class="tabla-min"><table><tbody>'+p.igual.map(function(k){ var o=filaDe(k); return '<tr><td>'+esc(o.lote)+'</td><td>'+esc(o.hdaCorta)+'</td><td>'+nf(o.tch,0)+'</td></tr>'; }).join('')+'</tbody></table></div>';
      h+='<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" data-x="aplicar"'+(p.cambios.length?'':' disabled title="No hay cambios para aplicar"')+'>Aplicar '+p.cambios.length+' cambios</button></div>'; }
    if(st.paso===3)h+='<div class="vacio"><b class="ok" style="font-size:24px">✓ Listo: '+st.p.cambios.length+' cambios aplicados</b><span>Se suben a la base de datos solos.</span><div style="display:flex;gap:8px"><button class="btn" data-x="deshacer">Deshacer carga</button><button class="btn pri" data-cerrar>Cerrar</button></div></div>';
    v.querySelector('.hoja').innerHTML=h; }
  function archivo(f){ if(!f)return; st.nombre=f.name; st.err='';
    f.arrayBuffer().then(leerXlsx).then(function(h){ st.lt=leerTch(h); st.p=planCarga(st.lt,st.reemp); st.paso=2; pintar(); },function(e){ st.err=e.message||'No se pudo leer el archivo. ¿Es un Excel?'; pintar(); }); }
  pintar();
  v.addEventListener('change',function(ev){ if(ev.target.id==='x-arch')archivo(ev.target.files[0]); if(ev.target.id==='x-reemp'){ st.reemp=ev.target.checked; st.p=planCarga(st.lt,st.reemp); pintar(); } });
  v.addEventListener('dragover',function(ev){ ev.preventDefault(); });
  v.addEventListener('drop',function(ev){ ev.preventDefault(); if(st.paso===1)archivo(ev.dataTransfer.files[0]); });
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-tab],[data-x]'); if(!b)return;
    if(b.hasAttribute('data-tab')){ st.tab=b.getAttribute('data-tab'); pintar(); return; }
    var a=b.getAttribute('data-x'), t=new Date().toISOString(), u=quien();
    if(a==='aplicar'){ ultimaCarga=st.p.cambios.map(function(x){ return {k:x.k,d:vacia(x.antes)?null:Object.assign({},x.antes)}; });
      NB.guardarSuertes(st.p.cambios.map(function(x){ var d=Object.assign({},x.despues,{t:t,u:u,origen:'excel'}); return {k:x.k,d:vacia(d)?null:d}; }));
      st.paso=3; recalcular(); render(); pintar(); }
    if(a==='deshacer'&&ultimaCarga){ NB.guardarSuertes(ultimaCarga); ultimaCarga=null; recalcular(); render(); v.remove(); toast('Carga deshecha'); } });
}

/* ---------------- Menús ---------------- */
function menu(ancla,html,fn){ var m=document.createElement('div'); m.className='menu'; m.innerHTML=html; document.body.appendChild(m);
  var r=ancla.getBoundingClientRect(), w=m.offsetWidth; m.style.top=(r.bottom+6>innerHeight-m.offsetHeight?Math.max(8,r.top-m.offsetHeight-6):r.bottom+6)+'px'; m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';
  function fuera(ev){ if(!m.contains(ev.target)){ m.remove(); document.removeEventListener('click',fuera,true); } }
  setTimeout(function(){ document.addEventListener('click',fuera,true); },0);
  m.addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b)return; m.remove(); document.removeEventListener('click',fuera,true); fn(b.getAttribute('data-m')); });
  var f=m.querySelector('button'); if(f)f.focus(); }
function menuDescargar(b){ menu(b,
  '<button data-m="pdf">'+I('pdf')+'<span><b>Descargar PDF</b><small>Reporte de programación, hoja carta horizontal</small></span></button>'+
  '<button data-m="png">'+I('img')+'<span><b>Descargar imagen</b><small>La misma hoja en PNG</small></span></button>'+
  '<button data-m="xlsx">'+I('excel')+'<span><b>Descargar Excel</b><small>OSA con las columnas de madurante al final</small></span></button>'+
  '<p>PDF e imagen usan los filtros y parámetros que tiene en pantalla. El Excel trae todas las suertes de la zona elegida del OSA.</p>',
  function(m){ if(m==='xlsx')descargarExcel(); else { PROD={tri:true,flu:false,boro:false}; PLX={}; PER='corto'; vistaPrevia(m); } }); }
function menuMas(b){ var ed=puede(); menu(b,
  '<button data-m="dosis">'+I('tabla')+'<span><b>Tabla de dosis</b><small>Dosis por variedad'+(ed?' (editar)':'')+'</small></span></button>'+
  (ed?'<button data-m="excel">'+I('subir')+'<span><b>Cargar Excel de TCH</b><small>Lote, TCH presupuestado y renovación (X)</small></span></button>':'')+
  '<button data-m="sync">'+I('recargar')+'<span><b>Actualizar datos</b><small>Volver a leer el OSA de la base</small></span></button>'+
  (window.CLAPP&&window.CLAPP.cambiarClave?'<button data-m="clave">'+I('engr')+'<span><b>Mi contraseña</b><small>'+esc(window.CLAPP.etiqueta?window.CLAPP.etiqueta():'')+'</small></span></button>':'')+
  '<button data-m="salir">'+I('cerrar')+'<span><b>Cerrar sesión</b><small>Salir con otro usuario en este equipo</small></span></button>',
  function(m){ if(m==='dosis')tablaDosis(); if(m==='excel')cargaExcel(); if(m==='sync')NB.sincronizar(); if(m==='clave')window.CLAPP.cambiarClave(); if(m==='salir')window.CLAPP.salir(); }); }
var tst=null;
function toast(m,accion,fn){ if(tst)tst.remove(); tst=document.createElement('div'); tst.className='toast'; tst.setAttribute('role','status'); tst.innerHTML='<span>'+esc(m)+'</span>'+(accion?'<button>'+esc(accion)+'</button>':'');
  document.body.appendChild(tst); var t=tst; if(accion)t.querySelector('button').onclick=function(){ t.remove(); fn(); }; setTimeout(function(){ if(t.parentNode)t.remove(); },accion?6000:3600); }

/* ---------------- Reporte (PDF / imagen) ---------------- */
var PROD={tri:true,flu:false,boro:false}, PLX={}, PER='corto';
/* 12-dic-2026 (él): por defecto el reporte cubre lo atrasado + el mes actual y el siguiente; opción de todo el año */
function perMeses(){ var d=M.fechaDe(R.hoy), y=d.getUTCFullYear(), m=d.getUTCMonth(), p=function(n){return ('0'+n).slice(-2);}; return [y+'-'+p(m+1),(m===11?y+1:y)+'-'+p(m===11?1:m+2)]; }
function enPeriodo(o){ if(PER!=='corto')return true; return o.estado==='vencido'||(o.ap==='no'&&o.fMad!=null&&o.fMad<R.hoy)||perMeses().indexOf(mesKey(o))>=0; }
function perTxt(){ var k=perMeses(); return PER==='corto'?'Atrasadas + '+mesTxt(k[0],1)+' y '+mesTxt(k[1],1):'Todo el año'; }
function rcUsar(){ return RC.filter(function(c){ return (PROD.tri||!/^Trinex/.test(c[0]))&&(PROD.flu||!/^Fluaz/.test(c[0]))&&(PROD.boro||!/^Boro/.test(c[0])); }); }
function prodTxt(t,largo){ var p=[]; if(PROD.tri)p.push(largo?'Trinexapac '+nf(t.ts,0)+' L seca / '+nf(t.th,0)+' L húmeda':'Trinex. '+nf(t.ts,0)+' L S · '+nf(t.th,0)+' L H'); if(PROD.flu)p.push(largo?'Fluazifop '+nf(t.fs,0)+' / '+nf(t.fh,0)+' L':'Fluaz. '+nf(t.fs,0)+' L S · '+nf(t.fh,0)+' L H'); if(PROD.boro)p.push('Boro '+nf(t.b,0)+' kg'); return p; }
/* 12-dic-2026 (él): semana ISO de la fecha de madurante con el mes y el año (los del jueves de esa semana, como en el calendario de gráficos) */
function semTxt(s){ if(s==null)return '—'; var w=semIso(s), r=semRango(s); if(r.cruza)return 'Sem '+w[0]+' · '+r.t; var  j=s-((M.fechaDe(s).getUTCDay()+6)%7)+3; return 'Sem '+w[0]+' · '+MESES[M.fechaDe(j).getUTCMonth()]+' '+w[1]; }
function plantaDe(o){ return o.planta||'(sin planta)'; }
function listaBase(){ return VIS.filter(function(o){return !o.excluida;}); }
function pls0(){ var s={}; listaBase().forEach(function(o){ s[plantaDe(o)]=1; }); return s; }
function lista(){ return listaBase().filter(function(o){return !PLX[plantaDe(o)]&&enPeriodo(o);}).slice().sort(function(a,b){ return (a.fMad==null)-(b.fMad==null)||(a.fMad-b.fMad)||a.i-b.i; }); }
function filtrosTxt(){ var f=[]; if(U.hda)f.push('Hacienda '+((R.filas.filter(function(o){return o.hda===U.hda;})[0]||{}).hdaCorta||U.hda)); if(U.planta)f.push('Planta '+U.planta); if(U.mes)f.push('Mes '+mesTxt(U.mes)); if(U.est!=='todos')f.push('Estado '+({urgvenc:'vencidas y próximos 14 días',sindosis:'sin dosis',div:'pendientes por dividir en el OSA'}[U.est]||(gruposBot().filter(function(x){return x[0]===U.est;})[0]||['',''])[1])); if(U.q)f.push('Búsqueda «'+U.q+'»'); return f.length?f.join('; '):'ninguno'; }
var RC=[['Sector',22,'l',function(o){return String(o.sector||o.hdaCorta||'');}],['Lote',12,'l',function(o){return String(o.lote);}],['Suerte',16,'l',function(o){return String(o.suerte||'');}],['Área',11,'r',function(o){return nf(o.area,2);}],
  ['Variedad',21,'l',function(o){return String(o.variedad||'');}],['Cortes',10,'r',function(o){return o.cortes+(o.plantilla?' P':' S');}],['Edad actual',17,'r',function(o){return o.edad==null||o.renovOSA?'—':nf(o.edad,1)+' m';}],['F. cosecha estimada',18,'r',function(o){return fdn(o.fEst);}],['Edad cos.',14,'r',function(o){return nf(o.edadPond,1);}],
  ['TCH',10,'r',function(o){return nf(o.tch,0);}],['Trinex. S',13,'r',function(o){return o.ap==='no'?'—':nf(o.ts,1);}],['Trinex. H',13,'r',function(o){return o.ap==='no'?'—':nf(o.th,1);}],['Fluaz. S',12,'r',function(o){return o.ap==='no'?'—':nf(o.fs,1);}],['Fluaz. H',12,'r',function(o){return o.ap==='no'?'—':nf(o.fh,1);}],
  ['Boro g/ha',13,'r',function(o){return o.b==null||o.ap==='no'?'—':nf(o.b,0);}],['F. madurante',19,'r',function(o){return fdn(o.fMad);},1],['Semana',14,'l',function(o){return semTxt(o.fMad);}],['Planta',15,'l',function(o){return plantaDe(o).replace(/^Ing\.\s*/,'');}],['Estado',25,'l',function(o){return estTxt(o);}]];
/* Datos del informe que se comparte. El dibujo está en informe.js (MADINF.informe); aquí solo se juntan textos y cifras (26-dic-2026) */
var EKEYS=['vencido','semana','urgente','proximo','programado','aplicada','atr','restr','sin'], ENOM={restr:'Con restricción',vencido:'Vencido',semana:'Próx. 7 días',urgente:'Próx. 14 días',proximo:'Próximo',programado:'Programado',aplicada:'Aplicada',atr:'Aplicada · atrasada',sin:'Sin fecha'};
function rvKey(o){ return o.estado==='aplicada'&&o.atrasada?'atr':(EKEYS.indexOf(o.estado)>=0?o.estado:'sin'); }
/* Edad actual (13-dic-2026, él): rojo = ya pasó la edad de cosecha, amarillo = le falta 1 mes o menos, verde = falta más */
function rvEdad(o){ if(o.edad==null||o.renovOSA)return 'nada'; var f=o.mesesCos-o.edad; return f<=0?'rojo':(f<=1?'amar':'verde'); }
function rvEstado(o){ var p=estTxt(o).split(' · '), s=p.slice(1); if(o.ap==='parcial')s.unshift((o.fAplica!=null?'':'Parcial ')+parcTxt(o)); return [p[0],s.join(' · ')]; }
function informeDe(){
  var l=lista(), tt=totales(l), cfg=R.cfg, grupos={}, orden=[], ag={}, hayR=l.some(function(o){return o.ap==='no';});
  l.forEach(function(o){ var k=mesKey(o)||'sin'; if(!grupos[k]){ grupos[k]=[]; orden.push(k); } grupos[k].push(o); k=rvKey(o); ag[k]=ag[k]||{n:0,ha:0}; ag[k].n++; ag[k].ha+=o.haM; });
  var nS=function(n){ return n+(n===1?' suerte':' suertes'); }, mes=function(k){ return k==='sin'?'Sin fecha':mesTxt(k,1); }, m1=function(v){ return nf(v,1).replace(',0',''); };
  var C=rcUsar(), kc={'Lote':'lote','Edad actual':'edad','F. madurante':'fmad','Semana':'semana','Estado':'estado','Variedad':'variedad','Sector':'nombre','Planta':'nombre'};
  var cols=C.map(function(c){ var k=/^(Trinex|Fluaz|Boro)/.test(c[0])?'dosis':kc[c[0]]||''; return {t:c[0],k:k,a:k==='edad'||k==='fmad'?'c':c[2]}; });
  var mc=[], mp=[]; if(PROD.tri){ mc.push(['Trinex.','seca L'],['Trinex.','húmeda L']); mp.push('ts','th'); } if(PROD.flu){ mc.push(['Fluaz.','seca L'],['Fluaz.','húmeda L']); mp.push('fs','fh'); } if(PROD.boro){ mc.push(['Boro','kg']); mp.push('b'); }
  var fm=function(t,u){ return {t:t,n:nf(u.n),ha:u.ha,haT:nf(u.ha,1),p:mp.map(function(k){return nf(u[k],k==='b'?1:0);})}; };
  var pl={}; l.forEach(function(o){ pl[plantaDe(o).replace(/^Ing\.\s*/,'')]=1; }); pl=Object.keys(pl).sort();
  var fi=filtrosTxt(), apa=[]; if(tt.haSem>0.004)apa.push(nf(tt.haSem,2)+' ha en semillero'); if(tt.haRes>0.004)apa.push(nf(tt.haRes,2)+' ha con restricción');
  return {prueba:NB.prueba,titulo:'Cosecha '+cfg.anio,zona:zonaTxt(),osa:fechaOsa(),gen:ahora(),
    cuadros:[[nf(tt.n),'',tt.n===1?'suerte a madurar':'suertes a madurar'],[nf(tt.ha,1),'ha','área a madurar'],PROD.tri?[nf(tt.ts,0)+' / '+nf(tt.th,0),'L','Trinexapac seca / húmeda']:PROD.flu?[nf(tt.fs,0)+' / '+nf(tt.fh,0),'L','Fluazifop seca / húmeda']:PROD.boro?[nf(tt.b,0),'kg','Boro por aplicar']:['—','','sin productos'],[nf(tt.ep,1),'m','edad cosecha pond.']],
    param:perTxt()+' · '+(pl.length===1?'Planta: ':'Plantas: ')+pl.join(', ')+(fi==='ninguno'?'':' · Filtros: '+fi)+' · Plantillas a '+m1(cfg.plantilla)+' meses · Socas a '+m1(cfg.soca)+' meses · Madurante '+cfg.semanas+' semanas antes de la cosecha',
    aparte:apa.length?'Aparte, sin sumar: '+apa.join(' y '):'',
    estados:EKEYS.filter(function(k){return ag[k];}).map(function(k){ return {k:k,ha:ag[k].ha,haT:nf(ag[k].ha,ag[k].ha&&ag[k].ha<1?1:0),t:ENOM[k]+' · '+nS(ag[k].n)}; }),
    meses:{cols:mc,filas:orden.map(function(k){return fm(mes(k),totales(grupos[k]));}),total:fm('Total',tt)},
    cols:cols,
    secs:orden.map(function(k){ var t=totales(grupos[k]); return {t:mes(k),sub:nS(t.n)+' · '+nf(t.ha,1)+' ha'+prodTxt(t,false).slice(0,1).map(function(s){return ' · '+s;}).join(''),
      filas:grupos[k].map(function(o){ return {k:rvKey(o),e:rvEdad(o),v:C.map(function(c){ return c[0]==='Estado'?rvEstado(o):c[0]==='Semana'?semTxt(o.fMad).split(' · '):c[3](o)||'—'; })}; })}; }),
    leyenda:EKEYS.slice(0,6).concat(hayR?['restr']:[]).map(function(k){return [k,ENOM[k]];}),
    nota:'Dosis (L/ha) = TCH × cc/Ton ÷ 1000 · Litros = dosis × área · S = temporada seca, H = temporada húmeda · Fecha madurante = cosecha estimada − '+cfg.semanas+' semanas'}; }
function paginas(){ return window.MADINF.informe(informeDe()); }
function cvJpeg(cv){ return new Promise(function(ok,ko){ cv.toBlob(function(b){ if(!b)return ko(new Error('imagen vacía')); b.arrayBuffer().then(function(buf){ ok({d:new Uint8Array(buf),w:cv.width,h:cv.height}); },ko); },'image/jpeg',0.9); }); }
function pdfTxt(s){ var h='FEFF'; for(var i=0;i<s.length;i++)h+=('000'+s.charCodeAt(i).toString(16).toUpperCase()).slice(-4); return '<'+h+'>'; }
function pdfArmar(imgs,titulo){ /* carta horizontal, una imagen por página */
  var enc=new TextEncoder(), parts=[], off=0, xref=[], n=imgs.length, W=792, H=612;
  function put(x){ var b=typeof x==='string'?enc.encode(x):x; parts.push(b); off+=b.length; }
  function obj(k,fn){ xref[k]=off; put(k+' 0 obj\n'); fn(); put('\nendobj\n'); }
  put('%PDF-1.4\n%âãÏÓ\n');
  obj(1,function(){put('<< /Type /Catalog /Pages 2 0 R >>');});
  var kids=[]; for(var i=0;i<n;i++)kids.push((4+i*3)+' 0 R');
  obj(2,function(){put('<< /Type /Pages /Count '+n+' /Kids ['+kids.join(' ')+'] >>');});
  obj(3,function(){put('<< /Title '+pdfTxt(titulo)+' /Producer (Madurantes CAVI) >>');});
  imgs.forEach(function(im,i){ var pg=4+i*3, c=pg+1, x=pg+2, cs='q '+W+' 0 0 '+H+' 0 0 cm /Im0 Do Q';
    obj(pg,function(){put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /Im0 '+x+' 0 R >> >> /Contents '+c+' 0 R >>');});
    obj(c,function(){put('<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');});
    obj(x,function(){put('<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.d.length+' >>\nstream\n');put(im.d);put('\nendstream');}); });
  var tot=3+n*3, xo=off, s='xref\n0 '+(tot+1)+'\n0000000000 65535 f \n';
  for(var k=1;k<=tot;k++)s+=('000000000'+xref[k]).slice(-10)+' 00000 n \n';
  put(s+'trailer\n<< /Size '+(tot+1)+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xo+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'}); }
function bajar(blob,nombre){ var url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(url); },8000); }
function nombreBase(p){ return p+'_'+zonaArch()+'_'+R.cfg.anio+'_'+hoyISO(); }
/* espera las letras del informe antes de dibujar */
function vistaPrevia(fmt){ window.MADINF.fuentes().then(function(){ previa(fmt); }); }
function previa(fmt){
  if(!listaBase().length){ toast('No hay suertes para el reporte con estos filtros.'); return; }
  var pags=lista().length?paginas():[], v=velo('',true);
  /* 12-dic-2026 (él): filtro por planta de cosecha en el reporte, como el de productos */
  var pls={}; listaBase().forEach(function(o){ pls[plantaDe(o)]=(pls[plantaDe(o)]||0)+1; });
  var chkP=function(p){ return '<label class="sw"><input type="checkbox" data-planta="'+esc(p)+'"'+(PLX[p]?'':' checked')+'> '+esc(p)+' <small>('+pls[p]+')</small></label>'; };
  v.querySelector('.hoja').classList.add('prev');
  /* 12-dic-2026 (él): «para el informe pregúntame con qué productos; normalmente solo va con el Trinexapac» */
  var chk=function(k,t){ return '<label class="sw"><input type="checkbox" data-prod="'+k+'"'+(PROD[k]?' checked':'')+'> '+t+'</label>'; };
  v.querySelector('.hoja').innerHTML=cab('Vista previa del reporte',pags.length+' páginas · hoja carta horizontal')+
    '<div class="prod-rep"><b>¿Qué periodo?</b><label class="sw"><input type="radio" name="per" data-per="corto"'+(PER==='corto'?' checked':'')+'> '+esc('Atrasadas + '+mesTxt(perMeses()[0],1)+' y '+mesTxt(perMeses()[1],1))+'</label><label class="sw"><input type="radio" name="per" data-per="todo"'+(PER==='todo'?' checked':'')+'> Todo el año (completo)</label></div>'+
    '<div class="prod-rep"><b>¿Con qué productos sale el reporte?</b>'+chk('tri','Trinexapac')+chk('flu','Fluazifop')+chk('boro','Boro')+'</div>'+
    '<div class="prod-rep"><b>¿De qué plantas de cosecha?</b>'+Object.keys(pls).sort().map(chkP).join('')+'</div>'+(pags.length?'':'<p class="prod-vacio">'+(Object.keys(pls).every(function(p){return PLX[p];})?'Marque al menos una planta de cosecha para ver el reporte.':'No hay suertes atrasadas ni para este mes y el siguiente. Elija «Todo el año».')+'</p>')+pags.map(function(c,i){ return '<img alt="Página '+(i+1)+'" src="'+c.toDataURL('image/jpeg',0.7)+'">'; }).join('')+
    '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;position:sticky;bottom:0;background:var(--superficie);padding:8px 0"><button class="btn" data-cerrar>Volver</button><button class="btn'+(fmt==='png'?' pri':'')+'" data-f="png">'+I('img')+' Descargar imagen'+(pags.length>1?' ('+pags.length+')':'')+'</button><button class="btn'+(fmt==='pdf'?' pri':'')+'" data-f="pdf">'+I('pdf')+' Descargar PDF</button></div>';
  v.addEventListener('change',function(ev){ var c=ev.target.closest('[data-prod],[data-planta],[data-per]'); if(!c)return; if(c.hasAttribute('data-per')){ PER=c.getAttribute('data-per'); } else if(c.hasAttribute('data-planta')){ if(c.checked)delete PLX[c.getAttribute('data-planta')]; else PLX[c.getAttribute('data-planta')]=1; } else PROD[c.getAttribute('data-prod')]=c.checked; var y=v.querySelector('.hoja').scrollTop; v.remove(); previa(fmt); var n=document.querySelector('.velo .hoja'); if(n)n.scrollTop=y; });
  v.addEventListener('click',function(ev){ var b=ev.target.closest('[data-f]'); if(!b)return; if(!pags.length){ toast('No hay suertes para descargar con esta selección.'); return; }
    if(b.getAttribute('data-f')==='pdf'){ Promise.all(pags.map(cvJpeg)).then(function(im){ bajar(pdfArmar(im,'Programación de madurante '+R.cfg.anio),nombreBase('Madurante')+'.pdf'); toast('PDF descargado'); }); }
    else { var i=0; (function sig(){ if(i>=pags.length){ toast(pags.length>1?pags.length+' imágenes descargadas':'Imagen descargada'); return; } var k=i++; pags[k].toBlob(function(bl){ bajar(bl,nombreBase('Madurante')+(pags.length>1?'_p'+(k+1):'')+'.png'); setTimeout(sig,400); },'image/png'); })(); } }); }

/* ---------------- Excel (OSA + columnas de madurante) ---------------- */
var CRC=(function(){var t=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zip(files){ var enc=new TextEncoder(), parts=[], cen=[], off=0, d=new Date();
  var dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF, dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  files.forEach(function(f){ var nm=enc.encode(f[0]), data=enc.encode(f[1]), crc=crc32(data), h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,dt,true);h.setUint16(12,dd,true);
    h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(new Uint8Array(h.buffer),nm,data);
    var c=new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,dt,true);c.setUint16(14,dd,true);
    c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nm); off+=30+nm.length+data.length; });
  var cs=cen.reduce(function(s,x){return s+x.length;},0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob(parts.concat(cen,[new Uint8Array(e.buffer)]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}); }
function xe(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,''); }
function cref(c,r){ var s='',n=c+1; while(n){ var m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=(n-m-1)/26; } return s+(r+1); }
/* hoja: {nombre, anchos:[], filas:[[{v,s}|valor]], fijar:fila, filtro:bool} · estilos: 0 normal, 1 encabezado, 2 fecha, 3 0.00, 4 encabezado nuevo (verde), 5 0.0, 6 0 */
function hojaXml(h){ var nc=0, x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
  h.filas.forEach(function(f){ nc=Math.max(nc,f.length); });
  if(h.fijar)x+='<sheetViews><sheetView workbookViewId="0"><pane ySplit="'+h.fijar+'" topLeftCell="A'+(h.fijar+1)+'" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
  if(h.anchos)x+='<cols>'+h.anchos.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>';}).join('')+'</cols>';
  x+='<sheetData>'+h.filas.map(function(f,r){ return '<row r="'+(r+1)+'">'+f.map(function(c,i){ if(c==null||c==='')return ''; var v=c, s=0; if(typeof c==='object'){ v=c.v; s=c.s||0; } if(v==null||v==='')return s?'<c r="'+cref(i,r)+'" s="'+s+'"/>':'';
      return typeof v==='number'&&isFinite(v)?'<c r="'+cref(i,r)+'"'+(s?' s="'+s+'"':'')+'><v>'+v+'</v></c>':'<c r="'+cref(i,r)+'" t="inlineStr"'+(s?' s="'+s+'"':'')+'><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'; }).join('')+'</row>'; }).join('')+'</sheetData>';
  if(h.filtro&&h.filas.length)x+='<autoFilter ref="A1:'+cref(nc-1,h.filas.length-1)+'"/>';
  return x+'</worksheet>'; }
function libro(hojas){
  var st='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.0"/></numFmts>'+
    '<fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts>'+
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E1DB"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3F4E6"/></patternFill></fill></fills>'+
    '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf/>'+
    '<xf fontId="1" fillId="2" applyFont="1" applyFill="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="2" applyNumberFormat="1"/>'+
    '<xf fontId="1" fillId="3" applyFont="1" applyFill="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fontId="1" applyNumberFormat="1" applyFont="1"/><xf numFmtId="1" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/></cellXfs></styleSheet>';
  var f=[['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+hojas.map(function(h,i){return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';}).join('')+'</Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+hojas.map(function(h,i){return '<sheet name="'+xe(h.nombre)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';}).join('')+'</sheets>'+
      (hojas[0].filtro?'<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\''+xe(hojas[0].nombre)+'\'!$A$1:$'+cref(hojas[0].filas[0].length-1,0).replace(/\d+$/,'')+'$'+hojas[0].filas.length+'</definedName></definedNames>':'')+'</workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+hojas.map(function(h,i){return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>';}).join('')+'<Relationship Id="rId'+(hojas.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml',st]];
  hojas.forEach(function(h,i){ f.push(['xl/worksheets/sheet'+(i+1)+'.xml',hojaXml(h)]); });
  return zip(f); }
var NUEVAS=[['Edad actual (meses)',7,function(o){return o.edad;}],['TCH presupuestado',6,function(o){return o.tch;}],['Renovación',0,function(o){return (o.renov||o.renovOSA)?'X':'';}],
  ['Trinexapac seca (L/ha)',7,function(o){return o.ap==='no'?null:o.ts;}],['Trinexapac húmeda (L/ha)',7,function(o){return o.ap==='no'?null:o.th;}],['Fluazifop seca (L/ha)',7,function(o){return o.ap==='no'?null:o.fs;}],['Fluazifop húmeda (L/ha)',7,function(o){return o.ap==='no'?null:o.fh;}],
  ['Boro (g/ha)',6,function(o){return o.excluida||o.ap==='no'?null:o.b;}],['Mes cosecha final',0,function(o){return o.mesFinal;}],['Fecha cosecha estimada',2,function(o){return o.fEst==null?null:Math.floor(o.fEst);}],
  ['Edad cosecha pond. (meses)',7,function(o){return o.edadPond;}],['Año',0,function(o){return o.anio;}],['Fecha madurante',5,function(o){return o.fMad==null||o.excluida?null:Math.floor(o.fMad);}],['Estado madurante',0,estLargo]];
function descargarExcel(){
  if(!E||!E.osa){ toast('No hay OSA cargado.'); return; }
  var cols=E.osa.cols, filas=R.filas.filter(enZona), cab=cols.map(function(c){return {v:c,s:1};}).concat(NUEVAS.map(function(n){return {v:n[0],s:4};}));
  var esFecha=cols.map(function(c){ return /fecha|^f\.|ultimo riego|ultima lluvia/i.test(norm(c))&&!/yyyy/.test(c); });
  var datos=[cab].concat(filas.map(function(o){ return o.fila.map(function(v,i){ return (esFecha[i]&&typeof v==='number'&&v>20000)?{v:v,s:2}:v; }).concat(NUEVAS.map(function(n){ var v=n[2](o); return v==null?null:{v:typeof v==='number'?Math.round(v*1000)/1000:v,s:n[1]}; })); }));
  var c=R.cfg, me=quien();
  var par=[[{v:'Parámetros usados',s:1},{v:'',s:1}],['Plantillas (0 cortes): cosecha a (meses)',c.plantilla],['Socas (1 o más cortes): cosecha a (meses)',c.soca],['Madurante: semanas antes de la cosecha',c.semanas],['Días por semana (365/12/4, como el Excel)',Math.round(M.MES/4*1000)/1000],['Año a madurar',c.anio],
    ['OSA',(E.osa.nombre||'')+(E.osa.fecha?' · '+fdn(E.osa.fecha):'')],['Generado',ahora()+(me?' · '+me:'')],[],
    ['Dosis (L/ha) = TCH presupuestado × cc/Ton ÷ 1000. Boro en g/ha fijo por variedad. TCH: el digitado en Madurantes o, si no hay, el PPTO 2027 del Inventario.'],
    ['Fecha cosecha estimada = última cosecha (OSA o la registrada en el Inventario) + meses de plantilla o soca. Fecha madurante = fecha estimada − semanas.']];
  var dos=[[{v:'Variedad',s:1},{v:'Trinexapac seca (cc/Ton)',s:1},{v:'Trinexapac húmeda (cc/Ton)',s:1},{v:'Fluazifop seca (cc/Ton)',s:1},{v:'Fluazifop húmeda (cc/Ton)',s:1},{v:'Boro (g/ha)',s:1}]].concat(c.dosis.map(function(x){ return [x.v,x.ts==null?'ND':x.ts,x.th==null?'ND':x.th,x.fs==null?'ND':x.fs,x.fh==null?'ND':x.fh,x.b==null?'ND':x.b]; }));
  var b=libro([{nombre:'OSA Madurante',filas:datos,fijar:1,filtro:true,anchos:cols.map(function(c){return Math.max(9,Math.min(22,String(c).length+2));}).concat(NUEVAS.map(function(){return 14;}))},
    {nombre:'Parámetros',filas:par,anchos:[48,40]},{nombre:'Dosis por variedad',filas:dos,anchos:[16,14,14,14,14,12]}]);
  bajar(b,nombreBase('Madurantes')+'.xlsx'); toast('Excel descargado'); }

/* ---------------- Conexión con acceso.js y nube.js ---------------- */
NB.conectar({
  estado:function(){ pintarRed(); },
  cambio:function(){ if(!document.querySelector('.velo')){ recalcular(); render(); } else { recalcular(); } },
  aviso:function(m){ toast(m); },
  sesionVencida:function(){ if(window.CLAPP&&window.CLAPP.sesionVencida)window.CLAPP.sesionVencida(); }
});
window.MAD={
  open:function(){ ABIERTO=true; app.hidden=false; recalcular(); render(); NB.sincronizar(); },
  refrescar:function(){ recalcular(); render(); },
  ocultar:function(){ ABIERTO=false; app.hidden=true; }
};
})();
/* Lleva la vista a la tabla después de filtrar desde un aviso o un cuadro (12-dic-2026: «Ver» parecía no hacer nada porque la tabla quedaba abajo) */
function irATabla(){ var c=document.querySelector('.cuenta'); if(!c)return; var top=document.querySelector('.top'), par=document.querySelector('.par'), off=(top?top.offsetHeight:0)+(par?par.offsetHeight:0)+8;
  window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+window.pageYOffset-off),behavior:'smooth'}); }
/* La barra superior puede ocupar una o dos líneas: los parámetros quedan pegados justo debajo */
function ajustarTop(){ var t=document.querySelector('.top'); if(t)document.documentElement.style.setProperty('--top-h',t.offsetHeight+'px'); var g=document.querySelector('.tw.prin thead th.gr'); if(g&&g.offsetHeight)document.documentElement.style.setProperty('--g1',g.offsetHeight+'px'); }
window.addEventListener('resize',ajustarTop);
/* 12-dic-2026: «sin dosis» es exactamente lo que cuenta el aviso (sin TCH presupuestado o variedad sin tabla) */
function sinDosis(o){ return !o.excluida&&o.ap!=='no'&&(o.tch==null||!o.dosis); }
