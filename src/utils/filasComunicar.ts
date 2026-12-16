/**
 * Filas de «Horarios › 3 · Comunicar › Correos»: una por matrícula de Local
 * (como la lista de la pestaña Local, para poder usar sus mismos filtros y sus
 * correos) con su horario si lo tiene, más una por cada horario cargado que no
 * casa con ninguna matrícula (para no perder a nadie al enviar horarios).
 *
 * Cada horario va a una sola matrícula: primero por nº de orden y después por
 * nombre (el propio o el del fantasma al que sustituyó); con dos instrumentos se
 * prefiere el de la misma enseñanza/curso y especialidad.
 */
import type { MatriculaLocal } from "../api/types";
import type { HorarioAlumno } from "../horarios/types";
import { nOrdenDeHorario } from "./anuladosHorarios";
import { normNombre } from "./horarioEnvio";
import type { DatosOrden } from "./filtrosLocal";

export interface FilaComunicar {
  /** Única en la lista: la clave del horario o, sin horario, `m:<localId>`. */
  id: string;
  matricula: MatriculaLocal | null;
  horario: HorarioAlumno | null;
  /** «Apellidos, Nombre». */
  nombre: string;
  ensenanzaCurso: string;
  especialidad: string;
  /** Email al que iría el horario (el del horario si lo hay; si no, el de Local). */
  email: string;
}

const nombreLocal = (apellidos?: string | null, nombre?: string | null): string => {
  const a = (apellidos ?? "").trim();
  const n = (nombre ?? "").trim();
  return a && n ? `${a}, ${n}` : a || n;
};

const mismoCursoEsp = (a: HorarioAlumno, m: MatriculaLocal) =>
  normNombre(a.ensenanzaCurso) === normNombre(m.ensenanzaCurso ?? "") &&
  normNombre(a.especialidad) === normNombre(m.especialidad ?? "");

export function construirFilasComunicar(alumnos: HorarioAlumno[], matriculas: MatriculaLocal[]): FilaComunicar[] {
  const porLocalId = new Map(matriculas.map((m) => [m.localId, m] as const));
  const libres = new Set(alumnos.map((a) => a.clave));
  const horarioDe = new Map<string, HorarioAlumno>();
  // Solo las matrículas reales y no anuladas tienen horario (el de las anuladas
  // y el de las plazas fantasma ya no llega a la lista).
  const conHorario = matriculas.filter((m) => !m.esTemporal && !m.anulacion);

  const elegir = (m: MatriculaLocal, posibles: HorarioAlumno[]) => {
    const libresPosibles = posibles.filter((a) => libres.has(a.clave));
    const h = libresPosibles.find((a) => mismoCursoEsp(a, m)) ?? libresPosibles[0];
    if (!h) return;
    horarioDe.set(m.localId, h);
    libres.delete(h.clave);
  };

  // 1) Por nº de orden.
  for (const m of conHorario) {
    if (m.nOrden === null || m.nOrden === undefined) continue;
    elegir(m, alumnos.filter((a) => nOrdenDeHorario(a) === m.nOrden));
  }
  // 2) Por nombre: el propio y, si sustituyó a un fantasma, el del fantasma.
  for (const m of conHorario) {
    if (horarioDe.has(m.localId)) continue;
    const nombres = new Set<string>();
    const propio = nombreLocal(m.apellidos, m.nombre);
    if (propio) nombres.add(normNombre(propio));
    const temporal = m.sustituyeATemporalId ? porLocalId.get(m.sustituyeATemporalId) : undefined;
    const delFantasma = temporal ? nombreLocal(temporal.apellidos, temporal.nombre) : "";
    if (delFantasma) nombres.add(normNombre(delFantasma));
    elegir(m, alumnos.filter((a) => nombres.has(normNombre(a.nombre))));
  }

  const filas: FilaComunicar[] = matriculas.map((m) => {
    const h = horarioDe.get(m.localId) ?? null;
    return {
      id: h ? h.clave : `m:${m.localId}`,
      matricula: m,
      horario: h,
      nombre: nombreLocal(m.apellidos, m.nombre) || h?.nombre || "",
      ensenanzaCurso: (m.ensenanzaCurso ?? "").trim() || h?.ensenanzaCurso || "",
      especialidad: (m.especialidad ?? "").trim() || h?.especialidad || "",
      email: ((h ? h.email : m.email) ?? "").trim(),
    };
  });
  for (const a of alumnos) {
    if (!libres.has(a.clave)) continue;
    filas.push({
      id: a.clave,
      matricula: null,
      horario: a,
      nombre: a.nombre,
      ensenanzaCurso: a.ensenanzaCurso ?? "",
      especialidad: a.especialidad ?? "",
      email: (a.email ?? "").trim(),
    });
  }
  return filas;
}

/** Datos con los que se ordena la fila (los mismos botones que en Local). */
export function datosOrdenFila(f: FilaComunicar): DatosOrden {
  const m = f.matricula;
  return {
    nOrden: m ? m.nOrden : f.horario ? nOrdenDeHorario(f.horario) : null,
    nombre: m ? `${m.apellidos} ${m.nombre}` : f.nombre.replace(",", ""),
    ensenanza: f.ensenanzaCurso,
    especialidad: f.especialidad,
  };
}
