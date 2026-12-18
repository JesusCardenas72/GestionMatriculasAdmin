import { contextBridge, ipcRenderer, webFrame } from "electron";
import type { AppConfig } from "./config-store";
import type { CursoConocido } from "./cursos-store";
import type { ConfigInforme, MatriculaLocal } from "../src/api/types";
import type { CampanyaEnvio } from "../src/horarios/types";
import type { AsistenteTemporalesEstado, TemporalesCursoConfig } from "./temporales-store";
import type {
  BackupInventario,
  BackupSeleccion,
  BackupResumen,
  BackupManifest,
  RestauracionModo,
  RestauracionResumen,
} from "./backup-store";
import type {
  ComplementarioCurso,
  ConfigFirmas,
  ComposicionGrupos,
  Profesor,
  ProfesoradoStore,
} from "./profesorado-store";
import type {
  DecisionesNotasGuardadas,
  NotasAnterioresGuardadas,
} from "./notas-anteriores-store";
import type { PagoFraccionado, PagosFraccionados } from "./pagos-fraccionados-store";

import type { EstadoActualizacion } from "./actualizador";
import type { FirmaCertificado } from "./certificado-store";
import type { PlantillaCorreo } from "../src/utils/temasCorreo";

const adminAPI = {
  getVersion: (): Promise<string> => ipcRenderer.invoke("app:getVersion"),
  actualizacion: {
    estado: (): Promise<EstadoActualizacion> => ipcRenderer.invoke("actualizacion:estado"),
    instalar: (): Promise<void> => ipcRenderer.invoke("actualizacion:instalar"),
    onCambio: (cb: (estado: EstadoActualizacion) => void): (() => void) => {
      const listener = (_e: unknown, estado: EstadoActualizacion) => cb(estado);
      ipcRenderer.on("actualizacion:cambio", listener);
      return () => ipcRenderer.removeListener("actualizacion:cambio", listener);
    },
  },
  config: {
    has: (): Promise<boolean> => ipcRenderer.invoke("config:has"),
    load: (): Promise<AppConfig | null> => ipcRenderer.invoke("config:load"),
    save: (cfg: AppConfig): Promise<void> =>
      ipcRenderer.invoke("config:save", cfg),
    clear: (): Promise<void> => ipcRenderer.invoke("config:clear"),
    export: (): Promise<string | null> => ipcRenderer.invoke("config:export"),
    import: (): Promise<AppConfig> => ipcRenderer.invoke("config:import"),
  },
  pdf: {
    printHtml: (
      html: string,
    ): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke("pdf:printHtml", { html }),
    generarBase64: (
      html: string,
      landscape?: boolean,
    ): Promise<{ success: boolean; base64?: string; error?: string }> =>
      ipcRenderer.invoke("pdf:generarPdfBase64", { html, landscape }),
    guardar: (
      base64: string,
      fileName: string,
    ): Promise<{ success: boolean; filePath?: string; error?: string }> =>
      ipcRenderer.invoke("pdf:guardar", { base64, fileName }),
    openForPrint: (
      base64: string,
      fileName: string,
    ): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke("pdf:openForPrint", { base64, fileName }),
    registerBlob: (base64: string): Promise<{ id: string; url: string }> =>
      ipcRenderer.invoke("pdf:registerBlob", { base64 }),
    unregisterBlob: (id: string): Promise<void> =>
      ipcRenderer.invoke("pdf:unregisterBlob", { id }),
    /** PDF de la ficha en una ventana aparte (disposición B); la reutiliza si ya está abierta. */
    abrirVentanaAparte: (base64: string | null, titulo: string): Promise<void> =>
      ipcRenderer.invoke("pdf:ventanaAparte:abrir", { base64, titulo }),
    cerrarVentanaAparte: (): Promise<void> => ipcRenderer.invoke("pdf:ventanaAparte:cerrar"),
    /** Avisa cuando el usuario cierra la ventana aparte (la ficha vuelve a acoplar el PDF). */
    onVentanaAparteCerrada: (cb: () => void): (() => void) => {
      const listener = () => cb();
      ipcRenderer.on("pdf:ventanaAparte:cerrada", listener);
      return () => ipcRenderer.removeListener("pdf:ventanaAparte:cerrada", listener);
    },
    getImpresoras: (): Promise<
      { name: string; displayName: string; isDefault: boolean }[]
    > => ipcRenderer.invoke("pdf:getImpresoras"),
    printConOpciones: (payload: {
      base64: string;
      impresora?: string;
      paginas?: string;
      dosCaras?: "simplex" | "longEdge" | "shortEdge";
      copias?: number;
    }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke("pdf:printConOpciones", payload),
    printPdfConOpciones: (payload: {
      base64: string;
      fileName?: string;
      impresora?: string;
      paginas?: string;
      dosCaras?: "simplex" | "longEdge" | "shortEdge";
      copias?: number;
    }): Promise<{ success: boolean; error?: string }> =>
      ipcRenderer.invoke("pdf:printPdfConOpciones", payload),
  },
  backup: {
    inventario: (): Promise<BackupInventario> =>
      ipcRenderer.invoke("backup:inventario"),
    crear: (seleccion: BackupSeleccion): Promise<BackupResumen | null> =>
      ipcRenderer.invoke("backup:crear", seleccion),
    inspeccionar: (): Promise<{ zipPath: string; manifest: BackupManifest } | null> =>
      ipcRenderer.invoke("backup:inspeccionar"),
    restaurar: (
      zipPath: string,
      seleccion: BackupSeleccion,
      modo: RestauracionModo,
    ): Promise<RestauracionResumen> =>
      ipcRenderer.invoke("backup:restaurar", zipPath, seleccion, modo),
    onProgreso: (
      cb: (data: { fase: "guardar" | "restaurar"; percent: number }) => void,
    ): (() => void) => {
      const listener = (_e: unknown, data: { fase: "guardar" | "restaurar"; percent: number }) => cb(data);
      ipcRenderer.on("backup:progreso", listener);
      return () => ipcRenderer.removeListener("backup:progreso", listener);
    },
  },
  app: {
    relaunch: (): Promise<void> => ipcRenderer.invoke("app:relaunch"),
  },
  local: {
    listar: (): Promise<MatriculaLocal[]> =>
      ipcRenderer.invoke("local:listar"),
    guardar: (record: MatriculaLocal): Promise<void> =>
      ipcRenderer.invoke("local:guardar", record),
    actualizar: (
      localId: string,
      changes: Partial<MatriculaLocal>,
    ): Promise<MatriculaLocal | null> =>
      ipcRenderer.invoke("local:actualizar", localId, changes),
    eliminar: (localId: string): Promise<void> =>
      ipcRenderer.invoke("local:eliminar", localId),
    marcarSubida: (localId: string): Promise<void> =>
      ipcRenderer.invoke("local:marcarSubida", localId),
  },
  cursos: {
    listarConocidos: (): Promise<CursoConocido[]> =>
      ipcRenderer.invoke("cursos:listarConocidos"),
    listar: (curso: string): Promise<MatriculaLocal[]> =>
      ipcRenderer.invoke("cursos:listar", curso),
    guardar: (curso: string, record: MatriculaLocal): Promise<void> =>
      ipcRenderer.invoke("cursos:guardar", curso, record),
    actualizar: (
      curso: string,
      localId: string,
      changes: Partial<MatriculaLocal>,
    ): Promise<MatriculaLocal | null> =>
      ipcRenderer.invoke("cursos:actualizar", curso, localId, changes),
    eliminar: (curso: string, localId: string): Promise<void> =>
      ipcRenderer.invoke("cursos:eliminar", curso, localId),
    marcarSubida: (curso: string, localId: string): Promise<void> =>
      ipcRenderer.invoke("cursos:marcarSubida", curso, localId),
    archivar: (curso: string): Promise<void> =>
      ipcRenderer.invoke("cursos:archivar", curso),
    exportarBackup: (): Promise<{ curso: string; fileName: string }[] | null> =>
      ipcRenderer.invoke("cursos:exportarBackup"),
    importar: (): Promise<{ curso: string; importados: number; omitidos: number }[] | null> =>
      ipcRenderer.invoke("cursos:importar"),
    migrarLegacy: (): Promise<{ migrado: boolean; cursos: string[] }> =>
      ipcRenderer.invoke("cursos:migrarLegacy"),
    guardarPdf: (curso: string, localId: string, base64: string): Promise<boolean> =>
      ipcRenderer.invoke("cursos:guardarPdf", curso, localId, base64),
    leerPdf: (curso: string, localId: string): Promise<string | null> =>
      ipcRenderer.invoke("cursos:leerPdf", curso, localId),
    tienePdf: (curso: string, localId: string): Promise<boolean> =>
      ipcRenderer.invoke("cursos:tienePdf", curso, localId),
    tienePdfBatch: (curso: string, keys: string[]): Promise<Record<string, boolean>> =>
      ipcRenderer.invoke("cursos:tienePdfBatch", curso, keys),
    eliminarPdf: (curso: string, localId: string): Promise<void> =>
      ipcRenderer.invoke("cursos:eliminarPdf", curso, localId),
    fechaPdf: (curso: string, localId: string): Promise<number | null> =>
      ipcRenderer.invoke("cursos:fechaPdf", curso, localId),
    guardarVersionPdf: (curso: string, localId: string, base64: string): Promise<boolean> =>
      ipcRenderer.invoke("cursos:guardarVersionPdf", curso, localId, base64),
    contarVersionesPdf: (curso: string, localId: string): Promise<number> =>
      ipcRenderer.invoke("cursos:contarVersionesPdf", curso, localId),
    leerUltimaVersionPdf: (curso: string, localId: string): Promise<string | null> =>
      ipcRenderer.invoke("cursos:leerUltimaVersionPdf", curso, localId),
    descartarUltimaVersionPdf: (curso: string, localId: string): Promise<void> =>
      ipcRenderer.invoke("cursos:descartarUltimaVersionPdf", curso, localId),
    guardarLote: (curso: string, records: MatriculaLocal[]): Promise<void> =>
      ipcRenderer.invoke("cursos:guardarLote", curso, records),
  },
  cursoContext: {
    load: (): Promise<{ cursoSeleccionado: string } | null> =>
      ipcRenderer.invoke("cursoContext:load"),
    save: (data: { cursoSeleccionado: string }): Promise<void> =>
      ipcRenderer.invoke("cursoContext:save", data),
  },
  certificado: {
    /** Firma por defecto del certificado de horario (null = la de siempre). */
    firmaLoad: (): Promise<FirmaCertificado | null> =>
      ipcRenderer.invoke("certificado:firmaLoad"),
    firmaSave: (data: FirmaCertificado): Promise<void> =>
      ipcRenderer.invoke("certificado:firmaSave", data),
  },
  /** Plantillas del correo genérico (e-Mail's → Genérico), solo en este equipo. */
  plantillasCorreo: {
    listar: (): Promise<PlantillaCorreo[]> =>
      ipcRenderer.invoke("plantillasCorreo:listar"),
    guardar: (plantilla: PlantillaCorreo): Promise<void> =>
      ipcRenderer.invoke("plantillasCorreo:guardar", plantilla),
    eliminar: (id: string): Promise<void> =>
      ipcRenderer.invoke("plantillasCorreo:eliminar", id),
  },
  presets: {
    listar: (): Promise<ConfigInforme[]> =>
      ipcRenderer.invoke("presets:listar"),
    guardar: (preset: ConfigInforme): Promise<void> =>
      ipcRenderer.invoke("presets:guardar", preset),
    eliminar: (id: string): Promise<void> =>
      ipcRenderer.invoke("presets:eliminar", id),
    ocultosListar: (): Promise<string[]> =>
      ipcRenderer.invoke("presets:ocultosListar"),
    ocultarPredefinido: (id: string): Promise<void> =>
      ipcRenderer.invoke("presets:ocultarPredefinido", id),
    mostrarPredefinido: (id: string): Promise<void> =>
      ipcRenderer.invoke("presets:mostrarPredefinido", id),
    favoritosListar: (): Promise<string[]> =>
      ipcRenderer.invoke("presets:favoritosListar"),
    favoritoMarcar: (id: string): Promise<void> =>
      ipcRenderer.invoke("presets:favoritoMarcar", id),
    favoritoDesmarcar: (id: string): Promise<void> =>
      ipcRenderer.invoke("presets:favoritoDesmarcar", id),
    /** Botones de otras pestañas atados a un informe: nombre del botón → id del preset. */
    vinculosListar: (): Promise<Record<string, string>> =>
      ipcRenderer.invoke("presets:vinculosListar"),
    /** Ata un botón a un informe (`null` quita el vínculo). */
    vinculoFijar: (boton: string, presetId: string | null): Promise<void> =>
      ipcRenderer.invoke("presets:vinculoFijar", boton, presetId),
  },
  informe: {
    exportar: async (payload: {
      contenidoBase64: string;
      nombreArchivo: string;
      extension: "csv" | "xlsx" | "html" | "json";
    }): Promise<string | null> => {
      try {
        return await ipcRenderer.invoke("informe:exportar", payload);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        // El archivo destino está abierto en Excel (u otro programa) y Windows lo
        // tiene bloqueado. Lanzamos el mensaje limpio que verá el usuario.
        if (/EXCEL_FILE_LOCKED|EBUSY|EPERM|EACCES|resource busy or locked/i.test(msg)) {
          throw new Error(
            "Tiene abierto el archivo Excel. No podemos guardar en nuevo archivo hasta que cierres el que está abierto.",
          );
        }
        throw e;
      }
    },
    seleccionarArchivo: (extensiones: string[]): Promise<{ fileName: string; base64: string; path: string } | null> =>
      ipcRenderer.invoke("archivo:seleccionar", extensiones),
  },
  /** Notas del curso anterior (Delphos) y decisiones al comprobar matrículas, por curso. */
  notasAnteriores: {
    obtener: (curso: string): Promise<NotasAnterioresGuardadas | null> =>
      ipcRenderer.invoke("notasAnteriores:obtener", curso),
    guardar: (curso: string, datos: NotasAnterioresGuardadas): Promise<void> =>
      ipcRenderer.invoke("notasAnteriores:guardar", curso, datos),
    decisiones: (curso: string): Promise<DecisionesNotasGuardadas> =>
      ipcRenderer.invoke("notasAnteriores:decisiones", curso),
    /** `decision` null borra la decisión de esa matrícula. */
    guardarDecision: (
      curso: string,
      rowId: string,
      decision: unknown,
    ): Promise<DecisionesNotasGuardadas> =>
      ipcRenderer.invoke("notasAnteriores:guardarDecision", curso, rowId, decision),
  },
  /** 2.º pago de la tasa (pago fraccionado), por curso. Solo en este equipo. */
  pagosFraccionados: {
    obtener: (curso: string): Promise<PagosFraccionados> =>
      ipcRenderer.invoke("pagosFraccionados:obtener", curso),
    /** `pago` null quita la marca. Devuelve todas las marcas del curso. */
    marcar: (curso: string, clave: string, pago: PagoFraccionado | null): Promise<PagosFraccionados> =>
      ipcRenderer.invoke("pagosFraccionados:marcar", curso, clave, pago),
  },
  profesorado: {
    /** Ficha completa de todo el profesorado + fecha y archivo de la última carga. */
    obtener: (): Promise<ProfesoradoStore> => ipcRenderer.invoke("profesorado:obtener"),
    /** Guarda altas, bajas y ediciones a mano hechas desde la pantalla. */
    guardar: (profesores: Profesor[]): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:guardar", profesores),
    /** Borra del todo una ficha (y sus retoques de grupos, firmas y complementario). */
    borrar: (id: string): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:borrar", id),
    /** Reemplaza la lista entera (carga de archivo). Guarda copia de la anterior. */
    reemplazar: (
      profesores: Profesor[],
      origenArchivo: string | null,
    ): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:reemplazar", profesores, origenArchivo),
    /** Guarda quién forma el Claustro y la CCP. */
    guardarGrupos: (grupos: ComposicionGrupos): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:guardarGrupos", grupos),
    /** Sustituye toda la pestaña por una importación .json. Guarda copia de lo anterior. */
    importar: (store: ProfesoradoStore): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:importar", store),
    /** Pide dónde guardar y escribe el .json. Devuelve la ruta o null si se cancela. */
    exportarJson: (texto: string, nombreSugerido: string): Promise<string | null> =>
      ipcRenderer.invoke("profesorado:exportarJson", texto, nombreSugerido),
    /** Pide un .json y devuelve su texto; la validación la hace el renderer. */
    leerJson: (): Promise<{ fileName: string; texto: string } | null> =>
      ipcRenderer.invoke("profesorado:leerJson"),
    hayCopiaAnterior: (): Promise<boolean> =>
      ipcRenderer.invoke("profesorado:hayCopiaAnterior"),
    deshacerUltimaCarga: (): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:deshacerUltimaCarga"),
    /** Abre el diálogo y devuelve los bytes; el parseo lo hace el renderer. */
    seleccionarArchivo: (): Promise<{ fileName: string; base64: string; path: string } | null> =>
      ipcRenderer.invoke("profesorado:seleccionarArchivo"),
    /** Guarda el horario complementario de un curso (`null` lo borra). */
    guardarComplementario: (
      curso: string,
      datos: ComplementarioCurso | null,
    ): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:guardarComplementario", curso, datos),
    /** Guarda los firmantes por defecto de las hojas de firmas. */
    guardarFirmas: (firmas: ConfigFirmas): Promise<ProfesoradoStore> =>
      ipcRenderer.invoke("profesorado:guardarFirmas", firmas),
    /** Pide la carpeta de los PDF del horario complementario. */
    complementarioElegirCarpeta: (actual: string | null): Promise<string | null> =>
      ipcRenderer.invoke("profesorado:complementarioElegirCarpeta", actual),
    /** PDF de la carpeta con su fecha de modificación. */
    complementarioListar: (
      carpeta: string,
    ): Promise<
      { ok: true; archivos: { nombre: string; modificado: string }[] } | { ok: false; error: string }
    > => ipcRenderer.invoke("profesorado:complementarioListar", carpeta),
    /** Bytes (base64) de un PDF de la carpeta. */
    complementarioLeerPdf: (carpeta: string, nombre: string): Promise<string> =>
      ipcRenderer.invoke("profesorado:complementarioLeerPdf", carpeta, nombre),
    /** Abre el PDF con el visor del sistema. Devuelve "" o el mensaje de error. */
    complementarioAbrirPdf: (carpeta: string, nombre: string): Promise<string> =>
      ipcRenderer.invoke("profesorado:complementarioAbrirPdf", carpeta, nombre),
    /** Pide un PDF concreto (el rectificado) y devuelve sus bytes. */
    complementarioElegirPdf: (
      carpeta: string | null,
    ): Promise<{
      ruta: string;
      nombre: string;
      modificado: string;
      base64: string;
      enCarpeta: boolean;
    } | null> => ipcRenderer.invoke("profesorado:complementarioElegirPdf", carpeta),
    /** Copia a la carpeta un PDF de fuera. `existe` = ya hay otro con ese nombre. */
    complementarioCopiarPdf: (
      origen: string,
      carpeta: string,
      sobrescribir: boolean,
    ): Promise<
      { ok: true; nombre: string; modificado: string } | { ok: false; error: string; existe?: boolean }
    > => ipcRenderer.invoke("profesorado:complementarioCopiarPdf", origen, carpeta, sobrescribir),
  },
  horarios: {
    /** Nombres del profesorado en activo, derivados de `profesorado.json`. */
    profesoresGuardados: (): Promise<{ path: string | null; profesores: string[] }> =>
      ipcRenderer.invoke("horarios:profesoresGuardados"),
    /** Aplica una lista de nombres sobre las fichas (las ausentes se archivan). */
    profesoresGuardar: (lista: string[]): Promise<{ profesores: string[] }> =>
      ipcRenderer.invoke("horarios:profesoresGuardar", lista),
    cargarExcelRelleno: (): Promise<{ fileName: string; base64: string; path: string } | null> =>
      ipcRenderer.invoke("horarios:cargarExcelRelleno"),
    obtenerExcelPath: (): Promise<string | null> =>
      ipcRenderer.invoke("horarios:obtenerExcelPath"),
    eliminarExcelPath: (): Promise<void> =>
      ipcRenderer.invoke("horarios:eliminarExcelPath"),
    seleccionarExcelRelleno: (): Promise<{ fileName: string; base64: string; path: string } | null> =>
      ipcRenderer.invoke("horarios:seleccionarExcelRelleno"),
    leerExcelDesdeRuta: (filePath: string): Promise<{ fileName: string; base64: string; path: string } | null> =>
      ipcRenderer.invoke("horarios:leerExcelDesdeRuta", filePath),
    leerExcelGuardado: (): Promise<{ fileName: string; base64: string; path: string } | null> =>
      ipcRenderer.invoke("horarios:leerExcelGuardado"),
    data: {
      obtener: (curso: string): Promise<any> =>
        ipcRenderer.invoke("horarios:data:obtener", curso),
      guardar: (curso: string, data: any): Promise<void> =>
        ipcRenderer.invoke("horarios:data:guardar", curso, data),
      /** Una instantánea del historial con sus entradas (null si no existe). */
      snapshot: (curso: string, id: string): Promise<any> =>
        ipcRenderer.invoke("horarios:data:snapshot", curso, id),
      exportar: (curso: string): Promise<{ curso: string; snapshots: any[] }> =>
        ipcRenderer.invoke("horarios:data:exportar", curso),
      importar: (curso: string, json: { curso: string; snapshots: any[] }): Promise<{ importados: number }> =>
        ipcRenderer.invoke("horarios:data:importar", curso, json),
    },
    campanyas: {
      listar: (): Promise<CampanyaEnvio[]> =>
        ipcRenderer.invoke("horarios:campanyas:listar"),
      guardar: (campanya: CampanyaEnvio): Promise<void> =>
        ipcRenderer.invoke("horarios:campanyas:guardar", campanya),
      eliminar: (id: string): Promise<void> =>
        ipcRenderer.invoke("horarios:campanyas:eliminar", id),
      eliminarAlumno: (campanyaId: string, clave: string): Promise<void> =>
        ipcRenderer.invoke("horarios:campanyas:eliminarAlumno", campanyaId, clave),
    },
    docConfig: {
      obtener: (curso: string): Promise<Record<string, unknown> | null> =>
        ipcRenderer.invoke("horarios:docConfig:obtener", curso),
      guardar: (curso: string, config: Record<string, unknown> | null): Promise<void> =>
        ipcRenderer.invoke("horarios:docConfig:guardar", curso, config),
    },
  },
  temporales: {
    getConfig: (curso: string): Promise<TemporalesCursoConfig> =>
      ipcRenderer.invoke("temporales:getConfig", curso),
    setConfig: (curso: string, cfg: TemporalesCursoConfig): Promise<void> =>
      ipcRenderer.invoke("temporales:setConfig", curso, cfg),
    getAsistente: (curso: string): Promise<AsistenteTemporalesEstado | null> =>
      ipcRenderer.invoke("temporales:getAsistente", curso),
    setAsistente: (curso: string, estado: AsistenteTemporalesEstado | null): Promise<void> =>
      ipcRenderer.invoke("temporales:setAsistente", curso, estado),
  },
  dialogoCorreccion: {
    /** Abre la ventana nativa de corrección. Devuelve correcciones JSON o null si se cancela. */
    abrir: (filasConErrorJSON: string): Promise<string | null> =>
      ipcRenderer.invoke("horarios:abrirDialogoCorreccion", filasConErrorJSON),
    /** Solo para la ventana de diálogo: obtiene los datos de la sesión. */
    getData: (dialogId: string): Promise<string | null> =>
      ipcRenderer.invoke("horarios:dialogoGetData", dialogId),
    /** Solo para la ventana de diálogo: confirma con las correcciones. */
    confirmar: (dialogId: string, correccionesJSON: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoConfirmar", dialogId, correccionesJSON),
    /** Solo para la ventana de diálogo: cancela. */
    cancelar: (dialogId: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoCancelar", dialogId),
  },
  dialogoEnviarHorario: {
    /** Abre la ventana nativa flotante de envío de horario por email. */
    abrir: (payloadJSON: string): Promise<void> =>
      ipcRenderer.invoke("horarios:abrirDialogoEnviar", payloadJSON),
  },
  dialogoEnviarProfesorado: {
    /** Abre la ventana nativa de correo al profesorado (Claustro / CCP). */
    abrir: (payloadJSON: string): Promise<void> =>
      ipcRenderer.invoke("profesorado:abrirDialogoEnviarCorreo", payloadJSON),
  },
  dialogoNuevoProfesor: {
    /** Abre la ventana nativa de alta de un profesor. Devuelve la ficha JSON o null si se cancela. */
    abrir: (payloadJSON: string): Promise<string | null> =>
      ipcRenderer.invoke("profesorado:abrirDialogoNuevo", payloadJSON),
    /** Solo para la ventana de diálogo: obtiene los datos de la sesión. */
    getData: (dialogId: string): Promise<string | null> =>
      ipcRenderer.invoke("horarios:dialogoGetData", dialogId),
    /** Solo para la ventana de diálogo: confirma con la ficha rellenada. */
    confirmar: (dialogId: string, fichaJSON: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoConfirmar", dialogId, fichaJSON),
    /** Solo para la ventana de diálogo: cancela. */
    cancelar: (dialogId: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoCancelar", dialogId),
  },
  dialogoGruposProfesorado: {
    /** Abre la ventana de Claustro y CCP. Devuelve los retoques JSON o null si se cancela. */
    abrir: (payloadJSON: string): Promise<string | null> =>
      ipcRenderer.invoke("profesorado:abrirDialogoGrupos", payloadJSON),
    getData: (dialogId: string): Promise<string | null> =>
      ipcRenderer.invoke("horarios:dialogoGetData", dialogId),
    confirmar: (dialogId: string, gruposJSON: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoConfirmar", dialogId, gruposJSON),
    cancelar: (dialogId: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoCancelar", dialogId),
  },
  dialogoComplementario: {
    /** Abre la ventana del horario complementario. Devuelve el del curso (JSON) o null si se cancela. */
    abrir: (payloadJSON: string): Promise<string | null> =>
      ipcRenderer.invoke("profesorado:abrirDialogoComplementario", payloadJSON),
    getData: (dialogId: string): Promise<string | null> =>
      ipcRenderer.invoke("horarios:dialogoGetData", dialogId),
    confirmar: (dialogId: string, datosJSON: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoConfirmar", dialogId, datosJSON),
    cancelar: (dialogId: string): Promise<void> =>
      ipcRenderer.invoke("horarios:dialogoCancelar", dialogId),
  },
  dialogoEnviarCampanya: {
    /** Abre la ventana nativa flotante de envío masivo (campaña). */
    abrir: (payloadJSON: string): Promise<void> =>
      ipcRenderer.invoke("horarios:abrirDialogoEnviarCampanya", payloadJSON),
    /** Solo para la ventana de campaña: avisa de que guardó la campaña. */
    notificarGuardada: (): Promise<void> =>
      ipcRenderer.invoke("horarios:campanyaGuardadaNotificar"),
    /** Para la ventana principal: se ejecuta cuando una campaña se guarda. Devuelve una función para desuscribirse. */
    onGuardada: (cb: () => void): (() => void) => {
      const listener = () => cb();
      ipcRenderer.on("horarios:campanyaGuardada", listener);
      return () => ipcRenderer.removeListener("horarios:campanyaGuardada", listener);
    },
  },
  ayuda: {
    /** Abre el Centro de Ayuda (o lo trae delante) en un artículo, p. ej. "INI-09". */
    abrir: (opciones?: { articulo?: string; perfil?: "admin" | "sololectura" }): Promise<void> =>
      ipcRenderer.invoke("ayuda:abrir", opciones ?? {}),
    /** Solo para la ventana de ayuda: otra parte de la app pide ir a un artículo. */
    onIr: (cb: (destino: { articulo: string; perfil: "admin" | "sololectura" }) => void): (() => void) => {
      const listener = (_e: unknown, destino: { articulo: string; perfil: "admin" | "sololectura" }) =>
        cb(destino);
      ipcRenderer.on("ayuda:ir", listener);
      return () => ipcRenderer.removeListener("ayuda:ir", listener);
    },
    /** Guarda la ayuda como un .html con el diálogo de Windows. Devuelve la ruta o null. */
    guardarHtml: (html: string): Promise<string | null> => ipcRenderer.invoke("ayuda:guardarHtml", html),
  },
  assets: {
    /** Devuelve el PDF de solicitud de cambio de grupo como base64, o null si no está disponible. */
    solicitudCambioGrupoBase64: (): Promise<string | null> =>
      ipcRenderer.invoke("assets:solicitudCambioGrupoBase64"),
  },
  zoom: {
    get: (): number => {
      try { return webFrame.getZoomFactor(); } catch { return 1; }
    },
    set: (factor: number): void => {
      try { webFrame.setZoomFactor(factor); } catch { /* noop */ }
    },
  },
};

contextBridge.exposeInMainWorld("adminAPI", adminAPI);

export type AdminAPI = typeof adminAPI;
