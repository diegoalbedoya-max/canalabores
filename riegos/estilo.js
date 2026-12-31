/* Programación de riegos · diseño aprobado por él el 25-dic-2026 (propuestas-riegos/).
   Va después de riegos.js y solo cambia cómo se ve. Mismo estilo de APS, Inventario, Labores, el menú y la entrada.
   Los colores de prioridad salen de riegos.js. Las barras por técnico y por hacienda (.gr-bars .gr-tr .gr-co .gr-lb .gr-vl) no se tocan: él las quiere como estaban.
   No toca las imágenes, los PDF ni el Excel. */
(function(){
var css=`
.rie{--bg:#EEF1EC;--panel:#F8FAF6;--surface:#fff;--surface-2:#F2F5F0;--line:#D5DCD2;--ink:#15201A;--ink-2:#4A574E;--ink-3:#5F6B63;--brand:#17324D;--brand-ink:#fff;--brand-soft:#E3EAF2;
  --ok:#2F6E3D;--warn:#6E4900;--warn-bg:#F8EACB;--bad:#B3261E;--bad-bg:#F9E1DD;--water:#1F6FB2;--water-bg:#D6E6F7;--na-bg:#E6EAE4;
  --sol:#EBB03A;--sol-2:#F5C04F;--verde:#DFEDDB;--verde-t:#17603A;--borde:#8C988F;--pad:max(16px,calc((100% - 1380px)/2));color-scheme:light;font-size:16px;line-height:1.35;padding-top:0}
.rie svg.ic{flex:none}.rie .nb{white-space:nowrap}
.rie :is(button,select,input,textarea,summary):focus-visible{outline:3px solid #17324D;outline-offset:1px;box-shadow:0 0 0 6px #F2B632}

/* ---------- Encabezado ---------- */
.rie .rie-head{position:relative;z-index:6;flex:none;flex-wrap:nowrap;gap:14px;height:calc(104px + env(safe-area-inset-top,0px));padding:env(safe-area-inset-top,0px) var(--pad) 0;background:linear-gradient(#F7F9F5,#E3EAE4);color:var(--ink)}
.rie-logo{flex:none;width:58px;height:58px;border-radius:14px;background:var(--verde);color:var(--verde-t);border:2px solid var(--verde-t);display:grid;place-items:center}
.rie .rie-head h1{flex:0 1 auto;min-width:0;font:700 34px/1.05 var(--f-head);white-space:nowrap}
.rie .rie-head h1 small{font:400 16px/1.25 var(--f-body);opacity:1;color:var(--ink-2);margin-top:3px}
.rie .rie-head .d-pl{display:none;margin-left:auto;align-self:flex-end;flex:0 1 480px;min-width:0;pointer-events:none}
.rie-est{flex:none;margin-left:auto;max-width:240px;text-align:right;line-height:1.25}.rie-est small{display:block;font-size:14px;color:var(--ink-2)}
.rie-red{display:inline-flex;align-items:center;gap:8px;font-weight:700;color:var(--verde-t)}.rie-red.mal{color:#6E4900;background:#F8EACB;border-radius:10px;padding:5px 10px;line-height:1.2;text-align:left}
.rie .rie-head .rie-btn{height:48px;min-height:0;padding:0 15px;flex:none}.rie .rie-head .mas{display:none}
.rie .rie-tabs{flex:none;gap:4px;padding:0 var(--pad);background:#17324D;border:0}
.rie .rie-tabs button{height:54px;min-height:0;padding:0 20px;border:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-radius:0;color:#D3DFEA;font-size:17px}
.rie .rie-tabs button:hover{color:#fff}.rie .rie-tabs button[aria-pressed="true"]{color:#fff;border-bottom-color:var(--sol)}
.rie .rie-tabs button:focus-visible{outline:3px solid #F2B632;outline-offset:-4px;box-shadow:none}.rie .rie-tabs svg{display:none}
@media (min-width:1220px){.rie .rie-head .d-pl{display:block}.rie-est{margin-left:0}}

/* ---------- Botones, filtros y casillas ---------- */
.rie .rie-btn,.rie .rie-btn.lt{min-height:52px;padding:0 18px;border:1.5px solid #17324D;border-radius:12px;background:#fff;color:var(--ink);font:700 16px var(--f-body);gap:9px;justify-content:center}.rie .rie-btn:hover{background:#E3EAF2}
.rie .rie-btn.lt.pri{background:#17324D;border-color:#17324D;color:#fff}.rie .rie-btn.lt.pri:hover{background:#2A5075}
.rie .rie-btn.oro{background:var(--sol);border-color:var(--sol);color:#15201A}.rie .rie-btn.oro:hover{background:var(--sol-2)}
.rie .rie-btn.lt.bad{color:var(--bad);border-color:var(--bad)}
.rie .rie-main{display:flex;flex-direction:column;gap:16px;padding:20px var(--pad) 36px}.rie .rie-main>*{flex:none;min-width:0}
.rie .rie-bar{gap:14px 12px;padding:0;background:none}.rie-acc,.rie-fil{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.rie-fil{margin-left:auto}
.rie .rie-search{order:3;flex:1 1 100%;gap:10px;min-height:52px;padding:0 14px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink-2);box-sizing:border-box}
.rie .rie-search:focus-within{outline:3px solid #17324D;outline-offset:1px;box-shadow:0 0 0 6px #F2B632}.rie .rie-search input,.rie .rie-search input:focus-visible{height:46px;font-size:17px;outline:none;box-shadow:none}
.rie .rie-seg{border:0;border-radius:0;background:none;gap:8px;overflow:visible}.rie .rie-seg button{min-height:50px;padding:0 16px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}.rie .rie-seg button[aria-pressed="true"]{background:#17324D;border-color:#17324D;color:#fff}
.rie select{min-height:52px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;font:700 16px var(--f-body);padding:0 12px}

/* ---------- Cuadros y prioridades ---------- */
.rie .rie-kpis{grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;padding:0}
.rie .rie-kpi{border:1.5px solid var(--line);border-radius:14px;padding:13px 18px;background:#fff}.rie .rie-kpi b{display:inline;font-size:34px;line-height:1}.rie .rie-kpi span{font-size:16px;font-weight:700;color:inherit;margin-left:7px}.rie .rie-kpi small{display:block;margin-top:4px;font-size:15px;color:var(--ink-2)}
.rie .rie-kpi[aria-pressed="true"],.rie .rie-pc[aria-pressed="true"]{outline:0;box-shadow:none;background:#17324D;border-color:#17324D;color:#fff}.rie .rie-kpi[aria-pressed="true"] small,.rie .rie-pc[aria-pressed="true"] small{color:#D3DFEA}
.rie .rie-prios{display:flex;gap:8px;padding:0}.rie .rie-pc{flex:1 1 142px;max-width:230px;box-sizing:border-box}
.rie .rie-pc{gap:9px;min-height:64px;padding:8px 10px;border:1.5px solid var(--line);border-radius:14px;text-align:left;font-weight:400;background:#fff}.rie .rie-pc>span:last-child{min-width:0}
.rie .rie-pc b{display:block;font:700 20px/1.1 var(--f-head);white-space:nowrap}.rie .rie-pc small{display:block;font-size:13.5px;line-height:1.15;color:var(--ink-2)}.rie .rie-pc[data-prio="0"]{justify-content:center;flex:0 0 90px}
.rie .pb{min-width:34px;width:34px;height:34px;border:0;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14);border-radius:10px;font-size:19px;flex:none}
.fp{display:inline-block;border-radius:8px;padding:5px 9px;font-weight:700;font-size:15px;line-height:1.2;white-space:nowrap}.fp.ve{background:#F9E1DD;color:#8E1B12}.fp.ho{background:#17324D;color:#fff}.fp.fa{background:#D6E6F7;color:#0C447C}

/* ---------- Tabla ---------- */
.rie .rie-tw{border-radius:16px;border-color:var(--line);max-height:none;overflow:visible}
.rie .lst{font-size:15.5px;width:100%}.rie .lst td{white-space:normal;padding:9px 7px;border:0;border-top:1px solid var(--line)}.rie .lst .nb{white-space:nowrap}
.rie .lst thead{position:sticky;top:-20px;z-index:3}.rie .lst th{position:static;background:#17324D;color:#fff;border:0;font-size:14.5px;line-height:1.15;padding:11px 7px;white-space:normal;vertical-align:bottom}
.rie .lst th:not(.ga,.gb,.n:last-child){box-shadow:1px 0 0 #17324D}.rie .lst .cc{text-align:center}.rie .lst .n{text-align:right}
.rie .lst th.ga{text-align:center;background:#2B4A6B;border-left:2px solid #6D8BA8;border-right:2px solid #6D8BA8;padding:9px 7px}.rie .lst th.gb{background:#2B4A6B}.rie .lst th.g1{border-left:2px solid #6D8BA8}.rie .lst th.gz{border-right:2px solid #6D8BA8}
.rie .lst td.g1{border-left:2px solid #B9C9D8}.rie .lst td.gz{border-right:2px solid #B9C9D8}
.rie .lst td:first-child,.rie .lst tr:first-child th:first-child{padding-left:16px}.rie .lst td.gz:last-child,.rie .lst th.gz:last-child{border-right:0;padding-right:16px}
.rie .lst tr:first-child th:first-child{border-top-left-radius:15px}.rie .lst tr:first-child th:last-child{border-top-right-radius:15px}.rie .lst tbody tr:hover td{background:#F5F8F2}.rie .lst tbody tr:hover td.ed{background:var(--warn-bg)}
.rie .lst small{display:block;font-size:14px;line-height:1.2;font-weight:400;color:var(--ink-2)}.rie .lst .lt{min-width:165px}.rie .lst .tc{min-width:84px}
.rie .lo{display:block;padding:0;border:0;background:none;color:var(--ink);font:700 27px/1.05 var(--f-head);cursor:pointer;text-align:left}
.rie .tgs{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}.rie .tag{display:inline-flex;align-items:center;gap:5px;margin:0;font-size:13.5px;border-radius:8px}
.rie .rie-note{font-size:16px;color:var(--ink-2);margin:0}.rie .rie-empty{font-size:17px;color:var(--ink-2);padding:30px 0}
@media (min-width:761px) and (max-width:1379px){.rie .rie-search{order:0;flex:1 1 240px}}
@media (min-width:761px) and (max-width:1239px){.rie .rie-tw{overflow:auto;max-height:calc(100vh - 210px)}.rie .lst{min-width:1180px}.rie .lst thead{top:0}}

/* ---------- Resumen ---------- */
.rie .rie-dash{gap:20px;padding:0;grid-template-columns:minmax(0,1fr)}.rie .rie-duo{gap:20px}.rie .rie-panel{grid-template-columns:minmax(0,1fr);border-radius:16px;padding:22px 24px;gap:14px}
.rie .rie-panel h2{margin:0;font:700 26px/1.1 var(--f-head)}.rie .rie-panel h2 small.lg{display:block}.rie .rie-panel h2 small{display:block;font:400 16px/1.35 var(--f-body);color:var(--ink-2);margin-top:6px}.rie .gr-h{font-size:30px!important}
.rie .gr-sub{font-size:16px;color:var(--ink-2)}.rie .gr-find{font-size:20px;line-height:1.4;max-width:none}
.rie .gr-kpis{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;border:0;border-radius:0;background:none;overflow:visible}.rie .gr-kpi{border:1.5px solid var(--line);border-radius:14px;padding:13px 18px}.rie .gr-kpi span{font-size:16px;color:var(--ink)}.rie .gr-kpi b{font-size:36px}.rie .gr-kpi small{font-size:15px;color:var(--ink-2)}
.rie .gr-segs{gap:14px}.rie .gr-seg{gap:8px;border:0;border-radius:0;background:none;overflow:visible}.rie .gr-seg button{min-height:46px;border:1.5px solid var(--borde);border-radius:12px;background:#fff;color:var(--ink);font-size:16px}.rie .gr-seg button[aria-pressed="true"]{background:#17324D;border-color:#17324D;color:#fff}
.rie .lgd{font-size:15px;gap:6px 18px;padding-top:12px;border-top:1px solid var(--line)}.rie .lgd i{border:0}
.rie .gr-tw{border-radius:14px}.rie .gr-tb{font-size:16px}.rie .gr-tb thead th,.rie .gr-tb thead th:first-child{background:#17324D;color:#fff;font-size:15px;white-space:normal;line-height:1.15;vertical-align:bottom}.rie .gr-tb thead .n{text-align:right}.rie .gr-tb tbody th{font-size:16px;color:var(--ink)}.rie .gr-tb tbody th small{font-size:14px;color:var(--ink-2)}
.rie .gr-tb tfoot th,.rie .gr-tb tfoot td{background:#E3EAF2;border-top:0;font-size:16px;color:var(--ink)}.rie .gr-pb{width:28px;height:28px;border-radius:8px;font-size:15px}.rie .gr-tcs{display:none}
.rie .hb{font-size:16px;grid-template-columns:minmax(150px,236px) minmax(0,1fr) auto;gap:10px 14px}.rie .hb .lb{white-space:normal;line-height:1.2;gap:9px}.rie .hb .vl{font-weight:700;text-align:right;white-space:nowrap}.rie .hb .tr{height:24px;background:none}.rie .hb.hb-h{grid-template-columns:minmax(80px,120px) minmax(0,1fr) auto}.rie .hb-h .lb{font-weight:700}
.rie .rie-st{gap:12px}.rie .rie-st div{border:1.5px solid var(--line);border-radius:14px;padding:12px 16px;text-align:left}.rie .rie-st b{font-size:32px;line-height:1.1}.rie .rie-st span{display:block;font-size:15px;color:var(--ink-2)}
.rie .vb{height:250px;gap:5px;padding:0}.rie .vb .c .bw{flex-direction:column;justify-content:flex-end;align-items:center;border:0}.rie .vb .c b{font-size:12px;line-height:1.3}.rie .vb .c i{max-width:40px;background:#7FB0DC}.rie .vb .c.past i{background:#D7301F}.rie .vb .c.hoy i{background:#17324D}
.rie .vb .c small{height:34px;padding-top:5px;writing-mode:horizontal-tb;transform:none;font-size:12.5px;line-height:1.1;text-align:center;color:var(--ink-2);box-sizing:border-box}
.rie .rie-panel summary{min-height:44px;display:flex;align-items:center;text-decoration:underline;text-underline-offset:4px}.rie .rie-mini{font-size:16px}.rie .rie-mini th{background:#17324D;color:#fff;font-size:15px}

/* ---------- Ficha del lote ---------- */
.rie-velo{position:fixed;inset:0;z-index:69;background:rgba(23,50,77,.7)}
.rie .rie-drawer{inset:0;margin:auto;width:min(1120px,calc(100% - 40px));height:fit-content;max-height:min(840px,calc(100% - 40px));border-radius:20px;overflow:hidden;box-shadow:none;padding:0}
.rie .rie-dh{flex:none;align-items:center;gap:18px;min-height:104px;padding:8px 28px;background:linear-gradient(#F7F9F5,#E3EAE4);border-bottom:6px solid #17324D;overflow:hidden;box-sizing:border-box}
.rie .rie-dh h2{min-width:0;font:700 44px/1 var(--f-head)}.rie .rie-dh h2>span:first-child{display:flex;align-items:center;gap:14px}.rie .rie-dh h2 .pb{width:40px;height:40px;font-size:22px}.rie .rie-dh h2 small{font:400 16px/1.3 var(--f-body);color:var(--ink-2);margin-top:5px}
.rie .rie-dh .d-pm{align-self:flex-end;margin-bottom:-8px;flex:none}.rie .rie-dh .atras{display:none}
.rie .rie-db{min-height:0;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px;padding:24px 28px 30px}.rie-db>.c1,.rie-db>.c2{display:grid;gap:20px;align-content:start;min-width:0}
.rie .rie-db .rie-st{gap:0;border:1px solid var(--line);border-radius:14px}.rie .rie-db .rie-st div{border:0;border-left:1px solid var(--line);border-radius:0;background:none;padding:12px 14px}.rie .rie-db .rie-st div:first-child{border-left:0}.rie-es{margin:0;font-size:16px}
.rie .rie-drawer .rie-box{border:0;border-radius:0;border-top:1px solid var(--line);background:none;padding:16px 0 0}.rie .rie-drawer .c2>.rie-box:first-child{border-top:0;padding-top:0}.rie .rie-drawer .rie-box>div[style]{font-size:15px!important;color:var(--ink-2)!important}
.rie .rie-box h3{display:block;font:700 25px/1.15 var(--f-head)}.rie .rie-box h3 small{display:block;font:400 15px/1.3 var(--f-body);color:var(--ink-2)}
.rie .rie-f label{font-size:15px}.rie .rie-f :is(input,select,textarea){min-height:52px;border:1.5px solid var(--borde);border-radius:12px;font:400 17px var(--f-body);background:#fff}
.rie-eds{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;align-items:start}.rie .rie-ed{display:flex;gap:8px;align-items:flex-start;padding:0;border:0;min-width:0}.rie .rie-ed .rie-f{flex:1;min-width:0}.rie .rie-ed .rie-row{flex:none;flex-wrap:nowrap;gap:6px;margin-top:24px}.rie .rie-ed .rie-btn{padding:0 11px;font-size:15px}.rie .rie-ed .osa{font-size:14px;color:var(--ink-2)}
.rie-pl{border-top:1px solid var(--line)}.rie-pl+.rie-pl{margin-top:-20px}.rie-pl summary{display:flex;align-items:center;gap:14px;min-height:66px;cursor:pointer;list-style:none}.rie-pl summary::-webkit-details-marker{display:none}.rie-pl summary>svg:first-child{color:var(--verde-t)}.rie-pl summary>span{flex:1}.rie-pl summary b{display:block;font-size:18px}.rie-pl summary small{font-size:15px;color:var(--ink-2)}.rie-pl[open] summary>svg:last-child{transform:rotate(90deg)}
.rie .rie-all{font-size:16px;margin:0 0 16px}.rie .rie-all dt{color:var(--ink-2)}.rie .rie-all dd{text-align:right}
.rie .rie-log{gap:0;font-size:16px}.rie .rie-log div{border:0;border-top:1px solid var(--line);padding:10px 0}.rie .rie-log span{color:var(--ink-2)!important}

/* ---------- Ventanas y avisos ---------- */
.rie .rie-modal{background:rgba(23,50,77,.7);grid-template-columns:minmax(0,1fr)}.rie .rie-mc{justify-self:center;box-sizing:border-box;border-radius:20px;padding:24px;gap:16px;font-size:16px;grid-template-columns:minmax(0,1fr)}.rie .rie-mc h2{font-size:28px;line-height:1.1}.rie .rie-mc p{margin:0}
.rie-mh{position:sticky;top:-24px;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:-24px -24px 0;padding:14px 24px;background:linear-gradient(#F7F9F5,#E3EAE4);border-bottom:5px solid #17324D}
.rie .rie-mc p[style],.rie .rie-mc span[style]{font-size:15px!important;color:var(--ink-2)}.rie .rie-mc p[style*="--bad"]{color:var(--bad)!important}
.rie .rie-wl{border-radius:14px;max-height:none}.rie .rie-wl table{font-size:16px}.rie .rie-wl th{position:static;background:#17324D;color:#fff;font-size:15px}.rie .rie-wl tfoot td{background:#E3EAF2}
.rie .rie-mc .rie-box{border-radius:14px}.rie .rie-asg-r{border-radius:12px}.rie .rie-asg-r span{font-size:15px;color:var(--ink-2)}
.rie-menu,.rie-ops{display:grid;gap:10px}.rie .rie-menu .rie-btn{justify-content:flex-start;font-size:17px}.rie-menu svg{color:var(--verde-t)}.rie-est2 small{display:block;font-size:15px;color:var(--ink-2)}
.rie-op{display:flex;align-items:center;gap:16px;width:100%;min-height:88px;padding:14px 18px;border:1.5px solid var(--line);border-radius:16px;background:#fff;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.rie-op:hover{background:#F5F8F2}.rie-op:disabled{cursor:wait}.rie-op i{flex:none;width:56px;height:56px;border-radius:12px;background:var(--verde);color:var(--verde-t);display:grid;place-items:center}.rie-op>span{flex:1}.rie-op b{display:block;font:700 24px/1.1 var(--f-head)}.rie-op small{font-size:16px;color:var(--ink-2)}
.rie .rie-toast{background:#17324D;color:#fff;padding:14px 20px}

@media (min-width:761px) and (max-height:820px){.rie .rie-head{height:76px}.rie-logo{width:48px;height:48px}.rie-logo svg{width:30px;height:30px}.rie .rie-head h1{font-size:28px}.rie .rie-head h1 small{font-size:15px;margin-top:1px}.rie .rie-head .d-pl{height:76px;width:auto}.rie .rie-tabs button{height:46px}}
@media (min-width:761px) and (max-width:900px){.rie .rie-head h1{font-size:25px}.rie .rie-db{gap:22px}.rie-eds{grid-template-columns:1fr}.rie-est{max-width:150px}}

/* ---------- Celular ---------- */
@media (max-width:760px){
  .rie{--pad:16px}.rie .lg,.rie .rie-panel h2 small.lg{display:none}
  .rie .rie-head{height:auto;gap:12px;flex-wrap:wrap;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px;border-bottom:1px solid var(--line)}
  .rie-logo{width:46px;height:46px;border-radius:12px}.rie-logo svg{width:28px;height:28px}
  .rie .rie-head h1{flex:1 1 0;font-size:23px}.rie .rie-head h1 small{font-size:15px;margin-top:2px;white-space:normal}
  .rie .rie-head .cab,.rie .rie-head .rie-est{display:none}.rie .rie-head .rie-est:has(.mal:not([hidden])){display:block;order:3;flex:1 1 100%;max-width:none;margin:0}.rie .rie-head .rie-est .mal{display:flex}.rie .rie-head .rie-est small{display:none}
  .rie .rie-head .mas{display:inline-flex;width:48px;padding:0;flex:none}
  .rie .rie-tabs{position:fixed;left:0;right:0;bottom:0;z-index:20;gap:0;padding:0 2px env(safe-area-inset-bottom,0px)}
  .rie .rie-tabs button{flex:1 1 0;min-width:0;height:72px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:13px;border-bottom:0}.rie .rie-tabs button[aria-pressed="true"]{border-top-color:var(--sol)}.rie .rie-tabs svg{display:block}
  .rie .rie-main{gap:14px;padding:14px 16px calc(92px + env(safe-area-inset-bottom,0px))}
  .rie .rie-bar{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.rie-acc{display:grid;grid-template-columns:1fr 1fr;gap:8px}.rie-acc .oro{grid-column:1/-1}.rie .t-dash .rie-acc{display:none}.rie .rie-search{order:0}
  .rie-fil{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin:0}.rie-fil .rie-seg{grid-column:1/-1;display:flex}.rie-fil .rie-seg button{flex:1;padding:0 4px}.rie .rie-fil select{width:100%;min-width:0;font-size:16px;font-weight:400;padding:0 6px}
  .rie .rie-kpis{grid-template-columns:1fr 1fr;gap:8px}.rie .rie-kpi{padding:10px 13px}.rie .rie-kpi b{font-size:27px}.rie .rie-kpi span{margin-left:5px;font-size:15px}
  .rie .rie-prios{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.rie .rie-pc{flex-direction:column;justify-content:center;gap:5px;min-height:76px;padding:8px 2px;text-align:center}.rie .rie-pc small{display:none}.rie .rie-pc b{font-size:18px}
  .rie .rie-cards{gap:12px}.rie .rie-card{gap:7px;padding:13px 14px 14px 15px;border-left-width:9px;border-radius:16px;font-size:16px}.rie .rie-card .t{font-size:18px}.rie .rie-card .t>span:first-child{display:flex;align-items:center;gap:7px;white-space:nowrap}.rie .rie-card .t .pb{width:30px;min-width:30px;height:30px;font-size:17px}.rie .rie-card .fp{font-size:14.5px;padding:4px 7px}.rie .rie-card .m{font-size:15px}.rie .rie-card .tgs{margin:0}
  .rie .rie-dash,.rie .rie-duo{gap:14px}.rie .rie-panel{padding:18px 12px}.rie .rie-panel h2{font-size:24px}.rie .gr-h{font-size:27px!important}.rie .gr-find{font-size:18px}.rie .gr-top .rie-btn{width:100%}
  .rie .gr-kpis{grid-template-columns:1fr 1fr;gap:8px}.rie .gr-kpi{padding:10px 12px}.rie .gr-kpi:first-child{grid-column:1/-1}.rie .gr-kpi:last-child:nth-child(odd){grid-column:auto}.rie .gr-kpi b{font-size:28px}.rie .gr-kpi span{font-size:15px}
  .rie .gr-tw{display:none}.rie .gr-tcs{display:block}.gr-tcs>div{border-top:1px solid var(--line);padding:12px 0}.gr-tcs p{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0 0 3px}.gr-tcs p:first-child b:first-child{font:700 21px var(--f-head)}.gr-tcs small{font-size:15px;color:var(--ink-2)}.gr-tcs .ps{flex-wrap:wrap;justify-content:flex-start;gap:6px 12px;margin:8px 0}.gr-tcs .ps span{display:inline-flex;gap:5px;align-items:center}.gr-tcs .gr-pb{width:24px;height:24px;font-size:14px}
  .rie .hb:not(.hb-h){grid-template-columns:minmax(0,1fr) auto}.rie .hb:not(.hb-h) .tr{grid-column:1/-1;order:0;height:20px}.rie .hb:not(.hb-h){grid-auto-flow:row dense}.rie .hb.hb-h{grid-template-columns:minmax(0,1fr) auto;gap:8px 10px;grid-auto-flow:row dense;font-size:15px}.rie .hb.hb-h .hb-trw{grid-column:1/-1;order:0}
  .rie .rie-main .rie-st{gap:8px}.rie .rie-main .rie-st div{padding:10px}.rie .rie-st b{font-size:25px}.rie .rie-st span{font-size:14px}
  .rie .vb{height:210px;gap:1px;overflow:visible}.rie .vb .c{flex:1 1 0;min-width:0}.rie .vb .c b,.rie .vb .c:not(.l) small{visibility:hidden}.rie .vb .c b{height:0}.rie .vb .c small{white-space:nowrap;width:0;display:flex;justify-content:center}
  .rie .rie-drawer{width:100%;height:100%;max-height:none;border-radius:0}
  .rie .rie-dh{min-height:0;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px}.rie .rie-dh h2{font-size:34px}.rie .rie-dh h2 .pb{width:32px;height:32px;font-size:18px}.rie .rie-dh h2 small{font-size:15px}.rie .rie-dh .d-pm,.rie .rie-dh .cer{display:none}.rie .rie-dh .atras{display:inline-flex;width:48px;padding:0;flex:none}
  .rie .rie-db{grid-template-columns:minmax(0,1fr);gap:22px;padding:18px 16px calc(28px + env(safe-area-inset-bottom,0px))}.rie .rie-db .rie-st div{padding:10px}.rie-eds{grid-template-columns:minmax(0,1fr)}
  .rie .rie-modal{padding:12px}.rie .rie-mc{padding:20px 16px}.rie-mh{top:-20px;margin:-20px -16px 0;padding:12px 16px}.rie .rie-mh h2{font-size:24px}.rie .rie-mc .rie-row .rie-btn{flex:1 1 100%!important}
  .rie .rie-prev.nv{padding:6px}.rie .rie-prev.nv img:only-child{width:100%;min-width:0}
  .rie .rie-wl{border:0;border-radius:0}.rie .rie-wl thead{display:none}.rie .rie-wl table,.rie .rie-wl tbody,.rie .rie-wl tfoot{display:block}.rie .rie-wl tr{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:10px 0;border-top:1px solid var(--line)}.rie .rie-wl td{padding:0;border:0;background:none!important}.rie .rie-wl td:nth-child(1){font-weight:700;text-align:left}.rie .rie-wl td:nth-child(3){order:-1;font-weight:700}.rie .rie-wl td:nth-child(1){order:-2}.rie .rie-wl td:nth-child(2){text-align:left}.rie .rie-wl td:nth-child(2)::after{content:" suertes"}.rie .rie-wl td:nth-child(4)::before{content:"con prioridad "}.rie .rie-wl td:nth-child(2),.rie .rie-wl td:nth-child(4){color:var(--ink-2);font-weight:400}
  .rie .rie-toast{bottom:calc(88px + env(safe-area-inset-bottom,0px));width:max-content}
}
/* ---------- Balance de Cenicaña (31-dic-2026) ---------- */
.rie .rie-mc.bh-mc{width:100%}.rie .bh-mh{justify-content:flex-start;padding:16px 24px}.bh-mh small{display:block;font:400 16px/1.3 var(--f-body);color:var(--ink-2);margin-top:3px}
.rie .bh-pa,.rie .bh-re{list-style:none;margin:0;padding:0;display:grid}.bh-pa li{display:flex;gap:14px;align-items:center;padding:13px 0;border-top:1px solid var(--line);font-size:17px}.bh-pa li:first-child{border:0}.bh-pa i{flex:none;width:34px;height:34px;border-radius:50%;border:2px solid #8C988F;display:grid;place-items:center;box-sizing:border-box}
.bh-pa .si i{background:#2F6E3D;border-color:#2F6E3D;color:#fff}.bh-pa .ya{font-weight:700}.bh-pa .ya i{border:4px solid #C9D6E3;border-top-color:#17324D;animation:bh-g 1s linear infinite}.bh-pa .no{color:var(--ink-2)}.bh-pa small{display:block;font-size:15px;font-weight:400;color:var(--ink-2)}@keyframes bh-g{to{transform:rotate(360deg)}}
.bh-2{display:grid;grid-template-columns:390px minmax(0,1fr);gap:30px;align-items:start}.rie .bh-mc h3{margin:0;font:700 23px/1.15 var(--f-head)}.rie .bh-mc h3.bh-sp{margin-top:20px}.rie .bh-mc .bh-s{margin:4px 0 0;color:var(--ink-2);font-size:15.5px}
.bh-tb{width:100%;border-collapse:separate;border-spacing:0;font-size:16px;border:1px solid var(--line);border-radius:14px;overflow:hidden;margin-top:12px}.bh-tb th{background:#17324D;color:#fff;font-size:15px;text-align:right;padding:10px 12px;line-height:1.15;vertical-align:bottom}.bh-tb td{padding:9px 12px;border-top:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}.bh-tb :is(th,td):first-child{text-align:left}.bh-tb td:first-child,.bh-tb tfoot td{font-weight:700}.bh-tb tfoot td{background:#E3EAF2}.bh-tb .no td{background:#F9E1DD;color:#8E1B12}
.rie :is(.bh-ok,.bh-ma){display:flex;gap:10px;align-items:center;border-radius:12px;padding:11px 14px;font-weight:700;line-height:1.3;margin:0}.bh-ok{background:#DFEDDB;color:#17603A}.bh-ma{background:#F9E1DD;color:#8E1B12}
.bh-g{margin-top:12px;border:1px solid var(--line);border-radius:14px;padding:12px 14px}.rie .bh-g p{display:flex;justify-content:space-between;gap:10px;font-size:16px;margin:0}.bh-g div{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.bh-g .l{border:1.5px solid #8C988F;border-radius:10px;padding:5px 10px;font-size:15px;color:var(--ink-2);white-space:nowrap}.bh-g .l b{font:700 20px/1 var(--f-head);color:var(--ink)}
.rie .bh-re{gap:4px;margin-top:14px;font-size:15.5px;color:var(--ink-2)}.bh-re b{color:var(--ink)}.bh-de{margin-top:8px}.bh-de summary{cursor:pointer;font-weight:700;min-height:32px}
.rie .bh-fe{display:grid;grid-template-columns:1fr;gap:5px;margin-top:18px}.rie .bh-fe input{width:100%;box-sizing:border-box}.bh-te{margin-bottom:20px}
.rie .bh-pie{position:sticky;bottom:-24px;margin:0 -24px -24px;padding:14px 24px 24px;background:#fff;border-top:1px solid var(--line)}
.bh-av{display:flex;align-items:center;gap:14px;background:#fff;border:1.5px solid #17324D;border-radius:14px;padding:11px 12px 11px 18px;margin:0 0 14px;font-size:17px}.rie .bh-av p{margin:0;flex:1}
@media (max-width:1000px){.bh-2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:760px){.rie .bh-mh{padding:12px 16px}.rie .bh-pie{bottom:-20px;margin:0 -16px -20px;padding:12px 16px 20px}.bh-av{flex-wrap:wrap;padding:14px}.rie .bh-av p{flex:1 1 100%}.bh-av .rie-btn{flex:1}.bh-tb :is(th,td){padding-left:8px;padding-right:8px}}
.rie .rie-cons{margin:0 0 16px;padding:12px 14px;border-radius:12px;background:#E3EAF3;color:#17324D;font-size:16px;font-weight:700}.rie .rie-nt{margin:0;font-size:17px;white-space:pre-wrap}.rie .rie-all.ver{font-size:17px;gap:10px 12px;margin:0}.rie .rie-all.ver small{display:block;font-weight:400;font-size:14px;color:var(--ink-2)}
@media (prefers-reduced-motion:reduce){.rie *{transition:none!important}}
`;
var e=document.createElement('style'); e.id='estilo-riegos'; e.textContent=css; document.head.appendChild(e);
})();
