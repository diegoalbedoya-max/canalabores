/* Programación de riegos · Balance de Cenicaña (31-dic-2026). Propuesta aprobada: propuestas-riegos/boton-cenicana/.
   BAL.comparar(filas, inv, hoy) → qué no concuerda entre el balance y el Inventario (solo lee; no cambia nada en ninguna app).
   BAL.traer(paso) → pide el Excel a la extensión «Balance de Cenicaña» (extension-cenicana/), que solo está en el PC de él.
   BAL.lista / BAL.tabla → pantallas. El PDF lo dibuja informe.js (RIEINF.balance). riegos.js decide cuándo se usa cada cosa.
   Reglas (él, 31-dic): suertes de 1,5 a 10,5 meses según la edad del Inventario de hoy; las diferencias de área van todas, sin límite. */
window.BAL=(function(){
  var MES=365/12, MIN=1.5, MAX=10.5, BORDE=0.15, SINR=4; /* BORDE: Cenicaña cuenta cerca de 0,1 meses más; las que ya van saliendo no se alertan */
  var RENAME={'TCHM':'TCHM2','TCH anterior':'TCH ant.','Edad Cos. Ant.':'Edad Cos. Anterior','TCH Ant.':'TCH ant.','TCH ant':'TCH ant.'};
  function num(v){ if(typeof v==='number')return v; if(v==null)return NaN; var s=String(v).trim().replace(/^=/,'').replace(/\s/g,'').replace(/,/g,'.'); if(!/^[+-]?[0-9.]+([+-][0-9.]+)*$/.test(s))return NaN; return s.match(/[+-]?[0-9.]+/g).reduce(function(a,b){return a+Number(b);},0); }
  function same(a,b){ if(a===b)return true; if((a==null||a==='')&&(b==null||b===''))return true; if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<1e-9; return String(a).trim()===String(b).trim(); }
  function nl(l){ var s=String(l==null?'':l).trim(); return /^\d+$/.test(s)?String(parseInt(s,10)):s; }
  function nu(l){ return nl(l).toUpperCase(); }
  function corta(h){ return String(h||'').replace(/^\s*\d+\s+/,'').replace(/\s*\(.*\)\s*$/,'').trim(); }
  function nh(h){ return corta(h).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' '); }
  function kk(h,l){ return nh(h)+'|'+nl(l).toUpperCase(); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function n2(x){ return (Math.round(x*100+1e-6)/100).toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2}); }
  function n1(x){ return (Math.round(x*10+1e-6)/10).toLocaleString('es-CO',{minimumFractionDigits:1,maximumFractionDigits:1}); }
  function dmy(n){ var d=new Date(Date.UTC(1899,11,30)+Math.floor(n)*864e5); return ('0'+d.getUTCDate()).slice(-2)+'/'+('0'+(d.getUTCMonth()+1)).slice(-2)+'/'+d.getUTCFullYear(); }
  function pl(n,s,p){ return n===1?s:p; }

  /* Suertes del Inventario como las muestra esa app hoy: último OSA + correcciones vigentes + cosechas digitadas.
     Misma cuenta de inventario-app/inventario.js (build): si allá cambia la edad, cambiarla aquí. */
  function inventario(I,hoy){
    var cols=I.cols.map(function(h){return RENAME[h]||h;});
    return I.rows.map(function(r){
      var o={}, v={}; cols.forEach(function(h,i){ if(!(h in o))o[h]=r[i]; });
      var k=o['Hda']+'|'+nl(o['Lote']), ed=(I.edits||{})[k]||{}, co=(I.cosechas||{})[k];
      ['Sector','Area','Variedad','Numero Cortes','Fecha Ult. Cosecha','Fecha Siembra'].forEach(function(f){ v[f]=ed[f]&&same(ed[f].base,o[f])?ed[f].v:o[f]; });
      var fq=v['Fecha Ult. Cosecha'], cortes=num(v['Numero Cortes']), fe=fq; if(isNaN(cortes))cortes=0;
      if(co&&co.ti!=='I'){ if(typeof co.fecha==='number'&&(typeof fq!=='number'||co.fecha>fq))fe=co.fecha;
        var f1=co.partes&&co.partes[0]?co.partes[0].f:co.fecha, trae=typeof o['Fecha Ult. Cosecha']==='number'&&o['Fecha Ult. Cosecha']>=f1-5, corr=ed['Numero Cortes']&&same(ed['Numero Cortes'].base,o['Numero Cortes']);
        if(!trae&&!corr)cortes=(isNaN(num(o['Numero Cortes']))?0:num(o['Numero Cortes']))+1; }
      var renov=/^renovaci[oó]n$/i.test(String(v['Variedad']||'').trim());
      return {k:kk(o['Hda'],o['Lote']),hda:corta(o['Hda']),lote:nl(o['Lote']),sector:String(v['Sector']||'').trim(),area:num(v['Area']),variedad:String(v['Variedad']==null?'':v['Variedad']).trim(),cortes:cortes,
        fe:typeof fe==='number'?fe:null,siembra:typeof v['Fecha Siembra']==='number'?v['Fecha Siembra']:null,renov:renov,edad:renov?0:typeof fe==='number'?(hoy-fe)/MES:null};
    });
  }
  /* «CC 05-430/CC 01-1940» → lista de variedades. mal = trae un pedazo que no es una variedad completa («CC 0») o dice «Varias» */
  function vars(s){ var mal=false, l=[]; String(s||'').split(/\s*(?:\/|,|;|\n|\+|\sy\s)\s*/).forEach(function(p){ p=p.trim(); if(!p)return; if(!/\d{2}\s*-\s*\d{2,}/.test(p)){ mal=true; return; } p=p.replace(/\s*-\s*/,'-').replace(/\s+/g,' '); if(l.indexOf(p)<0)l.push(p); });
    return {l:l,c:l.map(function(p){return p.toUpperCase().replace(/[^A-Z0-9]/g,'');}).sort(),mal:mal||!l.length}; }
  function corteDe(e){ if(/plantilla/i.test(e||''))return 0; var m=/(\d+)/.exec(e||''); return m?+m[1]:null; }
  function ciclo(c){ return c===0?'Plantilla':'Soca '+c; }

  /* filas: [{hda,suerte,variedad,area,estado,edad,nriegos}] del balance */
  function comparar(filas,I,hoy){
    var inv=inventario(I,hoy), im={}, bm={}, R={faltan:[],renov:[],otros:[],sinr:[],borde:[],revisar:[],nada:[]};
    inv.forEach(function(x){im[x.k]=x;}); filas.forEach(function(b){bm[kk(b.hda,b.suerte)]=b;});
    inv.forEach(function(x){ if(bm[x.k]||x.renov||x.edad==null||x.edad<MIN||x.edad>MAX)return;
      if(x.edad>MAX-BORDE){ R.borde.push(x.lote); return; }
      R.faltan.push({s:nu(x.lote),hda:x.hda,sector:x.sector||x.hda,variedad:x.variedad,area:x.area||0,edad:x.edad,fecha:x.fe,tipo:x.cortes===0?'Siembra':'Cosecha'}); });
    R.faltan.sort(function(a,b){return a.hda.localeCompare(b.hda)||b.edad-a.edad||a.s.localeCompare(b.s,'es',{numeric:true});});
    Object.keys(bm).forEach(function(k){ var b=bm[k], x=im[k], eb=num(b.edad), ab=num(b.area), s=nu(b.suerte), ren=false;
      if(!x)R.nada.push(s);
      else{ var cb=corteDe(b.estado), vb=vars(b.variedad), vi=vars(x.variedad), dA=!isNaN(ab)&&x.area>0&&Math.round(Math.abs(ab-x.area)*100)>0, dE=!isNaN(eb)&&x.edad!=null&&Math.abs(eb-x.edad)>0.5;
        var otra=!vb.mal&&!vi.mal&&!vb.c.some(function(c){return vi.c.indexOf(c)>=0;}), vb_=vb.l.join(' / ')||String(b.variedad||''), vi_=vi.l.join(' / ')||x.variedad;
        ren=x.renov||(cb!=null&&x.cortes<cb&&(otra||x.cortes===0));
        if(ren){ var q=[];
          if(x.renov){ q.push('Retirarla del balance hasta que se siembre.'+(x.fe?' Última cosecha: '+dmy(x.fe)+'.':'')); if(dA)q.push('Al sembrarla, corregir el área: '+n2(x.area)+' ha y no '+n2(ab)+' ha.'); }
          else{ var fs=x.siembra||(x.cortes===0?x.fe:null); q.push('Registrar la renovación: '+(fs?'sembrada el '+dmy(fs)+' con ':'sembrada con ')+(vi.l.join(' y ')||x.variedad)+'.'); if(dA)q.push('Corregir también el área: '+n2(x.area)+' ha y no '+n2(ab)+' ha.'); }
          R.renov.push({s:s,hda:corta(b.hda),sector:x.sector,b1:b.estado||'',b2:vb_+(dE||x.renov?' · '+n1(eb)+' meses':''),i1:x.renov?'En renovación':ciclo(x.cortes),i2:x.renov?'Sin sembrar':vi_+(dE?' · '+n1(x.edad)+' meses':''),q:q,c:x.renov?1:x.cortes===0?0:2,nota:x.renov?'en renovación':ciclo(x.cortes).toLowerCase()}); }
        else{ var d=[], nt='';
          if(cb!=null&&cb!==x.cortes)d.push(['Corte',ciclo(cb),ciclo(x.cortes)]);
          if(dE)d.push(['Edad',n1(eb)+' meses',n1(x.edad)+' meses']);
          if(dA){ d.push(['Área',n2(ab)+' ha',n2(x.area)+' ha']); nt=incluye(b,s,ab-x.area,filas); }
          if(vi.mal&&/\d/.test(x.variedad))R.revisar.push(s+' («'+x.variedad+'»)');
          else if(!vi.mal&&!vb.mal&&vb.c.join()!==vi.c.join()){ var m=Math.max(vb.l.length,vi.l.length); for(var i=0;i<m;i++)d.push([i?'':'Variedad',vb.l[i]||'',vi.l[i]||'']); }
          if(d.length)R.otros.push({s:s,hda:corta(b.hda),sector:x.sector,d:d,nota:nt,da:dA?Math.abs(ab-x.area):0,o:dA?0:cb!==x.cortes?1:2}); } }
      if(!ren&&eb>=SINR&&num(b.nriegos)===0)R.sinr.push({s:s,hda:corta(b.hda),edad:eb,area:ab||0}); });
    R.renov.sort(function(a,b){return a.c-b.c||a.hda.localeCompare(b.hda)||a.s.localeCompare(b.s,'es',{numeric:true});});
    R.otros.sort(function(a,b){return a.o-b.o||b.da-a.da||a.hda.localeCompare(b.hda)||a.s.localeCompare(b.s,'es',{numeric:true});});
    R.sinr.sort(function(a,b){return a.hda.localeCompare(b.hda)||b.edad-a.edad||a.s.localeCompare(b.s,'es',{numeric:true});});
    R.osa=I.nombre||''; R.hoy=hoy; return R;
  }
  /* Área de más que casi iguala a la de su suerte hermana (325 y 325A): el balance parece sumarla dos veces */
  function incluye(b,s,de,filas){ if(de<0.5)return ''; var n=(/^\d+/.exec(s)||[''])[0], h=filas.filter(function(x){ var t=nu(x.suerte); return nh(x.hda)===nh(b.hda)&&t!==s&&(/^\d+/.exec(t)||[''])[0]===n&&Math.abs(num(x.area)-de)<=num(x.area)*0.05; })[0];
    return h?'Parece que todavía incluye la '+nu(h.suerte)+', que ya aparece aparte con '+n2(num(h.area))+' ha.':''; }

  /* ---------- pantallas ---------- */
  function grupos(l){ var g=[], m={}; l.forEach(function(x){ if(!m[x.hda])g.push(m[x.hda]={h:x.hda,l:[],a:0}); m[x.hda].l.push(x); m[x.hda].a+=x.area; }); return g; }
  function gr(t,d,l){ return '<div class="bh-g"><p><b>'+esc(t)+'</b><span>'+d+'</span></p><div>'+l.map(function(x){return '<span class="l"><b>'+esc(x[0])+'</b>'+(x[1]?' '+esc(x[1]):'')+'</span>';}).join('')+'</div></div>'; }
  function nS(n){ return n+pl(n,' suerte',' suertes'); }
  function lista(R){
    var h='', n=R.faltan.length, c=R.renov.length+R.otros.length, de=function(t){ return R.otros.filter(function(x){return x.d.some(function(d){return d[0]===t;});}).map(function(x){return [x.s];}); };
    h+='<h3>'+(n?nS(n)+pl(n,' no está',' no están')+' en el balance':'No falta ninguna suerte en el balance')+'</h3><p class="bh-s">'+(n?pl(n,'Tiene','Tienen')+' entre 1,5 y 10,5 meses en el Inventario de hoy.':'Están todas las de 1,5 a 10,5 meses del Inventario de hoy.')+'</p>';
    grupos(R.faltan).forEach(function(g){ h+=gr(g.h,nS(g.l.length)+' · '+n2(g.a)+' ha',g.l.map(function(x){return [x.s,n1(x.edad)+' meses'];})); });
    if(c){ h+='<h3 class="bh-sp">'+nS(c)+' con datos por corregir</h3><p class="bh-s">El balance tiene un dato distinto al del Inventario.</p>';
      if(R.renov.length)h+=gr('Renovadas sin actualizar',nS(R.renov.length),R.renov.map(function(x){return [x.s,x.nota];}));
      [['Área','Área'],['Corte','Número de corte'],['Edad','Edad'],['Variedad','Variedad']].forEach(function(t){ var l=de(t[0]); if(l.length)h+=gr(t[1],nS(l.length),l); }); }
    if(R.revisar.length)h+='<p class="bh-s" style="margin-top:12px!important"><b>Revisar en nuestro Inventario:</b> la variedad de la '+esc(R.revisar.join(', '))+' está incompleta. No va en el PDF.</p>';
    return h;
  }
  function sinr(R){ var n=R.sinr.length; return n?'<h3 class="bh-sp">'+nS(n)+' sin riegos registrados</h3><p class="bh-s">'+pl(n,'Tiene','Tienen')+' 4 meses o más y cero riegos en el balance. Van en el PDF.</p>':''; }
  /* haciendas: Riegos hoy contra balance nuevo */
  function haciendas(hoy,nuevo){ var m={}, a=[]; function p(l,c){ l.forEach(function(b){ var k=nh(b.hda); if(!m[k])a.push(m[k]={h:corta(b.hda),v:0,n:0,a:0}); m[k][c]++; if(c==='n')m[k].a+=num(b.area)||0; }); } p(hoy,'v'); p(nuevo,'n'); a.sort(function(x,y){return x.h.localeCompare(y.h);}); a.faltan=a.filter(function(x){return x.v&&!x.n;}); return a; }
  function tabla(H){ var t={v:0,n:0,a:0}; return '<table class="bh-tb"><thead><tr><th>Hacienda</th><th>Riegos<br>hoy</th><th>Balance<br>nuevo</th><th>Área<br>(ha)</th></tr></thead><tbody>'+H.map(function(x){ t.v+=x.v; t.n+=x.n; t.a+=x.a; return '<tr'+(x.n?'':' class="no"')+'><td>'+esc(x.h)+'</td><td>'+x.v+'</td><td>'+(x.n||'No viene')+'</td><td>'+(x.n?n2(x.a):'–')+'</td></tr>'; }).join('')+'</tbody><tfoot><tr><td>Total</td><td>'+t.v+'</td><td>'+t.n+'</td><td>'+n2(t.a)+'</td></tr></tfoot></table>'; }

  /* ---------- extensión de Chrome (solo en su PC) ---------- */
  function hay(){ return document.documentElement.hasAttribute('data-balance-cenicana'); }
  var actual=null;
  function parar(){ if(actual){ window.removeEventListener('message',actual); actual=null; window.postMessage({bh:'app',tipo:'cancelar'},location.origin); } }
  function traer(paso){ parar(); return new Promise(function(ok,ko){
    var reloj, mio; function fin(){ clearTimeout(reloj); if(actual===mio){ window.removeEventListener('message',mio); actual=null; } }
    function espera(){ clearTimeout(reloj); reloj=setTimeout(function(){ parar(); ko({c:'tiempo',m:'Cenicaña no respondió. Intente otra vez en unos minutos.'}); },150000); }
    mio=actual=function(e){ if(e.source!==window||e.origin!==location.origin||!e.data||e.data.bh!=='ext')return; var d=e.data;
      if(d.tipo==='paso'){ espera(); paso(d.n); } else if(d.tipo==='listo'){ fin(); ok(d); } else if(d.tipo==='error'){ fin(); ko({c:d.c,m:d.m}); } };
    window.addEventListener('message',mio); espera(); window.postMessage({bh:'app',tipo:'traer'},location.origin); }); }
  function bytes(b64){ var s=atob(b64), b=new Uint8Array(s.length); for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i); return b.buffer; }

  return {comparar:comparar,inventario:inventario,grupos:grupos,lista:lista,sinr:sinr,haciendas:haciendas,tabla:tabla,hay:hay,traer:traer,parar:parar,bytes:bytes,n1:n1,n2:n2,dmy:dmy};
})();
