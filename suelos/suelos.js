/* Suelos CAVI · pantalla. App independiente (suelos-app/), creada el 17-dic-2026.
   Pestañas: General (rangos por área, como la hoja GENERAL del Excel) · Mapa (interpolado IDW o por suerte) · Suertes (último análisis)
   · Muestras (cada análisis del laboratorio, corregible) · Datos (cargar Excel de análisis y descargar el Excel automático). */
(function(){
"use strict";
var M=window.SUELOS_MOTOR, X=window.SUELOS_XLSX, NB=window.NUBE, GEO=window.SUELOS_GEO||[];
var app=document.getElementById('app');
var KU='canalabores-suelos-vista';
var U=(function(){ try{ return Object.assign({tab:'general',zona:'Zona Norte',base:'',hda:'',v:'mo',vista:'interp',clases:'rangos',q:'',anioM:'',nM:200,mas:false,soloSin:false},JSON.parse(localStorage.getItem(KU)||'{}')); }catch(e){ return {tab:'general',zona:'Zona Norte',hda:'',v:'mo',vista:'interp',clases:'rangos',q:'',anioM:'',nM:200,mas:false}; } })();
function guardarU(){ try{ localStorage.setItem(KU,JSON.stringify(U)); }catch(e){} }
var E=null, T=null, RED={e:'',n:0}, abierta=false;

/* ---------------- utilidades ---------------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(n,d){ if(n==null||!isFinite(n))return '—'; return Number(n).toLocaleString('es-CO',{minimumFractionDigits:d==null?1:d,maximumFractionDigits:d==null?1:d}); }
function pct(x){ return fmt(x*100,1)+' %'; }
function fechaTxt(s){ if(!s)return '—'; var d=new Date(Date.UTC(1899,11,30)+Math.floor(s)*864e5); return d.getUTCDate()+' '+['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getUTCMonth()]+' '+d.getUTCFullYear(); }
function puede(){ return !!(window.CLAPP&&window.CLAPP.puede&&window.CLAPP.puede('editar')); }
var tt=null; function toast(m){ if(tt)tt.remove(); tt=document.createElement('div'); tt.className='toast'; tt.setAttribute('role','status'); tt.textContent=m; document.body.appendChild(tt); var t=tt; setTimeout(function(){ if(t.parentNode)t.remove(); },3800); }
function bajar(blob,nombre){ var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nombre; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500); }
function hoyTxt(){ var d=new Date(); return ('0'+d.getDate()).slice(-2)+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+String(d.getFullYear()).slice(-2); }
var DB=window.DIB||{};
function ic(k,s,w){ return DB.ic?DB.ic(k,s,w):''; }
var MQ=window.matchMedia?matchMedia('(max-width:767px)'):{matches:false};
function cel(){ return MQ.matches; } /* en celular las listas son tarjetas */
if(MQ.addEventListener)MQ.addEventListener('change',function(){ if(abierta&&!(document.activeElement&&document.activeElement.matches('input')))render(); });
function cap1(s){ return /^[A-ZÁÉÍÓÚÑ]{3,}$/.test(s)?s.charAt(0)+s.slice(1).toLowerCase():s; }
function com(s){ return String(s).replace(/\./g,','); }
/* color del rango → [texto sobre el color, fondo claro, texto oscuro] */
var TONO={'#B3261E':['#fff','#F8DEDB','#8E1F15'],'#F2C230':['#15201A','#FCF0C4','#5E3F00'],'#2E7D32':['#fff','#DFEDDB','#17522E'],'#3F5FB0':['#fff','#DFE6F7','#1F3C86'],'#D9B26F':['#15201A','#F7ECD6','#4A3218'],'#A0784A':['#fff','#EFE3D3','#4A3218'],'#6B4A2B':['#fff','#E6D9CA','#4A3218']};
function tono(c){ return TONO[c]||['#fff','#F4F6F2','#33403A']; }
function colorDe(vk,x){ var c=M.clase(vk,x); return c==null?null:M.VARK[vk].col[c]; }
/* valor con el color de su rango: casilla de tabla y cuadro de tarjeta */
function cv7(k,x){ var c=colorDe(k,x), q=c&&tono(c); return q?'<span class="cv" style="background:'+q[1]+';color:'+q[2]+'">'+fmt(x,M.VARK[k].d)+'</span>':'<span class="vac">—</span>'; }
function cu7(n,k,x){ var c=colorDe(k,x), q=c&&tono(c); return '<div'+(q?' style="background:'+q[1]+';color:'+q[2]+'"':'')+'><small>'+esc(n)+'</small><b>'+fmt(x,M.VARK[k].d)+'</b></div>'; }
var NC={mo:'M.O.',ph:'pH',p:'Fósforo',k:'Potasio',ca:'Calcio',mg:'Magnesio',na:'Sodio',camg:'Ca/Mg',camgk:'(Ca+Mg)/K',cic:'CIC'};
function cu7s(ks,f){ return '<div class="cuad">'+ks.map(function(k){ return cu7(NC[k],k,f(k)); }).join('')+'</div>'; }
function nomV(k){ return esc(M.VARK[k].n.replace(/ \([^)]*\)$/,'')); }
function anio7(a){ return '<span class="an7'+(a<new Date().getFullYear()-2?' vj':'')+'">'+a+'</span>'; }
/* Qué significa el color de cada número (él, 26-dic-2026) */
function ley7(todo,cod){ var q=function(c,x){ return '<span><i style="background:'+c+'"></i>'+x+'</span>'; };
  return '<div class="ley7">'+q('#2E7D32','<b>Adecuado</b>')+q('#F2C230','<b>Medio</b>'+(todo?' (en Ca/Mg, 1:1)':''))+q('#B3261E','<b>Bajo</b>'+(todo?' (en sodio y (Ca+Mg)/K, alto; en Ca/Mg, 1:2)':' (en pH, ácido)'))+q('#3F5FB0','<b>pH alcalino</b>')+'<button class="lnk" data-a="rangos"'+(cod?' data-de="'+esc(cod)+'"':'')+'>Ver tabla de rangos</button></div>'; }
/* Encabezado de las ventanas: en celular, flecha a la izquierda; en computador, «Cerrar» a la derecha */
function cab7(ti,sub,volver){ return '<header><button class="x7" '+(volver?'data-a="volverFicha" data-de="'+esc(volver)+'"':'data-a="cerrar"')+' aria-label="'+(volver?'Volver a la suerte':'Cerrar')+'">'+ic('atras',24)+ic('x',18)+'<span>'+(volver?'Volver':'Cerrar')+'</span></button><div><h2>'+ti+'</h2><p>'+sub+'</p></div></header>'; }

/* ---------------- datos ---------------- */
/* Muestras idénticas (misma suerte, mismo año, todos los valores iguales) se cuentan una sola vez (él, 17-dic-2026) */
var REPETIDAS=[];
function recalcular(){ if(E&&E.muestras){ var u=M.unicas(E.muestras); REPETIDAS=u.sobran; if(u.sobran.length)E=Object.assign({},E,{muestras:u.muestras}); } else REPETIDAS=[];
  T=M.tablaFinal(E||{}); cacheMapa={}; }
/* Base (él, 19-dic-2026): «002 La Floresta (Base 2)» del OSA → «Base 2 · La Floresta» */
function baseDe(f){ var b=f&&f.o?f.o.base:(f&&f.base)||''; return b||'Sin base'; }
function baseTxt(b){ var m=/^\s*\d+\s+(.+?)\s*\(\s*Base\s*(\d+)\s*\)\s*$/i.exec(b||''); return m?'Base '+m[2]+' · '+m[1]:(b||'Sin base'); }
function baseNum(b){ var m=/Base\s*(\d+)/i.exec(b||''); return m?+m[1]:99; }
function enSel(f){ return (!U.base||baseDe(f)===U.base)&&(!U.hda||f.hda===U.hda); }
function filasFiltradas(conHda){ if(!T)return []; return T.filas.filter(function(f){ return (U.zona==='Todas'||f.zona===U.zona)&&(!U.base||baseDe(f)===U.base)&&(conHda===false||!U.hda||f.hda===U.hda); }); }
function haciendas(){ var s={}; if(T)T.filas.forEach(function(f){ if((U.zona==='Todas'||f.zona===U.zona)&&(!U.base||baseDe(f)===U.base))s[f.hda]=1; }); return Object.keys(s).sort(); }
function bases(){ var s={}; if(T)T.filas.forEach(function(f){ if(U.zona==='Todas'||f.zona===U.zona)s[baseDe(f)]=1; }); return Object.keys(s).sort(function(a,b){ return baseNum(a)-baseNum(b)||a.localeCompare(b); }); }
function lugar(){ return U.hda||(U.base?baseTxt(U.base):(U.zona==='Todas'?'Norte y Sur':U.zona)); }
function nMuestras(){ return E&&E.muestras?Object.keys(E.muestras).length:0; }

/* ---------------- armazón ---------------- */
function etRed(){ var e=RED.e, n=RED.n, s=function(c,k,x,ti){ return '<span class="red'+c+'"'+(ti?' title="'+ti+'"':'')+'>'+ic(k,21)+x+'</span>'; };
  if(e==='sin tabla')return s(' pend','sync','Solo en este equipo','Falta correr el SQL de Suelos en la base');
  if(n)return s(' pend','sync',e==='sincronizando'?'Subiendo…':n+' por subir');
  if(e==='sin señal')return s(' pend','sync','Sin señal');
  if(e==='error')return s(' mal','sync','Error');
  if(e==='sincronizando')return s('','sync','Actualizando…');
  return s('','nube','Guardado','Todo guardado'); }
function subT(){ var o=E&&E.osa, w=window.CLAPP&&window.CLAPP.etiqueta?window.CLAPP.etiqueta():''; return ['Zonas Norte y Sur',o&&o.fecha?'OSA '+fechaTxt(o.fecha):'',w].filter(Boolean).join(' · '); }
var TABS=[['general','General','tab'],['mapa','Mapa','mapa'],['suertes','Suertes','lista'],['muestras','Muestras','mue'],['datos','Datos y Excel','exc7']];
function render(){
  if(!abierta)return;
  var y=window.scrollY, bs=bases(); if(U.base&&bs.indexOf(U.base)<0)U.base=''; var hs=haciendas(); if(U.hda&&hs.indexOf(U.hda)<0)U.hda='';
  var h='<header class="top" id="top"><span class="logo">'+ic('sue',34)+'</span><h1>Análisis de suelos<small>'+esc(subT())+'</small></h1>'+(DB.pl||'')+
    '<span id="red">'+etRed()+'</span>'+
    '<button class="hb" data-a="salir" title="Volver al menú de aplicaciones" aria-label="Salir al menú">'+ic('salir',21)+'<span>Salir</span></button></header>'+
    '<nav class="tabs" aria-label="Secciones">'+TABS.map(function(t){ return '<button data-tab="'+t[0]+'"'+(U.tab===t[0]?' aria-current="page"':'')+'>'+t[1]+'</button>'; }).join('')+'</nav>';
  if(U.tab!=='datos')h+='<div class="fil no-imp"><div class="an"><span class="lb">Zona</span><div class="sg">'+['Zona Norte','Zona Sur','Todas'].map(function(z){ return '<button data-zona="'+z+'" aria-pressed="'+(U.zona===z)+'">'+(z==='Todas'?'Todas':z.replace('Zona ',''))+'</button>'; }).join('')+'</div></div>'+
    '<label>Base<select class="sel" data-f="base"><option value="">Todas</option>'+bs.map(function(x){ return '<option value="'+esc(x)+'"'+(U.base===x?' selected':'')+'>'+esc(baseTxt(x))+'</option>'; }).join('')+'</select></label>'+
    '<label>Sector<select class="sel" data-f="hda"><option value="">Todos</option>'+hs.map(function(x){ return '<option'+(U.hda===x?' selected':'')+'>'+esc(x)+'</option>'; }).join('')+'</select></label>'+
    (U.tab==='mapa'||U.tab==='suertes'?'<label class="an">Variable<select class="sel" data-f="v">'+M.VAR.map(function(v){ return '<option value="'+v.k+'"'+(U.v===v.k?' selected':'')+'>'+esc(v.n)+(v.u?' ('+v.u+')':'')+'</option>'; }).join('')+'</select></label>':'')+'</div>';
  h+='<main id="main">'+cuerpo()+'</main><nav class="abajo no-imp" aria-label="Secciones">'+TABS.map(function(t){ return '<button data-tab="'+t[0]+'"'+(U.tab===t[0]?' aria-current="page"':'')+'>'+ic(t[2],25)+t[1]+'</button>'; }).join('')+'</nav>';
  app.innerHTML=h; app.hidden=false;
  window.scrollTo(0,y);
  if(U.tab==='mapa')montarMapa();
}
function cuerpo(){
  if(!E)return '<p class="nota">Cargando datos…</p>';
  var av='';
  if(E.sinTabla)av+='<div class="aviso">Las tablas de Suelos aún no están en la base de datos (falta correr <b>suelos-esquema.sql</b> en Supabase). Mientras tanto, lo que cargue queda <b>solo en este equipo</b>.</div>';
  var cc=puede()?M.cambiosCodigo(E):[];
  if(cc.length)av+='<div class="aviso"><b>'+(cc.length===1?'Una suerte cambió':cc.length+' suertes cambiaron')+' de Suerte Ing. en el OSA</b> y sus análisis siguen con el código anterior.<br>'+cc.slice(0,8).map(function(x){ return esc(x.hda)+' · lote '+esc(x.lote)+': '+esc(x.de)+' → <b>'+esc(x.a)+'</b> ('+x.ks.length+(x.ks.length===1?' muestra':' muestras')+')'; }).join('<br>')+(cc.length>8?'<br>y '+(cc.length-8)+' más':'')+'<br><button class="btn pri" data-a="pasarCod" style="margin-top:8px">Revisar y pasar los análisis</button></div>';
  if(!E.osa)av+='<div class="aviso mal">No hay OSA vigente en el Inventario: sin él no hay áreas ni sectores.</div>';
  if(!nMuestras()&&U.tab!=='datos')return av+'<div class="aviso">Todavía no hay análisis cargados. Vaya a <b>Datos y Excel</b> y cargue el Excel «Análisis de suelo» (la base) y luego «últimos análisis».</div>';
  if(U.tab==='general')return av+general();
  if(U.tab==='mapa')return av+mapaHtml();
  if(U.tab==='suertes')return av+suertes();
  if(U.tab==='muestras')return av+muestras();
  return av+datos();
}

/* ---------------- General ---------------- */
function tarjetaVar(vk,filas){ var r=M.resumen(filas,vk), v=r.v, nl=/^[A-Z]{2}/.test(v.n)?v.n:v.n.charAt(0).toLowerCase()+v.n.slice(1);
  var pila=r.total?r.b.map(function(b){ return b.ha?'<i style="flex:'+(b.pct*100)+';background:'+b.col+';color:'+tono(b.col)[0]+'" title="'+esc(cap1(b.ni))+': '+fmt(b.ha)+' ha">'+(b.pct>=0.09?Math.round(b.pct*100)+'%':'')+'</i>':''; }).join(''):'';
  return '<section class="card vt" data-ver="'+vk+'" title="Ver en el mapa"><div class="vt-h"><h3>'+esc(v.n)+(v.u?' <i>('+esc(v.u)+')</i>':'')+'</h3><div><small>Prom. pond.</small><b>'+fmt(r.prom,v.d)+'</b></div></div>'+
    '<div class="pila'+(r.total?'':' no')+'">'+(pila||'Sin dato')+'</div>'+
    '<div class="rg7 en"><i></i><span>Rango</span><span>Nivel</span><span class="n">Área (ha)</span><span class="n">% área</span><span class="n">Stes</span></div>'+
    r.b.map(function(b){ return '<div class="rg7'+(b.n?'':' cero')+'"><i style="background:'+b.col+'"></i><span>'+esc(com(b.et))+'</span><b>'+esc(cap1(b.ni))+'</b><span class="n">'+fmt(b.ha,2)+'</span><b class="n">'+fmt(b.pct*100,1)+'</b><span class="n">'+b.n+'</span></div>'; }).join('')+
    '<div class="rg7 tot"><i></i><span class="dos">Total general</span><span class="n">'+fmt(r.total,2)+'</span><span class="n">100,0</span><span class="n">'+r.b.reduce(function(s,b){return s+b.n;},0)+'</span></div>'+
    (vk==='camg'?'<p class="nt7">2:1 es lo deseable; 1:1 y 1:2 indican desbalance.</p>':'')+
    (r.sinDato.n?'<p class="nt7">Sin dato de '+esc(nl)+': '+r.sinDato.n+(r.sinDato.n===1?' suerte':' suertes')+' ('+fmt(r.sinDato.ha,1)+' ha), no entran en el %.</p>':'')+'</section>'; }
function general(){
  var filas=filasFiltradas(), con=filas.filter(function(f){return f.u;}), aT=filas.reduce(function(s,f){return s+f.area;},0), aC=con.reduce(function(s,f){return s+f.area;},0);
  var anios={}; con.forEach(function(f){ anios[f.ultimo]=(anios[f.ultimo]||0)+f.area; });
  var ys=Object.keys(anios).sort(), recientes=con.filter(function(f){ return f.ultimo>=new Date().getFullYear()-2; }).reduce(function(s,f){return s+f.area;},0);
  var kp=function(k,ti,b,s,x,c){ return '<button class="kpi'+(c||'')+'" data-a="kpi" data-k="'+k+'" title="Ver las suertes"><span>'+ti+'</span><b>'+b+'</b><small>'+s+'</small>'+(x||'')+'<u>Ver suertes</u></button>'; };
  var h='<div class="kpis">'+kp('osa','Área del OSA vigente',fmt(aT,1)+' ha',filas.length+' suertes')+
    kp('con','Área con análisis',fmt(aC,1)+' ha',con.length+' suertes · '+(aT?pct(aC/aT):'—')+' del área','<div class="cana"><i style="width:'+(aT?aC/aT*100:0)+'%"></i></div>')+
    kp('rec','Análisis de los últimos 3 años',aC?pct(recientes/aC):'—',fmt(recientes,1)+' ha del área analizada')+
    kp('sin','Sin análisis',fmt(aT-aC,1)+' ha',(filas.length-con.length)+' suertes del OSA','',' si')+'</div>';
  h+='<div><div class="fila tit"><h2>Rangos por área</h2><button class="btn" data-a="rangos">'+ic('lista',20)+' Tabla de rangos</button></div><p class="nota">Toque una variable para verla en el mapa. Stes = suertes.</p></div>';
  h+='<div class="vars">'+M.GENERAL.map(function(k){ return tarjetaVar(k,filas); }).join('')+antiguedad(anios,ys,aC)+'</div>';
  h+='<button class="btn mas7" data-a="mas">'+(U.mas?'Ocultar':'Ver')+' más variables (Ca, Mg, CIC, CE, S, B, Cu, Fe, Mn, Zn, arcilla)</button>';
  if(U.mas)h+='<p class="nota">Estas usan la tabla del laboratorio (encabezado de la Base): Bajo / Medio / Alto. En boro, cobre, hierro, manganeso y zinc, el verde es el nivel medio y el azul está por encima de lo necesario.</p><div class="vars">'+M.VAR.filter(function(v){ return M.GENERAL.indexOf(v.k)<0; }).map(function(v){ return tarjetaVar(v.k,filas); }).join('')+'</div>';
  h+=porBase();
  h+=porHacienda(filas);
  return h; }
/* Tabla de rangos (él, 19-dic-2026): cortes de cada variable con su color y el área que cae en cada rango con el filtro actual */
function fuenteRango(v){ return v.f==='T'?'Hoja «T final» (la tabla del laboratorio no da cortes)':v.k==='arcilla'?'Laboratorio (>35 %); el corte de 20 % es propuesto':'Tabla del laboratorio'; }
function areaRangos(k,filas){ var a=[0,0,0], sd=0, tot=0; filas.forEach(function(f){ if(!f.u)return; tot+=f.area; var c=M.clase(k,f.u[k]); if(c==null)sd+=f.area; else a[c]+=f.area; }); return {a:a,sd:sd,tot:tot-sd}; /* el % sin las de «sin dato», igual que las tarjetas */ }
function rangosHoja(de){ var filas=filasFiltradas(), c7=cel();
  var casi=function(v,R,i){ var c=v.col[i], q=tono(c), p=R.tot?Math.round(R.a[i]/R.tot*100)+' %':'';
    return c7?'<div style="background:'+q[1]+';border-top-color:'+c+'"><small style="color:'+q[2]+'">'+esc(cap1(v.ni[i]))+'</small><b>'+esc(com(v.et[i]))+'</b><span>'+fmt(R.a[i],1)+' ha</span><span>'+p+'</span></div>'
      :'<td class="rg" style="background:'+q[1]+'"><b style="color:'+q[2]+'"><i style="background:'+c+'"></i>'+esc(cap1(v.ni[i]))+'</b><strong>'+esc(com(v.et[i]))+'</strong><span>'+fmt(R.a[i],1)+' ha'+(p?' · '+p:'')+'</span></td>'; };
  var fila=function(v){ var R=areaRangos(v.k,filas), sd=R.sd?fmt(R.sd,1)+' ha':'—', cs=[0,1,2].map(function(i){ return casi(v,R,i); }).join('');
    return c7?'<section class="card tar"><div class="tar-h"><h3>'+esc(v.n)+'</h3><span class="nota">'+esc(v.u)+'</span></div><div class="rm7">'+cs+'</div><p class="nota">Sin dato: '+sd+' · '+esc(fuenteRango(v))+'</p></section>'
      :'<tr><td class="l"><b class="gr">'+esc(v.n)+'</b>'+(v.u?'<small>'+esc(v.u)+'</small>':'')+'</td>'+cs+'<td class="r">'+sd+'</td><td class="l fu7">'+esc(fuenteRango(v))+'</td></tr>'; };
  var tabla=function(l){ return c7?l.map(fila).join(''):'<div class="tw lib"><table class="t trg"><thead><tr><th class="l">Variable</th><th class="l">Bajo</th><th class="l">Medio</th><th class="l">Alto</th><th class="r" title="Suertes con análisis que no traen esta variable">Sin dato</th><th class="l fu7">Fuente</th></tr></thead><tbody>'+l.map(fila).join('')+'</tbody></table></div>'; };
  var h=cab7('Tabla de rangos',esc(lugar())+' · área del OSA de las suertes con análisis en cada rango',de);
  h+='<h3>Variables de la hoja GENERAL</h3>'+tabla(M.GENERAL.map(function(k){ return M.VARK[k]; }));
  h+='<h3>Más variables</h3>'+tabla(M.VAR.filter(function(v){ return M.GENERAL.indexOf(v.k)<0; }));
  h+='<p class="nota">El nombre del rango (Bajo / Medio / Alto) sigue la tabla del laboratorio; en pH son Ácido / Neutro / Alcalino y en Ca/Mg la relación. El color es el mismo de las barras y del mapa: en sodio, conductividad y (Ca+Mg)/K el rojo indica exceso; en los nutrientes, deficiencia. En Ca/Mg lo deseable es 2:1; 1:1 y 1:2 indican desbalance. En boro, cobre, hierro, manganeso y zinc, el nivel medio es el adecuado y el azul está por encima de lo necesario. P = P Bray II; si es 0 o vacío, P Olsen.</p>';
  h+='<div class="fila"><button class="btn pri" data-a="rangosXls">'+ic('baja',21)+' Descargar esta tabla (Excel)</button></div>';
  abrirHoja(h); }
function rangosExcel(){ var filas=filasFiltradas(), fil=[['Variable','Unidad','Bajo','Medio','Alto','Ha bajo','Ha medio','Ha alto','Ha sin dato','Fuente'].map(function(c){ return {v:c,s:1}; })];
  M.VAR.forEach(function(v){ var R=areaRangos(v.k,filas); fil.push([v.n,v.u,v.ni[0]+' ('+v.et[0]+')',v.ni[1]+' ('+v.et[1]+')',v.ni[2]+' ('+v.et[2]+')',{v:R.a[0],s:3},{v:R.a[1],s:3},{v:R.a[2],s:3},{v:R.sd,s:3},fuenteRango(v)]); });
  bajar(X.libro([{nombre:'Rangos',fijar:1,anchos:[24,10,18,18,18,10,10,10,11,40],filas:fil}]),'Tabla de rangos '+lugar().replace(/[·\/]/g,'-')+' '+hoyTxt()+'.xlsx'); toast('Tabla descargada'); }
/* Cuadros de arriba (él, 19-dic-2026): al tocarlos muestran la tabla de suertes que suman ese valor */
var KPI_T={osa:'Suertes del OSA vigente',con:'Suertes con análisis',rec:'Año del último análisis',sin:'Suertes sin análisis de suelo'};
function listaKpi(k){ var filas=filasFiltradas(), lim=new Date().getFullYear()-2, l, grupos;
  if(k==='osa')l=filas; else if(k==='con'||k==='rec')l=filas.filter(function(f){return f.u;}); else l=filas.filter(function(f){return !f.u;});
  if(k==='rec')grupos=[['Más de 3 años · conviene repetir el análisis',l.filter(function(f){return f.ultimo<lim;}).sort(function(a,b){return a.ultimo-b.ultimo||a.hda.localeCompare(b.hda);})],['Últimos 3 años ('+lim+' en adelante)',l.filter(function(f){return f.ultimo>=lim;})]];
  else grupos=[['',l]];
  return {titulo:KPI_T[k],grupos:grupos}; }
function kpiHoja(k){ var L=listaKpi(k), todas=U.zona==='Todas', donde=lugar();
  var h=cab7(esc(L.titulo),esc(donde)+' · toque una suerte para ver su análisis');
  L.grupos.forEach(function(g){ var l=g[1], ha=l.reduce(function(s,f){return s+f.area;},0);
    h+='<div>'+(g[0]?'<h3>'+esc(g[0])+'</h3>':'')+'<p class="nota"><b>'+l.length+'</b> suertes · <b>'+fmt(ha,1)+' ha</b></p></div>'+
      (l.length?'<div class="tw lib"><table class="t"><thead><tr><th class="l">Lote<small>Sec-Ste</small></th><th class="l">Sector</th>'+(todas?'<th>Zona</th>':'')+'<th class="r">Área (ha)</th>'+(k==='sin'?'':'<th>Último análisis</th>')+'</tr></thead><tbody>'+
      l.map(function(f){ return '<tr data-cod="'+esc(f.cod)+'"><td class="l"><b class="lo">'+esc(f.lote)+'</b><small>'+esc(f.cod)+'</small></td><td class="l">'+esc(f.hda)+'</td>'+(todas?'<td>'+esc(f.zona.replace('Zona ',''))+'</td>':'')+'<td class="r"><b>'+fmt(f.area,2)+'</b></td>'+(k==='sin'?'':'<td>'+(f.ultimo?anio7(f.ultimo):'—')+'</td>')+'</tr>'; }).join('')+
      '<tr class="tot"><td class="l" colspan="'+(todas?3:2)+'">Total</td><td class="r">'+fmt(ha,2)+'</td>'+(k==='sin'?'':'<td></td>')+'</tr></tbody></table></div>':'<p class="nota">No hay suertes en este grupo.</p>'); });
  h+='<div class="fila"><button class="btn pri" data-a="kpiXls" data-k="'+k+'">'+ic('baja',21)+' Descargar esta lista (Excel)</button></div>';
  abrirHoja(h); }
function kpiExcel(k){ var L=listaKpi(k), fil=[[{v:'Grupo',s:1},{v:'Zona',s:1},{v:'Hacienda',s:1},{v:'Lote',s:1},{v:'Sec-Ste',s:1},{v:'Área (ha)',s:1},{v:'Último análisis',s:1}]];
  L.grupos.forEach(function(g){ g[1].forEach(function(f){ fil.push([g[0]||L.titulo,f.zona,f.hda,f.lote,f.cod,{v:f.area,s:3},f.ultimo||'']); }); });
  bajar(X.libro([{nombre:'Suertes',fijar:1,filtro:1,anchos:[34,12,20,8,12,11,14],filas:fil}]),L.titulo+' '+lugar().replace(/[·\/]/g,'-')+' '+hoyTxt()+'.xlsx'); toast('Lista descargada'); }
function antiguedad(anios,ys,aC){ if(!ys.length)return '';
  var max=Math.max.apply(null,ys.map(function(y){return anios[y];}));
  return '<section class="card vt fijo"><div class="vt-h"><h3>Año del último análisis</h3><div><small>ha</small></div></div><div class="anios" role="img" aria-label="Área por año del último análisis">'+ys.map(function(y){ var vj=+y<new Date().getFullYear()-2;
    return '<div><b>'+fmt(anios[y],0)+'</b><i class="'+(vj?'vj':'')+'" style="height:'+Math.max(4,Math.round(anios[y]/max*130))+'px"></i>'+y+'</div>'; }).join('')+'</div><p class="nt7 con-i"><i></i>Análisis de más de 3 años: conviene repetirlo.</p></section>'; }
/* Resumen por base (él, 19-dic-2026): todas las bases de la zona; tocar una filtra todo por ella */
function porBase(){ if(!T)return ''; var g={}; T.filas.forEach(function(f){ if(U.zona!=='Todas'&&f.zona!==U.zona)return; var b=baseDe(f), x=g[b]||(g[b]={b:b,zona:f.zona,hs:{},a:0,ac:0,s:{},w:{},moB:0}); x.hs[f.hda]=1; x.a+=f.area; if(!f.u)return; x.ac+=f.area;
    ['mo','ph','p','k'].forEach(function(k){ var v=f.u[k]; if(v==null)return; x.s[k]=(x.s[k]||0)+v*f.area; x.w[k]=(x.w[k]||0)+f.area; }); if(M.clase('mo',f.u.mo)===0)x.moB+=f.area; });
  var l=Object.keys(g).map(function(k){return g[k];}).sort(function(a,b){ return a.zona.localeCompare(b.zona)||baseNum(a.b)-baseNum(b.b); }), ks=['mo','ph','p','k'];
  if(l.length<2&&!U.base)return '';
  var cab='<div><h2>Resumen por base</h2><p class="nota">Toque una base para ver solo esa base en todas las pestañas</p>'+(U.base?'<button class="btn" data-a="todasBases" style="margin-top:8px">Ver todas las bases</button>':'')+'</div>'+ley7(false);
  var con=function(x){ return x.a?Math.round(x.ac/x.a*100):0; }, med=function(x,k){ return x.w[k]?x.s[k]/x.w[k]:null; }, moB=function(x){ return x.ac?Math.round(x.moB/x.ac*100)+' %':'—'; };
  if(cel())return cab+l.map(function(x){ var nh=Object.keys(x.hs).length; return '<button class="card tar'+(U.base===x.b?' sel':'')+'" data-base="'+esc(x.b)+'"><span class="tar-h"><span><b class="gr">'+esc(baseTxt(x.b))+'</b><small>'+esc(x.zona)+' · '+nh+(nh===1?' sector':' sectores')+'</small></span>'+ic('sig9',20)+'</span><p>Área OSA <b>'+fmt(x.a,1)+' ha</b> · con análisis <b>'+fmt(x.ac,1)+' ha ('+con(x)+'%)</b></p>'+cu7s(ks,function(k){ return med(x,k); })+'<p>M.O. baja: <b>'+moB(x)+'</b>'+(x.ac?' del área':'')+'</p></button>'; }).join('');
  return cab+'<div class="tw lib"><table class="t"><thead><tr><th class="l">Base</th><th>Sectores</th><th class="r">Área OSA</th><th class="r">Con análisis</th>'+
    ks.map(function(k){ return '<th>'+nomV(k)+'</th>'; }).join('')+'<th class="r">M.O. baja</th></tr></thead><tbody>'+
    l.map(function(x){ return '<tr data-base="'+esc(x.b)+'"'+(U.base===x.b?' class="sel"':'')+'><td class="l"><b>'+esc(baseTxt(x.b))+'</b>'+(U.zona==='Todas'?'<small>'+esc(x.zona)+'</small>':'')+'</td><td title="'+esc(Object.keys(x.hs).sort().join(', '))+'">'+Object.keys(x.hs).length+'</td><td class="r">'+fmt(x.a,1)+'</td><td class="r">'+fmt(x.ac,1)+'<small>'+con(x)+'%</small></td>'+
      ks.map(function(k){ return '<td>'+cv7(k,med(x,k))+'</td>'; }).join('')+'<td class="r"><b>'+moB(x)+'</b></td></tr>'; }).join('')+'</tbody></table></div>'; }
function porHacienda(filas){ var g={};
  filas.forEach(function(f){ var x=g[f.hda]||(g[f.hda]={hda:f.hda,zona:f.zona,a:0,ac:0,s:{},w:{},ymin:null,ymax:null}); x.a+=f.area; if(!f.u)return; x.ac+=f.area;
    x.ymin=x.ymin==null?f.ultimo:Math.min(x.ymin,f.ultimo); x.ymax=x.ymax==null?f.ultimo:Math.max(x.ymax,f.ultimo);
    ['mo','ph','p','k','na','camg','camgk'].forEach(function(k){ var v=f.u[k]; if(v==null)return; x.s[k]=(x.s[k]||0)+v*f.area; x.w[k]=(x.w[k]||0)+f.area; }); });
  var ks=['mo','ph','p','k','na','camg','camgk'];
  var l=Object.keys(g).map(function(k){return g[k];}).sort(function(a,b){ return a.zona.localeCompare(b.zona)||a.hda.localeCompare(b.hda); });
  var cab='<div><h2>Promedio ponderado por sector</h2><p class="nota">Último análisis de cada suerte, ponderado por el área del OSA. El color es el rango.</p></div>'+ley7(true);
  var con=function(x){ return x.a?Math.round(x.ac/x.a*100):0; }, med=function(x,k){ return x.w[k]?x.s[k]/x.w[k]:null; }, an=function(x){ return x.ymin==null?'—':x.ymin===x.ymax?x.ymin:x.ymin+'–'+x.ymax; };
  if(cel())return cab+l.map(function(x){ return '<button class="card tar" data-hda="'+esc(x.hda)+'"><span class="tar-h"><span><b class="gr">'+esc(x.hda)+'</b><small>'+esc(x.zona)+(x.ymin==null?'':' · '+(x.ymin===x.ymax?'año ':'años ')+an(x))+'</small></span>'+ic('sig9',20)+'</span><p>Área OSA <b>'+fmt(x.a,1)+' ha</b> · con análisis <b>'+fmt(x.ac,1)+' ha ('+con(x)+'%)</b></p>'+cu7s(ks,function(k){ return med(x,k); })+'</button>'; }).join('');
  return cab+'<div class="tw lib"><table class="t"><thead><tr><th class="l">Sector</th><th class="r">Área OSA</th><th class="r">Con análisis</th><th>Años</th>'+
    ks.map(function(k){ return '<th>'+nomV(k)+'</th>'; }).join('')+'</tr></thead><tbody>'+
    l.map(function(x){ return '<tr data-hda="'+esc(x.hda)+'"><td class="l"><b>'+esc(x.hda)+'</b>'+(U.zona==='Todas'?'<small>'+esc(x.zona)+'</small>':'')+'</td><td class="r">'+fmt(x.a,1)+'</td><td class="r">'+fmt(x.ac,1)+'<small>'+con(x)+'%</small></td><td class="nw">'+an(x)+'</td>'+
      ks.map(function(k){ return '<td>'+cv7(k,med(x,k))+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>'; }

/* ---------------- Suertes ---------------- */
var COLS_S=['mo','ph','p','k','ca','mg','na','camg','camgk','cic'];
function suertes(){
  var q=(U.q||'').toLowerCase(), filas=filasFiltradas().filter(function(f){ if(U.soloSin&&f.u)return false; if(!q)return true; return (f.cod+' '+f.hda+' '+f.lote).toLowerCase().indexOf(q)>=0; });
  var h='<div class="fila bus no-imp">'+busca('Buscar suerte, lote o sector')+
    '<label class="chk"><input type="checkbox" data-f="soloSin"'+(U.soloSin?' checked':'')+'>Solo suertes sin análisis</label><span class="cta"><b>'+filas.length+(filas.length===1?' suerte':' suertes')+'</b> · '+fmt(filas.reduce(function(s,f){return s+f.area;},0),1)+' ha</span></div>'+ley7(true);
  if(!filas.length)h+='<p class="card vacio">Ninguna suerte con esos filtros.</p>';
  else if(cel())h+='<div class="tarjs">'+filas.map(function(f){ var u=f.u; return '<button class="card tar" data-cod="'+esc(f.cod)+'"><span class="tar-h"><span><b class="lo">'+esc(f.lote)+'</b><small>'+esc(f.hda)+' · '+esc(f.cod)+'</small></span><span class="der"><b>'+fmt(f.area,2)+' ha</b><span>'+(u?anio7(f.ultimo)+' '+u.n+(u.n===1?' muestra':' muestras'):'Sin análisis')+'</span></span></span>'+(u?cu7s(COLS_S,function(k){ return u[k]; }):'')+'</button>'; }).join('')+'</div>';
  else h+='<div class="tw"><table class="t ts"><thead><tr><th class="l">Lote<small>Sec-Ste</small></th><th class="l">Sector</th><th class="r">Área (ha)</th><th>Último año</th><th>Muestras</th>'+
    COLS_S.map(function(k){ var v=M.VARK[k]; return '<th'+(k===U.v?' class="on"':'')+'>'+nomV(k).replace('Relación ','')+(v.u?'<small>'+esc(v.u)+'</small>':'')+'</th>'; }).join('')+'</tr></thead><tbody>'+
    filas.map(function(f){ var u=f.u; return '<tr data-cod="'+esc(f.cod)+'"><td class="l"><b class="lo">'+esc(f.lote)+'</b><small>'+esc(f.cod)+'</small></td><td class="l">'+esc(f.hda)+'</td><td class="r"><b>'+fmt(f.area,2)+'</b></td>'+
      (u?'<td>'+anio7(f.ultimo)+'</td><td>'+u.n+'</td>'+COLS_S.map(function(k){ return '<td>'+cv7(k,u[k])+'</td>'; }).join(''):'<td class="sa" colspan="'+(COLS_S.length+2)+'">Sin análisis</td>')+'</tr>'; }).join('')+'</tbody></table></div>';
  return h+(T.sinOsa.length?'<details class="card otros"><summary><span><b>'+T.sinOsa.length+' códigos analizados que no están en el OSA vigente</b> <span class="nota">(suertes que cambiaron de código, salieron o códigos mal digitados en el laboratorio)</span></span>'+ic('sig9',20)+'</summary><div class="tw lib"><table class="t"><thead><tr><th class="l">Sec-Ste</th><th class="l">Nombre del laboratorio</th><th>Último año</th><th>Muestras</th><th>M.O.</th><th>pH</th></tr></thead><tbody>'+
      T.sinOsa.map(function(s){ return '<tr data-cod="'+esc(s.cod)+'"><td class="l"><b>'+esc(s.cod)+'</b></td><td class="l">'+esc(s.hdaLab||'')+'</td><td>'+s.ultimo+'</td><td>'+(s.u?s.u.n:'')+'</td><td>'+fmt(s.u&&s.u.mo,2)+'</td><td>'+fmt(s.u&&s.u.ph,2)+'</td></tr>'; }).join('')+'</tbody></table></div></details>':''); }
function busca(p){ return '<label class="campo-q">'+ic('busca',22)+'<input type="search" data-f="q" placeholder="'+p+'" aria-label="'+p+'" value="'+esc(U.q||'')+'"></label>'; }

/* Ficha de una suerte */
function tablones(cod){ return GEO.filter(function(p){ return p.c===cod&&p.a; }).map(function(p){ return p.a.length+(p.a.length===1?' tablón':' tablones')+(p.par?' (lote '+esc(p.l)+')':''); }).join(' · '); }
function ficha(cod){
  var f=T.filas.filter(function(x){return x.cod===cod;})[0]||filaLote(cod), s=(f&&f.s)||T.ps[cod], o=f&&f.o;
  var h=cab7(o?'Lote '+esc(o.lote)+'<span class="solo-e"> · '+esc(o.hda)+'</span>':'Suerte '+esc(cod),(o?'<span class="solo-c">'+esc(o.hda)+' · </span>':'')+esc(f?f.cod||'Sin Suerte Ing. en el OSA':cod)+(o?' · '+fmt(o.area,2)+' ha'+(o.campo?' (campo) · OSA '+fmt(o.osa,2)+' ha':'')+' · '+esc(o.zona)+(o.za?' · Z. agro '+esc(o.za):'')+(o.variedad?' · '+esc(o.variedad):''):' · no está en el OSA vigente')+(tablones(cod)?' · '+tablones(cod):''));
  if(!s){ h+='<div class="aviso">Esta suerte no tiene análisis de suelo cargados.</div>'; abrirHoja(h); return; }
  var ys=Object.keys(s.anios).sort(function(a,b){return b-a;});
  h+='<div class="fila"><b>Análisis de</b><div class="sg" id="fichaAnios">'+ys.map(function(y,i){ return '<button data-fa="'+y+'" aria-pressed="'+(i===0)+'">'+y+'</button>'; }).join('')+'</div></div><div id="fichaVals"></div>';
  if(ys.length>1){ var ke=['mo','ph','p','k','na','camg']; h+='<h3>Evolución</h3>'+ley7(true,cod)+(cel()?ys.map(function(y){ var a=s.anios[y]; return '<div class="evo"><b class="gr">'+y+'</b> <span class="nota">· '+a.n+(a.n===1?' muestra':' muestras')+'</span>'+cu7s(ke,function(k){ return a[k]; })+'</div>'; }).join(''):
    '<div class="tw lib"><table class="t"><thead><tr><th class="l">Año</th><th>Muestras</th>'+ke.map(function(k){ return '<th>'+nomV(k).replace('Relación ','')+'</th>'; }).join('')+'</tr></thead><tbody>'+
    ys.map(function(y){ var a=s.anios[y]; return '<tr class="qui"><td class="l"><b class="lo">'+y+'</b></td><td>'+a.n+'</td>'+ke.map(function(k){ return '<td>'+cv7(k,a[k])+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>'); }
  abrirHoja(h);
  function pintar(y){ var a=s.anios[y];
    document.getElementById('fichaVals').innerHTML='<p>Promedio de <b>'+a.n+' muestra'+(a.n===1?'':'s')+'</b>'+(a.fecha?' · fecha '+fechaTxt(a.fecha):'')+(a.pFuente?' · P = '+a.pFuente:'')+'</p><div class="vals">'+M.VAR.map(function(v){ var x=a[v.k], c=M.clase(v.k,x), q=tono(c==null?'':v.col[c]);
      return '<div style="background:'+q[1]+';border-left-color:'+(c==null?'#8C988F':v.col[c])+'"><small>'+esc(v.n)+(v.u?' ('+esc(v.u)+')':'')+'</small><b>'+fmt(x,v.d)+'</b><em style="color:'+q[2]+'">'+(c==null?'Sin dato':esc(cap1(v.ni[c])))+'</em></div>'; }).join('')+'</div>'+
      '<div class="fila"><button class="btn pri" data-a="verMuestras" data-cod="'+esc(cod)+'" data-anio="'+y+'">'+ic('mue',21)+(a.n===1?' Ver la muestra':' Ver las '+a.n+' muestras')+'</button></div>'; }
  pintar(ys[0]);
  document.getElementById('fichaAnios').addEventListener('click',function(ev){ var b=ev.target.closest('[data-fa]'); if(!b)return; [].forEach.call(this.children,function(x){ x.setAttribute('aria-pressed',x===b); }); pintar(b.getAttribute('data-fa')); });
}
var velo=null;
function abrirHoja(h){ cerrarHoja(); velo=document.createElement('div'); velo.className='velo'; velo.innerHTML='<div class="hoja" role="dialog" aria-modal="true">'+h+'</div>'; document.body.appendChild(velo);
  velo.addEventListener('click',function(ev){ if(ev.target===velo||ev.target.closest('[data-a="cerrar"]'))cerrarHoja(); else manejar(ev); }); }
function cerrarHoja(){ if(velo){ velo.remove(); velo=null; } }
document.addEventListener('keydown',function(e){ if(e.key!=='Escape')return; if(MFULL&&MAPA_FULL&&!document.querySelector('.velo .hoja'))MAPA_FULL(false); else cerrarHoja(); });

/* ---------------- Muestras ---------------- */
function listaMuestras(){ var q=(U.q||'').toLowerCase(), l=[];
  Object.keys((E&&E.muestras)||{}).forEach(function(k){ var d=E.muestras[k]; if(U.anioM&&String(d.anio)!==String(U.anioM))return; var o=T.osa[d.cod];
    if(U.zona!=='Todas'&&o&&o.zona!==U.zona)return; if(U.hda&&(!o||o.hda!==U.hda))return; if(U.base&&(!o||(o.base||'Sin base')!==U.base))return;
    if(q&&(d.cod+' '+(d.hda||'')+' '+(o?o.hda+' '+o.lote:'')).toLowerCase().indexOf(q)<0)return; l.push([k,d,o]); });
  l.sort(function(a,b){ return b[1].anio-a[1].anio||a[1].cod.localeCompare(b[1].cod,undefined,{numeric:true})||String(a[1].id).localeCompare(String(b[1].id),undefined,{numeric:true}); });
  return l; }
var COLS_M=['ph','mo','pB','pO','ca','mg','k','na','camg','cic','ce','s','b','cu','fe','mn','zn','arena','limo','arcilla'];
function muestras(){
  var anios={}; Object.keys(E.muestras||{}).forEach(function(k){ anios[E.muestras[k].anio]=1; });
  var l=listaMuestras(), ver=l.slice(0,U.nM||200), nombre={}; M.CAMPOS.forEach(function(c){ nombre[c[0]]=c[1]; });
  var h='<div class="fila bus no-imp">'+busca('Buscar Sec-Ste, lote o sector')+
    '<select class="sel" data-f="anioM" aria-label="Año"><option value="">Todos los años</option>'+Object.keys(anios).sort(function(a,b){return b-a;}).map(function(y){ return '<option'+(String(U.anioM)===y?' selected':'')+'>'+y+'</option>'; }).join('')+'</select>'+
    '<span class="cta"><b>'+l.length.toLocaleString('es-CO')+(l.length===1?' muestra':' muestras')+'</b>'+(puede()?' · toque una para corregirla':'')+'</span></div>';
  var pie='Un dato corregido queda con fondo amarillo. Si el código no está en el OSA, el nombre es el que puso el laboratorio.', porS='<span class="an7 vj">por subir</span>';
  var quien=function(d,o){ return esc(o?o.hda+' · '+o.lote:(d.hda||'')); }, cor=function(d,k){ var c=d.corr&&d.corr[k]; return c?' class="cor" title="Corregido (antes '+esc(c.antes==null?'vacío':com(c.antes))+')"':''; };
  if(!l.length)h+='<p class="card vacio">Ninguna muestra con esos filtros.</p>';
  else if(cel())h+='<div class="tarjs">'+ver.map(function(x){ var d=x[1], o=x[2]; return '<button class="card tar" data-k="'+esc(x[0])+'"><span class="tar-h"><span><b class="gr">'+quien(d,o)+'</b><small>'+esc(d.cod)+(d.id?' · id '+esc(d.id):'')+(d.prof?' · prof. '+esc(d.prof):'')+'</small></span><span class="der"><b class="gr">'+d.anio+'</b><span>'+(d.pend?porS:d.fecha?fechaTxt(d.fecha):'')+'</span></span></span><div class="cuad">'+COLS_M.filter(function(k){ return d[k]!=null; }).map(function(k){ return '<div'+cor(d,k)+'><small>'+esc(nombre[k])+'</small><b>'+fmt(d[k],2)+'</b></div>'; }).join('')+'</div>'+(d.textura?'<p>Textura: <b>'+esc(d.textura)+'</b></p>':'')+'</button>'; }).join('')+'</div><p class="nota">Solo se muestran los datos que trae cada muestra. '+pie+'</p>';
  else { var gi={ph:1,ce:1,arena:1};
    h+='<div class="tw"><table class="t tm"><thead><tr class="g1"><th class="l" rowspan="2">Año<small>Fecha</small></th><th class="l" rowspan="2">Sector · lote<small>Sec-Ste</small></th><th rowspan="2">id</th><th rowspan="2">Prof</th><th colspan="10" class="gg">Químicos</th><th colspan="7" class="gg">Conductividad y menores</th><th colspan="4" class="gg">Textura del suelo</th></tr><tr class="g2">'+COLS_M.map(function(k){ return '<th'+(gi[k]?' class="gi"':'')+'>'+esc(nombre[k])+'</th>'; }).join('')+'<th>Textura</th></tr></thead><tbody>'+
    ver.map(function(x){ var d=x[1], o=x[2], fe=d.fecha?fechaTxt(d.fecha):'';
      return '<tr data-k="'+esc(x[0])+'"><td class="l nw"><b class="gr">'+d.anio+'</b><small>'+esc(fe.replace(new RegExp(' '+d.anio+'$'),''))+'</small>'+(d.pend?porS:'')+'</td><td class="l"><b class="nw">'+quien(d,o)+'</b><small>'+esc(d.cod)+'</small></td><td>'+esc(d.id||'')+'</td><td>'+esc(d.prof||'')+'</td>'+
        COLS_M.map(function(k){ return '<td'+(gi[k]?' data-gi':'')+cor(d,k)+'>'+(d[k]==null?'':fmt(d[k],2))+'</td>'; }).join('')+'<td>'+esc(d.textura||'')+'</td></tr>'; }).join('')+'</tbody></table></div><p class="nota">'+pie+'</p>'; }
  return h+(l.length>ver.length?'<button class="btn mas7 cen" data-a="masM">'+ic('mas',20)+' Ver '+Math.min(200,l.length-ver.length)+' más</button>':''); }
function editarMuestra(k){
  var d=E.muestras[k]; if(!d)return; var o=T.osa[d.cod], ed=puede();
  var campos=M.CAMPOS.filter(function(c){ return M.NUM.indexOf(c[0])>=0&&c[0]!=='camg'; });
  var h=cab7('<span class="solo-e">Muestra </span>'+esc(d.cod)+' · id '+esc(d.id||'—'),d.anio+(d.fecha?' · '+fechaTxt(d.fecha):'')+' · '+esc(o?o.hda+' lote '+o.lote:(d.hda||''))+(d.prof?' · prof. '+esc(d.prof):'')+(d.origen?' · cargada de «'+esc(d.origen)+'»':''));
  if(!ed)h+='<p class="nota">Solo consulta: las correcciones las hace el Jefe de zona Norte.</p>';
  h+='<form class="form" id="formM">'+campos.map(function(c){ var cor=d.corr&&d.corr[c[0]]; return '<label>'+esc(c[1])+(cor?' <small>(antes '+esc(cor.antes==null?'vacío':String(cor.antes).replace('.',','))+')</small>':'')+'<input inputmode="decimal" name="'+c[0]+'" value="'+(d[c[0]]==null?'':String(+d[c[0]].toFixed(4)).replace('.',','))+'"'+(ed?'':' readonly')+'></label>'; }).join('')+'</form>';
  if(ed)h+='<div class="fila"><button class="btn pri" data-a="guardarM" data-k="'+esc(k)+'">'+ic('ok',21)+' Guardar corrección</button><button class="btn bad der7" data-a="borrarM" data-k="'+esc(k)+'">'+ic('bor',20)+' Borrar muestra</button></div>';
  abrirHoja(h);
  var fm=document.getElementById('formM'); fm.addEventListener('input',function(ev){ var i=ev.target, v=M.num(i.value), a=d[i.name]; i.classList.toggle('cambio',!((v==null&&a==null)||(v!=null&&a!=null&&Math.abs(v-a)<1e-9))); });
}
function guardarMuestra(k){
  var d=E.muestras[k], fm=document.getElementById('formM'); if(!d||!fm)return;
  var n=Object.assign({},d), cambios=0; delete n.pend; n.corr=Object.assign({},d.corr||{});
  [].forEach.call(fm.querySelectorAll('input'),function(i){ if(i.value===i.defaultValue)return; /* la casilla muestra 4 decimales: sin tocarla no es corrección */ var v=i.value.trim()===''?null:M.num(i.value); if(i.value.trim()!==''&&v==null)return; var a=d[i.name];
    if((v==null&&a==null)||(v!=null&&a!=null&&Math.abs(v-a)<1e-9))return; cambios++;
    if(!n.corr[i.name])n.corr[i.name]={antes:a==null?null:a,cuando:new Date().toISOString().slice(0,10)}; n[i.name]=v;
    if(n.corr[i.name].antes===v||(v!=null&&n.corr[i.name].antes!=null&&Math.abs(n.corr[i.name].antes-v)<1e-9))delete n.corr[i.name]; });
  if(!cambios){ toast('No cambió ningún dato.'); return; }
  if(!Object.keys(n.corr).length)delete n.corr;
  n.camg=(n.ca!=null&&n.mg)?n.ca/n.mg:null;
  NB.guardarMuestras([{k:k,d:n}]); E=NB.estado(); recalcular(); cerrarHoja(); render(); toast('Corrección guardada ('+cambios+' dato'+(cambios===1?'':'s')+').'); }

/* ---------------- Datos: cargar y descargar ---------------- */
var CARGA=null;
function datos(){
  var ed=puede(), n=nMuestras(), anios={}; Object.keys((E&&E.muestras)||{}).forEach(function(k){ var a=E.muestras[k].anio; anios[a]=(anios[a]||0)+1; });
  var h='<h2>Datos y Excel</h2><div class="datos">';
  h+='<section class="card hay"><h3>Lo que hay en la app</h3><div class="lin"><div><span>Muestras de laboratorio</span><b>'+n.toLocaleString('es-CO')+'</b></div>'+
    '<div><span>Suertes con análisis (en el OSA)</span><b class="nw">'+(T?T.filas.filter(function(f){return f.u;}).length:0)+' de '+(T?T.filas.length:0)+'</b></div>'+
    (REPETIDAS.length?'<div><span>Repetidas idénticas (se cuenta una sola)</span><b>'+REPETIDAS.length+'</b></div>'+(ed?'<button class="btn" data-a="quitarRep">Quitarlas de la base</button>':''):'')+
    '<div class="largo"><span>OSA vigente (Inventario)</span><b>'+esc(E&&E.osa?E.osa.nombre||'':'—')+'</b></div></div>'+
    (n?'<b>Muestras por año</b>'+porAnio(anios):'')+'</section>';
  h+='<section class="card bajar"><h3>Descargar Excel</h3><button class="btn pri" data-a="excel"'+(n?'':' disabled')+'>'+ic('baja',21)+' Descargar Excel</button><p>Arma el libro completo como el suyo: <b>GENERAL</b> (rangos por área con gráficos y listas para escoger zona y hacienda), <b>T final</b> (último análisis por suerte, con fórmulas), <b>Base</b> (todas las muestras), OSA, Por hacienda, Sin OSA y Rangos. Si corrige un dato en la hoja Base, T final y GENERAL se recalculan solos.</p></section>';
  h+='<section class="card cargar"><h3>Cargar análisis (Excel)</h3>'+(ed?'<label class="drop" id="drop">'+ic('sub',44,1.8)+'<span class="btn osc">Escoger el archivo .xlsx</span><span class="nota solo-e">o arrástrelo aquí</span><input type="file" accept=".xlsx,.xlsm" id="archivo" hidden></label><div id="carga">'+cargaHtml()+'</div><p>Cargue el Excel del laboratorio como «últimos análisis» (hoja DATA CAVI); también sirve el libro «Análisis de suelo» (hoja Base). Se agregan las muestras nuevas y se actualizan las que cambiaron; las que ya están y no vienen en el archivo no se tocan. Si una muestra viene repetida (misma suerte, mismo año y todos los valores iguales) se deja una sola.</p>':'<p>Solo el Jefe de zona Norte carga análisis. Usted puede consultar y descargar.</p><div id="carga">'+cargaHtml()+'</div>')+'</section>';
  return h+'</div>'; }
function porAnio(a){ return '<div class="poran">'+Object.keys(a).sort().map(function(y){ return '<span>'+y+'<b>'+a[y]+'</b></span>'; }).join('')+'</div>'; }
function cargaHtml(){ if(!CARGA)return ''; var c=CARGA, r=c.res;
  if(c.error)return '<div class="aviso mal">'+esc(c.error)+'</div>';
  var nuevosCod={}; c.filas.forEach(function(d){ if(!T.osa[d.cod])nuevosCod[d.cod]=1; });
  var li=function(n,v,c){ return '<div><span>'+n+'</span><b'+(c?' style="color:'+c+'"':'')+'>'+v+'</b></div>'; };
  return '<div class="resc"><b>«'+esc(c.nombre)+'» · hoja '+esc(c.hoja)+'</b><div class="lin">'+li('Muestras leídas',c.filas.length)+li('Nuevas',r.nuevas,'#17603A')+li('Con datos distintos (se actualizan)',r.cambiadas,'#6E4900')+li('Iguales a lo guardado',r.iguales)+
    ((c.repetidas||0)+(r.repetidas||0)?li('Repetidas idénticas (se deja una sola)',(c.repetidas||0)+(r.repetidas||0)):'')+
    (c.descartadas?li('Filas sin año o sin Sec-Ste (no se cargan)',c.descartadas):'')+li('Códigos que no están en el OSA vigente',Object.keys(nuevosCod).length)+'</div>'+porAnio(r.anios)+
    (r.lista.length?'<div class="fila"><button class="btn pri" data-a="guardarCarga">Guardar '+r.lista.length+(r.lista.length===1?' muestra':' muestras')+'</button><button class="btn" data-a="cancelarCarga">Cancelar</button></div>':'<div class="aviso ok">No hay nada nuevo en este archivo.</div>')+'</div>'; }
function leerArchivo(file){
  if(!file)return; CARGA={nombre:file.name,filas:[],res:{nuevas:0,cambiadas:0,iguales:0,lista:[],anios:{}}};
  var div=document.getElementById('carga'); if(div)div.innerHTML='<p class="nota">Leyendo «'+esc(file.name)+'»…</p>';
  file.arrayBuffer().then(X.leer).then(function(hojas){ var l=M.leerAnalisis(hojas,file.name); CARGA.hoja=l.hoja; CARGA.filas=l.filas; CARGA.descartadas=l.descartadas; CARGA.repetidas=l.repetidas; CARGA.res=M.compararCarga(l.filas,(E&&E.muestras)||{}); })
    .catch(function(e){ CARGA.error=e.message||String(e); })
    .then(function(){ var d=document.getElementById('carga'); if(d)d.innerHTML=cargaHtml(); }); }

/* ---------------- Excel automático ---------------- */
function nivelF(v,c){ var a=v.a, b=v.b, op=v.hi==='ge'?'>=':'>';
  return 'IF('+c+'="","SIN DATO",IF('+c+'<'+a+',"'+v.ni[0]+'",IF('+c+op+b+',"'+v.ni[2]+'","'+v.ni[1]+'")))'; }
function excel(){
  if(!T)return; var hj=[], muestrasL=Object.keys(E.muestras||{}).map(function(k){return E.muestras[k];}).sort(function(a,b){ return a.anio-b.anio||a.cod.localeCompare(b.cod,undefined,{numeric:true})||String(a.id||'').localeCompare(String(b.id||''),undefined,{numeric:true}); });
  var NB_=muestrasL.length+1, FIN=Math.max(NB_+3000,5000);
  /* Base */
  var cb=[['Año',7,'anio'],['Planta',10,'planta'],['Empresa',9,'empresa'],['Fecha',11,'fecha'],['Hacienda (laboratorio)',24,'hda'],['Sec',7,'sec'],['Ste',6,'ste'],['Sec-Ste',10,null],['Prof',8,'prof'],['id',6,'id'],
    ['pH',7,'ph'],['pH ext',7,'phExt'],['CE',7,'ce'],['MO',7,'mo'],['P Bray II',8,'pB'],['P Olsen',8,'pO'],['Ca',7,'ca'],['Mg',7,'mg'],['K',7,'k'],['Na',7,'na'],['Ca/Mg',7,'camg'],['CIC',7,'cic'],
    ['Al+3 + H+',8,'alh'],['Al+3',7,'al'],['S',7,'s'],['B',7,'b'],['Cu',7,'cu'],['Fe',7,'fe'],['Mn',7,'mn'],['Zn',7,'zn'],['Arena',7,'arena'],['Limo',7,'limo'],['Arcilla',7,'arcilla'],['Textura',8,'textura'],['En OSA vigente',9,null],['Corregido a mano',22,null],['Archivo de origen',26,'origen']];
  var fb=[cb.map(function(c){ return {v:c[0],s:1}; })];
  muestrasL.forEach(function(d,i){ var r=i+2;
    fb.push(cb.map(function(c,j){ if(j===7)return {v:d.cod,f:'F'+r+'&"-"&G'+r}; if(j===34)return T.osa[d.cod]?'Sí':'No'; if(j===35)return d.corr?Object.keys(d.corr).map(function(k){ return k+' (antes '+d.corr[k].antes+')'; }).join(', '):'';
      var v=d[c[2]]; if(v==null)return null; if(c[2]==='fecha')return {v:v,s:2}; if(typeof v==='number'&&c[2]!=='anio'&&c[2]!=='sec')return {v:v,s:3}; return v; })); });
  /* T final (suertes del OSA con análisis) */
  var con=T.filas.filter(function(f){return f.u;});
  var B='Base!$', R2='$2:$', rng=function(col){ return 'Base!$'+col+'$2:$'+col+'$'+FIN; };
  var ct=['Sec-Ste','Área (ha)','Hacienda','Lote','Zona','Año último análisis','N° muestras','M.O','P Bray','P Olsen','P','K','Ca','Mg','Na','Ca/Mg','(Ca+Mg)/K','pH','CIC',
    'Nivel M.O','Nivel Ca/Mg','Nivel pH','Nivel Na','Nivel P','Nivel K','Nivel (Ca+Mg)/K'];
  var colBase={camg:'U',mo:'N',pB:'O',pO:'P',k:'S',ca:'Q',mg:'R',na:'T',ph:'K',cic:'V'};
  var ft=[ct.map(function(c){ return {v:c,s:1}; })];
  con.forEach(function(f,i){ var r=i+2, u=f.u, av=function(k){ return {v:u[k]==null?'':u[k],f:'IFERROR(AVERAGEIFS('+rng(colBase[k])+','+rng('H')+',$A'+r+','+rng('A')+',$F'+r+'),"")',s:3}; };
    var nv=function(k,c){ var x=u[k], cl=M.clase(k,x); return {v:cl==null?'SIN DATO':M.VARK[k].ni[cl],f:nivelF(M.VARK[k],c+r)}; };
    ft.push([f.cod,{v:f.area,s:3},f.hda,f.lote,f.zona,{v:f.ultimo,f:'SUMPRODUCT(MAX(('+rng('H')+'=A'+r+')*'+rng('A')+'))',s:6},{v:u.n,f:'COUNTIFS('+rng('H')+',$A'+r+','+rng('A')+',$F'+r+')',s:6},
      av('mo'),av('pB'),av('pO'),{v:u.p==null?'':u.p,f:'IF(N(I'+r+')>0,I'+r+',IF(N(J'+r+')>0,J'+r+',""))',s:3},av('k'),av('ca'),av('mg'),av('na'),
      av('camg'),{v:u.camgk==null?'':u.camgk,f:'IFERROR((M'+r+'+N'+r+')/L'+r+',"")',s:5},av('ph'),av('cic'),
      nv('mo','H'),nv('camg','P'),nv('ph','R'),nv('na','O'),nv('p','K'),nv('k','L'),nv('camgk','Q')]); });
  var NT=con.length+1;
  var colNivel={mo:'T',camg:'U',ph:'V',na:'W',p:'X',k:'Y',camgk:'Z'};
  /* GENERAL */
  var zonaSel=U.zona||'Todas', fg=[], gr=[], tf="'T final'!";
  var zc='IF($B$3="Todas","*",$B$3)', hc='IF($B$4="Todas","*",$B$4)';
  var filasZ=T.filas.filter(function(f){ return zonaSel==='Todas'||f.zona===zonaSel; });
  fg[0]=[{v:'Análisis de suelos · área por rango (último análisis de cada suerte)',s:4}];
  fg[1]=[{v:'OSA vigente: '+(E.osa&&E.osa.nombre||'—')+' · '+muestrasL.length+' muestras · generado el '+new Date().toLocaleDateString('es-CO')+'. Escoja la zona y la hacienda en las celdas amarillas.',s:13}];
  fg[2]=[{v:'Zona',s:11},{v:zonaSel,s:12}];
  fg[3]=[{v:'Hacienda',s:11},{v:'Todas',s:12}];
  var aCon=filasZ.filter(function(f){return f.u;}).reduce(function(s,f){return s+f.area;},0);
  fg[4]=[{v:'Área con análisis (ha)',s:11},{v:aCon,f:'SUMIFS('+tf+'$B$2:$B$'+NT+','+tf+'$E$2:$E$'+NT+','+zc+','+tf+'$C$2:$C$'+NT+','+hc+')',s:9}];
  var fila=7;
  M.GENERAL.forEach(function(k){ var v=M.VARK[k], r0=fila, rs=M.resumen(filasZ,k);
    fg[r0-1]=[{v:v.n+(v.u?' ('+v.u+')':''),s:11}];
    fg[r0]=[{v:'Rango',s:8},{v:'Nivel',s:8},{v:'Área (ha)',s:8},{v:'% de área',s:8}];
    var tot=r0+5;
    [0,1,2].forEach(function(i){ var r=r0+2+i;
      fg[r-1]=[v.et[i],v.ni[i],{v:rs.b[i].ha,f:'SUMIFS('+tf+'$B$2:$B$'+NT+','+tf+'$'+colNivel[k]+'$2:$'+colNivel[k]+'$'+NT+',$B'+r+','+tf+'$E$2:$E$'+NT+','+zc+','+tf+'$C$2:$C$'+NT+','+hc+')',s:3},{v:rs.b[i].pct,f:'IF($C$'+tot+'=0,0,C'+r+'/$C$'+tot+')',s:7}]; });
    fg[tot-1]=[{v:'Total general',s:11},'',{v:rs.total,f:'SUM(C'+(r0+2)+':C'+(r0+4)+')',s:9},{v:rs.total?1:0,f:'SUM(D'+(r0+2)+':D'+(r0+4)+')',s:10}];
    fg[tot]=[{v:'Sin dato',s:13},'',{v:rs.sinDato.ha,f:'SUMIFS('+tf+'$B$2:$B$'+NT+','+tf+'$'+colNivel[k]+'$2:$'+colNivel[k]+'$'+NT+',"SIN DATO",'+tf+'$E$2:$E$'+NT+','+zc+','+tf+'$C$2:$C$'+NT+','+hc+')',s:3}];
    gr.push({titulo:v.n,cat:'B'+(r0+2)+':B'+(r0+4),area:'C'+(r0+2)+':C'+(r0+4),pct:'D'+(r0+2)+':D'+(r0+4),colores:v.col,desde:[5,r0-1],hasta:[12,r0+15]});
    fila+=18; });
  /* Listas (oculta) */
  var hs={}; T.filas.forEach(function(f){ hs[f.hda]=1; }); var lh=['Todas'].concat(Object.keys(hs).sort());
  var fl=[]; for(var i=0;i<Math.max(3,lh.length);i++)fl.push([['Todas','Zona Norte','Zona Sur'][i]||null,lh[i]||null]);
  hj.push({nombre:'GENERAL',activa:true,sinCuadricula:true,anchos:[22,14,13,12,3,10,10,10,10,10,10,10,10],filas:fg,graficos:gr,listas:[{ref:'B3',formula:'Listas!$A$1:$A$3'},{ref:'B4',formula:'Listas!$B$1:$B$'+lh.length}]});
  hj.push({nombre:'T final',fijar:1,filtro:1,anchos:[10,9,20,7,11,9,8,7,7,7,7,7,7,7,7,7,9,7,7,11,10,11,10,10,10,12],filas:ft});
  hj.push({nombre:'Base',fijar:1,filtro:1,anchos:cb.map(function(c){return c[1];}),filas:fb});
  /* OSA */
  var fo=[['Sec-Ste','Hda','Hacienda','Lote','Área (ha)','Zona','Z. Agro','Variedad','Técnico','Año último análisis'].map(function(c){ return {v:c,s:1}; })];
  T.filas.forEach(function(f){ var o=f.o; fo.push([f.cod,o.base,o.hda,o.lote,{v:o.area,s:3},o.zona,o.za,o.variedad,o.tec,f.ultimo||'Sin análisis']); });
  hj.push({nombre:'OSA',fijar:1,filtro:1,anchos:[10,24,20,7,9,11,9,13,20,12],filas:fo});
  /* Por hacienda */
  var g={}, ks=['mo','ph','p','k','na','camg','camgk'];
  T.filas.forEach(function(f){ var x=g[f.zona+'|'+f.hda]||(g[f.zona+'|'+f.hda]={z:f.zona,h:f.hda,a:0,ac:0,s:{},w:{},y0:null,y1:null}); x.a+=f.area; if(!f.u)return; x.ac+=f.area; x.y0=x.y0==null?f.ultimo:Math.min(x.y0,f.ultimo); x.y1=x.y1==null?f.ultimo:Math.max(x.y1,f.ultimo);
    ks.forEach(function(k){ var v=f.u[k]; if(v==null)return; x.s[k]=(x.s[k]||0)+v*f.area; x.w[k]=(x.w[k]||0)+f.area; }); });
  var fh=[['Zona','Hacienda','Área OSA (ha)','Área con análisis (ha)','% con análisis','Año más antiguo','Año más reciente'].concat(ks.map(function(k){ return M.VARK[k].n+' (pond.)'; })).map(function(c){ return {v:c,s:1}; })];
  Object.keys(g).sort().forEach(function(k){ var x=g[k]; fh.push([x.z,x.h,{v:x.a,s:3},{v:x.ac,s:3},{v:x.a?x.ac/x.a:0,s:7},x.y0,x.y1].concat(ks.map(function(q){ return x.w[q]?{v:x.s[q]/x.w[q],s:3}:''; }))); });
  hj.push({nombre:'Por hacienda',fijar:1,filtro:1,anchos:[11,22,11,12,10,10,10,11,8,9,9,9,9,10],filas:fh});
  /* Sin OSA */
  var fs=[['Sec-Ste','Hacienda (laboratorio)','Último año','Muestras','M.O','pH','P','K','Na','Ca/Mg'].map(function(c){ return {v:c,s:1}; })];
  T.sinOsa.forEach(function(s){ var u=s.u||{}; fs.push([s.cod,s.hdaLab||'',s.ultimo,u.n,{v:u.mo,s:3},{v:u.ph,s:3},{v:u.p,s:3},{v:u.k,s:3},{v:u.na,s:3},{v:u.camg,s:3}]); });
  hj.push({nombre:'Sin OSA',fijar:1,filtro:1,anchos:[10,26,9,9,8,8,8,8,8,8],filas:fs});
  /* Rangos */
  var fr=[['Variable','Unidad','Bajo','Medio','Alto','Fuente'].map(function(c){ return {v:c,s:1}; })];
  M.VAR.forEach(function(v){ fr.push([v.n,v.u,v.ni[0]+' ('+v.et[0]+')',v.ni[1]+' ('+v.et[1]+')',v.ni[2]+' ('+v.et[2]+')',v.f==='T'?'Hoja T final (la tabla del laboratorio no da cortes)':v.k==='arcilla'?'Laboratorio (>35 %); el corte de 20 % es propuesto':'Tabla del laboratorio']); });
  fr.push([]); fr.push([{v:'P = P Bray II; si es 0 o vacío, P Olsen. Ca/Mg de la suerte = promedio de la columna Ca/Mg de las muestras (igual que la tabla dinámica del libro anterior). Se promedian todas las muestras del año más reciente de cada suerte (todas las profundidades).',s:13}]);
  fr.push([{v:'Un Na o P vacío queda «SIN DATO» (no suma a BAJO, como pasaba en el libro anterior).',s:13}]);
  hj.push({nombre:'Rangos',anchos:[24,10,18,18,18,22],filas:fr});
  hj.push({nombre:'Listas',oculta:true,filas:fl});
  bajar(X.libro(hj),'Análisis de suelo CAVI '+hoyTxt()+'.xlsx'); toast('Excel descargado');
}

/* ---------------- Mapa ---------------- */
var cacheMapa={}, MV=null, MFULL=false, AVISO_RUEDA=false; /* MFULL: mapa en pantalla completa (él, 24-dic-2026) */
var TACTIL=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches), TECLA=/Mac/.test(navigator.platform||'')?'⌘':'Ctrl';
function mapaHtml(){ var v=M.VARK[U.v];
  var dg=function(ti,at,val,l){ return '<div><b>'+ti+'</b><div class="dg">'+l.map(function(x){ return '<button data-'+at+'="'+x[0]+'" aria-pressed="'+(val===x[0])+'">'+x[1]+'</button>'; }).join('')+'</div></div>'; };
  return '<div class="mapa-w"><div class="mapa-d"><div class="mapa'+(MFULL?' full':'')+'" id="mapa"><canvas id="cv"></canvas><div class="mapa-iz no-imp"><button class="btn" id="mFull">'+bFull()+'</button><div class="ley-f" id="leyF"></div></div><div class="aviso-m" id="avisoM" aria-live="polite"></div><div class="zoom no-imp"><button data-z="in" aria-label="Acercar">'+ic('mas',23)+'</button><button data-z="out" aria-label="Alejar">'+ic('mno',23)+'</button><button data-z="fit" aria-label="Ver todo">'+ic('mapa',22)+'</button></div><div class="tip" id="tip" hidden></div></div>'+
    '<p class="nota">Toque una suerte para ver su análisis. '+(TACTIL?'Mueva y acerque el mapa con dos dedos, o ábralo en pantalla completa.':'Arrastre para moverse; acerque con + y − o con '+TECLA+' y la rueda.')+'</p></div>'+
    '<div class="mapa-ctl">'+dg('Ver','vista',U.vista,[['interp','Interpolado'],['suerte','Por suerte']])+dg('Intervalos','cl',U.clases,[['rangos','Rangos (3)'],['fino','Detallados']])+'</div>'+
    '<section class="mapa-ley"><h3>'+esc(v.n)+(v.u?' <i>('+esc(v.u)+')</i>':'')+'</h3><div class="ley" id="ley"></div></section>'+
    '<button class="btn pri mapa-png" data-a="png">'+ic('img',21)+' Imagen del mapa</button><div class="mapa-inf" id="notaMapa"></div></div>'; }
function bFull(){ return MFULL?ic('x',18)+' Cerrar':ic('ful',20)+' Pantalla completa'; }
function enAnillo(x,y,r){ var d=false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var a=r[i], b=r[j]; if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))d=!d; } return d; }
function enPoli(x,y,p){ if(x<p.bb[0]||x>p.bb[2]||y<p.bb[1]||y>p.bb[3])return false; var ok=p.r.some(function(r){ return enAnillo(x,y,r); }); if(!ok)return false; return !(p.h||[]).some(function(r){ return enAnillo(x,y,r); }); }
GEO.forEach(function(p){ var b=[1e9,1e9,-1e9,-1e9]; p.r.forEach(function(r){ r.forEach(function(q){ b[0]=Math.min(b[0],q[0]); b[1]=Math.min(b[1],q[1]); b[2]=Math.max(b[2],q[0]); b[3]=Math.max(b[3],q[1]); }); }); p.bb=b; var m=/^(\d+)-(\S+)$/.exec(p.c||''); if(m)p.c=parseInt(m[1],10)+'-'+M.pad3(m[2]); else if(!p.c)p.c='lote '+p.l; });
/* Lote dibujado que no tiene Suerte Ing. (141C): sus datos salen del OSA por el número de lote; nunca toma el código ni el análisis del vecino */
function filaLote(c){ var m=/^lote (.+)$/.exec(c||''); if(!m||!T)return null; var f=T.filas.filter(function(x){ return x.cod&&x.lote===m[1]; })[0]; if(f)return f;
  var s=((E&&E.osa&&E.osa.sinIng)||[]).filter(function(x){ return String(x.lote).trim()===m[1]; })[0]; if(!s)return null; var o=M.mapaOsa({suertes:[s]},E.campo); o=o[Object.keys(o)[0]]; return {cod:'',o:o,s:null,u:null,ultimo:null,area:o.area,hda:o.hda,zona:o.zona,lote:o.lote}; }
GEO.forEach(function(p){ p.par=GEO.filter(function(q){ return q!==p&&q.c===p.c; }).map(function(q){ return q.l; }).join(', '); }); /* 613 y 613A tienen el mismo código en el OSA */
function datosMapa(){
  var key=U.v+'|'+U.zona+'|'+U.clases; if(cacheMapa[key])return cacheMapa[key];
  var byCod={}; T.filas.forEach(function(f){ byCod[f.cod]=f; }); GEO.forEach(function(p){ if(/^lote /.test(p.c)){ var f=filaLote(p.c); if(f)byCod[p.c]=f; } });
  var polis=GEO.filter(function(p){ var f=byCod[p.c]; return f&&(U.zona==='Todas'||f.zona===U.zona); });
  var pts=[]; polis.forEach(function(p){ var f=byCod[p.c], x=f.u?f.u[U.v]:null; if(x!=null&&isFinite(x))pts.push({x:p.x,y:p.y,v:x,c:p.c}); });
  var v=M.VARK[U.v], vals=pts.map(function(p){return p.v;}).sort(function(a,b){return a-b;});
  var lo=vals.length?vals[Math.floor(vals.length*0.02)]:null, hi=vals.length?vals[Math.ceil(vals.length*0.98)-1]:null;
  var cortes=U.clases==='fino'?M.intervalos(lo,hi,6):null;
  /* rejilla de 25 m dentro de las suertes */
  var CEL=25, celdas=[];
  polis.forEach(function(p){ for(var x=Math.floor(p.bb[0]/CEL)*CEL+CEL/2;x<p.bb[2]+CEL;x+=CEL)for(var y=Math.floor(p.bb[1]/CEL)*CEL+CEL/2;y<p.bb[3]+CEL;y+=CEL){ var den=enPoli(x,y,p), h=CEL/2; if(!den&&!(enPoli(x-h,y-h,p)||enPoli(x+h,y-h,p)||enPoli(x-h,y+h,p)||enPoli(x+h,y+h,p)||enPoli(x-h,y,p)||enPoli(x+h,y,p)||enPoli(x,y-h,p)||enPoli(x,y+h,p)))continue; var z=M.idw(pts,x,y); if(z!=null)celdas.push([x,y,z,p.c,den]); } }); /* den: el centro cae adentro → suma hectáreas; las del borde solo pintan, recortadas al dibujo */
  var conPoli={}; polis.forEach(function(p){ conPoli[p.c]=1; });
  var sinPoli=T.filas.filter(function(f){ return f.u&&!conPoli[f.cod]&&(U.zona==='Todas'||f.zona===U.zona); });
  var r={polis:polis,byCod:byCod,pts:pts,celdas:celdas,cortes:cortes,CEL:CEL,v:v,sinPoli:sinPoli}; cacheMapa[key]=r; return r; }
function claseMapa(D,x){ if(x==null||!isFinite(x))return null; if(!D.cortes)return M.clase(U.v,x);
  var c=D.cortes, n=c.length-1; for(var i=1;i<n;i++)if(x<c[i])return i-1; return n-1; }
function colorClase(D,i){ var v=D.v; if(!D.cortes)return v.col[i]; var n=D.cortes.length-1, t=n<=1?0.5:i/(n-1), cs=v.col; var a,b,u;
  if(t<0.5){ a=cs[0]; b=cs[1]; u=t*2; } else { a=cs[1]; b=cs[2]; u=(t-0.5)*2; }
  function h(s){ var n=parseInt(s.slice(1),16); return [n>>16&255,n>>8&255,n&255]; } var A=h(a), B=h(b);
  return 'rgb('+Math.round(A[0]+(B[0]-A[0])*u)+','+Math.round(A[1]+(B[1]-A[1])*u)+','+Math.round(A[2]+(B[2]-A[2])*u)+')'; }
function etiquetaClase(D,i){ var v=D.v; if(!D.cortes)return '<b>'+esc(cap1(v.ni[i]))+'</b> <span class="nota">('+esc(com(v.et[i]))+')</span>'; var c=D.cortes, n=c.length-1, d=v.d>2?3:v.d;
  if(i===0)return '&lt; '+fmt(c[1],d); if(i===n-1)return '≥ '+fmt(c[n-1],d); return fmt(c[i],d)+' – '+fmt(c[i+1],d); }
function montarMapa(){
  var cont=document.getElementById('mapa'), cv=document.getElementById('cv'); if(!cont||!cv)return;
  var D=datosMapa(), ctx=cv.getContext('2d'), dpr=window.devicePixelRatio||1;
  var vista=MV&&MV.key===U.zona+'|'+U.base+'|'+U.hda?MV:null, filtro=!!(U.hda||U.base);
  function ajustar(){ var W=cont.clientWidth, H=cont.clientHeight; cv.width=W*dpr; cv.height=H*dpr; return [W,H]; }
  var tam=ajustar();
  function encuadre(){ var l=D.polis.filter(function(p){ return enSel(D.byCod[p.c]); }); if(!l.length)l=D.polis; if(!l.length)return {cx:0,cy:0,k:0.05};
    /* sin las suertes sueltas muy lejos del resto (no mandan en el encuadre, pero se siguen dibujando) */
    if(l.length>4){ var med=function(a){ a=a.slice().sort(function(x,y){return x-y;}); return a[Math.floor(a.length/2)]; }, mx=med(l.map(function(p){return p.x;})), my=med(l.map(function(p){return p.y;}));
      var ds=l.map(function(p){ return Math.hypot(p.x-mx,p.y-my); }), md=med(ds), lim=Math.max(md*3.5,2500); l=l.filter(function(p,i){ return ds[i]<=lim; }); }
    var b=[1e9,1e9,-1e9,-1e9]; l.forEach(function(p){ b[0]=Math.min(b[0],p.bb[0]); b[1]=Math.min(b[1],p.bb[1]); b[2]=Math.max(b[2],p.bb[2]); b[3]=Math.max(b[3],p.bb[3]); });
    return {cx:(b[0]+b[2])/2,cy:(b[1]+b[3])/2,todo:true,k:Math.min((tam[0]-(tam[0]<600?90:170))/(b[2]-b[0]),(tam[1]-70)/(b[3]-b[1]))}; }
  if(!vista){ vista=Object.assign({key:U.zona+'|'+U.base+'|'+U.hda},encuadre()); MV=vista; }
  function sx(x){ return (x-vista.cx)*vista.k+tam[0]/2; } function sy(y){ return tam[1]/2-(y-vista.cy)*vista.k; }
  function wx(px){ return (px-tam[0]/2)/vista.k+vista.cx; } function wy(py){ return vista.cy-(py-tam[1]/2)/vista.k; }
  function camino(p){ ctx.beginPath(); p.r.concat(p.h||[]).forEach(function(r){ r.forEach(function(q,i){ var X_=sx(q[0]), Y_=sy(q[1]); if(i)ctx.lineTo(X_,Y_); else ctx.moveTo(X_,Y_); }); ctx.closePath(); }); }
  var conteo={};
  function dibujar(){
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,tam[0],tam[1]); ctx.fillStyle='#F7F8F4'; ctx.fillRect(0,0,tam[0],tam[1]);
    conteo={};
    var sel=function(p){ return enSel(D.byCod[p.c]); };
    /* fondo de todas las suertes */
    D.polis.forEach(function(p){ camino(p); ctx.fillStyle=sel(p)?'#E4E7E0':'#EEF0EB'; ctx.fill('evenodd'); });
    if(U.vista==='interp'){
      var t=D.CEL*vista.k+0.6;
      ctx.save(); ctx.beginPath(); D.polis.forEach(function(p){ p.r.concat(p.h||[]).forEach(function(r){ r.forEach(function(q,i){ if(i)ctx.lineTo(sx(q[0]),sy(q[1])); else ctx.moveTo(sx(q[0]),sy(q[1])); }); ctx.closePath(); }); }); ctx.clip('evenodd');
      D.celdas.forEach(function(c){ var i=claseMapa(D,c[2]); if(i==null)return; if(c[4]&&enSel(D.byCod[c[3]]))conteo[i]=(conteo[i]||0)+D.CEL*D.CEL/1e4; /* la leyenda cuenta solo la hacienda escogida */ var X_=sx(c[0]), Y_=sy(c[1]); if(X_<-t||Y_<-t||X_>tam[0]+t||Y_>tam[1]+t)return; ctx.fillStyle=colorClase(D,i); ctx.fillRect(X_-t/2,Y_-t/2,t,t); });
      ctx.restore();
    } else {
      var yaC={}; D.polis.forEach(function(p){ var f=D.byCod[p.c], x=f.u?f.u[U.v]:null, i=claseMapa(D,x); if(i!=null){ if(!yaC[p.c]&&sel(p)){ yaC[p.c]=1; conteo[i]=(conteo[i]||0)+f.area; } /* una suerte dibujada en 2 polígonos cuenta una vez */ camino(p); ctx.fillStyle=colorClase(D,i); ctx.fill('evenodd'); } });
    }
    /* atenuar lo que no es de la hacienda escogida */
    if(filtro)D.polis.forEach(function(p){ if(!sel(p)){ camino(p); ctx.fillStyle='rgba(247,248,244,.72)'; ctx.fill('evenodd'); } });
    /* bordes */
    ctx.lineJoin='round';
    D.polis.forEach(function(p){ camino(p); var f=D.byCod[p.c]; ctx.lineWidth=f.u?0.8:0.6; ctx.strokeStyle=p.b?(vista.k<0.12?'rgba(21,32,26,.12)':'rgba(21,32,26,.38)'):f.u?'rgba(21,32,26,.55)':'rgba(21,32,26,.28)'; ctx.stroke();
      if(p.b){ ctx.beginPath(); p.b.forEach(function(l){ l.forEach(function(q,i){ if(i)ctx.lineTo(sx(q[0]),sy(q[1])); else ctx.moveTo(sx(q[0]),sy(q[1])); }); }); ctx.lineWidth=Math.min(2,0.6+vista.k*4); ctx.strokeStyle=sel(p)?'#15201A':'rgba(21,32,26,.35)'; ctx.stroke(); }
      if(!f.u&&U.vista==='suerte'){ ctx.save(); camino(p); ctx.clip('evenodd'); ctx.strokeStyle='rgba(111,123,114,.35)'; ctx.lineWidth=1; var b=p.bb, s=8/vista.k; ctx.beginPath(); for(var d=b[0]-(b[3]-b[1]);d<b[2];d+=s*1.2){ ctx.moveTo(sx(d),sy(b[1])); ctx.lineTo(sx(d+(b[3]-b[1])),sy(b[3])); } ctx.stroke(); ctx.restore(); } });
    /* puntos de muestreo (centro de suerte analizada) y lotes */
    if(U.vista==='interp')D.pts.forEach(function(q){ ctx.beginPath(); ctx.arc(sx(q.x),sy(q.y),2.2,0,7); ctx.fillStyle='rgba(21,32,26,.7)'; ctx.fill(); });
    etiquetas();
    nombresHda();
    /* escala */
    var m=[100,200,500,1000,2000,5000].filter(function(z){ return z*vista.k<140; }).pop()||100, L=m*vista.k;
    if(EXP){ ctx.fillStyle='rgba(247,248,244,.88)'; ctx.fillRect(6,tam[1]-50,Math.max(L,50)+16,40); }
    ctx.fillStyle='#15201A'; ctx.fillRect(14,tam[1]-22,L,4); ctx.font='12px Arial'; ctx.textAlign='left'; ctx.fillText(m>=1000?(m/1000)+' km':m+' m',14,tam[1]-32);
    ctx.textAlign='center'; ctx.font='700 13px Arial'; ctx.fillText('N',tam[0]-70,22); ctx.beginPath(); ctx.moveTo(tam[0]-70,30); ctx.lineTo(tam[0]-76,44); ctx.lineTo(tam[0]-64,44); ctx.closePath(); ctx.fill();
    leyenda();
  }
  /* Lote de Cavi: de lejos una vez por lote; de cerca, en cada tablón donde quepa (igual que en Labores) */
  function etiquetas(){ var u=1/vista.k, S=[], Q=[], put=[];
    D.polis.forEach(function(p){ if(p.e)p.e.forEach(function(e,j){ (j?Q:S).push({e:e,l:p.l,j:j,a:p.a[j],ok:enSel(D.byCod[p.c])}); }); });
    ctx.font='700 12px "Atkinson Hyperlegible",Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineWidth=3;
    S.sort(function(a,b){ return b.a-a.a; }).concat(Q).forEach(function(t){ var cabe=t.e[3]>=12*u; if(t.j&&!(cabe&&u<3.2)||u>=6.5&&!cabe)return;
      var X_=sx(t.e[0]), Y_=sy(t.e[1]), L=3.9*t.l.length, A=t.e[2]*Math.PI/180, hx=Math.abs(L*Math.cos(A))+Math.abs(6*Math.sin(A)), hy=Math.abs(L*Math.sin(A))+Math.abs(6*Math.cos(A)), b=[X_-hx,Y_-hy,X_+hx,Y_+hy];
      if(!cabe&&put.some(function(o){ return b[0]<o[2]&&o[0]<b[2]&&b[1]<o[3]&&o[1]<b[3]; }))return; put.push(b);
      if(b[2]<0||b[3]<0||b[0]>tam[0]||b[1]>tam[1])return;
      ctx.save(); ctx.translate(X_,Y_); ctx.rotate(A); ctx.globalAlpha=t.ok?1:.45; ctx.strokeStyle='rgba(255,255,255,.88)'; ctx.strokeText(t.l,0,0); ctx.fillStyle='#15201A'; ctx.fillText(t.l,0,0); ctx.restore(); }); }
  /* Nombres de hacienda por fuera del dibujo, con línea y punto, para no tapar los lotes (él, 23-dic-2026). Se acomodan al cambiar el acercamiento. */
  var NH={k:null,l:[]}, espNH=null;
  function nombresHda(){ var key=vista.k+'|'+tam.join('x');
    if(NH.k!==key){ if(NH.k===null||vista.todo){ acomodar(); NH.k=key; } else { clearTimeout(espNH); espNH=setTimeout(function(){ if(!cv.isConnected)return; acomodar(); NH.k=vista.k+'|'+tam.join('x'); dibujar(); },90); return; } }
    ctx.font='800 '+NH.fs+'px "Barlow Semi Condensed","Atkinson Hyperlegible",Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    NH.l.forEach(function(q){ var a=[sx(q.a[0]),sy(q.a[1])], b=[sx(q.b[0]),sy(q.b[1])], X_=sx(q.x), Y_=sy(q.y);
      ctx.strokeStyle='#17324D'; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.beginPath(); ctx.arc(b[0],b[1],2.8,0,7); ctx.fillStyle='#17324D'; ctx.fill();
      ctx.strokeStyle='#F7F8F4'; ctx.lineWidth=4; ctx.strokeText(q.t,X_,Y_); ctx.fillText(q.t,X_,Y_); });
    ctx.textBaseline='alphabetic'; }
  function acomodar(){ var W=tam[0], H=tam[1], fsH=W<600?12:14, G={}, ocup=[], lin=[], cajas=[], lim=null; NH.fs=fsH; NH.l=[];
    ctx.font='800 '+fsH+'px "Barlow Semi Condensed","Atkinson Hyperlegible",Arial';
    D.polis.forEach(function(p){ var f=D.byCod[p.c], b=[sx(p.bb[0]),sy(p.bb[3]),sx(p.bb[2]),sy(p.bb[1])]; ocup.push(b); if(!enSel(f)||!f.hda)return;
      var pin=[]; if(vista.k>1/6.5||p.e[0][3]*vista.k>=12)p.e.forEach(function(e,j){ p.r[j]&&p.r[j].forEach(function(v){ var x=e[0]+(v[0]-e[0])*.6, y=e[1]+(v[1]-e[1])*.6; if(pin.length<12&&enPoli(x,y,p)&&!p.e.some(function(o){ return Math.hypot(o[0]-x,o[1]-y)*vista.k<(vista.k>1/6.5?20:14); }))pin.push([sx(x),sy(y)]); }); });
      else pin.push([sx(p.e[0][0]),sy(p.e[0][1])]);
      (G[f.hda]=G[f.hda]||[]).push({x:sx(p.x),y:sy(p.y),b:b,p:pin}); });
    if(vista.todo){ lim=[6,6,W-6,H-6]; ocup.push([6,H-50,160,H],[W-84,10,W-56,48]); if(!EXP){ var z=cont.querySelector('.zoom').getBoundingClientRect(), o0=cont.getBoundingClientRect(); ocup.push([z.left-o0.left-6,z.top-o0.top-6,z.right-o0.left+6,z.bottom-o0.top+6]); var mi=cont.querySelector('.mapa-iz').getBoundingClientRect(); ocup.push([mi.left-o0.left-6,mi.top-o0.top-6,mi.right-o0.left+6,mi.bottom-o0.top+6]); } }
    function choca(a,b){ return a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]; }
    function giro(a,b,c){ return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); }
    function cruza(p,q){ return giro(p[0],p[1],q[0])*giro(p[0],p[1],q[1])<0&&giro(q[0],q[1],p[0])*giro(q[0],q[1],p[1])<0; }
    function linCaja(l,c){ return cruza(l,[[c[0],c[1]],[c[2],c[3]]])||cruza(l,[[c[0],c[3]],[c[2],c[1]]]); }
    function mediana(a){ a=a.slice().sort(function(p,q){ return p-q; }); return a[a.length>>1]; }
    Object.keys(G).map(function(n){ var l=G[n], c=[mediana(l.map(function(x){return x.x;})),mediana(l.map(function(x){return x.y;}))], ds=l.map(function(x){ return Math.hypot(x.x-c[0],x.y-c[1]); }), lm=2*mediana(ds); if(l.length>4)l=l.filter(function(x,i){ return ds[i]<=lm; });
      return {t:n.toUpperCase(),l:l,c:c,p:[].concat.apply([],l.map(function(x){return x.p;}))}; }).sort(function(a,b){ return a.c[1]-b.c[1]; }).forEach(function(q){
      var an=ctx.measureText(q.t).width+8, B=[1e9,1e9,-1e9,-1e9], mej=null; q.l.forEach(function(x){ B=[Math.min(B[0],x.b[0]),Math.min(B[1],x.b[1]),Math.max(B[2],x.b[2]),Math.max(B[3],x.b[3])]; });
      for(var x=B[0]-an/2-160;x<=B[2]+an/2+160;x+=8)for(var y=B[1]-120;y<=B[3]+120;y+=8){ var c=[x-an/2,y-9,x+an/2,y+9];
        if(lim&&(c[0]<lim[0]||c[1]<lim[1]||c[2]>lim[2]||c[3]>lim[3]))continue;
        var d=1e9, t=null; q.p.forEach(function(l){ var k=Math.hypot(Math.max(c[0]-l[0],0,l[0]-c[2]),Math.max(c[1]-l[1],0,l[1]-c[3])); if(k<d){ d=k; t=l; } }); if(!t)continue;
        var cos=d+0.15*Math.hypot(x-q.c[0],y-q.c[1]); if(mej&&cos>=mej.cos)continue;
        var hol=[c[0]-4,c[1]-4,c[2]+4,c[3]+4]; if(ocup.some(function(o){return choca(hol,o);})||cajas.some(function(o){return choca(hol,o);}))continue;
        var li=[[Math.max(c[0],Math.min(c[2],t[0])),t[1]<y?c[1]+1:t[1]>y?c[3]-1:y],t]; if(t[1]>c[1]&&t[1]<c[3])li[0]=[t[0]<x?c[0]:c[2],y];
        if(lin.some(function(o){return cruza(o,li);})||cajas.some(function(o){return linCaja(li,o);})||lin.some(function(o){return linCaja(o,c);}))continue;
        mej={cos:cos,x:x,y:y,c:c,li:li}; }
      if(!mej)return; cajas.push(mej.c); lin.push(mej.li); NH.l.push({t:q.t,x:wx(mej.x),y:wy(mej.y),a:[wx(mej.li[0][0]),wy(mej.li[0][1])],b:[wx(mej.li[1][0]),wy(mej.li[1][1])]}); }); }
  function leyenda(){ var ley=document.getElementById('ley'), n=D.cortes?D.cortes.length-1:3, tot=0, i; for(i=0;i<n;i++)tot+=conteo[i]||0;
    var h=''; for(i=n-1;i>=0;i--)h+='<div class="ley-r"><i style="background:'+colorClase(D,i)+'"></i><span>'+etiquetaClase(D,i)+'</span><b class="ha">'+fmt(conteo[i]||0,1)+' ha</b><span class="n">'+(tot?Math.round((conteo[i]||0)/tot*100):0)+'%</span></div>';
    if(U.vista==='suerte')h+='<div class="ley-r"><i style="background:repeating-linear-gradient(45deg,#E4E7E0 0 3px,#B9C0B6 3px 5px)"></i><span>Sin análisis</span><b></b><span></span></div>';
    if(ley)ley.innerHTML=h||'<p class="nota">Sin datos de esta variable en la zona.</p>';
    var lf=document.getElementById('leyF'); if(lf){ var g='<b>'+esc(D.v.n)+(D.v.u?' ('+esc(D.v.u)+')':'')+'</b>'; for(i=n-1;i>=0;i--)g+='<span><i style="background:'+colorClase(D,i)+'"></i>'+etiquetaClase(D,i)+'</span>'; lf.innerHTML=g; }
    var nt=document.getElementById('notaMapa'); if(nt)nt.innerHTML='<p>'+(U.vista==='interp'?'Interpolación IDW (potencia 2, 12 vecinos, máx. 4 km) desde el centro de las <b>'+D.pts.filter(function(q,i){ return !D.pts.some(function(o,j){ return j<i&&o.c===q.c; }); }).length+'</b> suertes con dato; celdas de 25 m dentro de las suertes'+(filtro?' de <b>'+esc(lugar())+'</b>':'')+'. Las hectáreas salen del dibujo del mapa e <b>incluyen las suertes sin análisis</b> (valor estimado), por eso no coinciden con General. Es una guía: el análisis de cada suerte manda.':'Color del último análisis de cada suerte; hectáreas del OSA vigente'+(filtro?' de <b>'+esc(lugar())+'</b>':'')+', solo suertes con análisis y dibujadas en el mapa.')
      +(U.zona!=='Zona Sur'?' Tablones de Zona Norte según el mapa de Riopaila de agosto de 2026.':'')+(U.zona!=='Zona Norte'?' Tablones de Zona Sur según nuestro plano.':'')+'</p>';
    var sp=D.sinPoli.filter(function(f){ return enSel(f); });
    if(nt&&sp.length)nt.innerHTML+='<p class="aviso"><b>'+sp.length+(sp.length===1?' suerte':' suertes')+' con análisis</b> ('+fmt(sp.reduce(function(s,f){return s+f.area;},0),1)+' ha) no '+(sp.length===1?'está dibujada: sale':'están dibujadas: salen')+' en General y Suertes, no en el mapa ('+sp.slice(0,8).map(function(f){ return esc(f.hda+' '+f.lote); }).join(', ')+(sp.length>8?'…':'')+').</p>'; }
  dibujar();
  /* interacción */
  var pt={}, arr=null, pinch=null;
  function zoomEn(px,py,f){ vista.todo=false; var x=wx(px), y=wy(py); vista.k=Math.max(0.01,Math.min(3,vista.k*f)); vista.cx=x-(px-tam[0]/2)/vista.k; vista.cy=y+(py-tam[1]/2)/vista.k; dibujar(); }
  function pos(e){ var r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }
  function hallar(px,py){ var x=wx(px), y=wy(py); for(var i=0;i<D.polis.length;i++)if(enPoli(x,y,D.polis[i]))return D.polis[i]; return null; }
  var tip=document.getElementById('tip');
  /* La página pasa de largo por el mapa (él, 24-dic-2026): un dedo o la rueda mueven la página; dos dedos, ⌘/Ctrl + rueda o pantalla completa mueven el mapa */
  var tAv=null; function aviso(t){ var a=document.getElementById('avisoM'); if(!a)return; a.textContent=t; a.classList.add('ver'); clearTimeout(tAv); tAv=setTimeout(function(){ a.classList.remove('ver'); },1600); }
  cv.addEventListener('wheel',function(e){ var c=e.ctrlKey||e.metaKey; if(!MFULL&&!c){ tip.hidden=true; if(!AVISO_RUEDA){ AVISO_RUEDA=true; aviso('Para acercar el mapa use '+TECLA+' y la rueda'); } return; }
    e.preventDefault(); var p=pos(e), dy=e.deltaY*(e.deltaMode===1?33:1); zoomEn(p[0],p[1],Math.max(0.8,Math.min(1.25,Math.exp(-dy*(e.ctrlKey?0.01:0.002))))); },{passive:false});
  ['touchstart','touchmove'].forEach(function(n){ cv.addEventListener(n,function(e){ if(e.touches.length>1&&e.cancelable)e.preventDefault(); },{passive:false}); });
  function pantalla(si){ MFULL=si; cont.classList.toggle('full',si); document.body.classList.toggle('mapa-full',si); document.getElementById('mFull').innerHTML=bFull(); document.getElementById('avisoM').classList.remove('ver'); tip.hidden=true; pt={}; arr=null; pinch=null; tam=ajustar(); if(vista.todo!==false)Object.assign(vista,encuadre()); dibujar(); }
  MAPA_FULL=pantalla; document.getElementById('mFull').addEventListener('click',function(){ pantalla(!MFULL); });
  cv.addEventListener('pointerdown',function(e){ cv.setPointerCapture(e.pointerId); var p=pos(e); pt[e.pointerId]=p; var ids=Object.keys(pt);
    if(ids.length===1)arr={x:p[0],y:p[1],cx:vista.cx,cy:vista.cy,mov:0};
    if(ids.length===2){ var a=pt[ids[0]], b=pt[ids[1]]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,k:vista.k,mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2}; arr=null; } });
  cv.addEventListener('pointermove',function(e){ var p=pos(e);
    if(pt[e.pointerId])pt[e.pointerId]=p; var ids=Object.keys(pt);
    if(pinch&&ids.length===2){ var a=pt[ids[0]], b=pt[ids[1]], d=Math.hypot(a[0]-b[0],a[1]-b[1]), mx=(a[0]+b[0])/2, my=(a[1]+b[1])/2; var f=pinch.k*d/pinch.d/vista.k; vista.cx-=(mx-pinch.mx)/vista.k; vista.cy+=(my-pinch.my)/vista.k; pinch.mx=mx; pinch.my=my; zoomEn(mx,my,f); return; }
    if(arr){ var dx=p[0]-arr.x, dy=p[1]-arr.y; arr.mov=Math.max(arr.mov,Math.abs(dx)+Math.abs(dy)); if(arr.mov>4&&!MFULL&&e.pointerType!=='mouse'){ if(Math.abs(dx)>24)aviso('Use dos dedos para mover el mapa'); return; }
      if(arr.mov>4){ cv.classList.add('arr'); vista.todo=false; vista.cx=arr.cx-dx/vista.k; vista.cy=arr.cy+dy/vista.k; dibujar(); tip.hidden=true; } return; }
    if(e.pointerType==='mouse'){ var q=hallar(p[0],p[1]); if(!q){ tip.hidden=true; return; } var f=D.byCod[q.c], x=f.u?f.u[U.v]:null;
      var z=null; if(U.vista==='interp'){ z=M.idw(D.pts,wx(p[0]),wy(p[1])); }
      tip.innerHTML='<b>'+esc(f.hda)+' · lote '+esc(q.l||f.lote)+'</b><br>'+esc(f.cod||'Sin Suerte Ing.')+' · '+fmt(f.area,2)+' ha'+(q.par?' (con el '+esc(q.par)+')':'')+'<br>'+(q.a?q.a.length+(q.a.length===1?' tablón':' tablones')+'<br>':'')+esc(D.v.n)+': <b>'+(f.u?fmt(x,D.v.d)+' ('+f.ultimo+')':'sin análisis')+'</b>'+(z!=null?'<br><span style="opacity:.75">Interpolado aquí: '+fmt(z,D.v.d)+'</span>':'');
      tip.hidden=false; tip.style.left=Math.min(p[0]+14,tam[0]-250)+'px'; tip.style.top=Math.min(p[1]+14,tam[1]-90)+'px'; } });
  function soltar(e){ var p=pos(e); var fueClic=e.type==='pointerup'&&arr&&arr.mov<=4&&Object.keys(pt).length===1; delete pt[e.pointerId]; if(Object.keys(pt).length<2)pinch=null; cv.classList.remove('arr');
    if(fueClic){ var q=hallar(p[0],p[1]); if(q)ficha(q.c); } if(!Object.keys(pt).length)arr=null; }
  cv.addEventListener('pointerup',soltar); cv.addEventListener('pointercancel',soltar);
  cv.addEventListener('pointerleave',function(){ tip.hidden=true; });
  cont.querySelector('.zoom').addEventListener('click',function(e){ var b=e.target.closest('[data-z]'); if(!b)return; var z=b.getAttribute('data-z');
    if(z==='fit'){ Object.assign(vista,encuadre()); NH.k=null; dibujar(); } else zoomEn(tam[0]/2,tam[1]/2,z==='in'?1.4:1/1.4); });
  window.onresize=function(){ if(!document.getElementById('cv'))return; tam=ajustar(); dibujar(); };
  /* El mismo mapa, dibujado aparte al tamaño de la hoja que se comparte. Si está acercado, sale esa parte. No toca lo que hay en pantalla. */
  var EXP=false;
  function mapaPara(W,H,k){ var g=[ctx,dpr,tam,vista,NH], c=document.createElement('canvas'); c.width=Math.round(W*k); c.height=Math.round(H*k);
    try{ EXP=true; ctx=c.getContext('2d'); dpr=k; tam=[W,H]; NH={k:null,l:[]}; vista=g[3].todo!==false?encuadre():{cx:g[3].cx,cy:g[3].cy,todo:false,k:g[3].k*Math.min(W/g[2][0],H/g[2][1])}; dibujar(); }
    finally{ EXP=false; ctx=g[0]; dpr=g[1]; tam=g[2]; vista=g[3]; NH=g[4]; } return c; }
  function infMapa(){ var n=D.cortes?D.cortes.length-1:3, tot=0, k=[], i, w=window.CLAPP&&window.CLAPP.etiqueta?window.CLAPP.etiqueta():'', d=new Date(), dos=function(z){return ('0'+z).slice(-2);}; for(i=0;i<n;i++)tot+=conteo[i]||0;
    for(i=n-1;i>=0;i--)k.push({c:colorClase(D,i),n:D.cortes?etiquetaClase(D,i).replace(/&lt;/g,'<').replace(/&gt;/g,'>'):cap1(D.v.ni[i]),r:D.cortes?'':'('+com(D.v.et[i])+')',ha:fmt(conteo[i]||0,1),p:(tot?Math.round((conteo[i]||0)/tot*100):0)+' %'});
    var np=D.pts.filter(function(q,i){ return !D.pts.some(function(o,j){ return j<i&&o.c===q.c; }); }).length, sp=D.sinPoli.filter(function(f){ return enSel(f); }).length;
    return {n:D.v.n,u:D.v.u,lugar:lugar(),modo:U.vista==='interp'?' · mapa interpolado':' · por suerte',k:k,sin:U.vista==='suerte',mapa:mapaPara,gen:['Generado '+dos(d.getDate())+'/'+dos(d.getMonth()+1)+'/'+d.getFullYear(),w],
      nota:(U.vista==='interp'?'Entre una suerte y otra, el color es un valor estimado (interpolación IDW) desde el centro de '+np+' suertes con análisis de '+(U.zona==='Todas'?'Norte y Sur':U.zona)+'. Las hectáreas salen del dibujo e incluyen suertes sin análisis. El análisis de cada suerte manda.':'Color del último análisis de cada suerte. Hectáreas del OSA vigente, solo de las suertes con análisis.')
        +(vista.todo===false?' El mapa muestra una parte; las hectáreas son de todo: '+lugar()+'.':'')+(sp?' '+sp+(sp===1?' suerte con análisis no está dibujada.':' suertes con análisis no están dibujadas.'):'')}; }
  MAPA_PNG=function(){ if(!window.SUEINF){ toast('No se pudo armar la imagen. Cierre la aplicación y vuelva a abrirla.'); return; }
    SUEINF.mapa(infMapa()).toBlob(function(b){ if(!b){ toast('No se pudo armar la imagen. Intente de nuevo.'); return; } bajar(b,'Mapa '+D.v.n+' '+hoyTxt()+'.png'); toast('Imagen descargada'); },'image/png'); };
}
var MAPA_PNG=null, MAPA_FULL=null;

/* ---------------- eventos ---------------- */
function manejar(ev){
  var t=ev.target.closest('[data-a],[data-tab],[data-zona],[data-vista],[data-cl],[data-ver],[data-cod],[data-k],[data-hda],[data-base]'); if(!t)return; var da=t.hasAttribute('data-a');
  if(t.hasAttribute('data-tab')){ U.tab=t.getAttribute('data-tab'); U.q=''; guardarU(); render(); window.scrollTo(0,0); return; }
  if(t.hasAttribute('data-zona')){ U.zona=t.getAttribute('data-zona'); U.hda=''; U.base=''; MV=null; guardarU(); render(); return; }
  if(t.hasAttribute('data-vista')){ U.vista=t.getAttribute('data-vista'); guardarU(); render(); return; }
  if(t.hasAttribute('data-cl')){ U.clases=t.getAttribute('data-cl'); guardarU(); render(); return; }
  if(t.hasAttribute('data-ver')){ U.v=t.getAttribute('data-ver'); U.tab='mapa'; guardarU(); render(); window.scrollTo(0,0); return; }
  if(!da&&t.hasAttribute('data-cod')){ ficha(t.getAttribute('data-cod')); return; }
  if(!da&&t.hasAttribute('data-k')){ editarMuestra(t.getAttribute('data-k')); return; }
  if(!da&&t.hasAttribute('data-base')){ U.base=t.getAttribute('data-base'); U.hda=''; MV=null; guardarU(); render(); window.scrollTo(0,0); return; }
  if(!da&&t.hasAttribute('data-hda')){ U.hda=t.getAttribute('data-hda'); MV=null; guardarU(); render(); window.scrollTo(0,0); return; }
  var a=t.getAttribute('data-a');
  if(a==='pasarCod'){ var lc=M.cambiosCodigo(E); abrirHoja(cab7('Pasar los análisis al código nuevo','Los resultados del laboratorio no cambian; solo la Suerte Ing. Quite la marca de las que no quiera pasar.')+
    lc.map(function(x){ return '<label class="fila" style="min-height:48px;gap:10px;cursor:pointer"><input type="checkbox" data-pc="'+esc(x.de)+'" checked style="width:24px;height:24px"><span>'+esc(x.hda)+' · <b>lote '+esc(x.lote)+'</b><br>'+esc(x.de)+' → <b>'+esc(x.a)+'</b> · '+x.ks.length+(x.ks.length===1?' muestra':' muestras')+'</span></label>'; }).join('')+
    '<div class="fila" style="margin-top:12px"><button class="btn pri" data-a="pasarCodOk">Pasar los marcados</button></div>'); return; }
  if(a==='pasarCodOk'){ if(!puede())return; var mk={}, lm=[]; [].forEach.call(velo.querySelectorAll('[data-pc]:checked'),function(c){ mk[c.getAttribute('data-pc')]=1; });
    M.cambiosCodigo(E).forEach(function(x){ if(mk[x.de])x.ks.forEach(function(k){ lm.push({k:k,d:M.pasarCodigo(E.muestras[k],x.a,E.osa.id)}); }); });
    if(!lm.length){ toast('No hay suertes marcadas.'); return; } NB.guardarMuestras(lm); E=NB.estado(); recalcular(); cerrarHoja(); render(); toast(lm.length+(lm.length===1?' muestra pasada':' muestras pasadas')+' al código nuevo.'); return; }
  if(a==='menu'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; }
  else if(a==='salir'){ if(window.CLAPP&&window.CLAPP.alMenu)window.CLAPP.alMenu(); else location.href='../'; } /* «Salir» vuelve al menú de aplicaciones, no cierra la sesión (él, 19-dic-2026) */
  else if(a==='todasBases'){ U.base=''; U.hda=''; MV=null; guardarU(); render(); }
  else if(a==='rangos'){ rangosHoja(t.getAttribute('data-de')||''); }
  else if(a==='volverFicha'){ ficha(t.getAttribute('data-de')); }
  else if(a==='rangosXls'){ rangosExcel(); }
  else if(a==='kpi'){ kpiHoja(t.getAttribute('data-k')); }
  else if(a==='kpiXls'){ kpiExcel(t.getAttribute('data-k')); }
  else if(a==='mas'){ U.mas=!U.mas; guardarU(); render(); }
  else if(a==='masM'){ U.nM=(U.nM||200)+200; render(); }
  else if(a==='excel'){ try{ excel(); }catch(e){ toast('No se pudo armar el Excel: '+e.message); console.error(e); } }
  else if(a==='png'){ if(MAPA_PNG)MAPA_PNG(); }
  else if(a==='guardarCarga'){ if(!CARGA||!CARGA.res.lista.length)return; var n=CARGA.res.lista.length; NB.guardarMuestras(CARGA.res.lista); CARGA=null; E=NB.estado(); recalcular(); render(); toast(n+' muestras guardadas'+(E&&E.sinTabla?' en este equipo.':'. Se están subiendo a la base.')); }
  else if(a==='cancelarCarga'){ CARGA=null; render(); }
  else if(a==='guardarM'){ guardarMuestra(t.getAttribute('data-k')); }
  else if(a==='quitarRep'){ var lr=REPETIDAS.slice(); if(!lr.length)return; if(!confirm('¿Quitar '+lr.length+' muestras repetidas? Son copias idénticas de otra muestra (misma suerte, año y valores); queda una de cada una.'))return; NB.guardarMuestras(lr.map(function(k){ return {k:k,d:null}; })); E=NB.estado(); recalcular(); render(); toast(lr.length+' repetidas quitadas'); }
  else if(a==='borrarM'){ var k=t.getAttribute('data-k'); if(!confirm('¿Borrar esta muestra? Se quita de la base y no entra en los promedios.'))return; NB.guardarMuestras([{k:k,d:null}]); E=NB.estado(); recalcular(); cerrarHoja(); render(); toast('Muestra borrada'); }
  else if(a==='verMuestras'){ cerrarHoja(); U.tab='muestras'; U.q=t.getAttribute('data-cod'); U.anioM=t.getAttribute('data-anio'); guardarU(); render(); window.scrollTo(0,0); }
}
app.addEventListener('click',manejar);
app.addEventListener('change',function(ev){ var f=ev.target.getAttribute('data-f'); if(!f)return;
  if(f==='archivo')return;
  U[f]=ev.target.type==='checkbox'?ev.target.checked:ev.target.value; if(f==='base'){ U.hda=''; MV=null; } if(f==='hda')MV=null; if(f==='anioM')U.nM=200; guardarU(); render(); });
var tq=null;
app.addEventListener('input',function(ev){ if(ev.target.getAttribute('data-f')!=='q')return; var el=ev.target; U.q=el.value; clearTimeout(tq);
  tq=setTimeout(function(){ var m=document.getElementById('main'); if(m)pintaFocoS(m,el); },250); });
/* Nunca redibujar la casilla con foco (memoria «teclado-celular-busquedas»): se deja en su sitio y se cambia lo demás */
function pintaFocoS(m,el){ var tmp=document.createElement('div'); tmp.innerHTML=cuerpo(); var ni=tmp.querySelector('[data-f="q"]'), oldRow=el.closest('.fila'), newRow=ni&&ni.closest('.fila');
  if(!newRow||!oldRow||oldRow.parentNode!==m||newRow.parentNode!==tmp){ var pos=el.selectionStart; m.innerHTML=tmp.innerHTML; var n=m.querySelector('[data-f="q"]'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} } return; }
  var oc=[].slice.call(oldRow.children), nc=[].slice.call(newRow.children); oc.forEach(function(c,i){ if(!c.contains(el)&&nc[i])c.replaceWith(nc[i]); });
  [].slice.call(m.childNodes).forEach(function(c){ if(c!==oldRow)m.removeChild(c); });
  var antes=true; [].slice.call(tmp.childNodes).forEach(function(c){ if(c===newRow){ antes=false; return; } if(antes)m.insertBefore(c,oldRow); else m.appendChild(c); }); }
app.addEventListener('change',function(ev){ if(ev.target.id==='archivo')leerArchivo(ev.target.files[0]); });
app.addEventListener('dragover',function(ev){ var d=ev.target.closest('#drop'); if(d){ ev.preventDefault(); d.classList.add('sobre'); } });
app.addEventListener('dragleave',function(ev){ var d=ev.target.closest('#drop'); if(d)d.classList.remove('sobre'); });
app.addEventListener('drop',function(ev){ var d=ev.target.closest('#drop'); if(!d)return; ev.preventDefault(); d.classList.remove('sobre'); leerArchivo(ev.dataTransfer.files[0]); });

/* ---------------- conexión con acceso.js y nube.js ---------------- */
NB.conectar({
  estado:function(e,n){ RED={e:e,n:n}; var r=document.getElementById('red'); if(r)r.innerHTML=etRed(); },
  aviso:function(m){ toast(m); },
  cambio:function(e){ var antes=E; E=e; recalcular(); if(abierta&&!velo&&!(document.activeElement&&document.activeElement.matches&&document.activeElement.matches('input,select')))render(); else if(!antes&&abierta)render(); },
  sesionVencida:function(){ if(window.CLAPP)window.CLAPP.sesionVencida(); }
});
window.SUE={
  open:function(){ abierta=true; E=NB.estado(); if(E)recalcular(); render(); NB.sincronizar(); },
  ocultar:function(){ abierta=false; app.hidden=true; cerrarHoja(); },
  refrescar:function(){ render(); }
};
})();
