/* Robot de riegos (GitHub Actions, todos los días 6 a. m. hora de Colombia).
   1. Entra al Balance Hídrico de Cenicaña con el usuario de CAVI y pide el Excel «Programación de riegos» (todas las haciendas),
      por el mismo camino que el botón «Excel» de la página: el archivo es idéntico al que se descarga a mano.
   2. Abre la app de Riegos (la carpeta riegos/ de este repositorio) con el usuario «Robot de riegos» y lo carga
      con el mismo código de «⬆ Cargar Inicial nuevo» (ver en-la-app.js). La app lo sube a la base de datos.
   Variables (secretos de GitHub): CENICANA_USUARIO, CENICANA_CLAVE, ROBOT_CLAVE.  Opcional: APP_URL (por defecto el servidor local).
   Nunca escribe las claves en el registro. */
import puppeteer from 'puppeteer';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const SUPABASE_URL = 'https://vvepotivptrdkveepagb.supabase.co';
const SUPABASE_LLAVE = 'sb_publishable_RboB2zTnpiAICLN9R0SwOw_WGpIStkG'; // llave pública (la misma de la app)
const BH = 'https://www.cenicana.org/apps/BH/';
const APP_URL = process.env.APP_URL || 'http://127.0.0.1:8765/riegos/';
const { CENICANA_USUARIO, CENICANA_CLAVE, ROBOT_CLAVE } = process.env;
if (!CENICANA_USUARIO || !CENICANA_CLAVE || !ROBOT_CLAVE) { console.error('Faltan secretos: CENICANA_USUARIO, CENICANA_CLAVE y ROBOT_CLAVE.'); process.exit(2); }

/* Lee del .xlsx (zip) la hoja 1 y los textos compartidos, sin librerías */
function hojaDelExcel(buf) {
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('El archivo de Cenicaña no es un Excel .xlsx');
  const n = buf.readUInt16LE(e + 10); let off = buf.readUInt32LE(e + 16); const f = {};
  for (let k = 0; k < n; k++) {
    const metodo = buf.readUInt16LE(off + 10), tam = buf.readUInt32LE(off + 20), ln = buf.readUInt16LE(off + 28), lx = buf.readUInt16LE(off + 30), lc = buf.readUInt16LE(off + 32), loc = buf.readUInt32LE(off + 42);
    const nombre = buf.toString('utf8', off + 46, off + 46 + ln);
    const ini = loc + 30 + buf.readUInt16LE(loc + 26) + buf.readUInt16LE(loc + 28), datos = buf.subarray(ini, ini + tam);
    f[nombre] = metodo === 0 ? datos : inflateRawSync(datos);
    off += 46 + ln + lx + lc;
  }
  const hoja = Object.keys(f).find(k => /^xl\/worksheets\/sheet1\.xml$/.test(k)) || Object.keys(f).find(k => /^xl\/worksheets\//.test(k));
  if (!hoja) throw new Error('El Excel de Cenicaña no trae hoja');
  return Buffer.concat([f[hoja], Buffer.from('|'), f['xl/sharedStrings.xml'] || Buffer.alloc(0)]);
}

function hoyColombia() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p; // AAAA-MM-DD
}
const fecha = hoyColombia();
const [A, M, D] = fecha.split('-');
const nombre = `Balance Cenicaña ${D}-${M}-${A.slice(2)}.xlsx`; // la app toma la fecha del reporte del nombre (dd-mm-aa)
const log = (...x) => console.log(new Date().toISOString().slice(11, 19), ...x);

const navegador = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
let salida = 0;
try {
  /* ---------- 1. Cenicaña ---------- */
  const pc = await navegador.newPage();
  pc.setDefaultTimeout(120000);
  // Cenicaña a veces tarda: hasta 3 intentos por paso, con pausa entre intentos
  async function ir(url, que) {
    for (let k = 1; k <= 3; k++) {
      try { await pc.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 }); return; }
      catch (e) { log(`${que}: Cenicaña no respondió (intento ${k} de 3).`); if (k === 3) throw new Error(`${que}: Cenicaña no respondió en 3 intentos (${e.message}).`); await new Promise(r => setTimeout(r, 30000)); }
    }
  }
  log('Entrando a Cenicaña…');
  await ir('https://www.cenicana.org/wp-login.php?redirect_to=' + encodeURIComponent(BH + 'src/index.php'), 'Página de entrada');
  await pc.waitForSelector('#user_login', { timeout: 60000 });
  await pc.type('#user_login', CENICANA_USUARIO);
  await pc.type('#user_pass', CENICANA_CLAVE);
  await Promise.all([pc.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 120000 }).catch(() => log('La entrada tardó; sigo y reviso.')), pc.click('#wp-submit')]);
  if (!pc.url().includes('/apps/BH/')) await ir(BH + 'src/index.php', 'Balance Hídrico');
  const dentro = await pc.evaluate(() => /Usuario:/.test(document.body.innerText) && !document.querySelector('#user_login'));
  if (!dentro) throw new Error('No se pudo entrar a Cenicaña: revise CENICANA_USUARIO y CENICANA_CLAVE.');
  log('Dentro de Cenicaña. Esperando el menú…');
  // En una sesión nueva Cenicaña pide «¡Seleccione la base de datos!» antes de mostrar el menú (Informes, etc.)
  const verEstado = () => pc.evaluate(() => {
    const sel = document.querySelector('#selectListBd');
    const opciones = sel ? [...sel.options].filter(o => o.value !== '').map(o => ({ v: o.value, t: o.text.trim() })) : [];
    return { menu: /INFORMES/i.test(document.body.innerText) && !!document.querySelector('a, li') && /Programaci.n de riegos|RIEGOS, C.LCULO/i.test(document.body.innerText), pideBase: /Seleccione la base de datos/i.test(document.body.innerText), opciones };
  });
  let est = await verEstado();
  for (let i = 0; i < 20 && !est.menu && !(est.pideBase && est.opciones.length); i++) { await new Promise(r => setTimeout(r, 1000)); est = await verEstado(); }
  if (!est.menu && est.pideBase) {
    log('Cenicaña pide la base de datos. Opciones:', est.opciones.map(o => o.t).join(' | ') || '(ninguna)');
    if (!est.opciones.length) throw new Error('Cenicaña pide seleccionar la base de datos pero la lista está vacía.');
    const elegida = est.opciones.find(o => /producciones|cavi/i.test(o.t)) || est.opciones[0];
    log('Seleccionando la base de datos:', elegida.t);
    await Promise.all([
      pc.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => null),
      pc.select('#selectListBd', elegida.v)
    ]);
    // Si la lista no envía sola, enviar el formulario como lo haría el botón
    est = await verEstado();
    if (!est.menu) {
      await Promise.all([
        pc.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }).catch(() => null),
        pc.evaluate(() => { const b = document.querySelector('#f_cambia_DB button, #f_cambia_DB input[type=submit], .ui-dialog-buttonpane button'); if (b) b.click(); else { const f = document.querySelector('#f_cambia_DB'); if (f) f.submit(); } })
      ]);
    }
    for (let i = 0; i < 15 && !(est = await verEstado()).menu; i++) await new Promise(r => setTimeout(r, 1000));
  }
  if (!est.menu) {
    const vista = await pc.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300));
    throw new Error('No apareció el menú de Cenicaña. La página dice: ' + vista);
  }
  log('Menú listo. Abriendo Informes → Programación de riegos…');
  // Igual que el menú: carga el informe dentro de la página y luego pide los datos
  await pc.evaluate(async (BH) => { await fetch(BH + 'src/rep_programacion.php', { credentials: 'include' }); }, BH);
  log('Pidiendo el Excel de Programación de riegos…');

  const res = await pc.evaluate(async (BH) => {
    // Igual que «Consultar» con «Todas las Haciendas» y luego el botón «Excel» (rep_programacion_grilla.js → enviar())
    const tg = await fetch(BH + 'src/rep_programacion_grilla.php?dias_prom_evp=&hacienda=&prec_superf=Si&zona=&opcion=hda&_search=false&rows=20&page=1&sidx=&sord=asc', { cache: 'no-store', credentials: 'include' }).then(r => r.text());
    let g = null; try { g = JSON.parse(tg); } catch (e) { throw new Error('La consulta de Cenicaña no respondió datos (' + tg.length + ' caracteres): ' + tg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160)); }
    const titulos = ['Hacienda', 'Código. de hacienda', 'Zona de administración', 'Suerte', 'Variedad', 'Área (ha)', 'Estado actual', 'Núm. riegos', 'LAS (mm)',
      'Evaporación promedio. (mm)', 'EVT', 'Precipitación acumulada (mm)', 'Edad (meses)', 'Días para Riego', 'Estado de la suerte', 'Observaciones.'];
    const archivo = 'programacion_riegos_' + (Math.floor(Math.random() * 20) + 1) + '.xlsx';
    const p = new URLSearchParams(); p.append('grilla', 'rep_programacion'); p.append('datos', ''); titulos.forEach(t => p.append('ttlos[]', t)); p.append('nombreArchivo', archivo);
    const r1 = await fetch(BH + 'lib/excelGeneratorGrilla.php', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: p.toString() });
    if (!r1.ok) throw new Error('Cenicaña no generó el Excel (' + r1.status + ')');
    const r2 = await fetch(BH + 'tmp/' + archivo, { cache: 'no-store' });
    if (!r2.ok) throw new Error('No se pudo bajar el Excel (' + r2.status + ')');
    const b = new Uint8Array(await r2.arrayBuffer());
    let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return { b64: btoa(s), bytes: b.length, registros: g && g.records };
  }, BH);
  // Huella de la hoja y sus textos (sin las fechas internas del archivo) para saber si Cenicaña ya actualizó
  const huella = createHash('sha256').update(hojaDelExcel(Buffer.from(res.b64, 'base64'))).digest('hex').slice(0, 32);
  log(`Excel de Cenicaña: ${res.bytes} bytes, ${res.registros} suertes en la consulta, huella ${huella.slice(0, 8)}.`);
  if (!res.registros || res.bytes < 2000) throw new Error('El Excel de Cenicaña llegó vacío.');
  mkdirSync('salida', { recursive: true });
  writeFileSync('salida/' + nombre, Buffer.from(res.b64, 'base64'));
  await pc.close();

  /* ---------- 2. App de Riegos ---------- */
  const pa = await navegador.newPage();
  pa.setDefaultTimeout(120000);
  pa.on('console', m => { if (m.type() === 'error') log('[app]', m.text().slice(0, 200)); });
  pa.on('dialog', d => d.dismiss());
  log('Abriendo la app de Riegos:', APP_URL);
  await pa.goto(APP_URL, { waitUntil: 'networkidle2' });
  await pa.waitForFunction(() => window.NUBE && window.NUBE.entrar, { timeout: 60000 });
  await pa.evaluate((c) => window.NUBE.entrar('robot', c), ROBOT_CLAVE);
  await pa.reload({ waitUntil: 'networkidle2' });
  const programa = readFileSync(new URL('./en-la-app.js', import.meta.url), 'utf8');
  const r = await pa.evaluate(`${programa}\n;robotImportar(${JSON.stringify({ b64: res.b64, nombre, fecha, huella, url: SUPABASE_URL, llave: SUPABASE_LLAVE })})`);
  log('Resultado:', JSON.stringify(r));
  writeFileSync('salida/resultado.json', JSON.stringify(r, null, 2));
  if (r.estado === 'sin actualizar') {
    // Se reintenta a las 8 y a las 10 a. m.; si en el último intento sigue igual, el trabajo falla para que GitHub avise por correo
    const hora = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bogota', hour: '2-digit', hour12: false }).format(new Date());
    log(`Cenicaña aún no ha actualizado el balance de hoy (igual al del ${r.igualA}).` + (hora >= 10 ? ' Último intento del día.' : ' Se vuelve a intentar más tarde.'));
    salida = hora >= 10 ? 3 : 0;
  }
  else log(r.estado === 'cargado' ? `Listo: Inicial del ${D}/${M}/${A} cargado en Riegos.` : 'Hoy ya estaba cargado.');
} catch (e) {
  console.error('ERROR:', e && e.message ? e.message : e);
  salida = 1;
} finally {
  await navegador.close();
}
process.exit(salida);
