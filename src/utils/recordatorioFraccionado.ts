import type { MatriculaLocal } from "../api/types";
import { calcularSegundoPago } from "./ampliacionUtils";
import { separarEmails } from "./emails";
import { normNombre } from "./horarioEnvio";

/**
 * Recordatorio del 2.º plazo de la tasa (pago fraccionado): quién lo recibe y
 * cuánto le toca pagar. El cálculo es el del formulario matriculacion-digital
 * (`calcularSegundoPago`): el 2.º plazo es la mitad de la parte académica de
 * la tasa (primera semana de diciembre).
 */

export interface ConceptoSegundoPlazo {
  localId: string;
  ensenanzaCurso: string;
  especialidad: string | null;
  ampliacion: boolean;
  /** Parte académica de la tasa de esa matrícula (ya con reducciones). */
  parteAcademica: number;
  /** Lo que falta por pagar: la mitad de la parte académica. */
  segundoPago: number;
}

export interface AlumnoSegundoPlazo {
  /** Identifica al alumno (nombre normalizado): agrupa matrícula y ampliación. */
  clave: string;
  nombre: string;
  apellidos: string;
  /** Uno o varios correos, «a@x.com, b@y.com». */
  email: string;
  conceptos: ConceptoSegundoPlazo[];
  /** Suma del 2.º pago de todas sus matrículas fraccionadas. */
  segundoPagoTotal: number;
}

export interface ExcluidoSegundoPlazo {
  localId: string;
  nombre: string;
  ensenanzaCurso: string;
  motivo: string;
}

export function esPagoFraccionado(formaPago: string | null | undefined): boolean {
  return /fraccionad/i.test(formaPago ?? "");
}

const redondear = (n: number) => Math.round(n * 100) / 100;

export function formatoEuros(n: number): string {
  return n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

/**
 * Matrículas del curso con pago fraccionado, agrupadas por alumno. Quedan fuera
 * (con su motivo) las exentas, las que ya han hecho el 2.º pago (`yaPagado`),
 * las que no tienen correo y las que no permiten calcular la tasa. No cuentan
 * los temporales ni las anuladas.
 */
export function alumnosSegundoPlazo(
  matriculas: MatriculaLocal[],
  yaPagado: (m: MatriculaLocal) => boolean = () => false,
): {
  alumnos: AlumnoSegundoPlazo[];
  excluidos: ExcluidoSegundoPlazo[];
} {
  const porClave = new Map<string, AlumnoSegundoPlazo>();
  const excluidos: ExcluidoSegundoPlazo[] = [];

  for (const m of matriculas) {
    if (m.esTemporal || m.anulacion || !esPagoFraccionado(m.formaPago)) continue;
    const nombreCompleto = `${m.nombre} ${m.apellidos}`.trim();
    const excluir = (motivo: string) =>
      excluidos.push({ localId: m.localId, nombre: nombreCompleto, ensenanzaCurso: m.ensenanzaCurso, motivo });

    const cuantia = calcularSegundoPago(m);
    if (!cuantia) { excluir("No se puede calcular la tasa de su curso"); continue; }
    if (cuantia.segundoPago <= 0) { excluir("Exento de tasas"); continue; }
    if (yaPagado(m)) { excluir("Ya ha hecho el 2.º pago"); continue; }
    if (separarEmails(m.email).length === 0) { excluir("Sin correo electrónico"); continue; }

    const clave = normNombre(nombreCompleto) || m.localId;
    const concepto: ConceptoSegundoPlazo = {
      localId: m.localId,
      ensenanzaCurso: m.ensenanzaCurso,
      especialidad: m.especialidad,
      ampliacion: !!m.ampliacion,
      parteAcademica: cuantia.parteAcademica,
      segundoPago: cuantia.segundoPago,
    };
    const previo = porClave.get(clave);
    if (previo) {
      previo.conceptos.push(concepto);
      previo.email = separarEmails(`${previo.email},${m.email}`).join(", ");
    } else {
      porClave.set(clave, {
        clave,
        nombre: m.nombre,
        apellidos: m.apellidos,
        email: separarEmails(m.email).join(", "),
        conceptos: [concepto],
        segundoPagoTotal: 0,
      });
    }
  }

  const alumnos = [...porClave.values()].map((a) => ({
    ...a,
    // La matrícula original antes que su ampliación.
    conceptos: [...a.conceptos].sort((x, y) => Number(x.ampliacion) - Number(y.ampliacion)),
    segundoPagoTotal: redondear(a.conceptos.reduce((s, c) => s + c.segundoPago, 0)),
  }));
  alumnos.sort((a, b) =>
    `${a.apellidos} ${a.nombre}`.localeCompare(`${b.apellidos} ${b.nombre}`, "es", { sensitivity: "base" }),
  );
  return { alumnos, excluidos };
}

/** «26/27» → «la primera semana de diciembre de 2026». */
export function plazoPorDefecto(curso: string): string {
  const m = curso.match(/^(\d{2})\//);
  return m ? `la primera semana de diciembre de 20${m[1]}` : "la primera semana de diciembre";
}

// ── Registro de envíos (solo este equipo) ──────────────────────────────────

const claveRegistro = (curso: string) => `recordatorio-2-plazo:${curso}`;

/** Fecha (ISO) en que se envió el recordatorio a cada alumno, por su clave. */
export function leerEnviados(curso: string): Record<string, string> {
  try {
    const crudo = localStorage.getItem(claveRegistro(curso));
    const datos = crudo ? (JSON.parse(crudo) as unknown) : null;
    return datos && typeof datos === "object" ? (datos as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function guardarEnviado(curso: string, clave: string, fechaIso: string): void {
  const datos = { ...leerEnviados(curso), [clave]: fechaIso };
  try {
    localStorage.setItem(claveRegistro(curso), JSON.stringify(datos));
  } catch {
    // Sin almacenamiento el envío sigue siendo válido: solo se pierde la marca.
  }
}
