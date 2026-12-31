/* Resumen APS · diseño aprobado por él el 25-dic-2026 (propuestas-aps/).
   Va después de aps.js y mapa.js y solo cambia cómo se ve. Mismo estilo de Inventario, Labores, el menú y la entrada:
   cielo claro con caña, franja azul con raya dorada, ícono verde y dorado solo para lo principal de cada pantalla.
   Los colores de días lucro salen de aps.js (verde → amarillo → rojo). No toca la imagen, el PDF ni el Excel. */
(function(){
var css=`
.aps,.aps-drawer,.aps-modal{--bg:#EEF1EC;--panel:#F8FAF6;--surface:#fff;--surface-2:#F2F5F0;--line:#D5DCD2;--ink:#15201A;--ink-2:#4A574E;--ink-3:#5F6B63;
  --brand:#17324D;--brand-ink:#fff;--brand-soft:#E3EAF2;--ok:#2F6E3D;--ok-bg:#DFEDDB;--warn:#6E4900;--warn-bg:#F8EACB;--bad:#B3372C;--bad-bg:#F8E1DD;
  --sol:#EBB03A;--sol-2:#F5C04F;--verde:#DFEDDB;--verde-t:#17603A;--borde:#8C988F;--pad:max(16px,calc((100% - 1240px)/2));color-scheme:light;font-size:16px;line-height:1.35}
.aps,.aps-drawer{padding-top:0}
.aps svg.ic,.aps-drawer svg.ic,.aps-modal svg.ic{flex:none}
.aps :is(button,select,input):focus-visible,.aps-drawer :is(button,select,input,textarea,summary):focus-visible,.aps-modal :is(button,select,input,textarea):focus-visible{outline:3px solid #17324D;outline-offset:1px;box-shadow:0 0 0 6px #F2B632}
.solo-cel{display:none!important}
.aps .co{display:none}
.aps-drawer .mu,.aps .mu{color:var(--ink-2);margin:0}

/* ---------- Encabezado ---------- */
.aps .aps-head{position:relative;z-index:6;flex:none;flex-wrap:nowrap;gap:16px;height:calc(104px + env(safe-area-inset-top,0px));padding:env(safe-area-inset-top,0px) var(--pad) 0;background:linear-gradient(#F7F9F5,#E3EAE4);color:var(--ink)}
.aps-logo{flex:none;width:58px;height:58px;border-radius:14px;background:var(--verde);color:var(--verde-t);border:2px solid var(--verde-t);display:grid;place-items:center}
.aps .aps-head h1{flex:0 1 auto;min-width:0;font:700 34px/1.05 var(--f-head);white-space:nowrap}
.aps .aps-head h1 small{font:400 16px/1.25 var(--f-body);opacity:1;color:var(--ink-2);margin-top:3px}
.aps .aps-head .d-pl{display:none;margin-left:auto;align-self:flex-end;flex:0 1 560px;min-width:0;pointer-events:none}
.aps .aps-est{flex:none;margin-left:auto;max-width:230px;text-align:right;line-height:1.25}.aps .aps-est small{display:block;font-size:14px;color:var(--ink-2)}
.aps .aps-red{display:inline-flex;align-items:center;gap:8px;font-weight:700;color:var(--verde-t)}
.aps .aps-red.mal{color:#6E4900;background:#F8EACB;border-radius:10px;padding:5px 10px;line-height:1.2;text-align:left}
.aps .aps-head .aps-btn{height:48px;min-height:0;border:1.5px solid #17324D;border-radius:12px;background:#fff;color:var(--ink);font-size:16px;flex:none}.aps .aps-head .aps-btn:hover{background:#E3EAF2}
.aps .aps-tabs{flex:none;gap:4px;padding:0 var(--pad);background:#17324D;border:0}
.aps .aps-tabs button{height:54px;min-height:0;padding:0 20px;border:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-radius:0;color:#D3DFEA;font-size:17px}
.aps .aps-tabs button:hover{color:#fff}.aps .aps-tabs button[aria-pressed="true"]{color:#fff;border-bottom-color:var(--sol)}
.aps .aps-tabs button:focus-visible{outline:3px solid #F2B632;outline-offset:-4px;box-shadow:none}
.aps .aps-tabs svg{display:none}
@media (min-width:761px) and (max-width:1119px){.aps .aps-head h1 small{white-space:normal}}
@media (min-width:1120px){.aps .aps-head .d-pl{display:block}.aps .aps-est{margin-left:0}}
.aps .aps-vista{justify-content:space-between;gap:10px 20px;padding:12px var(--pad);background:#E3EAF2;color:var(--ink);font-size:16px}

/* ---------- Botones y casillas ---------- */
.aps .aps-btn,.aps-drawer .aps-btn,.aps-modal .aps-btn{min-height:52px;padding:0 18px;border:1.5px solid #17324D;border-radius:12px;background:#fff;color:var(--ink);font:700 16px var(--f-body);gap:9px}
.aps .aps-btn:hover,.aps-drawer .aps-btn:hover,.aps-modal .aps-btn:hover{background:#E3EAF2}
.aps .aps-btn.pri,.aps-drawer .aps-btn.pri,.aps-modal .aps-btn.pri{background:#17324D;border-color:#17324D;color:#fff}.aps .aps-btn.pri:hover,.aps-drawer .aps-btn.pri:hover,.aps-modal .aps-btn.pri:hover{background:#2A5075}
.aps .aps-btn.oro,.aps-drawer .aps-btn.oro,.aps-modal .aps-row .aps-btn.pri{background:var(--sol);border-color:var(--sol);color:#15201A}.aps .aps-btn.oro:hover,.aps-drawer .aps-btn.oro:hover,.aps-modal .aps-row .aps-btn.pri:hover{background:var(--sol-2)}
.aps-drawer .aps-btn.bad,.aps-modal .aps-btn.bad{color:var(--bad);border-color:var(--bad)}
.aps-drawer .aps-btn.big,.aps-modal .aps-btn.big{min-height:56px;font-size:18px}
.aps .aps-bar{flex:none;gap:12px;padding:20px var(--pad) 0;background:none}
.aps .aps-search{flex:1 1 260px;gap:10px;min-height:52px;padding:0 14px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink-2)}
.aps .aps-search:focus-within{outline:3px solid #17324D;outline-offset:1px;box-shadow:0 0 0 6px #F2B632}.aps .aps-search input,.aps .aps-search input:focus-visible{height:46px;font-size:17px;outline:none;box-shadow:none}
.aps .aps-seg{border:0;border-radius:0;background:none;gap:8px;overflow:visible}
.aps .aps-seg button,.aps .aps-vhd .aps-seg button{height:50px;min-height:0;padding:0 18px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}
.aps .aps-seg button[aria-pressed="true"],.aps .aps-vhd .aps-seg button[aria-pressed="true"]{background:#17324D;border-color:#17324D;color:#fff}
.aps .aps-ban{width:100%;height:auto;justify-content:flex-start;text-align:left;padding:12px 18px;background:#F8EACB;border-color:#D9A93C}.aps .aps-ban:hover{background:#F5E1B3}.aps .aps-ban span,.aps .aps-ban small{font-weight:400;font-size:16px}
.aps .aps-warn.big{justify-content:space-between;margin:0;padding:14px 18px;border-radius:14px;color:#4F3500;font-size:16px;font-weight:400}.aps .aps-warn.big>span{flex:1 1 420px}

/* ---------- Cuerpo ---------- */
.aps .aps-main{grid-auto-rows:max-content;gap:22px;padding:22px var(--pad) 36px;grid-template-columns:minmax(0,1fr)}
.aps .aps-acc{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.aps .aps-acc:empty{display:none}
.aps .aps-act{margin-left:auto;text-align:right;color:var(--ink-2);max-width:460px}.aps .aps-act small{display:block;font-size:14px}
.aps .aps-kpis{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;border:0;border-radius:0;background:none;overflow:visible}
.aps .aps-kpi{display:block;border:1.5px solid var(--line);border-radius:14px;background:#fff;padding:13px 18px}
.aps .aps-kpi b{display:block;font-size:34px;line-height:1.05;margin-bottom:2px}.aps .aps-kpi span,.aps .aps-kpi small{display:block;font-size:15px;font-weight:400;line-height:1.25;color:var(--ink-2)}
.aps .aps-kpi.on{background:#17324D;border-color:#17324D;color:#fff}.aps .aps-kpi.on span,.aps .aps-kpi.on small{color:#D3DFEA}
.aps .aps-dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}.aps .aps-dos.a{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}.aps .aps-dos.s{align-items:start}.aps .aps-dos.una{grid-template-columns:minmax(0,1fr)}
.aps .aps-box{display:block;padding:20px 24px;border-radius:16px}
.aps .aps-box h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin:0 0 14px;font:700 26px/1.1 var(--f-head)}.aps .aps-box h2 small{margin:0;font:400 16px/1.3 var(--f-body);color:var(--ink-2)}
.aps .aps-box.ras{padding:0;overflow:hidden}.aps .aps-box.ras>h2{margin:0;padding:18px 22px 14px}.aps .aps-box.ras>.aps-empty{padding:4px 22px 24px;text-align:left}
.aps .aps-empty{font-size:17px;color:var(--ink-2);margin:0}
.aps .aps-note,.aps-modal .aps-note,.aps-drawer .aps-note{font-size:16px;color:var(--ink-2)}

/* ---------- Tablas ---------- */
.aps .aps-tw{border:0;border-radius:0;background:none}
.aps table{font-size:16px}
.aps th{position:static;background:#17324D;color:#fff;border:0;font-size:15px;line-height:1.15;padding:12px 10px;vertical-align:bottom;white-space:normal}
.aps thead{position:sticky;top:0;z-index:3}
.aps td{padding:9px 10px;border:0;border-top:1px solid var(--line);vertical-align:middle}
.aps td:first-child,.aps tr:first-child th:first-child{padding-left:22px}.aps td:last-child,.aps tr:first-child th:last-child{padding-right:22px}
.aps td small{display:block;font-size:14.5px;line-height:1.25;color:var(--ink-2)}
.aps tbody tr.ck:hover td{background:#F5F8F2}
.aps tr.tot td{background:#E3EAF2}
.aps .lo{display:block;padding:0;border:0;background:none;color:var(--ink);font:700 27px/1.05 var(--f-head);cursor:pointer;text-align:left}
.aps .gr th.ga{text-align:center;background:#2B4A6B;font-size:16px;padding:10px;border-left:2px solid #6D8BA8;border-right:2px solid #6D8BA8}.aps .gr th.gb{background:#2B4A6B;padding:4px 10px 12px}.aps .gr th.g1{border-left:2px solid #6D8BA8}.aps .gr th.gz{border-right:2px solid #6D8BA8}
.aps .gr tr:nth-child(2) th:first-child{padding-left:10px}.aps .gr tr:nth-child(2) th:last-child{padding-right:10px}
.aps .gr td.g1{border-left:2px solid #B9C9D8}.aps .gr td.gz{border-right:2px solid #B9C9D8}.aps .gr tbody tr{height:74px}
.aps .pro{table-layout:fixed}.aps .pro th:nth-child(1){width:250px}.aps .pro th:nth-child(2){width:100px}.aps .pro th:nth-child(4){width:160px}.aps .pro th:nth-child(5){width:150px}.aps .la{padding-left:40px;white-space:normal}
.aps .va{white-space:normal}.aps .man{color:var(--ink-3)}
@media (min-width:1001px){.aps .aps-box.ras.suel,.aps .aps-dos.s .aps-box.ras{overflow:visible}.aps .suel .aps-tw,.aps .aps-dos.s .aps-tw{overflow:visible}.aps .suel .aps-tw tr.tot td:first-child,.aps .aps-dos.s tr.tot td:first-child{border-bottom-left-radius:15px}.aps .suel tr.tot td:last-child,.aps .aps-dos.s tr.tot td:last-child{border-bottom-right-radius:15px}
  .aps .suel thead,.aps .aps-dos.s thead{top:-22px}}
.lu{min-width:52px;padding:5px 9px;border-radius:8px;font:700 17px/1.2 var(--f-body)}
.lbn.sur{font-weight:700;color:#96690F}.lbn.sip{font-weight:700;color:var(--ok)}.lbn em.av{display:inline-block;font-style:normal;background:var(--verde);color:var(--verde-t);border-radius:8px;padding:2px 8px;font-size:14.5px;white-space:nowrap}
.pa{display:inline-flex;flex:none;gap:2px;width:206px;height:20px}.pa i{flex:1;border-radius:2px;background:#E1E7DE}.pa i.on{background:#6E9A40;border-right:2px solid #C5D68A}
.lb1{display:flex;align-items:center;gap:14px}
.nota{display:flex;gap:6px;align-items:flex-start;margin-top:4px;font-size:15px;line-height:1.3;color:var(--ink-2)}.nota svg{margin-top:1px}.nota span{overflow-wrap:anywhere;white-space:pre-line}

/* ---------- Filas para tocar ---------- */
.aps .aps-li{display:flex;align-items:center;gap:12px;width:100%;padding:9px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left;cursor:pointer}.aps .aps-li:hover{background:#F5F8F2}
.aps .aps-li .lo{flex:none;width:78px;font-size:30px}.aps .aps-li .x{flex:1;min-width:0}.aps .aps-li small{display:block;font-size:15px;line-height:1.3;color:var(--ink-2)}

/* ---------- Gráficos ---------- */
.aps .aps-cv{gap:10px;align-items:end}.aps .aps-cv .cm{display:block;text-align:center;font-size:15px;color:var(--ink)}
.aps .aps-cv .bb{height:330px;flex-direction:column;justify-content:flex-end;align-items:center;gap:0;border:0}
.aps .aps-cv .bb b{font:700 19px/1.3 var(--f-head);min-height:0}.aps .aps-cv .bb.dos b{color:#3F6B1E}.aps .aps-cv .bb.dos b.van{color:#5B6760}
.aps .aps-cv .par{display:flex;align-items:flex-end;justify-content:center;gap:3px;width:100%;max-height:calc(100% - 26px);flex:none}
.aps .aps-cv .bb .par i{flex:1;width:auto;max-width:38px;border-radius:5px 5px 0 0}.aps .aps-cv i.act{background:repeating-linear-gradient(0deg,#6E9A40 0 26px,#DCE6AE 26px 30px)}.aps .aps-cv i.ant{background:#B9C2BA}
.aps .ley{gap:6px 16px;font-size:16px;color:var(--ink)}.aps h2 .ley{margin-left:auto;font-family:var(--f-body);font-weight:400;line-height:1.3}.aps .ley i{width:12px;height:12px;border-radius:50%}
.aps .aps-box>.ley{margin-top:12px}.aps .aps-box>.aps-note{margin-top:14px;font-size:15px}
.aps .aps-cmp>div{border:1px solid var(--line);border-radius:14px;background:#F7F9F5;padding:12px 16px}.aps .aps-cmp span,.aps .aps-cmp small{font-size:15px;color:var(--ink-2)}.aps .aps-cmp b{font-size:28px}.aps .aps-cmp .dn b{color:var(--bad)}
.aps .br{display:grid;grid-template-columns:minmax(0,210px) minmax(0,1fr) 92px;gap:14px;align-items:center;min-height:44px;padding:4px 0;border-top:1px solid var(--line)}
.aps .br small{display:block;font-size:15px;font-weight:400;color:var(--ink-2);line-height:1.3}.aps .br .v{text-align:right;font-variant-numeric:tabular-nums}
.aps .br .bb{min-width:0}.aps .br .b{display:flex;gap:2px;height:22px}.aps .br .b i{border-radius:4px;min-width:2px}
.aps .br .zz{display:flex;flex-wrap:wrap;gap:2px 18px;margin-top:6px;font-size:15px}.aps .br .zz>span{white-space:nowrap}.aps .br .zz i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}.aps .br:has(.zz){padding:9px 0}
.aps .br.s{margin:0 -12px;padding-left:12px;padding-right:12px;border-radius:8px;background:#E3EAF2}
.aps .aps-vhd .aps-seg{gap:8px}.aps .aps-var{gap:0}.aps .aps-var .vr{grid-template-columns:240px minmax(0,1fr) 180px;gap:14px;min-height:44px;font-size:16px;border-top:1px solid var(--line)}
.aps .aps-var .vn{font-weight:700}.aps .aps-var .vb{height:22px;border-radius:4px;background:none}.aps .aps-var .vb i{border-radius:4px;background:repeating-linear-gradient(90deg,#6E9A40 0 34px,#DCE6AE 34px 38px)}.aps .aps-var .sin .vb i{background:#B9C2BA}.aps .aps-var .vv em{min-width:56px;color:var(--ink-2)}
.aps .aps-tley li{font-size:16px}.aps .aps-tley .vn small{font-size:14.5px;color:var(--ink-2)}.aps .aps-tley em{color:var(--ink-2)}.aps .aps-torta .tlead{font-size:16px}
.aps .aps-addvar{min-height:44px;padding:0 12px;font-size:15px;font-weight:700;color:var(--ink);border-color:var(--borde);border-radius:10px}.aps .aps-addvar:hover{background:#E3EAF2}

/* ---------- Mapa, historial y años ---------- */
.aps .apsm{gap:18px}.aps .apsm .mw,.aps .apsm .mpan{border-radius:16px}.aps .apsm .mw:not(.full){height:calc(100vh - 300px)}
.aps .apsm .mseg{gap:8px}.aps .apsm .mseg button{min-height:50px;border:1.5px solid var(--borde);border-radius:12px;font-size:16px;padding:0 4px}.aps .apsm .mseg button[aria-pressed="true"]{background:#17324D;border-color:#17324D;color:#fff}
.aps .apsm .mley{font-size:16px}.aps .apsm .mley em,.aps .apsm .mley p,.aps #apsmnota{font-size:15px;color:var(--ink-2)}.aps .apsm .mpan{padding:18px 20px}
.aps .apsm .mcard{font-size:16px;border-radius:16px}.aps .apsm .mcard>b{font-size:30px;line-height:1.05}.aps .apsmctl button,.aps .apsm .mfiz button{border:1.5px solid #17324D}.aps .apsm .mfiz button{min-height:48px;font-size:16px}
.aps .aps-log,.aps-drawer .aps-log{gap:0;font-size:16px}.aps .aps-log div,.aps-drawer .aps-log div{border:0;border-top:1px solid var(--line);padding:10px 0}.aps .aps-log small,.aps-drawer .aps-log small{font-size:15px;color:var(--ink-2)}
.aps .aps-anio{border-radius:14px;padding:18px 20px;gap:12px}.aps .aps-anio h3{font-size:26px}.aps .aps-anio p,.aps .aps-anio .kp{font-size:15px;color:var(--ink-2)}.aps .aps-anio .kp{align-items:flex-start;gap:12px 28px}.aps .aps-anio .kp b{display:block;font:700 23px/1.2 var(--f-head)}

/* ---------- Ficha del lote ---------- */
.aps-velo{display:none;position:fixed;inset:0;z-index:69;background:rgba(23,50,77,.7)}.aps-drawer:not([hidden])+.aps-velo{display:block}
.aps-drawer{inset:0;margin:auto;width:min(1120px,calc(100% - 40px));height:fit-content;min-height:min(520px,calc(100% - 40px));max-height:min(800px,calc(100% - 40px));border-radius:20px;overflow:hidden;box-shadow:none;color:var(--ink);font-family:var(--f-body)}
.aps-drawer .aps-dh{flex:none;align-items:center;gap:18px;min-height:104px;padding:8px 28px;background:linear-gradient(#F7F9F5,#E3EAE4);border-bottom:6px solid #17324D;overflow:hidden}
.aps-drawer .aps-dh h2{min-width:0;font:700 44px/1 var(--f-head)}.aps-drawer .aps-dh h2 .lo1{font-size:.64em}.aps-drawer .aps-dh h2 small{font:400 16px/1.25 var(--f-body);color:var(--ink-2);margin-top:4px}
.aps-drawer .aps-dh .d-pm{align-self:flex-end;margin-bottom:-8px;flex:none}.aps-drawer .atras{display:none}
.aps-drawer .aps-db{min-height:0;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px;padding:24px 28px 30px}
.aps-drawer .c1,.aps-drawer .c2{display:grid;gap:18px;align-content:start;min-width:0}.aps-drawer .c2{gap:14px}
.aps-drawer .q4{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--line);border-radius:14px}.aps-drawer .q4>div{padding:12px 14px;border-left:1px solid var(--line)}.aps-drawer .q4>div:first-child{border-left:0}
.aps-drawer .q4 small{display:block;font-size:15px;color:var(--ink-2)}.aps-drawer .q4 b{display:block;font:700 32px/1.1 var(--f-head)}.aps-drawer .q4 b.f{font-size:24px;line-height:1.35}.aps-drawer .q4 .vv{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}
.aps-drawer h3{margin:2px 0 10px;font:700 28px/1.1 var(--f-head)}.aps-drawer h3.sur{color:#96690F}.aps-drawer .pa{display:flex;width:100%;height:26px}
.aps-f label,.aps-drawer .aps-f label{font-size:15px}.aps-f small,.aps-drawer .aps-f small{font-size:15px;color:var(--ink-2)}
.aps-drawer .aps-f :is(input,select,textarea),.aps-modal .aps-f :is(input,select,textarea){border:1.5px solid var(--borde);border-radius:12px;font-size:17px;background:#fff;color:var(--ink)}
.aps-drawer .aps-av{display:block;border-radius:12px;color:var(--verde-t)}.aps-drawer .aps-av .br1{display:block;height:12px;margin-top:8px;border-radius:6px;background:#fff;overflow:hidden}.aps-drawer .aps-av .br1 i{display:block;height:100%;background:#6E9A40}
.aps-pl{border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.aps-pl summary{display:flex;align-items:center;gap:14px;min-height:66px;cursor:pointer;list-style:none}.aps-pl summary::-webkit-details-marker{display:none}
.aps-pl summary>svg:first-child{color:var(--verde-t)}.aps-pl summary>span{flex:1}.aps-pl summary b{display:block;font-size:18px}.aps-pl summary small{font-size:15px;color:var(--ink-2)}.aps-pl summary>svg:last-child{transition:transform .15s}.aps-pl[open] summary>svg:last-child{transform:rotate(90deg)}
.aps-plb{display:grid;gap:14px;padding:4px 0 18px}
.aps-drawer .aps-log>b{margin-bottom:8px}.aps-drawer .aps-btn.quitar{min-height:44px;justify-self:start;padding:0;border:0;background:none;text-decoration:underline;text-underline-offset:4px}

/* ---------- Ventanas y avisos ---------- */
.aps-modal{background:rgba(23,50,77,.7);font-family:var(--f-body)}
.aps-modal .aps-mc{border-radius:20px;padding:24px;gap:14px}.aps-modal .aps-mc h2{font-size:28px;line-height:1.1}.aps-modal .aps-mc p{margin:0}
.aps-modal .aps-menu .aps-btn{justify-content:flex-start;text-align:left;font-size:17px}.aps-modal .aps-menu .aps-btn svg{color:var(--verde-t)}.aps-modal .aps-menu .aps-note{font-size:15px;margin:0 4px 6px}
.aps-modal .aps-row .aps-btn[data-n="cancelar"]:only-child{margin-left:auto}
.aps-modal .aps-info{border-radius:14px;font-size:16px}.aps-modal .aps-info dt{color:var(--ink-2)}
.aps-modal .aps-warn,.aps .aps-warn{color:#4F3500;border-radius:12px}
.aps-modal table{width:100%;border-spacing:0;font-size:16px}.aps-modal th{background:#17324D;color:#fff;text-align:left;padding:11px 12px;font-size:15px}.aps-modal td{padding:10px 12px;border-top:1px solid var(--line)}
.aps-modal .sug button{min-height:52px;border-color:var(--borde);border-radius:12px;font-size:16px}.aps-modal .sug button:hover{background:#E3EAF2}.aps-modal .sug button b{font:700 21px var(--f-head)}.aps-modal .sug button em{font-size:15px;color:var(--ink-2)}
.aps-toast{background:#17324D;color:#fff;padding:14px 20px}

/* ---------- Portátil ---------- */
@media (min-width:761px) and (max-height:820px){
  .aps .aps-head{height:72px}.aps-logo{width:48px;height:48px}.aps-logo svg{width:30px;height:30px}.aps .aps-head h1{font-size:28px}.aps .aps-head h1 small{font-size:15px;margin-top:1px}.aps .aps-head .d-pl{height:72px;width:auto}
  .aps .aps-tabs button{height:46px}.aps .aps-bar{padding-top:14px}.aps .aps-main{padding-top:16px;gap:16px}.aps .suel thead,.aps .aps-dos.s thead{top:-16px}.aps .aps-cv .bb{height:270px}.aps .apsm .mw:not(.full){height:calc(100vh - 235px)}
}
@media (min-width:761px) and (max-width:1000px){.aps .aps-dos,.aps .aps-dos.a{grid-template-columns:minmax(0,1fr)}.aps .aps-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.aps .pro .pa{width:110px}.aps .pro th:nth-child(1){width:190px}.aps .pro th:nth-child(4){width:120px}.aps .pro th:nth-child(5){width:100px}.aps .la{padding-left:20px}.aps .aps-tabs button{padding:0 12px}}

/* ---------- Celular ---------- */
@media (max-width:760px){
  .solo-cel{display:block!important}.solo-comp{display:none!important}
  .aps{--pad:16px}
  .aps .lg{display:none}.aps .co{display:inline}
  .aps .aps-head{flex-wrap:wrap;height:auto;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px}
  .aps-logo{width:46px;height:46px;border-radius:12px}.aps-logo svg{width:28px;height:28px}
  .aps .aps-head h1{flex:1 1 0;font-size:25px}.aps .aps-head h1 small{font-size:15px;margin-top:2px;white-space:normal}
  .aps .aps-head .salir,.aps .aps-est{display:none}.aps .aps-est:has(.mal){display:block;order:3;flex:1 1 100%;max-width:none;margin:0;text-align:left}.aps .aps-est:has(.mal) small{display:none}
  .aps .aps-head .mas{width:48px;padding:0}
  .aps .aps-tabs{position:fixed;left:0;right:0;bottom:0;z-index:20;gap:0;padding:0 2px env(safe-area-inset-bottom,0px);overflow:visible}
  .aps .aps-tabs button{flex:1 1 0;min-width:0;height:72px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:13px;border-bottom:0}.aps .aps-tabs button[aria-pressed="true"]{border-top-color:var(--sol)}.aps .aps-tabs svg{display:block}.aps .aps-tabs:has(button:nth-child(6)) button{font-size:11.5px;letter-spacing:-.1px}
  .aps .aps-bar{gap:10px;padding:14px 16px 10px;border-bottom:1px solid var(--line)}.aps .aps-bar .aps-btn{display:none}.aps .aps-bar .aps-seg{flex:1 1 100%}.aps .aps-bar .aps-seg button{flex:1}
  .aps .aps-main{gap:16px;padding:16px 16px calc(96px + env(safe-area-inset-bottom,0px))}
  .aps .aps-acc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.aps .aps-acc .oro,.aps .aps-act{grid-column:1/-1}.aps .aps-act{margin:0;text-align:left;max-width:none}.aps .aps-main:not(.t-resumen) .aps-acc{display:none}
  .aps .aps-kpis{grid-template-columns:1fr 1fr;gap:8px}.aps .aps-kpi{padding:10px 13px}.aps .aps-kpi b{font-size:28px}.aps .aps-kpi.on{grid-column:1/-1}.aps .aps-kpi.on b{font-size:36px}
  .aps .aps-dos,.aps .aps-dos.a{grid-template-columns:minmax(0,1fr);gap:16px}.aps .aps-dos.a .prim{order:-1}
  .aps .aps-box{padding:18px 16px}.aps .aps-box.ras>h2{padding:16px 16px 10px}
  .aps .aps-box.suel{border:0;border-radius:0;background:none;overflow:visible}.aps .aps-box.suel>h2{padding:2px 0 12px}.aps .aps-box.suel>.aps-empty{padding:0 0 8px}
  .aps .aps-cards.solo-cel{display:grid!important;gap:12px}
  .aps .aps-card{display:flex;flex-direction:column;gap:7px;padding:14px 14px 15px 15px;border:1px solid var(--line);border-left:9px solid;border-radius:16px;background:#fff}
  .aps .aps-card .t{width:100%;font-size:16px;font-weight:400}.aps .aps-card .t>b{font-size:20px}.aps .aps-card .m{font-size:15px}.aps .aps-card .lb1{gap:10px;font-size:17px;line-height:1.15}.aps .aps-card .pa{width:112px;height:17px;gap:1.5px}.aps .aps-card .pa i.on{border-right:0}.aps .aps-card .nota{margin:0}
  .aps .znl{padding:0 16px 16px}.aps .zn+.zn{margin-top:14px}.aps .zn p{display:flex;justify-content:space-between;gap:12px;margin:0;padding:7px 0;border-top:1px solid var(--line)}.aps .zn p.t{border:0;padding:0 0 4px}.aps .zn p.t b{font:700 23px var(--f-head)}.aps .zn p.e{padding:9px 0 3px}.aps .zn p.i{padding-left:16px}
  .aps .lis .aps-li{padding:11px 16px}.aps .lis .lo{width:66px}.aps .lis .de{text-align:right;white-space:nowrap}.aps .lis .fi>.aps-addvar{margin:0 16px 12px 94px}.aps .lis .fi>.aps-sinvar{display:none}
  .aps .aps-cv{gap:4px}.aps .aps-cv .bb{height:200px}.aps .aps-cv .bb b{font-size:15px}.aps .aps-cv .cm{font-size:14px}.aps .aps-cv .par{gap:1px}
  .aps .br{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:8px 0}.aps .br .bb{grid-column:1/-1;grid-row:2}.aps .br.s{margin:0 -8px;padding:8px}
  .aps h2 .ley{margin-left:0}
  .aps .aps-vhd .aps-seg{flex:1 1 100%}.aps .aps-vhd .aps-seg button{flex:1}.aps .aps-var .vr{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:8px 0}.aps .aps-var .vb{grid-column:1/-1;grid-row:2}
  .aps .aps-tley li{font-size:15px}
  .aps .apsm .mw:not(.full){height:52vh}.aps .apsm .mle{border-radius:16px;padding:16px}
  .aps-drawer{width:100%;height:100%;max-height:none;border-radius:0}
  .aps-drawer .aps-dh{min-height:0;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px}.aps-drawer .aps-dh h2{font-size:34px}.aps-drawer .aps-dh h2 small{font-size:15px}.aps-drawer .d-pm,.aps-drawer .cer{display:none}.aps-drawer .atras{display:inline-flex;width:48px;min-height:48px;padding:0;flex:none}
  .aps-drawer .aps-db{grid-template-columns:minmax(0,1fr);gap:22px;padding:18px 16px calc(28px + env(safe-area-inset-bottom,0px))}
  .aps-drawer .q4{grid-template-columns:1fr 1fr}.aps-drawer .q4>div:nth-child(3){grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}
  .aps-modal{padding:12px}.aps-modal .aps-mc{padding:20px 18px}.aps-modal .aps-menu>.solo-cel{display:grid!important;gap:8px}
  .aps-toast{bottom:calc(88px + env(safe-area-inset-bottom,0px));width:max-content}
}
@media (max-width:480px){.aps-drawer .aps-plb .aps-g2,.aps-modal .aps-g2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
/* ---------- Mapa (él, 26-dic-2026): mismo estilo de Análisis de suelos ---------- */
.aps .apsm{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}.aps .apsm .mcu{display:grid;grid-template-columns:minmax(0,1fr)}.aps .apsm .mseg{grid-template-columns:none}.aps .apsm .mfil{display:flex;flex-wrap:wrap;gap:12px 22px;align-items:flex-end}.aps .apsm .mfil b{display:block;font-size:15px}
.aps .apsm .mseg{display:flex;gap:8px;margin-top:5px}.aps .apsm .mseg button{min-height:52px;border-radius:12px;border:1.5px solid var(--borde);background:#fff;color:#15201A;font:700 17px var(--f-body);padding:0 20px;white-space:nowrap}.aps .apsm .mseg button[aria-pressed="true"]{background:#17324D;border-color:#17324D;color:#fff}
.aps .apsm .mcu{gap:16px 18px;align-items:start}.aps .apsm .mw:not(.full){height:min(80vh,860px);min-height:380px}.aps .apsm #apsmap .ms path{stroke:rgba(21,32,26,.45)}
.aps .apsm .apsmctl{top:auto;right:12px;bottom:12px;gap:7px}.aps .apsm .apsmctl button{width:48px;height:48px;border:1.5px solid #17324D;background:#fff}.aps .apsm .mw.full .apsmctl{right:max(12px,env(safe-area-inset-right,0px));bottom:max(12px,env(safe-area-inset-bottom,0px));grid-auto-flow:row}
.aps .apsm .mw .mfiz button{border:1.5px solid #17324D;min-height:48px;background:#fff}
.aps .apsm .nor{position:absolute;right:10px;top:9px;text-align:center;font:700 14px/1.1 var(--f-body);color:#15201A;pointer-events:none;background:rgba(247,248,244,.85);border-radius:8px;padding:3px 6px}.aps .apsm .nor i{display:block;margin:5px auto 0;width:0;border:6px solid transparent;border-top:0;border-bottom:13px solid #15201A}.aps .apsm .mw.full .nor{right:max(16px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px))}
.aps .apsm .mesc{border-width:0 0 4px;text-align:left;font-weight:400;font-size:14px;padding-bottom:3px;white-space:nowrap}
.aps .apsm .mcard{right:72px;bottom:12px;max-width:min(340px,calc(100% - 84px));font-size:16px}
.aps .apsm .mtip{margin:9px 0 0;font-size:15px;color:var(--ink-2)}.aps .apsm .mder{display:grid;gap:16px;min-width:0}.aps .apsm .mder p{margin:0}
.aps .apsm .mle{display:block;background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 20px}.aps .apsm .mle h3{margin:0;font:700 27px/1.1 var(--f-head)}.aps .apsm .mle .ms-s{margin:3px 0 10px;font-size:15px;color:var(--ink-2)}
.aps .apsm .mley{gap:0;font-size:16px}.aps .apsm .mley div{grid-template-columns:24px minmax(0,1fr) auto 44px;gap:10px;padding:10px 0;border-top:1px solid var(--line)}.aps .apsm .mley i{width:24px;height:24px;border-radius:7px;border:0}.aps .apsm .mley small{display:block;font-size:14px;color:var(--ink-2)}.aps .apsm .mley b{font:700 23px/1 var(--f-head);white-space:nowrap}.aps .apsm .mley em{font-size:16px;color:var(--ink);white-space:nowrap}
.aps .apsm .mimg{width:100%;min-height:52px;border:0;border-radius:12px;background:#E5B04E;color:#15201A;font:700 17px var(--f-body);display:flex;gap:10px;align-items:center;justify-content:center;cursor:pointer}.aps .apsm .mder .mdice{font-weight:700;font-size:16px;color:#17522E}.aps .apsm .mdice:empty{display:none}.aps .apsm .mder .mnota{font-size:15px;color:var(--ink-2)}
@media (min-width:900px){.aps .apsm .mcu{grid-template-columns:minmax(0,1fr) 360px}}
@media (max-width:899px){.aps .apsm .mfil{display:grid}.aps .apsm{gap:0}.aps .apsm .mseg{display:grid;grid-template-columns:repeat(3,1fr)}.aps .apsm .mseg button{padding:0 4px;font-size:16px}.aps .apsm .mw:not(.full){height:min(56vh,520px);margin-top:73px;overflow:visible}.aps .apsm .mw:not(.full) #apsmap{border-radius:16px}.aps .apsm .mw:not(.full) .mfiz{left:0;top:-58px}.aps .apsm .mw:not(.full) .apsmctl{right:0;top:-58px;bottom:auto}.aps .apsm .mw .mfiz button{padding:0 11px}.aps .apsm .mw:not(.full) .mcard{right:10px;bottom:10px;max-width:calc(100% - 20px)}.aps .apsm .mle{padding:16px 14px}}
.aps .apsm .mw.full,.aps .apsm .mw.full svg{border-radius:0}
@media (max-width:899px){.aps .apsm .mw:not(.full) .mfiz button{font-size:15px;padding:0 9px;gap:6px}.aps .apsm .mw .mcard{left:10px;right:10px;width:auto;max-width:none}.aps .apsm .mw.full .mcard{right:72px}}
@media (max-width:359px){.aps .apsm .mw:not(.full) .mfiz button svg{display:none}}
.aps .apsm .mley>div,.aps .apsm .mley>button{grid-template-columns:24px minmax(0,1fr) auto 44px;gap:10px;padding:10px 0;border-top:1px solid var(--line);font-size:16px;width:100%;color:inherit}.aps .apsm .mley section{padding-bottom:10px}.aps .apsm .mley section p{display:flex;justify-content:space-between;margin-top:3px}.aps .apsm .mley p.mt{border-top:1px solid var(--line);padding:10px 0 6px;color:var(--ink);font-weight:700}.aps .apsm .mley .tot{font-weight:700}.aps .apsm .mley .tot small{font-weight:400}
@media (prefers-reduced-motion:reduce){.aps *,.aps-drawer *{transition:none!important}}
`;
var e=document.createElement('style'); e.id='estilo-aps'; e.textContent=css; document.head.appendChild(e);
})();
