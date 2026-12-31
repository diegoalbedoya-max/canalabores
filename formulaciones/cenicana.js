/* Formulaciones CAVI · Guía de Cenicaña para el abono (31-dic-2026). Propuesta aprobada: propuestas-formulaciones/cenicana/.
   SEF.leer(bytes) → datos del reporte PDF del Sistema Experto de Fertilización (promesa).
   SEF.abrir(...)  → conversación con la extensión de Chrome (extension-cenicana/), que solo está en el PC de él.
   La guía es solo referencia: nunca pone ni cambia productos. formulaciones.js decide cuándo se usa cada cosa. */
window.SEF=(function(){
"use strict";
/* ---------- Lector del PDF ----------
   El reporte escribe cada dato como un texto suelto con su posición (x, y). Se leen por nombre, no por orden: el orden cambia de un reporte a otro. */
function latin(b){ var s=''; for(var i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000)); return s; }
function bin(s){ var b=new Uint8Array(s.length); for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i)&255; return b; }
function inflar(s){ if(!window.DecompressionStream)return Promise.reject(new Error('Este navegador no puede leer el PDF. Actualícelo e intente otra vez.'));
  return new Response(new Blob([bin(s)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(function(a){ return latin(new Uint8Array(a)); }); }
function objetos(t){ var o={}, r=/(\d+) 0 obj\b([\s\S]*?)(?=endobj|stream\r?\n)/g, m; while((m=r.exec(t))){ var x={d:m[2]}, i=r.lastIndex;
    if(t.substr(i,6)==='stream'){ i+=t.charAt(i+6)==='\r'?8:7; var L=/\/Length (\d+)(?! \d+ R)/.exec(m[2]), f=L?i+ +L[1]:t.indexOf('endstream',i); x.s=t.slice(i,f); r.lastIndex=f; } o[m[1]]=x; } return o; }
function corriente(x){ if(!x||x.s==null)return Promise.resolve(''); return /FlateDecode/.test(x.d)?inflar(x.s):Promise.resolve(x.s); }
function mapa(c){ var o={}, m, r=/<([0-9A-Fa-f]{2})>\s*<([0-9A-Fa-f]{4})>/g; while((m=r.exec(c)))o[parseInt(m[1],16)]=String.fromCharCode(parseInt(m[2],16)); return o; }
function texto(s,mp){ return s.replace(/\\([0-7]{1,3}|[\s\S])/g,function(_,c){ return /^[0-7]/.test(c)?String.fromCharCode(parseInt(c,8)):c==='n'?'\n':c==='r'?'\r':c==='t'?'\t':c; })
  .split('').map(function(c){ var u=mp&&mp[c.charCodeAt(0)]; return u&&u!=='\u0000'?u:c; }).join(''); }
/* → [{x,y,t}] de arriba hacia abajo y de izquierda a derecha */
function textos(bytes){ var t=latin(bytes); if(t.slice(0,5)!=='%PDF-')return Promise.reject(new Error('Ese archivo no es un PDF.'));
  var O=objetos(t), F={}, tareas=[], m, r=/\/(F\d+\+\d+) (\d+) 0 R/g;
  while((m=r.exec(t)))(function(n,id){ var u=O[id]&&/\/ToUnicode (\d+) 0 R/.exec(O[id].d); if(u&&!F[n]){ F[n]={}; tareas.push(corriente(O[u[1]]).then(function(c){ F[n]=mapa(c); })); } })(m[1],m[2]);
  var pag=Object.keys(O).filter(function(k){ return /\/Type\s*\/Page\b(?!s)/.test(O[k].d); }), ids=[];
  pag.forEach(function(k){ var c=/\/Contents\s*(\[[^\]]*\]|\d+ 0 R)/.exec(O[k].d); if(c)(c[1].match(/\d+(?= 0 R)/g)||[]).forEach(function(i){ ids.push(i); }); });
  return Promise.all(tareas).then(function(){ return Promise.all(ids.map(function(i){ return corriente(O[i]); })); }).then(function(cs){ var L=[], b, re=/BT\s([\s\S]*?)\sET\b/g;
    cs.forEach(function(c,pg){ while((b=re.exec(c))){ var q=/1 0 0 1 (-?[\d.]+) (-?[\d.]+) Tm/.exec(b[1]), f=/\/(F\d+\+\d+) /.exec(b[1]); if(!q||!f)continue;
        var s='', tj=/\(((?:\\[\s\S]|[^\\()])*)\)\s*Tj/g, x; while((x=tj.exec(b[1])))s+=texto(x[1],F[f[1]]);
        if(s.trim())L.push({x:+q[1],y:+q[2]-pg*2000,t:s.replace(/\s+/g,' ').trim()}); } });
    return L.sort(function(a,b){ return b.y-a.y||a.x-b.x; }); }); }
function n_(s){ var x=/-?\d+(?:[.,]\d+)?/.exec(String(s||'')); return x?+x[0].replace(',','.'):null; }
function sinT(s){ return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim(); }
function dosDig(s){ return s?s.replace(/^0+(?=\d)/,''):''; }
function interpretar(L){
  /* «Etiqueta : valor» puede venir en un solo texto o en dos, uno al lado del otro */
  var campo=function(et){ var e=sinT(et), i, a, r; for(i=0;i<L.length;i++){ a=sinT(L[i].t); if(a.indexOf(e)!==0||!/^\s*:?/.test(a.slice(e.length))||/^[a-z]/.test(a.slice(e.length).trim()))continue;
      r=L[i].t.slice(et.length).replace(/^\s*:\s*/,'').trim(); if(r)return r;
      var d=L.filter(function(o){ return o!==L[i]&&Math.abs(o.y-L[i].y)<3&&o.x>L[i].x; }).sort(function(p,q){ return p.x-q.x; })[0]; if(d)return d.t.replace(/^:\s*/,'').trim(); } return ''; };
  var todo=L.map(function(o){ return o.t; }).join('\n'), cod=/RP\s*(\d{6})(\d{6})/.exec(campo('Código único')||todo);
  if(!cod||!/fertilizaci/i.test(todo))throw new Error('Ese PDF no es un reporte de fertilización de Cenicaña.');
  var plan=[], menores=[]; L.forEach(function(o){ var m=/^-?\s*(Bultos|Total)\s+(.+?)\s*\(([\d.,\s-]+)\)\s*:\s*([\d.,]+)/i.exec(o.t); if(!m)return; var p={n:m[2].trim(),g:m[3].replace(/\s/g,''),v:n_(m[4])};
    if(/bultos/i.test(m[1]))plan.push({n:p.n,g:p.g,b:p.v}); else menores.push({n:p.n,g:p.g,kg:p.v}); });
  plan.forEach(function(p){ var j=-1; menores.forEach(function(q,i){ if(q.n===p.n)j=i; }); if(j>=0)p.kg=menores.splice(j,1)[0].kg; });
  var ORD=['sam','urea','kcl','map'], or=function(p){ var i=ORD.findIndex(function(o){ return sinT(p.n).indexOf(o)===0; }); return i<0?9:i; }; plan.sort(function(a,b){ return or(a)-or(b); });
  var rep=''; L.forEach(function(o){ if(!rep&&/^reporte\s*#?\s*\d+$/i.test(o.t))rep=/\d+/.exec(o.t)[0]; }); if(!rep){ var nums=L.filter(function(o){ return o.y>700&&/^\d{2,7}$/.test(o.t); }); if(nums.length)rep=nums[0].t; }
  var fr=L.filter(function(o){ return o.y>700&&/^\d{4}-\d{2}-\d{2}$/.test(o.t); })[0], vig=campo('Vigencia de muestreo'), iso=/\d{4}-\d{2}-\d{2}/, fm=iso.exec(campo('Fecha de muestreo'));
  var R={rep:rep,fecha:fr?fr.t:'',sue:dosDig(cod[1])+'-'+dosDig(cod[2]),hda:campo('Hacienda'),variedad:campo('Variedad'),plantilla:/^s[ií]/i.test(campo('Es plantilla')),tch:n_(campo('TCH esperado')),
    za:campo('Zona agroecológica'),area:n_(campo('Área suerte (ha)')),muestreo:fm?fm[0]:'',vig:vig,plan:plan,menores:menores};
  if(!plan.length)throw new Error('El reporte no trae los bultos del plan de fertilización.');
  return R; }
function leer(bytes){ return textos(bytes instanceof Uint8Array?bytes:new Uint8Array(bytes)).then(interpretar); }
/* «Vigente» → true · «No vigente» → false · cualquier otra cosa → null (se muestra tal cual) */
function vigente(g){ var v=sinT(g&&g.vig); return v==='vigente'?true:v==='no vigente'?false:null; }

/* ---------- Conversación con la extensión ---------- */
var oye=null;
function hayExt(){ return document.documentElement.getAttribute('data-guia-cenicana')==='1'; }
function manda(tipo,a){ window.postMessage({gc:'app',tipo:tipo,a:a},location.origin); }
function colgar(){ if(oye){ window.removeEventListener('message',oye.f); clearTimeout(oye.r); oye=null; if(hayExt())manda('cancelar'); } }
/* seg = cuánto se espera cada respuesta. Mientras él escoge no hay reloj. */
function pedir(tipo,a,seg){ return new Promise(function(ok,ko){ if(oye){ window.removeEventListener('message',oye.f); clearTimeout(oye.r); }
  var m=oye={}; m.f=function(e){ if(e.source!==window||e.origin!==location.origin||!e.data||e.data.gc!=='ext')return; var d=e.data;
      if(d.tipo==='error'){ clearTimeout(m.r); window.removeEventListener('message',m.f); if(oye===m)oye=null; ko({c:d.c,m:d.m}); }
      else if(d.tipo==='ok'&&d.de===tipo){ clearTimeout(m.r); ok(d.d); } };
  m.r=setTimeout(function(){ colgar(); ko({c:'tiempo',m:'Cenicaña no respondió. Intente otra vez en unos minutos.'}); },(seg||90)*1000);
  window.addEventListener('message',m.f); manda(tipo,a); }); }

/* ---------- Pantallas ---------- H = ayudas de formulaciones.js (SEF.conectar) */
var H=null;
function f1(iso){ return iso?H.fdc(iso):'sin fecha'; }
function codigo(s){ var m=/^\s*0*(\d+)\s*-\s*0*(\d+)\s*$/.exec(String(s&&s.suerte||'')); return m?{hda:m[1],ste:m[2]}:null; }
function nombreS(s){ return 'Lote '+s.lote; }
function vigHTML(g){ var v=vigente(g), m=g.muestreo?' · muestreo del '+H.esc(f1(g.muestreo)):'';
  return '<div class="gc-v '+(v?'si':'no')+'">'+H.I(v?'ok':'alerta')+'<span><b>'+(v?'Análisis de suelo vigente':v===false?'Análisis de suelo NO vigente':'Análisis de suelo: '+H.esc(g.vig||'el reporte no dice si está vigente'))+'</b>'+m+'</span></div>'; }
function planHTML(g){ return '<div class="gc-p">'+g.plan.map(function(p){ return '<div><b>'+H.nf(p.b,2)+'</b><small>'+H.esc(p.n)+'</small></div>'; }).join('')+'</div>'; }
function notasHTML(g){ var l=[]; if(g.vinaza)l.push('Se pidió <b>con vinaza</b>.'); if((g.avisos||[]).length)l.push('<b>Avisos de Cenicaña:</b> '+g.avisos.map(H.esc).join(' · ')); return l.length?'<p class="gc-n">'+l.join('<br>')+'</p>':''; }
function detalleG(g){ return 'Bultos por hectárea · reporte del '+H.esc(f1(g.fecha))+(g.tch!=null?' · TCH '+H.nf(g.tch,0,1):'')+(g.varOsa&&sinT(g.varOsa)!==sinT(g.variedad)?' · variedad usada: '+H.esc(g.variedad):''); }
/* Guía completa. conTit: con su encabezado (ficha y revisión) */
function guiaHTML(g,lote,btn){ return '<div class="gc"><div class="gc-h"><div><h3>Guía de Cenicaña · Lote '+H.esc(lote)+'</h3><small>'+detalleG(g)+'</small></div>'+(btn||'')+'</div>'+planHTML(g)+vigHTML(g)+notasHTML(g)+'</div>'; }
/* Franja del paso Productos: una línea por suerte, cerrada mientras él no la abra */
/* La guía se pidió con otro número de cortes: sirve de historia, pero ya es de la caña anterior */
function otroCorte(g,s){ return g.corte!=null&&g.corte!==(isNaN(s.cortes)?0:s.cortes); }
function panelHTML(ss,ab){ var ed=H.puede(), ext=hayExt(), sin=H.sinTabla(); if(!ss.length)return '';
  var h='<div class="gc gc-ed"><div class="gc-h"><div><h3>Guía de Cenicaña · opcional</h3><small>'+(sin?'Falta activar el espacio de las guías en la base de datos.':'Solo es referencia: puede formular sin ella.')+'</small></div></div>';
  if(!sin)ss.forEach(function(s){ var g=H.guia(s.k), a=!!(g&&ab&&ab[s.k]), k=H.esc(s.k), b=function(ac,ic,t){ return '<button class="btn" data-gc="'+ac+'" data-k="'+k+'">'+H.I(ic)+' '+t+'</button>'; };
    h+='<div class="gc-s"><div class="gc-l"><span><b>Lote '+H.esc(s.lote)+'</b><small>'+(g?'Reporte del '+H.esc(f1(g.fecha))+(vigente(g)===false?' · análisis NO vigente':'')+(otroCorte(g,s)?' · del corte anterior':''):'Sin guía guardada')+'</small></span>'+
      (g?b(a?'ocultar':'ver','ojo',a?'Ocultar':'Ver guía'):(ed&&ext?b('buscar','lupa','Buscar en Cenicaña'):'')+(ed?b('subir','pdf','Subir PDF'):''))+'</div>'+
      (a?'<p class="gc-d">'+detalleG(g)+'</p>'+planHTML(g)+vigHTML(g)+notasHTML(g)+'<div class="gc-b">'+(g.pdf?b('pdf','pdf','Ver PDF'):'')+(ed&&ext?b('buscar','lupa','Buscar otra vez'):'')+(ed?b('subir','pdf','Subir otro PDF'):'')+'</div>':'')+'</div>'; });
  return h+'</div>'; }

function subir(s,luego){ var i=document.createElement('input'); i.type='file'; i.accept='application/pdf,.pdf'; i.style.display='none'; document.body.appendChild(i);
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; i.remove(); if(!f)return; if(f.size>2*1024*1024){ H.toast('Ese PDF pesa más de 2 MB: no parece un reporte de Cenicaña.'); return; }
    f.arrayBuffer().then(function(b){ b=new Uint8Array(b); return leer(b).then(function(g){ g.via='pdf'; revisar(s,g,b,luego); }); }).catch(function(e){ H.toast(e.message||'No se pudo leer el PDF.'); }); });
  i.click(); }

/* Lo leído al lado del OSA. El código debe ser el mismo; lo demás solo se advierte y manda el OSA */
function revisar(s,g,bytes,luego){ var c=codigo(s), mio=c?c.hda+'-'+c.ste:'', otra=g.sue!==mio;
  if(otra){ var o=H.suertes().filter(function(x){ var y=codigo(x); return y&&y.hda+'-'+y.ste===g.sue; })[0];
    H.velo('<h2>Ese reporte es de otra suerte</h2><p style="margin:0">El PDF es de la suerte <b>'+H.esc(g.sue)+'</b>'+(o?', lote <b>'+H.esc(o.lote)+'</b>':'')+'. Usted está en el lote <b>'+H.esc(s.lote)+'</b>'+(mio?' ('+H.esc(mio)+')':', que no tiene código en el OSA')+'. No se guardó nada.</p><button class="btn pri ancho" data-cerrar>Entendido</button>','centro'); return; }
  g.varOsa=s.variedad||''; g.corte=isNaN(s.cortes)?0:s.cortes; 
  var pl=H.plantilla(s), F=[['Código',g.sue,mio],['Variedad',g.variedad,s.variedad||'—'],['Corte',g.plantilla?'Plantilla':'Soca',pl==null?'—':pl?'Plantilla':'Soca'],['Zona agro.',g.za,s.za||'—'],['Área (ha)',H.nf(g.area,2),H.nf(s.area,2)]];
  var ig=function(r){ return r[0]==='Área (ha)'?Math.abs(g.area-s.area)<0.05:sinT(r[1])===sinT(r[2]); };
  var v=H.velo(H.cab('Guía del lote '+H.esc(s.lote),'Revise los datos antes de guardar. Si algo no coincide, manda el OSA.')+
    '<div class="gc"><table class="gc-t"><thead><tr><th>Suerte</th><th>Reporte</th><th>OSA</th><th></th></tr></thead><tbody>'+F.map(function(r){ return '<tr><td>'+r[0]+'</td><td>'+H.esc(r[1]||'—')+'</td><td>'+H.esc(r[2])+'</td><td><span class="gc-c '+(ig(r)?'si">Coincide':'no">Distinto')+'</span></td></tr>'; }).join('')+'</tbody></table></div>'+
    guiaHTML(g,s.lote)+'<p class="err" role="alert" hidden></p><div class="acc"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" data-gg>Guardar guía</button></div>');
  v.querySelector('[data-gg]').addEventListener('click',function(ev){ var b=ev.currentTarget, er=v.querySelector('.err'); b.disabled=true; b.textContent='Guardando…'; er.hidden=true;
    H.guardar(s,g,bytes).then(function(){ v.remove(); H.toast('Guía guardada'); if(luego)luego(s.k); },function(e){ b.disabled=false; b.textContent='Guardar guía'; er.hidden=false; er.textContent=e&&e.status?'No se guardó: '+e.message:'No se guardó: no hay señal. Intente otra vez.'; }); }); }

/* Datos para escoger el TCH: solo se muestran; la casilla siempre la llena él */
function refs(s){ var r=H.refs(s), c=function(t,v,n,at){ return '<div><small>'+t+'</small><b'+(at||'')+'>'+v+'</b>'+(n?'<i>'+n+'</i>':'')+'</div>'; };
  return '<div class="gc-r" role="group" aria-label="Datos de referencia">'+c('TCH anterior',r.ant?H.nf(r.ant,0,1):'–',r.antNota)+c('PPTO 2027',r.ppto?H.nf(r.ppto,0,1):'–',r.pptoNota||(r.ppto?'':'sin dato'))+c('Potencial','…','Cenicaña',' data-pot')+'</div>'; }

/* Busca la guía: mientras la página abre la suerte, él va escribiendo el TCH */
function buscar(s,luego){ var c=codigo(s); if(!c){ H.toast('El lote '+s.lote+' no tiene código de suerte en el OSA. Suba el PDF.'); return; }
  var pl=!!H.plantilla(s), st={vin:false,pl:pl,vars:null,v:null,listo:false}, seg=function(n,a,b,x){ return '<div class="seg gc-seg" role="group">'+[[0,a],[1,b]].map(function(o){ return '<button type="button" data-'+n+'="'+o[0]+'" aria-pressed="'+(+x===o[0])+'">'+o[1]+'</button>'; }).join('')+'</div>'; };
  var v=H.velo(H.cab('Buscar en Cenicaña','<b>Lote '+H.esc(s.lote)+'</b> · '+H.esc(s.hdaCorta)+' · '+H.esc(s.suerte)+' · '+H.esc(s.variedad||'sin variedad'))+
    '<div class="gc-e" role="status"><i></i><span>Abriendo la suerte en Cenicaña…</span></div><div class="gc-f"><div data-var hidden></div>'+
    '<label class="gc-q" for="gc-tch">¿Qué TCH quiere que dé este lote?</label><input class="in gc-in" id="gc-tch" inputmode="decimal" autocomplete="off" placeholder="Escriba el TCH">'+refs(s)+
    '<div class="gc-2"><div><span class="gc-q">¿Lleva vinaza?</span>'+seg('vin','No','Sí',false)+'</div><div><span class="gc-q">Corte</span>'+seg('pl','Soca','Plantilla',pl)+'</div></div>'+
    '<p class="ayuda">Se calcula con MAP, KCl y el nitrógeno que Cenicaña recomiende. Queda un reporte nuevo en la cuenta de CAVI.</p></div>'+
    '<div class="acc"><button class="btn" data-cerrar>Cancelar</button><button class="btn pri" data-ir disabled>Buscar guía</button></div>','',colgar);
  var q=function(x){ return v.querySelector(x); }, viva=function(){ return v.isConnected; }, est=function(t,fijo){ var e=q('.gc-e'); if(e){ e.hidden=!t; e.classList.toggle('fijo',!!fijo); e.querySelector('span').textContent=t||''; } };
  var tch=function(){ var x=H.num(q('#gc-tch').value); return x>0&&x<=400?x:null; }, rev=function(){ q('[data-ir]').disabled=!(st.vars&&st.v&&tch()); };
  var error=function(e){ if(!viva())return; var f=q('.gc-f'), a=q('.acc'); est(''); var no=e.c==='sinsuerte', se=e.c==='sesion';
    q('.hcab h2').textContent=no?'No hay guía para esta suerte':'No se pudo traer la guía';
    f.innerHTML='<div class="gc"><div class="gc-v no">'+H.I('alerta')+'<span><b>'+H.esc(e.m)+'</b>'+(no?' Allá solo salen las suertes con análisis de suelo cargado.':se?' Entre a Cenicaña en este Chrome con su usuario y vuelva a intentar.':'')+'</span></div></div><p style="margin:0">Puede seguir con su fórmula normalmente. Si tiene el PDF del reporte, también lo puede subir.</p>';
    a.innerHTML='<button class="btn" data-sub>'+H.I('pdf')+' Subir PDF</button>'+(no?'':'<button class="btn" data-otra>Intentar otra vez</button>')+'<button class="btn pri" data-cerrar>Formular sin guía</button>'; };
  v.addEventListener('input',rev);
  v.addEventListener('change',function(ev){ if(ev.target.id==='gc-var'){ st.v=ev.target.value||null; rev(); } });
  v.addEventListener('click',function(ev){ var b=ev.target.closest('button'); if(!b)return;
    if(b.hasAttribute('data-vin')||b.hasAttribute('data-pl')){ var n=b.hasAttribute('data-vin')?'vin':'pl'; st[n]=b.getAttribute('data-'+n)==='1'; [].forEach.call(b.parentNode.children,function(x){ x.setAttribute('aria-pressed',x===b); }); }
    else if(b.hasAttribute('data-sub')){ v.remove(); subir(s,luego); }
    else if(b.hasAttribute('data-otra')){ v.remove(); buscar(s,luego); }
    else if(b.hasAttribute('data-ir'))ir(); });
  pedir('suerte',{hda:c.hda,ste:c.ste},75).then(function(d){ if(!viva())return; st.vars=d.variedades||[]; est('');
    st.v=st.vars.filter(function(x){ return sinT(x)===sinT(s.variedad); })[0]||null;
    if(!st.v){ var z=q('[data-var]'); z.hidden=false; z.innerHTML='<div class="gc" style="margin-bottom:10px"><div class="gc-v no">'+H.I('alerta')+'<span><b>Cenicaña no tiene la variedad '+H.esc(s.variedad||'de este lote')+'.</b> Escoja cuál pongo; el OSA no cambia.</span></div></div><label class="gc-q" for="gc-var">¿Qué variedad pongo?</label><select class="in gc-in" id="gc-var"><option value="">Escoja la variedad</option>'+st.vars.map(function(x){ return '<option>'+H.esc(x)+'</option>'; }).join('')+'</select>'; }
    q('[data-pot]').textContent=d.potencial?H.nf(d.potencial,0,1):'–';
    rev(); },error);
  /* Reglas de él (31-dic): MAP y KCl siempre; SAM en R → SAM 40 % + Urea + NBPT; si no, se le pregunta */
  function ir(){ var a={hda:c.hda,ste:c.ste,variedad:st.v,vinaza:st.vin,tch:tch(),plantilla:st.pl}; q('[data-ir]').disabled=true; [].forEach.call(v.querySelectorAll('.gc-f input,.gc-f select,.gc-f button'),function(x){ x.disabled=true; }); q('[data-ir]').hidden=true; est('Mirando qué abonos recomienda…');
    pedir('datos',a,75).then(function(L){ if(!viva())return; var N=L['Nitrógeno']||[], K=L['Potasio']||[], P=L['Fosforo']||[], r=function(l,n){ var x=l.filter(function(y){ return y.n===n; })[0]; return x?x.r:null; };
      var sam=r(N,'SAM')==='R', preg=[];
      if(!sam)preg.push({k:'nit',t:r(N,'Urea')==='R'||r(N,'Urea + NBPT')==='R'?'Cenicaña no recomienda SAM en esta suerte. ¿Con cuál calculo?':'Cenicaña no recomienda SAM ni urea en esta suerte. ¿Con cuál calculo?',o:[['Urea',r(N,'Urea')],['Urea + NBPT',r(N,'Urea + NBPT')]].concat(r(N,'Urea')==='R'||r(N,'Urea + NBPT')==='R'?[]:[['SAM 40 % + Urea + NBPT',r(N,'SAM')]]).filter(function(x){ return x[1]!=null; })});
      if(st.vin&&r(K,'Vinaza')!=null)preg.push({k:'pot',t:'¿De dónde sale el potasio?',o:[['KCl',r(K,'KCl')],['Vinaza',r(K,'Vinaza')]]});
      var sigue=function(e){ if(!viva())return; var mez=sam||/^SAM/.test(e.nit||''), n=mez?null:e.nit, k=e.pot||'KCl', av=[]; a.potasio=k; a.mezcla=mez?40:0; a.nitrogeno=n;
        if(r(P,'MAP')==='NR')av.push('no recomienda MAP en esta suerte'); if(r(K,k)==='NR')av.push('no recomienda '+k+' en esta suerte'); if(mez&&!sam)av.push('no recomienda SAM en esta suerte'); if(n&&r(N,n)==='NR')av.push('no recomienda '+n+' en esta suerte');
        q('.gc-f').innerHTML='<p style="margin:0">Se calcula con <b>MAP</b>, <b>'+H.esc(k)+'</b> y <b>'+(mez?'SAM al 40 % con Urea + NBPT':H.esc(n))+'</b>, para un TCH de <b>'+H.nf(a.tch,0,1)+'</b>.</p>'; est('Generando el reporte en Cenicaña…');
        pedir('productos',a,130).then(function(d){ if(!viva())return; colgar(); var by=bin(atob(d.b64)); if((d.avisos||[]).some(function(x){ return /menos del 50/i.test(x); }))av.push('pide mínimo 50 % de SAM en la mezcla (se usó 40 %)');
          leer(by).then(function(g){ g.via='boton'; g.vinaza=st.vin; g.avisos=av; v.remove(); revisar(s,g,by,luego); },function(){ H.bajar(new Blob([by],{type:'application/pdf'}),'reporte-cenicana-'+s.suerte+'.pdf'); error({c:'leer',m:'El reporte se hizo, pero la app no lo pudo leer. Quedó en Descargas.'}); }); },error); };
      if(!preg.length){ sigue({}); return; }
      est(''); var R={}; q('.gc-f').innerHTML=preg.map(function(p){ return '<div class="gc-o" data-p="'+p.k+'"><span class="gc-q">'+p.t+'</span>'+p.o.map(function(o){ return '<button type="button" class="btn" data-op="'+H.esc(o[0])+'" aria-pressed="false"><b>'+H.esc(o[0])+'</b><span class="gc-c '+(o[1]==='R'?'si">Recomendado':'no">No recomendado')+'</span></button>'; }).join('')+'</div>'; }).join('');
      q('.gc-f').addEventListener('click',function(ev){ var b=ev.target.closest('[data-op]'); if(!b)return; var z=b.closest('[data-p]'); R[z.getAttribute('data-p')]=b.getAttribute('data-op'); [].forEach.call(z.querySelectorAll('[data-op]'),function(x){ x.setAttribute('aria-pressed',x===b); });
        if(preg.every(function(p){ return R[p.k]; }))sigue(R); }); },error); }
}

return {leer:leer,textos:textos,vigente:vigente,sinT:sinT,conectar:function(h){ H=h; },hayExt:hayExt,panel:panelHTML,guia:guiaHTML,buscar:buscar,subir:subir,revisar:revisar};
})();
