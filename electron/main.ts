import { app, BrowserWindow, ipcMain, dialog, protocol, screen, session, Menu, MenuItem, shell } from "electron";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  type AppConfig,
  clearConfig,
  hasConfig,
  loadConfig,
  normalizarConfig,
  saveConfig,
} from "./config-store";
import {
  localListar,
  localGuardar,
  localActualizar,
  localEliminar,
  localMarcarSubida,
} from "./local-store";
import {
  presetsListar,
  presetsGuardar,
  presetsEliminar,
  predefinidosOcultosListar,
  predefinidoOcultar,
  predefinidoMostrar,
  favoritosListar,
  favoritoMarcar,
  favoritoDesmarcar,
  vinculoFijar,
  vinculosListar,
} from "./presets-store";
import {
  plantillasCorreoEliminar,
  plantillasCorreoGuardar,
  plantillasCorreoListar,
} from "./plantillas-correo-store";
import type { PlantillaCorreo } from "../src/utils/temasCorreo";
import {
  getHorariosExcelPath,
  setHorariosExcelPath,
  clearHorariosExcelPath,
} from "./horarios-store";
import {
  aplicarListaDeNombres,
  deshacerUltimaCarga,
  hayCopiaAnterior,
  nombresProfesorado,
  profesoradoBorrar,
  profesoradoGuardar,
  profesoradoGuardarComplementario,
  profesoradoGuardarFirmas,
  profesoradoGuardarGrupos,
  profesoradoImportar,
  profesoradoObtener,
  profesoradoReemplazar,
  type ComplementarioCurso,
  type ConfigFirmas,
  type ComposicionGrupos,
  type Profesor,
  type ProfesoradoStore,
} from "./profesorado-store";
import {
  notasAnterioresDecisiones,
  notasAnterioresGuardar,
  notasAnterioresGuardarDecision,
  notasAnterioresObtener,
  type NotasAnterioresGuardadas,
} from "./notas-anteriores-store";
import {
  pagosFraccionadosMarcar,
  pagosFraccionadosObtener,
  type PagoFraccionado,
} from "./pagos-fraccionados-store";
import {
  campanyas_listar,
  campanyas_guardar,
  campanyas_eliminar,
  campanyas_eliminar_alumno,
} from "./horarios-campanyas-store";
import {
  cursosListarConocidos,
  cursosListar,
  cursosGuardar,
  cursosActualizar,
  cursosEliminar,
  cursosMarcarSubida,
  cursosArchivar,
  cursosExportarBackup,
  cursosImportar,
  cursosMigrarLegacy,
  cursosGuardarPdf,
  cursosLeerPdf,
  cursosTienePdf,
  cursosTienePdfBatch,
  cursosEliminarPdf,
  cursosFechaPdf,
  cursosGuardarVersionPdf,
  cursosContarVersionesPdf,
  cursosLeerUltimaVersionPdf,
  cursosDescartarUltimaVersionPdf,
  cursosGuardarLote,
  cursosMigrarPdfAFicheros,
} from "./cursos-store";
import { loadCursoContext, saveCursoContext } from "./curso-context-store";
import { loadFirmaCertificado, saveFirmaCertificado, type FirmaCertificado } from "./certificado-store";
import {
  listarContenidoDisponible,
  crearBackup,
  leerManifest,
  restaurarBackup,
  limpiarRespaldosPrevios,
  type BackupSeleccion,
  type RestauracionModo,
} from "./backup-store";
import {
  horariosDataObtener,
  horariosDataGuardar,
  horariosDataObtenerSnapshot,
  horariosDataExportarHistorial,
  horariosDataImportarHistorial,
  type HorariosCursoData,
} from "./horarios-data-store";
import { cerrarVentanaPdf, generarPdfBase64 } from "./pdf-fabrica";
import { limitarCacheDeRed, vaciarCacheDeCodigoSiSobra } from "./cache-chromium";
import { estadoActualizacion, iniciarActualizador, instalarActualizacion } from "./actualizador";
import {
  temporalesGetAsistente,
  temporalesGetConfig,
  temporalesSetAsistente,
  temporalesSetConfig,
  type AsistenteTemporalesEstado,
  type TemporalesCursoConfig,
} from "./temporales-store";
import type { MatriculaLocal, ConfigInforme } from "../src/api/types";
import { loadWindowState, saveWindowState } from "./window-state-store";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Al pulsar el icono de impresora del visor PDF nativo de Chromium, abrir
// directamente la ventana del driver del sistema en lugar de la vista previa
// de impresión propia de Chromium.
app.commandLine.appendSwitch("disable-print-preview");

// Tope a lo que el motor guarda en disco por su cuenta (ver cache-chromium.ts).
limitarCacheDeRed();

// Esquema propio para servir PDFs descargados al visor nativo embebido en un
// <iframe>. El plugin PDF de Chromium no se activa con blob: en subframes, y un
// file:// queda bloqueado por la CSP/seguridad en desarrollo. Servir los bytes
// desde memoria por `localpdf://` sí activa el visor con miniaturas y toolbar.
const pdfBlobs = new Map<string, Buffer>();
protocol.registerSchemesAsPrivileged([
  {
    scheme: "localpdf",
    privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true },
  },
]);

process.env.APP_ROOT = path.join(__dirname, "..");
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");

let win: BrowserWindow | null = null;
/** Ventana del Centro de Ayuda (una sola a la vez). */
let ayudaWin: BrowserWindow | null = null;
/** PDF de la ficha en una ventana aparte (disposición B); una sola a la vez. */
let pdfAparteWin: BrowserWindow | null = null;
let pdfAparteId: string | null = null;

// ── Diálogos de corrección de horarios ────────────────────────────────────────
// Almacena los datos de cada sesión de diálogo pendiente, indexados por un UUID.
const dialogData = new Map<string, unknown>();
const dialogResolvers = new Map<string, (json: string | null) => void>();

// Tamaño de la ventana principal la primera vez que se abre la aplicación.
const DEFAULT_WINDOW_WIDTH = 1280;
const DEFAULT_WINDOW_HEIGHT = 800;

function createWindow() {
  const saved = loadWindowState();

  // Tamaño «restaurado» (el que debe tener la ventana cuando NO está
  // maximizada). Las versiones anteriores guardaban 0 mientras la ventana
  // estaba maximizada, así que se descartan esos valores.
  const normalWidth = saved && saved.width > 0 ? saved.width : DEFAULT_WINDOW_WIDTH;
  const normalHeight = saved && saved.height > 0 ? saved.height : DEFAULT_WINDOW_HEIGHT;

  let windowOptions: Electron.BrowserWindowConstructorOptions = {
    width: normalWidth,
    height: normalHeight,
    icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      plugins: true,
      spellcheck: true,
    },
  };

  if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
    const displays = screen.getAllDisplays();
    const onScreen = displays.some((d) => {
      const b = d.bounds;
      return (
        saved.x! >= b.x &&
        saved.y! >= b.y &&
        saved.x! < b.x + b.width &&
        saved.y! < b.y + b.height
      );
    });
    if (onScreen) {
      windowOptions.x = saved.x;
      windowOptions.y = saved.y;
    }
  }

  win = new BrowserWindow(windowOptions);

  if (saved?.maximized) {
    win.maximize();
  }

  const persistState = () => {
    if (!win || win.isDestroyed()) return;
    // `getNormalBounds()` devuelve la posición y el tamaño de la ventana
    // «restaurada» aunque en ese momento esté maximizada o minimizada. Así se
    // guarda siempre el tamaño parcial al que debe volver al restaurarla, en
    // lugar del que ocupa la pantalla completa.
    const bounds = win.getNormalBounds();
    const valido = bounds.width > 0 && bounds.height > 0;
    saveWindowState({
      x: valido ? bounds.x : undefined,
      y: valido ? bounds.y : undefined,
      width: valido ? bounds.width : normalWidth,
      height: valido ? bounds.height : normalHeight,
      maximized: win.isMaximized(),
    });
  };

  // Al arrastrar o redimensionar, Windows dispara muchísimos eventos seguidos;
  // se espera a que el usuario termine para escribir el archivo una sola vez.
  let persistTimer: NodeJS.Timeout | null = null;
  const persistStateDiferido = () => {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      persistTimer = null;
      persistState();
    }, 400);
  };

  win.on("resize", persistStateDiferido);
  win.on("move", persistStateDiferido);
  win.on("maximize", persistStateDiferido);
  win.on("unmaximize", persistStateDiferido);
  // La ventana oculta que fabrica los PDF no debe impedir que la app se cierre.
  win.on("closed", cerrarVentanaPdf);
  // La ayuda no es hija de la ventana principal (se puede poner al lado), así
  // que se cierra a mano con ella.
  win.on("closed", () => {
    if (ayudaWin && !ayudaWin.isDestroyed()) ayudaWin.close();
    if (pdfAparteWin && !pdfAparteWin.isDestroyed()) pdfAparteWin.close();
  });
  win.on("close", () => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    persistState();
  });

  // Corrector ortográfico: Chromium subraya en zigzag los errores, pero el menú
  // contextual con las sugerencias NO aparece solo en Electron; hay que armarlo
  // a mano a partir de `params.dictionarySuggestions`. Fijamos el idioma en
  // español (con respaldo al inglés) para que el diccionario sea el correcto.
  try {
    win.webContents.session.setSpellCheckerLanguages(["es-ES", "en-US"]);
  } catch {
    // Algún build/plataforma podría no soportar ese idioma; se ignora.
  }

  win.webContents.on("context-menu", (_event, params) => {
    const menu = new Menu();

    // Sugerencias de corrección para la palabra mal escrita bajo el cursor.
    if (params.misspelledWord) {
      for (const suggestion of params.dictionarySuggestions) {
        menu.append(
          new MenuItem({
            label: suggestion,
            click: () => win?.webContents.replaceMisspelling(suggestion),
          }),
        );
      }
      if (params.dictionarySuggestions.length > 0) {
        menu.append(new MenuItem({ type: "separator" }));
      } else {
        menu.append(
          new MenuItem({ label: "Sin sugerencias", enabled: false }),
        );
        menu.append(new MenuItem({ type: "separator" }));
      }
      menu.append(
        new MenuItem({
          label: "Añadir al diccionario",
          click: () =>
            win?.webContents.session.addWordToSpellCheckerDictionary(
              params.misspelledWord,
            ),
        }),
      );
      menu.append(new MenuItem({ type: "separator" }));
    }

    // Acciones de edición estándar sobre campos de texto.
    if (params.isEditable || params.editFlags.canCopy) {
      menu.append(
        new MenuItem({ label: "Cortar", role: "cut", enabled: params.editFlags.canCut }),
      );
      menu.append(
        new MenuItem({ label: "Copiar", role: "copy", enabled: params.editFlags.canCopy }),
      );
      menu.append(
        new MenuItem({ label: "Pegar", role: "paste", enabled: params.editFlags.canPaste }),
      );
      menu.append(
        new MenuItem({
          label: "Seleccionar todo",
          role: "selectAll",
          enabled: params.editFlags.canSelectAll,
        }),
      );
    }

    if (menu.items.length > 0 && win) {
      menu.popup({ window: win });
    }
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }

  win.webContents.on("context-menu", (_e, params) => {
    const items: Electron.MenuItemConstructorOptions[] = [];

    if (params.misspelledWord) {
      for (const suggestion of params.dictionarySuggestions) {
        items.push({
          label: suggestion,
          click: () => win!.webContents.replaceMisspelling(suggestion),
        });
      }
      if (items.length > 0) items.push({ type: "separator" });
      items.push({
        label: "Añadir al diccionario",
        click: () => win!.webContents.session.addWordToSpellCheckerDictionary(params.misspelledWord),
      });
      items.push({ type: "separator" });
    }

    if (params.isEditable) {
      items.push(
        { role: "undo", label: "Deshacer" },
        { role: "redo", label: "Rehacer" },
        { type: "separator" },
        { role: "cut", label: "Cortar" },
        { role: "copy", label: "Copiar" },
        { role: "paste", label: "Pegar" },
        { role: "selectAll", label: "Seleccionar todo" },
      );
    } else if (params.selectionText) {
      items.push({ role: "copy", label: "Copiar" });
    }

    if (items.length > 0) {
      Menu.buildFromTemplate(items).popup({ window: win! });
    }
  });
}

function registerIpcHandlers() {
  ipcMain.handle("app:getVersion", () => app.getVersion());
  ipcMain.handle("actualizacion:estado", () => estadoActualizacion());
  ipcMain.handle("actualizacion:instalar", () => instalarActualizacion());
  ipcMain.handle("config:has", () => hasConfig());
  ipcMain.handle("config:load", () => loadConfig());
  ipcMain.handle("config:save", (_e, cfg: AppConfig) => saveConfig(cfg));
  ipcMain.handle("config:clear", () => clearConfig());
  ipcMain.handle("config:export", async () => {
    const cfg = loadConfig();
    if (!cfg) throw new Error("No hay configuración guardada para exportar");
    const res = await dialog.showSaveDialog({
      title: "Exportar configuración",
      defaultPath: "config.json",
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, JSON.stringify(cfg, null, 2), { encoding: "utf-8" });
    return res.filePath;
  });

  ipcMain.handle("config:import", async () => {
    const res = await dialog.showOpenDialog({
      title: "Importar configuración",
      properties: ["openFile"],
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) throw new Error("No se seleccionó ningún archivo");
    const file = res.filePaths[0];
    const json = fs.readFileSync(file, { encoding: "utf-8" });
    const parsed = normalizarConfig(JSON.parse(json));
    saveConfig(parsed);
    return parsed;
  });

  // ── Copia de seguridad completa (Fase 1: guardar) ──
  ipcMain.handle("backup:inventario", () => listarContenidoDisponible());
  ipcMain.handle("backup:crear", async (_e, seleccion: BackupSeleccion) => {
    const fecha = new Date().toISOString().split("T")[0];
    const res = await dialog.showSaveDialog({
      title: "Guardar copia de seguridad",
      defaultPath: `copia-matriculas-${fecha}.gmbackup`,
      filters: [{ name: "Copia de seguridad", extensions: ["gmbackup"] }],
    });
    if (res.canceled || !res.filePath) return null;
    return crearBackup(seleccion, res.filePath, (p) =>
      _e.sender.send("backup:progreso", { fase: "guardar", percent: p }),
    );
  });
  ipcMain.handle("backup:inspeccionar", async () => {
    const res = await dialog.showOpenDialog({
      title: "Abrir copia de seguridad",
      properties: ["openFile"],
      filters: [{ name: "Copia de seguridad", extensions: ["gmbackup", "zip"] }],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) return null;
    const zipPath = res.filePaths[0];
    const manifest = await leerManifest(zipPath);
    return { zipPath, manifest };
  });
  ipcMain.handle(
    "backup:restaurar",
    (_e, zipPath: string, seleccion: BackupSeleccion, modo: RestauracionModo) =>
      restaurarBackup(zipPath, seleccion, modo, (p) =>
        _e.sender.send("backup:progreso", { fase: "restaurar", percent: p }),
      ),
  );
  ipcMain.handle("app:relaunch", () => {
    // En los builds "portable" de electron-builder, el .exe es un envoltorio que
    // descomprime la app en una carpeta temporal, la lanza desde ahí y borra esa
    // carpeta al salir. app.relaunch() a secas relanzaría process.execPath, que
    // apunta a esa carpeta condenada: la nueva ventana abriría sin recursos que
    // cargar (pantalla en blanco). Hay que relanzar el .exe original, y esperar a
    // que el envoltorio viejo termine de limpiar antes de volver a descomprimir
    // sobre la misma carpeta.
    const portableExe = process.env.PORTABLE_EXECUTABLE_FILE;
    if (portableExe) {
      spawn("cmd", ["/c", `ping -n 4 127.0.0.1 > NUL & start "" "${portableExe}"`], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      }).unref();
    } else {
      app.relaunch();
    }
    app.exit(0);
  });

  ipcMain.handle("local:listar", () => localListar());
  ipcMain.handle("local:guardar", (_e, record: MatriculaLocal) => localGuardar(record));
  ipcMain.handle("local:actualizar", (_e, localId: string, changes: Partial<MatriculaLocal>) =>
    localActualizar(localId, changes),
  );
  ipcMain.handle("local:eliminar", (_e, localId: string) => localEliminar(localId));
  ipcMain.handle("local:marcarSubida", (_e, localId: string) => localMarcarSubida(localId));

  ipcMain.handle("cursos:listarConocidos", () => cursosListarConocidos());
  ipcMain.handle("cursos:listar", (_e, curso: string) => cursosListar(curso));
  ipcMain.handle("cursos:guardar", (_e, curso: string, record: MatriculaLocal) =>
    cursosGuardar(curso, record),
  );
  ipcMain.handle(
    "cursos:actualizar",
    (_e, curso: string, localId: string, changes: Partial<MatriculaLocal>) =>
      cursosActualizar(curso, localId, changes),
  );
  ipcMain.handle("cursos:eliminar", (_e, curso: string, localId: string) =>
    cursosEliminar(curso, localId),
  );
  ipcMain.handle("cursos:marcarSubida", (_e, curso: string, localId: string) =>
    cursosMarcarSubida(curso, localId),
  );
  ipcMain.handle("cursos:archivar", (_e, curso: string) => cursosArchivar(curso));
  ipcMain.handle("cursos:exportarBackup", async () => {
    const res = await dialog.showOpenDialog({
      title: "Seleccionar carpeta para el backup",
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return null;
    }
    return cursosExportarBackup(res.filePaths[0]);
  });
  ipcMain.handle("cursos:importar", async () => {
    const res = await dialog.showOpenDialog({
      title: "Importar datos de curso escolar",
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return null;
    }
    const resultados = res.filePaths.map((fp) => cursosImportar(fp));
    return resultados;
  });
  ipcMain.handle("cursos:migrarLegacy", () => cursosMigrarLegacy());
  ipcMain.handle("cursos:guardarPdf", (_e, curso: string, localId: string, base64: string) =>
    cursosGuardarPdf(curso, localId, base64),
  );
  ipcMain.handle("cursos:leerPdf", (_e, curso: string, localId: string) =>
    cursosLeerPdf(curso, localId),
  );
  ipcMain.handle("cursos:tienePdf", (_e, curso: string, localId: string) =>
    cursosTienePdf(curso, localId),
  );
  ipcMain.handle("cursos:eliminarPdf", (_e, curso: string, localId: string) =>
    cursosEliminarPdf(curso, localId),
  );
  ipcMain.handle("cursos:tienePdfBatch", (_e, curso: string, keys: string[]) =>
    cursosTienePdfBatch(curso, keys),
  );
  ipcMain.handle("cursos:fechaPdf", (_e, curso: string, localId: string) =>
    cursosFechaPdf(curso, localId),
  );
  ipcMain.handle("cursos:guardarVersionPdf", (_e, curso: string, localId: string, base64: string) =>
    cursosGuardarVersionPdf(curso, localId, base64),
  );
  ipcMain.handle("cursos:contarVersionesPdf", (_e, curso: string, localId: string) =>
    cursosContarVersionesPdf(curso, localId),
  );
  ipcMain.handle("cursos:leerUltimaVersionPdf", (_e, curso: string, localId: string) =>
    cursosLeerUltimaVersionPdf(curso, localId),
  );
  ipcMain.handle("cursos:descartarUltimaVersionPdf", (_e, curso: string, localId: string) =>
    cursosDescartarUltimaVersionPdf(curso, localId),
  );
  ipcMain.handle("cursos:guardarLote", (_e, curso: string, records: MatriculaLocal[]) =>
    cursosGuardarLote(curso, records),
  );

  ipcMain.handle("cursoContext:load", () => loadCursoContext());
  ipcMain.handle("cursoContext:save", (_e, data: { cursoSeleccionado: string }) =>
    saveCursoContext(data),
  );
  ipcMain.handle("certificado:firmaLoad", () => loadFirmaCertificado());
  ipcMain.handle("certificado:firmaSave", (_e, data: FirmaCertificado) =>
    saveFirmaCertificado(data),
  );

  ipcMain.handle("plantillasCorreo:listar", () => plantillasCorreoListar());
  ipcMain.handle("plantillasCorreo:guardar", (_e, p: PlantillaCorreo) => plantillasCorreoGuardar(p));
  ipcMain.handle("plantillasCorreo:eliminar", (_e, id: string) => plantillasCorreoEliminar(id));

  ipcMain.handle("presets:listar", () => presetsListar());
  ipcMain.handle("presets:guardar", (_e, preset: ConfigInforme) => presetsGuardar(preset));
  ipcMain.handle("presets:eliminar", (_e, id: string) => presetsEliminar(id));
  ipcMain.handle("presets:ocultosListar", () => predefinidosOcultosListar());
  ipcMain.handle("presets:ocultarPredefinido", (_e, id: string) => predefinidoOcultar(id));
  ipcMain.handle("presets:mostrarPredefinido", (_e, id: string) => predefinidoMostrar(id));
  ipcMain.handle("presets:favoritosListar", () => favoritosListar());
  ipcMain.handle("presets:favoritoMarcar", (_e, id: string) => favoritoMarcar(id));
  ipcMain.handle("presets:favoritoDesmarcar", (_e, id: string) => favoritoDesmarcar(id));
  ipcMain.handle("presets:vinculosListar", () => vinculosListar());
  ipcMain.handle("presets:vinculoFijar", (_e, boton: string, presetId: string | null) =>
    vinculoFijar(boton, presetId),
  );

  // ── Profesorado ───────────────────────────────────────────────────────────
  // La ficha completa vive en `profesorado.json`. La lista de nombres que
  // consumen el Excel de horarios, la validación de la carga y las
  // sustituciones se deriva de ella, así que ese canal sigue igual que antes.
  ipcMain.handle("horarios:profesoresGuardados", () => ({
    path: profesoradoObtener().origenArchivo,
    profesores: nombresProfesorado(),
  }));
  ipcMain.handle("horarios:profesoresGuardar", (_e, lista: string[]) => ({
    profesores: aplicarListaDeNombres(lista).profesores
      .filter((p) => p.activo)
      .map((p) => p.apellidosNombre),
  }));

  ipcMain.handle("notasAnteriores:obtener", (_e, curso: string) =>
    notasAnterioresObtener(curso),
  );
  ipcMain.handle(
    "notasAnteriores:guardar",
    (_e, curso: string, datos: NotasAnterioresGuardadas) =>
      notasAnterioresGuardar(curso, datos),
  );
  ipcMain.handle("notasAnteriores:decisiones", (_e, curso: string) =>
    notasAnterioresDecisiones(curso),
  );
  ipcMain.handle(
    "notasAnteriores:guardarDecision",
    (_e, curso: string, rowId: string, decision: unknown) =>
      notasAnterioresGuardarDecision(curso, rowId, decision),
  );

  ipcMain.handle("pagosFraccionados:obtener", (_e, curso: string) =>
    pagosFraccionadosObtener(curso),
  );
  ipcMain.handle(
    "pagosFraccionados:marcar",
    (_e, curso: string, clave: string, pago: PagoFraccionado | null) =>
      pagosFraccionadosMarcar(curso, clave, pago),
  );

  ipcMain.handle("profesorado:obtener", () => profesoradoObtener());
  ipcMain.handle("profesorado:guardar", (_e, profesores: Profesor[]) =>
    profesoradoGuardar(profesores),
  );
  ipcMain.handle("profesorado:borrar", (_e, id: string) => profesoradoBorrar(id));
  ipcMain.handle(
    "profesorado:reemplazar",
    (_e, profesores: Profesor[], origenArchivo: string | null) =>
      profesoradoReemplazar(profesores, origenArchivo),
  );
  ipcMain.handle("profesorado:guardarGrupos", (_e, grupos: ComposicionGrupos) =>
    profesoradoGuardarGrupos(grupos),
  );
  ipcMain.handle("profesorado:importar", (_e, store: ProfesoradoStore) =>
    profesoradoImportar(store),
  );
  // Exportación / importación .json de toda la pestaña. El contenido lo arma y
  // lo valida el renderer (src/utils/profesoradoJson.ts); aquí solo se elige
  // el archivo y se leen o escriben los bytes.
  ipcMain.handle(
    "profesorado:exportarJson",
    async (_e, texto: string, nombreSugerido: string): Promise<string | null> => {
      const res = await dialog.showSaveDialog({
        title: "Exportar profesorado (.json)",
        defaultPath: nombreSugerido,
        filters: [{ name: "JSON", extensions: ["json"] }],
      });
      if (res.canceled || !res.filePath) return null;
      fs.writeFileSync(res.filePath, texto, { encoding: "utf-8" });
      return res.filePath;
    },
  );
  ipcMain.handle(
    "profesorado:leerJson",
    async (): Promise<{ fileName: string; texto: string } | null> => {
      const res = await dialog.showOpenDialog({
        title: "Importar profesorado (.json)",
        filters: [{ name: "JSON", extensions: ["json"] }],
        properties: ["openFile"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      const file = res.filePaths[0];
      return { fileName: path.basename(file), texto: fs.readFileSync(file, "utf-8") };
    },
  );
  // ── Horario complementario (PDF que entrega cada profesor) ─────────────────
  // Aquí solo se elige la carpeta, se listan los PDF y se entregan sus bytes;
  // la lectura del formulario la hace el renderer
  // (src/utils/horarioComplementarioPdf.ts).
  ipcMain.handle(
    "profesorado:guardarComplementario",
    (_e, curso: string, datos: ComplementarioCurso | null) =>
      profesoradoGuardarComplementario(curso, datos),
  );
  ipcMain.handle("profesorado:guardarFirmas", (_e, firmas: ConfigFirmas) =>
    profesoradoGuardarFirmas(firmas),
  );
  ipcMain.handle(
    "profesorado:complementarioElegirCarpeta",
    async (_e, actual: string | null): Promise<string | null> => {
      const res = await dialog.showOpenDialog({
        title: "Carpeta con los PDF del horario complementario",
        defaultPath: actual && fs.existsSync(actual) ? actual : undefined,
        properties: ["openDirectory"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      return res.filePaths[0];
    },
  );
  ipcMain.handle(
    "profesorado:complementarioListar",
    (
      _e,
      carpeta: string,
    ): { ok: true; archivos: { nombre: string; modificado: string }[] } | { ok: false; error: string } => {
      try {
        if (!fs.existsSync(carpeta)) return { ok: false, error: "La carpeta ya no existe." };
        const archivos = fs
          .readdirSync(carpeta, { withFileTypes: true })
          .filter((d) => d.isFile() && d.name.toLowerCase().endsWith(".pdf"))
          .map((d) => ({
            nombre: d.name,
            modificado: fs.statSync(path.join(carpeta, d.name)).mtime.toISOString(),
          }))
          .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
        return { ok: true, archivos };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
      }
    },
  );
  ipcMain.handle(
    "profesorado:complementarioLeerPdf",
    (_e, carpeta: string, nombre: string): string =>
      fs.readFileSync(path.join(carpeta, path.basename(nombre))).toString("base64"),
  );
  ipcMain.handle(
    "profesorado:complementarioAbrirPdf",
    async (_e, carpeta: string, nombre: string): Promise<string> =>
      shell.openPath(path.join(carpeta, path.basename(nombre))),
  );
  /**
   * Elige un PDF suelto (el que llega rectificado por correo, o uno que está
   * fuera de la carpeta) y devuelve sus bytes para leerlo en el renderer.
   */
  ipcMain.handle(
    "profesorado:complementarioElegirPdf",
    async (
      _e,
      carpeta: string | null,
    ): Promise<{
      ruta: string;
      nombre: string;
      modificado: string;
      base64: string;
      enCarpeta: boolean;
    } | null> => {
      const res = await dialog.showOpenDialog({
        title: "Elige el PDF del horario complementario",
        defaultPath: carpeta && fs.existsSync(carpeta) ? carpeta : undefined,
        filters: [{ name: "PDF", extensions: ["pdf"] }],
        properties: ["openFile"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      const ruta = res.filePaths[0];
      return {
        ruta,
        nombre: path.basename(ruta),
        modificado: fs.statSync(ruta).mtime.toISOString(),
        base64: fs.readFileSync(ruta).toString("base64"),
        enCarpeta: !!carpeta && path.resolve(path.dirname(ruta)) === path.resolve(carpeta),
      };
    },
  );
  /**
   * Copia a la carpeta de los PDF uno elegido de fuera, para que todo siga
   * junto. Si ya hay otro con el mismo nombre lo avisa (`existe`) en vez de
   * pisarlo, y solo lo sustituye cuando se le dice que sí.
   */
  ipcMain.handle(
    "profesorado:complementarioCopiarPdf",
    (
      _e,
      origen: string,
      carpeta: string,
      sobrescribir: boolean,
    ):
      | { ok: true; nombre: string; modificado: string }
      | { ok: false; error: string; existe?: boolean } => {
      try {
        if (!fs.existsSync(carpeta)) return { ok: false, error: "La carpeta ya no existe." };
        const nombre = path.basename(origen);
        const destino = path.join(carpeta, nombre);
        const mismo = path.resolve(origen) === path.resolve(destino);
        if (!mismo && fs.existsSync(destino) && !sobrescribir) {
          return { ok: false, error: `Ya hay un archivo «${nombre}» en la carpeta.`, existe: true };
        }
        if (!mismo) fs.copyFileSync(origen, destino);
        return { ok: true, nombre, modificado: fs.statSync(destino).mtime.toISOString() };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
      }
    },
  );

  ipcMain.handle("profesorado:hayCopiaAnterior", () => hayCopiaAnterior());
  ipcMain.handle("profesorado:deshacerUltimaCarga", () => deshacerUltimaCarga());
  // Igual que con el Excel de horarios: aquí solo se entregan los bytes; el
  // parseo (codificación, separador, columnas) lo hace el renderer.
  ipcMain.handle(
    "profesorado:seleccionarArchivo",
    async (): Promise<{ fileName: string; base64: string; path: string } | null> => {
      const res = await dialog.showOpenDialog({
        title: "Selecciona el archivo de profesorado (CSV o Excel)",
        filters: [
          { name: "CSV o Excel", extensions: ["csv", "xlsx"] },
          { name: "CSV", extensions: ["csv"] },
          { name: "Excel", extensions: ["xlsx"] },
        ],
        properties: ["openFile"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      const file = res.filePaths[0];
      const buf = fs.readFileSync(file);
      return { fileName: path.basename(file), base64: buf.toString("base64"), path: file };
    },
  );

  // ── Horarios: seleccionar el Excel YA RELLENO por los profesores ──────────
  // Devuelve el contenido en base64; el parseo (ExcelJS) lo hace el renderer.
  // Si hay una ruta guardada, intenta leerla primero; si falla, abre diálogo.
  ipcMain.handle(
    "horarios:cargarExcelRelleno",
    async (): Promise<{ fileName: string; base64: string; path: string } | null> => {
      const savedPath = getHorariosExcelPath();
      if (savedPath && fs.existsSync(savedPath)) {
        try {
          const buf = fs.readFileSync(savedPath);
          setHorariosExcelPath(savedPath);
          return { fileName: path.basename(savedPath), base64: buf.toString("base64"), path: savedPath };
        } catch {
          // fall through to dialog
        }
      }
      const res = await dialog.showOpenDialog({
        title: "Selecciona el Excel de horarios relleno",
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
        properties: ["openFile"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      const file = res.filePaths[0];
      const buf = fs.readFileSync(file);
      setHorariosExcelPath(file);
      return { fileName: path.basename(file), base64: buf.toString("base64"), path: file };
    },
  );

  ipcMain.handle("horarios:obtenerExcelPath", () => getHorariosExcelPath());

  ipcMain.handle("horarios:eliminarExcelPath", () => {
    clearHorariosExcelPath();
  });

  ipcMain.handle("horarios:leerExcelGuardado", async () => {
    const savedPath = getHorariosExcelPath();
    if (!savedPath || !fs.existsSync(savedPath)) return null;
    try {
      const buf = fs.readFileSync(savedPath);
      return { fileName: path.basename(savedPath), base64: buf.toString("base64"), path: savedPath };
    } catch {
      return null;
    }
  });

  ipcMain.handle("horarios:data:obtener", (_e, curso: string) => {
    return horariosDataObtener(curso);
  });

  ipcMain.handle("horarios:data:guardar", (_e, curso: string, data: HorariosCursoData) => {
    horariosDataGuardar(curso, data);
  });

  ipcMain.handle("horarios:data:snapshot", (_e, curso: string, id: string) => {
    return horariosDataObtenerSnapshot(curso, id);
  });

  ipcMain.handle("horarios:data:exportar", (_e, curso: string) => {
    return horariosDataExportarHistorial(curso);
  });

  ipcMain.handle("horarios:data:importar", (_e, curso: string, json: { curso: string; snapshots: any[] }) => {
    return horariosDataImportarHistorial(curso, json);
  });

  ipcMain.handle("horarios:docConfig:obtener", (_e, curso: string) => {
    const data = horariosDataObtener(curso);
    return data.docGrupalConfig ?? null;
  });

  ipcMain.handle("horarios:docConfig:guardar", (_e, curso: string, config: Record<string, unknown> | null) => {
    const data = horariosDataObtener(curso);
    if (config) data.docGrupalConfig = config;
    else delete data.docGrupalConfig;
    horariosDataGuardar(curso, data);
  });

  ipcMain.handle(
    "archivo:seleccionar",
    async (_e, extensiones: string[]): Promise<{ fileName: string; base64: string; path: string } | null> => {
      const res = await dialog.showOpenDialog({
        title: "Selecciona un archivo",
        filters: [{ name: "Archivos", extensions: extensiones }],
        properties: ["openFile"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      const file = res.filePaths[0];
      const buf = fs.readFileSync(file);
      return { fileName: path.basename(file), base64: buf.toString("base64"), path: file };
    },
  );

  // ── Horarios: seleccionar Excel relleno (siempre abre diálogo) ─────────────
  ipcMain.handle(
    "horarios:seleccionarExcelRelleno",
    async (): Promise<{ fileName: string; base64: string; path: string } | null> => {
      const res = await dialog.showOpenDialog({
        title: "Selecciona el Excel de horarios relleno por los profesores",
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
        properties: ["openFile"],
      });
      if (res.canceled || res.filePaths.length === 0) return null;
      const file = res.filePaths[0];
      const buf = fs.readFileSync(file);
      setHorariosExcelPath(file);
      return { fileName: path.basename(file), base64: buf.toString("base64"), path: file };
    },
  );

  // Lee un Excel desde una ruta concreta (para el modo «linkado»).
  ipcMain.handle(
    "horarios:leerExcelDesdeRuta",
    async (_e, filePath: string): Promise<{ fileName: string; base64: string; path: string } | null> => {
      if (!filePath || !fs.existsSync(filePath)) return null;
      try {
        const buf = fs.readFileSync(filePath);
        return { fileName: path.basename(filePath), base64: buf.toString("base64"), path: filePath };
      } catch {
        return null;
      }
    },
  );

  // ── Temporales: configuración de la sustitución programada ────────────────
  ipcMain.handle("temporales:getConfig", (_e, curso: string) => temporalesGetConfig(curso));
  ipcMain.handle("temporales:setConfig", (_e, curso: string, cfg: TemporalesCursoConfig) =>
    temporalesSetConfig(curso, cfg),
  );
  ipcMain.handle("temporales:getAsistente", (_e, curso: string) => temporalesGetAsistente(curso));
  ipcMain.handle(
    "temporales:setAsistente",
    (_e, curso: string, estado: AsistenteTemporalesEstado | null) =>
      temporalesSetAsistente(curso, estado),
  );

  // ── Horarios: campañas de envío ───────────────────────────────────────────
  ipcMain.handle("horarios:campanyas:listar", () => campanyas_listar());
  ipcMain.handle("horarios:campanyas:guardar", (_e, campanya) => campanyas_guardar(campanya));
  ipcMain.handle("horarios:campanyas:eliminar", (_e, id: string) => campanyas_eliminar(id));
  ipcMain.handle("horarios:campanyas:eliminarAlumno", (_e, campanyaId: string, clave: string) => campanyas_eliminar_alumno(campanyaId, clave));

  ipcMain.handle("assets:solicitudCambioGrupoBase64", async (): Promise<string | null> => {
    try {
      const pdfPath = app.isPackaged
        ? path.join(process.resourcesPath, "SolicitudCambioGrupo.pdf")
        : path.join(process.env.APP_ROOT!, "SolicitudCambioGrupo.pdf");
      const buf = fs.readFileSync(pdfPath);
      return buf.toString("base64");
    } catch {
      return null;
    }
  });

  ipcMain.handle(
    "informe:exportar",
    async (_e, payload: { contenidoBase64: string; nombreArchivo: string; extension: "csv" | "xlsx" | "html" | "json" }): Promise<string | null> => {
      const { contenidoBase64, nombreArchivo, extension } = payload;
      const filters =
        extension === "xlsx"
          ? [{ name: "Excel", extensions: ["xlsx"] }]
          : extension === "html"
            ? [{ name: "HTML", extensions: ["html"] }]
            : extension === "json"
              ? [{ name: "JSON", extensions: ["json"] }]
              : [{ name: "CSV", extensions: ["csv"] }];
      const safe = nombreArchivo.replace(/[\\/:*?"<>|]/g, "_");
      const res = await dialog.showSaveDialog({
        title: "Exportar informe",
        defaultPath: `${safe}.${extension}`,
        filters,
      });
      if (res.canceled || !res.filePath) return null;
      const buf = Buffer.from(contenidoBase64, "base64");
      try {
        fs.writeFileSync(res.filePath, buf);
      } catch (err) {
        // En Windows, si el archivo destino está abierto (p.ej. en Excel) queda
        // bloqueado y la escritura falla con EBUSY/EPERM/EACCES. Lo mapeamos a un
        // sentinel que el preload traduce a un mensaje claro para el usuario.
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === "EBUSY" || code === "EPERM" || code === "EACCES") {
          throw new Error("EXCEL_FILE_LOCKED");
        }
        throw err;
      }
      return res.filePath;
    },
  );

  ipcMain.handle(
    "pdf:generarPdfBase64",
    (_e, payload: { html: string; landscape?: boolean }) => generarPdfBase64(payload),
  );

  ipcMain.handle(
    "pdf:printHtml",
    async (
      _e,
      payload: { html: string },
    ): Promise<{ success: boolean; error?: string }> => {
      const printWin = new BrowserWindow({
        show: false,
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });

      // Mismo motivo que en pdf:generarPdfBase64: data: URL grandes → ERR_INVALID_URL.
      const tmpHtmlPath = path.join(
        app.getPath("temp"),
        `pdfprint_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.html`,
      );
      fs.writeFileSync(tmpHtmlPath, payload.html, "utf-8");

      const cleanup = () => {
        try {
          if (!printWin.isDestroyed()) printWin.destroy();
        } catch {
          /* empty */
        }
        try {
          fs.unlinkSync(tmpHtmlPath);
        } catch {
          /* empty */
        }
      };

      try {
        await printWin.loadFile(tmpHtmlPath);
      } catch (err) {
        cleanup();
        return { success: false, error: (err as Error).message };
      }

      return await new Promise((resolve) => {
        printWin.webContents.print(
          { silent: false, printBackground: true },
          (success, failureReason) => {
            cleanup();
            resolve({ success, error: success ? undefined : failureReason });
          },
        );
      });
    },
  );

  ipcMain.handle(
    "pdf:registerBlob",
    (_e, payload: { base64: string }): { id: string; url: string } => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const buf = Buffer.from(payload.base64, "base64");
      console.log("[PDF DEBUG] registerBlob - base64 length:", payload.base64.length, "buffer length:", buf.length);
      pdfBlobs.set(id, buf);
      console.log("[PDF DEBUG] pdfBlobs now has", pdfBlobs.size, "entries");
      console.log("[PDF DEBUG] Generated URL:", `localpdf://${id}`);
      return { id, url: `localpdf://${id}` };
    },
  );

  ipcMain.handle("pdf:unregisterBlob", (_e, payload: { id: string }): void => {
    pdfBlobs.delete(payload.id);
  });

  // PDF de la ficha en una ventana aparte (disposición B, para un segundo
  // monitor). Una sola ventana que se reutiliza: al cambiar de alumno se le
  // carga el PDF nuevo. Si el usuario la cierra, la ficha lo vuelve a acoplar.
  ipcMain.handle(
    "pdf:ventanaAparte:abrir",
    (_e, payload: { base64: string | null; titulo: string }): void => {
      // Sin PDF (la ficha elegida no lo tiene): la ventana lo dice en vez de
      // seguir mostrando el del alumno anterior.
      const id = payload.base64 ? `aparte-${Date.now()}-${Math.random().toString(36).slice(2)}` : null;
      if (id && payload.base64) pdfBlobs.set(id, Buffer.from(payload.base64, "base64"));
      const anterior = pdfAparteId;
      pdfAparteId = id;
      const titulo = payload.titulo || "Solicitud en PDF";
      if (!pdfAparteWin || pdfAparteWin.isDestroyed()) {
        // En el otro monitor, si lo hay (el que no tiene la ventana principal),
        // ocupando su zona útil; con un solo monitor, una ventana normal.
        const principal = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
        const otro = screen.getAllDisplays().find((d) => d.id !== principal.id);
        pdfAparteWin = new BrowserWindow({
          ...(otro
            ? { ...otro.workArea }
            : { width: 900, height: 1000 }),
          minWidth: 360,
          minHeight: 360,
          title: titulo,
          autoHideMenuBar: true,
          icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
          webPreferences: { contextIsolation: true, nodeIntegration: false, plugins: true },
        });
        // El visor pondría el nombre interno del fichero: se mantiene el nuestro.
        pdfAparteWin.on("page-title-updated", (ev) => ev.preventDefault());
        if (otro) pdfAparteWin.maximize();
        pdfAparteWin.on("closed", () => {
          pdfAparteWin = null;
          if (pdfAparteId) pdfBlobs.delete(pdfAparteId);
          pdfAparteId = null;
          if (win && !win.isDestroyed()) {
            win.webContents.send("pdf:ventanaAparte:cerrada");
            // Que la ficha vuelva a pintarse delante (el visor se monta de nuevo).
            if (!win.isMinimized()) win.focus();
          }
        });
      } else {
        pdfAparteWin.setTitle(titulo);
      }
      if (id) {
        void pdfAparteWin.loadURL(`localpdf://${id}#view=FitH`);
      } else {
        const html =
          '<!doctype html><meta charset="utf-8"><body style="margin:0;height:100vh;display:flex;' +
          "align-items:center;justify-content:center;font:15px 'Segoe UI',sans-serif;" +
          'background:#f7f1e8;color:#75624f">Esta ficha no tiene PDF.</body>';
        void pdfAparteWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      }
      if (anterior) pdfBlobs.delete(anterior);
    },
  );

  ipcMain.handle("pdf:ventanaAparte:cerrar", (): void => {
    if (pdfAparteWin && !pdfAparteWin.isDestroyed()) pdfAparteWin.close();
  });

  ipcMain.handle(
    "pdf:guardar",
    async (
      _e,
      payload: { base64: string; fileName: string },
    ): Promise<{ success: boolean; filePath?: string; error?: string }> => {
      try {
        const safe = (payload.fileName || "documento.pdf").replace(
          /[\\/:*?"<>|]/g,
          "_",
        );
        const { filePath, canceled } = await dialog.showSaveDialog({
          defaultPath: safe,
          filters: [{ name: "PDF", extensions: ["pdf"] }],
        });
        if (canceled || !filePath) return { success: false };
        const buf = Buffer.from(payload.base64, "base64");
        fs.writeFileSync(filePath, buf);
        return { success: true, filePath };
      } catch (err) {
        return { success: false, error: (err as Error).message };
      }
    },
  );

  ipcMain.handle("pdf:getImpresoras", async () => {
    try {
      if (!win) return [];
      const printers = await win.webContents.getPrintersAsync();
      return printers.map((p: Electron.PrinterInfo) => ({
        name: p.name,
        displayName: p.displayName,
        isDefault: p.isDefault,
      }));
    } catch {
      return [];
    }
  });

  // Convierte una expresión de páginas ("1,2", "1-3,5") en una lista de índices
  // de página (base 0), en el orden indicado y sin duplicados. Devuelve undefined
  // si no hay nada que filtrar (= imprimir todas). No usamos pageRanges de
  // Electron porque solo respeta el primer rango; en su lugar filtramos el PDF.
  function parsearPaginasAIndices(str: string): number[] | undefined {
    if (!str.trim()) return undefined;
    const indices: number[] = [];
    const vistos = new Set<number>();
    for (const parte of str.split(",")) {
      const segmentos = parte.trim().split("-");
      const a = parseInt(segmentos[0].trim(), 10);
      if (isNaN(a) || a < 1) continue;
      const b = segmentos.length > 1 ? parseInt(segmentos[1].trim(), 10) : a;
      const desde = isNaN(b) ? a : b;
      const lo = Math.min(a, desde);
      const hi = Math.max(a, desde);
      for (let p = lo; p <= hi; p++) {
        const idx = p - 1;
        if (!vistos.has(idx)) {
          vistos.add(idx);
          indices.push(idx);
        }
      }
    }
    return indices.length > 0 ? indices : undefined;
  }

  ipcMain.handle(
    "pdf:printConOpciones",
    async (
      _e,
      payload: {
        base64: string;
        impresora?: string;
        paginas?: string;
        dosCaras?: "simplex" | "longEdge" | "shortEdge";
        copias?: number;
      },
    ): Promise<{ success: boolean; error?: string }> => {
      // Recibimos el PDF ya generado por el renderer (@react-pdf/renderer), que
      // pagina correctamente en varias hojas. NO usamos la plantilla HTML con
      // `zoom`, porque printToPDF la colapsaba a una sola página.
      let printWin: BrowserWindow | null = null;
      let tmpPath: string | undefined;

      const cleanup = () => {
        try {
          if (printWin && !printWin.isDestroyed()) printWin.destroy();
        } catch {
          /* empty */
        }
        if (tmpPath) {
          try {
            fs.unlinkSync(tmpPath);
          } catch {
            /* empty */
          }
        }
      };

      let pdfBuffer: Buffer;
      try {
        pdfBuffer = Buffer.from(payload.base64, "base64");
      } catch (err) {
        cleanup();
        return { success: false, error: (err as Error).message };
      }

      // Si el usuario pidió páginas concretas, filtramos el PDF nosotros mismos
      // (pdf-lib) en lugar de usar pageRanges de Electron, que solo respeta el
      // primer rango. Así funcionan también las páginas sueltas no contiguas.
      const indices = payload.paginas
        ? parsearPaginasAIndices(payload.paginas)
        : undefined;
      try {
        const { PDFDocument } = await import("pdf-lib");
        const src = await PDFDocument.load(pdfBuffer);
        const total = src.getPageCount();
        console.log(
          `[PRINT] PDF generado: ${total} pág. | solicitado: "${payload.paginas ?? "(todas)"}" | índices:`,
          indices,
        );
        if (indices) {
          const validos = indices.filter((i) => i >= 0 && i < total);
          if (validos.length > 0) {
            const out = await PDFDocument.create();
            const copiadas = await out.copyPages(src, validos);
            copiadas.forEach((p) => out.addPage(p));
            pdfBuffer = Buffer.from(await out.save());
            console.log(
              `[PRINT] Tras filtrar: ${out.getPageCount()} pág. (índices válidos:`,
              validos,
              ")",
            );
          } else {
            console.log("[PRINT] Ningún índice válido; se imprime el PDF completo.");
          }
        }
      } catch (err) {
        cleanup();
        return { success: false, error: (err as Error).message };
      }

      try {
        tmpPath = path.join(
          app.getPath("temp"),
          `print_${Date.now()}_${Math.random().toString(36).slice(2)}.pdf`,
        );
        fs.writeFileSync(tmpPath, pdfBuffer);

        // Importante: el visor PDF de Chromium solo renderiza (y por tanto solo
        // imprime) todas las páginas si la ventana está realmente pintada. En una
        // ventana oculta (show:false) suele imprimir solo la 1ª. La creamos
        // visible pero fuera de pantalla y transparente para que pinte sin molestar.
        printWin = new BrowserWindow({
          show: false,
          x: -32000,
          y: -32000,
          width: 820,
          height: 1100,
          frame: false,
          skipTaskbar: true,
          focusable: false,
          opacity: 0,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            plugins: true,
            backgroundThrottling: false,
          },
        });
        await printWin.loadFile(tmpPath);
        printWin.showInactive();
      } catch (err) {
        cleanup();
        return { success: false, error: (err as Error).message };
      }

      return await new Promise((resolve) => {
        // El PDF ya contiene solo las páginas elegidas, así que imprimimos todo
        // (sin pageRanges).
        const options: Electron.WebContentsPrintOptions = {
          silent: true,
          printBackground: true,
          ...(payload.impresora ? { deviceName: payload.impresora } : {}),
          ...(payload.dosCaras ? { duplexMode: payload.dosCaras } : {}),
          ...(payload.copias && payload.copias > 1
            ? { copies: payload.copias }
            : {}),
        };

        // El callback de webContents.print() sobre un PDF cargado en el visor de
        // Chromium NO siempre se dispara, lo que dejaría la promesa colgada (y el
        // botón en "Enviando…" para siempre). Resolvemos una sola vez, ya sea por
        // el callback o por un margen de seguridad, y limpiamos con un pequeño
        // retraso para que el trabajo termine de enviarse a la cola de impresión.
        let settled = false;
        const finish = (success: boolean, error?: string) => {
          if (settled) return;
          settled = true;
          setTimeout(cleanup, 1500);
          resolve({ success, error });
        };

        // El visor PDF de Chromium se carga de forma asíncrona tras loadFile; le
        // damos un margen para que termine de renderizar antes de imprimir.
        setTimeout(() => {
          if (!printWin || printWin.isDestroyed()) {
            finish(false, "Ventana de impresión cerrada");
            return;
          }
          printWin.webContents.print(options, (success, failureReason) => {
            finish(success, success ? undefined : failureReason);
          });
        }, 800);

        // Fallback: si el callback no llega (quirk del visor PDF), damos por
        // enviado el trabajo tras un margen razonable para no colgar la UI.
        setTimeout(() => finish(true), 6000);
      });
    },
  );

  // Imprime un PDF ya existente (p. ej. el descargado de Dataverse) en silencio,
  // aplicando el intervalo de páginas. Usa pdf-to-printer (SumatraPDF) porque
  // webContents.print() no imprime de forma fiable un PDF ya renderizado.
  ipcMain.handle(
    "pdf:printPdfConOpciones",
    async (
      _e,
      payload: {
        base64: string;
        fileName?: string;
        impresora?: string;
        paginas?: string;
        dosCaras?: "simplex" | "longEdge" | "shortEdge";
        copias?: number;
      },
    ): Promise<{ success: boolean; error?: string }> => {
      const safe = (payload.fileName || "documento.pdf").replace(
        /[\\/:*?"<>|]/g,
        "_",
      );
      const tmpPath = path.join(
        app.getPath("temp"),
        `printpdf_${Date.now()}_${safe}`,
      );

      try {
        fs.writeFileSync(tmpPath, Buffer.from(payload.base64, "base64"));
      } catch (err) {
        return { success: false, error: (err as Error).message };
      }

      // Normaliza el intervalo al formato de SumatraPDF: "1-3,5" (1-based).
      const pages = payload.paginas?.replace(/\s+/g, "") || undefined;

      // Mapea la doble cara a las opciones de pdf-to-printer.
      const side =
        payload.dosCaras === "longEdge"
          ? "duplex"
          : payload.dosCaras === "shortEdge"
            ? "duplexshort"
            : "simplex";

      try {
        const ptp = (await import(
          "pdf-to-printer"
        )) as unknown as typeof import("pdf-to-printer") & {
          default?: typeof import("pdf-to-printer");
        };
        const print = ptp.print ?? ptp.default?.print;
        if (!print) throw new Error("pdf-to-printer no disponible");

        await print(tmpPath, {
          ...(payload.impresora ? { printer: payload.impresora } : {}),
          ...(pages ? { pages } : {}),
          side,
          ...(payload.copias && payload.copias > 1
            ? { copies: payload.copias }
            : {}),
        });
        return { success: true };
      } catch (err) {
        return { success: false, error: (err as Error).message };
      } finally {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          /* empty */
        }
      }
    },
  );

  ipcMain.handle(
    "pdf:openForPrint",
    async (
      _e,
      payload: { base64: string; fileName: string },
    ): Promise<{ success: boolean; error?: string }> => {
      try {
        const buf = Buffer.from(payload.base64, "base64");
        const safe = (payload.fileName || "documento.pdf").replace(
          /[\\/:*?"<>|]/g,
          "_",
        );
        const tmpPath = path.join(
          app.getPath("temp"),
          `print_${Date.now()}_${safe}`,
        );
        fs.writeFileSync(tmpPath, buf);

        const viewWin = new BrowserWindow({
          width: 900,
          height: 1000,
          title: payload.fileName || "Imprimir PDF",
          autoHideMenuBar: true,
          icon: path.join(
            process.env.APP_ROOT || __dirname,
            "PergaminoIcon.ico",
          ),
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            plugins: true,
          },
        });

        viewWin.on("closed", () => {
          try {
            fs.unlinkSync(tmpPath);
          } catch {
            /* empty */
          }
          // Al cerrar una ventana hija, Windows devuelve el foco de teclado a la
          // ventana principal pero Chromium no siempre reactiva el foco del campo
          // en el que estaba el cursor: forzamos el refoco para evitar que los
          // campos de texto/búsqueda queden "sordos" hasta el siguiente clic.
          if (win && !win.isDestroyed()) {
            win.focus();
            win.webContents.focus();
          }
        });

        await viewWin.loadFile(tmpPath);
        return { success: true };
      } catch (err) {
        return { success: false, error: (err as Error).message };
      }
    },
  );

  // ── Diálogo nativo de corrección de horarios ────────────────────────────────
  // Abre una ventana modal OS separada con la UI de corrección de colisiones.
  // Devuelve las correcciones como JSON (array de entradas de Map) o null si
  // el usuario cancela / cierra la ventana.
  ipcMain.handle(
    "horarios:abrirDialogoCorreccion",
    async (_e, filasConErrorJSON: string): Promise<string | null> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(filasConErrorJSON));

      return new Promise<string | null>((resolve) => {
        dialogResolvers.set(dialogId, resolve);

        const dialogWin = new BrowserWindow({
          width: 720,
          height: 640,
          minWidth: 520,
          minHeight: 400,
          title: "Valores fuera de lista — Horarios",
          icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
          autoHideMenuBar: true,
          parent: win ?? undefined,
          modal: true,
          webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
          },
        });

        const cleanup = (result: string | null) => {
          dialogData.delete(dialogId);
          dialogResolvers.delete(dialogId);
          if (!dialogWin.isDestroyed()) dialogWin.destroy();
          resolve(result);
        };

        // Si el usuario cierra la ventana directamente → cancelar
        dialogWin.on("closed", () => {
          if (dialogResolvers.has(dialogId)) cleanup(null);
          // Reactivar el foco de la ventana principal (ver comentario en viewWin).
          if (win && !win.isDestroyed()) {
            win.focus();
            win.webContents.focus();
          }
        });

        const hash = `dialog-correccion?id=${encodeURIComponent(dialogId)}`;
        if (VITE_DEV_SERVER_URL) {
          dialogWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
        } else {
          dialogWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
        }
      });
    },
  );

  // ── Ventana nativa flotante de envío de horario por email ───────────────────
  // Abre una BrowserWindow del SO (con marco nativo: mover, redimensionar,
  // minimizar/maximizar/cerrar) con la UI de envío. La ventana es autónoma:
  // carga el horario y realiza el envío por sí misma. No devuelve resultado.
  ipcMain.handle(
    "horarios:abrirDialogoEnviar",
    async (_e, payloadJSON: string): Promise<void> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(payloadJSON));

      const enviarWin = new BrowserWindow({
        width: 540,
        height: 680,
        minWidth: 420,
        minHeight: 360,
        title: "Enviar horario por email",
        icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
        autoHideMenuBar: true,
        parent: win ?? undefined,
        webPreferences: {
          preload: path.join(__dirname, "preload.js"),
          contextIsolation: true,
          nodeIntegration: false,
        },
      });

      enviarWin.on("closed", () => {
        dialogData.delete(dialogId);
        // Reactivar el foco de la ventana principal (ver comentario en viewWin).
        if (win && !win.isDestroyed()) {
          win.focus();
          win.webContents.focus();
        }
      });

      const hash = `dialog-enviar-horario?id=${encodeURIComponent(dialogId)}`;
      if (VITE_DEV_SERVER_URL) {
        enviarWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
      } else {
        enviarWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
      }
    },
  );

  // ── Ventana nativa flotante de envío masivo (campaña) ───────────────────────
  // Abre una BrowserWindow del SO con la UI de campaña. Es autónoma: realiza el
  // envío masivo, guarda la campaña en el historial y avisa a la ventana
  // principal para que refresque el panel de historial.
  ipcMain.handle(
    "horarios:abrirDialogoEnviarCampanya",
    async (_e, payloadJSON: string): Promise<void> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(payloadJSON));

      const campWin = new BrowserWindow({
        width: 560,
        height: 760,
        minWidth: 440,
        minHeight: 400,
        title: "Enviar horarios por email",
        icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
        autoHideMenuBar: true,
        parent: win ?? undefined,
        webPreferences: {
          preload: path.join(__dirname, "preload.js"),
          contextIsolation: true,
          nodeIntegration: false,
        },
      });

      campWin.on("closed", () => {
        dialogData.delete(dialogId);
        // Reactivar el foco de la ventana principal (ver comentario en viewWin).
        if (win && !win.isDestroyed()) {
          win.focus();
          win.webContents.focus();
        }
      });

      const hash = `dialog-enviar-campanya?id=${encodeURIComponent(dialogId)}`;
      if (VITE_DEV_SERVER_URL) {
        campWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
      } else {
        campWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
      }
    },
  );

  // ── Ventana nativa flotante de correo al profesorado (Claustro / CCP) ────────
  // Autónoma como la de campaña: recibe los destinatarios ya calculados en la
  // pestaña Profesorado y hace el envío por sí misma. No devuelve resultado.
  ipcMain.handle(
    "profesorado:abrirDialogoEnviarCorreo",
    async (_e, payloadJSON: string): Promise<void> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(payloadJSON));

      const correoWin = new BrowserWindow({
        width: 620,
        height: 820,
        minWidth: 460,
        minHeight: 420,
        title: "Enviar correo al profesorado",
        icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
        autoHideMenuBar: true,
        parent: win ?? undefined,
        webPreferences: {
          preload: path.join(__dirname, "preload.js"),
          contextIsolation: true,
          nodeIntegration: false,
        },
      });

      correoWin.on("closed", () => {
        dialogData.delete(dialogId);
        // Reactivar el foco de la ventana principal (ver comentario en viewWin).
        if (win && !win.isDestroyed()) {
          win.focus();
          win.webContents.focus();
        }
      });

      const hash = `dialog-enviar-profesorado?id=${encodeURIComponent(dialogId)}`;
      if (VITE_DEV_SERVER_URL) {
        correoWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
      } else {
        correoWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
      }
    },
  );

  // ── Ventana nativa modal de alta manual de un profesor ──────────────────────
  // Sustituye a window.prompt(), que Electron no admite. Devuelve la ficha
  // rellenada como JSON o null si se cancela / cierra la ventana.
  ipcMain.handle(
    "profesorado:abrirDialogoNuevo",
    async (_e, payloadJSON: string): Promise<string | null> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(payloadJSON));

      return new Promise<string | null>((resolve) => {
        dialogResolvers.set(dialogId, resolve);

        const nuevoWin = new BrowserWindow({
          width: 460,
          height: 680,
          minWidth: 380,
          minHeight: 420,
          title: "Nuevo profesor",
          icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
          autoHideMenuBar: true,
          parent: win ?? undefined,
          modal: true,
          webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
          },
        });

        nuevoWin.on("closed", () => {
          if (dialogResolvers.has(dialogId)) {
            dialogData.delete(dialogId);
            dialogResolvers.delete(dialogId);
            resolve(null);
          }
          // Reactivar el foco de la ventana principal (ver comentario en viewWin).
          if (win && !win.isDestroyed()) {
            win.focus();
            win.webContents.focus();
          }
        });

        const hash = `dialog-nuevo-profesor?id=${encodeURIComponent(dialogId)}`;
        if (VITE_DEV_SERVER_URL) {
          nuevoWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
        } else {
          nuevoWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
        }
      });
    },
  );

  // ── Ventana nativa modal: quién forma el Claustro y la CCP ───────────────────
  // Devuelve los retoques (ComposicionGrupos) como JSON o null si se cancela.
  ipcMain.handle(
    "profesorado:abrirDialogoGrupos",
    async (_e, payloadJSON: string): Promise<string | null> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(payloadJSON));

      return new Promise<string | null>((resolve) => {
        dialogResolvers.set(dialogId, resolve);

        const gruposWin = new BrowserWindow({
          width: 900,
          height: 760,
          minWidth: 620,
          minHeight: 460,
          title: "Claustro y CCP — Profesorado",
          icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
          autoHideMenuBar: true,
          parent: win ?? undefined,
          modal: true,
          webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
          },
        });

        gruposWin.on("closed", () => {
          if (dialogResolvers.has(dialogId)) {
            dialogData.delete(dialogId);
            dialogResolvers.delete(dialogId);
            resolve(null);
          }
          // Reactivar el foco de la ventana principal (ver comentario en viewWin).
          if (win && !win.isDestroyed()) {
            win.focus();
            win.webContents.focus();
          }
        });

        const hash = `dialog-grupos-profesorado?id=${encodeURIComponent(dialogId)}`;
        if (VITE_DEV_SERVER_URL) {
          gruposWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
        } else {
          gruposWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
        }
      });
    },
  );

  // ── Ventana nativa modal: horario complementario desde los PDF ───────────────
  // Devuelve el horario complementario del curso (ComplementarioCurso) como
  // JSON o null si se cancela.
  ipcMain.handle(
    "profesorado:abrirDialogoComplementario",
    async (_e, payloadJSON: string): Promise<string | null> => {
      const dialogId = crypto.randomUUID();
      dialogData.set(dialogId, JSON.parse(payloadJSON));

      return new Promise<string | null>((resolve) => {
        dialogResolvers.set(dialogId, resolve);

        const compWin = new BrowserWindow({
          width: 1180,
          height: 820,
          minWidth: 760,
          minHeight: 480,
          title: "Horario complementario — Profesorado",
          icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
          autoHideMenuBar: true,
          parent: win ?? undefined,
          modal: true,
          webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
          },
        });

        compWin.on("closed", () => {
          if (dialogResolvers.has(dialogId)) {
            dialogData.delete(dialogId);
            dialogResolvers.delete(dialogId);
            resolve(null);
          }
          // Reactivar el foco de la ventana principal (ver comentario en viewWin).
          if (win && !win.isDestroyed()) {
            win.focus();
            win.webContents.focus();
          }
        });

        const hash = `dialog-horario-complementario?id=${encodeURIComponent(dialogId)}`;
        if (VITE_DEV_SERVER_URL) {
          compWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
        } else {
          compWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
        }
      });
    },
  );

  // ── Centro de Ayuda ─────────────────────────────────────────────────────────
  // Una sola ventana, autónoma y no modal: se puede tener al lado de la app.
  // Si ya está abierta, se trae delante y salta al artículo pedido.
  ipcMain.handle(
    "ayuda:abrir",
    (_e, opciones?: { articulo?: string; perfil?: string }): void => {
      const articulo =
        typeof opciones?.articulo === "string" && /^[A-Z]{3}-\d{2}$/.test(opciones.articulo)
          ? opciones.articulo
          : "";
      const perfil = opciones?.perfil === "sololectura" ? "sololectura" : "admin";

      if (ayudaWin && !ayudaWin.isDestroyed()) {
        if (ayudaWin.isMinimized()) ayudaWin.restore();
        ayudaWin.show();
        ayudaWin.focus();
        ayudaWin.webContents.send("ayuda:ir", { articulo, perfil });
        return;
      }

      ayudaWin = new BrowserWindow({
        width: 1180,
        height: 820,
        minWidth: 520,
        minHeight: 420,
        title: "Centro de Ayuda",
        icon: path.join(process.env.APP_ROOT || __dirname, "PergaminoIcon.ico"),
        autoHideMenuBar: true,
        webPreferences: {
          preload: path.join(__dirname, "preload.js"),
          contextIsolation: true,
          nodeIntegration: false,
        },
      });
      // Los enlaces a páginas de fuera se abren en el navegador, nunca en la app.
      ayudaWin.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith("https://")) void shell.openExternal(url);
        return { action: "deny" };
      });
      ayudaWin.on("closed", () => {
        ayudaWin = null;
      });

      const hash = `dialog-ayuda?articulo=${articulo}&perfil=${perfil}`;
      if (VITE_DEV_SERVER_URL) {
        void ayudaWin.loadURL(`${VITE_DEV_SERVER_URL}#${hash}`);
      } else {
        void ayudaWin.loadFile(path.join(RENDERER_DIST, "index.html"), { hash });
      }
    },
  );

  // Guarda la ayuda como un único archivo .html (lo arma la ventana de ayuda).
  ipcMain.handle("ayuda:guardarHtml", async (e, html: string): Promise<string | null> => {
    if (typeof html !== "string" || !html.startsWith("<!DOCTYPE html>")) return null;
    const padre = BrowserWindow.fromWebContents(e.sender);
    const opciones = {
      title: "Guardar la ayuda como HTML",
      defaultPath: "ayuda-gestion-matriculas.html",
      filters: [{ name: "Página web", extensions: ["html"] }],
    };
    const res = padre
      ? await dialog.showSaveDialog(padre, opciones)
      : await dialog.showSaveDialog(opciones);
    if (res.canceled || !res.filePath) return null;
    fs.writeFileSync(res.filePath, html, { encoding: "utf-8" });
    return res.filePath;
  });

  // La ventana de campaña avisa de que guardó una campaña → refrescar historial.
  ipcMain.handle("horarios:campanyaGuardadaNotificar", (): void => {
    if (win && !win.isDestroyed()) {
      win.webContents.send("horarios:campanyaGuardada");
    }
  });

  // Llamado por la ventana de diálogo para obtener los datos de su sesión.
  ipcMain.handle("horarios:dialogoGetData", (_e, dialogId: string): string | null => {
    const data = dialogData.get(dialogId);
    return data !== undefined ? JSON.stringify(data) : null;
  });

  // Llamado por la ventana de diálogo cuando el usuario confirma las correcciones.
  ipcMain.handle("horarios:dialogoConfirmar", (_e, dialogId: string, correccionesJSON: string): void => {
    const resolver = dialogResolvers.get(dialogId);
    if (resolver) {
      dialogData.delete(dialogId);
      dialogResolvers.delete(dialogId);
      resolver(correccionesJSON);
    }
  });

  // Llamado por la ventana de diálogo cuando el usuario cancela.
  ipcMain.handle("horarios:dialogoCancelar", (_e, dialogId: string): void => {
    const resolver = dialogResolvers.get(dialogId);
    if (resolver) {
      dialogData.delete(dialogId);
      dialogResolvers.delete(dialogId);
      resolver(null);
    }
  });
}

app.whenReady().then(() => {
  protocol.handle("localpdf", (request) => {
    const url = request.url;
    // El ID está en el hostname: localpdf://<id>  (pathname sería siempre "/")
    const id = new URL(url).hostname;
    console.log("[PDF DEBUG] protocol handle - url:", url, "extracted id:", id);
    console.log("[PDF DEBUG] pdfBlobs has", pdfBlobs.size, "entries, keys:", [...pdfBlobs.keys()]);
    const buf = pdfBlobs.get(id);
    if (!buf) {
      console.log("[PDF DEBUG] buf not found for id:", id);
      return new Response("Not found", { status: 404 });
    }
    console.log("[PDF DEBUG] buf found, length:", buf.length);
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: { "content-type": "application/pdf" },
    });
  });
  void vaciarCacheDeCodigoSiSobra(session.defaultSession);
  limpiarRespaldosPrevios(); // _pre-restore: solo la última copia, y 30 días
  registerIpcHandlers();
  cursosMigrarLegacy();
  cursosMigrarPdfAFicheros(); // one-shot: extrae _pdfBase64 del JSON a ficheros sueltos
  createWindow();
  iniciarActualizador((estado) => {
    if (win && !win.isDestroyed()) win.webContents.send("actualizacion:cambio", estado);
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
  win = null;
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
