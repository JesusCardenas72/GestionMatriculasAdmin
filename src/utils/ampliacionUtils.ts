import { ESTADO_ASIGNATURA } from "../api/types";

// Tasas oficiales (Decreto 183/2021)
const TASAS_ACADEMICAS: Record<"profesional" | "elemental", Record<number, number>> = {
  profesional: { 1: 232, 2: 232, 3: 348, 4: 348, 5: 348, 6: 348 },
  elemental:   { 1: 94,  2: 94,  3: 188, 4: 188 },
};
const SERVICIOS_GENERALES = 10;
/** Precio de una asignatura suelta (pendiente, repetida o convalidada). */
const PRECIO_ASIGNATURA = { profesional: 58, elemental: 47 } as const;

function resolverReduccion(reduccionTasas: string | null) {
  if (!reduccionTasas || reduccionTasas.toLowerCase() === "ninguna")
    return { multiplicador: 1, esExento: false };
  const red = reduccionTasas.toLowerCase();
  if (red.includes("beca") || red.includes("solicitante"))
    return { multiplicador: 0, esExento: true };
  if (red.includes("general"))
    return { multiplicador: 0.5, esExento: false };
  return { multiplicador: 0, esExento: true };
}

export function calcularCuantiaAmpliacion(
  ensenanzaCurso: string,
  reduccionTasas: string | null,
): string | null {
  const match = ensenanzaCurso.match(/^([A-Z]{2})(\d+)/);
  if (!match) return null;
  const nivel = parseInt(match[2], 10);
  const ensKey = ensenanzaCurso.startsWith("EP") ? "profesional" : "elemental";
  const tasaCurso = TASAS_ACADEMICAS[ensKey][nivel] ?? 0;
  if (tasaCurso === 0) return null;
  const { multiplicador, esExento } = resolverReduccion(reduccionTasas);
  const total = esExento ? 0 : Math.round(tasaCurso * multiplicador) + SERVICIOS_GENERALES;
  return total.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

export interface CuantiaDetalle {
  total: number;
  totalLabel: string;
  primerPagoLabel: string;
  segundoPagoLabel: string;
  esExento: boolean;
}

function formatEuros(n: number): string {
  return (
    n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"
  );
}

/** Desglose de tasas: importe total y pagos fraccionados (60% / 40%). */
export function calcularCuantiaDetalle(
  ensenanzaCurso: string,
  reduccionTasas: string | null,
): CuantiaDetalle | null {
  const match = ensenanzaCurso.match(/^([A-Z]{2})(\d+)/);
  if (!match) return null;
  const nivel = parseInt(match[2], 10);
  const ensKey = ensenanzaCurso.startsWith("EP") ? "profesional" : "elemental";
  const tasaCurso = TASAS_ACADEMICAS[ensKey][nivel] ?? 0;
  if (tasaCurso === 0) return null;
  const { multiplicador, esExento } = resolverReduccion(reduccionTasas);
  const total = esExento ? 0 : Math.round(tasaCurso * multiplicador) + SERVICIOS_GENERALES;
  return {
    total,
    totalLabel: formatEuros(total),
    primerPagoLabel: formatEuros(Math.round(total * 0.6 * 100) / 100),
    segundoPagoLabel: formatEuros(Math.round(total * 0.4 * 100) / 100),
    esExento,
  };
}

/** Devuelve el curso anterior (cursoActual) a partir del ensenanzaCurso de la ampliación. */
export function cursoActualDesdeAmpliacion(ensenanzaCurso: string): string {
  const match = ensenanzaCurso.match(/^([A-Z]{2})(\d+)/);
  if (!match) return '';
  const prefix = match[1];
  const nivel = parseInt(match[2], 10);
  return `${prefix}${nivel - 1}`;
}

export interface SegundoPago {
  /** Parte académica de la tasa, con recargos, descuentos y reducción aplicados. */
  parteAcademica: number;
  /** 2.º pago del fraccionado: la mitad de la parte académica. */
  segundoPago: number;
}

/**
 * 2.º pago del pago fraccionado, con la misma regla que el formulario
 * matriculacion-digital (`shared/src/calculadora.ts`): el 1.º pago son los
 * gastos administrativos (servicios generales, y apertura de expediente en el
 * primer año) más la mitad de la parte académica, y el 2.º es la otra mitad.
 * Los gastos administrativos no entran, así que no hace falta saber si es
 * primer año.
 *
 * Parte académica = curso (+20 % si repite) + pendientes (+20 %) − convalidadas,
 * por la reducción. Repetidor «suelto» (solo asignaturas pendientes del último
 * curso): solo cuentan esas asignaturas; en Local se reconoce porque no tiene
 * ninguna asignatura matriculada del curso. No se puede conocer la matrícula
 * de honor (−58 €): no se guarda en Local.
 */
export function calcularSegundoPago(m: {
  ensenanzaCurso: string;
  reduccionTasas: string | null;
  repetidor?: boolean;
  asignaturas?: { estado: number }[];
}): SegundoPago | null {
  const base = parteAcademicaBase(m);
  if (!base) return null;
  const { multiplicador } = resolverReduccion(m.reduccionTasas);
  const parteAcademica = Math.round(base.acad * multiplicador * 100) / 100;
  return { parteAcademica, segundoPago: Math.round((parteAcademica / 2) * 100) / 100 };
}

interface DatosTasa {
  ensenanzaCurso: string;
  repetidor?: boolean;
  asignaturas?: { estado: number }[];
}

/**
 * Parte académica sin reducción (curso, repetición, pendientes y
 * convalidadas), con las reglas de la calculadora del formulario web.
 */
function parteAcademicaBase(m: DatosTasa): { acad: number; repite: boolean; nivel: number } | null {
  const match = (m.ensenanzaCurso ?? "").match(/^([A-Z]{2})(\d+)/);
  if (!match) return null;
  const nivel = parseInt(match[2], 10);
  const ensKey = ensenanzaClave(m.ensenanzaCurso);
  const tasaCurso = TASAS_ACADEMICAS[ensKey][nivel] ?? 0;
  if (tasaCurso === 0) return null;
  const precio = PRECIO_ASIGNATURA[ensKey];
  const asigs = m.asignaturas ?? [];
  const pendientes = Math.min(2, asigs.filter((a) => a.estado === ESTADO_ASIGNATURA.PENDIENTE).length);
  const convalidadas = asigs.filter(
    (a) => a.estado === ESTADO_ASIGNATURA.CONVALIDADA || a.estado === ESTADO_ASIGNATURA.SOLICITUD_CONVALIDACION,
  ).length;
  const costePendientes = pendientes * precio * 1.2;

  // Solo puede repetir quien está en el último curso (EE4 / EP6).
  const ultimoCurso = ensKey === "elemental" ? 4 : 6;
  const repite = !!m.repetidor && nivel === ultimoCurso;
  let acad: number;
  if (repite) {
    const maxSuelta = ensKey === "elemental" ? 1 : 2;
    const sinCurso = asigs.every((a) => a.estado === ESTADO_ASIGNATURA.PENDIENTE);
    const suelta = pendientes >= 1 && pendientes <= maxSuelta && sinCurso;
    acad = suelta ? costePendientes : tasaCurso * 1.2 + costePendientes;
  } else {
    acad = tasaCurso + costePendientes;
  }
  acad = Math.max(0, acad - convalidadas * precio);
  return { acad, repite, nivel };
}

/** Descuento de la matrícula de honor (una asignatura), igual en EE y EP. */
export const DESCUENTO_MATRICULA_HONOR = 58;
const APERTURA_EXPEDIENTE = 25;

export interface ReduccionesTasa {
  /** Familia numerosa general: 50 % de toda la tasa. */
  familiaNumerosaGeneral: boolean;
  /** Matrícula de honor: −58 € de la parte académica. */
  matriculaHonor: boolean;
}

export interface TasaCompleta {
  /** Servicios generales (+20 % si repite). */
  serviciosGenerales: number;
  /** Apertura de expediente (solo el primer año), 0 si no corresponde. */
  aperturaExpediente: number;
  /** Parte académica antes de la matrícula de honor y de la reducción. */
  parteAcademica: number;
  /** Lo que se descuenta por matrícula de honor (0 si no tiene). */
  descuentoHonor: number;
  /** Lo que se descuenta por familia numerosa general (0 si no tiene). */
  descuentoFamiliaNumerosa: number;
  /** Importe a pagar. */
  total: number;
}

const centimos = (n: number) => Math.round(n * 100) / 100;

/**
 * Tasa completa de la matrícula (pago único), con la regla de la calculadora
 * del formulario matriculacion-digital (`shared/src/calculadora.ts`): gastos
 * administrativos (servicios generales y, el primer año, apertura de
 * expediente, +20 % si repite) más la parte académica, menos 58 € por
 * matrícula de honor; la familia numerosa general reduce todo a la mitad.
 */
export function calcularTasaCompleta(
  m: DatosTasa,
  reducciones: ReduccionesTasa,
  primerAno: boolean,
): TasaCompleta | null {
  const base = parteAcademicaBase(m);
  if (!base) return null;
  const rep = base.repite ? 1.2 : 1;
  const serviciosGenerales = centimos(SERVICIOS_GENERALES * rep);
  const aperturaExpediente = primerAno ? centimos(APERTURA_EXPEDIENTE * rep) : 0;
  const parteAcademica = centimos(base.acad);
  const descuentoHonor = reducciones.matriculaHonor ? Math.min(DESCUENTO_MATRICULA_HONOR, parteAcademica) : 0;
  const sinReduccion = serviciosGenerales + aperturaExpediente + parteAcademica - descuentoHonor;
  const total = centimos(reducciones.familiaNumerosaGeneral ? sinReduccion * 0.5 : sinReduccion);
  return {
    serviciosGenerales,
    aperturaExpediente,
    parteAcademica,
    descuentoHonor,
    descuentoFamiliaNumerosa: centimos(sinReduccion - total),
    total,
  };
}

function ensenanzaClave(ensenanzaCurso: string): "profesional" | "elemental" {
  return ensenanzaCurso.startsWith("EP") ? "profesional" : "elemental";
}
