/**
 * Listado para un profesor sustituto: el «Listado por asignaturas» versión
 * Profesorado (Horarios), solo con las clases del titular al que sustituye y
 * agrupado por Asignatura → Curso → Grupo, para que sepa qué alumnos y qué
 * clases le tocan.
 */
import type { MatriculaLocal } from "../api/types";
import type { HorariosEntry } from "../../electron/horarios-data-store";
import type { HorarioAlumno } from "../horarios/types";
import { enriquecerConLocal, indicesContactoLocal } from "./contactoAlumnadoHorario";
import { buildListadoHtml } from "./horarioListadoTemplate";
import { norm } from "./horarioExcel";
import { construirCargaDesdeStore } from "./horariosPersistencia";

/** Alumnado con solo las clases que imparte `profesor` (mismo cruce de nombre que Profesorado). */
export function alumnosDeProfesor(alumnos: HorarioAlumno[], profesor: string): HorarioAlumno[] {
  const clave = norm(profesor.trim());
  return alumnos
    .map((a) => ({ ...a, clases: a.clases.filter((c) => norm((c.profesor ?? "").trim()) === clave) }))
    .filter((a) => a.clases.length > 0);
}

export interface DatosListadoSustituto {
  entries: HorariosEntry[];
  matriculas: MatriculaLocal[];
  curso: string;
  titular: string;
  sustituto: string;
  /** Texto de la fecha de inicio, ya formateado (p. ej. «12/01/2027»). */
  desde?: string;
}

/** Resultado: HTML del listado y nº de alumnos del titular (0 = no tiene clases en el horario). */
export function htmlListadoSustituto(d: DatosListadoSustituto): { html: string; alumnos: number } {
  const carga = construirCargaDesdeStore({ curso: d.curso, entries: d.entries, snapshots: [], lastUpdated: null });
  const alumnos = alumnosDeProfesor(enriquecerConLocal(carga.alumnos, indicesContactoLocal(d.matriculas)), d.titular);
  const subtitulo =
    `Clases de ${d.titular} · Sustituto: ${d.sustituto}` + (d.desde ? ` (desde el ${d.desde})` : "");
  const html = buildListadoHtml(alumnos, `Curso ${d.curso}`, "profesores", {
    nivelesAgrupacion: ["asignatura", "curso"],
    subtitulo,
  });
  return { html, alumnos: alumnos.length };
}
