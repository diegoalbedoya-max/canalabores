/* Robot de riegos · parte que corre DENTRO de la app de Riegos (la misma que usan las personas).
   Carga el Excel de Cenicaña con el mismo código de «⬆ Cargar Inicial nuevo» (readXlsx → parseInicial → planImport → applyImport)
   y espera a que la app lo suba a la base de datos. También guarda la copia del día en riegos_cenicana.
   Se usa así:  robotImportar({b64, nombre, fecha:'2026-12-15', huella, url, llave}) → {estado, …}
   Es una sola función (sin nada afuera) porque el robot la inyecta como texto. */
async function robotImportar(o) {
  var espera = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var KB = 'canalabores-riegos-nube-base', KS = 'canalabores-nube-sesion';
  function lista() { try { return !!(JSON.parse(localStorage.getItem(KB) || 'null') || {}).lista; } catch (e) { return false; } }
  function token() { try { return JSON.parse(localStorage.getItem(KS) || 'null').access_token; } catch (e) { return null; } }
  function api(metodo, ruta, cuerpo, prefer) {
    var h = { apikey: o.llave, Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' };
    if (prefer) h.Prefer = prefer;
    return fetch(o.url + ruta, { method: metodo, headers: h, body: cuerpo == null ? undefined : JSON.stringify(cuerpo) })
      .then(function (r) { return r.text().then(function (t) { if (!r.ok) throw new Error('Base de datos ' + r.status + ': ' + t.slice(0, 200)); return t ? JSON.parse(t) : null; }); });
  }

  /* 1. La app abierta, con el usuario robot y ya sincronizada con la base (toma lo que está en la base) */
  for (var i = 0; i < 180 && !(window.RIE && window.RIE._test && window.NUBE && lista() && window.NUBE.pendientes() === 0); i++) await espera(500);
  if (!lista()) throw new Error('La app no terminó de bajar los datos de la base (¿usuario robot sin permiso en Riegos?).');
  var T = window.RIE._test, ST = T.state();
  var yo = window.CLAPP && window.CLAPP.me && window.CLAPP.me();
  if (!window.CLAPP || !window.CLAPP.puede || !window.CLAPP.puede('cargar_inicial')) throw new Error('El usuario robot no puede cargar el Inicial (falta en riegos_editores).');

  /* 2. ¿Cenicaña ya actualizó? Si la hoja es idéntica a la de la última copia de otro día, todavía no */
  var ult = await api('GET', '/rest/v1/riegos_cenicana?select=fecha,huella,estado&order=fecha.desc&limit=2');
  var hoy = (ult || []).filter(function (r) { return r.fecha === o.fecha; })[0];
  var antes = (ult || []).filter(function (r) { return r.fecha !== o.fecha; })[0];
  if (hoy && hoy.estado === 'cargado') return { estado: 'ya estaba', fecha: o.fecha };
  var copia = { fecha: o.fecha, nombre: o.nombre, archivo: o.b64, huella: o.huella };
  if (antes && antes.huella === o.huella) {
    copia.estado = 'sin actualizar'; copia.filas = null; copia.resumen = { nota: 'Igual a la copia del ' + antes.fecha };
    await api('POST', '/rest/v1/riegos_cenicana?on_conflict=fecha', copia, 'resolution=merge-duplicates,return=minimal');
    return { estado: 'sin actualizar', igualA: antes.fecha };
  }

  /* 3. Leer el Excel con el código de la app */
  var bin = atob(o.b64), buf = new Uint8Array(bin.length);
  for (var j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
  var book = await T.readXlsx(buf.buffer);
  var nuevo = T.parseInicial(book, o.nombre);
  if (!nuevo.rows.length) throw new Error('El Excel de Cenicaña no trae suertes.');
  if (nuevo.fecha == null) throw new Error('No se pudo leer la fecha del nombre del archivo: ' + o.nombre);
  if (ST.base && ST.base.fecha === nuevo.fecha && ST.base.nombre === nuevo.nombre) {
    copia.estado = 'cargado'; copia.filas = nuevo.rows.length; copia.resumen = { nota: 'Ya estaba cargado' };
    await api('POST', '/rest/v1/riegos_cenicana?on_conflict=fecha', copia, 'resolution=merge-duplicates,return=minimal');
    return { estado: 'ya estaba', fecha: o.fecha };
  }

  /* 4. Aplicar igual que el botón «Aplicar» (sin asignar técnicos: las suertes nuevas quedan «técnico por confirmar») */
  var plan = T.planImport(nuevo);
  T.applyImport(nuevo, plan);

  /* 5. Esperar a que la app suba todo a la base */
  var ok = false;
  for (var k = 0; k < 120; k++) {
    await espera(1000);
    if (k % 10 === 0) { try { await window.NUBE.sincronizar(); } catch (e) {} }
    if (window.NUBE.pendientes() === 0) { ok = true; break; }
  }
  if (!ok) throw new Error('La app no alcanzó a subir el Inicial a la base (quedaron ' + window.NUBE.pendientes() + ' cambios pendientes).');
  var b = await api('GET', '/rest/v1/riegos_general?select=clave,datos&clave=eq.base');
  var fb = (b || []).filter(function (x) { return x.clave === 'base'; })[0];
  var enBase = fb && fb.datos && fb.datos.base;
  if (!enBase || enBase.fecha !== nuevo.fecha || (enBase.rows || []).length !== nuevo.rows.length) throw new Error('La base de datos no quedó con el Inicial nuevo.');

  var resumen = { suertes: nuevo.rows.length, nuevas: plan.nuevas.length, retiradas: plan.retiradas.length, riegosAbsorbidos: plan.absorbidos.length,
    riegosSiguen: plan.siguen.length, correccionesVencidas: plan.vencidas.length, sinTecnico: plan.sinTec.length, por: yo ? yo.nombre : '' };
  copia.estado = 'cargado'; copia.filas = nuevo.rows.length; copia.resumen = resumen;
  await api('POST', '/rest/v1/riegos_cenicana?on_conflict=fecha', copia, 'resolution=merge-duplicates,return=minimal');
  return Object.assign({ estado: 'cargado', fecha: o.fecha }, resumen);
}
