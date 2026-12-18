import { usePagosFraccionados } from "../hooks/usePagosFraccionados";
import { enriquecerFilasConPago } from "../utils/pagosFraccionados";
import { AnimatePresence, motion } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FileType,
  GraduationCap,
  Filter,
  FilterX,
  GripVertical,
  ListPlus,
  Maximize2,
  MoreVertical,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import ExcelJS from 'exceljs';
import type { AppConfig } from '../../electron/config-store';
import type {
  CampoKey,
  ConfigInforme,
  EstadoTramite,
  FilaInforme,
  FiltroInforme,
  MatriculaLocal,
  Solicitud,
} from '../api/types';
import { ESTADO } from '../api/types';
import { ordenDiaSemana } from '../data/horariosListas';
import { useCursoContext } from '../contexts/CursoContextProvider';
import { useAppMode } from '../contexts/AppModeProvider';
import { useEscenarioHorario } from '../contexts/EscenarioHorarioContext';
import { useLocalMatriculas } from '../hooks/useLocalMatriculas';
import { useProfesorado } from '../hooks/useProfesorado';
import { useSolicitudes } from '../hooks/useSolicitudes';
import LocalEditModal from '../components/LocalEditModal';
import CertificadosBecasModal from '../components/modals/CertificadosBecasModal';
import { toTitleCase } from '../utils/formatText';
import {
  FORMAS_PAGO,
  HORAS_SALIDA,
  REDUCCIONES_TASAS,
  REDUCCIONES_TASAS_MAP,
  REDUCCIONES_TASAS_REVERSE,
} from '../data/matriculaOpciones';
import {
  CAMPO_MAP,
  CAMPOS_ASIGNATURA,
  CAMPOS_DEFECTO_MODO,
  CAMPOS_HORARIO,
  CAMPOS_META,
  CAMPOS_NOTAS_ANTERIOR,
  CAMPOS_PROFESORADO,
  CAMPOS_PROFESORADO_CARGA,
  CAMPOS_PROFESORADO_COMPLEMENTARIO,
  ESTADO_ASIGNATURA_LABELS,
  ESTADO_TRAMITE_LABELS,
  INFORME_VACIO,
  INFORMES_PREDEFINIDOS,
  camposDeModo,
  esCampoHorario,
  formatoEurosCelda,
  getOperadores,
  type CampoMeta,
} from '../data/informesConfig';
import { buildHtmlInforme } from '../utils/pdfInforme';
import { numerarPaginasPdf } from '../utils/pdfNumerarPaginas';
import { buildFilasProfesorado } from '../utils/informeProfesorado';
import { buildFilasNotasAnteriores } from '../utils/informeNotasAnteriores';
import { useNotasAnteriores } from '../hooks/useNotasAnteriores';
import { cursoAnterior } from '../utils/comprobarNotas';
import { generarExcelHorarios, type OpcionesHorario } from '../utils/excelHorarios';
import { fusionarHorarios, parseHorariosExcelCrudo, type ResultadoFusion, type FilaCrudaHorario } from '../utils/fusionHorarios';
import { validarCrudasConVentanaNativa } from '../utils/validarHorariosCargados';
import {
  obtenerValoresHorario,
  actualizarHorariosStore,
  detectarHuerfanasAlmacen,
  enriquecerFilasConHorario,
  enriquecerFilasConTutor,
  type HuerfanaAlmacen,
} from '../utils/horariosPersistencia';
import { asignaturasCursadas } from '../utils/repetidorSuelta';
import type { HorariosCursoData, FormatoHorarios, HorariosEntry } from '../../electron/horarios-data-store';
import { CODIGOS_COMPLEMENTARIO } from '../../electron/profesorado-complementario';
import { norm } from '../utils/horarioExcel';
import {
  CSS_BLOQUE_COMPLEMENTARIO,
  htmlBloqueComplementario,
  tieneDatosComplementario,
} from '../utils/horarioComplementario';
import {
  NOMBRE_LISTADO_DELPHOS,
  PRESET_DELPHOS_DEFECTO,
  buscarPresetDelphos,
  buscarPresetVinculado,
} from '../utils/listadoDelphos';
import { avisar, confirmar } from "../utils/dialogos";

interface Props {
  config: AppConfig;
  /**
   * Nombre de un informe guardado al que queda atada la pantalla (el botón
   * «Listado Horarios.Delphos» de Profesorado). Se abre siempre ese informe,
   * sin selector ni cambio de modo, y cada cambio de columnas, filtros, orden,
   * agrupamiento o cabecera del PDF se guarda solo en él: así se ve igual desde
   * Informes y desde el botón.
   */
  presetVinculado?: string;
  /** Con `presetVinculado`: vuelve a la pantalla de origen. */
  onCerrar?: () => void;
  /**
   * Solo estos profesores (apellidos y nombre, como en `h_prof`). Es un filtro
   * del momento: no se guarda en el informe. Vacío o sin pasar = todos.
   */
  soloProfesores?: string[];
}

interface ColDragState {
  colIdx: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}

const SELECT_DATA_CAMPOS = new Set<CampoKey>(
  [...CAMPO_MAP.values()].filter(c => c.valorType === 'select_data').map(c => c.key),
);

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Texto que resume la configuración del PDF (con sus valores por defecto
 * aplicados) para poder comparar de un vistazo la que hay en pantalla con la
 * que tiene guardada el preset y saber si queda algo por guardar.
 */
function huellaConfigPdf(
  c: ConfigInforme['pdfCabecera'],
  nombreDefecto: string,
): string {
  const anchos = c?.anchosColumna ?? null;
  return JSON.stringify({
    titulo: c?.titulo || nombreDefecto,
    subtitulo: c?.subtitulo ?? '',
    mostrarFiltros: c?.mostrarFiltros ?? true,
    mostrarOrden: c?.mostrarOrden ?? true,
    mostrarAgrupacion: c?.mostrarAgrupacion ?? true,
    mostrarFecha: c?.mostrarFecha ?? true,
    repetirCabeceraTabla: c?.repetirCabeceraTabla ?? true,
    saltoPaginaNivel: c?.saltoPaginaNivel ?? null,
    incluirComplementario: c?.incluirComplementario ?? true,
    incluirSinClases: c?.incluirSinClases ?? true,
    numerarPaginas: c?.numerarPaginas ?? false,
    // Ordenado por clave: el orden de las columnas no debe contar como cambio.
    anchosColumna: anchos
      ? Object.keys(anchos).sort().map(k => `${k}:${anchos[k as CampoKey]}`)
      : null,
  });
}

// Ancho (px) por debajo del cual los iconos de acción de la cabecera se
// colapsan en un menú de tres puntos para no invadir la columna contigua.
const UMBRAL_COLAPSO_COL = 130;

// Conserva el informe en el que se está trabajando entre cambios de pestaña.
// La pantalla de Informes se monta/desmonta al cambiar de pestaña, así que sin
// esto el estado local se reiniciaría a «--Personalizado--» (INFORME_VACIO).
let informeEnCurso: ConfigInforme | null = null;

function formatFecha(iso: string | null): string {
  if (!iso) return '—';
  try {
    const [y, m, d] = iso.split('T')[0].split('-');
    return `${d}/${m}/${y}`;
  } catch {
    return iso;
  }
}

function formatCelda(s: FilaInforme, campo: CampoMeta): string {
  const val = s[campo.key as keyof FilaInforme];
  if (val === null || val === undefined) return '—';
  if (campo.tipo === 'booleano') return val ? 'Sí' : 'No';
  if (campo.tipo === 'fecha')    return formatFecha(String(val));
  if (campo.tipo === 'estado')   return ESTADO_TRAMITE_LABELS[val as number] ?? String(val);
  if (campo.tipo === 'estado_asignatura') return ESTADO_ASIGNATURA_LABELS[val as number] ?? String(val);
  if (campo.formato === 'euros' && typeof val === 'number') return formatoEurosCelda(val);
  return String(val) || '—';
}

/** Deserializa el `valor` de un filtro `en_lista` (JSON de valores mostrados). */
export function parseListaValor(valor: string): string[] {
  try {
    const arr = JSON.parse(valor);
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return [];
  }
}

export function aplicarFiltros(solicitudes: FilaInforme[], filtros: FiltroInforme[]): FilaInforme[] {
  if (filtros.length === 0) return solicitudes;
  return solicitudes.filter(s =>
    filtros.every(f => {
      const val = s[f.campo as keyof FilaInforme];
      switch (f.operador) {
        case 'igual':    return f.valor === '' || String(val ?? '').toLowerCase() === f.valor.toLowerCase();
        case 'contiene': return f.valor === '' || String(val ?? '').toLowerCase().includes(f.valor.toLowerCase());
        case 'distinto': return String(val ?? '').toLowerCase() !== f.valor.toLowerCase();
        case 'es_true':  return val === true;
        case 'es_false': return val === false;
        case 'vacio':    return val === null || val === undefined || val === '';
        case 'no_vacio': return val !== null && val !== undefined && val !== '';
        case 'mayor_que':   { const n = Number(val); const v = Number(f.valor); return !isNaN(n) && !isNaN(v) && n > v; }
        case 'menor_que':   { const n = Number(val); const v = Number(f.valor); return !isNaN(n) && !isNaN(v) && n < v; }
        case 'mayor_igual': { const n = Number(val); const v = Number(f.valor); return !isNaN(n) && !isNaN(v) && n >= v; }
        case 'menor_igual': { const n = Number(val); const v = Number(f.valor); return !isNaN(n) && !isNaN(v) && n <= v; }
        case 'en_lista': {
          const seleccion = parseListaValor(f.valor);
          // Sin selección no hay criterio: no filtra (se muestran todas las filas).
          if (seleccion.length === 0) return true;
          // Comparamos contra el valor MOSTRADO (igual que las casillas de la
          // lista), para que Sí/No, estados y fechas casen con lo que ve el usuario.
          const meta = CAMPO_MAP.get(f.campo);
          const mostrado = meta ? formatCelda(s, meta) : String(val ?? '—');
          return seleccion.includes(mostrado);
        }
        default:         return true;
      }
    }),
  );
}

function aplicarOrden(solicitudes: FilaInforme[], orden: { id: string; campo: CampoKey; direccion: 'asc' | 'desc' }[]): FilaInforme[] {
  if (orden.length === 0) return solicitudes;
  return [...solicitudes].sort((a, b) => {
    for (const o of orden) {
      const va = String(a[o.campo as keyof FilaInforme] ?? '');
      const vb = String(b[o.campo as keyof FilaInforme] ?? '');
      // Si la columna contiene días de la semana (Día 1, Día 2…) se ordena por
      // el orden natural de la semana —lunes, martes, miércoles…— y no por
      // alfabeto. Solo cuando AMBOS valores son días; en cualquier otro caso
      // (texto suelto, celdas vacías) se mantiene la comparación de siempre.
      const diaA = ordenDiaSemana(va);
      const diaB = ordenDiaSemana(vb);
      const cmp = diaA > 0 && diaB > 0
        ? diaA - diaB
        : va.localeCompare(vb, 'es', { sensitivity: 'base', numeric: true });
      if (cmp !== 0) return o.direccion === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
}

export function describeFiltro(f: FiltroInforme): string {
  const meta = CAMPO_MAP.get(f.campo);
  if (f.operador === 'en_lista') {
    const vals = parseListaValor(f.valor).map(v => (v === '—' ? '(vacías)' : v));
    if (vals.length === 0) return `${meta?.label ?? f.campo}: (ninguno)`;
    const muestra = vals.slice(0, 2).join(', ');
    const resto = vals.length > 2 ? ` +${vals.length - 2}` : '';
    return `${meta?.label ?? f.campo}: ${muestra}${resto}`;
  }
  const ops  = getOperadores(meta?.tipo ?? 'texto');
  const op   = ops.find(o => o.key === f.operador) ?? ops[0];
  const valorPart = op.needsValor && f.valor ? ` "${valorLabel(meta, f.valor)}"` : '';
  return `${meta?.label ?? f.campo} ${op.label}${valorPart}`;
}

/**
 * ¿El filtro tiene un criterio real y por tanto debe considerarse "activo"?
 * Una condición sin valor (p. ej. «es igual a» vacío) o una lista sin ninguna
 * selección no restringen nada: no cuentan como filtro activo.
 */
export function esFiltroActivo(f: FiltroInforme): boolean {
  if (f.operador === 'en_lista') return parseListaValor(f.valor).length > 0;
  const meta = CAMPO_MAP.get(f.campo);
  const op = getOperadores(meta?.tipo ?? 'texto').find(o => o.key === f.operador);
  if (op && !op.needsValor) return true; // es Sí/No, está vacío, no está vacío…
  return f.valor.trim() !== '';
}

// ── Filtro directo de anulados (botón de la barra) ─────────────────────────
export type FiltroAnulados = 'ambos' | 'noAnulados' | 'anulados';

/**
 * Qué muestra ahora el informe respecto a «Anulación», leyendo sus filtros
 * (los del botón y los puestos a mano desde la columna). Si el criterio no es
 * uno de los dos casos claros, se considera «ambos».
 */
export function estadoFiltroAnulados(filtros: FiltroInforme[]): FiltroAnulados {
  // Sin ningún filtro de «Anulación» manda el valor por defecto: no anulados.
  if (!filtros.some(f => f.campo === 'anulacion' && esFiltroActivo(f))) return 'noAnulados';
  let si = true;
  let no = true;
  for (const f of filtros) {
    if (f.campo !== 'anulacion' || !esFiltroActivo(f)) continue;
    if (f.operador === 'es_true') no = false;
    else if (f.operador === 'es_false') si = false;
    else if (f.operador === 'en_lista') {
      const sel = parseListaValor(f.valor);
      if (!sel.includes('Sí')) si = false;
      if (!sel.includes('No')) no = false;
    }
  }
  if (si && !no) return 'anulados';
  if (no && !si) return 'noAnulados';
  return 'ambos';
}

/**
 * Sustituye los filtros de «Anulación» por el del botón: una lista con «No»
 * (no anulados), con «Sí» (anulados) o con los dos (ambos). El filtro se guarda en
 * el informe como cualquier otro, así sale en el PDF y en los presets.
 */
export function conFiltroAnulados(filtros: FiltroInforme[], estado: FiltroAnulados): FiltroInforme[] {
  const idx = filtros.findIndex(f => f.campo === 'anulacion');
  const resto = filtros.filter(f => f.campo !== 'anulacion');
  const previo = filtros.find(f => f.campo === 'anulacion' && f.operador === 'en_lista');
  const nuevo: FiltroInforme = {
    id: previo?.id ?? crypto.randomUUID(),
    campo: 'anulacion',
    operador: 'en_lista',
    // «Ambos» se guarda explícito (Sí y No): sin filtro, el informe volvería
    // a su valor por defecto, que es «No anulados».
    valor: JSON.stringify(estado === 'anulados' ? ['Sí'] : estado === 'ambos' ? ['Sí', 'No'] : ['No']),
  };
  // Se deja en el mismo puesto que tenía el filtro anterior (la numeración de
  // las cápsulas no salta); si no había, va al final.
  const pos = idx === -1 ? resto.length : Math.min(idx, resto.length);
  return [...resto.slice(0, pos), nuevo, ...resto.slice(pos)];
}

const ID_DEFECTO_ANULADOS = 'defecto-anulacion';

/**
 * Filtros que de verdad se aplican: los del informe y, si no tiene ninguno de
 * «Anulación», el de por defecto (solo no anulados). No se guarda en el
 * informe; en modo profesorado (y en el de notas del curso anterior) no hay
 * matrículas de este curso y no se añade.
 */
export function filtrosConDefectoAnulados(filtros: FiltroInforme[], modo: ConfigInforme['modo']): FiltroInforme[] {
  if (modo === 'profesorado' || modo === 'notasAnterior' || filtros.some(f => f.campo === 'anulacion')) return filtros;
  return [...filtros, { id: ID_DEFECTO_ANULADOS, campo: 'anulacion', operador: 'en_lista', valor: '["No"]' }];
}

/** ¿Restringe algo? El «Ambos» de anulación (Sí y No) no cuenta: no quita filas. */
function filtroRestringe(f: FiltroInforme): boolean {
  if (!esFiltroActivo(f)) return false;
  if (f.campo === 'anulacion' && f.operador === 'en_lista') {
    const sel = parseListaValor(f.valor);
    return !(sel.includes('Sí') && sel.includes('No'));
  }
  return true;
}

/** Etiqueta legible de un valor de filtro (traduce códigos de estado a su texto). */
function valorLabel(meta: CampoMeta | undefined, valor: string): string {
  if (!valor) return valor;
  if (meta?.tipo === 'estado') return ESTADO_TRAMITE_LABELS[Number(valor)] ?? valor;
  if (meta?.tipo === 'estado_asignatura') return ESTADO_ASIGNATURA_LABELS[Number(valor)] ?? valor;
  return valor;
}

function describeFiltros(filtros: FiltroInforme[]): string {
  return filtros.map(describeFiltro).join('; ');
}

/** Describe el orden aplicado (campo + sentido) para la línea de meta del PDF. */
function describeOrden(orden: { campo: CampoKey; direccion: 'asc' | 'desc' }[]): string {
  return orden
    .map(o => {
      const meta = CAMPO_MAP.get(o.campo);
      const flecha = o.direccion === 'asc' ? '↑' : '↓';
      return `${meta?.label ?? o.campo} ${flecha}`;
    })
    .join(', ');
}

/** Describe los niveles de agrupación aplicados para la línea de meta del PDF. */
function describeAgrupacion(niveles: CampoKey[]): string {
  return niveles.map(k => CAMPO_MAP.get(k)?.label ?? k).join(' › ');
}

/** Normaliza el campo `agruparPor` (string | array | null) a una lista ordenada
 *  de niveles de agrupamiento. */
function nivelesAgrupacion(agruparPor: ConfigInforme['agruparPor']): CampoKey[] {
  if (!agruparPor) return [];
  return Array.isArray(agruparPor) ? agruparPor : [agruparPor];
}

function buildNombreCompleto(apellidos: string, nombre: string): string {
  const a = (apellidos ?? '').trim();
  const n = (nombre ?? '').trim();
  if (a && n) return `${a}, ${n}`;
  return a || n || '';
}

function localToSolicitud(r: MatriculaLocal, estado: EstadoTramite): FilaInforme {
  return {
    rowId: r.localId,
    nOrden: r.nOrden,
    nombreMatricula: r.nombreMatricula,
    nombre: r.nombre,
    apellidos: r.apellidos,
    nombreCompleto: buildNombreCompleto(r.apellidos, r.nombre),
    dni: r.dni,
    email: r.email,
    telefono: r.telefono,
    fechaNacimiento: r.fechaNacimiento,
    domicilio: r.domicilio,
    localidad: r.localidad,
    provincia: r.provincia,
    cp: r.cp,
    fechaInscripcion: r.fechaInscripcion,
    createdon: r.createdon,
    modifiedon: r._modificadoEn ?? r.createdon,
    cursoEscolar: r.cursoEscolar,
    ensenanzaCurso: r.ensenanzaCurso,
    especialidad: r.especialidad,
    formaPago: r.formaPago,
    reduccionTasas: r.reduccionTasas,
    autorizacionImagen: r.autorizacionImagen,
    disponibilidadManana: r.disponibilidadManana,
    horaSalida: r.horaSalida,
    estado,
    docFaltante: r.docFaltante,
    ampliacion: r.ampliacion,
    ampliada: r.ampliada,
    repetidor: r.repetidor,
    anulacion: r.anulacion,
    esTemporal: !!r.esTemporal && r.temporalEstado !== "sustituido",
    _localId: r.localId,
  };
}

function solicitudToFila(s: Solicitud): FilaInforme {
  return { ...s, nombreCompleto: buildNombreCompleto(s.apellidos, s.nombre) };
}

/**
 * Construye la lista de filas en modo alumno combinando solicitudes remotas
 * (cualquier estado) con datos locales cuando los haya (mismo origenRowId).
 * Las matrículas locales sin solicitud remota se incluyen al final con su
 * estado conocido (TRAMITADO por defecto).
 */
/**
 * Registro de la nube que corresponde a una matrícula local. Una ampliación
 * comparte `origenRowId` con su original, así que se usa su propio rowId (o su
 * localId si aún no está subida) para no tapar a la original.
 */
function claveNube(m: MatriculaLocal): string {
  if (m.rowId) return m.rowId;
  return m.ampliacion ? m.localId : m.origenRowId;
}

function buildFilasAlumno(
  solicitudes: Solicitud[],
  matriculas: MatriculaLocal[],
): FilaInforme[] {
  const localByOrigen = new Map<string, MatriculaLocal>();
  for (const m of matriculas) localByOrigen.set(claveNube(m), m);

  const filas: FilaInforme[] = [];
  const usados = new Set<string>();
  for (const s of solicitudes) {
    const local = localByOrigen.get(s.rowId);
    if (local) {
      usados.add(local.localId);
      filas.push(localToSolicitud(local, s.estado));
    } else {
      filas.push(solicitudToFila(s));
    }
  }
  for (const m of matriculas) {
    if (m.esTemporal && m.temporalEstado === "sustituido") continue; // ya reemplazado por el alumno real
    if (!usados.has(m.localId)) filas.push(localToSolicitud(m, ESTADO.TRAMITADO));
  }
  return filas;
}

/**
 * Expande a una fila por (alumno × asignatura). Solo aparecen alumnos con
 * datos locales (las solicitudes remotas no tienen asignaturas cargadas).
 */
function buildFilasAsignatura(
  solicitudes: Solicitud[],
  matriculas: MatriculaLocal[],
): FilaInforme[] {
  const estadoByOrigen = new Map<string, EstadoTramite>();
  for (const s of solicitudes) estadoByOrigen.set(s.rowId, s.estado);

  const filas: FilaInforme[] = [];
  for (const m of matriculas) {
    if (m.esTemporal && m.temporalEstado === "sustituido") continue; // ya reemplazado por el alumno real
    const estado = estadoByOrigen.get(claveNube(m)) ?? ESTADO.TRAMITADO;
    const base = localToSolicitud(m, estado);
    for (const a of asignaturasCursadas(m, m.asignaturas)) {
      filas.push({
        ...base,
        rowId: `${m.localId}|${a.localId}`,
        asigNombre: a.nombre,
        asigCodigo: a.codigo,
        asigEstado: a.estado,
        asigHorario: a.horario,
        asigObservaciones: a.observaciones,
      });
    }
  }
  return filas;
}

/**
 * Lista de valores tipo Excel para el popover de una columna: casillas con
 * buscador y "(Seleccionar todo)". `seleccionados === null` significa que están
 * todos marcados (sin restricción). Componente a nivel de módulo para que
 * conserve el texto de búsqueda entre renders del padre.
 */
function ListaValoresFiltro({
  valores,
  seleccionados,
  onToggleValor,
  onToggleTodos,
}: {
  valores: string[];
  seleccionados: Set<string> | null;
  onToggleValor: (valor: string) => void;
  onToggleTodos: (marcarTodos: boolean) => void;
}) {
  const [busqueda, setBusqueda] = useState('');
  const selectAllRef = useRef<HTMLInputElement>(null);

  const etiqueta = (v: string) => (v === '—' ? '(Vacías)' : v);
  const q = busqueda.trim().toLowerCase();
  const visibles = q ? valores.filter(v => etiqueta(v).toLowerCase().includes(q)) : valores;

  const total = valores.length;
  const marcados = seleccionados === null ? total : seleccionados.size;
  const todos = marcados === total;
  const ninguno = marcados === 0;

  useEffect(() => {
    if (selectAllRef.current) selectAllRef.current.indeterminate = !todos && !ninguno;
  }, [todos, ninguno]);

  const estaMarcado = (v: string) => seleccionados === null || seleccionados.has(v);

  return (
    <div className="mt-1">
      <input
        type="text"
        value={busqueda}
        onChange={e => setBusqueda(e.target.value)}
        placeholder="Buscar…"
        className="w-full text-xs border border-[var(--tc-border)] rounded-md px-2 py-1 mb-1.5 focus:outline-none focus:ring-1 focus:ring-amber-400 focus:border-[var(--tc-warn-border)]"
      />
      <label className="flex items-center gap-1.5 px-1 py-1 rounded hover:bg-[var(--tc-warn-bg)]/60 cursor-pointer select-none">
        <input
          ref={selectAllRef}
          type="checkbox"
          checked={todos}
          onChange={() => onToggleTodos(!todos)}
          className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500"
        />
        <span className="text-[12px] font-semibold text-[var(--tc-ink-soft)]">(Seleccionar todo)</span>
      </label>
      <div className="max-h-44 overflow-y-auto border border-[var(--tc-border-soft)] rounded-md">
        {visibles.length === 0 ? (
          <div className="text-[12px] text-[var(--tc-ink-mute)] px-2 py-2">Sin coincidencias.</div>
        ) : (
          visibles.map(v => (
            <label
              key={v}
              className="flex items-center gap-1.5 px-1.5 py-1 rounded hover:bg-[var(--tc-warn-bg)]/60 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={estaMarcado(v)}
                onChange={() => onToggleValor(v)}
                className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500"
              />
              <span className="text-xs text-[var(--tc-ink)] truncate" title={etiqueta(v)}>{etiqueta(v)}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}

// ── Edición en línea (modo edición del informe) ────────────────────────────
// Cómo se edita cada columna que corresponde a un campo de la matrícula local.
// Las claves coinciden con las de MatriculaLocal, así que se guardan directas.
type TipoEdicion = 'texto' | 'titulo' | 'fecha' | 'booleano' | 'select';
interface CampoEditable {
  tipo: TipoEdicion;
  /** Si el valor vacío debe guardarse como null (en vez de cadena vacía). */
  anulable: boolean;
  /** Opciones para los desplegables. */
  opciones?: string[];
}

const CAMPOS_EDITABLES: Partial<Record<CampoKey, CampoEditable>> = {
  nombre:               { tipo: 'titulo', anulable: false },
  apellidos:            { tipo: 'titulo', anulable: false },
  dni:                  { tipo: 'texto',  anulable: false },
  email:                { tipo: 'texto',  anulable: false },
  telefono:             { tipo: 'texto',  anulable: true  },
  fechaNacimiento:      { tipo: 'fecha',  anulable: true  },
  domicilio:            { tipo: 'titulo', anulable: true  },
  localidad:            { tipo: 'titulo', anulable: true  },
  provincia:            { tipo: 'titulo', anulable: true  },
  cp:                   { tipo: 'texto',  anulable: true  },
  formaPago:            { tipo: 'select', anulable: true, opciones: FORMAS_PAGO },
  reduccionTasas:       { tipo: 'select', anulable: true, opciones: REDUCCIONES_TASAS },
  autorizacionImagen:   { tipo: 'booleano', anulable: false },
  disponibilidadManana: { tipo: 'booleano', anulable: false },
  horaSalida:           { tipo: 'select', anulable: true, opciones: HORAS_SALIDA },
  docFaltante:          { tipo: 'texto',  anulable: true  },
};

/**
 * Celda editable dentro del informe (solo en modo edición). Mantiene su propio
 * texto mientras se escribe y guarda en Local al salir del campo (blur) o al
 * cambiar el desplegable/casilla. La clave del campo coincide con la de
 * MatriculaLocal, por lo que el cambio se guarda directamente.
 */
function CeldaEditableInforme({
  campoKey,
  cfg,
  matricula,
  onGuardar,
}: {
  campoKey: CampoKey;
  cfg: CampoEditable;
  matricula: MatriculaLocal;
  onGuardar: (localId: string, changes: Partial<MatriculaLocal>) => void;
}) {
  const rawActual = (matricula as unknown as Record<string, unknown>)[campoKey];

  // Casilla booleana: guarda al instante al marcar/desmarcar.
  if (cfg.tipo === 'booleano') {
    return (
      <input
        type="checkbox"
        checked={!!rawActual}
        onChange={e => onGuardar(matricula.localId, { [campoKey]: e.target.checked, _pendienteSubida: true })}
        className="w-4 h-4 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500 cursor-pointer"
      />
    );
  }

  // Valor mostrado en el campo. La reducción de tasas se guarda como código,
  // pero se muestra con su etiqueta legible.
  const displayActual =
    campoKey === 'reduccionTasas'
      ? REDUCCIONES_TASAS_MAP[String(rawActual ?? '')] ?? String(rawActual ?? '')
      : String(rawActual ?? '');

  const [val, setVal] = useState<string>(displayActual);
  // Si el dato cambia por fuera (tras guardar y recargar), refresca el campo.
  useEffect(() => { setVal(displayActual); }, [displayActual]);

  function guardar() {
    const t = val.trim();
    let nuevo: string | null;
    if (campoKey === 'reduccionTasas') {
      const code = REDUCCIONES_TASAS_REVERSE[t] ?? t;
      nuevo = code || null;
    } else if (cfg.tipo === 'titulo') {
      nuevo = cfg.anulable ? (toTitleCase(t) || null) : (toTitleCase(t) ?? t);
    } else {
      nuevo = cfg.anulable ? (t || null) : t;
    }
    const actual = (rawActual ?? (cfg.anulable ? null : '')) as string | null;
    if (nuevo === actual) return; // sin cambios: no guarda
    onGuardar(matricula.localId, { [campoKey]: nuevo, _pendienteSubida: true });
  }

  const inputCls =
    'w-full text-sm bg-[var(--tc-warn-bg)]/60 border border-[var(--tc-warn-border)]/70 rounded px-1.5 py-0.5 ' +
    'text-[var(--tc-ink)] focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500';

  if (cfg.tipo === 'select') {
    return (
      <select
        value={val}
        onChange={e => setVal(e.target.value)}
        onBlur={guardar}
        className={inputCls + ' cursor-pointer'}
      >
        <option value="">—</option>
        {cfg.opciones!.map(o => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    );
  }

  return (
    <input
      type={cfg.tipo === 'fecha' ? 'date' : 'text'}
      value={val}
      onChange={e => setVal(e.target.value)}
      onBlur={guardar}
      onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      className={inputCls}
    />
  );
}

// ── Menú "Añadir campo" ─────────────────────────────────────────────────────
// Sección de campos disponibles de un grupo, con un icono en la cabecera que
// inserta todos los campos del grupo de una vez.
function GrupoCamposDisponibles({
  titulo,
  campos,
  mostrarSeparador,
  onAddCampo,
  onAddGrupo,
}: {
  titulo: string;
  campos: CampoMeta[];
  mostrarSeparador: boolean;
  onAddCampo: (key: CampoKey) => void;
  onAddGrupo: (keys: CampoKey[]) => void;
}) {
  if (campos.length === 0) return null;
  return (
    <>
      {mostrarSeparador && <div className="h-px bg-[var(--tc-bg-panel)] my-1" />}
      <div className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--tc-warn-ink)]/70">
          {titulo}
        </span>
        <button
          onClick={() => onAddGrupo(campos.map(c => c.key))}
          title={`Insertar todos los campos de «${titulo}»`}
          className="flex items-center justify-center w-5 h-5 rounded text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
        >
          <ListPlus className="w-3.5 h-3.5" />
        </button>
      </div>
      {campos.map(c => (
        <button
          key={c.key}
          onClick={() => onAddCampo(c.key)}
          className="w-full text-left px-3 py-1.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
        >
          {c.label}
        </button>
      ))}
    </>
  );
}

/** Contenido del desplegable "Añadir campo": los grupos de campos con su icono
 *  de «insertar todos». Se reutiliza en el estado vacío y en la cabecera de la
 *  tabla. Los grupos vacíos no se pintan, así que cada modo enseña los suyos:
 *  matrícula/asignatura/horario en los informes de alumnado y ficha/carga
 *  docente/horario complementario en los de profesorado. */
function MenuAnadirCampo({
  matricula,
  asignatura,
  horario,
  profesoradoFicha,
  profesoradoCarga,
  profesoradoComplementario,
  notasAnterior,
  onAddCampo,
  onAddGrupo,
}: {
  matricula: CampoMeta[];
  asignatura: CampoMeta[];
  horario: CampoMeta[];
  profesoradoFicha: CampoMeta[];
  profesoradoCarga: CampoMeta[];
  profesoradoComplementario: CampoMeta[];
  notasAnterior: CampoMeta[];
  onAddCampo: (key: CampoKey) => void;
  onAddGrupo: (keys: CampoKey[]) => void;
}) {
  return (
    <>
      <GrupoCamposDisponibles
        titulo="Matrícula"
        campos={matricula}
        mostrarSeparador={false}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
      <GrupoCamposDisponibles
        titulo="Asignaturas matriculadas"
        campos={asignatura}
        mostrarSeparador={matricula.length > 0}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
      <GrupoCamposDisponibles
        titulo="Horario"
        campos={horario}
        mostrarSeparador={matricula.length > 0 || asignatura.length > 0}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
      <GrupoCamposDisponibles
        titulo="Ficha del profesorado"
        campos={profesoradoFicha}
        mostrarSeparador={false}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
      <GrupoCamposDisponibles
        titulo="Carga docente"
        campos={profesoradoCarga}
        mostrarSeparador={profesoradoFicha.length > 0}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
      <GrupoCamposDisponibles
        titulo="Horario complementario"
        campos={profesoradoComplementario}
        mostrarSeparador={profesoradoFicha.length > 0 || profesoradoCarga.length > 0}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
      <GrupoCamposDisponibles
        titulo="Notas del curso anterior"
        campos={notasAnterior}
        mostrarSeparador={false}
        onAddCampo={onAddCampo}
        onAddGrupo={onAddGrupo}
      />
    </>
  );
}

export default function InformesScreen({ config, presetVinculado, onCerrar, soloProfesores }: Props) {
  const { curso } = useCursoContext();
  const { isSoloLectura } = useAppMode();
  /** Si hay un escenario activo en el contexto, se usan sus entries en lugar del almacén. */
  const { escenarioActivo } = useEscenarioHorario();
  const { matriculas, isLoading: loadingLocal, actualizar } = useLocalMatriculas(curso);
  const q1 = useSolicitudes(config, ESTADO.PENDIENTE_TRAMITACION, curso);
  const q2 = useSolicitudes(config, ESTADO.PENDIENTE_VALIDACION, curso);
  const q3 = useSolicitudes(config, ESTADO.TRAMITADO, curso);

  const isLoading =
    loadingLocal || q1.isLoading || q2.isLoading || q3.isLoading;

  const [informe, setInforme] = useState<ConfigInforme>(() =>
    deepClone(
      presetVinculado
        ? presetVinculado === NOMBRE_LISTADO_DELPHOS
          ? PRESET_DELPHOS_DEFECTO
          : { ...INFORME_VACIO, nombre: presetVinculado }
        : informeEnCurso ?? INFORME_VACIO,
    ),
  );
  // Con informe vinculado: si ya se ha cargado (o creado) su preset, y lo
  // último guardado en disco, para no volver a guardar lo mismo.
  const [vinculoListo, setVinculoListo] = useState(!presetVinculado);
  const guardadoVinculoRef = useRef<string>('');
  const [vinculoGuardadoEn, setVinculoGuardadoEn] = useState<Date | null>(null);

  // Edición directa de una matrícula local desde el informe (queda pendiente de
  // subir a la nube; el cambio es solo local).
  const [editando, setEditando] = useState<MatriculaLocal | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Modo edición global: convierte las celdas editables del informe en campos
  // que se guardan en Local (pendientes de subir) al salir de cada campo.
  const [modoEdicion, setModoEdicion] = useState(false);

  // Excel de los certificados de becas (Enseñanzas Profesionales).
  const [showBecas, setShowBecas] = useState(false);

  // Guarda un solo campo de una matrícula local desde la edición en línea.
  function handleGuardarCampoInline(localId: string, changes: Partial<MatriculaLocal>) {
    void actualizar(localId, changes);
  }

  async function handleGuardarEdicion(changes: Partial<MatriculaLocal>) {
    if (!editando) return;
    setIsSaving(true);
    try {
      await actualizar(editando.localId, changes);
      setEditando(null);
    } finally {
      setIsSaving(false);
    }
  }

  // Recuerda el informe activo para conservarlo al volver a esta pestaña.
  useEffect(() => {
    // La vista vinculada no pisa el informe en curso de la pestaña Informes.
    if (!presetVinculado) informeEnCurso = informe;
  }, [informe, presetVinculado]);

  // Entradas del almacén de horarios del curso (para volcar las columnas de horario al informe)
  const [entriesHorario, setEntriesHorario] = useState<HorariosEntry[]>([]);
  // Profesorado: aporta la unidad de cada tutor a las columnas Tutor/a y Unidad.
  const { profesores: profesorado, store: storeProfesorado } = useProfesorado();
  // Notas del curso anterior (CSV de Delphos cargado desde el engranaje).
  const { notas: notasAnteriores } = useNotasAnteriores(curso);
  // 2.º pago de los de pago fraccionado (marcado en la ficha de Local).
  const { pagos: pagosFraccionados } = usePagosFraccionados(curso);

  const solicitudesRemotas = useMemo(
    () => [
      ...(q1.data?.solicitudes ?? []),
      ...(q2.data?.solicitudes ?? []),
      ...(q3.data?.solicitudes ?? []),
    ],
    [q1.data, q2.data, q3.data],
  );

  const allRows = useMemo(
    () => {
      // El modo profesorado no parte de matrículas: cada fila es un profesor/a
      // de la ficha, con su carga docente sacada de las clases guardadas y su
      // horario complementario (TIAL, TIF, RD…).
      // Notas del curso anterior: una fila por alumno × asignatura del archivo.
      if (informe.modo === 'notasAnterior') {
        return buildFilasNotasAnteriores(notasAnteriores.data?.lectura);
      }
      if (informe.modo === 'profesorado') {
        const complementario = storeProfesorado.complementario?.[curso]?.porProfesor ?? {};
        return buildFilasProfesorado(profesorado, entriesHorario, complementario);
      }
      // Tutor/a y Unidad se calculan en los dos modos de matrícula.
      if (informe.modo === 'asignatura') {
        const filas = buildFilasAsignatura(solicitudesRemotas, matriculas);
        // Volcamos las columnas de horario (profesor, aula, día, horas…) desde el
        // almacén, reutilizando el mismo emparejamiento por ID/texto/herencia.
        const conHorario = enriquecerFilasConHorario(filas, entriesHorario, matriculas);
        return enriquecerFilasConPago(
          enriquecerFilasConTutor(conHorario, entriesHorario, profesorado),
          matriculas,
          pagosFraccionados,
        );
      }
      const filas = buildFilasAlumno(solicitudesRemotas, matriculas);
      return enriquecerFilasConPago(
        enriquecerFilasConTutor(filas, entriesHorario, profesorado),
        matriculas,
        pagosFraccionados,
      );
    },
    [solicitudesRemotas, matriculas, informe.modo, entriesHorario, profesorado, storeProfesorado.complementario, curso, notasAnteriores.data, pagosFraccionados],
  );

  const selectOptions = useMemo((): Map<CampoKey, string[]> => {
    const map = new Map<CampoKey, string[]>();
    for (const key of SELECT_DATA_CAMPOS) {
      const set = new Set<string>();
      for (const s of allRows) {
        const v = s[key as keyof FilaInforme];
        if (v !== null && v !== undefined && String(v).trim() !== '') set.add(String(v));
      }
      map.set(key, [...set].sort((a, b) => a.localeCompare(b, 'es')));
    }
    return map;
  }, [allRows]);
  const [printing, setPrinting] = useState(false);
  const [presets, setPresets] = useState<ConfigInforme[]>([]);
  const [ocultos, setOcultos] = useState<string[]>([]);
  // Presets destacados como favoritos (por ID; sirve para los de fábrica y los
  // de usuario por igual).
  const [favoritos, setFavoritos] = useState<string[]>([]);

  // Vista previa PDF
  const [showPreview, setShowPreview] = useState(false);
  const [previewOrientacion, setPreviewOrientacion] = useState<'portrait' | 'landscape'>('landscape');
  const [previewZoom, setPreviewZoom] = useState(1);
  // Cabecera editable del PDF: título (por defecto el nombre del preset) y subtítulo.
  const [previewTitulo, setPreviewTitulo] = useState('');
  const [previewSubtitulo, setPreviewSubtitulo] = useState('');
  // Qué datos de selección se muestran en la línea de meta del PDF.
  const [previewMostrarFiltros, setPreviewMostrarFiltros] = useState(true);
  const [previewMostrarOrden, setPreviewMostrarOrden] = useState(true);
  const [previewMostrarAgrupacion, setPreviewMostrarAgrupacion] = useState(true);
  const [previewMostrarFecha, setPreviewMostrarFecha] = useState(true);
  // Si la fila de títulos de columna se repite en cada hoja del PDF.
  const [previewRepetirCabecera, setPreviewRepetirCabecera] = useState(true);
  // Nivel de agrupamiento que empieza en hoja nueva (null = sin saltos).
  const [previewSaltoNivel, setPreviewSaltoNivel] = useState<number | null>(null);
  // Ancho (%) de cada columna del PDF ajustado a mano arrastrando en la vista
  // previa. `null` = anchos automáticos (proporcionales al contenido).
  const [previewAnchos, setPreviewAnchos] = useState<Partial<Record<CampoKey, number>> | null>(null);
  // Listado Horarios.Delphos: horario complementario bajo cada profesor y
  // profesores que solo tienen horario complementario (sin clases).
  const [previewComplementario, setPreviewComplementario] = useState(true);
  const [previewSinClases, setPreviewSinClases] = useState(true);
  // Número de página («Página X de Y») en la esquina inferior derecha del PDF.
  const [previewNumerarPaginas, setPreviewNumerarPaginas] = useState(false);
  // Aviso breve tras pulsar «Guardar configuración» en la vista previa.
  const [previewGuardado, setPreviewGuardado] =
    useState<{ texto: string; ok: boolean } | null>(null);
  // Desplegable del botón "PDF" (Guardar / Imprimir) en la vista previa.
  const [showPdfMenu, setShowPdfMenu] = useState(false);
  const pdfMenuRef = useRef<HTMLDivElement>(null);

  // UI state
  // Columna cuyo popover de filtro está abierto (null = ninguno).
  const [filterPopoverCampo, setFilterPopoverCampo] = useState<CampoKey | null>(null);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  // Columna cuyo menú de acciones (modo colapsado por estrechez) está abierto.
  const [colMenuCampo, setColMenuCampo] = useState<CampoKey | null>(null);
  const colMenuRef = useRef<HTMLDivElement>(null);
  // Cápsula de filtro (barra de resumen) cuyo popover de edición está abierto.
  const [chipFiltroId, setChipFiltroId] = useState<string | null>(null);
  const chipFiltroRef = useRef<HTMLDivElement>(null);
  const [showAddField, setShowAddField] = useState(false);
  const addFieldBtnRef = useRef<HTMLButtonElement>(null);
  const addFieldDropRef = useRef<HTMLDivElement>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const [showPresetMenu, setShowPresetMenu] = useState(false);
  const presetMenuRef = useRef<HTMLDivElement>(null);
  const presetBtnRef = useRef<HTMLButtonElement>(null);

  // Formato de horarios registrado para el curso actual
  const [formatoHorarios, setFormatoHorarios] = useState<FormatoHorarios | null>(null);
  // Modal info: formato guardado por primera vez
  const [modalFormatoGuardado, setModalFormatoGuardado] = useState<string | null>(null); // presetNombre
  // Modal error: el informe no coincide con el formato guardado
  const [modalFormatoMismatch, setModalFormatoMismatch] = useState<{
    camposGuardados: string[];
    camposActuales: string[];
    presetId?: string;
    presetNombre?: string;
    opciones: OpcionesHorario;
    fusion: boolean;
  } | null>(null);

  // Configuración del Excel de horarios (modal)
  const [showHorariosConfig, setShowHorariosConfig] = useState(false);
  const [horariosGenerando, setHorariosGenerando] = useState(false);
  const [hCongelar, setHCongelar] = useState(true);
  const [hCongelarHasta, setHCongelarHasta] = useState<string | null>(null);
  const [hInsertarTras, setHInsertarTras] = useState<string | null>(null);
  // Fusión Actualización Nuevo Alumnado: reutiliza el modal de configuración y
  // añade un paso de resumen antes de exportar el Excel fusionado.
  const [hModoFusion, setHModoFusion] = useState(false);
  const [fusionPendiente, setFusionPendiente] = useState<{
    resultado: ResultadoFusion;
    opciones: OpcionesHorario;
    profesores: string[];
    fileName: string;
    crudas: FilaCrudaHorario[];
  } | null>(null);

  // Clases guardadas que NO han entrado en el último Excel generado (huérfanas).
  // `null` = sin comprobación; `[]` = comprobado y todo casó.
  const [huerfanas, setHuerfanas] = useState<HuerfanaAlmacen[] | null>(null);

  // Previsualización CSV profesores (modal)

  // Column DnD state
  const [colDrag, setColDrag] = useState<ColDragState | null>(null);
  const [ghostPos, setGhostPos] = useState({ x: 0, y: 0 });
  const [dropInsertIdx, setDropInsertIdx] = useState(0);
  const dropInsertIdxRef = useRef(0);
  const thRefsMap = useRef<Map<CampoKey, HTMLTableCellElement>>(new Map());
  const justDraggedRef = useRef(false);

  // Column resize state — durante el resize se renderiza con un ancho local
  // y sólo se persiste en informe.anchoColumnas al soltar (evita re-renderizar
  // todas las filas en cada mousemove).
  const [resizing, setResizing] = useState<{ key: CampoKey; width: number } | null>(null);

  useEffect(() => {
    void (async () => {
      const [lista, favs] = await Promise.all([
        window.adminAPI.presets.listar(),
        window.adminAPI.presets.favoritosListar(),
      ]);
      // Migración: los antiguos presets "predeterminados" pasan a favoritos y se
      // limpia su marca, para que ya no exista ningún preset guardado como
      // predefinido y todos se traten por igual.
      const antiguos = lista.filter(p => p.predefinido);
      if (antiguos.length > 0) {
        for (const p of antiguos) {
          await window.adminAPI.presets.favoritoMarcar(p.id);
          await window.adminAPI.presets.guardar({ ...p, predefinido: false });
        }
        setPresets(await window.adminAPI.presets.listar());
        setFavoritos(await window.adminAPI.presets.favoritosListar());
      } else {
        setPresets(lista);
        setFavoritos(favs);
      }
    })();
    window.adminAPI.presets.ocultosListar().then(setOcultos);
  }, []);

  // Botones de otras pestañas atados a un informe (botón → id del preset).
  const [vinculos, setVinculos] = useState<Record<string, string>>({});
  // El informe que estaba vinculado ya no existía y se ha tenido que elegir otro.
  const [avisoVinculo, setAvisoVinculo] = useState<string | null>(null);

  useEffect(() => {
    window.adminAPI.presets.vinculosListar().then(setVinculos).catch(() => setVinculos({}));
  }, []);

  /** Informe nuevo con la configuración de fábrica del botón vinculado. */
  function presetDeFabricaVinculado(nombre: string): ConfigInforme {
    const base =
      presetVinculado === NOMBRE_LISTADO_DELPHOS
        ? PRESET_DELPHOS_DEFECTO
        : { ...INFORME_VACIO, nombre: presetVinculado ?? '' };
    return { ...deepClone(base), id: crypto.randomUUID(), nombre, predefinido: false };
  }

  /** Ata el botón a un informe, lo guarda en disco y lo abre. */
  async function fijarVinculo(preset: ConfigInforme) {
    if (!presetVinculado) return;
    await window.adminAPI.presets.vinculoFijar(presetVinculado, preset.id);
    setVinculos(await window.adminAPI.presets.vinculosListar());
    const abierto: ConfigInforme = { modo: 'alumno', ...deepClone(preset) };
    guardadoVinculoRef.current = JSON.stringify(abierto);
    setInforme(abierto);
    setVinculoListo(true);
  }

  // Informe vinculado: el elegido la última vez (por id, aunque se haya
  // renombrado); si ya no existe, el que tenga el nombre del botón; y si
  // tampoco, uno nuevo con la configuración de fábrica.
  useEffect(() => {
    if (!presetVinculado) return;
    let cancelado = false;
    void (async () => {
      const [lista, guardados] = await Promise.all([
        window.adminAPI.presets.listar(),
        window.adminAPI.presets.vinculosListar(),
      ]);
      const idGuardado = guardados[presetVinculado] ?? null;
      const candidatos = [
        ...lista,
        ...INFORMES_PREDEFINIDOS.filter(p => !lista.some(g => g.id === p.id)),
      ];
      let preset = buscarPresetVinculado(candidatos, presetVinculado, idGuardado);
      if (!preset) {
        preset = presetDeFabricaVinculado(presetVinculado);
        await window.adminAPI.presets.guardar(preset);
        if (!cancelado) setPresets(await window.adminAPI.presets.listar());
      }
      if (cancelado) return;
      if (idGuardado && idGuardado !== preset.id) {
        setAvisoVinculo(
          `El informe que estaba vinculado ya no existe. Ahora se usa «${preset.nombre}»; ` +
            'si no es el bueno, elige otro en «Informe vinculado».',
        );
      }
      await fijarVinculo(preset);
    })();
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetVinculado]);

  /** Cambio de informe vinculado desde el desplegable. */
  async function handleCambiarVinculo(valor: string) {
    if (!presetVinculado) return;
    // Lo pendiente del informe actual se guarda antes de soltarlo.
    const pendiente = JSON.stringify(informe);
    if (vinculoListo && pendiente !== guardadoVinculoRef.current) {
      await window.adminAPI.presets.guardar(deepClone(informe));
    }
    let preset: ConfigInforme | undefined;
    if (valor === '__nuevo__') {
      const usados = new Set(presets.map(p => p.nombre));
      let nombre = presetVinculado;
      for (let n = 2; usados.has(nombre); n++) nombre = `${presetVinculado} (${n})`;
      preset = presetDeFabricaVinculado(nombre);
      await window.adminAPI.presets.guardar(preset);
    } else {
      preset = [...presets, ...INFORMES_PREDEFINIDOS].find(p => p.id === valor);
    }
    if (!preset) return;
    setPresets(await window.adminAPI.presets.listar());
    setAvisoVinculo(null);
    setVinculoGuardadoEn(null);
    await fijarVinculo(preset);
  }

  // Informe vinculado: cualquier cambio se guarda solo en su preset, poco
  // después de hacerlo, para que en Informes se vea igual.
  useEffect(() => {
    if (!presetVinculado || !vinculoListo) return;
    const texto = JSON.stringify(informe);
    if (texto === guardadoVinculoRef.current) return;
    const t = setTimeout(() => {
      void (async () => {
        await window.adminAPI.presets.guardar(deepClone(informe));
        guardadoVinculoRef.current = texto;
        setPresets(await window.adminAPI.presets.listar());
        setVinculoGuardadoEn(new Date());
      })();
    }, 700);
    return () => clearTimeout(t);
  }, [informe, presetVinculado, vinculoListo]);

  // Carga el formato y las entradas de horarios del curso activo (se resetea al cambiar curso)
  useEffect(() => {
    setFormatoHorarios(null);
    setEntriesHorario([]);
    window.adminAPI.horarios.data.obtener(curso).then((data: HorariosCursoData) => {
      setFormatoHorarios(data.formatoHorarios ?? null);
      setEntriesHorario(data.entries ?? []);
    }).catch(() => {});
  }, [curso]);

  // Al cerrar los popovers de filtro, descartamos los filtros sin criterio
  // (condición sin valor, lista sin selección) para que no queden como filtros
  // "fantasma" ni cuenten como columna filtrada.
  useEffect(() => {
    if (filterPopoverCampo !== null || chipFiltroId !== null) return;
    setInforme(prev => {
      const limpio = prev.filtros.filter(esFiltroActivo);
      return limpio.length === prev.filtros.length ? prev : { ...prev, filtros: limpio };
    });
  }, [filterPopoverCampo, chipFiltroId]);

  // Close add-field dropdown when clicking outside
  useEffect(() => {
    if (!showAddField) return;
    function onOutside(e: MouseEvent) {
      if (
        addFieldBtnRef.current?.contains(e.target as Node) ||
        addFieldDropRef.current?.contains(e.target as Node)
      ) return;
      setShowAddField(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [showAddField]);

  // Close column filter popover when clicking outside or pressing Esc
  useEffect(() => {
    if (!filterPopoverCampo) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (filterPopoverRef.current?.contains(target)) return;
      // El botón-embudo de la cabecera lleva data-filter-funnel; ignorar sus clics
      // (su propio onClick gestiona el toggle).
      if ((target as HTMLElement).closest?.('[data-filter-funnel]')) return;
      setFilterPopoverCampo(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setFilterPopoverCampo(null);
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [filterPopoverCampo]);

  // Close column actions menu (collapsed mode) when clicking outside or Esc
  useEffect(() => {
    if (!colMenuCampo) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (colMenuRef.current?.contains(target)) return;
      if ((target as HTMLElement).closest?.('[data-col-menu-btn]')) return;
      setColMenuCampo(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setColMenuCampo(null);
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [colMenuCampo]);

  // Close summary filter chip popover when clicking outside or Esc
  useEffect(() => {
    if (!chipFiltroId) return;
    function onOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (chipFiltroRef.current?.contains(target)) return;
      if ((target as HTMLElement).closest?.('[data-chip-filtro]')) return;
      setChipFiltroId(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setChipFiltroId(null);
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [chipFiltroId]);

  // Close PDF (Guardar/Imprimir) menu when clicking outside
  useEffect(() => {
    if (!showPdfMenu) return;
    function onOutside(e: MouseEvent) {
      if (pdfMenuRef.current?.contains(e.target as Node)) return;
      setShowPdfMenu(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [showPdfMenu]);

  // Close export menu when clicking outside
  useEffect(() => {
    if (!showExportMenu) return;
    function onOutside(e: MouseEvent) {
      if (
        exportBtnRef.current?.contains(e.target as Node) ||
        exportMenuRef.current?.contains(e.target as Node)
      ) return;
      setShowExportMenu(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [showExportMenu]);

  // Close preset menu when clicking outside
  useEffect(() => {
    if (!showPresetMenu) return;
    function onOutside(e: MouseEvent) {
      if (
        presetBtnRef.current?.contains(e.target as Node) ||
        presetMenuRef.current?.contains(e.target as Node)
      ) return;
      setShowPresetMenu(false);
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [showPresetMenu]);

  // ── Derivados ─────────────────────────────────────────────────────────────

  const camposVisibles = informe.camposVisibles
    .map(k => CAMPO_MAP.get(k))
    .filter(Boolean) as CampoMeta[];

  // Modo del informe ('alumno' cuando el preset es antiguo y no lo trae).
  const modoActual = informe.modo ?? 'alumno';
  const esModoProfesorado = modoActual === 'profesorado';
  const esModoNotas = modoActual === 'notasAnterior';
  // Texto «25/26» del curso anterior al del selector de cabecera.
  const textoCursoAnterior = cursoAnterior(curso)?.texto ?? 'anterior';

  // Subset que realmente se muestra en la tabla (excluye los ocultados con el ojo)
  const camposOcultos = informe.camposOcultos ?? [];
  const camposEnTabla = camposVisibles.filter(c => !camposOcultos.includes(c.key));

  // Columnas para el Excel de horarios y su formato registrado: se excluyen las
  // columnas de horario (son datos volcados, no columnas del Excel de profesores).
  // Así, ver el horario en pantalla no rompe el formato ni duplica columnas.
  const camposEnTablaSinHorario = camposEnTabla.filter(c => !esCampoHorario(c.key));

  // Filtros con criterio real (los que de verdad restringen). Se usan para el
  // PDF y el resaltado de columna filtrada.
  // Incluyen el «No anulados» por defecto si el informe no dice otra cosa.
  const filtrosEfectivos = filtrosConDefectoAnulados(informe.filtros, informe.modo);
  const filtrosActivos = filtrosEfectivos.filter(filtroRestringe);
  // Cápsulas visibles: los activos + el que se esté editando ahora mismo (para
  // que no desaparezca al vaciar su valor a mitad de edición).
  const chipsVisibles = filtrosEfectivos.filter(f => filtroRestringe(f) || f.id === chipFiltroId);

  // ── Separadores verticales de columna ─────────────────────────────────────
  // En la cabecera la línea ES el propio handle de redimensionado (ver abajo),
  // así coincide exactamente con el punto donde se cambia el ancho. Aquí solo
  // queda el indicador de "columnas ocultas al inicio" (borde izquierdo).
  const SEP_CAB_OCULTA = '6px solid rgba(220, 38, 38, 0.8)';
  // Cuerpo (opcional, se activa desde el menú de tres puntos): línea fina.
  const SEP_CUE_NORMAL = '1px solid rgba(245, 158, 11, 0.4)';
  const SEP_CUE_OCULTA = '2px solid rgba(220, 38, 38, 0.6)';
  const separadoresCuerpo = !!informe.separadoresCuerpo;

  /** ¿Hay columnas ocultas justo después de esta columna visible (antes de la siguiente visible)? */
  function hayOcultasTras(key: CampoKey): boolean {
    const all = informe.camposVisibles;
    const idx = all.indexOf(key);
    if (idx === -1) return false;
    let i = idx + 1;
    let found = false;
    while (i < all.length && camposOcultos.includes(all[i])) { found = true; i++; }
    return found;
  }

  /** ¿Hay columnas ocultas antes de la primera columna visible? */
  function hayOcultasAlInicio(): boolean {
    const all = informe.camposVisibles;
    let i = 0;
    let found = false;
    while (i < all.length && camposOcultos.includes(all[i])) { found = true; i++; }
    return found;
  }

  /** Cabecera: solo el indicador de columnas ocultas al inicio (la línea
   *  derecha de cada columna la dibuja el propio handle de redimensionado). */
  function estiloSeparadorCabecera(esPrimera: boolean): React.CSSProperties {
    if (esPrimera && hayOcultasAlInicio()) return { borderLeft: SEP_CAB_OCULTA };
    return {};
  }

  /** Separador para una celda del CUERPO (solo si está activado en el menú). */
  function estiloSeparadorCuerpo(key: CampoKey, esPrimera: boolean): React.CSSProperties {
    if (!separadoresCuerpo) return {};
    const s: React.CSSProperties = {
      borderRight: hayOcultasTras(key) ? SEP_CUE_OCULTA : SEP_CUE_NORMAL,
    };
    if (esPrimera && hayOcultasAlInicio()) s.borderLeft = SEP_CUE_OCULTA;
    return s;
  }

  const camposDisponibles = camposDeModo(informe.modo).filter(
    c => !informe.camposVisibles.includes(c.key),
  );

  // Para el desplegable "+": separamos en grupos (matrícula, asignatura,
  // horario, ficha del profesorado, carga docente y horario complementario) y
  // los ordenamos alfabéticamente por etiqueta dentro de cada grupo.
  const asignaturaKeys = useMemo(
    () => new Set(CAMPOS_ASIGNATURA.map(c => c.key)),
    [],
  );
  const horarioKeys = useMemo(
    () => new Set(CAMPOS_HORARIO.map(c => c.key)),
    [],
  );
  const profFichaKeys = useMemo(
    () => new Set(CAMPOS_PROFESORADO.map(c => c.key)),
    [],
  );
  const profCargaKeys = useMemo(
    () => new Set(CAMPOS_PROFESORADO_CARGA.map(c => c.key)),
    [],
  );
  const profCompKeys = useMemo(
    () => new Set(CAMPOS_PROFESORADO_COMPLEMENTARIO.map(c => c.key)),
    [],
  );
  const notasKeys = useMemo(
    () => new Set(CAMPOS_NOTAS_ANTERIOR.map(c => c.key)),
    [],
  );
  const sortByLabel = (a: CampoMeta, b: CampoMeta) =>
    a.label.localeCompare(b.label, 'es', { sensitivity: 'base' });
  const camposDispMatricula = camposDisponibles
    .filter(
      c =>
        !asignaturaKeys.has(c.key) &&
        !horarioKeys.has(c.key) &&
        !profFichaKeys.has(c.key) &&
        !profCargaKeys.has(c.key) &&
        !profCompKeys.has(c.key) &&
        !notasKeys.has(c.key),
    )
    .slice()
    .sort(sortByLabel);
  const camposDispAsignatura = camposDisponibles
    .filter(c => asignaturaKeys.has(c.key))
    .slice()
    .sort(sortByLabel);
  // El horario respeta el orden natural de CAMPOS_HORARIO (Profesor, Grupo, Aula,
  // Día/Entrada/Salida…), más intuitivo que el alfabético. Los del profesorado
  // también van en su orden natural (ficha, carga docente y complementario).
  const camposDispHorario = camposDisponibles.filter(c => horarioKeys.has(c.key));
  const camposDispProfFicha = camposDisponibles.filter(c => profFichaKeys.has(c.key));
  const camposDispProfCarga = camposDisponibles.filter(c => profCargaKeys.has(c.key));
  const camposDispProfComp = camposDisponibles.filter(c => profCompKeys.has(c.key));
  const camposDispNotas = camposDisponibles.filter(c => notasKeys.has(c.key));

  // Profesores elegidos al abrir el listado (normalizados); null = sin filtro.
  const filtroProfesores = useMemo(
    () => (soloProfesores && soloProfesores.length > 0 ? new Set(soloProfesores.map(n => norm(n))) : null),
    [soloProfesores],
  );

  const resultados = useMemo(() => {
    let filtered = aplicarFiltros(allRows, filtrosConDefectoAnulados(informe.filtros, informe.modo));
    if (filtroProfesores) {
      filtered = filtered.filter(f => filtroProfesores.has(norm(String(f.h_prof ?? ''))));
    }
    const niveles = nivelesAgrupacion(informe.agruparPor);
    const orden = niveles.length
      ? [
          ...niveles.map(campo => ({ id: `__group_${campo}__`, campo, direccion: 'asc' as const })),
          ...informe.orden.filter(o => !niveles.includes(o.campo)),
        ]
      : informe.orden;
    return aplicarOrden(filtered, orden);
  }, [allRows, informe.filtros, informe.modo, informe.orden, informe.agruparPor, filtroProfesores]);

  // Display columns during drag (with placeholder inserted at drop position)
  const displayColItems = useMemo(() => {
    type ColItem =
      | { type: 'col'; campo: CampoMeta; originalIdx: number }
      | { type: 'placeholder'; width: number };

    const cols: ColItem[] = camposEnTabla.map((c, i) => ({ type: 'col' as const, campo: c, originalIdx: i }));
    if (!colDrag) return cols;

    const others = cols.filter(
      (item): item is { type: 'col'; campo: CampoMeta; originalIdx: number } =>
        item.type === 'col' && item.originalIdx !== colDrag.colIdx,
    );
    const insertAt = Math.min(dropInsertIdx, others.length);
    return [
      ...others.slice(0, insertAt),
      { type: 'placeholder' as const, width: colDrag.width },
      ...others.slice(insertAt),
    ] as ColItem[];
  }, [camposEnTabla, colDrag, dropInsertIdx]);

  // ── Handlers de configuración ─────────────────────────────────────────────

  function loadPredefinido(id: string) {
    if (id === 'personalizado') {
      setInforme(deepClone(INFORME_VACIO));
    } else {
      // La versión guardada por el usuario manda sobre la de fábrica: es la que
      // lleva su configuración del PDF (anchos de columna, cabecera, etc.).
      const preset =
        presets.find(p => p.id === id) ?? INFORMES_PREDEFINIDOS.find(p => p.id === id);
      if (preset) setInforme({ modo: 'alumno', ...deepClone(preset) });
    }
  }

  // Cambia entre los modos "alumno", "asignatura" y "profesorado", depurando
  // los campos/filtros/orden que no valen en el modo de destino.
  function cambiarModo(modo: ConfigInforme['modo']) {
    if ((informe.modo ?? 'alumno') === modo) return;
    const validos = new Set(camposDeModo(modo).map(c => c.key));
    setInforme(prev => {
      let camposVisibles = prev.camposVisibles.filter(k => validos.has(k));
      if (modo === 'asignatura' && !camposVisibles.includes('asigEstado')) {
        camposVisibles = [...camposVisibles, 'asigEstado'];
      }
      // Si no sobrevive ninguna columna (siempre que se pasa a profesorado, que
      // no comparte campos con los otros modos) se arranca con las de serie,
      // para no dejar el informe en blanco.
      if (camposVisibles.length === 0) {
        camposVisibles = [...CAMPOS_DEFECTO_MODO[modo ?? 'alumno']];
      }
      const anchoColumnas = Object.fromEntries(
        Object.entries(prev.anchoColumnas ?? {}).filter(([k]) => validos.has(k as CampoKey)),
      );
      return {
        ...prev,
        modo,
        camposVisibles,
        filtros: prev.filtros.filter(f => validos.has(f.campo)),
        orden: prev.orden.filter(o => validos.has(o.campo)),
        agruparPor: nivelesAgrupacion(prev.agruparPor).filter(k => validos.has(k)),
        anchoColumnas,
        camposOcultos: (prev.camposOcultos ?? []).filter(k => validos.has(k)),
      };
    });
  }

  async function handleGuardarNuevoPreset() {
    const nombre = informe.nombre.trim();
    if (!nombre) return;
    const nuevoPreset: ConfigInforme = {
      ...deepClone(informe),
      id: crypto.randomUUID(),
      nombre,
      predefinido: false,
    };
    await window.adminAPI.presets.guardar(nuevoPreset);
    const lista = await window.adminAPI.presets.listar();
    setPresets(lista);
    setInforme(nuevoPreset);
  }

  async function handleActualizarPreset() {
    await window.adminAPI.presets.guardar(deepClone(informe));
    const lista = await window.adminAPI.presets.listar();
    setPresets(lista);
  }

  async function handleEliminarPreset() {
    await window.adminAPI.presets.eliminar(informe.id);
    const lista = await window.adminAPI.presets.listar();
    setPresets(lista);
    setInforme(deepClone(INFORME_VACIO));
  }

  /** Marca/desmarca el preset actual (de fábrica o de usuario) como favorito. */
  async function handleToggleFavorito(favorito: boolean) {
    setShowPresetMenu(false);
    if (favorito) await window.adminAPI.presets.favoritoMarcar(informe.id);
    else await window.adminAPI.presets.favoritoDesmarcar(informe.id);
    setFavoritos(await window.adminAPI.presets.favoritosListar());
  }

  /** "Borra" un predefinido de fábrica ocultándolo (se puede restaurar). */
  async function handleOcultarPredefinido() {
    setShowPresetMenu(false);
    await window.adminAPI.presets.ocultarPredefinido(informe.id);
    const lista = await window.adminAPI.presets.ocultosListar();
    setOcultos(lista);
    setInforme(deepClone(INFORME_VACIO));
  }

  /** Restaura todos los predefinidos de fábrica ocultados. */
  async function handleRestaurarPredefinidos() {
    for (const id of ocultos) {
      await window.adminAPI.presets.mostrarPredefinido(id);
    }
    const lista = await window.adminAPI.presets.ocultosListar();
    setOcultos(lista);
  }

  function removeCampo(key: CampoKey) {
    setInforme(prev => {
      const nextAnchos = { ...(prev.anchoColumnas ?? {}) };
      delete nextAnchos[key];
      return {
        ...prev,
        camposVisibles: prev.camposVisibles.filter(k => k !== key),
        camposOcultos: (prev.camposOcultos ?? []).filter(k => k !== key),
        orden: prev.orden.filter(o => o.campo !== key),
        agruparPor: nivelesAgrupacion(prev.agruparPor).filter(k => k !== key),
        anchoColumnas: nextAnchos,
      };
    });
  }

  function ocultarCampo(key: CampoKey) {
    setInforme(prev => ({
      ...prev,
      camposOcultos: [...new Set([...(prev.camposOcultos ?? []), key])],
    }));
  }

  function mostrarCampo(key: CampoKey) {
    setInforme(prev => ({
      ...prev,
      camposOcultos: (prev.camposOcultos ?? []).filter(k => k !== key),
    }));
  }

  function addCampoInline(key: CampoKey) {
    if (informe.camposVisibles.includes(key)) return;
    setInforme(prev => ({ ...prev, camposVisibles: [...prev.camposVisibles, key] }));
    setShowAddField(false);
  }

  // Inserta de golpe todos los campos de un grupo que aún no estén visibles.
  function addCamposInline(keys: CampoKey[]) {
    setInforme(prev => {
      const nuevos = keys.filter(k => !prev.camposVisibles.includes(k));
      if (nuevos.length === 0) return prev;
      return { ...prev, camposVisibles: [...prev.camposVisibles, ...nuevos] };
    });
    setShowAddField(false);
  }

  // ── Agrupamiento multinivel ───────────────────────────────────────────────
  function addNivelAgrupacion(campo: CampoKey) {
    setInforme(prev => {
      const niveles = nivelesAgrupacion(prev.agruparPor);
      if (niveles.includes(campo)) return prev;
      return { ...prev, agruparPor: [...niveles, campo] };
    });
  }

  function removeNivelAgrupacion(campo: CampoKey) {
    setInforme(prev => ({
      ...prev,
      agruparPor: nivelesAgrupacion(prev.agruparPor).filter(k => k !== campo),
    }));
  }

  // Añade un filtro con el campo ya fijado (usado desde el embudo de la columna).
  function addFiltroParaCampo(campo: CampoKey) {
    const meta = CAMPO_MAP.get(campo)!;
    const ops  = getOperadores(meta.tipo);
    setInforme(prev => ({
      ...prev,
      filtros: [
        ...prev.filtros,
        { id: crypto.randomUUID(), campo, operador: ops[0].key, valor: '' },
      ],
    }));
  }

  function removeFiltro(id: string) {
    setInforme(prev => {
      // Quitar el filtro de «Anulación» (también el de por defecto) es verlos
      // todos: si solo se borrase, volvería a «No anulados».
      const f = filtrosConDefectoAnulados(prev.filtros, prev.modo).find(x => x.id === id);
      if (f?.campo === 'anulacion') return { ...prev, filtros: conFiltroAnulados(prev.filtros, 'ambos') };
      return { ...prev, filtros: prev.filtros.filter(x => x.id !== id) };
    });
  }

  // Quita TODOS los filtros de una columna (condiciones + lista de valores), como
  // el "Borrar filtro de…" de Excel.
  function quitarFiltrosDeCampo(campo: CampoKey) {
    if (campo === 'anulacion') {
      setInforme(prev => ({ ...prev, filtros: conFiltroAnulados(prev.filtros, 'ambos') }));
      return;
    }
    setInforme(prev => ({ ...prev, filtros: prev.filtros.filter(f => f.campo !== campo) }));
  }

  function updateFiltro(id: string, changes: Partial<FiltroInforme>) {
    setInforme(prev => ({
      ...prev,
      filtros: prev.filtros.map(f => {
        if (f.id !== id) return f;
        const updated = { ...f, ...changes };
        if (changes.campo && changes.campo !== f.campo) {
          const meta = CAMPO_MAP.get(changes.campo)!;
          updated.operador = getOperadores(meta.tipo)[0].key;
          updated.valor = '';
        }
        return updated;
      }),
    }));
  }

  // Valores distintos MOSTRADOS de una columna (tal como se ven en la tabla),
  // para poblar la lista de casillas del popover.
  function valoresDistintosDeCampo(campoKey: CampoKey): string[] {
    const meta = CAMPO_MAP.get(campoKey);
    const set = new Set<string>();
    for (const r of allRows) {
      set.add(meta ? formatCelda(r, meta) : String(r[campoKey as keyof FilaInforme] ?? '—'));
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' }));
  }

  // Aplica la selección de la lista de casillas de una columna. `null` (o todos
  // marcados) borra el filtro de lista; en otro caso lo crea/actualiza en su sitio.
  function setSeleccionLista(campo: CampoKey, valoresSel: string[] | null) {
    setInforme(prev => {
      if (valoresSel === null) {
        if (campo === 'anulacion') return { ...prev, filtros: conFiltroAnulados(prev.filtros, 'ambos') };
        return { ...prev, filtros: prev.filtros.filter(f => !(f.campo === campo && f.operador === 'en_lista')) };
      }
      const valor = JSON.stringify(valoresSel);
      const existe = prev.filtros.some(f => f.campo === campo && f.operador === 'en_lista');
      if (existe) {
        return {
          ...prev,
          filtros: prev.filtros.map(f =>
            f.campo === campo && f.operador === 'en_lista' ? { ...f, valor } : f,
          ),
        };
      }
      return {
        ...prev,
        filtros: [...prev.filtros, { id: crypto.randomUUID(), campo, operador: 'en_lista' as const, valor }],
      };
    });
  }

  // Render del control de valor según el tipo de campo. Reutilizado por el
  // popover de filtro de cada columna.
  function renderValorInput(filtro: FiltroInforme, meta: CampoMeta) {
    if (meta.tipo === 'estado') {
      return (
        <select
          value={filtro.valor}
          onChange={e => updateFiltro(filtro.id, { valor: e.target.value })}
          className={selectCls + ' w-full'}
        >
          <option value="">— Seleccionar —</option>
          {Object.entries(ESTADO_TRAMITE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      );
    }
    if (meta.tipo === 'estado_asignatura') {
      return (
        <select
          value={filtro.valor}
          onChange={e => updateFiltro(filtro.id, { valor: e.target.value })}
          className={selectCls + ' w-full'}
        >
          <option value="">— Seleccionar —</option>
          {Object.entries(ESTADO_ASIGNATURA_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      );
    }
    if (meta.valorType === 'select_data') {
      const opts = selectOptions.get(meta.key) ?? [];
      return (
        <select
          value={filtro.valor}
          onChange={e => updateFiltro(filtro.id, { valor: e.target.value })}
          className={selectCls + ' w-full'}
        >
          <option value="">— Todos —</option>
          {opts.length > 0
            ? opts.map(v => <option key={v} value={v}>{v}</option>)
            : <option disabled>{isLoading ? 'Cargando…' : 'Sin datos'}</option>
          }
        </select>
      );
    }
    return (
      <input
        type={meta.tipo === 'numero' ? 'number' : 'text'}
        value={filtro.valor}
        onChange={e => updateFiltro(filtro.id, { valor: e.target.value })}
        placeholder="Valor..."
        className={selectCls + ' w-full'}
      />
    );
  }

  // Cuerpo del popover de filtro (cabecera, columna oculta y cápsula de resumen
  // comparten exactamente el mismo contenido editable).
  function renderFiltroPopoverBody(campoKey: CampoKey, onClose: () => void) {
    const label = CAMPO_MAP.get(campoKey)?.label ?? campoKey;
    // Las condiciones excluyen el filtro de lista (que se gestiona con las casillas).
    const condiciones = filtrosEfectivos.filter(f => f.campo === campoKey && f.operador !== 'en_lista');

    // Lista de valores tipo Excel.
    const valores = valoresDistintosDeCampo(campoKey);
    const filtroLista = filtrosEfectivos.find(f => f.campo === campoKey && f.operador === 'en_lista');
    const seleccionados = filtroLista ? new Set(parseListaValor(filtroLista.valor)) : null;
    const onToggleValor = (v: string) => {
      const base = seleccionados ? new Set(seleccionados) : new Set(valores);
      if (base.has(v)) base.delete(v);
      else base.add(v);
      setSeleccionLista(campoKey, base.size === valores.length ? null : [...base]);
    };
    const onToggleTodos = (marcarTodos: boolean) =>
      setSeleccionLista(campoKey, marcarTodos ? null : []);

    const hayFiltroActivo = filtrosActivos.some(f => f.campo === campoKey);

    return (
      <>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[var(--tc-ink)]">Filtrar: {label}</span>
          <button
            onClick={onClose}
            className="p-0.5 rounded text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)] transition-colors"
            title="Cerrar"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {hayFiltroActivo && (
          <button
            onClick={() => { quitarFiltrosDeCampo(campoKey); onClose(); }}
            className="flex items-center gap-1.5 w-full text-[12px] font-medium text-[var(--tc-danger-ink)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] rounded-md px-1.5 py-1 mb-2 transition-colors"
            title="Quitar el filtro de esta columna"
          >
            <FilterX className="w-3.5 h-3.5" />
            Quitar filtro de esta columna
          </button>
        )}
        <div className="flex flex-col gap-2">
          {condiciones.length === 0 && (
            <span className="text-[12px] text-[var(--tc-ink-mute)]">Sin condiciones.</span>
          )}
          {condiciones.map(filtro => {
            const meta   = CAMPO_MAP.get(filtro.campo) ?? CAMPOS_META[0];
            const ops    = getOperadores(meta.tipo);
            const opMeta = ops.find(o => o.key === filtro.operador) ?? ops[0];
            return (
              <div
                key={filtro.id}
                className="flex flex-col gap-1 bg-[var(--tc-warn-bg)]/50 rounded-lg border border-[var(--tc-warn-border)]/60 p-1.5"
              >
                <div className="flex gap-1 items-center">
                  <select
                    value={filtro.operador}
                    onChange={e =>
                      updateFiltro(filtro.id, { operador: e.target.value as FiltroInforme['operador'] })
                    }
                    className={selectCls + ' flex-1'}
                  >
                    {ops.map(op => (
                      <option key={op.key} value={op.key}>{op.label}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => removeFiltro(filtro.id)}
                    className={iconBtnCls + ' hover:bg-[var(--tc-danger-bg)] hover:text-[var(--tc-danger-ink)] text-[var(--tc-ink-mute)]'}
                    title="Quitar condición"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {opMeta.needsValor && renderValorInput(filtro, meta)}
              </div>
            );
          })}
          <button
            onClick={() => addFiltroParaCampo(campoKey)}
            className="flex items-center gap-1 text-xs text-[var(--tc-warn-ink)] hover:text-[var(--tc-warn-ink)] transition-colors px-1 py-0.5 self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            Añadir condición
          </button>
        </div>

        {/* Lista de valores (estilo Excel), combinada con las condiciones (Y) */}
        <div className="mt-2.5 pt-2 border-t border-[var(--tc-border-soft)]">
          <span className="text-[12px] font-semibold text-[var(--tc-ink-soft)]">Seleccionar valores</span>
          {valores.length === 0 ? (
            <div className="text-[12px] text-[var(--tc-ink-mute)] mt-1">
              {isLoading ? 'Cargando…' : 'Sin datos.'}
            </div>
          ) : (
            <ListaValoresFiltro
              valores={valores}
              seleccionados={seleccionados}
              onToggleValor={onToggleValor}
              onToggleTodos={onToggleTodos}
            />
          )}
        </div>
      </>
    );
  }

  // ── Ordenar por clic en cabecera (estilo Excel) ───────────────────────────

  function handleClickSort(campo: CampoKey) {
    if (justDraggedRef.current) return;
    const existing = informe.orden.find(o => o.campo === campo);
    if (!existing) {
      setInforme(prev => ({
        ...prev,
        orden: [...prev.orden, { id: crypto.randomUUID(), campo, direccion: 'asc' }],
      }));
    } else if (existing.direccion === 'asc') {
      setInforme(prev => ({
        ...prev,
        orden: prev.orden.map(o => o.campo === campo ? { ...o, direccion: 'desc' } : o),
      }));
    } else {
      setInforme(prev => ({
        ...prev,
        orden: prev.orden.filter(o => o.campo !== campo),
      }));
    }
  }

  /** Fija la dirección de orden de un campo (lo añade si aún no estaba ordenado).
   *  Usado por las cápsulas de orden y por el menú colapsado de columna. */
  function fijarOrdenCampo(campo: CampoKey, direccion: 'asc' | 'desc') {
    setInforme(prev => {
      const existe = prev.orden.some(o => o.campo === campo);
      return {
        ...prev,
        orden: existe
          ? prev.orden.map(o => (o.campo === campo ? { ...o, direccion } : o))
          : [...prev.orden, { id: crypto.randomUUID(), campo, direccion }],
      };
    });
  }

  /** Quita un campo del orden (desde la X de la cápsula). */
  function quitarOrden(campo: CampoKey) {
    setInforme(prev => ({ ...prev, orden: prev.orden.filter(o => o.campo !== campo) }));
  }

  // ── Column DnD ────────────────────────────────────────────────────────────

  // Mousedown sobre cualquier parte del título de la columna. Sólo se promueve
  // a "drag" cuando el cursor se desplaza más allá de un umbral; antes de eso
  // se comporta como un click normal (que dispara el ordenado).
  function handleColumnMouseDown(e: React.MouseEvent, colIdx: number) {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const DRAG_THRESHOLD = 4;

    function onMove(ev: MouseEvent) {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < DRAG_THRESHOLD) return;
      cleanup();
      const key = camposEnTabla[colIdx].key;
      const th = thRefsMap.current.get(key);
      if (!th) return;
      const rect = th.getBoundingClientRect();
      setColDrag({
        colIdx,
        width: rect.width,
        height: rect.height,
        offsetX: ev.clientX - rect.left,
        offsetY: ev.clientY - rect.top,
      });
      setGhostPos({ x: ev.clientX, y: ev.clientY });
      dropInsertIdxRef.current = colIdx;
      setDropInsertIdx(colIdx);
      justDraggedRef.current = true;
      // Se resetea tras el ciclo actual para que el click posterior pueda
      // detectar el flag y abortar el sort.
      setTimeout(() => { justDraggedRef.current = false; }, 0);
    }

    function onUp() {
      cleanup();
    }

    function cleanup() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  useEffect(() => {
    if (!colDrag) return;
    const drag = colDrag;

    function computeInsertIdx(clientX: number): number {
      const others = camposEnTabla.filter((_, i) => i !== drag.colIdx);
      let insert = 0;
      for (let i = 0; i < others.length; i++) {
        const el = thRefsMap.current.get(others[i].key);
        if (!el) continue;
        const { left, width } = el.getBoundingClientRect();
        if (clientX > left + width / 2) insert = i + 1;
      }
      return insert;
    }

    function onMove(e: MouseEvent) {
      setGhostPos({ x: e.clientX, y: e.clientY });
      const next = computeInsertIdx(e.clientX);
      if (next !== dropInsertIdxRef.current) {
        dropInsertIdxRef.current = next;
        setDropInsertIdx(next);
      }
    }

    function onUp() {
      // Reordena dentro de camposVisibles usando las keys de camposEnTabla
      const tableKeys = camposEnTabla.map(c => c.key);
      const movedKey = tableKeys[drag.colIdx];
      const othersKeys = tableKeys.filter(k => k !== movedKey);
      const insertIdx = Math.min(dropInsertIdxRef.current, othersKeys.length);

      const arr = [...informe.camposVisibles];
      arr.splice(arr.indexOf(movedKey), 1);
      if (insertIdx === 0) {
        const anchorKey = othersKeys[0];
        arr.splice(anchorKey ? arr.indexOf(anchorKey) : arr.length, 0, movedKey);
      } else {
        const anchorKey = othersKeys[insertIdx - 1];
        arr.splice(arr.indexOf(anchorKey) + 1, 0, movedKey);
      }
      setInforme(prev => ({ ...prev, camposVisibles: arr }));
      setColDrag(null);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colDrag]);

  useEffect(() => {
    if (!colDrag) return;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [colDrag]);

  // ── Column resize ─────────────────────────────────────────────────────────

  function handleColumnResizeStart(e: React.MouseEvent, key: CampoKey) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const th = thRefsMap.current.get(key);
    if (!th) return;
    const startWidth = th.getBoundingClientRect().width;
    const startX = e.clientX;
    let currentWidth = startWidth;

    // Congela el ancho actual de TODAS las columnas para que al redimensionar una
    // las demás no se redistribuyan. El espacio sobrante lo absorbe la columna
    // final (la del botón "+"), que se queda en automático.
    const congelados: Partial<Record<CampoKey, number>> = { ...(informe.anchoColumnas ?? {}) };
    let huboCambio = false;
    for (const cm of camposEnTabla) {
      if (congelados[cm.key] === undefined) {
        const el = thRefsMap.current.get(cm.key);
        if (el) {
          congelados[cm.key] = Math.round(el.getBoundingClientRect().width);
          huboCambio = true;
        }
      }
    }
    if (huboCambio) setInforme(prev => ({ ...prev, anchoColumnas: congelados }));

    setResizing({ key, width: startWidth });

    function onMove(ev: MouseEvent) {
      currentWidth = Math.max(56, startWidth + (ev.clientX - startX));
      setResizing({ key, width: currentWidth });
    }

    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setInforme(prev => ({
        ...prev,
        anchoColumnas: { ...(prev.anchoColumnas ?? {}), [key]: Math.round(currentWidth) },
      }));
      setResizing(null);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // Aplica cursor + bloqueo de selección durante el resize a nivel de document.
  useEffect(() => {
    if (!resizing) return;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [resizing]);

  function handleAutoAjustarColumnas() {
    setInforme(prev => ({ ...prev, anchoColumnas: {} }));
  }

  function handleAutoAjustarColumna(key: CampoKey) {
    const campo = CAMPO_MAP.get(key);
    if (!campo) return;

    const el = document.createElement("span");
    el.style.position = "absolute";
    el.style.visibility = "hidden";
    el.style.whiteSpace = "nowrap";
    el.style.fontFamily = "ui-sans-serif, system-ui, sans-serif";
    document.body.appendChild(el);

    function measure(text: string, size: number, weight: string): number {
      el.style.fontSize = `${size}px`;
      el.style.fontWeight = weight;
      el.textContent = text;
      return el.offsetWidth;
    }

    let maxDataW = 0;
    for (const fila of resultados) {
      const w = measure(formatCelda(fila, campo), 14, "400");
      if (w > maxDataW) maxDataW = w;
    }

    document.body.removeChild(el);

    const DATA_PADDING = 28;
    const anchoFinal = Math.max(80, Math.ceil(maxDataW + DATA_PADDING));

    setInforme(prev => ({
      ...prev,
      anchoColumnas: { ...(prev.anchoColumnas ?? {}), [key]: anchoFinal },
    }));
  }

  // Devuelve el ancho a aplicar al <th> (en px) o undefined si va en automático.
  function getAnchoColumna(key: CampoKey): number | undefined {
    if (resizing?.key === key) return resizing.width;
    return informe.anchoColumnas?.[key];
  }

  const tieneAnchosManuales =
    Object.keys(informe.anchoColumnas ?? {}).length > 0;

  // ── Imprimir ──────────────────────────────────────────────────────────────

  const nivelesAgrup = nivelesAgrupacion(informe.agruparPor);

  // Anchos manuales en el orden de las columnas actuales. Si falta alguno
  // (porque se ha añadido o quitado una columna), se vuelve al automático.
  const anchosColumnaPdf = useMemo<number[] | null>(() => {
    if (!previewAnchos) return null;
    const arr = camposEnTabla.map(c => previewAnchos[c.key]);
    return arr.every(a => typeof a === 'number' && a > 0) ? (arr as number[]) : null;
  }, [previewAnchos, camposEnTabla]);

  /**
   * «Listado Horarios.Delphos» agrupado primero por profesor: bajo las clases
   * de cada uno va su horario complementario (Profesorado → Horario
   * complementario). `null` en cualquier otro informe.
   */
  const anexoDelphos = useMemo(() => {
    // Es el listado de Delphos si se abre desde su botón, si es el informe
    // vinculado a ese botón o, sin vínculo elegido aún, si se llama así.
    const idDelphos = vinculos[NOMBRE_LISTADO_DELPHOS];
    const esDelphos =
      presetVinculado === NOMBRE_LISTADO_DELPHOS ||
      (idDelphos ? informe.id === idDelphos : !!buscarPresetDelphos([informe]));
    if (!esDelphos || nivelesAgrup[0] !== 'h_prof') return null;
    const datos = storeProfesorado.complementario?.[curso] ?? null;
    const porNombre = new Map(profesorado.map(p => [norm(p.apellidosNombre), p]));
    const horarioDe = (valorGrupo: string) => {
      const p = porNombre.get(norm(valorGrupo));
      return p ? datos?.porProfesor[p.id] ?? null : null;
    };
    const conClases = new Set(resultados.map(f => norm(String(f.h_prof ?? ''))));
    const sinClases = profesorado
      .filter(p =>
        p.activo &&
        (!filtroProfesores || filtroProfesores.has(norm(p.apellidosNombre))) &&
        !conClases.has(norm(p.apellidosNombre)) &&
        tieneDatosComplementario(datos?.porProfesor[p.id]),
      )
      .map(p => p.apellidosNombre)
      .sort((a, b) => a.localeCompare(b, 'es'));
    return { horarioDe, sinClases };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [informe.id, informe.nombre, informe.agruparPor, vinculos, presetVinculado, storeProfesorado.complementario, curso, profesorado, resultados, filtroProfesores]);

  /** Fila de la tabla en pantalla con el horario complementario de un profesor. */
  function filaComplementario(valorGrupo: string, key: string): React.ReactNode {
    const h = anexoDelphos?.horarioDe(valorGrupo) ?? null;
    const items = h
      ? [
          ...CODIGOS_COMPLEMENTARIO.filter(c => h.tramos[c]).map(c => ({
            cod: c as string,
            texto: `${h.tramos[c]!.dia} ${h.tramos[c]!.horario}`.trim(),
          })),
          ...h.apoyo.map(f => ({
            cod: 'APOYO',
            texto: [f.actividad, f.aula ? `aula ${f.aula}` : '', f.dia, f.horario].filter(Boolean).join(' · '),
          })),
        ]
      : [];
    return (
      <tr key={key} className="bg-indigo-50/60 border-b border-[var(--tc-border)]">
        <td colSpan={camposEnTabla.length + 1} className="px-4 py-2 text-[12px] text-[var(--tc-ink)]">
          <span className="font-semibold text-[var(--tc-info-ink)] mr-2">Horario complementario:</span>
          {items.length === 0 ? (
            <span className="italic text-[var(--tc-warn-ink)]">sin datos</span>
          ) : (
            items.map((it, i) => (
              <span key={i} className="inline-flex gap-1 mr-4 whitespace-nowrap">
                <b className="text-[var(--tc-info-ink)]">{it.cod}</b>
                {it.texto}
              </span>
            ))
          )}
        </td>
      </tr>
    );
  }

  /**
   * HTML del informe para el PDF. `interactivo` añade los tiradores para
   * ajustar el ancho de columna arrastrando: solo en la vista previa, nunca en
   * el PDF que se guarda o imprime.
   */
  const construirHtmlPdf = useCallback((interactivo: boolean) => buildHtmlInforme({
    nombre: previewTitulo,
    subtitulo: previewSubtitulo,
    filtrosDesc: previewMostrarFiltros ? describeFiltros(filtrosActivos) : '',
    ordenDesc: previewMostrarOrden ? describeOrden(informe.orden) : '',
    agrupacionDesc: previewMostrarAgrupacion ? describeAgrupacion(nivelesAgrup) : '',
    mostrarFecha: previewMostrarFecha,
    repetirCabecera: previewRepetirCabecera,
    saltoPaginaNivel: previewSaltoNivel,
    anchosColumna: anchosColumnaPdf,
    interactivo,
    campos: camposEnTabla,
    rows: resultados,
    orientacion: previewOrientacion,
    zoom: previewZoom,
    agruparPorMetas: nivelesAgrup
      .map(k => CAMPO_MAP.get(k))
      .filter(Boolean) as CampoMeta[],
    anexoGrupo:
      anexoDelphos && previewComplementario
        ? v => htmlBloqueComplementario(anexoDelphos.horarioDe(v), camposEnTabla.length)
        : undefined,
    gruposSoloAnexo:
      anexoDelphos && previewComplementario && previewSinClases ? anexoDelphos.sinClases : [],
    cssExtra: anexoDelphos && previewComplementario ? CSS_BLOQUE_COMPLEMENTARIO : '',
  }), [
    anexoDelphos, previewComplementario, previewSinClases,
    previewOrientacion, previewZoom, previewTitulo, previewSubtitulo,
    previewMostrarFiltros, previewMostrarOrden, previewMostrarAgrupacion, previewMostrarFecha,
    previewRepetirCabecera, previewSaltoNivel, anchosColumnaPdf,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    informe.filtros, informe.modo, informe.orden, informe.agruparPor, camposEnTabla, resultados,
  ]);

  const previewHtml = useMemo(
    () => (showPreview ? construirHtmlPdf(true) : ''),
    [showPreview, construirHtmlPdf],
  );

  // El aviso de guardado desaparece solo a los pocos segundos.
  useEffect(() => {
    if (!previewGuardado) return;
    const t = setTimeout(() => setPreviewGuardado(null), previewGuardado.ok ? 4000 : 9000);
    return () => clearTimeout(t);
  }, [previewGuardado]);

  // La vista previa avisa (postMessage) del nuevo reparto de anchos cada vez
  // que se suelta un tirador. Se guarda por clave de columna para que aguante
  // aunque luego se reordenen las columnas.
  useEffect(() => {
    if (!showPreview) return;
    function alRecibir(e: MessageEvent) {
      const datos = e.data as { tipo?: string; anchos?: unknown };
      if (!datos || datos.tipo !== 'anchosColumnaPdf') return;
      const anchos = datos.anchos;
      if (!Array.isArray(anchos) || anchos.length !== camposEnTabla.length) return;
      if (!anchos.every(a => typeof a === 'number' && Number.isFinite(a) && a > 0)) return;
      const porClave: Partial<Record<CampoKey, number>> = {};
      camposEnTabla.forEach((c, i) => { porClave[c.key] = anchos[i] as number; });
      setPreviewAnchos(porClave);
    }
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
  }, [showPreview, camposEnTabla]);

  // ── Exportar ──────────────────────────────────────────────────────────────

  function buildExportRows(): (string | number | boolean | null)[][] {
    const header = camposEnTabla.map(c => c.label);
    const nivelesMeta = nivelesAgrupacion(informe.agruparPor)
      .map(k => CAMPO_MAP.get(k))
      .filter(Boolean) as CampoMeta[];
    const dataRows = resultados.map(s =>
      camposEnTabla.map(c => {
        const val = s[c.key as keyof FilaInforme];
        if (val === null || val === undefined) return '';
        if (c.tipo === 'booleano') return val ? 'Sí' : 'No';
        if (c.tipo === 'estado') return ESTADO_TRAMITE_LABELS[val as number] ?? String(val);
        if (c.tipo === 'estado_asignatura') return ESTADO_ASIGNATURA_LABELS[val as number] ?? String(val);
        if (c.tipo === 'fecha') {
          const str = String(val);
          if (!str) return '';
          const [y, m, d] = str.split('T')[0].split('-');
          return `${d}/${m}/${y}`;
        }
        return val;
      }),
    );
    if (nivelesMeta.length > 0) {
      const rows: (string | number | boolean | null)[][] = [header];
      const lastVals: (string | null)[] = nivelesMeta.map(() => null);
      resultados.forEach((s, i) => {
        let cambioDesde = -1;
        for (let lvl = 0; lvl < nivelesMeta.length; lvl++) {
          if (formatCelda(s, nivelesMeta[lvl]) !== lastVals[lvl]) { cambioDesde = lvl; break; }
        }
        if (cambioDesde !== -1) {
          for (let lvl = cambioDesde; lvl < nivelesMeta.length; lvl++) {
            const val = formatCelda(s, nivelesMeta[lvl]);
            lastVals[lvl] = val;
            // Sangrado por nivel anteponiendo espacios para distinguir la jerarquía.
            rows.push([`${'    '.repeat(lvl)}${val}`, ...Array(camposEnTabla.length - 1).fill('')]);
          }
        }
        rows.push(dataRows[i]);
      });
      return rows;
    }
    return [header, ...dataRows];
  }

  async function handleExportarCSV() {
    setShowExportMenu(false);
    const rows = buildExportRows();
    const csv = rows
      .map(row =>
        row
          .map(cell => {
            const s = cell === null || cell === undefined ? '' : String(cell);
            return s.includes(',') || s.includes('"') || s.includes('\n')
              ? `"${s.replace(/"/g, '""')}"`
              : s;
          })
          .join(','),
      )
      .join('\r\n');
    // UTF-8 BOM para que Excel lo abra bien
    const bom = '\uFEFF';
    const content = bom + csv;
    const bytes = new TextEncoder().encode(content);
    const base64 = btoa(String.fromCharCode(...bytes));
    await window.adminAPI.informe.exportar({
      contenidoBase64: base64,
      nombreArchivo: informe.nombre,
      extension: 'csv',
    });
  }

  async function handleExportarExcel() {
    setShowExportMenu(false);
    const rows = buildExportRows();
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Informe');
    ws.addRows(rows);

    // Ancho de columnas automático
    camposEnTabla.forEach((c, i) => {
      ws.getColumn(i + 1).width = Math.max(c.label.length, 12);
    });

    const buf = await wb.xlsx.writeBuffer();
    const bytes = new Uint8Array(buf as ArrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const base64 = btoa(binary);
    await window.adminAPI.informe.exportar({
      contenidoBase64: base64,
      nombreArchivo: informe.nombre,
      extension: 'xlsx',
    });
  }

  /** Compara dos arrays de strings (orden importa). */
  function arraysIguales(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }

  /**
   * Comprueba si el formato de horarios coincide con el informe actual.
   * - Si no hay formato guardado: lo guarda (y auto-crea preset si falta) y devuelve true.
   * - Si coincide: devuelve true.
   * - Si NO coincide: muestra el modal de error y devuelve false.
   */
  async function guardarOEnforzarFormato(
    currentKeys: string[],
    opciones: OpcionesHorario,
    fusion: boolean,
  ): Promise<boolean> {
    const storeData: HorariosCursoData = await window.adminAPI.horarios.data.obtener(curso);

    if (storeData.formatoHorarios) {
      const guardados = storeData.formatoHorarios.camposVisibles;
      if (!arraysIguales(currentKeys, guardados)) {
        setModalFormatoMismatch({
          camposGuardados: guardados,
          camposActuales: currentKeys,
          presetId: storeData.formatoHorarios.presetId,
          presetNombre: storeData.formatoHorarios.presetNombre,
          opciones,
          fusion,
        });
        return false;
      }
      return true;
    }

    // Primer uso: guardar el formato
    const nuevoFormato: FormatoHorarios = {
      camposVisibles: currentKeys,
      opciones,
      creadoEn: new Date().toISOString(),
      origen: 'generacion',
    };

    let presetNombreGuardado: string;
    if (!isSavedPreset) {
      const nombrePreset = informe.nombre.trim() || 'Horarios';
      const presetAuto: ConfigInforme = {
        ...deepClone(informe),
        id: crypto.randomUUID(),
        nombre: nombrePreset,
        predefinido: false,
      };
      await window.adminAPI.presets.guardar(presetAuto);
      const lista = await window.adminAPI.presets.listar();
      setPresets(lista);
      setInforme(presetAuto);
      nuevoFormato.presetId = presetAuto.id;
      nuevoFormato.presetNombre = presetAuto.nombre;
      presetNombreGuardado = presetAuto.nombre;
    } else {
      nuevoFormato.presetId = informe.id;
      nuevoFormato.presetNombre = informe.nombre;
      presetNombreGuardado = informe.nombre;
    }

    storeData.formatoHorarios = nuevoFormato;
    await window.adminAPI.horarios.data.guardar(curso, storeData);
    setFormatoHorarios(nuevoFormato);
    setModalFormatoGuardado(presetNombreGuardado);
    return true;
  }

  /** Genera y descarga el Excel de horarios usando las opciones y datos actuales. */
  async function doGenerarExcelNormal(opciones: OpcionesHorario) {
    let { profesores } = await window.adminAPI.horarios.profesoresGuardados();
    if (profesores.length === 0) {
      await avisar(
        'No se ha cargado la lista de profesores.\n' +
          'Cárgala en la pestaña Profesorado antes de generar el Excel de horarios.',
      );
      return;
    }

    // Fuente de datos: si hay un escenario activo en el contexto, sus entries;
    // si no, las del almacén. Mantener esta lógica coherente con el resto de
    // pantallas para que el Excel refleje el mismo estado que ve el usuario.
    const storeData: HorariosCursoData = await window.adminAPI.horarios.data.obtener(curso);
    const entriesFuente = escenarioActivo ? escenarioActivo.entries : storeData.entries;

    let valoresHorario: Array<Record<string, string> | null> | undefined;
    if (entriesFuente.length > 0) {
      const { valoresHorario: vh, conservadas, heredadas } = obtenerValoresHorario(
        resultados,
        entriesFuente,
        matriculas,
      );
      if (conservadas + heredadas > 0) {
        valoresHorario = vh;
        const origen = escenarioActivo ? 'snapshot' : 'store';
        console.log(`[Horarios] Auto-relleno: ${conservadas} conservados, ${heredadas} heredados del ${origen}`);
      }
    }

    const base64 = await generarExcelHorarios(
      resultados,
      camposEnTablaSinHorario,
      profesores,
      opciones,
      valoresHorario,
    );
    await window.adminAPI.informe.exportar({
      contenidoBase64: base64,
      nombreArchivo: `${informe.nombre} - Horarios`,
      extension: 'xlsx',
    });

    // Aviso: clases guardadas que NO han entrado en este Excel (no casan con el
    // informe). Solo abrimos la ventana si hay alguna.
    const huerf = detectarHuerfanasAlmacen(resultados, entriesFuente, matriculas);
    if (huerf.length > 0) setHuerfanas(huerf);
  }

  /** Borra el formato de horarios guardado para el curso actual (permite establecer uno nuevo). */
  async function handleBorrarFormatoGuardado() {
    if (!await confirmar(
      'Se borrará el formato de horarios registrado para este curso.\n' +
      'La próxima vez que generes un Excel de horarios, el informe actual se registrará como el nuevo formato.\n\n' +
      '¿Continuar?',
    )) return;
    const storeData: HorariosCursoData = await window.adminAPI.horarios.data.obtener(curso);
    delete storeData.formatoHorarios;
    await window.adminAPI.horarios.data.guardar(curso, storeData);
    setFormatoHorarios(null);
  }

  // Abre el modal de configuración del Excel de horarios con valores por defecto.
  // `fusion` activa la Fusión Actualización Nuevo Alumnado: carga un Excel ya
  // relleno por los profesores y conserva sus horarios en el nuevo Excel.
  // Conservada íntegra por si se reactiva, pero ya no se expone en el menú de
  // Informes: la generación del Excel de horarios se hace desde el Paso 2 del
  // Asistente. La referencia `void` de abajo evita el aviso de símbolo sin uso.
  function handleExportarHorarios(fusion = false) {
    setShowExportMenu(false);
    if (camposEnTabla.length === 0) {
      void avisar(
        'No hay un informe apropiado para generar el Excel de horarios.\n' +
          'Añade al menos una columna visible en el informe.',
      );
      return;
    }
    if (resultados.length === 0) {
      void avisar(
        'No hay un informe apropiado para generar el Excel de horarios.\n' +
          'El informe actual no contiene datos. Revisa los filtros aplicados.',
      );
      return;
    }
    // 0. El informe debe estar "Por asignaturas" (no "Por alumno")
    if (informe.modo !== 'asignatura') {
      void avisar(
        'Para generar el Excel de horarios, el informe debe estar "Por asignaturas".\n' +
          'Cambia el modo del informe a "Por asignaturas" e inténtalo de nuevo.',
      );
      return;
    }
    setHModoFusion(fusion);
    // Si hay un formato guardado, sus opciones son los valores por defecto.
    // Si no, se usan los valores clásicos (congelar hasta Especialidad, insertar antes de las 2 últimas).
    const claves = camposEnTabla.map(c => c.key);
    if (formatoHorarios?.opciones) {
      const fo = formatoHorarios.opciones;
      setHCongelar(fo.congelar);
      setHCongelarHasta(fo.congelarHasta);
      setHInsertarTras(fo.insertarTras);
    } else {
      const congelarDef = claves.includes('especialidad')
        ? 'especialidad'
        : (claves[0] ?? null);
      const insertarDef =
        camposEnTabla.length >= 3
          ? camposEnTabla[camposEnTabla.length - 3].key
          : (claves[claves.length - 1] ?? null);
      setHCongelar(true);
      setHCongelarHasta(congelarDef);
      setHInsertarTras(insertarDef);
    }
    setShowHorariosConfig(true);
  }
  // Mantiene viva la generación de horarios desde Informes aunque no haya botón.
  void handleExportarHorarios;

  // Genera y exporta el Excel de horarios con la configuración elegida en el modal.
  async function handleGenerarHorarios() {
    setHorariosGenerando(true);
    try {
      const opciones: OpcionesHorario = {
        congelar: hCongelar,
        congelarHasta: hCongelar ? hCongelarHasta : null,
        insertarTras: hInsertarTras,
      };
      const currentKeys = camposEnTablaSinHorario.map(c => c.key);

      // Verificar coherencia de formato (o guardarlo si es la primera vez)
      const ok = await guardarOEnforzarFormato(currentKeys, opciones, hModoFusion);
      if (!ok) {
        setShowHorariosConfig(false);
        return;
      }

      if (hModoFusion) {
        // Fusión: cargar el Excel relleno, casar sus horarios con las filas
        // actuales (incluida la herencia temporal → alumno real) y mostrar el
        // resumen antes de generar.
        let { profesores } = await window.adminAPI.horarios.profesoresGuardados();
        if (profesores.length === 0) {
          await avisar(
            'No se ha cargado la lista de profesores.\n' +
              'Cárgala en la pestaña Profesorado antes de generar el Excel de horarios.',
          );
          return;
        }
        const sel = await window.adminAPI.horarios.cargarExcelRelleno();
        if (!sel) return;
        const crudasRaw = await parseHorariosExcelCrudo(sel.base64);
        const crudas = await validarCrudasConVentanaNativa(crudasRaw, profesores);
        if (!crudas) return;
        const resultado = fusionarHorarios(resultados, crudas, matriculas);
        if (resultado.conservadas + resultado.heredadas === 0) {
          await avisar(
            'El Excel cargado no contiene ningún horario que coincida con los alumnos del informe.\n' +
              'Comprueba que es el Excel de horarios relleno por los profesores y que el informe es el mismo.',
          );
          return;
        }
        setFusionPendiente({ resultado, opciones, profesores, fileName: sel.fileName, crudas });
        setShowHorariosConfig(false);
        return;
      }

      // Modo normal
      await doGenerarExcelNormal(opciones);
      setShowHorariosConfig(false);
    } finally {
      setHorariosGenerando(false);
    }
  }

  /**
   * Llamado desde el modal de mismatch cuando el usuario decide actualizar el formato
   * guardado con el informe actual y continuar la generación.
   */
  async function handleActualizarFormatoYGenerar() {
    if (!modalFormatoMismatch) return;
    const { opciones, fusion, camposActuales } = modalFormatoMismatch;
    setModalFormatoMismatch(null);
    setHorariosGenerando(true);
    try {
      // Guardar nuevo formato
      const nuevoFormato: FormatoHorarios = {
        camposVisibles: camposActuales,
        opciones,
        creadoEn: new Date().toISOString(),
        origen: 'generacion',
      };
      if (!isSavedPreset) {
        const nombrePreset = informe.nombre.trim() || 'Horarios';
        const presetAuto: ConfigInforme = { ...deepClone(informe), id: crypto.randomUUID(), nombre: nombrePreset, predefinido: false };
        await window.adminAPI.presets.guardar(presetAuto);
        const lista = await window.adminAPI.presets.listar();
        setPresets(lista);
        setInforme(presetAuto);
        nuevoFormato.presetId = presetAuto.id;
        nuevoFormato.presetNombre = presetAuto.nombre;
      } else {
        nuevoFormato.presetId = informe.id;
        nuevoFormato.presetNombre = informe.nombre;
      }
      const storeData: HorariosCursoData = await window.adminAPI.horarios.data.obtener(curso);
      storeData.formatoHorarios = nuevoFormato;
      await window.adminAPI.horarios.data.guardar(curso, storeData);
      setFormatoHorarios(nuevoFormato);

      // Continuar con la generación
      if (fusion) {
        let { profesores } = await window.adminAPI.horarios.profesoresGuardados();
        if (profesores.length === 0) { await avisar('No se ha cargado la lista de profesores.'); return; }
        const sel = await window.adminAPI.horarios.cargarExcelRelleno();
        if (!sel) return;
        const crudasRaw2 = await parseHorariosExcelCrudo(sel.base64);
        const crudas = await validarCrudasConVentanaNativa(crudasRaw2, profesores);
        if (!crudas) return;
        const resultado = fusionarHorarios(resultados, crudas, matriculas);
        if (resultado.conservadas + resultado.heredadas === 0) {
          await avisar('El Excel cargado no contiene ningún horario que coincida con los alumnos del informe.');
          return;
        }
        setFusionPendiente({ resultado, opciones, profesores, fileName: sel.fileName, crudas });
      } else {
        await doGenerarExcelNormal(opciones);
      }
    } finally {
      setHorariosGenerando(false);
    }
  }

  // Confirmación del resumen de fusión: genera el Excel completo re-inyectando
  // los horarios que introdujeron los profesores.
  async function handleConfirmarFusion() {
    if (!fusionPendiente) return;
    setHorariosGenerando(true);
    try {
      const base64 = await generarExcelHorarios(
        resultados,
        camposEnTablaSinHorario,
        fusionPendiente.profesores,
        fusionPendiente.opciones,
        fusionPendiente.resultado.valoresHorario,
      );
      const exportado = await window.adminAPI.informe.exportar({
        contenidoBase64: base64,
        nombreArchivo: `${informe.nombre} - Horarios (fusionado)`,
        extension: 'xlsx',
      });
      if (exportado !== null) {
        const storeData: HorariosCursoData = await window.adminAPI.horarios.data.obtener(curso);
        actualizarHorariosStore(storeData, fusionPendiente.crudas, 'carga_excel', fusionPendiente.fileName);
        await window.adminAPI.horarios.data.guardar(curso, storeData);
        setEntriesHorario([...storeData.entries]);
        setFusionPendiente(null);
        // Aviso de clases guardadas que no han entrado en el Excel fusionado.
        const huerf = detectarHuerfanasAlmacen(resultados, storeData.entries, matriculas);
        if (huerf.length > 0) setHuerfanas(huerf);
      }
    } finally {
      setHorariosGenerando(false);
    }
  }

  function handleAbrirVistaPrevia() {
    setPreviewOrientacion('landscape');
    setPreviewZoom(1);
    // Recupera la última configuración de cabecera guardada en el preset; el
    // título toma por defecto el nombre del preset si no hay uno guardado.
    const c = informe.pdfCabecera;
    setPreviewTitulo(c?.titulo || informe.nombre);
    setPreviewSubtitulo(c?.subtitulo ?? '');
    setPreviewMostrarFiltros(c?.mostrarFiltros ?? true);
    setPreviewMostrarOrden(c?.mostrarOrden ?? true);
    setPreviewMostrarAgrupacion(c?.mostrarAgrupacion ?? true);
    setPreviewMostrarFecha(c?.mostrarFecha ?? true);
    setPreviewRepetirCabecera(c?.repetirCabeceraTabla ?? true);
    // El nivel guardado solo vale si el informe sigue teniendo esa agrupación.
    const nivelGuardado = c?.saltoPaginaNivel ?? null;
    setPreviewSaltoNivel(
      nivelGuardado !== null && nivelGuardado < nivelesAgrup.length ? nivelGuardado : null,
    );
    setPreviewAnchos(c?.anchosColumna ?? null);
    setPreviewComplementario(c?.incluirComplementario ?? true);
    setPreviewSinClases(c?.incluirSinClases ?? true);
    setPreviewNumerarPaginas(c?.numerarPaginas ?? false);
    setPreviewGuardado(null);
    setShowPreview(true);
  }

  // Configuración del PDF tal y como está ahora mismo en la vista previa.
  const configPdfActual: ConfigInforme['pdfCabecera'] = {
    titulo: previewTitulo,
    subtitulo: previewSubtitulo,
    mostrarFiltros: previewMostrarFiltros,
    mostrarOrden: previewMostrarOrden,
    mostrarAgrupacion: previewMostrarAgrupacion,
    mostrarFecha: previewMostrarFecha,
    repetirCabeceraTabla: previewRepetirCabecera,
    saltoPaginaNivel: previewSaltoNivel,
    anchosColumna: previewAnchos ?? undefined,
    incluirComplementario: previewComplementario,
    incluirSinClases: previewSinClases,
    numerarPaginas: previewNumerarPaginas,
  };

  // ¿Hay algo distinto de lo que ya tiene guardado el preset? Sirve para
  // habilitar el botón «Guardar configuración» solo cuando hace falta.
  const hayCambiosPdf =
    huellaConfigPdf(configPdfActual, informe.nombre) !==
    huellaConfigPdf(informe.pdfCabecera, informe.nombre);

  // Guarda la configuración de cabecera editada (título, subtítulo y qué datos
  // se muestran) en el informe/preset para recordarla la próxima vez.
  async function persistirCabeceraPreview() {
    const actualizado: ConfigInforme = { ...informe, pdfCabecera: configPdfActual };
    setInforme(actualizado);
    // Si es un preset guardado del usuario, persiste el cambio en disco.
    if (presets.some(p => p.id === actualizado.id)) {
      await window.adminAPI.presets.guardar(deepClone(actualizado));
      setPresets(await window.adminAPI.presets.listar());
    }
  }

  /**
   * Guarda en disco la configuración del PDF (título, subtítulo, qué datos se
   * muestran, repetición de los títulos de columna y anchos de columna) dentro
   * del preset actual, para que la próxima vez que se abra salga igual.
   *
   * Con un predefinido de fábrica se guarda una copia propia con su MISMO
   * identificador: el listado de presets da preferencia a la copia guardada, así
   * que el informe sigue siendo uno solo (y al eliminarlo vuelve el de fábrica).
   */
  async function handleGuardarConfigPdf() {
    const esGuardable = isSavedPreset || isPredefinidoFabrica;
    if (!esGuardable) {
      setPreviewGuardado({
        ok: false,
        texto:
          'Este informe todavía no está guardado como preset, así que la configuración no se puede recordar. ' +
          'Guárdalo con «Guardar preset…» en la pantalla de Informes y vuelve a intentarlo.',
      });
      return;
    }
    const actualizado: ConfigInforme = {
      ...deepClone(informe),
      predefinido: false,
      pdfCabecera: configPdfActual,
    };
    await window.adminAPI.presets.guardar(actualizado);
    setPresets(await window.adminAPI.presets.listar());
    setInforme(actualizado);
    setPreviewGuardado({
      ok: true,
      texto: `Configuración guardada en «${actualizado.nombre}»: la próxima vez que abras este informe saldrá así.`,
    });
  }

  async function handlePrintFromPreview() {
    setShowPdfMenu(false);
    setPrinting(true);
    try {
      await persistirCabeceraPreview();
      if (previewNumerarPaginas) {
        // Con numeración hay que generar primero el PDF para poder escribir el
        // número en cada hoja; se abre en su visor, desde donde se imprime.
        const res = await window.adminAPI.pdf.generarBase64(
          construirHtmlPdf(false),
          previewOrientacion === 'landscape',
        );
        if (res.success && res.base64) {
          await window.adminAPI.pdf.openForPrint(
            await numerarPaginasPdf(res.base64),
            `${previewTitulo || informe.nombre}.pdf`,
          );
        }
      } else {
        await window.adminAPI.pdf.printHtml(construirHtmlPdf(false));
      }
    } finally {
      setPrinting(false);
    }
  }

  async function handleGuardarPdfFromPreview() {
    setShowPdfMenu(false);
    setPrinting(true);
    try {
      await persistirCabeceraPreview();
      const res = await window.adminAPI.pdf.generarBase64(
        construirHtmlPdf(false),
        previewOrientacion === 'landscape',
      );
      if (res.success && res.base64) {
        const base64 = previewNumerarPaginas ? await numerarPaginasPdf(res.base64) : res.base64;
        await window.adminAPI.pdf.guardar(base64, previewTitulo || informe.nombre);
      }
    } finally {
      setPrinting(false);
    }
  }

  // ── Clases reutilizables ──────────────────────────────────────────────────

  const selectCls =
    'text-xs border rounded px-1.5 py-1 focus:outline-none focus:ring-1 border-[var(--tc-border)] bg-[var(--tc-surface)] text-[var(--tc-ink)] focus:ring-[var(--tc-primary-border)]';
  const iconBtnCls = 'p-0.5 rounded transition-colors';

  const isSavedPreset = presets.some(p => p.id === informe.id);
  // Predefinido de fábrica (en código) que NO esté oculto
  const isPredefinidoFabrica =
    INFORMES_PREDEFINIDOS.some(p => p.id === informe.id) && !ocultos.includes(informe.id);
  const currentSelectId = isSavedPreset || isPredefinidoFabrica ? informe.id : 'personalizado';

  // Pool unificado de presets: los de fábrica visibles + los del usuario, todos
  // por igual. La única distinción es si están marcados como favoritos.
  // Si el usuario ha guardado su propia versión de un predefinido de fábrica
  // (mismo id), esa es la que se usa: así no aparece el informe por duplicado.
  const predefinidosFabricaVisibles = INFORMES_PREDEFINIDOS.filter(
    p => !ocultos.includes(p.id) && !presets.some(g => g.id === p.id),
  );
  const favoritosSet = new Set(favoritos);
  const esFavorito = favoritosSet.has(informe.id);
  const todosPresets = [...predefinidosFabricaVisibles, ...presets];
  const presetsFavoritos = todosPresets.filter(p => favoritosSet.has(p.id));
  const presetsOtros = todosPresets.filter(p => !favoritosSet.has(p.id));

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex-1 flex flex-col overflow-hidden px-6 py-5 gap-0">

      {/* ── Cabecera de sección ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--tc-warn-bg)] border border-[var(--tc-warn-border)]/60 flex items-center justify-center shadow-sm">
            <FileText className="w-4.5 h-4.5 text-[var(--tc-warn-ink)]" />
          </div>
          {presetVinculado ? (
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-[15px] font-bold text-[var(--tc-ink)] leading-tight">{presetVinculado}</h2>
                <label className="flex items-center gap-1.5 text-[12px] text-[var(--tc-ink-soft)]">
                  Informe vinculado:
                  <select
                    value={vinculoListo ? informe.id : ''}
                    onChange={e => void handleCambiarVinculo(e.target.value)}
                    disabled={!vinculoListo}
                    title="Informe de la pestaña Informes del que sale este listado"
                    className="text-sm border border-[var(--tc-border)] rounded-lg px-2.5 py-1 bg-[var(--tc-surface)] text-[var(--tc-ink)] max-w-[320px] focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  >
                    {!vinculoListo && <option value="">Cargando…</option>}
                    {presetsFavoritos.length > 0 && (
                      <optgroup label="★ Favoritos">
                        {presetsFavoritos.map(p => (
                          <option key={p.id} value={p.id}>{p.nombre}</option>
                        ))}
                      </optgroup>
                    )}
                    {presetsOtros.length > 0 && (
                      <optgroup label={presetsFavoritos.length > 0 ? 'Otros' : 'Informes'}>
                        {presetsOtros.map(p => (
                          <option key={p.id} value={p.id}>{p.nombre}</option>
                        ))}
                      </optgroup>
                    )}
                    <option value="__nuevo__">+ Crear uno nuevo con la configuración de fábrica</option>
                  </select>
                </label>
              </div>
              <p className="text-[12px] text-[var(--tc-ink-soft)]">
                Lo que cambies aquí (columnas, filtros, orden, agrupamiento, PDF) se guarda en el
                informe «{informe.nombre}» y sale igual en Informes.
                {vinculoGuardadoEn && (
                  <span className="text-[var(--tc-success-ink)]">
                    {' '}Guardado a las{' '}
                    {vinculoGuardadoEn.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.
                  </span>
                )}
              </p>
              {avisoVinculo && (
                <p className="text-[12px] font-medium text-[var(--tc-warn-ink)]">{avisoVinculo}</p>
              )}
              {soloProfesores && soloProfesores.length > 0 && (
                <p
                  className="text-[12px] font-medium text-indigo-700"
                  title={soloProfesores.join('\n')}
                >
                  Solo {soloProfesores.length === 1
                    ? `el profesor marcado: ${soloProfesores[0]}`
                    : `los ${soloProfesores.length} profesores marcados en Profesorado`}.
                  Sin marcar ninguno salen todos.
                </p>
              )}
            </div>
          ) : (
            <h2 className="text-[15px] font-bold text-[var(--tc-ink)] leading-tight">Informes</h2>
          )}
          {modoEdicion && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[12px] font-bold uppercase tracking-wide shadow-sm animate-pulse">
              Editando
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {!isLoading && camposVisibles.length > 0 && (
            <div className="flex items-center gap-2 text-[15px] text-[var(--tc-ink-soft)]">
              <span>
                <span className="font-semibold text-[var(--tc-ink)] tabular-nums">{resultados.length}</span>
                {' '}registro{resultados.length !== 1 ? 's' : ''}
              </span>
              <span className="text-[var(--tc-ink-mute)]">·</span>
              <span>
                <span className="font-semibold text-[var(--tc-ink)]">{camposEnTabla.length}</span>
                {camposOcultos.length > 0 && (
                  <span className="text-[var(--tc-ink-mute)]">/{camposVisibles.length}</span>
                )}
                {' '}campo{camposEnTabla.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
          {onCerrar && (
            <button
              onClick={onCerrar}
              className="flex items-center gap-1.5 h-9 px-3 rounded-xl border bg-[var(--tc-surface)] text-[var(--tc-ink-soft)] border-[var(--tc-border)] hover:bg-[var(--tc-bg)] text-sm font-medium shadow-sm transition-colors"
            >
              <X className="w-4 h-4" />
              Cerrar
            </button>
          )}
          {!presetVinculado && !soloProfesores && (
            <button
              onClick={() => setShowBecas(true)}
              title="Excel para los certificados de becas (Enseñanzas Profesionales)"
              className="flex items-center gap-1.5 h-9 px-3 rounded-xl border bg-[var(--tc-surface)] text-[var(--tc-primary)] border-[var(--tc-primary-border)] hover:bg-[var(--tc-primary-tint)] text-sm font-medium shadow-sm transition-colors"
            >
              <GraduationCap className="w-4 h-4" />
              Becas
            </button>
          )}
          {/* Menú de acciones (tres puntos verticales) */}
          <div className="relative">
            <button
              ref={exportBtnRef}
              onClick={() => setShowExportMenu(v => !v)}
              disabled={isLoading || camposVisibles.length === 0 || resultados.length === 0}
              title="Acciones"
              aria-label="Acciones"
              className={
                'flex items-center justify-center w-9 h-9 rounded-xl border transition-colors shadow-sm disabled:opacity-40 ' +
                (showExportMenu
                  ? 'bg-[var(--tc-primary)] text-white border-[var(--tc-primary)]'
                  : 'bg-[var(--tc-surface)] text-[var(--tc-primary)] border-[var(--tc-primary-border)] hover:bg-[var(--tc-primary-tint)]')
              }
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showExportMenu && (
              <div
                ref={exportMenuRef}
                className="absolute right-0 top-full mt-1.5 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-xl shadow-xl z-30 overflow-hidden min-w-[210px] py-1"
              >
                <div className="px-4 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--tc-ink-mute)]">
                  Exportar
                </div>
                <button
                  onClick={handleExportarCSV}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] transition-colors"
                >
                  <FileText className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                  <span>CSV <span className="text-[var(--tc-ink-mute)] text-xs">(.csv)</span></span>
                </button>
                <button
                  onClick={handleExportarExcel}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                  <span>Excel <span className="text-[var(--tc-ink-mute)] text-xs">(.xlsx)</span></span>
                </button>
                {/* PDF abre la vista previa, donde se ajusta la cabecera y los
                    anchos antes de guardar o imprimir. */}
                <button
                  onClick={() => { setShowExportMenu(false); handleAbrirVistaPrevia(); }}
                  disabled={printing}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] disabled:opacity-40 transition-colors"
                >
                  <FileType className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                  <span>{printing ? 'Generando…' : <>PDF <span className="text-[var(--tc-ink-mute)] text-xs">(.pdf)</span></>}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Barra de herramientas ──────────────────────────────────────────── */}
      <div className="bg-[var(--tc-surface)] rounded-t-2xl border border-[var(--tc-border)] shadow-sm px-4 py-3 flex flex-wrap items-center gap-2 shrink-0">

        {/* Tres puntos: nombre e informe preset */}
        <div className="relative">
          <button
            ref={presetBtnRef}
            onClick={() => setShowPresetMenu(v => !v)}
            title="Nombre e informe preset"
            aria-label="Nombre e informe preset"
            className={
              'flex items-center justify-center w-8 h-8 rounded-lg border transition-colors ' +
              (showPresetMenu
                ? 'bg-[var(--tc-primary)] text-white border-[var(--tc-primary)]'
                : 'bg-[var(--tc-surface)] text-[var(--tc-ink-soft)] border-[var(--tc-border)] hover:bg-[var(--tc-bg)] hover:text-[var(--tc-ink)]')
            }
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {showPresetMenu && (
            <div
              ref={presetMenuRef}
              className="absolute left-0 top-full mt-1.5 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-xl shadow-xl z-30 min-w-[260px]"
            >
              {/* Nombre del informe (el vinculado no se renombra: se perdería el vínculo) */}
              {!presetVinculado && (<>
              <div className="px-4 pt-3 pb-2.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--tc-ink-mute)] mb-1.5">
                  Nombre del informe
                </label>
                <input
                  type="text"
                  value={informe.nombre}
                  onChange={e => setInforme(prev => ({ ...prev, nombre: e.target.value }))}
                  placeholder="Nombre del informe..."
                  className="w-full text-sm border border-[var(--tc-border)] rounded-lg px-3 py-1.5 bg-[var(--tc-surface)] text-[var(--tc-ink)] focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>

              <div className="h-px bg-[var(--tc-bg-panel)]" />
              </>)}

              {/* Líneas de separación en el cuerpo de datos */}
              <button
                onClick={() => setInforme(prev => ({ ...prev, separadoresCuerpo: !prev.separadoresCuerpo }))}
                className="w-full flex items-center justify-between gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] transition-colors"
                title="Mostrar las líneas verticales también entre los datos (en la cabecera se ven siempre)"
              >
                <span>Líneas de separación en los datos</span>
                <span
                  className={
                    'relative inline-flex items-center w-8 h-[18px] rounded-full transition-colors shrink-0 ' +
                    (separadoresCuerpo ? 'bg-[var(--tc-primary)]' : 'bg-[var(--tc-border)]')
                  }
                >
                  <span
                    className={
                      'absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-all ' +
                      (separadoresCuerpo ? 'left-[15px]' : 'left-0.5')
                    }
                  />
                </span>
              </button>

              {!presetVinculado && (<>
              <div className="h-px bg-[var(--tc-bg-panel)]" />

              {/* Acciones de preset */}
              {isSavedPreset && (
                <button
                  onClick={() => { setShowPresetMenu(false); handleActualizarPreset(); }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] transition-colors"
                >
                  <Save className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                  <span>Actualizar</span>
                </button>
              )}
              <button
                onClick={() => { setShowPresetMenu(false); handleGuardarNuevoPreset(); }}
                disabled={!informe.nombre.trim()}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                <span>{isSavedPreset || isPredefinidoFabrica ? 'Guardar como nuevo...' : 'Guardar preset...'}</span>
              </button>

              {(isSavedPreset || isPredefinidoFabrica) && (
                <>
                  <div className="h-px bg-[var(--tc-bg-panel)] mx-3" />
                  {esFavorito ? (
                    <button
                      onClick={() => handleToggleFavorito(false)}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                    >
                      <Star className="w-4 h-4 shrink-0 text-[var(--tc-warn-ink)] fill-amber-400" />
                      <span>Quitar de favoritos</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleToggleFavorito(true)}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                    >
                      <Star className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                      <span>Añadir a favoritos</span>
                    </button>
                  )}
                </>
              )}

              {(isSavedPreset || isPredefinidoFabrica) && (
                <>
                  <div className="h-px bg-[var(--tc-bg-panel)] mx-3" />
                  <button
                    onClick={() => {
                      setShowPresetMenu(false);
                      if (isSavedPreset) handleEliminarPreset();
                      else handleOcultarPredefinido();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                  >
                    <Trash2 className="w-4 h-4 shrink-0 text-[var(--tc-danger-ink)]" />
                    <span>{isSavedPreset ? 'Eliminar' : 'Eliminar de predefinidos'}</span>
                  </button>
                </>
              )}

              {ocultos.length > 0 && (
                <>
                  <div className="h-px bg-[var(--tc-bg-panel)] mx-3" />
                  <button
                    onClick={() => { setShowPresetMenu(false); handleRestaurarPredefinidos(); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-primary-tint)] hover:text-[var(--tc-primary)] transition-colors"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                    <span>Restaurar predefinidos ({ocultos.length})</span>
                  </button>
                </>
              )}
              </>)}
            </div>
          )}
        </div>

        {/* Selector de informe base */}
        {!presetVinculado && (<>
        <select
          value={currentSelectId}
          onChange={e => loadPredefinido(e.target.value)}
          className="text-sm border border-[var(--tc-border)] rounded-lg px-3 py-1.5 bg-[var(--tc-surface)] text-[var(--tc-ink)] focus:outline-none focus:ring-2 focus:ring-amber-400/30"
        >
          <option value="personalizado">— Personalizado —</option>
          {presetsFavoritos.length > 0 && (
            <optgroup label="★ Favoritos">
              {presetsFavoritos.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </optgroup>
          )}
          {presetsOtros.length > 0 && (
            <optgroup label={presetsFavoritos.length > 0 ? 'Otros' : 'Informes'}>
              {presetsOtros.map(p => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </optgroup>
          )}
        </select>

        {/* Conmutador de modo: por alumno / por asignatura / profesorado */}
        <div className="flex items-center bg-[var(--tc-bg-panel)] rounded-lg p-0.5">
          {([
            { modo: 'alumno' as const,      label: 'Por alumno',     titulo: 'Una fila por alumno' },
            { modo: 'asignatura' as const,  label: 'Por asignatura', titulo: 'Una fila por alumno y asignatura' },
            { modo: 'profesorado' as const, label: 'Profesorado',    titulo: 'Una fila por profesor/a, con su ficha y su carga docente' },
            {
              modo: 'notasAnterior' as const,
              label: `Notas curso ${textoCursoAnterior}`,
              titulo:
                `Notas del curso anterior (${textoCursoAnterior}): una fila por alumno y asignatura del archivo de Delphos ` +
                'cargado desde el engranaje → «Notas del curso»',
            },
          ]).map(op => (
            <button
              key={op.modo}
              onClick={() => cambiarModo(op.modo)}
              title={op.titulo}
              className={
                'px-2.5 py-1 text-[12px] font-semibold rounded-md transition-colors whitespace-nowrap ' +
                (modoActual === op.modo
                  ? 'bg-[var(--tc-surface)] text-[var(--tc-warn-ink)] shadow-sm'
                  : 'text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)]')
              }
            >
              {op.label}
            </button>
          ))}
        </div>
        </>)}

        {/* Botón global: activa/desactiva la edición en línea del informe. En
            modo profesorado no hay nada que editar aquí: las fichas se cambian
            desde la pantalla de Profesorado. */}
        {!isSoloLectura && !esModoProfesorado && !esModoNotas && (
          <button
            onClick={() => setModoEdicion(v => !v)}
            title={
              modoEdicion
                ? 'Salir del modo edición'
                : 'Editar registros directamente en la tabla (se guardan en Local, pendientes de subir)'
            }
            className={
              'flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-semibold rounded-lg border transition-colors ' +
              (modoEdicion
                ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
                : 'bg-[var(--tc-surface)] text-[var(--tc-ink-soft)] border-[var(--tc-border)] hover:bg-[var(--tc-bg)] hover:text-[var(--tc-ink)]')
            }
          >
            <Pencil className="w-3.5 h-3.5" />
            {modoEdicion ? 'Editando' : 'Editar'}
          </button>
        )}

        {/* Filtro directo de anulación: No anulados / Anulados / Ambos. Escribe
            el filtro de la columna «Anulación», así se ve en las cápsulas, sale
            en el PDF y se guarda con el informe (también en el Listado
            Horarios.Delphos de Profesorado). */}
        {!esModoProfesorado && !esModoNotas && (() => {
          const actual = estadoFiltroAnulados(filtrosEfectivos);
          return (
            <div className="flex items-center bg-[var(--tc-bg-panel)] rounded-lg p-0.5" title="Filtrar alumnado por anulación">
              {([
                { estado: 'noAnulados' as const, label: 'No anulados', titulo: 'Solo el alumnado sin anulación' },
                { estado: 'anulados' as const,   label: 'Anulados',    titulo: 'Solo el alumnado con anulación' },
                { estado: 'ambos' as const,      label: 'Ambos',       titulo: 'Todo el alumnado, anulado o no' },
              ]).map(op => (
                <button
                  key={op.estado}
                  onClick={() => setInforme(prev => ({ ...prev, filtros: conFiltroAnulados(prev.filtros, op.estado) }))}
                  title={op.titulo}
                  className={
                    'px-2.5 py-1 text-[12px] font-semibold rounded-md transition-colors whitespace-nowrap ' +
                    (actual === op.estado
                      ? (op.estado === 'anulados' ? 'bg-[var(--tc-surface)] text-[var(--tc-danger-ink)] shadow-sm' : 'bg-[var(--tc-surface)] text-[var(--tc-warn-ink)] shadow-sm')
                      : 'text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)]')
                  }
                >
                  {op.label}
                </button>
              ))}
            </div>
          );
        })()}

        <div className="flex-1 min-w-2" />

        {/* Agrupar por (multinivel) */}
        {camposVisibles.length > 0 && (() => {
          const niveles = nivelesAgrupacion(informe.agruparPor);
          const disponibles = camposVisibles.filter(c => !niveles.includes(c.key));
          return (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-[var(--tc-ink-mute)] whitespace-nowrap">Agrupar por</span>
              {niveles.map((k, i) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 bg-[var(--tc-info-bg)] border border-[var(--tc-info-border)] rounded-lg pl-1.5 pr-0.5 py-1 text-xs text-[var(--tc-info-ink)]"
                >
                  <span className="font-bold text-[var(--tc-info-ink)]/50 tabular-nums">{i + 1}</span>
                  <span className="font-medium">{CAMPO_MAP.get(k)?.label ?? k}</span>
                  <button
                    onClick={() => removeNivelAgrupacion(k)}
                    className="p-0.5 rounded text-[var(--tc-info-ink)]/40 hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                    title="Quitar nivel de agrupamiento"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {disponibles.length > 0 && (
                <select
                  value=""
                  onChange={e => { if (e.target.value) addNivelAgrupacion(e.target.value as CampoKey); }}
                  className="text-xs border border-[var(--tc-border)] rounded-lg px-2.5 py-1.5 bg-[var(--tc-surface)] text-[var(--tc-ink)] focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                >
                  <option value="">{niveles.length === 0 ? '— Ninguno —' : '+ Añadir nivel'}</option>
                  {disponibles.map(c => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              )}
            </div>
          );
        })()}

        {/* Auto-ajustar columnas (sólo si hay anchos manuales) */}
        {tieneAnchosManuales && (
          <button
            onClick={handleAutoAjustarColumnas}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border bg-[var(--tc-warn-bg)] border-[var(--tc-warn-border)]/60 text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] transition-colors"
            title="Restablece los anchos al cálculo automático"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Auto-ajustar
          </button>
        )}
      </div>

      {/* ── Resumen de filtros / orden / agrupamiento / campos ocultos ───────── */}
      {(chipsVisibles.length > 0 || informe.orden.length > 0 || nivelesAgrupacion(informe.agruparPor).length > 0 || camposOcultos.length > 0) && (
        <div className="shrink-0 bg-[var(--tc-warn-bg)]/40 border-x border-b border-[var(--tc-border)] px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          {/* Filtros, en su orden de creación */}
          {chipsVisibles.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-[var(--tc-warn-ink)] uppercase tracking-wide flex items-center gap-1">
                <Filter className="w-3 h-3" /> Filtros
              </span>
              {chipsVisibles.map((f, i) => (
                <span
                  key={f.id}
                  className="relative inline-flex items-center gap-1 bg-[var(--tc-surface)] border border-[var(--tc-warn-border)] rounded-full pl-1.5 pr-0.5 py-0.5 text-[var(--tc-ink)]"
                >
                  <span className="text-[var(--tc-warn-ink)]/60 font-bold tabular-nums">{i + 1}.</span>
                  <button
                    data-chip-filtro
                    onClick={() => setChipFiltroId(prev => (prev === f.id ? null : f.id))}
                    className="hover:text-[var(--tc-warn-ink)] transition-colors"
                    title="Editar este filtro"
                  >
                    {describeFiltro(f)}
                  </button>
                  <button
                    onClick={() => removeFiltro(f.id)}
                    className="p-0.5 rounded-full text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                    title="Quitar filtro"
                  >
                    <X className="w-3 h-3" />
                  </button>

                  {chipFiltroId === f.id && (
                    <div
                      ref={chipFiltroRef}
                      onMouseDown={e => e.stopPropagation()}
                      className="absolute left-0 top-full mt-1 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-lg shadow-xl z-40 p-2.5 w-60 normal-case"
                    >
                      {renderFiltroPopoverBody(f.campo, () => setChipFiltroId(null))}
                    </div>
                  )}
                </span>
              ))}
            </div>
          )}

          {/* Orden — cápsula por campo: ▲ asc, ▼ desc y ✕ para quitar */}
          {informe.orden.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-[var(--tc-warn-ink)] uppercase tracking-wide">Orden</span>
              {informe.orden.map((o, i) => {
                const label = CAMPO_MAP.get(o.campo)?.label ?? o.campo;
                return (
                  <span
                    key={o.id}
                    className="inline-flex items-center gap-0.5 bg-[var(--tc-surface)] border border-[var(--tc-warn-border)] rounded-full pl-2 pr-0.5 py-0.5 text-[var(--tc-ink)]"
                  >
                    {informe.orden.length > 1 && (
                      <span className="text-[var(--tc-warn-ink)]/60 font-bold tabular-nums mr-0.5">{i + 1}.</span>
                    )}
                    <span className="mr-0.5">{label}</span>
                    <button
                      onClick={() => fijarOrdenCampo(o.campo, 'asc')}
                      title="Orden ascendente"
                      className={
                        'p-0.5 rounded transition-colors ' +
                        (o.direccion === 'asc'
                          ? 'text-[var(--tc-warn-ink)] bg-[var(--tc-warn-bg)]'
                          : 'text-[var(--tc-ink-mute)] hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)]')
                      }
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => fijarOrdenCampo(o.campo, 'desc')}
                      title="Orden descendente"
                      className={
                        'p-0.5 rounded transition-colors ' +
                        (o.direccion === 'desc'
                          ? 'text-[var(--tc-warn-ink)] bg-[var(--tc-warn-bg)]'
                          : 'text-[var(--tc-ink-mute)] hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)]')
                      }
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => quitarOrden(o.campo)}
                      title="Quitar este orden"
                      className="p-0.5 rounded-full text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          {/* Agrupamiento — cápsula por nivel con ✕ para quitar */}
          {nivelesAgrupacion(informe.agruparPor).length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-[var(--tc-warn-ink)] uppercase tracking-wide">Agrupado por</span>
              {nivelesAgrupacion(informe.agruparPor).map((k, i) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 bg-[var(--tc-surface)] border border-[var(--tc-info-border)] rounded-full pl-2 pr-0.5 py-0.5 text-[var(--tc-info-ink)]"
                >
                  {nivelesAgrupacion(informe.agruparPor).length > 1 && (
                    <span className="text-[var(--tc-info-ink)]/50 font-bold tabular-nums">{i + 1}.</span>
                  )}
                  <span className="font-medium">{CAMPO_MAP.get(k)?.label ?? k}</span>
                  <button
                    onClick={() => removeNivelAgrupacion(k)}
                    title="Quitar este agrupamiento"
                    className="p-0.5 rounded-full text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Campos ocultos — chip por cada uno; la X devuelve la columna a visible
              en su posición original (coherente con la X de los filtros). */}
          {camposOcultos.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-[var(--tc-ink-soft)] uppercase tracking-wide flex items-center gap-1">
                <EyeOff className="w-3 h-3" /> Ocultos
              </span>
              {camposOcultos.map(k => {
                const label = CAMPO_MAP.get(k)?.label ?? k;
                return (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-full pl-2 pr-0.5 py-0.5 text-[var(--tc-ink-soft)]"
                  >
                    <span>{label}</span>
                    <button
                      onClick={() => mostrarCampo(k)}
                      title={`Volver a mostrar "${label}" en su sitio`}
                      className="p-0.5 rounded-full text-[var(--tc-ink-mute)] hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Tabla de resultados ───────────────────────────────────────────── */}
      <div className="flex-1 bg-[var(--tc-surface)] rounded-b-2xl border-x border-b border-[var(--tc-border)] shadow-sm overflow-hidden flex flex-col">
        <div className="flex-1 overflow-auto">

          {isLoading ? (
            <div className="h-full flex items-center justify-center text-[var(--tc-ink-mute)] text-sm">
              Cargando datos…
            </div>
          ) : camposVisibles.length === 0 ? (
            /* Estado vacío: sin columnas */
            <div className="h-full flex flex-col items-center justify-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-[var(--tc-warn-bg)] border border-[var(--tc-warn-border)] flex items-center justify-center mb-1">
                <FileText className="w-6 h-6 text-[var(--tc-warn-ink)]" />
              </div>
              <p className="text-sm font-medium text-[var(--tc-ink-soft)]">Añade campos para construir el informe</p>
              <p className="text-xs text-[var(--tc-ink-mute)]">Selecciona un informe predefinido o configura los campos manualmente</p>
              {camposDisponibles.length > 0 && (
                <div className="relative mt-1">
                  <button
                    ref={addFieldBtnRef}
                    onClick={() => setShowAddField(v => !v)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--tc-warn-bg)] border border-[var(--tc-warn-border)] text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Añadir campo
                  </button>
                  {showAddField && (
                    <div
                      ref={addFieldDropRef}
                      className="absolute left-0 top-full mt-1 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-lg shadow-lg z-30 py-1 min-w-44 max-h-64 overflow-y-auto"
                    >
                      <MenuAnadirCampo
                        matricula={camposDispMatricula}
                        asignatura={camposDispAsignatura}
                        horario={camposDispHorario}
                        profesoradoFicha={camposDispProfFicha}
                        profesoradoCarga={camposDispProfCarga}
                        profesoradoComplementario={camposDispProfComp}
                        notasAnterior={camposDispNotas}
                        onAddCampo={addCampoInline}
                        onAddGrupo={addCamposInline}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <table className="w-full text-sm border-collapse" style={{ tableLayout: 'fixed' }}>
              <thead className="sticky top-0 z-20">
                <tr className="bg-[var(--tc-warn-bg)]/70 border-b border-[var(--tc-warn-border)]">
                  <AnimatePresence initial={false} mode="popLayout">
                    {displayColItems.map(item => {
                      if (item.type === 'placeholder') {
                        return (
                          <motion.th
                            key="__col_placeholder__"
                            layout="position"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{
                              layout: { type: 'spring', stiffness: 260, damping: 32, mass: 0.9 },
                              opacity: { duration: 0.18 },
                            }}
                            style={{ width: colDrag!.width, padding: 0, verticalAlign: 'middle' }}
                          >
                            <div
                              className="mx-1 my-1 rounded border-2 border-dashed border-[var(--tc-warn-border)] bg-[var(--tc-warn-bg)]/80"
                              style={{ height: (colDrag!.height ?? 40) - 8 }}
                            />
                          </motion.th>
                        );
                      }

                      const c = item.campo;
                      const isDragging = colDrag?.colIdx === item.originalIdx;
                      const ordenEntry = informe.orden.find(o => o.campo === c.key);
                      const ordenIdx   = informe.orden.indexOf(ordenEntry!);
                      const nFiltrosCol = filtrosActivos.filter(f => f.campo === c.key).length;
                      const popoverAbierto = filterPopoverCampo === c.key;
                      const anchoCol = getAnchoColumna(c.key);
                      const colapsado = anchoCol !== undefined && anchoCol < UMBRAL_COLAPSO_COL;
                      const colMenuAbierto = colMenuCampo === c.key;

                      // Popover de filtro (anclado al <th>, sirve para modo normal y colapsado)
                      const filterPopoverJSX = popoverAbierto ? (
                        <div
                          ref={filterPopoverRef}
                          onMouseDown={e => e.stopPropagation()}
                          className="absolute left-0 top-full mt-1 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-lg shadow-xl z-40 p-2.5 w-60 normal-case"
                        >
                          {renderFiltroPopoverBody(c.key, () => setFilterPopoverCampo(null))}
                        </div>
                      ) : null;

                      return (
                        <motion.th
                          key={c.key}
                          layout="position"
                          transition={{ type: 'spring', stiffness: 260, damping: 32, mass: 0.9 }}
                          ref={el => {
                            if (el) thRefsMap.current.set(c.key, el as HTMLTableCellElement);
                            else thRefsMap.current.delete(c.key);
                          }}
                          style={{
                            position: 'relative',
                            width: getAnchoColumna(c.key),
                            ...estiloSeparadorCabecera(item.originalIdx === 0),
                          }}
                          className={
                            'group px-2 py-0 text-left select-none transition-opacity duration-150 ' +
                            (isDragging ? 'opacity-0 ' : 'opacity-100 ')
                          }
                        >
                          <div
                            className="flex items-center gap-0.5 py-2 cursor-grab"
                            onMouseDown={e => handleColumnMouseDown(e, item.originalIdx)}
                          >
                            {/* Grip — siempre visible */}
                            <span
                              className="text-[var(--tc-warn-ink)] hover:text-[var(--tc-warn-ink)] transition-colors shrink-0 opacity-60 hover:opacity-100 pr-0.5"
                              title="Arrastrar para reordenar"
                            >
                              <GripVertical className="w-3 h-3" />
                            </span>

                            {/* Etiqueta — se trunca; clic ordena */}
                            <button
                              onClick={() => handleClickSort(c.key)}
                              className="text-xs font-semibold text-[var(--tc-warn-ink)] uppercase tracking-wide hover:text-[var(--tc-warn-ink)] transition-colors min-w-0 shrink overflow-hidden text-left"
                              title={
                                ordenEntry
                                  ? ordenEntry.direccion === 'asc'
                                    ? 'Orden ascendente — clic para descendente'
                                    : 'Orden descendente — clic para quitar orden'
                                  : 'Sin orden — clic para ordenar'
                              }
                            >
                              <span className="truncate block">{c.label}</span>
                            </button>

                            {!colapsado ? (
                              <>
                                {/* Icono de orden — derecha, siempre visible si hay orden, hover si no */}
                                {ordenEntry ? (
                                  <button
                                    onClick={() => handleClickSort(c.key)}
                                    onMouseDown={e => e.stopPropagation()}
                                    className="flex items-center gap-0.5 shrink-0 text-[var(--tc-warn-ink)] hover:text-[var(--tc-warn-ink)] transition-colors"
                                    title={ordenEntry.direccion === 'asc' ? 'Ascendente — clic para descendente' : 'Descendente — clic para quitar orden'}
                                  >
                                    {ordenEntry.direccion === 'asc'
                                      ? <ChevronUp className="w-3.5 h-3.5" />
                                      : <ChevronDown className="w-3.5 h-3.5" />
                                    }
                                    {informe.orden.length > 1 && (
                                      <span className="text-[11px] font-bold text-[var(--tc-warn-ink)]/50 leading-none">{ordenIdx + 1}</span>
                                    )}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleClickSort(c.key)}
                                    onMouseDown={e => e.stopPropagation()}
                                    className="shrink-0 p-0.5 rounded text-[var(--tc-ink-mute)] opacity-50 hover:opacity-100 hover:text-[var(--tc-warn-ink)] transition-opacity"
                                    title="Sin orden — clic para ordenar"
                                  >
                                    <ChevronsUpDown className="w-3 h-3" />
                                  </button>
                                )}

                                {/* Ojo — ocultar columna */}
                                <button
                                  onClick={() => ocultarCampo(c.key)}
                                  onMouseDown={e => e.stopPropagation()}
                                  className="shrink-0 p-0.5 rounded text-[var(--tc-ink-mute)] opacity-50 hover:opacity-100 hover:text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)] transition-opacity cursor-pointer"
                                  title="Ocultar columna"
                                >
                                  <EyeOff className="w-3 h-3" />
                                </button>

                                {/* Embudo de filtro */}
                                <button
                                  data-filter-funnel
                                  onMouseDown={e => e.stopPropagation()}
                                  onClick={() => {
                                    setFilterPopoverCampo(popoverAbierto ? null : c.key);
                                  }}
                                  title={nFiltrosCol > 0 ? `${nFiltrosCol} filtro(s) en esta columna` : 'Filtrar esta columna'}
                                  className={
                                    'shrink-0 ml-0.5 p-0.5 rounded transition-colors cursor-pointer relative ' +
                                    (nFiltrosCol > 0
                                      ? 'text-[var(--tc-warn-ink)] bg-[var(--tc-warn-bg)] hover:bg-[var(--tc-warn-bg)]'
                                      : 'text-[var(--tc-ink-mute)] opacity-50 hover:opacity-100 hover:text-[var(--tc-warn-ink)]')
                                  }
                                >
                                  <Filter className="w-3 h-3" />
                                  {nFiltrosCol > 1 && (
                                    <span className="absolute -top-1 -right-1 bg-amber-600 text-white text-[8px] leading-none rounded-full w-3 h-3 flex items-center justify-center font-bold">
                                      {nFiltrosCol}
                                    </span>
                                  )}
                                </button>

                                {/* Autoajustar ancho al contenido */}
                                <button
                                  onClick={() => handleAutoAjustarColumna(c.key)}
                                  onMouseDown={e => e.stopPropagation()}
                                  className="ml-0.5 p-0.5 rounded text-[var(--tc-ink-mute)] opacity-50 hover:opacity-100 hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] transition-colors cursor-pointer shrink-0"
                                  title="Autoajustar ancho al contenido más ancho"
                                >
                                  <ArrowLeftRight className="w-3 h-3" />
                                </button>

                                {/* X — eliminar columna */}
                                <button
                                  onClick={() => removeCampo(c.key)}
                                  onMouseDown={e => e.stopPropagation()}
                                  className="ml-0.5 p-0.5 rounded text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors cursor-pointer shrink-0"
                                  title="Eliminar columna"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </>
                            ) : (
                              /* Columna estrecha: las acciones se pliegan en un menú de tres puntos */
                              <div className="relative shrink-0 ml-auto">
                                <button
                                  data-col-menu-btn
                                  onMouseDown={e => e.stopPropagation()}
                                  onClick={() => setColMenuCampo(colMenuAbierto ? null : c.key)}
                                  title="Acciones de columna"
                                  className={
                                    'relative p-0.5 rounded transition-colors cursor-pointer ' +
                                    (colMenuAbierto ? 'bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)]' : 'text-[var(--tc-ink-soft)] hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)]')
                                  }
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                  {(ordenEntry || nFiltrosCol > 0) && (
                                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  )}
                                </button>

                                {colMenuAbierto && (
                                  <div
                                    ref={colMenuRef}
                                    onMouseDown={e => e.stopPropagation()}
                                    className="absolute right-0 top-full mt-1 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-lg shadow-xl z-40 py-1 min-w-[190px] normal-case"
                                  >
                                    <button
                                      onClick={() => { fijarOrdenCampo(c.key, 'asc'); setColMenuCampo(null); }}
                                      className={
                                        'w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ' +
                                        (ordenEntry?.direccion === 'asc' ? 'bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)]' : 'text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)]')
                                      }
                                    >
                                      <ChevronUp className="w-4 h-4 shrink-0 text-[var(--tc-warn-ink)]" />
                                      <span>Orden ascendente</span>
                                    </button>
                                    <button
                                      onClick={() => { fijarOrdenCampo(c.key, 'desc'); setColMenuCampo(null); }}
                                      className={
                                        'w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ' +
                                        (ordenEntry?.direccion === 'desc' ? 'bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)]' : 'text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)]')
                                      }
                                    >
                                      <ChevronDown className="w-4 h-4 shrink-0 text-[var(--tc-warn-ink)]" />
                                      <span>Orden descendente</span>
                                    </button>
                                    {ordenEntry && (
                                      <button
                                        onClick={() => { quitarOrden(c.key); setColMenuCampo(null); }}
                                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                                      >
                                        <ChevronsUpDown className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                                        <span>Quitar orden</span>
                                      </button>
                                    )}

                                    <div className="h-px bg-[var(--tc-bg-panel)] my-1" />

                                    <button
                                      onClick={() => {
                                        setColMenuCampo(null);
                                        setFilterPopoverCampo(c.key);
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                                    >
                                      <Filter className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                                      <span>Filtrar{nFiltrosCol > 0 ? ` (${nFiltrosCol})` : '…'}</span>
                                    </button>
                                    <button
                                      onClick={() => { handleAutoAjustarColumna(c.key); setColMenuCampo(null); }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                                    >
                                      <ArrowLeftRight className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                                      <span>Autoajustar ancho</span>
                                    </button>
                                    <button
                                      onClick={() => { ocultarCampo(c.key); setColMenuCampo(null); }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                                    >
                                      <EyeOff className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                                      <span>Ocultar columna</span>
                                    </button>

                                    <div className="h-px bg-[var(--tc-bg-panel)] my-1" />

                                    <button
                                      onClick={() => { removeCampo(c.key); setColMenuCampo(null); }}
                                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                                    >
                                      <X className="w-4 h-4 shrink-0 text-[var(--tc-danger-ink)]" />
                                      <span>Eliminar columna</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {filterPopoverJSX}

                          {/* Resize handle = línea separadora (siempre visible).
                              Doble ancho + rojizo cuando oculta columna(s) a su derecha. */}
                          {(() => {
                            const ocultaTras = hayOcultasTras(c.key);
                            const activo = resizing?.key === c.key;
                            return (
                              <div
                                onMouseDown={e => handleColumnResizeStart(e, c.key)}
                                onDoubleClick={() => handleAutoAjustarColumna(c.key)}
                                className={
                                  'absolute top-0 bottom-0 cursor-col-resize transition-colors ' +
                                  (ocultaTras
                                    ? (activo ? 'bg-red-600' : 'bg-red-500/80 hover:bg-red-600')
                                    : (activo ? 'bg-amber-600' : 'bg-amber-500/70 hover:bg-amber-500'))
                                }
                                style={{
                                  width: ocultaTras ? 6 : 4,
                                  right: ocultaTras ? -3 : -2,
                                }}
                                title={ocultaTras
                                  ? 'Hay columna(s) oculta(s) aquí — arrastrar para cambiar el ancho'
                                  : 'Doble clic para auto-ajustar · Arrastrar para cambiar el ancho'}
                              />
                            );
                          })()}
                        </motion.th>
                      );
                    })}
                  </AnimatePresence>

                  {/* Botón añadir columna */}
                  <th className="px-2 py-2 text-left relative">
                    {camposDisponibles.length > 0 && (
                      <div className="relative inline-block">
                        <button
                          ref={addFieldBtnRef}
                          onClick={() => setShowAddField(v => !v)}
                          className={
                            'flex items-center justify-center w-6 h-6 rounded-full transition-colors ' +
                            (showAddField
                              ? 'bg-amber-600 text-white'
                              : 'bg-[var(--tc-warn-bg)] hover:bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)]')
                          }
                          title="Añadir campo"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>

                        {showAddField && (
                          <div
                            ref={addFieldDropRef}
                            className="absolute right-0 top-full mt-1 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-lg shadow-xl z-30 py-1 min-w-44 max-h-64 overflow-y-auto"
                          >
                            <MenuAnadirCampo
                              matricula={camposDispMatricula}
                              asignatura={camposDispAsignatura}
                              horario={camposDispHorario}
                              profesoradoFicha={camposDispProfFicha}
                              profesoradoCarga={camposDispProfCarga}
                              profesoradoComplementario={camposDispProfComp}
                              notasAnterior={camposDispNotas}
                              onAddCampo={addCampoInline}
                              onAddGrupo={addCamposInline}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </th>
                </tr>
              </thead>

              <tbody>
                {resultados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={camposEnTabla.length + 1}
                      className="text-center text-[var(--tc-ink-mute)] text-sm py-16"
                    >
                      {esModoNotas && allRows.length === 0
                        ? `No hay notas del curso ${textoCursoAnterior} cargadas. Cárgalas desde el engranaje → «Notas del curso ${textoCursoAnterior}».`
                        : 'No hay registros con los filtros aplicados'}
                    </td>
                  </tr>
                ) : (() => {
                  const niveles = nivelesAgrupacion(informe.agruparPor)
                    .map(k => CAMPO_MAP.get(k))
                    .filter(Boolean) as CampoMeta[];
                  const lastVals: (string | null)[] = niveles.map(() => null);
                  let groupRowIdx = 0;
                  // Color de la cabecera según la profundidad del nivel.
                  const nivelClase = (lvl: number) =>
                    lvl === 0 ? 'bg-[#1a1560] text-white'
                    : lvl === 1 ? 'bg-[#3525cd] text-white'
                    : 'bg-indigo-100 text-[var(--tc-info-ink)]';
                  const nivelLabelClase = (lvl: number) =>
                    lvl === 0 ? 'text-[13px] font-bold' : 'text-[12px] font-bold';
                  const filasTabla = resultados.flatMap((s, i) => {
                    const rows: React.ReactNode[] = [];
                    if (niveles.length > 0) {
                      // Primer nivel cuyo valor cambia respecto a la fila anterior.
                      let cambioDesde = -1;
                      for (let lvl = 0; lvl < niveles.length; lvl++) {
                        if (formatCelda(s, niveles[lvl]) !== lastVals[lvl]) { cambioDesde = lvl; break; }
                      }
                      if (cambioDesde !== -1) {
                        if (anexoDelphos && cambioDesde === 0 && lastVals[0] !== null) {
                          rows.push(filaComplementario(lastVals[0], `comp-${i}`));
                        }
                        groupRowIdx = 0;
                        for (let lvl = cambioDesde; lvl < niveles.length; lvl++) {
                          const val = formatCelda(s, niveles[lvl]);
                          // Recuento de filas que coinciden en los niveles 0..lvl.
                          const count = resultados.filter(r =>
                            niveles.slice(0, lvl + 1).every(m => formatCelda(r, m) === formatCelda(s, m)),
                          ).length;
                          lastVals[lvl] = val;
                          rows.push(
                            <tr key={`group-${lvl}-${i}`} className={nivelClase(lvl) + ' select-none'}>
                              <td
                                colSpan={camposEnTabla.length + 1}
                                className="py-2"
                                style={{ paddingLeft: 16 + lvl * 20, paddingRight: 16 }}
                              >
                                <span className={nivelLabelClase(lvl) + ' tracking-wide uppercase'}>
                                  {val}
                                </span>
                                <span className="ml-3 text-[12px] font-normal normal-case tracking-normal opacity-60">
                                  {count} registro{count !== 1 ? 's' : ''}
                                </span>
                              </td>
                            </tr>
                          );
                        }
                      }
                    }
                    const parity = niveles.length > 0 ? groupRowIdx++ : i;
                    // Matrícula local de la fila (si la hay): fuente para editar en
                    // línea y para el botón del lápiz.
                    const filaMatricula =
                      s._localId && !s.esTemporal
                        ? matriculas.find(mm => mm.localId === s._localId)
                        : undefined;
                    // ¿Se puede editar esta fila en línea ahora mismo?
                    const filaEditable = modoEdicion && !isSoloLectura && !!filaMatricula;
                    rows.push(
                      <tr
                        key={s.rowId}
                        className={
                          'border-b border-[var(--tc-border-soft)] hover:bg-[var(--tc-warn-bg)]/30 transition-colors ' +
                          (parity % 2 === 0 ? 'bg-[var(--tc-surface)]' : 'bg-[var(--tc-bg)]/40')
                        }
                      >
                        {camposEnTabla.map((c, ci) => {
                          const val     = formatCelda(s, c);
                          const isTrue  = c.tipo === 'booleano' && val === 'Sí';
                          const isFalse = c.tipo === 'booleano' && val === 'No';
                          const cfgEdicion = CAMPOS_EDITABLES[c.key];
                          const editable = filaEditable && !!cfgEdicion && filaMatricula;
                          return (
                            <td
                              key={c.key}
                              style={estiloSeparadorCuerpo(c.key, ci === 0)}
                              className={
                                'px-3 py-2 text-sm ' +
                                (editable ? 'text-[var(--tc-ink)]' :
                                 isTrue  ? 'text-[var(--tc-success-ink)] font-medium' :
                                 isFalse ? 'text-rose-600'                 :
                                           'text-[var(--tc-ink)]')
                              }
                            >
                              {editable ? (
                                <CeldaEditableInforme
                                  campoKey={c.key}
                                  cfg={cfgEdicion!}
                                  matricula={filaMatricula!}
                                  onGuardar={handleGuardarCampoInline}
                                />
                              ) : (
                                val
                              )}
                            </td>
                          );
                        })}
                        <td className="px-1.5 text-center">
                          {filaMatricula && (
                            <button
                              onClick={() => !isSoloLectura && setEditando(filaMatricula)}
                              disabled={isSoloLectura}
                              title={isSoloLectura
                                ? 'No disponible en modo Solo Lectura'
                                : 'Editar en Local (quedará pendiente de subir)'}
                              className="p-1 rounded text-[var(--tc-ink-mute)] hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[var(--tc-ink-mute)] transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                    return rows;
                  });
                  if (anexoDelphos && lastVals[0] !== null) {
                    filasTabla.push(filaComplementario(lastVals[0], 'comp-ultimo'));
                  }
                  // Profesores sin clases pero con horario complementario.
                  for (const nombre of anexoDelphos?.sinClases ?? []) {
                    filasTabla.push(
                      <tr key={`sin-clases-${nombre}`} className={nivelClase(0) + ' select-none'}>
                        <td colSpan={camposEnTabla.length + 1} className="py-2 px-4">
                          <span className={nivelLabelClase(0) + ' tracking-wide uppercase'}>{nombre}</span>
                          <span className="ml-3 text-[12px] font-normal opacity-60">sin clases</span>
                        </td>
                      </tr>,
                      filaComplementario(nombre, `comp-sin-${nombre}`),
                    );
                  }
                  return filasTabla;
                })()}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Ghost flotante que sigue al cursor durante el arrastre */}
      {colDrag && (
        <div
          className="fixed z-[9999] pointer-events-none select-none"
          style={{
            left: ghostPos.x - colDrag.offsetX,
            top: ghostPos.y - colDrag.offsetY,
            width: colDrag.width,
          }}
        >
          <div className="flex items-center gap-1 px-2 py-2 bg-white shadow-xl rounded-lg border border-[var(--tc-warn-border)]/40 ring-1 ring-[var(--tc-warn-border)] opacity-90">
            <GripVertical className="w-3 h-3 text-[var(--tc-ink-mute)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--tc-warn-ink)] uppercase tracking-wide truncate">
              {camposEnTabla[colDrag.colIdx]?.label}
            </span>
          </div>
        </div>
      )}

      {showBecas && (
        <CertificadosBecasModal curso={curso} onCerrar={() => setShowBecas(false)} />
      )}

      {/* ── Modal: edición directa de una matrícula local ──────────────────── */}
      {editando && !isSoloLectura && (
        <LocalEditModal
          matricula={editando}
          isSaving={isSaving}
          onClose={() => setEditando(null)}
          onSave={(changes) => void handleGuardarEdicion(changes)}
        />
      )}

      {/* ── Modal Configuración Excel Horarios ─────────────────────────────── */}
      <AnimatePresence>
        {showHorariosConfig && (
          <motion.div
            key="horarios-config-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => !horariosGenerando && setShowHorariosConfig(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--tc-surface)] rounded-2xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--tc-border-soft)] shrink-0 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileSpreadsheet className={"w-5 h-5 shrink-0 " + (hModoFusion ? "text-orange-500" : "text-[var(--tc-success-ink)]")} />
                  <h3 className="text-sm font-bold text-[var(--tc-ink)]">
                    {hModoFusion ? 'Fusión Actualización Nuevo Alumnado' : 'Generar Excel de Horarios'}
                  </h3>
                </div>
                <button
                  onClick={() => setShowHorariosConfig(false)}
                  disabled={horariosGenerando}
                  className="p-1.5 rounded-lg hover:bg-[var(--tc-bg-panel)] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)] disabled:opacity-40 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="px-5 py-4 space-y-5">
                {/* Banner: formato guardado para este curso */}
                {formatoHorarios && (
                  <div className="rounded-lg border border-[var(--tc-success-border)] bg-[var(--tc-success-bg)] px-3 py-2 flex items-start gap-2">
                    <span className="text-[var(--tc-success-ink)] shrink-0 mt-0.5">✓</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[var(--tc-success-ink)]">
                        Formato registrado{formatoHorarios.presetNombre ? `: «${formatoHorarios.presetNombre}»` : ''}
                      </p>
                      <p className="text-[12px] text-[var(--tc-success-ink)] mt-0.5">
                        El informe actual debe coincidir exactamente con este formato ({formatoHorarios.camposVisibles.length} columnas).
                      </p>
                    </div>
                    <button
                      onClick={handleBorrarFormatoGuardado}
                      title="Borrar formato guardado para este curso"
                      className="shrink-0 text-[11px] text-[var(--tc-success-ink)] hover:text-[var(--tc-danger-ink)] underline ml-1"
                    >
                      Cambiar
                    </button>
                  </div>
                )}
                {!formatoHorarios && (
                  <div className="rounded-lg border border-[var(--tc-info-border)] bg-[var(--tc-info-bg)] px-3 py-2 text-xs text-[var(--tc-info-ink)]">
                    Al generar, este informe quedará registrado como el formato de referencia para los Excel de horarios de este curso.
                  </div>
                )}
                {hModoFusion && (
                  <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-700">
                    Al pulsar «Continuar» se te pedirá el Excel de horarios YA RELLENO por los
                    profesores. Sus horarios se conservarán y los alumnos fantasma sustituidos se
                    reemplazarán por los alumnos reales.
                  </div>
                )}
                {/* Sección 1 — Columnas fijas */}
                <div>
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hCongelar}
                      onChange={e => setHCongelar(e.target.checked)}
                      className="w-4 h-4 rounded border-[var(--tc-border)] text-[var(--tc-success-ink)] focus:ring-emerald-500"
                    />
                    <span className="text-sm font-semibold text-[var(--tc-ink)]">
                      Dejar columnas fijas al desplazar
                    </span>
                  </label>
                  <p className="text-[12px] text-[var(--tc-ink-mute)] mt-1 ml-6 pl-0.5">
                    Las columnas fijas se mantienen visibles a la izquierda aunque te desplaces
                    horizontalmente por la hoja.
                  </p>
                  <div className="mt-2.5 ml-6 pl-0.5">
                    <label className="block text-[12px] font-medium text-[var(--tc-ink-soft)] mb-1">
                      Última columna que queda fija (incluida):
                    </label>
                    <select
                      value={hCongelarHasta ?? ''}
                      onChange={e => setHCongelarHasta(e.target.value || null)}
                      disabled={!hCongelar}
                      className="w-full text-sm border border-[var(--tc-border)] rounded-lg px-3 py-2 bg-[var(--tc-surface)] disabled:bg-[var(--tc-bg)] disabled:text-[var(--tc-ink-mute)] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      {camposEnTablaSinHorario.map(c => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="h-px bg-[var(--tc-bg-panel)]" />

                {/* Sección 2 — Posición de las columnas de horario */}
                <div>
                  <span className="text-sm font-semibold text-[var(--tc-ink)]">
                    Dónde insertar las columnas de horario
                  </span>
                  <p className="text-[12px] text-[var(--tc-ink-mute)] mt-1">
                    Las columnas donde los profesores rellenarán los datos de las clases
                    (Profesor, Aula, Grupo, Día, Entrada, Salida…) se insertarán en el punto que elijas.
                  </p>
                  <div className="mt-2.5">
                    <label className="block text-[12px] font-medium text-[var(--tc-ink-soft)] mb-1">
                      Insertar las columnas de horario:
                    </label>
                    <select
                      value={hInsertarTras ?? '__inicio__'}
                      onChange={e =>
                        setHInsertarTras(e.target.value === '__inicio__' ? null : e.target.value)
                      }
                      className="w-full text-sm border border-[var(--tc-border)] rounded-lg px-3 py-2 bg-[var(--tc-surface)] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                    >
                      <option value="__inicio__">Al principio (antes de todas las columnas)</option>
                      {camposEnTablaSinHorario.map(c => (
                        <option key={c.key} value={c.key}>Después de: {c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--tc-border-soft)] bg-[var(--tc-bg)]/60">
                <button
                  onClick={() => setShowHorariosConfig(false)}
                  disabled={horariosGenerando}
                  className="px-3.5 py-2 text-sm font-semibold text-[var(--tc-ink-soft)] rounded-lg hover:bg-[var(--tc-bg-panel)] disabled:opacity-40 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleGenerarHorarios}
                  disabled={horariosGenerando}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-40 transition-colors shadow-sm"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  {horariosGenerando ? 'Generando…' : hModoFusion ? 'Continuar' : 'Generar Excel'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal resumen de la Fusión Actualización Nuevo Alumnado ─────────── */}
      <AnimatePresence>
        {fusionPendiente && (
          <motion.div
            key="fusion-resumen-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => !horariosGenerando && setFusionPendiente(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--tc-surface)] rounded-2xl shadow-2xl w-full max-w-xl flex flex-col overflow-hidden max-h-[85vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--tc-border-soft)] shrink-0 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileSpreadsheet className="w-5 h-5 shrink-0 text-orange-500" />
                  <h3 className="text-sm font-bold text-[var(--tc-ink)]">Resumen de la fusión</h3>
                </div>
                <button
                  onClick={() => setFusionPendiente(null)}
                  disabled={horariosGenerando}
                  className="p-1.5 rounded-lg hover:bg-[var(--tc-bg-panel)] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)] disabled:opacity-40 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-4 space-y-4 overflow-y-auto">
                <p className="text-xs text-[var(--tc-ink-soft)]">
                  Excel cargado: <span className="font-semibold text-[var(--tc-ink)]">{fusionPendiente.fileName}</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-[var(--tc-success-border)] bg-[var(--tc-success-bg)] px-3 py-2">
                    <p className="text-lg font-bold text-[var(--tc-success-ink)] tabular-nums">{fusionPendiente.resultado.conservadas}</p>
                    <p className="text-[12px] text-[var(--tc-success-ink)]">horarios conservados tal cual</p>
                  </div>
                  <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2">
                    <p className="text-lg font-bold text-orange-700 tabular-nums">{fusionPendiente.resultado.heredadas}</p>
                    <p className="text-[12px] text-orange-700">heredados de alumnos fantasma sustituidos</p>
                  </div>
                </div>

                {fusionPendiente.resultado.sinHorario.length > 0 && (
                  <div className="rounded-lg border border-[var(--tc-warn-border)] bg-[var(--tc-warn-bg)] px-3 py-2">
                    <p className="text-xs font-semibold text-[var(--tc-warn-ink)] mb-1">
                      Asignaturas de alumnos nuevos SIN horario heredado (quedarán vacías para que los profesores las rellenen):
                    </p>
                    <ul className="text-[12px] text-[var(--tc-warn-ink)] list-disc ml-4 space-y-0.5">
                      {fusionPendiente.resultado.sinHorario.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}

                {fusionPendiente.resultado.huerfanas.length > 0 && (
                  <div className="rounded-lg border border-[var(--tc-danger-border)] bg-[var(--tc-danger-bg)] px-3 py-2">
                    <p className="text-xs font-semibold text-[var(--tc-danger-ink)] mb-1">
                      Atención: estos horarios del Excel NO encajan con ningún alumno del informe actual y se perderán:
                    </p>
                    <ul className="text-[12px] text-[var(--tc-danger-ink)] list-disc ml-4 space-y-0.5">
                      {fusionPendiente.resultado.huerfanas.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--tc-border-soft)] bg-[var(--tc-bg)]/60 shrink-0">
                <button
                  onClick={() => setFusionPendiente(null)}
                  disabled={horariosGenerando}
                  className="px-3.5 py-2 text-sm font-semibold text-[var(--tc-ink-soft)] rounded-lg hover:bg-[var(--tc-bg-panel)] disabled:opacity-40 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => void handleConfirmarFusion()}
                  disabled={horariosGenerando}
                  className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 text-white text-sm font-semibold rounded-lg hover:bg-orange-700 disabled:opacity-40 transition-colors shadow-sm"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  {horariosGenerando ? 'Generando…' : 'Generar Excel fusionado'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal: clases guardadas huérfanas (no entran en el Excel) ───────── */}
      <AnimatePresence>
        {huerfanas !== null && (
          <motion.div
            key="huerfanas-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setHuerfanas(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--tc-surface)] rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden max-h-[85vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--tc-border-soft)] shrink-0 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className={`w-5 h-5 shrink-0 ${huerfanas.length ? 'text-[var(--tc-warn-ink)]' : 'text-[var(--tc-success-ink)]'}`} />
                  <h3 className="text-sm font-bold text-[var(--tc-ink)]">
                    {huerfanas.length
                      ? `${huerfanas.length} clase${huerfanas.length === 1 ? '' : 's'} guardada${huerfanas.length === 1 ? '' : 's'} sin volcar`
                      : 'Todas las clases guardadas han entrado'}
                  </h3>
                </div>
                <button
                  onClick={() => setHuerfanas(null)}
                  className="p-1.5 rounded-lg hover:bg-[var(--tc-bg-panel)] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-5 py-4 overflow-y-auto">
                {huerfanas.length === 0 ? (
                  <p className="text-sm text-[var(--tc-ink-soft)]">
                    No hay clases guardadas con horario que se queden fuera del informe actual.
                    Todo lo guardado casa por alumno, enseñanza/curso, especialidad y asignatura.
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-[var(--tc-ink-soft)] mb-3">
                      Estas clases tienen horario guardado pero <span className="font-semibold">no han entrado en el Excel</span> porque
                      no casan con el informe actual (se comparan ignorando mayúsculas y acentos).
                      El dato <span className="font-semibold">no se ha perdido</span>: sigue en el almacén. Ajusta el alumno/asignatura
                      o los filtros del informe y vuelve a generar.
                    </p>
                    <div className="border border-[var(--tc-border)] rounded-lg overflow-hidden">
                      <table className="w-full text-[12px] border-collapse">
                        <thead>
                          <tr className="bg-[var(--tc-bg)] text-[var(--tc-ink-soft)] text-left">
                            <th className="px-2.5 py-2 font-semibold">Alumno</th>
                            <th className="px-2.5 py-2 font-semibold">Ens./Curso</th>
                            <th className="px-2.5 py-2 font-semibold">Especialidad</th>
                            <th className="px-2.5 py-2 font-semibold">Asignatura</th>
                            <th className="px-2.5 py-2 font-semibold">Horario guardado</th>
                            <th className="px-2.5 py-2 font-semibold">Motivo</th>
                          </tr>
                        </thead>
                        <tbody>
                          {huerfanas.map((h, i) => (
                            <tr key={i} className="border-t border-[var(--tc-border-soft)] text-[var(--tc-ink)] align-top">
                              <td className="px-2.5 py-1.5 font-medium">{h.nombreCompleto}</td>
                              <td className="px-2.5 py-1.5">{h.ensenanzaCurso}</td>
                              <td className="px-2.5 py-1.5">{h.especialidad}</td>
                              <td className="px-2.5 py-1.5">{h.asignatura}</td>
                              <td className="px-2.5 py-1.5 text-[var(--tc-ink-soft)]">{h.horarioResumen}</td>
                              <td className="px-2.5 py-1.5">
                                <span
                                  className={
                                    'inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold ' +
                                    (h.motivo === 'clave_no_casa'
                                      ? 'bg-orange-100 text-orange-700'
                                      : 'bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)]')
                                  }
                                >
                                  {h.motivo === 'clave_no_casa' ? 'No casa la clave' : 'No está en el informe'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--tc-border-soft)] bg-[var(--tc-bg)]/60 shrink-0">
                <button
                  onClick={() => setHuerfanas(null)}
                  className="px-4 py-2 bg-[var(--tc-primary)] text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-colors shadow-sm"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal Vista Previa PDF ─────────────────────────────────────────── */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            key="preview-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--tc-surface)] rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--tc-border-soft)] shrink-0 gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-[var(--tc-ink-soft)] w-16 shrink-0">Título:</span>
                    <input
                      type="text"
                      value={previewTitulo}
                      onChange={e => setPreviewTitulo(e.target.value)}
                      placeholder="Título del informe"
                      className="min-w-0 flex-1 text-sm font-bold text-[var(--tc-ink)] bg-transparent border border-transparent hover:border-[var(--tc-border)] focus:border-[var(--tc-warn-border)] focus:bg-[var(--tc-surface)] rounded-md px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-amber-400 transition-colors"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-[var(--tc-ink-soft)] w-16 shrink-0">Subtítulo:</span>
                    <input
                      type="text"
                      value={previewSubtitulo}
                      onChange={e => setPreviewSubtitulo(e.target.value)}
                      placeholder="Subtítulo (opcional)"
                      className="min-w-0 flex-1 text-[12px] text-[var(--tc-ink-soft)] bg-transparent border border-transparent hover:border-[var(--tc-border)] focus:border-[var(--tc-warn-border)] focus:bg-[var(--tc-surface)] rounded-md px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-amber-400 transition-colors"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Orientación */}
                  <div className="flex items-center bg-[var(--tc-bg-panel)] rounded-lg p-0.5">
                    <button
                      onClick={() => setPreviewOrientacion('portrait')}
                      className={
                        'px-2.5 py-1 text-[12px] font-semibold rounded-md transition-colors ' +
                        (previewOrientacion === 'portrait'
                          ? 'bg-[var(--tc-surface)] text-[var(--tc-primary)] shadow-sm'
                          : 'text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]')
                      }
                    >
                      Vertical
                    </button>
                    <button
                      onClick={() => setPreviewOrientacion('landscape')}
                      className={
                        'px-2.5 py-1 text-[12px] font-semibold rounded-md transition-colors ' +
                        (previewOrientacion === 'landscape'
                          ? 'bg-[var(--tc-surface)] text-[var(--tc-primary)] shadow-sm'
                          : 'text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]')
                      }
                    >
                      Horizontal
                    </button>
                  </div>

                  {/* Zoom */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPreviewZoom(z => Math.max(0.5, +(z - 0.1).toFixed(1)))}
                      className="p-1.5 rounded-lg hover:bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] transition-colors"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[12px] font-semibold text-[var(--tc-ink-soft)] w-10 text-center">
                      {Math.round(previewZoom * 100)}%
                    </span>
                    <button
                      onClick={() => setPreviewZoom(z => Math.min(2.0, +(z + 0.1).toFixed(1)))}
                      className="p-1.5 rounded-lg hover:bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] transition-colors"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="relative" ref={pdfMenuRef}>
                    <button
                      onClick={() => setShowPdfMenu(v => !v)}
                      disabled={printing}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg hover:bg-amber-700 disabled:opacity-40 transition-colors shadow-sm"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {printing ? 'Generando…' : 'PDF'}
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    {showPdfMenu && !printing && (
                      <div className="absolute right-0 top-full mt-1.5 bg-[var(--tc-surface)] border border-[var(--tc-border)] rounded-xl shadow-xl z-30 overflow-hidden min-w-[160px] py-1">
                        <button
                          onClick={handleGuardarPdfFromPreview}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                        >
                          <Save className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                          <span>Guardar</span>
                        </button>
                        <button
                          onClick={handlePrintFromPreview}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--tc-ink)] hover:bg-[var(--tc-warn-bg)] hover:text-[var(--tc-warn-ink)] transition-colors"
                        >
                          <Printer className="w-4 h-4 shrink-0 text-[var(--tc-ink-mute)]" />
                          <span>Imprimir</span>
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setShowPreview(false)}
                    className="p-1.5 rounded-lg hover:bg-[var(--tc-bg-panel)] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink-soft)] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Barra de datos de selección a mostrar en la cabecera del PDF */}
              <div className="flex items-center gap-x-4 gap-y-1.5 px-5 py-2 border-b border-[var(--tc-border-soft)] shrink-0 flex-wrap bg-[var(--tc-bg)]/70">
                <span className="text-[12px] font-semibold text-[var(--tc-ink-soft)]">Mostrar en la cabecera:</span>
                {[
                  { label: 'Filtros', checked: previewMostrarFiltros, set: setPreviewMostrarFiltros, disabled: filtrosActivos.length === 0 },
                  { label: 'Orden', checked: previewMostrarOrden, set: setPreviewMostrarOrden, disabled: informe.orden.length === 0 },
                  { label: 'Agrupación', checked: previewMostrarAgrupacion, set: setPreviewMostrarAgrupacion, disabled: nivelesAgrup.length === 0 },
                  { label: 'Fecha de creación', checked: previewMostrarFecha, set: setPreviewMostrarFecha, disabled: false },
                ].map(t => (
                  <label
                    key={t.label}
                    className={
                      'flex items-center gap-1.5 text-[12px] font-medium select-none ' +
                      (t.disabled ? 'text-[var(--tc-ink-mute)] cursor-not-allowed' : 'text-[var(--tc-ink-soft)] cursor-pointer')
                    }
                    title={t.disabled ? 'No hay datos para esta sección' : undefined}
                  >
                    <input
                      type="checkbox"
                      checked={t.checked && !t.disabled}
                      disabled={t.disabled}
                      onChange={e => t.set(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500 disabled:opacity-50"
                    />
                    {t.label}
                  </label>
                ))}

                <span className="h-4 w-px bg-[var(--tc-border)]" />

                <label className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--tc-ink-soft)] cursor-pointer select-none"
                  title="Si se desmarca, los títulos de columna solo salen al principio del documento, no al empezar cada hoja."
                >
                  <input
                    type="checkbox"
                    checked={previewRepetirCabecera}
                    onChange={e => setPreviewRepetirCabecera(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500"
                  />
                  Repetir los títulos de columna en cada hoja
                </label>

                <label className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--tc-ink-soft)] cursor-pointer select-none"
                  title="Escribe «Página X de Y» en la esquina inferior derecha de cada hoja al guardar o imprimir el PDF (no se ve en esta vista previa)."
                >
                  <input
                    type="checkbox"
                    checked={previewNumerarPaginas}
                    onChange={e => setPreviewNumerarPaginas(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500"
                  />
                  Numerar páginas
                </label>

                {/* Salto de página entre grupos: solo tiene sentido si el
                    informe está agrupado por alguna columna. */}
                {nivelesAgrup.length > 0 && (
                  <>
                    <span className="h-4 w-px bg-[var(--tc-border)]" />
                    <label
                      className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--tc-ink-soft)] select-none"
                      title="Empieza una hoja nueva cada vez que termina un grupo y empieza el siguiente. En la vista previa el corte se marca con una línea naranja."
                    >
                      Salto de página:
                      <select
                        value={previewSaltoNivel === null ? '' : String(previewSaltoNivel)}
                        onChange={e => setPreviewSaltoNivel(e.target.value === '' ? null : Number(e.target.value))}
                        className="px-1.5 py-0.5 text-[12px] rounded-md border border-[var(--tc-border)] bg-[var(--tc-surface)] text-[var(--tc-ink)] focus:ring-1 focus:ring-amber-500 focus:outline-none"
                      >
                        <option value="">Sin saltos</option>
                        {nivelesAgrup.map((k, i) => (
                          <option key={k} value={i}>
                            Al cambiar «{CAMPO_MAP.get(k)?.label ?? k}»
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}

                {anexoDelphos && (
                  <>
                    <span className="h-4 w-px bg-[var(--tc-border)]" />
                    <label className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--tc-ink-soft)] cursor-pointer select-none"
                      title="Bajo las clases de cada profesor, su horario complementario (Profesorado → Horario complementario)"
                    >
                      <input
                        type="checkbox"
                        checked={previewComplementario}
                        onChange={e => setPreviewComplementario(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500"
                      />
                      Horario complementario
                    </label>
                    <label className={
                        'flex items-center gap-1.5 text-[12px] font-medium select-none ' +
                        (previewComplementario ? 'text-[var(--tc-ink-soft)] cursor-pointer' : 'text-[var(--tc-ink-mute)] cursor-not-allowed')
                      }
                      title="Profesores que tienen horario complementario pero ninguna clase en el listado"
                    >
                      <input
                        type="checkbox"
                        checked={previewSinClases && previewComplementario}
                        disabled={!previewComplementario}
                        onChange={e => setPreviewSinClases(e.target.checked)}
                        className="w-3.5 h-3.5 rounded border-[var(--tc-border)] text-[var(--tc-warn-ink)] focus:ring-amber-500 disabled:opacity-50"
                      />
                      Profesores sin clases
                    </label>
                  </>
                )}

                <span className="ml-auto text-[12px] text-[var(--tc-ink-mute)]">
                  Arrastra la separación entre títulos para ajustar el ancho de las columnas
                </span>
                <button
                  onClick={() => setPreviewAnchos(null)}
                  disabled={!previewAnchos}
                  className="px-2 py-1 text-[12px] font-semibold rounded-md border border-[var(--tc-border)] text-[var(--tc-ink-soft)] hover:bg-[var(--tc-surface)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Vuelve a repartir el ancho automáticamente según el contenido de cada columna"
                >
                  Anchos automáticos
                </button>
                <button
                  onClick={handleGuardarConfigPdf}
                  disabled={!hayCambiosPdf}
                  className="flex items-center gap-1.5 px-2 py-1 text-[12px] font-semibold rounded-md border border-[var(--tc-warn-border)] bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Guarda en el informe el título, el subtítulo, los datos de la cabecera, la repetición de los títulos de columna, la numeración de páginas, el salto de página entre grupos y el ancho de cada columna"
                >
                  <Save className="w-3 h-3" />
                  {hayCambiosPdf ? 'Guardar configuración' : 'Configuración guardada'}
                </button>
              </div>

              {previewGuardado && (
                <div
                  className={
                    'px-5 py-1.5 text-[12px] font-medium border-b shrink-0 ' +
                    (previewGuardado.ok
                      ? 'text-[var(--tc-success-ink)] bg-[var(--tc-success-bg)] border-[var(--tc-success-border)]'
                      : 'text-[var(--tc-warn-ink)] bg-[var(--tc-warn-bg)] border-[var(--tc-warn-border)]')
                  }
                >
                  {previewGuardado.texto}
                </div>
              )}

              {/* Body */}
              <div className="flex-1 overflow-auto bg-[var(--tc-bg-panel)] p-6 flex justify-center">
                <iframe
                  title="Vista previa PDF"
                  srcDoc={previewHtml}
                  className="bg-white shadow-xl"
                  style={{
                    width: previewOrientacion === 'portrait' ? 908 : 1237,
                    height: previewOrientacion === 'portrait' ? 1237 : 908,
                    border: 'none',
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal: Formato de horarios guardado por primera vez ─────────────── */}
      <AnimatePresence>
        {modalFormatoGuardado !== null && (
          <motion.div
            key="formato-guardado-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setModalFormatoGuardado(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--tc-surface)] rounded-2xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-[var(--tc-border-soft)]">
                <div className="w-8 h-8 rounded-full bg-[var(--tc-success-bg)] flex items-center justify-center shrink-0">
                  <span className="text-[var(--tc-success-ink)] text-base">✓</span>
                </div>
                <h3 className="text-sm font-bold text-[var(--tc-ink)]">Formato de horarios registrado</h3>
              </div>
              <div className="px-5 py-4 space-y-3">
                <p className="text-sm text-[var(--tc-ink)]">
                  El informe actual ha quedado registrado como el <strong>formato de referencia</strong> para los Excel de horarios de este curso
                  {modalFormatoGuardado ? <> (preset <em>«{modalFormatoGuardado}»</em>)</> : ''}.
                </p>
                <div className="rounded-lg border border-[var(--tc-success-border)] bg-[var(--tc-success-bg)] px-3 py-2">
                  <p className="text-[12px] font-semibold text-[var(--tc-success-ink)] mb-1">Columnas registradas ({formatoHorarios?.camposVisibles.length ?? 0}):</p>
                  <p className="text-[12px] text-[var(--tc-success-ink)]">
                    {(formatoHorarios?.camposVisibles ?? []).map(k => CAMPO_MAP.get(k as CampoKey)?.label ?? k).join(' · ')}
                  </p>
                </div>
                <p className="text-xs text-[var(--tc-ink-soft)]">
                  A partir de ahora, todos los nuevos Excel de horarios de este curso deberán generarse con exactamente estas columnas y en este orden.
                  Si necesitas cambiar el formato, usa el botón «Cambiar» en el modal de generación.
                </p>
              </div>
              <div className="flex justify-end px-5 py-3.5 border-t border-[var(--tc-border-soft)] bg-[var(--tc-bg)]/60">
                <button
                  onClick={() => setModalFormatoGuardado(null)}
                  className="px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal: Informe no coincide con el formato guardado ───────────────── */}
      <AnimatePresence>
        {modalFormatoMismatch && (
          <motion.div
            key="formato-mismatch-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--tc-surface)] rounded-2xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden max-h-[85vh]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-[var(--tc-border-soft)]">
                <div className="w-8 h-8 rounded-full bg-[var(--tc-danger-bg)] flex items-center justify-center shrink-0">
                  <span className="text-[var(--tc-danger-ink)] text-base font-bold">!</span>
                </div>
                <h3 className="text-sm font-bold text-[var(--tc-ink)]">El informe no coincide con el formato de horarios</h3>
              </div>
              <div className="px-5 py-4 space-y-3 overflow-y-auto">
                <p className="text-sm text-[var(--tc-ink)]">
                  El formato registrado para los Excel de horarios de este curso
                  {modalFormatoMismatch.presetNombre ? <> (preset <em>«{modalFormatoMismatch.presetNombre}»</em>)</> : ''} exige exactamente
                  estas columnas en este orden:
                </p>
                <div className="rounded-lg border border-[var(--tc-border)] bg-[var(--tc-bg)] px-3 py-2">
                  <p className="text-[12px] text-[var(--tc-ink-soft)] font-semibold mb-1">Formato guardado ({modalFormatoMismatch.camposGuardados.length} columnas):</p>
                  <p className="text-[12px] text-[var(--tc-ink)]">
                    {modalFormatoMismatch.camposGuardados.map(k => CAMPO_MAP.get(k as CampoKey)?.label ?? k).join(' · ')}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--tc-warn-border)] bg-[var(--tc-warn-bg)] px-3 py-2">
                  <p className="text-[12px] text-[var(--tc-warn-ink)] font-semibold mb-1">Informe actual ({modalFormatoMismatch.camposActuales.length} columnas):</p>
                  <p className="text-[12px] text-[var(--tc-warn-ink)]">
                    {modalFormatoMismatch.camposActuales.map(k => CAMPO_MAP.get(k as CampoKey)?.label ?? k).join(' · ')}
                  </p>
                </div>
                {(() => {
                  const guardados = new Set(modalFormatoMismatch.camposGuardados);
                  const actuales = new Set(modalFormatoMismatch.camposActuales);
                  const faltan = modalFormatoMismatch.camposGuardados.filter(k => !actuales.has(k));
                  const sobran = modalFormatoMismatch.camposActuales.filter(k => !guardados.has(k));
                  return (faltan.length > 0 || sobran.length > 0) ? (
                    <div className="text-[12px] text-[var(--tc-ink-soft)] space-y-0.5">
                      {faltan.length > 0 && <p>Faltan en el informe actual: <span className="font-medium text-[var(--tc-danger-ink)]">{faltan.map(k => CAMPO_MAP.get(k as CampoKey)?.label ?? k).join(', ')}</span></p>}
                      {sobran.length > 0 && <p>Columnas extra en el informe actual: <span className="font-medium text-[var(--tc-warn-ink)]">{sobran.map(k => CAMPO_MAP.get(k as CampoKey)?.label ?? k).join(', ')}</span></p>}
                    </div>
                  ) : (
                    <p className="text-[12px] text-[var(--tc-ink-soft)]">Las columnas son las mismas pero en distinto orden.</p>
                  );
                })()}
                <p className="text-xs text-[var(--tc-ink-mute)]">
                  Para mantener la coherencia entre los Excel de horarios del curso, todos deben usar el mismo formato.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--tc-border-soft)] bg-[var(--tc-bg)]/60 shrink-0">
                <button
                  onClick={() => setModalFormatoMismatch(null)}
                  className="px-3.5 py-2 text-sm font-semibold text-[var(--tc-ink-soft)] rounded-lg hover:bg-[var(--tc-bg-panel)] transition-colors"
                >
                  Cancelar
                </button>
                {modalFormatoMismatch.presetId && (
                  <button
                    onClick={() => {
                      loadPredefinido(modalFormatoMismatch.presetId!);
                      setModalFormatoMismatch(null);
                    }}
                    className="px-3.5 py-2 text-sm font-semibold text-[var(--tc-primary)] border border-[var(--tc-primary)] rounded-lg hover:bg-[var(--tc-primary-tint)] transition-colors"
                  >
                    Cargar preset «{modalFormatoMismatch.presetNombre}»
                  </button>
                )}
                <button
                  onClick={() => void handleActualizarFormatoYGenerar()}
                  disabled={horariosGenerando}
                  className="px-3.5 py-2 bg-amber-600 text-white text-sm font-semibold rounded-lg hover:bg-amber-700 disabled:opacity-40 transition-colors"
                >
                  {horariosGenerando ? 'Generando…' : 'Actualizar formato y generar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
