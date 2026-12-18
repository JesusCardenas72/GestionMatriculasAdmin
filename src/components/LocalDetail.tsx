import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ContenedorAsignaturas } from "./columnasAsignaturas";
import type { EstadoCampoEditado } from "../api/types";
import { toTitleCase } from "../utils/formatText";
import { soloCambiados } from "../utils/cambiosFicha";
import PdfViewer from "./PdfViewer";
import { cursosStore } from "../api/cursosStore";
import { useCursoContext } from "../contexts/CursoContextProvider";

const HORAS_SALIDA = ["Antes de las 17 h", "17 h", "18 h"];
const FORMAS_PAGO = ["Pago Único", "Pago Fraccionado", "Solicita Beca", "Becado"];
const FORMAS_PAGO_MAP: Record<string, string> = {
  "unico": "Pago Único",
  "fraccionado": "Pago Fraccionado",
  "beca": "Solicita Beca",
  "Becado": "Becado",
};
const FORMAS_PAGO_REVERSE: Record<string, string> = {
  "Pago Único": "unico",
  "Pago Fraccionado": "fraccionado",
  "Solicita Beca": "beca",
  "Becado": "Becado",
};
const REDUCCIONES_TASAS = [
  "Ninguna",
  "Familia Numerosa General",
  "Familia Numerosa Especial",
  "Discapacidad",
  "Víctima de Terrorismo",
  "Violencia de Género",
  "Ingreso Mínimo de Solidaridad",
];
const REDUCCIONES_TASAS_MAP: Record<string, string> = {
  "ninguna": "Ninguna",
  "fam_num_general": "Familia Numerosa General",
  "fam_num_especial": "Familia Numerosa Especial",
  "discapacidad": "Discapacidad",
  "terrorismo": "Víctima de Terrorismo",
  "violencia_genero": "Violencia de Género",
  "ingreso_minimo": "Ingreso Mínimo de Solidaridad",
};
const REDUCCIONES_TASAS_REVERSE: Record<string, string> = {
  "Ninguna": "ninguna",
  "Familia Numerosa General": "fam_num_general",
  "Familia Numerosa Especial": "fam_num_especial",
  "Discapacidad": "discapacidad",
  "Víctima de Terrorismo": "terrorismo",
  "Violencia de Género": "violencia_genero",
  "Ingreso Mínimo de Solidaridad": "ingreso_minimo",
};
import { ContadorEmails } from "./ContadorEmails";
import MenuEmails from "./MenuEmails";
import SegundoPagoChip from "./SegundoPagoChip";
import type { SituacionSegundoPago } from "../utils/pagosFraccionados";
import { AlertTriangle, Check, Cloud, CloudDownload, Eye, Link2Off, Loader2, Mail, MoreHorizontal, Plus, Trash2, TrendingUp, Undo2 } from "lucide-react";
import {
  ESTADO_ASIGNATURA,
  ESTADO_ASIGNATURA_LABEL,
  type AsignaturaLocal,
  type EstadoAsignatura,
  type EstadoTramite,
  type MatriculaLocal,
} from "../api/types";
import {
  ensenanzaDesdeCode,
  getCatalogoLocal,
  nombreAsignaturaConCurso,
  agruparCatalogoPorCurso,
} from "../data/catalogoLocal";
import { tieneSufijoCurso } from "../utils/repetidorSuelta";
import { nombreVisibleTemporal, nombresTemporalRealCoinciden } from "../utils/temporales";
import { EstadoBadge } from "./SolicitudDetail";
import { nombreCompletoDe } from "../utils/fusionHorarios";
import { buscarProfesorInstrumento } from "../utils/horariosPersistencia";
import { indicePorNombre } from "../utils/profesorado";
import { norm } from "../utils/horarioExcel";
import { useProfesorado } from "../hooks/useProfesorado";
import type { AppConfig } from "../../electron/config-store";
import HerramientasPdf from "./HerramientasPdf";
import FichaDosColumnas, { ESTILO_REJILLA, SeccionFicha } from "./FichaDosColumnas";
import ActivarAmpliacionModal from "./modals/ActivarAmpliacionModal";
import CorreosEnviadosAmpliacionModal from "./modals/CorreosEnviadosAmpliacionModal";
import ConfirmDialog from "./ConfirmDialog";
import BotonEnlazarAmpliacion from "./BotonEnlazarAmpliacion";
import { enviosDe, estaEnEspera, motivoNoAmpliable } from "../utils/ampliacionEnEspera";

type AsignaturaEdit = AsignaturaLocal & { _deleted?: boolean };

interface FormData {
  nOrden: string;
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string;
  fechaNacimiento: string;
  domicilio: string;
  localidad: string;
  provincia: string;
  cp: string;
  ensenanzaCurso: string;
  especialidad: string;
  formaPago: string;
  reduccionTasas: string;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  anulacion: boolean;
  horaSalida: string;
  docFaltante: string;
}

interface Props {
  matricula: MatriculaLocal;
  /** Conexión a los flows: la necesitan las herramientas del PDF (subir, enviar al alumno). */
  config?: AppConfig;
  estado?: EstadoTramite | null;
  isSaving: boolean;
  subirError?: string | null;
  yaTieneAmpliacion: boolean;
  /** Si la ficha es una ampliación ya enlazada: la matrícula que amplía. */
  originalAmpliacion?: MatriculaLocal | null;
  /** Si la ficha es una ampliación del formulario web sin enlazar: abre la ventana para enlazarla. */
  onEnlazarAmpliacion?: () => void;
  /** Modo Solo Lectura: bloquea Borrar, la ampliación y Subir a la Nube. */
  readOnly?: boolean;
  /** Alumnos fantasma pendientes del curso, para el selector "Sustituye a…" en matrículas reales. */
  temporalesPendientes?: MatriculaLocal[];
  /** Todos los alumnos fantasma del curso (incluyendo sustituidos), para mostrar el nombre cuando ya fue sustituido. */
  todosTemporales?: MatriculaLocal[];
  onSave: (changes: Partial<MatriculaLocal>) => void;
  /** Deshacer una sustitución ya ejecutada: el fantasma vuelve a estado «vinculado». */
  onRevertirSustitucion?: (temporalId: string) => void;
  /** Cuando la ficha es un fantasma, la matrícula real que lo sustituyó o lo tiene vinculado. */
  sustitutoReal?: MatriculaLocal | null;
  /** Romper por completo la relación fantasma ↔ real: el fantasma vuelve a «pendiente» y la real se desvincula. */
  onRomperRelacion?: (temporal: MatriculaLocal) => void;
  /** Marca/desmarca la discrepancia de nombre como revisada en la matrícula real indicada. */
  onMarcarDiscrepanciaRevisada?: (realLocalId: string, revisada: boolean) => void;
  onSubirNube: () => void;
  /** Ampliación: la borra (también en la nube) y desmarca su original. */
  onDeshacerAmpliacion?: () => void;
  /** Original marcada «ampliada» sin ampliación: quita la marca. */
  onQuitarMarcaAmpliada?: () => void;
  onSubirNubeTodo?: () => void;
  pendingUploads?: number;
  onGenerarPdf: () => void;
  onBorrar: () => void;
  onEnviarCorreo: () => void;
  /** Correo libre al alumno (menú e-Mail's → Genérico). */
  onCorreoGenerico: () => void;
  /** Pago de la tasa a quien solicitó beca y no se la admitieron. */
  onBecaRechazada: () => void;
  /** Recordatorio masivo del 2.º plazo a los de pago fraccionado. */
  onRecordatorioFraccionado: () => void;
  /** 2.º pago de la tasa (solo con pago fraccionado); null si no tiene. */
  segundoPago?: { situacion: Exclude<SituacionSegundoPago, null>; fecha: string | null } | null;
  onMarcarSegundoPago?: (pagado: boolean, fecha?: string) => void;
  /** Enviar el correo de horario (el mismo de la pestaña Horarios Individuales). */
  onEnviarHorario: () => void;
  /** Certificado de horario firmado por Secretaría, para imprimir o guardar. */
  onCertificadoHorario: () => void;
  /** Borra el registro local y lo vuelve a descargar de la nube (solo si tiene rowId). */
  onDescargarNube?: () => void;
  /** Borra todos los registros locales de Dataverse y los vuelve a descargar. */
  onDescargarTodo?: () => void;
}

function initForm(m: MatriculaLocal): FormData {
  return {
    nOrden: m.nOrden != null ? String(m.nOrden) : "",
    nombre: m.nombre,
    apellidos: m.apellidos,
    dni: m.dni,
    email: m.email,
    telefono: m.telefono ?? "",
    fechaNacimiento: m.fechaNacimiento ? m.fechaNacimiento.split("T")[0] : "",
    domicilio: m.domicilio ?? "",
    localidad: m.localidad ?? "",
    provincia: m.provincia ?? "",
    cp: m.cp ?? "",
    ensenanzaCurso: m.ensenanzaCurso,
    especialidad: m.especialidad ?? "",
    formaPago: FORMAS_PAGO_MAP[m.formaPago ?? ""] ?? m.formaPago ?? "",
    reduccionTasas: REDUCCIONES_TASAS_MAP[m.reduccionTasas ?? ""] ?? m.reduccionTasas ?? "",
    autorizacionImagen: m.autorizacionImagen,
    disponibilidadManana: m.disponibilidadManana,
    anulacion: m.anulacion,
    horaSalida: m.horaSalida ?? "",
    docFaltante: m.docFaltante ?? "",
  };
}

export default function LocalDetail({
  matricula: m,
  config,
  estado,
  isSaving,
  subirError,
  yaTieneAmpliacion,
  originalAmpliacion,
  onEnlazarAmpliacion,
  readOnly = false,
  temporalesPendientes = [],
  todosTemporales = [],
  onSave,
  onRevertirSustitucion,
  sustitutoReal,
  onRomperRelacion,
  onMarcarDiscrepanciaRevisada,
  onSubirNube,
  onDeshacerAmpliacion,
  onQuitarMarcaAmpliada,
  onSubirNubeTodo,
  pendingUploads = 0,
  onGenerarPdf: _unusedGenerarPdf,
  onBorrar,
  onEnviarCorreo,
  onCorreoGenerico,
  onBecaRechazada,
  onRecordatorioFraccionado,
  segundoPago,
  onMarcarSegundoPago,
  onEnviarHorario,
  onCertificadoHorario,
  onDescargarNube,
  onDescargarTodo,
}: Props) {
  const { curso } = useCursoContext();
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Interruptor «Ampliación de matrícula» (espera a que llegue del formulario web).
  const [showActivarAmpliacion, setShowActivarAmpliacion] = useState(false);
  /** Reenviar el correo de una ampliación en espera (clave nueva). */
  const [showReenviarAmpliacion, setShowReenviarAmpliacion] = useState(false);
  /** Ver los correos de ampliación tal como se enviaron. */
  const [showCorreosAmpliacion, setShowCorreosAmpliacion] = useState(false);
  const [confirmDesactivarAmpliacion, setConfirmDesactivarAmpliacion] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Ancho de la fila Forma de Pago + e-Mail's + ⋮ (está en posición absoluta):
  // las líneas de Curso y Tutor/a dejan ese hueco a la derecha para no pisarla.
  const filaAccionesRef = useRef<HTMLDivElement>(null);
  const [anchoAcciones, setAnchoAcciones] = useState(0);
  useEffect(() => {
    const el = filaAccionesRef.current;
    if (!el) return;
    const medir = () => setAnchoAcciones(Math.ceil(el.getBoundingClientRect().width));
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Igual con la fila de arriba (Borrar + Ampliación + Forma de Pago + 2.º pago):
  // la fila de etiquetas y el nombre dejan ese hueco a la derecha.
  const filaSuperiorRef = useRef<HTMLDivElement>(null);
  const [anchoSuperior, setAnchoSuperior] = useState(0);
  useEffect(() => {
    const el = filaSuperiorRef.current;
    if (!el) return;
    const medir = () => setAnchoSuperior(Math.ceil(el.getBoundingClientRect().width));
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [form, setForm] = useState<FormData>(() => initForm(m));
  const [items, setItems] = useState<AsignaturaEdit[]>(() => m.asignaturas.map((a) => ({ ...a })));
  const [showAdd, setShowAdd] = useState(false);
  const [addCodigo, setAddCodigo] = useState("");
  const [addEstado, setAddEstado] = useState<EstadoAsignatura>(ESTADO_ASIGNATURA.MATRICULADA);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [pdfBase64Preview, setPdfBase64Preview] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);

  // Rango de fechas (Horarios → Excel de Horarios, apartado 1) durante el cual se muestra
  // el selector «Sustituye al alumno fantasma». Fuera del rango no aparece.
  // null/null = sin límites → siempre visible (retrocompatible).
  const [selectorVisible, setSelectorVisible] = useState(true);
  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const cfg = await window.adminAPI.temporales.getConfig(curso);
        const hoy = new Date().toISOString().slice(0, 10);
        const desde = cfg.selectorDesde;
        const hasta = cfg.selectorHasta;
        const visible = (!desde || hoy >= desde) && (!hasta || hoy <= hasta);
        if (!cancelado) setSelectorVisible(visible);
      } catch {
        if (!cancelado) setSelectorVisible(true);
      }
    })();
    return () => { cancelado = true; };
  }, [curso]);

  // Tutor/a (profesor de Instrumento) mostrado en el encabezado, junto a Curso
  // y Especialidad, con la unidad que esta matrícula hereda de su ficha. Se
  // busca en el almacén de horarios del curso; puede no haber datos si aún no
  // se cargó ningún Excel de horarios.
  const [tutor, setTutor] = useState<string | null>(null);
  const { profesores: profesorado } = useProfesorado();
  const unidad = useMemo(() => {
    if (!tutor) return null;
    const ficha = indicePorNombre(profesorado).get(norm(tutor));
    const u = (ficha?.unidad ?? "").trim();
    return u === "" ? null : u;
  }, [tutor, profesorado]);
  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const storeData = await window.adminAPI.horarios.data.obtener(curso);
        const nombreCompleto = nombreCompletoDe(m.apellidos, m.nombre);
        const encontrado = buscarProfesorInstrumento(
          storeData,
          nombreCompleto,
          m.ensenanzaCurso,
          m.especialidad ?? "",
        );
        if (!cancelado) setTutor(encontrado);
      } catch {
        if (!cancelado) setTutor(null);
      }
    })();
    return () => { cancelado = true; };
  }, [curso, m.apellidos, m.nombre, m.ensenanzaCurso, m.especialidad]);

  // Clave con la que se guarda el fichero PDF:
  //   - rowId  si la matrícula viene de Dataverse (descargas de la nube)
  //   - localId si es un registro puramente local (ampliación sin subir, etc.)
  const pdfKey = m.rowId ?? m.localId;

  const enEsperaAmpliacion = estaEnEspera(m);
  // El interruptor necesita la conexión (correo y subida del PDF).
  const puedeActivarAmpliacion = !!config && motivoNoAmpliable(m, yaTieneAmpliacion) === null;

  // Discrepancia de nombres entre el alumno fantasma y la matrícula real
  // vinculada/sustituta: si no coinciden (salvando sufijo _Temp, acentos,
  // espacios y guiones) puede haberse emparejado a la persona equivocada.
  // `revisada` indica que el usuario ya la verificó y confirmó que no es un error.
  const discrepancia = useMemo<{ realLocalId: string; revisada: boolean } | null>(() => {
    let temporal: MatriculaLocal | null = null;
    let real: MatriculaLocal | null = null;
    if (m.esTemporal) {
      temporal = m;
      real = sustitutoReal ?? null;
    } else if (m.sustituyeATemporalId) {
      temporal = todosTemporales.find((x) => x.localId === m.sustituyeATemporalId) ?? null;
      real = m;
    }
    if (!temporal || !real) return null;
    if (nombresTemporalRealCoinciden(temporal, real)) return null;
    return { realLocalId: real.localId, revisada: !!real.discrepanciaRevisada };
  }, [m, sustitutoReal, todosTemporales]);


  // PDF del panel derecho: se carga al cambiar de matrícula y también cuando
  // llega a este equipo con la ficha abierta (descarga de fondo).
  useEffect(() => {
    if (!m._tienePdf) {
      setLoadingPdf(false);
      return;
    }
    let cancelado = false;
    setLoadingPdf(true);
    (async () => {
      try {
        let base64 = await cursosStore.leerPdf(curso, pdfKey);
        if (!base64 && m.localId) base64 = await cursosStore.leerPdf(curso, m.localId);
        if (!cancelado && base64) setPdfBase64Preview(base64);
      } finally {
        if (!cancelado) setLoadingPdf(false);
      }
    })();
    return () => { cancelado = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.localId, m._tienePdf]);

  // Detectar automáticamente si el proceso de fondo ya descargó el PDF
  // aunque el flag _tienePdf todavía no esté actualizado en el registro
  useEffect(() => {
    if (m._tienePdf) return; // ya está marcado, nada que comprobar
    let cancelled = false;
    cursosStore.tienePdf(curso, pdfKey).then((existe) => {
      if (!cancelled && existe) {
        onSave({ _tienePdf: true });
        return;
      }
      if (!cancelled && m.localId) {
        cursosStore.tienePdf(curso, m.localId).then((existeLocal) => {
          if (!cancelled && existeLocal) {
            onSave({ _tienePdf: true });
          }
        });
      }
    }).catch(() => { /* silencioso */ });
    return () => { cancelled = true; };
  // Solo comprobar cuando cambia el registro seleccionado
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.localId]);

  const originalValues = useRef({
    horaSalida: m.horaSalida ?? "",
    formaPago: FORMAS_PAGO_MAP[m.formaPago ?? ""] ?? m.formaPago ?? "",
    reduccionTasas: REDUCCIONES_TASAS_MAP[m.reduccionTasas ?? ""] ?? m.reduccionTasas ?? "",
  });

  useEffect(() => {
    originalValues.current = {
      horaSalida: m.horaSalida ?? "",
      formaPago: FORMAS_PAGO_MAP[m.formaPago ?? ""] ?? m.formaPago ?? "",
      reduccionTasas: REDUCCIONES_TASAS_MAP[m.reduccionTasas ?? ""] ?? m.reduccionTasas ?? "",
    };
    setForm(initForm(m));
    setItems(m.asignaturas.map((a) => ({ ...a })));
    setShowAdd(false);
    setAddCodigo("");
    setPdfBase64Preview(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.localId]);

  const ensenanza = ensenanzaDesdeCode(m.ensenanzaCurso);
  const cursoNum = m.ensenanzaCurso.match(/\d+/)?.[0] ?? "";
  const cursoActual = parseInt(cursoNum, 10) || 0;
  const especialidad = form.especialidad;

  const esRepetidorSuelta =
    m.repetidor &&
    (m.ensenanzaCurso === "EP6" || m.ensenanzaCurso === "EE4") &&
    items.some((i) => !i._deleted && i.nombre.includes(`(${cursoActual}º)`));

  // El catálogo llega hasta el curso del alumno e incluye los anteriores: sus
  // asignaturas pendientes se añaden con el sufijo "(Nº)" del curso al que
  // pertenecen. También para un repetidor suelta, que puede arrastrar
  // pendientes de cursos inferiores además de las que repite.
  const catalogoFiltrado = useMemo(() => {
    if (!especialidad) return [];
    const yaAgregados = new Set(items.filter((i) => !i._deleted).map((i) => i.codigo));
    return getCatalogoLocal(especialidad, cursoActual, ensenanza)
      .filter((a) => !yaAgregados.has(a.codigo));
  }, [especialidad, cursoActual, ensenanza, items]);

  const gruposCatalogo = useMemo(
    () => agruparCatalogoPorCurso(catalogoFiltrado, cursoActual),
    [catalogoFiltrado, cursoActual],
  );

  /** Estado local->nube de un campo, para resaltar su contenido. */
  function estadoCampo(campo: string): EstadoCampoEditado | undefined {
    return m._camposEditados?.[campo];
  }

  function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function saveForm(f = form) {
    if (readOnly) return;
    const now = new Date().toISOString();
    const n = (v: string): string | null => v.trim() || null;
    const tc = (v: string) => toTitleCase(v.trim()) ?? v.trim();
    const tcn = (v: string) => toTitleCase(v.trim()) || null;
    const normalizado: Partial<MatriculaLocal> = {
      nOrden: f.nOrden ? parseInt(f.nOrden, 10) : null,
      nombre: tc(f.nombre),
      apellidos: tc(f.apellidos),
      dni: f.dni.trim(),
      email: f.email.trim(),
      telefono: n(f.telefono),
      fechaNacimiento: n(f.fechaNacimiento),
      domicilio: tcn(f.domicilio),
      localidad: tcn(f.localidad),
      provincia: tcn(f.provincia),
      cp: n(f.cp),
      ensenanzaCurso: f.ensenanzaCurso.trim(),
      especialidad: n(f.especialidad),
      formaPago: n(FORMAS_PAGO_REVERSE[f.formaPago] ?? f.formaPago),
      reduccionTasas: n(REDUCCIONES_TASAS_REVERSE[f.reduccionTasas] ?? f.reduccionTasas),
      autorizacionImagen: f.autorizacionImagen,
      disponibilidadManana: f.disponibilidadManana,
      anulacion: f.anulacion,
      horaSalida: n(f.horaSalida),
      docFaltante: n(f.docFaltante),
    };
    // Solo lo que de verdad cambia: un campo tocado y dejado igual no se guarda
    // ni se le cambia el formato, y la ficha no pasa a pendiente de subir.
    const cambios = soloCambiados(initForm(m), f, normalizado, m);
    if (Object.keys(cambios).length === 0) return;
    onSave({ ...cambios, _pendienteSubida: true, _modificadoEn: now });
  }

  function saveBool<K extends keyof FormData>(key: K, value: FormData[K]) {
    const updated = { ...form, [key]: value };
    setForm(updated);
    saveForm(updated);
  }

  function saveField<K extends keyof FormData>(key: K, value: FormData[K]) {
    const updated = { ...form, [key]: value };
    setForm(updated);
    saveForm(updated);
  }

  function saveAsignaturas(newItems: AsignaturaEdit[]) {
    if (readOnly) return;
    const now = new Date().toISOString();
    const asignaturas: AsignaturaLocal[] = newItems
      .filter((i) => !i._deleted)
      .map(({ _deleted: _d, ...rest }) => rest);
    onSave({ asignaturas, _pendienteSubida: true, _modificadoEn: now });
  }

  function cambiarEstadoAsig(localId: string, nuevoEstado: EstadoAsignatura) {
    const updated = items.map((i) => (i.localId === localId ? { ...i, estado: nuevoEstado } : i));
    setItems(updated);
    saveAsignaturas(updated);
  }

  function eliminarAsig(localId: string) {
    const updated = items.map((i) => (i.localId === localId ? { ...i, _deleted: true } : i));
    setItems(updated);
    saveAsignaturas(updated);
  }

  function agregarAsig() {
    const asignatura = catalogoFiltrado.find((a) => String(a.codigo) === addCodigo);
    if (!asignatura) return;
    const nueva: AsignaturaEdit = {
      localId: crypto.randomUUID(),
      rowId: null,
      asignaturaId: null,
      codigo: asignatura.codigo,
      nombre: nombreAsignaturaConCurso(asignatura, cursoActual, esRepetidorSuelta),
      estado: addEstado,
      observaciones: null,
      horario: null,
    };
    const updated = [...items, nueva];
    setItems(updated);
    saveAsignaturas(updated);
    setAddCodigo("");
    setShowAdd(false);
  }

  const listaVisible = items.filter(
    (i) => !i._deleted && (!esRepetidorSuelta || tieneSufijoCurso(i.nombre)),
  );

  const nOrdenDigits = form.nOrden ? form.nOrden.length : 0;
  const nOrdenColWidth = nOrdenDigits <= 2 ? 96 : nOrdenDigits === 3 ? 128 : 164;

  return (
    <div className="w-full h-full flex flex-col">
      <div
        className="rounded-xl overflow-hidden flex flex-col flex-1 min-h-0"
        style={{
          background: "var(--tc-card)",
          border: "1px solid var(--tc-border)",
          boxShadow: "0 1px 2px rgba(45,36,29,0.04), 0 14px 30px -12px rgba(45,36,29,0.10)",
        }}
      >
        {/* ── Cabecera editorial ───────────────────────────────────────────── */}
        <div
          style={{
            padding: "22px 28px 18px",
            borderBottom: "1px solid var(--tc-border-soft)",
            background: "linear-gradient(180deg, var(--tc-bg-panel) 0%, transparent 100%)",
            display: "flex",
            alignItems: "flex-start",
            gap: 20,
            position: "relative",
          }}
        >
          {/* Número enorme editable */}
          <div className="shrink-0 flex flex-col items-center" style={{ width: nOrdenColWidth }}>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={form.nOrden}
              onChange={(e) => setField("nOrden", e.target.value.replace(/\D/g, ""))}
              onBlur={() => saveForm()}
              placeholder="—"
              className="font-display w-full text-center bg-transparent border-none outline-none focus:ring-0 leading-none tabular-nums"
              style={{
                fontSize: 80,
                lineHeight: 0.85,
                fontWeight: 400,
                letterSpacing: -4,
                color: "var(--tc-primary)",
                ...estiloCampoEditado(estadoCampo("nOrden")),
              }}
            />
            <div
              className="text-center font-bold uppercase"
              style={{
                fontSize: 11,
                letterSpacing: 0.5,
                marginTop: 4,
                color: "var(--tc-primary)",
              }}
            >
              {m.cursoEscolar ?? "—"}
            </div>
          </div>

          <div className="flex-1 min-w-0 pt-1">
            {/* Eyebrow (deja libre la fila de Borrar + Ampliación + pagos, en posición absoluta) */}
            <div
              className="flex items-center gap-2 mb-2 flex-wrap"
              style={{ paddingRight: anchoSuperior ? anchoSuperior + 12 : 0, minHeight: 36 }}
            >
              <span
                className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: "var(--tc-ink-mute)" }}
              >
                Matrícula Nº {m._nOrdenDisplay ?? m.nOrden ?? "—"}
              </span>
              {estado != null && <EstadoBadge estado={estado} />}
              {m._fueEditado && !m._pendienteSubida && (
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-bold border bg-purple-100 text-purple-600 border-purple-200"
                >
                  Editado
                </span>
              )}
              {m.anulacion && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                  style={{ background: "var(--tc-primary-tint)", color: "var(--tc-primary)", borderColor: "var(--tc-primary-border)" }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                  Anulada
                </span>
              )}
              {m.ampliacion && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                  style={{ background: "var(--tc-violet-bg)", color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-border)" }}
                >
                  Ampliación de matrícula
                </span>
              )}
              {m.ampliacion && originalAmpliacion && (
                <span className="text-[12px] font-semibold" style={{ color: "var(--tc-violet-ink)" }}>
                  de la matrícula Nº {originalAmpliacion.nOrden ?? "—"} ({originalAmpliacion.ensenanzaCurso})
                </span>
              )}
              {m.ampliacion && onEnlazarAmpliacion && (
                <BotonEnlazarAmpliacion onClick={onEnlazarAmpliacion} />
              )}
              {m.ampliada && !m.ampliacion && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                  style={{ background: "var(--tc-info-bg)", color: "var(--tc-info-ink)", borderColor: "var(--tc-info-border)" }}
                >
                  Matrícula ampliada
                </span>
              )}
              {m.ampliada && !m.ampliacion && !yaTieneAmpliacion && !readOnly && onQuitarMarcaAmpliada && (
                <button
                  type="button"
                  onClick={onQuitarMarcaAmpliada}
                  disabled={isSaving}
                  title="Su ampliación ya no existe: quita la marca para poder volver a ampliarla"
                  className="text-[12px] font-semibold underline disabled:opacity-50"
                  style={{ color: "var(--tc-warn-ink)" }}
                >
                  Sin ampliación · Quitar marca…
                </button>
              )}
              {enEsperaAmpliacion && !readOnly && config && (
                <button
                  type="button"
                  onClick={() => setShowReenviarAmpliacion(true)}
                  disabled={isSaving}
                  title="Envía otra vez el correo con una clave de acceso nueva y el aviso de que solo hay que matricularse una vez"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border disabled:opacity-50"
                  style={{ color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-border)", background: "var(--tc-card)" }}
                >
                  <Mail className="w-3.5 h-3.5" />
                  {enviosDe(m.ampliacionEnEspera).length > 0 ? "Reenviar correo" : "Enviar correo"}
                </button>
              )}
              {enviosDe(m.ampliacionEnEspera).length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCorreosAmpliacion(true)}
                  title="Ver el correo de ampliación tal como se envió, con su clave de acceso"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border"
                  style={{ color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-border)", background: "var(--tc-card)" }}
                >
                  <Eye className="w-3.5 h-3.5" />
                  {enviosDe(m.ampliacionEnEspera).length > 1
                    ? `Ver correos enviados (${enviosDe(m.ampliacionEnEspera).length})`
                    : "Ver correo enviado"}
                </button>
              )}
              {m._pendienteSubida && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                  style={{ background: "var(--tc-warn-bg)", color: "var(--tc-warn-ink)", borderColor: "var(--tc-warn-border)" }}
                >
                  Pendiente de subir
                </span>
              )}
              {m.repetidor && (
                <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-danger-bg)] text-[var(--tc-danger-ink)] border border-[var(--tc-danger-border)]">
                  REPETIDOR
                </span>
              )}
              {m.esTemporal && (
                <span
                  className={
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border " +
                    (m.temporalEstado === "sustituido"
                      ? "bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]"
                      : "bg-orange-100 text-orange-700 border-orange-200")
                  }
                >
                  {m.temporalEstado === "sustituido" ? "Fantasma sustituido" : "Alumno fantasma"}
                </span>
              )}
              {discrepancia && !discrepancia.revisada && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                  style={{ background: "var(--tc-violet-bg)", color: "var(--tc-violet-ink)", borderColor: "var(--tc-violet-bg)" }}
                  title="El nombre del alumno fantasma no coincide con el de la matrícula real vinculada. Revisa el emparejamiento."
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  DISCREPANCIA
                </span>
              )}
            </div>

            {/* Gestión de la discrepancia de nombre: marcar como revisada o restaurar el aviso. */}
            {discrepancia && !readOnly && onMarcarDiscrepanciaRevisada && (
              <div className="mb-2 flex items-center gap-2 text-xs">
                {discrepancia.revisada ? (
                  <>
                    <span className="text-[var(--tc-ink-mute)] inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" style={{ color: "var(--tc-violet-ink)" }} />
                      Discrepancia de nombre revisada
                    </span>
                    <button
                      type="button"
                      onClick={() => onMarcarDiscrepanciaRevisada(discrepancia.realLocalId, false)}
                      className="text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)] underline underline-offset-2"
                    >
                      Restaurar aviso
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onMarcarDiscrepanciaRevisada(discrepancia.realLocalId, true)}
                    title="He comprobado el emparejamiento y es correcto: ocultar el aviso de discrepancia."
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[var(--tc-border)] text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Marcar discrepancia como revisada
                  </button>
                )}
              </div>
            )}

            {/* Nombre editable (deja libre a la derecha la franja de e-Mail's, ⋮ y Gestión local) */}
            <div data-linea-meta className="flex gap-2 mb-2" style={{ paddingRight: anchoAcciones ? anchoAcciones + 12 : 0 }}>
              <input
                value={form.nombre}
                onChange={(e) => !readOnly && setField("nombre", e.target.value)}
                onBlur={() => saveForm()}
                readOnly={readOnly}
                placeholder="Nombre"
                className={`font-display min-w-0 bg-transparent border-b border-transparent focus:outline-none leading-tight truncate${!readOnly ? " hover:border-[var(--tc-border)] focus:border-[var(--tc-primary)]" : " cursor-default"}`}
                style={{ fontSize: 26, fontWeight: 400, letterSpacing: -0.5, ...estiloCampoEditado(estadoCampo("nombre")) }}
              />
              <input
                value={form.apellidos}
                onChange={(e) => !readOnly && setField("apellidos", e.target.value)}
                onBlur={() => saveForm()}
                readOnly={readOnly}
                placeholder="Apellidos"
                className={`font-display flex-1 min-w-0 bg-transparent border-b border-transparent focus:outline-none leading-tight truncate${!readOnly ? " hover:border-[var(--tc-border)] focus:border-[var(--tc-primary)]" : " cursor-default"}`}
                style={{ fontSize: 26, fontWeight: 400, letterSpacing: -0.5, ...estiloCampoEditado(estadoCampo("apellidos")) }}
              />
            </div>

            {/* Meta */}
            {/* Línea 1: Curso | Especialidad (tamaño intermedio entre el meta y el nombre) */}
            {/* paddingRight deja libre la fila de Forma de Pago + e-Mail's + ⋮ (posición absoluta) */}
            <div
              data-linea-meta
              className="flex flex-wrap items-center gap-x-2.5 gap-y-1"
              style={{ color: "var(--tc-ink-soft)", fontSize: 19, paddingRight: anchoAcciones ? anchoAcciones + 12 : 0 }}
            >
              <span className="font-bold uppercase tracking-wide" style={{ fontSize: 13, color: "var(--tc-ink-mute)" }}>Curso</span>
              <span
                className="px-2 py-0.5 rounded font-bold"
                style={{ background: "var(--tc-bg-panel)", color: "var(--tc-ink)", fontSize: 18 }}
              >
                {m.ensenanzaCurso ?? "—"}
              </span>
              <span style={{ color: "var(--tc-border)" }}>|</span>
              <span className="font-bold uppercase tracking-wide" style={{ fontSize: 13, color: "var(--tc-ink-mute)" }}>Esp.</span>
              <span className="font-semibold" style={{ color: "var(--tc-ink)" }}>{m.especialidad ?? "—"}</span>
            </div>

            {/* Línea 2: Tutor/a | Unidad (tamaño anterior + 2 pt) */}
            {(tutor || unidad) && (
              <div data-linea-meta className="flex items-center gap-2 mt-1" style={{ color: "var(--tc-ink-soft)", fontSize: 14.5, paddingRight: anchoAcciones ? anchoAcciones + 12 : 0 }}>
                {tutor && (
                  <>
                    <span className="font-bold uppercase tracking-wide" style={{ fontSize: 13 }}>Tutor/a</span>
                    <span className="font-semibold" style={{ color: "var(--tc-ink)" }}>{tutor}</span>
                  </>
                )}
                {tutor && unidad && <span style={{ color: "var(--tc-border)" }}>|</span>}
                {unidad && (
                  <>
                    <span className="font-bold uppercase tracking-wide" style={{ fontSize: 13 }}>Unidad</span>
                    <span className="font-semibold" style={{ color: "var(--tc-ink)" }}>{unidad}</span>
                  </>
                )}
              </div>
            )}

            {/* Temporal: aviso (el selector "Sustituye a…" de matrículas reales está en Datos Personales) */}
            {m.esTemporal && (
              <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-700">
                Registro fantasma para horarios: no se sube a la nube ni genera PDF. Se sustituirá por el
                alumno real al generar el Excel en Horarios → Excel de Horarios.
              </div>
            )}
          </div>

          {/* Acciones rápidas: arriba Borrar + Ampliación + Forma de Pago + 2.º pago; abajo e-Mail's y ⋮ */}
          <div
            className="absolute flex flex-col items-end"
            style={{ top: 22, right: 28, bottom: 18 }}
          >
            {/* Superior derecha: Borrar y, a su derecha, Ampliación de matrícula y los pagos */}
            <div ref={filaSuperiorRef} className="flex items-center justify-end gap-2">
            {confirmDelete && !readOnly ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--tc-danger-ink)] font-medium">¿Borrar?</span>
                <button
                  type="button"
                  onClick={onBorrar}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-red-600 text-white hover:bg-red-700 disabled:opacity-40"
                >
                  <Trash2 className="w-4 h-4" />
                  Sí, borrar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isSaving}
                  className="px-3 py-2 rounded-lg text-sm disabled:opacity-40"
                  style={{ color: "var(--tc-ink-soft)" }}
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => !readOnly && setConfirmDelete(true)}
                disabled={isSaving || readOnly}
                title={readOnly ? "No disponible en modo Solo Lectura" : "Borrar matrícula del almacén local"}
                // Fondo terracota (el color de la mascota de Claude); más oscuro al pasar el ratón.
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border text-white transition-colors bg-[#D97757] border-[#C15F3C] enabled:hover:bg-[#C15F3C] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Borrar
              </button>
            )}
              {(enEsperaAmpliacion || (puedeActivarAmpliacion && !readOnly)) && (
                <InterruptorAmpliacion
                  matricula={m}
                  activo={enEsperaAmpliacion}
                  disabled={readOnly || isSaving}
                  onClick={() =>
                    enEsperaAmpliacion ? setConfirmDesactivarAmpliacion(true) : setShowActivarAmpliacion(true)
                  }
                />
              )}
              <span
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border whitespace-nowrap"
                style={{ minHeight: 36, borderColor: "var(--tc-border)", background: "var(--tc-card)" }}
                title="Forma de pago de la matrícula"
              >
                <span className="font-bold uppercase tracking-wide" style={{ fontSize: 11, color: "var(--tc-ink-mute)" }}>Forma de Pago</span>
                <span className="font-semibold" style={{ fontSize: 14, color: "var(--tc-ink)" }}>{form.formaPago || "—"}</span>
              </span>
              {segundoPago && onMarcarSegundoPago && (
                <SegundoPagoChip
                  situacion={segundoPago.situacion}
                  fecha={segundoPago.fecha}
                  readOnly={readOnly}
                  disabled={isSaving}
                  onCambiar={onMarcarSegundoPago}
                />
              )}
          </div>

            {/* Menús e-Mail's y tres puntos (sin PDF/Nube para temporales) */}
            <div ref={filaAccionesRef} className="mt-auto pt-2 flex items-center justify-end gap-2">
            {!m.esTemporal && (
              <MenuEmails
                readOnly={readOnly}
                disabled={isSaving}
                onGenerico={onCorreoGenerico}
                onSituacion={estado != null ? onEnviarCorreo : null}
                onHorario={onEnviarHorario}
                onCertificadoHorario={onCertificadoHorario}
                onBecaRechazada={onBecaRechazada}
                onRecordatorioFraccionado={onRecordatorioFraccionado}
              />
            )}
            {!m.esTemporal && (
            <div
              className="relative"
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="p-2 rounded-lg transition-colors"
                style={{
                  border: "1px solid var(--tc-border)",
                  color: "var(--tc-ink-soft)",
                  background: "var(--tc-card)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "var(--tc-bg-panel)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = "var(--tc-card)";
                }}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full w-52" style={{ zIndex: 50 }}>
                  <div className="h-1" />
                  <div
                    className="rounded-xl border overflow-hidden"
                    style={{
                      background: "var(--tc-card)",
                      borderColor: "var(--tc-border)",
                      boxShadow: "0 10px 30px -8px rgba(45,36,29,0.18)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => { if (!readOnly) { onSubirNube(); setMenuOpen(false); }}}
                      disabled={isSaving || !m._pendienteSubida || readOnly}
                      title={readOnly ? "No disponible en modo Solo Lectura" : undefined}
                      className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
                      style={{ color: "var(--tc-ink)" }}
                    >
                      <Cloud className="w-4 h-4 shrink-0" />
                      Subir a la Nube
                    </button>
                    {pendingUploads > 0 && onSubirNubeTodo && !readOnly && (
                      <button
                        type="button"
                        onClick={() => { onSubirNubeTodo(); setMenuOpen(false); }}
                        disabled={isSaving}
                        className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
                        style={{ color: "var(--tc-ink)" }}
                      >
                        <Cloud className="w-4 h-4 shrink-0" />
                        Subir todo a la nube ({pendingUploads})
                      </button>
                    )}
                    {onDescargarNube && m.rowId && !m.esTemporal && (
                      <button
                        type="button"
                        onClick={() => { onDescargarNube(); setMenuOpen(false); }}
                        disabled={isSaving}
                        title="Borra el registro local y lo vuelve a descargar desde Dataverse"
                        className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
                        style={{ color: "var(--tc-ink)" }}
                      >
                        <CloudDownload className="w-4 h-4 shrink-0" />
                        Descargar de la Nube
                      </button>
                    )}
                    {onDescargarTodo && !m.esTemporal && (
                      <button
                        type="button"
                        onClick={() => { onDescargarTodo(); setMenuOpen(false); }}
                        disabled={isSaving}
                        title="Borra todos los registros locales y los vuelve a descargar desde Dataverse"
                        className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
                        style={{ color: "var(--tc-ink)" }}
                      >
                        <CloudDownload className="w-4 h-4 shrink-0" />
                        Descargar todo
                      </button>
                    )}
                    {puedeActivarAmpliacion && !enEsperaAmpliacion && !readOnly && (
                      <button
                        type="button"
                        onClick={() => { setShowActivarAmpliacion(true); setMenuOpen(false); }}
                        disabled={isSaving}
                        title="Añade los escaneados al PDF y envía el correo con el enlace personal al formulario web y su clave de acceso"
                        className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
                        style={{ color: "var(--tc-violet-ink)" }}
                      >
                        <TrendingUp className="w-4 h-4 shrink-0" />
                        Ampliación de matrícula…
                      </button>
                    )}
                    {m.ampliacion && !readOnly && onDeshacerAmpliacion && (
                      <button
                        type="button"
                        onClick={() => { onDeshacerAmpliacion(); setMenuOpen(false); }}
                        disabled={isSaving}
                        title="Borra esta ampliación (también en la nube) y deja la matrícula original lista para volver a ampliarla"
                        className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
                        style={{ color: "var(--tc-danger-ink)" }}
                      >
                        <Undo2 className="w-4 h-4 shrink-0" />
                        Deshacer ampliación
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            )}
            </div>

            {/* Gestión local: una línea al pie de la cabecera, sin agrandarla. */}
            {/* (Los fantasmas no tienen fila e-Mail's: sin franja reservada, no se muestra.) */}
            {!m.esTemporal && anchoAcciones > 0 && (
              <InfoGestionLocal
                key={m.localId}
                guardadoEn={m._guardadoEn}
                modificadoEn={m._modificadoEn}
                rowId={m.rowId}
                ancho={anchoAcciones}
              />
            )}
          </div>
        </div>

        {/* Cuerpo en dos columnas: datos a la izquierda, PDF a la derecha. */}
        <FichaDosColumnas
          tituloPdf={m.ampliacion ? "PDF de ampliación" : "PDF de matrícula"}
          aparte={{
            base64: pdfBase64Preview ?? (m._tienePdf ? undefined : null),
            titulo: `${m.ampliacion ? "PDF de ampliación" : "PDF de matrícula"} — ${m.nombre} ${m.apellidos}`,
          }}
          herramientas={
            m._tienePdf && config && pdfBase64Preview ? (
              <HerramientasPdf
                config={config}
                ficha={{
                  clave: pdfKey,
                  curso,
                  rowId: m.rowId,
                  nombre: m.nombre,
                  apellidos: m.apellidos,
                  email: m.email,
                  ensenanzaCurso: m.ensenanzaCurso,
                  especialidad: m.especialidad,
                }}
                pdfBase64={pdfBase64Preview}
                onPdfCambiado={setPdfBase64Preview}
              />
            ) : undefined
          }
          pdf={
            m.esTemporal ? null : pdfBase64Preview ? (
              <PdfViewer
                contentBase64={pdfBase64Preview}
                fileName={`matricula_${m.apellidos}_${m.nombre}.pdf`.replace(/\s+/g, "_")}
              />
            ) : (
              <div
                className="h-full flex items-center justify-center gap-2 p-6 text-sm text-center rounded-lg"
                style={{ color: "var(--tc-ink-mute)", border: "1px dashed var(--tc-border)" }}
              >
                {loadingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Cargando PDF…
                  </>
                ) : m.ampliacion ? (
                  "Esta ampliación aún no tiene documento en este equipo."
                ) : (
                  "Esta matrícula aún no tiene PDF en este equipo."
                )}
              </div>
            )
          }
          izquierda={<>
          {/* Datos Personales */}
          <SeccionFicha titulo="Datos personales" completo>
            <div className="grid" style={ESTILO_REJILLA}>
              <EditField
                label="D.N.I. / N.I.E."
                value={form.dni}
                estado={estadoCampo("dni")}
                onChange={(v) => setField("dni", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Correo electrónico"
                extra={<ContadorEmails email={form.email} />}
                value={form.email}
                estado={estadoCampo("email")}
                onChange={(v) => setField("email", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Teléfono"
                value={form.telefono}
                estado={estadoCampo("telefono")}
                onChange={(v) => setField("telefono", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Fecha de nacimiento"
                type="date"
                value={form.fechaNacimiento}
                estado={estadoCampo("fechaNacimiento")}
                onChange={(v) => setField("fechaNacimiento", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Domicilio"
                value={form.domicilio}
                estado={estadoCampo("domicilio")}
                onChange={(v) => setField("domicilio", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Localidad"
                value={form.localidad}
                estado={estadoCampo("localidad")}
                onChange={(v) => setField("localidad", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Provincia"
                value={form.provincia}
                estado={estadoCampo("provincia")}
                onChange={(v) => setField("provincia", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="C.P."
                value={form.cp}
                estado={estadoCampo("cp")}
                onChange={(v) => setField("cp", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              {/* Vínculo con alumno fantasma (mismo curso y especialidad).
                  La ELECCIÓN de un fantasma nuevo solo se ofrece dentro del rango
                  de fechas fijado en el asistente (`selectorVisible`). En cambio,
                  una sustitución ya ejecutada o un vínculo pendiente se muestran
                  SIEMPRE (en solo lectura fuera de plazo) para poder consultarlos
                  o deshacerlos. */}
              {!m.esTemporal &&
                (() => {
                  // Candidatos a sustituir: TODOS los fantasmas pendientes del
                  // mismo instrumento (especialidad), sin importar la enseñanza
                  // ni el número de curso. Así un fantasma creado como EP5 puede
                  // enlazarse con una matrícula real que finalmente entró como
                  // EP4 (traslados, repetidores…). Los de curso idéntico se
                  // ofrecen primero; cada opción muestra su curso (EE2, EP1…).
                  const candidatos = temporalesPendientes
                    .filter((t) => (t.especialidad ?? "") === (m.especialidad ?? ""))
                    .sort((a, b) => {
                      const ra = a.ensenanzaCurso === m.ensenanzaCurso ? 0 : 1;
                      const rb = b.ensenanzaCurso === m.ensenanzaCurso ? 0 : 1;
                      if (ra !== rb) return ra - rb;
                      const porCurso = (a.ensenanzaCurso ?? "").localeCompare(b.ensenanzaCurso ?? "");
                      if (porCurso !== 0) return porCurso;
                      return nombreVisibleTemporal(a).localeCompare(nombreVisibleTemporal(b));
                    });
                  // Etiqueta de cada opción: «Apellidos, Nombre (Curso)». Para los
                  // marcadores PDTE el curso ya viene en el propio nombre, así que
                  // no se duplica.
                  const etiquetaCandidato = (t: MatriculaLocal) => {
                    const base = nombreVisibleTemporal(t);
                    const curso = (t.ensenanzaCurso ?? "").trim();
                    return curso && !base.includes(curso) ? `${base} (${curso})` : base;
                  };
                  const temporalVinculado = m.sustituyeATemporalId
                    ? todosTemporales.find((t) => t.localId === m.sustituyeATemporalId)
                    : undefined;
                  // Una sustitución ya ejecutada se reconoce por dos vías:
                  //  · puntero directo (la real apunta al fantasma), o
                  //  · puntero inverso (el fantasma «sustituido» apunta a esta
                  //    real). El inverso permite recuperar la relación aunque la
                  //    matrícula real haya perdido su `sustituyeATemporalId`.
                  const temporalSustituido =
                    (temporalVinculado?.temporalEstado === "sustituido" ? temporalVinculado : undefined) ??
                    todosTemporales.find(
                      (t) => t.temporalEstado === "sustituido" && t.sustituidoPorLocalId === m.localId,
                    );
                  // Sin vínculo (directo ni inverso) y fuera del plazo del
                  // asistente → no hay nada que mostrar. Dentro del plazo el
                  // selector aparece SIEMPRE, aunque no haya candidatos (mostrará
                  // solo «Ningún alumno fantasma»), para no esconder la opción.
                  if (!m.sustituyeATemporalId && !temporalSustituido && !selectorVisible) return null;
                  return (
                    <div className="min-w-0">
                      <p
                        className="text-xs uppercase tracking-wide mb-0.5"
                        style={{ color: "var(--tc-ink-mute)" }}
                      >
                        Sustituye al alumno fantasma
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                        {temporalSustituido ? (
                          <>
                            <span className="text-sm text-[var(--tc-ink)]">{nombreVisibleTemporal(temporalSustituido)}</span>
                            <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-success-bg)] text-[var(--tc-success-ink)] border border-[var(--tc-success-border)]">
                              SUSTITUIDO
                            </span>
                            {!readOnly && onRevertirSustitucion && (
                              <button
                                type="button"
                                onClick={() => onRevertirSustitucion(temporalSustituido.localId)}
                                title="Deshacer sustitución"
                                className="inline-flex items-center gap-1 text-xs text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)] px-1.5 py-0.5 rounded-lg hover:bg-[var(--tc-bg-panel)] transition-colors"
                              >
                                <Undo2 className="w-3.5 h-3.5" />
                                Deshacer
                              </button>
                            )}
                          </>
                        ) : selectorVisible ? (
                          <>
                            <select
                              value={m.sustituyeATemporalId ?? ""}
                              disabled={readOnly}
                              onChange={(e) => onSave({ sustituyeATemporalId: e.target.value || null, discrepanciaRevisada: false })}
                              className="text-sm py-1 px-2 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)] w-full min-w-0 max-w-[320px]"
                            >
                              <option value="">— Ningún alumno fantasma —</option>
                              {candidatos.map((t) => (
                                <option key={t.localId} value={t.localId}>{etiquetaCandidato(t)}</option>
                              ))}
                            </select>
                            {m.sustituyeATemporalId && (
                              <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)] border border-[var(--tc-info-border)]">
                                Se sustituirá al generar el Excel de horarios
                              </span>
                            )}
                          </>
                        ) : (
                          /* Fuera de la ventana de fechas pero con un vínculo
                             pendiente: se muestra en solo lectura. */
                          <>
                            <span className="text-sm text-[var(--tc-ink)]">
                              {temporalVinculado ? nombreVisibleTemporal(temporalVinculado) : "—"}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)] border border-[var(--tc-info-border)]">
                              Se sustituirá al generar el Excel de horarios
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })()}

              {/* Ficha de un fantasma: muestra el alumno real vinculado/sustituto
                  y permite romper la relación para rectificar. */}
              {m.esTemporal && sustitutoReal && (
                <div className="col-span-full">
                  <p
                    className="text-xs uppercase tracking-wide mb-0.5"
                    style={{ color: "var(--tc-ink-mute)" }}
                  >
                    {m.temporalEstado === "sustituido" ? "Sustituido por" : "Vinculado con"}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-[var(--tc-ink)]">
                      {sustitutoReal.apellidos}, {sustitutoReal.nombre}
                    </span>
                    {m.temporalEstado === "sustituido" ? (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-success-bg)] text-[var(--tc-success-ink)] border border-[var(--tc-success-border)]">
                        SUSTITUIDO
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)] border border-[var(--tc-info-border)]">
                        VINCULADO
                      </span>
                    )}
                    {!readOnly && onRomperRelacion && (
                      <button
                        type="button"
                        onClick={() => onRomperRelacion(m)}
                        title="Romper la relación con este alumno"
                        className="inline-flex items-center gap-1 text-xs text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] px-1.5 py-0.5 rounded-lg hover:bg-[var(--tc-bg-panel)] transition-colors"
                      >
                        <Link2Off className="w-3.5 h-3.5" />
                        Romper relación
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </SeccionFicha>

          {/* Datos de Matrícula */}
          <SeccionFicha titulo="Datos de matrícula" completo>
            <div className="grid" style={ESTILO_REJILLA}>
              <EditField
                label="Enseñanza y Curso"
                value={form.ensenanzaCurso}
                estado={estadoCampo("ensenanzaCurso")}
                onChange={(v) => setField("ensenanzaCurso", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <EditField
                label="Especialidad"
                value={form.especialidad}
                estado={estadoCampo("especialidad")}
                onChange={(v) => setField("especialidad", v)}
                onBlur={() => saveForm()}
                disabled={readOnly}
              />
              <SelectField
                label="Hora de salida"
                value={form.horaSalida}
                estado={estadoCampo("horaSalida")}
                originalValue={originalValues.current.horaSalida}
                options={HORAS_SALIDA}
                onChange={(v) => saveField("horaSalida", v)}
                disabled={readOnly}
              />
              <ToggleField
                  label="Disponibilidad mañana"
                  checked={form.disponibilidadManana}
                  estado={estadoCampo("disponibilidadManana")}
                  onChange={(v) => saveBool("disponibilidadManana", v)}
                  disabled={readOnly}
                />
                <ToggleField
                  label="Autorización imagen"
                  checked={form.autorizacionImagen}
                  estado={estadoCampo("autorizacionImagen")}
                  onChange={(v) => saveBool("autorizacionImagen", v)}
                  disabled={readOnly}
                />
              <div>
                <ToggleField
                  label="Ampliación"
                  checked={m.ampliacion}
                  estado={estadoCampo("ampliacion")}
                  onChange={(v) => {
                    // Mismo proceso que el interruptor de la cabecera: correo con enlace y clave.
                    if (v && !m.ampliacion && puedeActivarAmpliacion && !enEsperaAmpliacion) {
                      setShowActivarAmpliacion(true);
                    }
                  }}
                  disabled={readOnly || (!m.ampliacion && (!puedeActivarAmpliacion || enEsperaAmpliacion))}
                />
              </div>
              <ToggleField
                label="Anulación"
                checked={form.anulacion}
                estado={estadoCampo("anulacion")}
                onChange={(v) => saveBool("anulacion", v)}
                disabled={readOnly}
              />
            </div>
          </SeccionFicha>

          {/* Forma de Pago */}
          <SeccionFicha titulo="Forma de pago">
            <div className="grid" style={ESTILO_REJILLA}>
              <SelectField
                label="Modalidad"
                value={form.formaPago}
                estado={estadoCampo("formaPago")}
                originalValue={originalValues.current.formaPago}
                options={FORMAS_PAGO}
                onChange={(v) => saveField("formaPago", v)}
                disabled={readOnly}
              />
              <SelectField
                label="Reducción de tasas"
                value={form.reduccionTasas}
                estado={estadoCampo("reduccionTasas")}
                originalValue={originalValues.current.reduccionTasas}
                options={REDUCCIONES_TASAS}
                onChange={(v) => saveField("reduccionTasas", v)}
                disabled={readOnly}
              />
            </div>
          </SeccionFicha>

          {/* Observaciones */}
          <SeccionFicha titulo="Observaciones">
            <textarea
              value={form.docFaltante}
              onChange={(e) => !readOnly && setField("docFaltante", e.target.value)}
              onBlur={() => saveForm()}
              readOnly={readOnly}
              rows={2}
              placeholder="Documentación faltante u observaciones..."
              className={`w-full text-sm border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 resize-none${readOnly ? " cursor-default" : ""}`}
              style={{
                borderColor: "var(--tc-border)",
                background: "var(--tc-card)",
                ...estiloCampoEditado(estadoCampo("docFaltante")),
              }}
            />
          </SeccionFicha>

          {/* Asignaturas */}
          <SeccionFicha titulo={`Asignaturas (${listaVisible.length})`} completo>
            <div className="space-y-3">
              {listaVisible.length === 0 && !showAdd && (
                <p className="text-sm italic" style={{ color: "var(--tc-ink-mute)" }}>Sin asignaturas</p>
              )}
              <ContenedorAsignaturas className="space-y-2">
              {(() => {
                // Agrupar asignaturas por estado
                const agrupadas: Record<EstadoAsignatura, AsignaturaEdit[]> = {
                  [ESTADO_ASIGNATURA.MATRICULADA]: [],
                  [ESTADO_ASIGNATURA.SOLICITUD_CONVALIDACION]: [],
                  [ESTADO_ASIGNATURA.CONVALIDADA]: [],
                  [ESTADO_ASIGNATURA.SIMULTANEADA]: [],
                  [ESTADO_ASIGNATURA.PENDIENTE]: [],
                };
                listaVisible.forEach((item) => {
                  agrupadas[item.estado].push(item);
                });

                // Colores según estado (de la plantilla HTML)
                const coloresPorEstado: Record<EstadoAsignatura, { bg: string; text: string; border: string; label: string }> = {
                  [ESTADO_ASIGNATURA.MATRICULADA]: {
                    bg: "#EFF6FF",
                    text: "#1D4ED8",
                    border: "#BFDBFE",
                    label: "Matriculadas"
                  },
                  [ESTADO_ASIGNATURA.SOLICITUD_CONVALIDACION]: {
                    bg: "#F3E8FF",
                    text: "#7E22CE",
                    border: "#E9D5FF",
                    label: "Solicitud de Convalidación"
                  },
                  [ESTADO_ASIGNATURA.CONVALIDADA]: {
                    bg: "#DCFCE7",
                    text: "#15803D",
                    border: "#BBF7D0",
                    label: "Convalidadas"
                  },
                  [ESTADO_ASIGNATURA.SIMULTANEADA]: {
                    bg: "#F3E8FF",
                    text: "#7E22CE",
                    border: "#E9D5FF",
                    label: "Simultaneadas"
                  },
                  [ESTADO_ASIGNATURA.PENDIENTE]: {
                    bg: "#FFF7ED",
                    text: "#92400E",
                    border: "#FED7AA",
                    label: "Pendientes"
                  },
                };

                // Renderizar grupos con contenido
                return Object.entries(ESTADO_ASIGNATURA).map(([, estado]) => {
                  const asigs = agrupadas[estado as EstadoAsignatura];
                  if (asigs.length === 0) return null;

                  const estilos = coloresPorEstado[estado as EstadoAsignatura];

                  // Cada grupo ocupa todo el ancho; dentro, tantas columnas como quepan (hasta 3).
                  return (
                    <div key={estado} className="min-w-0">
                      <div
                        className="px-2.5 py-2 rounded-lg"
                        style={{
                          background: estilos.bg,
                          border: `1px solid ${estilos.border}`,
                        }}
                      >
                        <h4
                          className="text-xs font-bold uppercase tracking-wide mb-1.5"
                          style={{ color: estilos.text }}
                        >
                          {estilos.label}
                        </h4>
                        <div data-rejilla-asig className="grid gap-1">
                          {asigs.map((item) => (
                            <div
                              key={item.localId}
                              data-fila-asig
                              className="flex items-center gap-1 pl-2 pr-1 py-1 rounded-lg min-w-0"
                              style={{
                                background: "#fff",
                                border: `1px solid ${estilos.border}`,
                              }}
                            >
                              <div className="flex-1 min-w-0">
                                <p data-nombre-asig className="nombre-asig text-[13px] font-medium" style={{ color: "var(--tc-ink)" }} title={item.nombre}>
                                  {item.nombre}
                                </p>
                              </div>
                              <select
                                value={item.estado}
                                onChange={(e) =>
                                  cambiarEstadoAsig(item.localId, Number(e.target.value) as EstadoAsignatura)
                                }
                                disabled={readOnly}
                                className="selector-asig text-xs border rounded-md px-1 py-0.5 shrink-0 focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed"
                                style={{
                                  borderColor: estilos.border,
                                  background: estilos.bg,
                                  color: estilos.text,
                                }}
                              >
                                {Object.entries(ESTADO_ASIGNATURA).map(([, val]) => (
                                  <option key={val} value={val}>
                                    {ESTADO_ASIGNATURA_LABEL[val as EstadoAsignatura]}
                                  </option>
                                ))}
                              </select>
                              <button
                                onClick={() => !readOnly && eliminarAsig(item.localId)}
                                disabled={readOnly}
                                className="p-0.5 rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{ color: estilos.text }}
                                onMouseEnter={(e) => {
                                  if (!readOnly) {
                                    (e.currentTarget as HTMLButtonElement).style.color = "#dc2626";
                                    (e.currentTarget as HTMLButtonElement).style.background = "#fef2f2";
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  (e.currentTarget as HTMLButtonElement).style.color = estilos.text;
                                  (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                                }}
                                title={readOnly ? "No disponible en modo Solo Lectura" : "Eliminar asignatura"}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
              </ContenedorAsignaturas>

              {showAdd && !readOnly ? (
                <div
                  className="p-3 rounded-lg space-y-3"
                  style={{
                    background: "var(--tc-primary-tint)",
                    border: "1px solid var(--tc-primary-border)",
                  }}
                >
                  <p className="text-xs font-semibold" style={{ color: "var(--tc-primary-dark)" }}>Añadir asignatura</p>
                  <select
                    value={addEstado}
                    onChange={(e) => {
                      setAddEstado(Number(e.target.value) as EstadoAsignatura);
                      setAddCodigo("");
                    }}
                    className="w-full text-sm border rounded-md px-2 py-1.5 focus:outline-none focus:ring-2"
                    style={{ borderColor: "var(--tc-border)", background: "var(--tc-card)", color: "var(--tc-ink)" }}
                  >
                    {Object.entries(ESTADO_ASIGNATURA).map(([, val]) => (
                      <option key={val} value={val}>
                        {ESTADO_ASIGNATURA_LABEL[val as EstadoAsignatura]}
                      </option>
                    ))}
                  </select>
                  {!especialidad ? (
                    <p className="text-xs" style={{ color: "var(--tc-warn-ink)" }}>La matrícula no tiene especialidad definida.</p>
                  ) : (
                    <>
                      <select
                        value={addCodigo}
                        onChange={(e) => setAddCodigo(e.target.value)}
                        className="w-full text-sm border rounded-md px-2 py-1.5 focus:outline-none focus:ring-2"
                        style={{ borderColor: "var(--tc-border)", background: "var(--tc-card)", color: "var(--tc-ink)" }}
                      >
                        <option value="">— Selecciona una asignatura —</option>
                        {gruposCatalogo.map((g) => (
                          <optgroup key={g.nivel} label={g.etiqueta}>
                            {g.items.map((a) => (
                              <option key={a.codigo} value={String(a.codigo)}>
                                {nombreAsignaturaConCurso(a, cursoActual, esRepetidorSuelta)}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {catalogoFiltrado.length === 0 && (
                        <p className="text-xs" style={{ color: "var(--tc-ink-mute)" }}>No hay asignaturas disponibles para añadir.</p>
                      )}
                    </>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={agregarAsig}
                      disabled={!addCodigo}
                      className="px-3 py-1.5 text-sm rounded-md text-white font-semibold disabled:opacity-40"
                      style={{ background: "var(--tc-primary)" }}
                    >
                      Añadir
                    </button>
                    <button
                      onClick={() => { setShowAdd(false); setAddCodigo(""); }}
                      className="px-3 py-1.5 text-sm rounded-md"
                      style={{ color: "var(--tc-ink-soft)" }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => !readOnly && setShowAdd(true)}
                  disabled={readOnly}
                  title={readOnly ? "No disponible en modo Solo Lectura" : undefined}
                  className="flex items-center gap-2 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ color: readOnly ? "var(--tc-ink-mute)" : "var(--tc-primary)" }}
                >
                  <Plus className="w-4 h-4" /> Añadir asignatura
                </button>
              )}
            </div>
          </SeccionFicha>

          </>}
        />

        {subirError && (
          <p className="mx-6 mb-4 text-sm text-[var(--tc-danger-ink)] bg-[var(--tc-danger-bg)] border border-[var(--tc-danger-border)] rounded-lg px-3 py-2">
            Error al subir: {subirError}
          </p>
        )}
      </div>

      {showPdfPreview && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-[var(--tc-surface)] rounded-xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--tc-border)]">
              <span className="text-sm font-semibold text-[var(--tc-ink)]">
                Vista previa — {m.nombre} {m.apellidos}
              </span>
              <button
                onClick={() => setShowPdfPreview(false)}
                className="p-1.5 rounded-lg text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)] transition-colors"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-auto">
              {pdfBase64Preview ? (
                <PdfViewer
                  contentBase64={pdfBase64Preview}
                  fileName={`matricula_${m.apellidos}_${m.nombre}.pdf`.replace(/\s+/g, "_")}
                />
              ) : (
                <div className="flex items-center justify-center p-12 text-[var(--tc-ink-mute)] text-sm">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" /> Cargando PDF...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showActivarAmpliacion && config && (
        <ActivarAmpliacionModal
          config={config}
          matricula={m}
          curso={curso}
          clavePdf={pdfKey}
          onPdfCambiado={(b64) => {
            setPdfBase64Preview(b64);
            if (!m._tienePdf) onSave({ _tienePdf: true });
          }}
          onActivada={(datos) => {
            onSave({ ampliacionEnEspera: datos });
            setShowActivarAmpliacion(false);
          }}
          onCancel={() => setShowActivarAmpliacion(false)}
        />
      )}
      {showCorreosAmpliacion && (
        <CorreosEnviadosAmpliacionModal
          envios={enviosDe(m.ampliacionEnEspera)}
          alumno={`${m.nombre} ${m.apellidos} · ${m.ensenanzaCurso} → ${m.ampliacionEnEspera?.cursoDestino ?? ""}`}
          onCerrar={() => setShowCorreosAmpliacion(false)}
        />
      )}
      {showReenviarAmpliacion && config && m.ampliacionEnEspera && (
        <ActivarAmpliacionModal
          config={config}
          matricula={m}
          curso={curso}
          clavePdf={pdfKey}
          reenviar={m.ampliacionEnEspera}
          onPdfCambiado={setPdfBase64Preview}
          onActivada={(datos) => {
            onSave({ ampliacionEnEspera: datos });
            setShowReenviarAmpliacion(false);
          }}
          onCancel={() => setShowReenviarAmpliacion(false)}
        />
      )}
      <ConfirmDialog
        open={confirmDesactivarAmpliacion}
        title="Desactivar la ampliación"
        message="La matrícula deja de estar en espera de su ampliación. No se quita nada del PDF ni se avisa al alumno."
        confirmLabel="Desactivar"
        tone="danger"
        onConfirm={() => {
          onSave({ ampliacionEnEspera: null });
          setConfirmDesactivarAmpliacion(false);
        }}
        onCancel={() => setConfirmDesactivarAmpliacion(false)}
      />
    </div>
  );
}

/**
 * Resalta el contenido de un campo segun su recorrido local -> nube:
 * rojo mientras el cambio esta pendiente de subir, verde una vez confirmado
 * en Dataverse. En negrita y cursiva en ambos casos.
 */
function estiloCampoEditado(estado?: EstadoCampoEditado): React.CSSProperties {
  if (estado === "pendiente") {
    return { color: "var(--tc-danger-ink)", fontWeight: 700, fontStyle: "italic" };
  }
  if (estado === "subido") {
    return { color: "var(--tc-success-ink)", fontWeight: 700, fontStyle: "italic" };
  }
  return { color: "var(--tc-ink)" };
}

function EditField({
  label,
  value,
  onChange,
  onBlur,
  type = "text",
  className,
  disabled,
  estado,
  extra,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  /** Se pinta junto a la etiqueta (p. ej. el contador de correos). */
  extra?: ReactNode;
  type?: string;
  className?: string;
  disabled?: boolean;
  estado?: EstadoCampoEditado;
}) {
  return (
    <div className={className}>
      <p
        className="text-xs uppercase tracking-wide mb-0.5"
        style={{ color: "var(--tc-ink-mute)" }}
      >
        {label}
        {extra}
      </p>
      <input
        type={type}
        value={value}
        onChange={(e) => !disabled && onChange(e.target.value)}
        onBlur={disabled ? undefined : onBlur}
        readOnly={disabled}
        className={`w-full text-sm font-medium bg-transparent border-b border-transparent py-0.5 focus:outline-none${disabled ? " cursor-default" : ""}`}
        style={{ ...estiloCampoEditado(estado), borderColor: "transparent" }}
        onFocus={disabled ? undefined : (e) => (e.currentTarget.style.borderColor = "var(--tc-primary)")}
        onBlurCapture={disabled ? undefined : (e) => (e.currentTarget.style.borderColor = "transparent")}
        onMouseEnter={disabled ? undefined : (e) => {
          if (document.activeElement !== e.currentTarget)
            e.currentTarget.style.borderColor = "var(--tc-border)";
        }}
        onMouseLeave={disabled ? undefined : (e) => {
          if (document.activeElement !== e.currentTarget)
            e.currentTarget.style.borderColor = "transparent";
        }}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  originalValue,
  options,
  onChange,
  className,
  disabled,
  estado,
}: {
  label: string;
  value: string;
  originalValue: string;
  options: string[];
  onChange: (v: string) => void;
  className?: string;
  disabled?: boolean;
  estado?: EstadoCampoEditado;
}) {
  const editado = !disabled && value !== originalValue;
  return (
    <div className={className}>
      <div className="flex items-center gap-2 mb-0.5">
        <p className="text-xs uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>{label}</p>
        {editado && (
          <span
            className="text-xs font-semibold px-1.5 py-0.5 rounded"
            style={{ background: "var(--tc-warn-bg)", color: "var(--tc-warn-ink)" }}
          >
            Editado
          </span>
        )}
      </div>
      <select
        value={value}
        onChange={(e) => !disabled && onChange(e.target.value)}
        disabled={disabled}
        className="w-full text-sm font-medium border-b py-0.5 focus:outline-none transition-colors bg-transparent disabled:opacity-60 disabled:cursor-not-allowed"
        style={{
          ...estiloCampoEditado(estado),
          borderColor: editado ? "var(--tc-primary)" : "transparent",
          background: editado ? "var(--tc-primary-tint)" : "transparent",
        }}
      >
        <option value="">—</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Etiqueta del recorrido local -> nube para campos sin texto propio que teñir
 * (los interruptores). Misma semantica de color que `estiloCampoEditado`.
 */
function EtiquetaCampoEditado({ estado }: { estado?: EstadoCampoEditado }) {
  if (!estado) return null;
  return (
    <span className="text-[11px] uppercase tracking-wide shrink-0" style={estiloCampoEditado(estado)}>
      {estado === "pendiente" ? "Editado" : "Actualizado"}
    </span>
  );
}

/**
 * «Gestión local» (guardado, última modificación e ID de Dataverse) en UNA
 * línea, al pie de la cabecera bajo e-Mail's y ⋮, en letra pequeña (es
 * información secundaria). Sin agrandar la cabecera ni tapar nada:
 *  - el ancho llega, hacia la izquierda, hasta donde terminan el curso y el
 *    tutor de la cabecera (las líneas `data-linea-meta` que tiene al lado),
 *    y nunca es menor que la fila e-Mail's + ⋮;
 *  - la letra se achica (10,5 → 8 px) hasta que la línea cabe;
 *  - si aun así no cabe, se alinea a la izquierda y se recorta con «…»
 *    (primero el ID; las fechas solo si hace falta).
 * Se vuelve a medir al cambiar el tamaño de la ventana o de la cabecera. El
 * texto completo está siempre en el título (al pasar el ratón).
 */
function InfoGestionLocal({
  guardadoEn,
  modificadoEn,
  rowId,
  ancho,
}: {
  guardadoEn: string;
  modificadoEn: string;
  rowId: string | null;
  /** Ancho de la fila e-Mail's + ⋮: el mínimo que ocupa. */
  ancho: number;
}) {
  const cajaRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const caja = cajaRef.current;
    const columna = caja?.parentElement;
    const cabecera = columna?.parentElement;
    if (!caja || !columna || !cabecera) return;
    const lineas = Array.from(cabecera.querySelectorAll<HTMLElement>("[data-linea-meta]"));
    const ajustar = () => {
      // Sitio libre: desde lo último escrito en las líneas de la cabecera que
      // quedan a la misma altura (nombre, curso, tutor) hasta el borde derecho
      // de la columna de botones.
      caja.style.width = `${ancho}px`;
      const banda = caja.getBoundingClientRect();
      const derecha = columna.getBoundingClientRect().right;
      let ocupado = 0;
      for (const linea of lineas) {
        for (const hijo of Array.from(linea.children) as HTMLElement[]) {
          const rect = hijo.getBoundingClientRect();
          if (rect.bottom <= banda.top || rect.top >= banda.bottom) continue;
          ocupado = Math.max(ocupado, finTexto(hijo, rect));
        }
      }
      const libre = ocupado ? derecha - ocupado - 16 : columna.getBoundingClientRect().width;
      caja.style.width = `${Math.max(ancho, Math.floor(libre))}px`;
      // Ancho que necesita la línea entera (con el ID sin recortar): la suma
      // de sus partes y los huecos. Primero se achica la letra; solo si ni así
      // cabe, el ID se recorta con «…».
      const necesario = () => {
        const partes = Array.from(caja.children) as HTMLElement[];
        const hueco = parseFloat(getComputedStyle(caja).columnGap) || 0;
        return partes.reduce((t, el) => t + el.scrollWidth, 0) + hueco * Math.max(0, partes.length - 1);
      };
      let f = LETRA_GESTION_MAX;
      caja.style.fontSize = `${f}px`;
      while (f > LETRA_GESTION_MIN && necesario() > caja.clientWidth + 1) {
        f -= 0.5;
        caja.style.fontSize = `${f}px`;
      }
      // Si ni con la letra más pequeña cabe, se alinea a la izquierda para que
      // se lea el principio, y se recorta por el final (primero el ID).
      caja.style.justifyContent = necesario() > caja.clientWidth + 1 ? "flex-start" : "flex-end";
    };
    ajustar();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(ajustar);
    ro.observe(columna);
    ro.observe(cabecera);
    lineas.forEach((l) => ro.observe(l));
    return () => ro.disconnect();
  }, [guardadoEn, modificadoEn, rowId, ancho]);

  const guardado = fechaHoraCorta(guardadoEn);
  const modificado = fechaHoraCorta(modificadoEn);
  const completo = `Gestión local · Guardado en local ${guardado} · Última modificación ${modificado}${rowId ? ` · ID Dataverse ${rowId}` : ""}`;
  const valor = { color: "var(--tc-ink-soft)" };
  return (
    <div
      ref={cajaRef}
      data-testid="info-gestion-local"
      title={completo}
      className="mt-1 flex items-baseline justify-end gap-x-2.5 whitespace-nowrap overflow-hidden"
      style={{ width: ancho, lineHeight: 1.25, color: "var(--tc-ink-mute)", fontSize: LETRA_GESTION_MAX, opacity: 0.85 }}
    >
      <span className="shrink-0 font-semibold">Gestión local</span>
      <span className="min-w-0 truncate" style={{ flexShrink: 0.001 }}>
        Guardado <span style={valor}>{guardado}</span>
      </span>
      <span className="min-w-0 truncate" style={{ flexShrink: 0.001 }}>
        Modificado <span style={valor}>{modificado}</span>
      </span>
      {rowId && (
        <span className="min-w-0 truncate" style={{ flexShrink: 1000 }}>
          ID <span className="select-all" style={valor}>{rowId}</span>
        </span>
      )}
    </div>
  );
}

const LETRA_GESTION_MAX = 10.5;
const LETRA_GESTION_MIN = 8;

/**
 * Dónde acaba lo escrito en un elemento de la cabecera. En los campos (nombre,
 * apellidos) el recuadro es más ancho que el texto: se mide el texto.
 */
function finTexto(el: HTMLElement, rect: DOMRect): number {
  if (!(el instanceof HTMLInputElement)) return rect.right;
  const estilo = getComputedStyle(el);
  const lienzo = document.createElement("canvas").getContext("2d");
  if (!lienzo) return rect.right;
  lienzo.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
  const texto = el.value || el.placeholder;
  const ancho = lienzo.measureText(texto).width + parseFloat(estilo.paddingLeft || "0");
  return Math.min(rect.right, rect.left + ancho);
}

/** «16/10/2026 12:22» (sin segundos), para la línea de Gestión local. */
function fechaHoraCorta(iso: string): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return "—";
  return `${f.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" })} ${f.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`;
}

function ToggleField({
  label,
  checked,
  onChange,
  disabled,
  estado,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  estado?: EstadoCampoEditado;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-xs uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>{label}</p>
      <div className="flex items-center gap-1.5 shrink-0">
      <EtiquetaCampoEditado estado={estado} />
      <button
        type="button"
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          background: checked ? "var(--tc-primary)" : "var(--tc-border)",
        }}
      >
        <span
          className={
            "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform " +
            (checked ? "translate-x-4" : "translate-x-0.5")
          }
        />
      </button>
      </div>
    </div>
  );
}

/** Interruptor «Ampliación de matrícula» de la cabecera de la ficha. */
function InterruptorAmpliacion({
  matricula: m,
  activo,
  disabled,
  onClick,
}: {
  matricula: MatriculaLocal;
  activo: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const e = m.ampliacionEnEspera;
  const fecha = (iso: string | null | undefined) =>
    iso ? new Date(iso).toLocaleDateString("es-ES") : "";
  const detalle =
    activo && e
      ? [
          `Ampliación a ${e.cursoDestino} autorizada el ${fecha(e.activadaEn)}.`,
          ...(enviosDe(e).length
            ? enviosDe(e).map(
                (envio, i) => `Correo ${i + 1}: ${fecha(envio.enviadoEn)} a ${envio.enviadoA} · clave ${envio.clave}`,
              )
            : ["No se envió correo."]),
          e.documentos.length ? `Documentos añadidos: ${e.documentos.join(", ")}.` : "No se añadieron documentos.",
          "Se cierra sola al enlazar la ampliación que llegue del formulario web.",
          disabled ? "" : "Pulsa para desactivarla.",
        ]
          .filter(Boolean)
          .join("\n")
      : "Activa la ampliación: añade los escaneados al PDF y envía el correo con el enlace a la matrícula digital";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={onClick}
      disabled={disabled}
      title={detalle}
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-semibold border whitespace-nowrap transition-colors disabled:cursor-default"
      style={{
        minHeight: 36,
        background: activo ? "var(--tc-violet-bg)" : "var(--tc-card)",
        color: activo ? "var(--tc-violet-ink)" : "var(--tc-ink-soft)",
        borderColor: activo ? "var(--tc-violet-border)" : "var(--tc-border)",
      }}
    >
      <span
        aria-hidden
        className="relative inline-block w-7 h-4 rounded-full transition-colors"
        style={{ background: activo ? "var(--tc-violet-ink)" : "var(--tc-border)" }}
      >
        <span
          className="absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all"
          style={{ left: activo ? 14 : 2 }}
        />
      </span>
      {activo && e ? `Ampliación a ${e.cursoDestino} · esperando matrícula` : "Ampliación de matrícula"}
    </button>
  );
}
