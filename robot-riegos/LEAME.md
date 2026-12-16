# Robot de riegos (Cenicaña → Programación de riegos)

Todos los días a las **6:00 a. m.** (hora de Colombia), en la nube de GitHub y sin necesitar el computador:

1. Entra al **Balance Hídrico priorizado de Cenicaña** (https://www.cenicana.org/apps/BH/src/index.php) con el usuario de CAVI.
2. Pide el Excel de **Informes → Programación de riegos**, «Todas las haciendas», por el mismo camino que el botón «Excel» de la página
   (`rep_programacion_grilla.php` → `lib/excelGeneratorGrilla.php` → `tmp/programacion_riegos_N.xlsx`).
   Comprobado el 15-dic-2026: la hoja y los textos son idénticos byte a byte al archivo que él descargó a mano.
3. Abre la app de Riegos (la carpeta `riegos/` del repositorio, la misma publicada) con el usuario **robot** y carga el archivo con el mismo
   código de «⬆ Cargar Inicial nuevo» (`readXlsx → parseInicial → planImport → applyImport`): los riegos ya incluidos pasan al historial,
   las correcciones vencidas se quitan, las asignaciones de técnicos se conservan y las suertes nuevas quedan «técnico por confirmar».
   El archivo se llama `Balance Cenicaña DD-MM-AA.xlsx`, así la fecha del reporte es la del día.
4. Guarda la copia del Excel del día en la tabla `riegos_cenicana` (con su resumen).

Si Cenicaña todavía no ha actualizado (la hoja es igual a la del día anterior), no carga nada y vuelve a intentar a las **8:00** y a las **10:00 a. m.**
Si a las 10 sigue igual, el trabajo termina con error y GitHub le manda un correo. Si algo falla (clave de Cenicaña cambiada, página caída), también.

## Archivos
| Archivo | Qué hace |
| --- | --- |
| `robot.mjs` | Maneja el navegador (Puppeteer): Cenicaña y luego la app. |
| `en-la-app.js` | Lo que corre dentro de la app de Riegos (carga + espera a que suba a la base + copia del día). |
| `workflow/robot-riegos.yml` | La tarea programada. En el repositorio va en `.github/workflows/robot-riegos.yml`. |
| `../riegos-app/supabase/riegos-02-robot-cenicana.sql` | Tabla `riegos_cenicana`, usuario «Robot de riegos» (no sale en la lista de ingreso) y su permiso en Riegos. |

## Secretos de GitHub (los pone él; nunca van en el código)
Repositorio `diegoalbedoya-max/canalabores` → **Settings → Secrets and variables → Actions → New repository secret**:
- `CENICANA_USUARIO` — el usuario con que entra a Cenicaña.
- `CENICANA_CLAVE` — su contraseña de Cenicaña.
- `ROBOT_CLAVE` — la clave que muestra la PARTE 2 del SQL al crear el usuario robot.

## Correrlo a mano / revisar
GitHub → pestaña **Actions** → «Robot de riegos (Cenicaña)» → **Run workflow**. Cada corrida deja su registro (sin claves).
En la base: `select fecha, estado, filas, resumen from riegos_cenicana order by fecha desc;`

## Límites
- GitHub puede arrancar las tareas programadas con 5–30 min de retraso.
- GitHub pausa las tareas programadas de un repositorio público tras 60 días sin cambios en el repositorio.
- Si Cenicaña cambia su página (otro botón, otra entrada), hay que ajustar `robot.mjs`.
