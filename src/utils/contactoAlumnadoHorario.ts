/**
 * Completa la carga de horarios con los datos del alumno que guarda Local
 * (nombre, email, teléfono, enseñanza/curso y especialidad) y quita el
 * alumnado ANULADO. La usan el módulo Horarios y el listado del sustituto en
 * Profesorado, para que los dos muestren exactamente los mismos datos.
 */
import type { MatriculaLocal } from "../api/types";
import type { HorarioAlumno } from "../horarios/types";
import { esHorarioAnulado, indiceAnulados, nOrdenDeHorario, type IndiceAnulados } from "./anuladosHorarios";
import { normNombre } from "./horarioEnvio";

/** Datos del alumno tomados de Local. `nombre` vacío = no sobrescribir el nombre mostrado. */
interface DatosLocal {
  nombre: string;
  email: string;
  telefono: string;
  /**
   * Todas las (enseñanza/curso, especialidad) de las matrículas reales de
   * este alumno. Un alumno con dos instrumentos tiene dos matrículas, y cada
   * horario debe tomar el curso/especialidad de la SUYA, no de la última leída.
   */
  matriculas: Array<{ ensenanzaCurso: string; especialidad: string }>;
}

interface DatosLocalId {
  nombre: string;
  email: string;
  telefono: string;
  ensenanzaCurso: string;
  especialidad: string;
}

export interface IndicesContactoLocal {
  porNombre: Map<string, DatosLocal>;
  porNOrden: Map<number, DatosLocalId>;
  anulados: IndiceAnulados;
}

const nombreDisplay = (apellidos?: string | null, nombre?: string | null): string => {
  const a = (apellidos ?? "").trim();
  const n = (nombre ?? "").trim();
  return a && n ? `${a}, ${n}` : a || n;
};

const claveNombre = (apellidos?: string | null, nombre?: string | null): string | null => {
  const nombreCompleto = nombreDisplay(apellidos, nombre);
  return nombreCompleto ? normNombre(nombreCompleto) : null;
};

/**
 * Índices de contacto a partir de las matrículas locales.
 *
 * - Por nombre ("apellidos, nombre" normalizado). Solo las matrículas REALES
 *   aportan datos: nunca se envía correo a un alumno fantasma (temporal, con
 *   sufijo `_Temp`). Cuando una real sustituyó a un fantasma, su contacto
 *   responde también al nombre del fantasma, porque el horario puede seguir
 *   cargado con ese nombre.
 * - Por nº de orden (nOrden) de las matrículas reales: cruza el horario con
 *   Local por ID, de modo que una errata en el apellido no deje al alumno sin email.
 */
export function indicesContactoLocal(matriculas: MatriculaLocal[]): IndicesContactoLocal {
  const porNombre = new Map<string, DatosLocal>();

  // 1) Solo las matrículas reales aportan datos de alumno, bajo su propio nombre.
  const porLocalId = new Map<string, MatriculaLocal>();
  for (const m of matriculas) {
    porLocalId.set(m.localId, m);
    if (m.esTemporal) continue;
    const clave = claveNombre(m.apellidos, m.nombre);
    if (!clave) continue;
    const matricula = {
      ensenanzaCurso: (m.ensenanzaCurso ?? "").trim(),
      especialidad: (m.especialidad ?? "").trim(),
    };
    const previo = porNombre.get(clave);
    if (previo) {
      // Mismo alumno, otra matrícula (p. ej. un segundo instrumento): se
      // acumula su curso/especialidad sin pisar los de la primera.
      previo.matriculas.push(matricula);
    } else {
      porNombre.set(clave, {
        nombre: nombreDisplay(m.apellidos, m.nombre),
        email: (m.email ?? "").toLowerCase().trim(),
        telefono: (m.telefono ?? "").trim(),
        matriculas: [matricula],
      });
    }
  }

  // 2) Si una real sustituyó a un fantasma, su contacto responde también al
  //    nombre (_Temp) del fantasma. No pisa una entrada real ya existente.
  //    Aquí NO se sobrescribe el nombre (queda vacío) para no alterar la
  //    detección de fantasmas/nuevos, que se basa en el nombre mostrado.
  for (const m of matriculas) {
    if (m.esTemporal || !m.sustituyeATemporalId) continue;
    const temporal = porLocalId.get(m.sustituyeATemporalId);
    if (!temporal) continue;
    const claveTemp = claveNombre(temporal.apellidos, temporal.nombre);
    if (claveTemp && !porNombre.has(claveTemp)) {
      porNombre.set(claveTemp, {
        nombre: "",
        email: (m.email ?? "").toLowerCase().trim(),
        telefono: (m.telefono ?? "").trim(),
        matriculas: [],
      });
    }
  }

  const porNOrden = new Map<number, DatosLocalId>();
  for (const m of matriculas) {
    if (m.esTemporal || m.nOrden === null || m.nOrden === undefined) continue;
    porNOrden.set(m.nOrden, {
      nombre: nombreDisplay(m.apellidos, m.nombre),
      email: (m.email ?? "").toLowerCase().trim(),
      telefono: (m.telefono ?? "").trim(),
      ensenanzaCurso: (m.ensenanzaCurso ?? "").trim(),
      especialidad: (m.especialidad ?? "").trim(),
    });
  }

  return { porNombre, porNOrden, anulados: indiceAnulados(matriculas) };
}

/**
 * Completa los datos del alumno con los de Local: nombre mostrado, email,
 * teléfono, enseñanza/curso y especialidad. Local es la fuente de verdad de los
 * datos del alumno; del Excel de horarios solo se conservan las clases. Quita
 * el alumnado ANULADO.
 */
export function enriquecerConLocal(alumnos: HorarioAlumno[], indices: IndicesContactoLocal): HorarioAlumno[] {
  return alumnos
    .map((a) => {
      // 1) Cruce por nº de orden (ID): inmune a erratas en el nombre.
      const nOrden = nOrdenDeHorario(a);
      const porId = nOrden !== null ? indices.porNOrden.get(nOrden) : undefined;
      if (porId) {
        return {
          ...a,
          nombre: porId.nombre || a.nombre,
          email: porId.email || a.email,
          telefono: porId.telefono || a.telefono,
          ensenanzaCurso: porId.ensenanzaCurso || a.ensenanzaCurso,
          especialidad: porId.especialidad || a.especialidad,
        };
      }
      // 2) Respaldo por nombre (entradas antiguas sin ID y sustituciones _Temp).
      const local = indices.porNombre.get(normNombre(a.nombre));
      if (!local) return a;
      // Curso/especialidad: se toma el de Local SOLO de la matrícula cuya
      // enseñanza/curso y especialidad coinciden con las de este horario; si el
      // alumno tiene una única matrícula, se usa esa.
      const comboHorario = normNombre(a.ensenanzaCurso) + "|||" + normNombre(a.especialidad);
      const match =
        local.matriculas.find(
          (mm) => normNombre(mm.ensenanzaCurso) + "|||" + normNombre(mm.especialidad) === comboHorario,
        ) ?? (local.matriculas.length === 1 ? local.matriculas[0] : undefined);
      return {
        ...a,
        nombre: local.nombre || a.nombre,
        email: local.email || a.email,
        telefono: local.telefono || a.telefono,
        ensenanzaCurso: match?.ensenanzaCurso || a.ensenanzaCurso,
        especialidad: match?.especialidad || a.especialidad,
      };
    })
    // El alumnado ANULADO ya no es alumnado del centro: fuera de la carga.
    .filter((a) => !esHorarioAnulado(a, indices.anulados));
}
