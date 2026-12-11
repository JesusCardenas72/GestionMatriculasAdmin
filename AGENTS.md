# AGENTS.md — GestionMatriculasAdmin

## Stack & boundaries
- Desktop app: **Electron 33 + Vite 6 + React 19 + TypeScript + Tailwind CSS 4**.
- Single package repo (not a monorepo).
- Renderer source lives in `src/`. Electron main/preload lives in `electron/`.
- `vite-plugin-electron/simple` wires main (`electron/main.ts`) and preload (`electron/preload.ts`) into the Vite dev server and build.

## Build & dev commands
- `npm run dev` — starts Vite dev server **and** launches Electron (opens DevTools automatically in dev).
- `npm run build` — empties `dist-electron/` (`npm run limpiar`), then runs `tsc -b` and `vite build`. Produces `dist/` (renderer) and `dist-electron/` (main + preload).
- `npm run dist` — runs `npm run build`, then `electron-builder`, then the package-size test. Outputs to `release/`: a per-user one-click NSIS installer (`…-Instalador.exe`, no admin rights, installs to `%LOCALAPPDATA%\Programs`), the portable `.exe` (kept as fallback) and `win-unpacked/`. Both use the same data folder (`%APPDATA%\gestion-matriculas-admin`).
- **Package weight rule:** `dependencies` holds **only `pdf-to-printer`** (the one module main loads from `node_modules` at runtime). Everything Vite bundles goes in `devDependencies`, otherwise electron-builder copies it again into the package. `src/test/tamanoPaquete.test.ts` enforces this and a 30 MB limit for the packaged app.
- `npm run publicar` — (`scripts/publicar.mjs`) runs `npm run dist`, asks for confirmation and force-pushes the installer, its `.blockmap`, `latest.yml` and a fixed-name copy `GestionMatriculas-Instalador.exe` (stable download link for new machines) to the `gh-pages` branch (single commit, rewritten each time). GitHub Pages serves it at the `publish.url` of `electron-builder.json`; every installed app updates itself from there on launch. Requires a clean git tree. **Publishing updates every machine: never run it without the user asking.**
- **Auto-update:** `electron/actualizador.ts` (electron-updater, bundled by Vite — keep it in `devDependencies`) checks on launch and every 4 h; only in the installed app, never in dev or in the portable. States go to the renderer through `window.adminAPI.actualizacion`. `App.tsx` shows `PantallaActualizacion` **instead of** the LaunchGate while checking/downloading/installing (do not put update UI inside `LaunchGate.tsx`), a small notice when the check failed, and `AvisoReiniciar` once inside (`src/components/AvisoActualizacion.tsx`).
- **No separate `lint` or `typecheck` scripts.** `tsc -b` during build is the only type-check step.

## Testing
- `npm run test` — `vitest run` (headless, jsdom).
- `npm run test:watch` — `vitest` (interactive).
- Run a single file: `npx vitest run src/components/__tests__/TabBar.test.tsx`.
- Globals enabled (`vi`, `describe`, `it`, `expect`). Setup file: `src/test/setup.ts` (imports `@testing-library/jest-dom`).
- Tests live next to components under `src/**/*.test.{ts,tsx}`.

## Project references (TypeScript)
- Root `tsconfig.json` is a composite with references:
  - `tsconfig.app.json` → `src/` (renderer).
  - `tsconfig.node.json` → `vite.config.ts` + `electron/**/*.ts` (build tooling + main).
- Do not run `tsc` directly on individual files without `-p` or `-b`; use `tsc -b` from root.

## Code style
- Prettier config in `.prettierrc.json`: semi, double quotes, trailing commas `all`, printWidth 80, tabWidth 2, `endOfLine: crlf`.
- `.editorconfig` enforces CRLF, UTF-8, 2-space indent.
- VS Code workspace is configured to format on save and organize imports.

## Electron architecture
- `electron/main.ts` creates the BrowserWindow, registers IPC handlers, and loads `dist/index.html` (prod) or `VITE_DEV_SERVER_URL` (dev).
- `electron/preload.ts` exposes `window.adminAPI` via `contextBridge`. All main-to-renderer communication goes through this object.
- `electron/config-store.ts` reads/writes the admin config (flow URLs + API key) using Electron `safeStorage` (OS-level encryption). Do not store secrets in plain files or env vars.
- `electron/local-store.ts` and `presets-store.ts` handle local JSON persistence for offline data and inform presets.
- `electron/curso-context-store.ts` persists the selected school year (`cursoSeleccionado`) across app restarts (main-process file, not localStorage).
- `electron/cursos-store.ts` handles per-course JSON files (`matriculas-YY-YY.json`) and supports **backup export** (`cursosExportarBackup`).
- `electron/horarios-data-store.ts` keeps the live horarios file (`horarios-data/horarios-YY-YY.json`: current entries + history **cards without entries**) and one file per history snapshot (`horarios-data/instantaneas-YY-YY/<id>.json`). `horarios.data.obtener` returns snapshots **without `entries`** (`HorariosSnapshotRef`); ask for a full one with `horarios.data.snapshot(curso, id)`. On save, snapshots that carry `entries` are written to their file and the ones no longer listed are deleted. Never write the live file directly (backup restore also goes through `horariosDataGuardar`). Old-format files are converted on first read, leaving a `*.antes-de-instantaneas.json` copy.
- `electron/pdf-fabrica.ts` turns HTML into PDF (`pdf:generarPdfBase64`) with **one hidden window that is reused**: requests are queued one at a time, the window closes itself after a minute idle and is closed with the main window. Do not create a `BrowserWindow` per PDF; anything that makes many PDFs goes through `generarPdfBase64`.
- `electron/cache-chromium.ts` caps what Chromium stores on its own inside `userData`: network cache limited to 50 MB (`disk-cache-size`, set before `app.whenReady`) and the code cache cleared at startup only when it exceeds 100 MB.
- **`_pre-restore` rule:** before every restore, `backup-store.ts` saves a full automatic copy in `userData/_pre-restore/`. `limpiarRespaldosPrevios()` keeps **only the most recent one and deletes it after 30 days**; it runs at startup and after each new copy. It only touches `pre-restore-*.gmbackup` there, never the copies the user saves by hand.
- `electron/notas-anteriores-store.ts` keeps, per curso, the previous year's Delphos grades CSV (already parsed by `notasDesdeFilas`) and the manual decisions taken when checking each solicitud (`notas-anteriores/<curso>.json` + `-decisiones.json`). The rules live in `src/utils/comprobarNotas.ts`; the check is shown in `SolicitudDetail` (Pte. Tramitación / Pte. Validación) via `ComprobacionNotasPanel` and **blocks the Tramitar buttons** while warnings are unresolved. The CSV is loaded **only from the settings (gear) menu → «Notas del curso AA/AA»** (`src/components/modals/NotasAnterioresModal.tsx`), never from the solicitud card.
- **Ampliación en espera (Local):** the only way to start an ampliación is this process: the ⋮ menu entry «Ampliación de matrícula…» and the «Ampliación» toggle in the datos block open the same modal (the old local wizard that created a `,1` copy and emailed fees was removed in v1.38.1; existing `,1` copies still load, generate their PDF and upload). «Deshacer ampliación» (⋮ menu of any ampliación) deletes it in Dataverse (`AdminBorrarSolicitud`) and locally, sets `ampliada = false` on its original and uploads it, so the switch can be used again. An original marked `ampliada` with no ampliación left (`tieneAmpliacion` in `src/utils/enlaceAmpliacion.ts`: same `origenRowId`, or same curso escolar + nº de orden) shows «Sin ampliación · Quitar marca…» in the header, which does the same without deleting anything.
- **Local edits save only what changed:** `saveForm` in `LocalDetail.tsx` sends only the fields that `soloCambiados` (`src/utils/cambiosFicha.ts`) reports as really changed (ignoring leading/trailing spaces) and saves nothing otherwise. Never send the whole form again: it reformatted untouched fields (title case) and marked the record as edited / pending upload. The «Ampliación de matrícula» switch in the `LocalDetail` header opens `src/components/modals/ActivarAmpliacionModal.tsx` (1: append the scanned Anexo IV + Informe to the expediente PDF, same upload/version rules as «Añadir documento»; 2: email with the link to the web form, to the matrícula email and/or another one). It stores `ampliacionEnEspera` on the **original** `MatriculaLocal` — **this machine only**, never uploaded. The wait ends by itself when the web-form ampliación is linked (`ampliada = true`, see `estaEnEspera`). Fees are **not** calculated here: the web form does it; the email only says beca (EP only) / exención / 50 % from the original matrícula (`src/utils/ampliacionEnEspera.ts`, `src/utils/emailAmpliacionAutorizada.ts`).
- **Personal link to the web form:** the ampliación email button points to `…vercel.app/#ampliacion=<token>` built by `src/utils/enlaceFormularioAmpliacion.ts`: the original matrícula data (no tutors: not in Dataverse) **encrypted** with AES-GCM, key = PBKDF2 of a random **access key** («ABCD-EFGH», token type `c`), **new for every email** and written in it (never the DNI); valid 60 days. Every send is recorded in `ampliacionEnEspera.envios` (`conEnvio`/`enviosDe`). While waiting, «Reenviar correo» (same modal with `reenviar`) sends it again with a new key and a notice to enrol only once; earlier keys keep working. The web form (`matriculacion-digital/src/ampliacion/enlace.ts`) decrypts it after asking for the key and opens in ampliación mode for that visit only. **Keep the token format identical in both repos** (shared test vectors: snapshots here, `VECTOR` / `VECTOR_CLAVE` there). When linking, `EnlazarAmpliacionModal` preselects the candidate whose Local copy is «en espera» (`candidataInicial`) and warns if none is.
- **Menú «e-Mail's» (Local):** next to the ⋮ button in `LocalDetail`, `src/components/MenuEmails.tsx` groups every email to the student, in this order: Genérico (`CorreoGenericoModal`, free text + optional attachments, including a tick to attach the matrícula PDF stored for the curso — it already holds the added documents — or fetch it from the cloud with `obtenerPDF` if this machine lacks it), Situación de la matrícula, Horario, Certificado horario; plus the bulk «Recordatorio 2.º plazo de la tasa» (`RecordatorioFraccionadoModal`): every `fraccionado` matrícula of the curso, 40 % of the tasa (`src/utils/recordatorioFraccionado.ts`, same split as the PDF), matrícula + ampliación of one student in a single email, sent one by one; who already got it is remembered **in this machine's localStorage only**. Do not put these email entries back in the ⋮ menu.
- **2.º pago (pago fraccionado), this machine only:** `electron/pagos-fraccionados-store.ts` keeps `cursos/pagos-fraccionados-AA-AA.json` (`{ [rowId ?? localId]: { fecha, marcadoEn } }`), outside the matrícula record on purpose: «Descargar de la nube» deletes and recreates the record with a new localId, the rowId key survives. It travels in the backup with the curso's matrículas (Fusionar keeps this machine's marks). Rules in `src/utils/pagosFraccionados.ts`; shown as `SegundoPagoChip` next to Forma de Pago in `LocalDetail`, the «2.º pago» list filter (Pendientes › Pagados) and the reminder skips those who already paid. Informes offers «Pagado 2.º plazo» (Sí/No, empty when there is no 2.º pago) and «Fecha 2.º pago» in the Matrícula group (`CAMPOS_PAGO`, filled by `enriquecerFilasConPago`). The Local list also has a cyclic «F. pago» filter (Todas › Pago total › Sol. beca › Becado › Fraccionado, `categoriaFormaPago`).
- **Listado por asignaturas (Horarios) → PDF:** `horarioListadoTemplate.ts` prints in a compact `@media print` (white, small header, no column headings, alumnado version in two columns). Inside the app, its «PDF» button posts `{tipo:'listado-pdf'}` to the parent and `HorariosAlumnosScreen` makes the PDF from `window.__htmlListadoParaPdf()` (static copy of what is on screen: filters, grouping, subjects); «Imprimir» uses the same copy. Opened as a file in a browser, the button just prints. Contact data of the alumnado comes from Local through `src/utils/contactoAlumnadoHorario.ts` (shared with Profesorado). The substitute's card in Profesorado has «Alumnos y clases a sustituir (PDF)» (`src/utils/listadoSustituto.ts`: Profesorado version, only the titular's classes, Asignatura → Curso → Grupo).
- `electron/profesorado-store.ts` owns `profesorado.json` (full teacher records). **It is the single source of truth for staff**: the plain name list consumed by the horarios Excel dropdown, load validation, Informes and substitutions is *derived* from it via `nombresProfesorado()`. Parsing the staff CSV/XLSX is **not** done here — like the horarios Excel, main hands over the bytes and `src/utils/profesoradoArchivo.ts` (renderer) interprets them, so it can be unit-tested.

## API & backend
- Backend is **Power Automate HTTP flows** (no Azure / Entra ID access).
- Every request must include header `x-api-key`. The API key is entered once in the app config screen and stored encrypted.
- Dataverse table logical name: `cpmmr_matricula`.
- **Field prefix trap:** the "observaciones / doc faltante" field is `cr955_docfaltante` in Dataverse, **not** `cpmmr_docfaltante`. The estado field is `cpmmr_estado`.
- Estado option values: `856530000` (Pendiente de tramitación), `856530001` (Pendiente de validación), `856530002` (Tramitado).
- **Multi-curso flows:** `AdminListarSolicitudes` accepts an optional `cursoEscolar` filter. A new optional flow `AdminBorrarCurso` (configured via `urlBorrarCurso`) deletes all Dataverse rows for a given `cursoEscolar` during year-end rollover.

## Important files
- `PLAN-GestionMatriculasAdmin.md` — full architecture, flow contracts, and implementation phases.
- `electron-builder.json` — NSIS installer config; output dir is `release/`.
- `vitest.config.ts` — test environment `jsdom`, globals enabled, setup file `src/test/setup.ts`.

## UI architecture
- Two-column resizable layout (`src/components/ResizableColumns.tsx`) wraps `react-resizable-panels` v4. Used by `MainScreen.tsx` (estado tabs, default 320px left) and `LocalScreen.tsx` (default 380px left). Layout persists in `localStorage`.
- `AccordionBlock` and `AsignaturaGroup` in `SolicitudDetail.tsx` / `LocalDetail.tsx` accept a `forceOpen` prop for the "Contraer/Expandir todo" toggle.
- **No `window.confirm` / `window.alert`.** Use `await confirmar(msg)` / `await avisar(msg)` from `src/utils/dialogos.ts`: they show `ConfirmDialog` with the app's look, in any window (they mount `DialogoSistema` themselves, no provider). The first short paragraph of the message becomes the title; the red button and the error icon are inferred from the text (`peligro` / `titulo` / `aceptar` override). In tests, `vi.mock("…/utils/dialogos")`.
- List cards use `scale(1.04)` + elevated `z-index` on hover for an expand-over-neighbors effect. `LocalList.tsx` `StackedCardRow` swaps card z-order based on which card is selected.

- **One window, one chunk.** `src/main.tsx` only sets up zoom and then `import()`s what the window needs: a dialog component when the URL hash starts with `dialog-…` (table `DIALOGOS`), otherwise `src/AppPrincipal.tsx` (the app with its providers). Never import `App` or a dialog statically from `main.tsx`. Modules reachable from a dialog must not import heavy libraries statically: `exceljs` is loaded with `await import("exceljs")` inside the function that reads the file (`horarioExcel.ts`, `fusionHorarios.ts`, `profesoradoArchivo.ts`). `src/test/tamanoPaquete.test.ts` fails if a dialog loads more than 1200 KB.
- **Screens load on demand.** `App.tsx` loads `MainScreen` and `ConfigScreen` with `React.lazy` (the LaunchGate starts with ~260 KB), and `MainScreen.tsx` does the same with `LocalScreen`, `InformesScreen`, `HorariosAlumnosScreen` and `ProfesoradoScreen`. Keep new big screens lazy; the same test fails if the entry screen loads more than 600 KB.

## LaunchGate (pantalla de bienvenida)
- `src/screens/LaunchGate.tsx` — menú con dos botones: **Administrador** y **Solo Lectura**.
- Foco inicial en "Administrador" al montar (vía `botonesRef.current[0]?.focus()` en un `useEffect`).
- Navegación con flechas arriba/abajo + Enter para seleccionar.
- Al entrar a la vista de clave, el campo de password tiene `autoFocus`.
- **Auto-submit de la clave**: la clave esperada se carga al montar el componente (en el `useEffect` con `[]`, no al cambiar a vista clave). En cada `onChange`, si `v.trim()` coincide exactamente con `esperadaRef.current`, llama a `entrar("admin")` sin necesidad de pulsar Enter.
- No se debe mover la carga de `esperadaRef` a un efecto dependiente de `vista` — debe seguir en el efecto de montaje para que esté disponible antes de que el usuario escriba.

## Gotchas
- Do not add `nodeIntegration: true` or disable `contextIsolation`. The app relies on `contextIsolation` + preload bridge.
- `vite-plugin-electron` handles HMR for the main process in dev; restarting the dev server is usually enough.
- Tailwind CSS v4 is used via `@tailwindcss/vite`; there is no `tailwind.config.js`.
- The app shows a config screen on first run (or when config is missing). Without valid flow URLs + API key, no backend calls can succeed.
- **`react-resizable-panels` v4 API** (not v2): exports are `Group`, `Panel`, `Separator` (not `PanelGroup`/`PanelResizeHandle`). Sizes accept strings like `"320px"`, `"1fr"`, `"50%"`. Use `useGroupRef()` + `setLayout()` or `usePanelRef()` + `resize()` for imperative control. Use `useDefaultLayout({ id, storage })` for persistence. Layout type is `{ [panelId]: number }` — only numeric values, not strings.
