/**
 * Filtros de las listas de alumnado de Horarios:
 *  - «2 · Revisar» (ver horarios): Todos · Nuevos · 2 especialidades · Sin email.
 *  - «3 · Comunicar › Correos» (enviar): Todos · Pendientes · Enviados · Sin email · Nuevos.
 *
 * Son filtros de una sola opción a la vez, siempre visibles y con su número, para
 * que se vea de un vistazo qué se está mirando. Las listas reciben ya solo el
 * alumnado real: las plazas fantasma nunca aparecen.
 */
import type { HorarioAlumno } from "../horarios/types";
import { normNombre } from "./horarioEnvio";

export type FiltroRevision = "todos" | "nuevos" | "dosEspecialidades" | "sinEmail";
/** «sinHorario»: matrículas de Local que no tienen horario en la carga (solo en Correos). */
export type FiltroCorreos = "todos" | "pendientes" | "enviados" | "sinEmail" | "nuevos" | "sinHorario";

export const FILTROS_REVISION: FiltroRevision[] = ["todos", "nuevos", "dosEspecialidades", "sinEmail"];
export const FILTROS_CORREOS: FiltroCorreos[] = ["todos", "pendientes", "enviados", "sinEmail", "nuevos", "sinHorario"];

/** Lo que cada filtro necesita saber de un alumno además de sus propios datos. */
export interface CriteriosFiltro {
  /** Tiene al menos un envío correcto de su horario. */
  enviado: (a: HorarioAlumno) => boolean;
  /** Matrícula real que sustituyó a un alumno fantasma. */
  esNuevo: (a: HorarioAlumno) => boolean;
  /** Nombres (normalizados) con exactamente dos especialidades en la carga. */
  dosEspecialidades: Set<string>;
}

const tieneEmail = (a: HorarioAlumno) => !!(a.email ?? "").trim();

/** Nombres (normalizados) que aparecen con exactamente dos especialidades distintas. */
export function nombresConDosEspecialidades(alumnos: HorarioAlumno[]): Set<string> {
  const porNombre = new Map<string, Set<string>>();
  for (const a of alumnos) {
    const esp = (a.especialidad ?? "").trim();
    if (!esp) continue;
    const k = normNombre(a.nombre);
    const set = porNombre.get(k) ?? new Set<string>();
    set.add(esp);
    porNombre.set(k, set);
  }
  return new Set([...porNombre].filter(([, esps]) => esps.size === 2).map(([k]) => k));
}

export function cumpleFiltroRevision(a: HorarioAlumno, filtro: FiltroRevision, c: CriteriosFiltro): boolean {
  switch (filtro) {
    case "nuevos": return c.esNuevo(a);
    case "dosEspecialidades": return c.dosEspecialidades.has(normNombre(a.nombre));
    case "sinEmail": return !tieneEmail(a);
    default: return true;
  }
}

/**
 * «Pendientes» son los que se pueden enviar ya: con email y sin ningún envío.
 * Quien no tiene email está en «Sin email», no en pendientes.
 */
export function cumpleFiltroCorreos(a: HorarioAlumno, filtro: FiltroCorreos, c: CriteriosFiltro): boolean {
  switch (filtro) {
    case "pendientes": return tieneEmail(a) && !c.enviado(a);
    case "enviados": return c.enviado(a);
    case "sinEmail": return !tieneEmail(a);
    case "nuevos": return c.esNuevo(a);
    // Un horario cargado siempre tiene horario.
    case "sinHorario": return false;
    default: return true;
  }
}

/** Busca en nombre, especialidad y enseñanza/curso (sin distinguir mayúsculas). */
export function coincideBusqueda(a: HorarioAlumno, busqueda: string): boolean {
  const q = busqueda.trim().toLowerCase();
  if (!q) return true;
  return (
    a.nombre.toLowerCase().includes(q) ||
    (a.especialidad ?? "").toLowerCase().includes(q) ||
    (a.ensenanzaCurso ?? "").toLowerCase().includes(q)
  );
}

/** Cuántos alumnos (o filas) entran en cada filtro (para el número de cada botón). */
export function contarPorFiltro<F extends string, T = HorarioAlumno>(
  alumnos: T[],
  filtros: F[],
  cumple: (a: T, f: F) => boolean,
): Record<F, number> {
  const cuenta = {} as Record<F, number>;
  for (const f of filtros) cuenta[f] = alumnos.filter((a) => cumple(a, f)).length;
  return cuenta;
}
