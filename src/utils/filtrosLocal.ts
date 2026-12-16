/**
 * Filtros y órdenes de la lista de la pestaña Local (Nombre, NºOrden,
 * Especialidad, Curso, Rep., Fantasma, Sustitución, 2Espec, Amplia., Anul.,
 * F. pago y 2.º pago). Los usan la lista de Local y «Horarios › 3 · Comunicar ›
 * Correos», para que las dos filtren y ordenen exactamente igual.
 */
import type { MatriculaLocal } from "../api/types";
import { nombresTemporalRealCoinciden } from "./temporales";
import {
  categoriaFormaPago,
  situacionSegundoPago,
  type CategoriaFormaPago,
  type PagosFraccionados,
} from "./pagosFraccionados";

export type CampoOrden = "nOrden" | "nombre" | "ensenanza" | "especialidad";
export type DirOrden = "asc" | "desc";
export type FiltroRepetidor = "all" | "repetidor" | "noRepetidor";
export type FiltroFantasma = "no" | "si" | "todo";
export type FiltroAnulacion = "all" | "anuladas" | "noAnuladas";
/** 2.º pago (pago fraccionado): «all» (desactivado) › pendientes › pagados. */
export type FiltroSegundoPago = "all" | "pendiente" | "pagado";
export type FiltroSustitucion = "all" | "pendiente" | "vinculado" | "sustituido" | "sinEstado" | "discrepancia";
export type EstadoSustitucion = "pendiente" | "vinculado" | "sustituido" | "sinEstado";

export interface FiltrosLocal {
  busqueda: string;
  ensenanza: string;
  especialidad: string;
  repetidor: FiltroRepetidor;
  fantasma: FiltroFantasma;
  sustitucion: FiltroSustitucion;
  /** Solo alumnos con el mismo nombre y dos instrumentos (dos especialidades). */
  dosEspec: boolean;
  /** Solo matrículas con ampliación (la original ampliada y la ampliación). */
  ampliacion: boolean;
  anulacion: FiltroAnulacion;
  segundoPago: FiltroSegundoPago;
  formaPago: CategoriaFormaPago | "all";
  orden: { campo: CampoOrden | null; dir: DirOrden };
}

export const FILTROS_LOCAL_INICIALES: FiltrosLocal = {
  busqueda: "",
  ensenanza: "",
  especialidad: "",
  repetidor: "all",
  fantasma: "no",
  sustitucion: "all",
  dosEspec: false,
  ampliacion: false,
  anulacion: "all",
  segundoPago: "all",
  formaPago: "all",
  orden: { campo: null, dir: "desc" },
};

/** Lo que los filtros necesitan saber del conjunto de matrículas. */
export interface ContextoFiltrosLocal {
  estadoSustitucion: Map<string, EstadoSustitucion>;
  /** localIds (fantasma y real) de parejas cuyo nombre no coincide. */
  discrepancias: Set<string>;
  /** «apellidos nombre» (minúsculas) con exactamente dos especialidades. */
  nombresDosEspec: Set<string>;
  pagos: PagosFraccionados;
}

export const claveNombreLocal = (m: Pick<MatriculaLocal, "apellidos" | "nombre">): string =>
  `${m.apellidos ?? ""} ${m.nombre ?? ""}`.trim().toLowerCase();

/**
 * Estado del ciclo de sustitución por registro (refleja la pestaña Temporales):
 *  · "pendiente"  → alumno temporal aún sin matrícula real vinculada.
 *  · "vinculado"  → matrícula real ligada a un temporal pendiente (sustitución no ejecutada).
 *  · "sustituido" → matrícula real cuyo temporal ya se sustituyó (o se eliminó tras la fusión).
 *  · "sinEstado"  → alumnado real matriculado ANTES de la fecha de corte del Asistente
 *                   (`createdon`): predatan el sistema de Alumnado Fantasma.
 * Los temporales vinculados/sustituidos no se clasifican: su estado lo representa
 * la matrícula real correspondiente.
 */
export function estadosSustitucion(data: MatriculaLocal[], fechaCorte: string | null): Map<string, EstadoSustitucion> {
  const map = new Map<string, EstadoSustitucion>();
  const fantasmaPorId = new Map<string, MatriculaLocal>();
  const realPorTemporalId = new Map<string, MatriculaLocal>();
  for (const m of data) {
    if (m.esTemporal) fantasmaPorId.set(m.localId, m);
    else if (m.sustituyeATemporalId) realPorTemporalId.set(m.sustituyeATemporalId, m);
  }
  for (const m of data) {
    if (!m.esTemporal || m.temporalEstado === "sustituido") continue;
    if (!realPorTemporalId.has(m.localId)) map.set(m.localId, "pendiente");
  }
  for (const m of data) {
    if (m.esTemporal) continue;
    if (m.sustituyeATemporalId) {
      const t = fantasmaPorId.get(m.sustituyeATemporalId);
      const sustituido = !t || t.temporalEstado === "sustituido";
      map.set(m.localId, sustituido ? "sustituido" : "vinculado");
      continue;
    }
    if (!fechaCorte) continue;
    const recibida = (m.createdon ?? "").slice(0, 10);
    if (!recibida || recibida >= fechaCorte) continue;
    map.set(m.localId, "sinEstado");
  }
  return map;
}

/** Parejas fantasma ↔ real cuyos nombres no coinciden (posible emparejamiento erróneo). */
export function discrepanciasNombre(data: MatriculaLocal[]): Set<string> {
  const set = new Set<string>();
  const fantasmaPorId = new Map<string, MatriculaLocal>();
  for (const m of data) if (m.esTemporal) fantasmaPorId.set(m.localId, m);
  for (const m of data) {
    if (m.esTemporal || !m.sustituyeATemporalId) continue;
    if (m.discrepanciaRevisada) continue; // ya revisada manualmente: no se avisa
    const t = fantasmaPorId.get(m.sustituyeATemporalId);
    if (t && !nombresTemporalRealCoinciden(t, m)) {
      set.add(m.localId);
      set.add(t.localId);
    }
  }
  return set;
}

/** Nombres del alumnado real con exactamente dos especialidades distintas. */
export function nombresConDosEspecialidadesLocal(data: MatriculaLocal[]): Set<string> {
  const especPorNombre = new Map<string, Set<string>>();
  for (const m of data) {
    if (m.esTemporal) continue;
    const esp = (m.especialidad ?? "").trim();
    if (!esp) continue;
    const k = claveNombreLocal(m);
    const set = especPorNombre.get(k) ?? new Set<string>();
    set.add(esp);
    especPorNombre.set(k, set);
  }
  return new Set([...especPorNombre].filter(([, esps]) => esps.size === 2).map(([k]) => k));
}

export function contextoFiltrosLocal(
  data: MatriculaLocal[],
  fechaCorte: string | null,
  pagos: PagosFraccionados,
): ContextoFiltrosLocal {
  return {
    estadoSustitucion: estadosSustitucion(data, fechaCorte),
    discrepancias: discrepanciasNombre(data),
    nombresDosEspec: nombresConDosEspecialidadesLocal(data),
    pagos,
  };
}

/**
 * ¿Pasa la matrícula todos los filtros? `texto` es donde se busca (por defecto
 * nombre, apellidos y DNI, como en Local).
 */
export function cumpleFiltrosLocal(
  m: MatriculaLocal,
  f: FiltrosLocal,
  ctx: ContextoFiltrosLocal,
  texto: string = `${m.nombre} ${m.apellidos} ${m.dni}`,
): boolean {
  if (f.ensenanza && m.ensenanzaCurso !== f.ensenanza) return false;
  if (f.especialidad && m.especialidad !== f.especialidad) return false;
  if (f.repetidor === "repetidor" && !m.repetidor) return false;
  if (f.repetidor === "noRepetidor" && m.repetidor) return false;
  if (f.fantasma === "no" && m.esTemporal) return false;
  if (f.fantasma === "si" && !m.esTemporal) return false;
  if (f.anulacion === "anuladas" && !m.anulacion) return false;
  if (f.anulacion === "noAnuladas" && m.anulacion) return false;
  if (f.sustitucion === "discrepancia") {
    if (!ctx.discrepancias.has(m.localId)) return false;
  } else if (f.sustitucion !== "all") {
    if ((ctx.estadoSustitucion.get(m.localId) ?? null) !== f.sustitucion) return false;
  }
  if (f.dosEspec && !ctx.nombresDosEspec.has(claveNombreLocal(m))) return false;
  if (f.ampliacion && !m.ampliacion && !m.ampliada) return false;
  if (f.segundoPago !== "all" && situacionSegundoPago(m, ctx.pagos) !== f.segundoPago) return false;
  if (f.formaPago !== "all" && categoriaFormaPago(m.formaPago) !== f.formaPago) return false;
  const needle = f.busqueda.trim().toLowerCase();
  if (needle && !texto.toLowerCase().includes(needle)) return false;
  return true;
}

/**
 * Para una fila que no está en Local (p. ej. un horario sin matrícula): solo la
 * afectan la búsqueda, el curso y la especialidad; cualquier filtro que mire
 * datos de la matrícula la deja fuera.
 */
export function cumpleFiltrosSinMatricula(
  d: { texto: string; ensenanzaCurso: string; especialidad: string },
  f: FiltrosLocal,
): boolean {
  if (f.ensenanza && d.ensenanzaCurso !== f.ensenanza) return false;
  if (f.especialidad && d.especialidad !== f.especialidad) return false;
  if (
    f.repetidor !== "all" ||
    f.fantasma === "si" ||
    f.sustitucion !== "all" ||
    f.dosEspec ||
    f.ampliacion ||
    f.anulacion === "anuladas" ||
    f.segundoPago !== "all" ||
    f.formaPago !== "all"
  )
    return false;
  const needle = f.busqueda.trim().toLowerCase();
  return !needle || d.texto.toLowerCase().includes(needle);
}

/** Datos con los que se ordena una fila. */
export interface DatosOrden {
  nOrden: number | null | undefined;
  /** «Apellidos Nombre». */
  nombre: string;
  ensenanza: string;
  especialidad: string;
}

export const datosOrdenMatricula = (m: MatriculaLocal): DatosOrden => ({
  nOrden: m.nOrden,
  nombre: `${m.apellidos} ${m.nombre}`,
  ensenanza: m.ensenanzaCurso ?? "",
  especialidad: m.especialidad ?? "",
});

/** Sin orden elegido: por nº de orden, de mayor a menor (como Local). */
export function compararOrden(a: DatosOrden, b: DatosOrden, orden: FiltrosLocal["orden"]): number {
  const sign = orden.dir === "asc" ? 1 : -1;
  switch (orden.campo ?? "nOrden") {
    case "nombre":
      return sign * a.nombre.localeCompare(b.nombre);
    case "ensenanza":
      return sign * a.ensenanza.localeCompare(b.ensenanza);
    case "especialidad":
      return sign * a.especialidad.localeCompare(b.especialidad);
    default:
      return sign * ((a.nOrden ?? Infinity) - (b.nOrden ?? Infinity));
  }
}

/** Clic en un botón de orden: ascendente › descendente › sin orden. */
export function siguienteOrden(prev: FiltrosLocal["orden"], campo: CampoOrden): FiltrosLocal["orden"] {
  if (prev.campo !== campo) return { campo, dir: "asc" };
  if (prev.dir === "asc") return { campo, dir: "desc" };
  return { campo: null, dir: "desc" };
}

const CICLO_REPETIDOR: FiltroRepetidor[] = ["all", "repetidor", "noRepetidor"];
const CICLO_FANTASMA: FiltroFantasma[] = ["no", "si", "todo"];
const CICLO_ANULACION: FiltroAnulacion[] = ["all", "anuladas", "noAnuladas"];
const CICLO_SEGUNDO_PAGO: FiltroSegundoPago[] = ["all", "pendiente", "pagado"];
const CICLO_SUSTITUCION: FiltroSustitucion[] = ["all", "pendiente", "vinculado", "sustituido", "sinEstado", "discrepancia"];
/** Forma de pago: cada clic pasa a la siguiente y vuelve a «todas». */
export const CICLO_FORMA_PAGO: (CategoriaFormaPago | "all")[] = ["all", "unico", "solicitaBeca", "becado", "fraccionado"];

const siguiente = <T>(ciclo: T[], v: T): T => ciclo[(ciclo.indexOf(v) + 1) % ciclo.length];

export const CICLOS = {
  repetidor: (v: FiltroRepetidor) => siguiente(CICLO_REPETIDOR, v),
  fantasma: (v: FiltroFantasma) => siguiente(CICLO_FANTASMA, v),
  anulacion: (v: FiltroAnulacion) => siguiente(CICLO_ANULACION, v),
  segundoPago: (v: FiltroSegundoPago) => siguiente(CICLO_SEGUNDO_PAGO, v),
  sustitucion: (v: FiltroSustitucion) => siguiente(CICLO_SUSTITUCION, v),
  formaPago: (v: CategoriaFormaPago | "all") => siguiente(CICLO_FORMA_PAGO, v),
};
