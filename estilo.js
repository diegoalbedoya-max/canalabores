/* Inventario y Técnicos por lote · diseño aprobado por él el 25-dic-2026 (propuestas-inventario/).
   Va después de inventario.js y tecnicos.js y solo cambia cómo se ve. Mismo estilo de Labores, el menú y la entrada:
   cielo claro con caña, franja azul con raya dorada, ícono verde, dorado solo para lo principal de cada pantalla,
   y rojo / amarillo / verde solo para Tardío / Normal / Ideal. No toca la imagen, el PDF ni el Excel. */
(function(){
var css=`
.inv,.tec{--bg:#EEF1EC;--panel:#F8FAF6;--surface:#fff;--surface-2:#F2F5F0;--line:#D5DCD2;--ink:#15201A;--ink-2:#4A574E;--ink-3:#5F6B63;
  --brand:#17324D;--brand-ink:#fff;--brand-soft:#E3EAF2;--ok:#2F6E3D;--ok-bg:#DFEDDB;--warn:#6E4900;--warn-bg:#F8EACB;--bad:#B3372C;--bad-bg:#F8E1DD;--na:#5F6B63;--na-bg:#E9EDE8;
  --sol:#EBB03A;--sol-2:#F5C04F;--verde:#DFEDDB;--verde-t:#17603A;--borde:#8C988F;--pad:max(16px,calc((100% - 1360px)/2));color-scheme:light;font-size:16px;line-height:1.35}
.inv svg.ic,.tec svg.ic{flex:none}
.inv button:focus-visible,.inv input:focus-visible,.inv select:focus-visible,.inv summary:focus-visible,.inv [tabindex]:focus-visible,.tec button:focus-visible,.tec input:focus-visible,.tec select:focus-visible{outline:3px solid #17324D;outline-offset:1px;box-shadow:0 0 0 6px #F2B632}
.inv .mu{color:var(--ink-3)}
.inv{padding-top:0}

/* ---------- Encabezado ---------- */
.inv .inv-head,.tec .tec-head{position:relative;top:auto;z-index:6;flex:none;display:flex;flex-wrap:nowrap;align-items:center;gap:16px;height:calc(104px + env(safe-area-inset-top,0px));padding:env(safe-area-inset-top,0px) var(--pad) 0;background:linear-gradient(#F7F9F5,#E3EAE4);color:var(--ink)}
.inv-logo{flex:none;width:58px;height:58px;border-radius:14px;background:var(--verde);color:var(--verde-t);border:2px solid var(--verde-t);display:grid;place-items:center}
.inv .inv-head h1,.tec .tec-head h1{flex:0 1 auto;min-width:0;font:700 34px/1.05 var(--f-head)}
.inv .inv-head h1 small,.tec .tec-head h1 small{display:block;margin:3px 0 0;font:400 16px/1.25 var(--f-body);opacity:1;color:var(--ink-2)}
.inv .co,.tec .co{display:none}
.inv-head .d-pl,.tec-head .d-pl{display:none;margin-left:auto;align-self:flex-end;flex:0 1 560px;min-width:0;pointer-events:none}
.inv .inv-red{display:inline-flex;align-items:center;gap:8px;flex:none;margin:0 0 0 auto;font-weight:700;color:var(--verde-t);white-space:nowrap}
.inv .inv-red.mal{white-space:normal;max-width:210px;line-height:1.2;color:#6E4900;background:#F8EACB;border-radius:12px;padding:8px 12px}
.inv .inv-head .inv-mas>.inv-btn,.tec .tec-head .tec-btn{height:48px;min-height:0;padding:0 16px;border:1.5px solid #17324D;border-radius:12px;background:#fff;color:var(--ink);font:700 16px var(--f-body);display:inline-flex;align-items:center;gap:8px}
.inv .inv-head .inv-mas>.inv-btn:hover,.tec .tec-head .tec-btn:hover{background:#E3EAF2}
.tec .tec-head .d-pl+.tec-btn{margin-left:auto}
.inv .inv-menu{background:#fff;color:var(--ink);border:1.5px solid #17324D;border-radius:14px;padding:6px;gap:0;min-width:280px}
.inv .inv-menu .inv-btn{border:0;border-radius:9px;min-height:50px;gap:12px;font-size:16px;color:var(--ink);background:none}
.inv .inv-menu .inv-btn:hover{background:#E3EAF2}.inv .inv-menu svg{color:var(--verde-t)}
.inv .inv-tabs,.tec .tec-tabs{flex:none;display:flex;gap:4px;margin:0;padding:0 var(--pad);background:#17324D;border:0}
.inv .inv-tabs button,.tec .tec-tabs button{height:54px;min-height:0;padding:0 20px;border:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-radius:0;background:none;color:#D3DFEA;font:700 17px var(--f-body)}
.inv .inv-tabs button:hover,.tec .tec-tabs button:hover{color:#fff}
.inv .inv-tabs button[aria-pressed="true"],.tec .tec-tabs button[aria-pressed="true"]{color:#fff;border-bottom-color:var(--sol)}
.inv .inv-tabs button:focus-visible,.tec .tec-tabs button:focus-visible{outline:3px solid #F2B632;outline-offset:-4px;box-shadow:none}
.inv .inv-tabs svg{display:none}
@media (min-width:1120px){.inv-head .d-pl,.tec-head .d-pl{display:block}.inv .d-pl~.inv-red,.tec .tec-head .d-pl+.tec-btn{margin-left:0}.inv-head:not(:has(.inv-red)) .d-pl{margin-left:auto}}

@media (max-width:1119px){.inv .inv-head h1,.tec .tec-head h1{flex:1 1 auto}.inv .inv-red{margin-left:0}}

/* ---------- Botones y casillas ---------- */
.inv .inv-btn.lt,.inv .inv-bar .inv-btn,.inv-semi-bar .inv-btn,.tec .tec-wrap .tec-btn,.tec-m .tec-btn{min-height:52px;padding:0 18px;border:1.5px solid #17324D;border-radius:12px;background:#fff;color:var(--ink);font:700 16px var(--f-body);display:inline-flex;align-items:center;justify-content:center;gap:9px}
.inv .inv-btn.lt:hover,.inv .inv-bar .inv-btn:hover,.inv-semi-bar .inv-btn:hover,.tec .tec-wrap .tec-btn:hover,.tec-m .tec-btn:hover{background:#E3EAF2}
.inv .inv-btn.lt.pri,.tec .tec-wrap .tec-btn.pri,.tec-m .tec-btn.pri{background:#17324D;border-color:#17324D;color:#fff}
.inv .inv-btn.lt.pri:hover,.tec .tec-wrap .tec-btn.pri:hover,.tec-m .tec-btn.pri:hover{background:#2A5075}
.inv .inv-mc .inv-btn.lt.pri,.inv .cose .inv-btn.lt.pri,.tec-m .tec-btn.pri{background:var(--sol);border-color:var(--sol);color:#15201A}
.inv .inv-mc .inv-btn.lt.pri:hover,.inv .cose .inv-btn.lt.pri:hover,.tec-m .tec-btn.pri:hover{background:var(--sol-2)}
.inv .inv-btn.lt.bad,.tec .tec-wrap .tec-btn.mal{color:var(--bad);border-color:var(--bad)}
.inv .inv-bar .inv-filbtn{background:#17324D;color:#fff}.inv .inv-bar .inv-filbtn:hover{background:#2A5075}
.inv-nfil{background:var(--sol);color:#15201A}
.inv .inv-semi.on{background:#E3EAF2;border-color:#17324D;color:var(--ink)}
.inv .inv-search,.tec .inv-search{flex:1 1 280px;position:relative;display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;background:#fff;border:1.5px solid var(--borde);border-radius:12px;color:var(--ink-2)}
.inv .inv-search:focus-within,.tec .inv-search:focus-within{outline:3px solid #17324D;outline-offset:1px;box-shadow:0 0 0 6px #F2B632}
.inv .inv-search input,.tec .inv-search input{flex:1;min-width:0;min-height:46px;height:46px;padding:0;border:0;background:none;outline:none!important;box-shadow:none!important;font:17px var(--f-body);color:var(--ink)}
.inv select,.inv .inv-edad input,.inv .inv-f input,.inv .inv-f select,.tec select,.tec-m input[type=text],.tec-m input[type=tel],#invSemV{height:52px;min-height:0;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink);font:17px var(--f-body);padding:0 12px}
.inv .inv-f select{width:100%}
.inv-seg,.inv .inv-seg.mov,.inv .inv-seg.vis{border:0;border-radius:0;background:none;gap:8px;overflow:visible}
.inv .inv-seg button,.prod-seg button{height:50px;min-height:0;padding:0 16px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink);font:700 16px var(--f-body)}
.inv .inv-seg button[aria-pressed="true"],.prod-seg button[aria-pressed="true"]{background:#17324D;border-color:#17324D;color:#fff}
.inv .inv-bar{flex:none;gap:12px;padding:18px var(--pad) 0;background:none;border:0}
.inv .inv-dl{gap:12px}
.inv .inv-filtros{gap:12px;margin-top:0;padding:16px;background:#fff;border:1px solid var(--line);border-radius:16px}
.inv-edad .lb{font-size:16px;color:var(--ink)}

/* ---------- Contadores ---------- */
.inv .inv-kpis{flex:none;display:flex;flex-wrap:nowrap;gap:12px;padding:16px var(--pad) 0;overflow:visible}
.inv .inv-kpi{flex:1 1 0;min-width:0;display:block;min-height:84px;padding:12px 16px;border:1.5px solid var(--line);border-radius:14px;background:#fff;white-space:normal}
.inv .inv-kpi:first-child{flex-grow:1.5}
.inv .inv-kpi:hover{border-color:#17324D}
.inv .inv-kpi b{display:block;margin-bottom:4px;font:700 32px/1 var(--f-head)}
.inv .inv-kpi span{display:block;font-size:15px;line-height:1.2;color:var(--ink-2)}
.inv .inv-kpi[aria-pressed="true"]{outline:0;background:#17324D;border-color:#17324D;color:#fff}.inv .inv-kpi[aria-pressed="true"] span{color:#D3DFEA}
.inv .inv-ley{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 20px;margin:0;padding:14px var(--pad) 12px;color:var(--ink-2);font-size:16px}
.inv .inv-main .inv-ley{padding:0}
.edl{display:flex;flex-wrap:wrap;align-items:center;gap:8px;color:var(--ink)}
.ed-c{display:inline-block;border-radius:8px;padding:5px 9px;font-weight:700;font-style:normal;white-space:nowrap;font-variant-numeric:tabular-nums;background:#E9EDE8;color:#3F4A43}
.ed-c.e1{background:#DFEDDB;color:#17603A}.ed-c.e2{background:#E9EFBF;color:#434F0C}.ed-c.e3{background:#F8E3AE;color:#5E3F00}.ed-c.e4{background:#E6CBA0;color:#553003}
.inv .pil{display:inline-block;border-radius:8px;padding:4px 10px;font-weight:700;white-space:nowrap}.pil.so{background:var(--verde);color:var(--verde-t)}.pil.pt{background:#E3EAF2;color:#17324D}
.inv .pc{border-radius:8px;padding:4px 9px;font-size:15px;line-height:1.3;border:1px solid transparent}
.inv .pc-r{background:#D6E6F7;color:#0C447C;border-color:#9DBFE2}.inv .pc-t{background:#D9F0E6;color:#085041;border-color:#9FD2BD}.inv .pc-o{background:#EEF1EC;color:#3F4A43;border-color:#C9D1CA}
.inv .tag{border-radius:7px;padding:2px 7px;font-size:13px;margin:0 4px 0 0}
.inv .t-cos{background:var(--verde);color:var(--verde-t)}.inv .t-ini{background:#E3EAF2;color:#17324D}.inv .t-ed{background:#FFF1CC;color:#6E4900}.inv .t-ren{background:#E9EDE8;color:#3F4A43}

/* ---------- Tablas ---------- */
.inv .inv-main{padding:0 var(--pad) 14px}
.inv .inv-tw,.inv .cos-tw,.inv .det-tw{border:1px solid var(--line);border-radius:16px;background:#fff;overflow:auto}
.inv .cos-tw{overflow-x:auto}
.inv table{font-size:15.5px;border-collapse:separate;border-spacing:0;width:100%}
.inv th,.inv .cos-t th,.inv .det-t th,.inv .inv-tw.mt th{position:static;background:#17324D;color:#fff;border:0;font-size:14.5px;line-height:1.15;padding:12px 7px;vertical-align:bottom;white-space:normal}
.inv thead{position:sticky;top:0;z-index:3;background:#17324D}
.inv td,.inv .cos-t td,.inv .det-t td,.inv .inv-tw.mt td{padding:9px 7px;border:0;border-top:1px solid var(--line);vertical-align:middle;white-space:nowrap}
.inv tbody tr:hover td,.inv .cos-t tbody tr:hover td{background:#F5F8F2}
.inv td.n,.inv th.n{text-align:right;font-variant-numeric:tabular-nums}.inv td.c,.inv th.c{text-align:center}.inv td.b{font-weight:700}
.inv td.va,.inv .inv-tw.mt td.va{white-space:normal;min-width:104px}
.inv td small{display:block;font-size:14px;color:var(--ink-2);line-height:1.25;font-weight:400}
.inv .lo{font:700 27px/1.05 var(--f-head)}
.inv .sticky1{left:0;background:#fff}.inv th.sticky1{position:sticky;top:0;z-index:4;background:#17324D}
.inv tr td:first-child,.inv tr:first-child th:first-child,.inv .inv-tw.mt td:first-child,.inv .inv-tw.mt th.sticky1{padding-left:18px}.inv td:last-child,.inv th:last-child{padding-right:14px}
.inv .inv-tw.mt th.sticky1{position:sticky;left:0;z-index:4}.inv .inv-tw.mt .sticky1{min-width:132px;max-width:none}.inv .inv-tw.mt td.sticky1 b.lo{display:inline-block;margin-right:7px;font-size:27px;font-weight:700}.inv .inv-tw.mt td.sticky1 .tag{display:inline-block;margin:0 4px 0 0;font-size:13px;padding:2px 7px;vertical-align:4px}
.inv .inv-tw.mt td.sticky1{white-space:nowrap}
.inv .inv-tw.mt th.ga{text-align:center;background:#2B4A6B;font-size:16px;padding:9px 7px;border-left:2px solid #6D8BA8;border-right:2px solid #6D8BA8}
.inv .inv-tw.mt th.gb{background:#2B4A6B;padding:4px 7px 10px}.inv .inv-tw.mt th.g1{border-left:2px solid #6D8BA8}.inv .inv-tw.mt th.gz{border-right:2px solid #6D8BA8}
.inv .inv-tw.mt td.ca{background:#F1F5F9}.inv .inv-tw.mt td.g1{border-left:2px solid #B9C9D8}.inv .inv-tw.mt td.gz{border-right:2px solid #B9C9D8}.inv td.tch{font-weight:700}
.inv .inv-tw.mt tbody tr:hover td.ca{background:#E6EDF4}
.inv td.ed,.inv .inv-tw.mt td.ed,.inv td small.ed{background:#FFF1CC;font-weight:700}.inv td.cs,.inv .inv-tw.mt td.cs{background:var(--verde);font-weight:700}
.inv td small.ed{display:inline-block;border-radius:5px;padding:0 5px;color:#6E4900}
.inv .inv-pie{margin:10px 2px 0;font-size:15px;color:var(--ink-2)}.inv-pie i{display:inline-block;width:14px;height:14px;border-radius:4px;margin:0 6px 0 0;vertical-align:-2px;border:1px solid #C9D1CA}.inv-pie .m-ed{background:#FFF1CC}.inv-pie .m-cs{background:var(--verde);margin-left:14px}.inv-pie span{margin-left:14px}
.inv .cos-t tfoot td,.inv .det-t tfoot td{background:#E3EAF2;border-top:0;font-size:16px}
.inv .cos-t .cos-ck{width:52px;padding:0 0 0 16px;vertical-align:middle}.inv .cos-ck input,.inv .cos-tod input{width:24px;height:24px;margin:0;accent-color:#17324D;pointer-events:none;vertical-align:middle}
.inv .cos-t th.cos-ck input{accent-color:#EBB03A}
.inv .neg{color:var(--bad)}.inv .pos{color:var(--ok)}
.inv .inv-empty{background:#fff;border:1px solid var(--line);border-radius:16px;font-size:17px;color:var(--ink-2)}
.sem-mz{background:#E3EAF2;color:#17324D;font-size:13px;border-radius:7px}
.inv .inv-semi-bar{margin:14px var(--pad) 0;padding:14px 18px;background:#E3EAF2;border:0;border-radius:14px;color:var(--ink)}.inv-semi-bar>span{font-size:17px}.inv-semi-bar small{font-size:15px;color:var(--ink-2)}
.sem-chip{min-height:46px;border:1.5px solid var(--borde);border-radius:12px;font-size:16px;font-weight:700}.sem-chip b{color:var(--verde-t)}.sem-chip:hover{background:#E3EAF2}

/* ---------- Tarjetas ---------- */
.inv .inv-card,.inv .inv-card.nv{border:1px solid var(--line);border-radius:16px;background:#fff;padding:14px 16px;gap:7px;align-content:start}
.inv .inv-card:hover{border-color:#17324D}
.inv .inv-card .t,.inv .inv-card.nv .t{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;font-weight:400;font-size:16px}
.inv .inv-card .lo{display:block;font-size:34px}.inv .inv-card .t small{display:block;font-size:15px;color:var(--ink-2)}
.inv .inv-card .de{text-align:right;flex:none}.inv .ha{display:block;font:700 23px/1.4 var(--f-head)}
.inv .inv-card .sub{font-size:16px;color:var(--ink)}.inv .inv-card .cz{padding:7px 10px;border-radius:9px;background:var(--verde)}
.inv .inv-card .an{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;margin-top:5px;padding-top:10px;border-top:1px solid var(--line)}
.inv .inv-card .an .ant{grid-column:1/-1}.inv .inv-card .an small{display:block;font-size:14px;color:var(--ink-2)}.inv .inv-card .an span>b{font-size:19px}
.inv .spk-n{display:none}.spk polyline{stroke:#6E9A40;stroke-width:2}.spk circle,.spk.up circle,.spk.down circle{fill:#17324D}.inv td .spk-n{display:inline}
.cos-cs{display:grid;gap:12px}.inv .cos-c .t .cr{flex:1;min-width:0}.inv .cos-c .cos-ck{padding:4px 6px 12px 0}.inv .cos-c .de small{font-size:15px}
.cos-tod{display:flex;align-items:center;gap:12px;min-height:44px;font-weight:700}
.cos-to{display:grid;gap:3px;padding:16px;border-radius:16px;background:#E3EAF2;font-size:17px}.cos-to .ha{font-size:28px;line-height:1.15}

/* ---------- Resumen y gráficos ---------- */
.inv.v-resumen .inv-main{gap:22px;padding-top:18px}
.inv .inv-panel{border-radius:16px;padding:20px 24px;gap:6px;align-content:start}
.inv .inv-panel h2,.inv .inv-panel .gr-h{font:700 26px/1.1 var(--f-head)}.inv .inv-panel h2 small{font-size:16px;color:var(--ink-2)}
.inv .gr-kp{padding:0}
.inv .gr-kpis{grid-template-columns:repeat(auto-fit,minmax(190px,1fr));border:0;border-radius:15px;gap:1px;background:#fff}
.inv .gr-kpi{padding:16px 20px;box-shadow:0 0 0 1px var(--line)}.inv .gr-kpi span,.inv .gr-kpi small{font-size:15px;font-weight:400;color:var(--ink-2)}.inv .gr-kpi b{font-size:32px;line-height:1.15}
.inv .gr-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;align-items:start}.inv .gr-2 .gr:first-child{grid-column:1/-1}
.inv .gr-find{font-size:16px;margin-bottom:8px}
.inv .vr-bars{display:block}
.inv .vr-row{display:grid;grid-template-columns:150px minmax(0,1fr) 104px;gap:14px;align-items:center;padding:9px 0;border-top:1px solid var(--line);cursor:pointer}
.inv .vr-row:hover,.inv .vr-row[data-vrdet]:hover>*{background:none}.inv .vr-row:hover{background:#F5F8F2}
.inv .vr-lb b{font-size:16px;white-space:normal;color:var(--ink)!important}.inv .vr-lb small,.inv .vr-vl small{font-size:14px;color:var(--ink-2)}.inv .vr-vl b{font-size:16px}
.inv .vr-tr{height:26px;margin:0;border-radius:6px;background:#E1E7DE}
.inv .vr-row .vr-tr i{border-radius:6px;background:repeating-linear-gradient(90deg,#A9BF8C 0 34px,#EEF3D6 34px 38px)}.inv .vr-row.top .vr-tr i{background:repeating-linear-gradient(90deg,#6E9A40 0 34px,#DCE6AE 34px 38px)}
.inv .vr-row.ren .vr-tr i{background:repeating-linear-gradient(135deg,#F2F5F0 0 5px,#8C988F 5px 7px)}
.inv .vr-mas{min-height:44px;margin:4px 0 0;padding:0 4px;border:0;background:none;color:var(--ink);font-size:16px;text-align:left;text-decoration:underline;text-underline-offset:4px}
.inv .det-volver{justify-self:start;margin:0 0 12px}

/* ---------- Ficha del lote ---------- */
.inv .inv-velo{background:rgba(23,50,77,.7)}
.inv .inv-drawer{inset:0;margin:auto;width:min(1180px,calc(100% - 40px));height:calc(100% - 40px);border-radius:20px;overflow:hidden;box-shadow:none}
.inv .inv-dh{position:relative;flex:none;flex-wrap:nowrap;align-items:center;gap:18px;min-height:104px;padding:8px 28px;background:linear-gradient(#F7F9F5,#E3EAE4);border-bottom:8px solid #17324D;overflow:hidden}
.inv .inv-dh h2{flex:1;min-width:0;position:relative;z-index:1;font:700 42px/1 var(--f-head)}.inv .inv-dh h2 small{font:16px/1.25 var(--f-body);color:var(--ink-2);margin-top:3px}
.inv .inv-dh .inv-back{flex:none;min-height:48px;position:relative;z-index:1;padding:0 16px 0 10px}
.inv .inv-x{flex:none;width:48px;height:48px;display:grid;place-items:center;border:1.5px solid #17324D;border-radius:12px;background:#fff;position:relative;z-index:1}.inv .inv-x:hover{background:#E3EAF2}
.inv .inv-dh .d-pm{position:absolute;right:96px;bottom:0}
.inv .inv-db{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:32px;padding:24px 28px 30px}
.inv-c1,.inv-c2{display:grid;gap:16px;align-content:start;min-width:0}
.inv-chs{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.inv .inv-chs .tag{font-size:16px;padding:4px 10px;border-radius:8px;margin:0}
.inv-res1{margin:0;font-size:16px;line-height:1.7}
.inv .inv-back2{display:none}
.inv .inv-box{padding:18px 20px;border-radius:16px;background:#F7F9F5;gap:14px}
.inv .inv-box h3,.inv .prod h3{margin:0;font:700 26px/1.1 var(--f-head)}
.inv .inv-f label{font-size:15px}.inv .inv-g2{gap:14px;align-items:end}.inv .cos-g{grid-template-columns:1fr 1fr}
.inv .inv-chk{font-size:16px;min-height:0}.inv .hint{font-size:15px!important;color:var(--ink-2)!important}
.inv .cos-st b,.inv .cos-ti label b{display:inline-block;min-width:26px;text-align:center;border-radius:8px;padding:2px 8px;margin-right:4px;background:var(--verde);color:var(--verde-t)}
.inv .cos-ti{border-color:var(--borde);border-radius:12px;background:#fff}
.inv .inv-res{gap:0;border:1px solid var(--line);border-radius:14px;background:#fff;overflow:hidden}.inv .inv-res div{border:0;border-left:1px solid var(--line);border-radius:0;padding:10px 6px}.inv .inv-res div:first-child{border-left:0}.inv .inv-res b{font-size:24px}.inv .inv-res span{font-size:14px;color:var(--ink-2)}
.inv .inv-ro{background:#E3EAF2;color:#17324D;font-size:16px;border-radius:12px}
.inv-pl{border-top:1px solid var(--line)}.inv-c2>.inv-pl{margin-top:-16px}.inv-c2>.inv-box+.inv-pl{margin-top:0}
.inv-pl summary{display:flex;align-items:center;gap:14px;min-height:64px;cursor:pointer;list-style:none}.inv-pl summary::-webkit-details-marker{display:none}
.inv-pl summary>svg:first-child{color:var(--verde-t)}.inv-pl summary>span{flex:1;min-width:0}.inv-pl summary b{display:block;font-size:18px}.inv-pl summary small{display:block;font-size:15px;color:var(--ink-2)}
.inv-pl summary>svg:last-child{transition:transform .15s}.inv-pl[open] summary>svg:last-child{transform:rotate(90deg)}.inv-pl summary:hover b{text-decoration:underline;text-underline-offset:4px}
.inv-plb{display:grid;gap:14px;padding:4px 0 18px}
.inv .inv-ed .osa{font-size:14px;color:var(--ink-2)}.inv .inv-all{font-size:15px;gap:6px 14px}.inv .inv-all dt{color:var(--ink-2)}.inv .inv-log{font-size:15px}
.inv .prod{display:grid;gap:14px}.inv .prod-h{display:block}.inv .prod-src{display:block;margin-top:3px;font-size:15px;color:var(--ink-2)}.inv .prod-frase{font-size:16px}
.inv .prod-kpis{grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:1px solid var(--line);border-radius:14px}.inv .prod-kpis div{border:0;border-left:1px solid var(--line);border-radius:0;background:none;padding:12px 14px;align-content:start}.inv .prod-kpis div:first-child{border-left:0}
.inv .prod-kpis b{font-size:30px}.inv .prod-kpis b small{font-size:16px;color:var(--ink)}.inv .prod-kpis span,.inv .prod-kpis small{font-size:14px;color:var(--ink-2)}
.inv .prod-seg{border:0;border-radius:0;background:none;gap:8px;overflow:visible}
.inv .prod-ch{border:0;border-radius:0}.prod-ch .ax{font-size:13px;fill:#4A574E}.prod-ch .cn{font-size:13px}.prod-ch .axs{fill:#15201A}
.prod-ch .bar{fill:#B9C2BA;opacity:1}.prod-ch .bar.act{fill:#6E9A40;opacity:1}.prod-ch .bar.nuevo{fill:#EBB03A;opacity:1}.prod-ch .bar.sel{fill:#17324D;stroke:none}
.prod-ch .bg:hover .bar{filter:brightness(1.08)}.prod-ch .bg:focus-visible{outline:3px solid #F2B632}
.prod-ch .bv{font:700 13px var(--f-body);fill:#15201A;stroke:#fff;stroke-width:4px;pointer-events:none}.prod-ch .bv.en{stroke:#B9C2BA}.prod-ch .bv.en.act{stroke:#6E9A40}.prod-ch .bv.en.nuevo{stroke:#EBB03A}.prod-ch .bv.en.sel{fill:#fff;stroke:#17324D}
.prod-ch .avg{stroke:#B87A00;stroke-width:2.5}.prod-ch .avgp{fill:#B87A00}.prod-ch .ppto{stroke:#B3372C;stroke-width:2;stroke-dasharray:7 5}.prod-ch .ren{stroke:#4A574E;stroke-dasharray:4 4}.prod-ch .ren-t{font-size:12px;fill:#4A574E;paint-order:stroke;stroke:#fff;stroke-width:4px}
.inv .prod-leg{gap:6px 16px;font-size:15px;color:var(--ink)}.lg-sel{background:#17324D}.lg-act{background:#6E9A40}.lg-old{background:#B9C2BA;opacity:1}.lg-avg{background:#B87A00}.lg-new{background:#EBB03A}
.inv .prod-det{background:#F7F9F5;border-radius:14px;padding:14px 16px}.inv .prod-det p,.inv .prod-dg small{font-size:14px;color:var(--ink-2)}.inv .prod-dg span{font-size:24px}
.inv .prod-tab summary{min-height:44px;display:flex;align-items:center;font-size:16px;text-decoration:underline;text-underline-offset:4px}.inv .prod-tab th,.inv .prod-tab td{padding:9px 12px}

/* ---------- Ventanas y avisos ---------- */
.inv .inv-modal,.tec-m{background:rgba(23,50,77,.7)}
.inv .inv-mc,.tec-m>div{border-radius:20px;padding:24px;font-size:16px}.inv .inv-mc h2,.tec-m h2{font-size:28px;line-height:1.1}
.inv .inv-mc .inv-row{margin-top:4px}
.inv .inv-toast,.tec-toast{background:#17324D;color:#fff;border-radius:12px;padding:14px 20px;font-weight:700}
.inv .cos-ini{background:#fff}.cos-ini button{min-height:52px}.cos-ini button:hover b:first-child{text-decoration:underline}.cos-ini .f{color:#6E4900}.inv .cos-ini p{font-size:16px}

/* ---------- Técnicos por lote ---------- */
.tec{padding-bottom:40px}
.tec .tec-wrap{max-width:none;margin:0;padding:22px var(--pad)}
.tec .tec-res{grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:0 0 18px}
.tec .tec-k{border:1.5px solid var(--line);border-radius:14px;padding:12px 16px}.tec .tec-k:hover{border-color:#17324D}
.tec .tec-k b{font-size:21px;line-height:1.1}.tec .tec-k span{font-size:15px;color:var(--ink-2)}
.tec .tec-k[aria-pressed=true]{background:#17324D;border-color:#17324D;color:#fff;box-shadow:none}.tec .tec-k[aria-pressed=true] span{color:#D3DFEA}
.tec .tec-fil{gap:12px;margin-bottom:18px}.tec .tec-fil select{flex:0 1 260px}
.tec #tecBulk{position:sticky;top:0;z-index:3}
.tec .tec-bulk{position:static;gap:12px;margin-bottom:18px;padding:14px 18px;background:#E3EAF2;border:0;border-radius:14px}
.tec .tec-bulk span{font-weight:400;flex:1 1 240px}.tec .tec-bulk span b{display:block;font:700 22px/1.15 var(--f-head)}.tec .tec-bulk select{flex:0 1 240px;font-weight:700}
.tec .tec-list{border-radius:16px}
.tec .tec-grp{padding:16px 20px;background:none;font-size:24px}.tec .tec-grp small{font:400 16px var(--f-body)}
.tec .tec-gl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,520px),1fr))}
.tec .tec-row,.tec .tec-row.sel{grid-template-columns:28px 80px minmax(0,1fr) minmax(170px,220px);gap:14px;padding:11px 20px;border-top:1px solid var(--line);box-shadow:-1px 0 0 var(--line)}
.tec .tec-row b{font-size:28px;line-height:1.05}.tec .tec-row small{font-size:15px;color:var(--ink-2)}.tec .tec-row input[type=checkbox]{width:24px;height:24px;margin:0;accent-color:#17324D}
.tec .tec-row select{height:48px;font-size:16px;font-weight:700;padding:0 10px}
.tec .tec-note,.tec .tec-log{font-size:16px;color:var(--ink-2)}
.tec .tec-p{border-radius:16px;padding:16px 20px;margin-bottom:12px}.tec .tec-p b{font-size:24px}.tec .tec-p small{font-size:16px;color:var(--ink-2)}.tec .tec-p .tec-acc{gap:8px}.tec-us{font-size:15px;border-radius:8px;padding:4px 10px}
.tec-m{--surface:#fff}.tec-clave{background:#E3EAF2}

/* ---------- Portátil: menos alto arriba para que quepan más suertes ---------- */
@media (min-width:761px) and (max-height:820px){
  .inv .inv-head,.tec .tec-head{height:72px}.inv-logo{width:48px;height:48px}.inv-logo svg{width:30px;height:30px}.inv .inv-head h1,.tec .tec-head h1{font-size:28px}.inv .inv-head h1 small,.tec .tec-head h1 small{font-size:15px;margin-top:1px}
  .inv-head .d-pl,.tec-head .d-pl{height:72px;width:auto}.inv .inv-tabs button,.tec .tec-tabs button{height:46px}
  .inv .inv-bar{padding-top:12px}.inv .inv-kpis{padding-top:10px}.inv .inv-kpi{min-height:0;display:flex;align-items:center;gap:9px;padding:6px 12px}.inv .inv-kpi b{margin:0;font-size:25px}.inv .inv-kpi span{font-size:14px}
  .inv .inv-ley{padding-top:9px;padding-bottom:8px}.inv .inv-pie{margin-top:7px}
  .inv .inv-tw.mt td{padding-top:6px;padding-bottom:6px}
}
@media (min-width:761px) and (max-width:1180px){.inv .inv-dl .lg{display:none}.inv .inv-dl .mi{display:inline-block}.inv .inv-dl .mi::first-letter{text-transform:uppercase}.inv .inv-head h1 .lg:last-child{display:none}.inv .inv-kpi span{font-size:14px}}
@media (min-width:761px) and (max-width:1000px){.inv .inv-db{grid-template-columns:minmax(0,1fr)}.inv .gr-2{grid-template-columns:minmax(0,1fr)}}

/* ---------- Celular ---------- */
@media (max-width:760px){
  .inv,.tec{--pad:16px}
  .inv .lg,.tec .lg{display:none}.inv .co{display:inline}.inv .inv-dl .mi{display:inline-block}.inv .inv-dl .mi::first-letter{text-transform:uppercase}
  .inv,.inv.m-tabla:not(.v-resumen){padding-bottom:calc(78px + env(safe-area-inset-bottom,0px))}
  .inv .inv-head,.tec .tec-head{flex-wrap:wrap;height:auto;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px;align-items:center;border-bottom:1px solid var(--line)}
  .inv-logo{width:46px;height:46px;border-radius:12px}.inv-logo svg{width:28px;height:28px}
  .inv .inv-head h1,.tec .tec-head h1{flex:1 1 0;font-size:25px}.inv .inv-head h1 small,.tec .tec-head h1 small{font-size:15px;margin-top:2px}
  .inv .inv-head .inv-mas{order:2}.inv .inv-head .inv-mas>.inv-btn,.tec .tec-head .tec-btn{width:48px;padding:0;justify-content:center}.inv .inv-head .inv-mas>.inv-btn .lbl,.tec .tec-head .lbl{display:none}
  .inv .inv-menu .inv-btn{justify-content:flex-start;padding:0 12px}
  .inv .inv-red{display:none}.inv .inv-red.mal{order:3;display:flex;flex:1 1 100%;max-width:none;margin:0}
  .inv .inv-tabs{position:fixed;left:0;right:0;bottom:0;z-index:20;gap:0;padding:0 6px env(safe-area-inset-bottom,0px)}
  .inv .inv-tabs button{flex:1 1 0;height:72px;padding:0 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:15px;border-bottom:0}
  .inv .inv-tabs button[aria-pressed="true"]{border-top-color:var(--sol)}.inv .inv-tabs svg{display:block}
  .tec .tec-tabs{padding:0 16px}.tec .tec-tabs button{flex:1}
  .inv .inv-bar{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px;padding:16px 16px 0}.inv .inv-bar>*{grid-column:1/-1;min-width:0}.inv .inv-bar>.inv-search{grid-column:span 7}.inv .inv-bar>.inv-filbtn{grid-column:span 5}.inv .inv-bar>.inv-semi{grid-column:span 5}.inv .inv-bar>.inv-semi+.inv-dl{grid-column:span 7}.inv .inv-bar .inv-search{padding:0 10px;gap:8px}.inv .inv-bar .inv-filbtn{padding:0 14px}
  .inv .inv-bar .inv-semi{padding:0 6px;gap:5px}.inv .inv-bar .inv-dl{gap:8px}.inv .inv-bar .inv-dl .inv-btn{padding:0 6px;gap:5px}
  .inv .inv-edad{flex:1 1 100%}.inv .inv-edad input{flex:1;min-width:0;width:auto}.inv .inv-edad .lb{flex:0 0 auto}
  .inv .inv-filtros .inv-seg{flex:1 1 100%}.inv .inv-filtros .inv-seg button{flex:1;padding:0 6px}.inv .inv-filtros>select{flex:1 1 100%}.inv.m-tabla .inv-filtros{max-height:44vh}
  .inv .inv-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:14px 16px 0}.inv .inv-kpi{min-height:0;padding:10px 12px}.inv .inv-kpi b{font-size:27px;margin-bottom:2px}
  .inv .inv-kpi:first-child{grid-column:1/-1;display:flex;align-items:baseline;gap:10px}
  .inv .inv-ley{padding:12px 16px}.inv .edl{display:none}
  .inv .inv-main{padding:0 16px 16px}.inv .inv-cards{gap:12px}.inv .inv-pie{display:none}
  .inv .inv-semi-bar{margin:12px 16px 0}.inv .inv-semi-bar .inv-btn{flex:1 1 40%;padding:0 8px}
  /* tabla en el celular: el encabezado de arriba se achica para dejarle espacio */
  .inv.m-tabla:not(.v-resumen) .inv-kpis{display:flex;flex-wrap:nowrap;overflow-x:auto}.inv.m-tabla:not(.v-resumen) .inv-kpi{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:6px 12px;white-space:nowrap}.inv.m-tabla:not(.v-resumen) .inv-kpi b{font-size:22px;margin:0}
  .inv.m-tabla table{font-size:15px}.inv.m-tabla .inv-tw.mt th{font-size:14px;padding:9px 7px}.inv.m-tabla .inv-tw.mt .sticky1{min-width:104px;max-width:128px;white-space:normal;box-shadow:2px 0 4px rgba(0,0,0,.08)}.inv.m-tabla .inv-tw.mt td.sticky1 b.lo{font-size:24px}.inv.m-tabla .inv-tw.mt td:first-child,.inv.m-tabla .inv-tw.mt th.sticky1{padding-left:10px}
  .inv.v-resumen .inv-main{gap:16px;padding-top:14px}.inv .inv-panel{padding:18px 16px}.inv .gr-kp{padding:0}.inv .gr-2{grid-template-columns:minmax(0,1fr);gap:16px}
  .inv .gr-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.inv .gr-kpi{padding:14px 16px}.inv .gr-kpi:first-child{grid-column:1/-1}.inv .gr-kpi:last-child:nth-child(odd){grid-column:auto}.inv .gr-kpi b{font-size:25px}.inv .gr-kpi:first-child b{font-size:36px}
  .inv .gr-kpi:last-child:nth-child(even){grid-column:1/-1}
  .inv .vr-row{grid-template-columns:minmax(0,1fr) auto;gap:4px 10px}.inv .vr-tr{grid-column:1/-1;grid-row:2}
  .inv .inv-drawer{width:100%;height:100%;border-radius:0}
  .inv .inv-dh{min-height:0;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px}.inv .inv-dh h2{font-size:34px}.inv .inv-dh h2 small{font-size:15px}.inv .inv-dh .d-pm{display:none}
  .inv .inv-db{grid-template-columns:minmax(0,1fr);gap:22px;padding:18px 16px calc(24px + env(safe-area-inset-bottom,0px))}
  .inv .inv-back2{display:flex;min-height:52px}
  .inv .inv-box{padding:16px}
  .inv .prod-kpis{grid-template-columns:1fr 1fr}.inv .prod-kpis div:nth-child(odd){border-left:0}.inv .prod-kpis div:nth-child(n+3){border-top:1px solid var(--line)}
  .inv .prod-seg{display:grid;grid-template-columns:repeat(3,1fr);justify-self:stretch}.prod-ch .ax,.prod-ch .cn,.prod-ch .bv{font-size:11.5px}
  .inv .prod-dg{grid-template-columns:1fr 1fr}
  .inv .inv-res{grid-template-columns:1fr 1fr}.inv .inv-res div:nth-child(odd){border-left:0}.inv .inv-res div:nth-child(n+3){border-top:1px solid var(--line)}
  .inv .inv-toast{bottom:calc(88px + env(safe-area-inset-bottom,0px));width:max-content}
  .inv .inv-mc,.tec-m>div{padding:20px 18px}.inv .inv-val-bar .inv-seg button{padding:0 10px}
  .tec .tec-wrap{padding:16px}.tec .tec-res{grid-template-columns:1fr 1fr;gap:8px}.tec .tec-k{padding:10px 12px}
  .tec .tec-fil select{flex:1 1 100%}.tec #tecBulk{position:static}.tec .tec-bulk{padding:14px}.tec .tec-bulk span{flex:1 1 100%}.tec .tec-bulk select{flex:1 1 150px}
  .tec .tec-row,.tec .tec-row.sel{grid-template-columns:28px 66px minmax(0,1fr);padding:12px 14px;gap:8px 12px}.tec .tec-row.sel select{grid-column:2/-1}
  .tec .tec-p{grid-template-columns:minmax(0,1fr)}.tec .tec-p .tec-acc{justify-content:flex-start}
}
@media (max-width:420px){.inv .cose .inv-g2{grid-template-columns:1fr 1fr;gap:10px}.inv .cose .inv-f label{font-size:14.5px}}
@media (prefers-reduced-motion:reduce){.inv *,.tec *{transition:none!important}}
`;
var e=document.createElement('style'); e.id='estilo-inventario'; e.textContent=css; document.head.appendChild(e);
})();
