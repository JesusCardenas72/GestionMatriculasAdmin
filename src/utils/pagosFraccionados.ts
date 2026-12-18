import type { PagoFraccionado, PagosFraccionados } from "../../electron/pagos-fraccionados-store";
import type { MatriculaLocal } from "../api/types";
import { calcularSegundoPago, calcularTasaCompleta } from "./ampliacionUtils";
import { primerAnoPorDefecto } from "./tasaBecaRechazada";
import { esPagoFraccionado } from "./recordatorioFraccionado";

export type { PagoFraccionado, PagosFraccionados };

type ConClave = Pick<MatriculaLocal, "rowId" | "localId">;

/** Clave con la que se guarda la marca: el rowId (estable) o, sin nube, el localId. */
export function clavePago(m: ConClave): string {
  return m.rowId ?? m.localId;
}

/**
 * Marca del 2.º pago de una matrícula. Se busca también por localId: una
 * matrícula marcada antes de subirla a la nube conserva la marca al tener rowId.
 */
export function pagoDe(m: ConClave, pagos: PagosFraccionados): PagoFraccionado | null {
  return (m.rowId ? pagos[m.rowId] : undefined) ?? pagos[m.localId] ?? null;
}

/** ¿Tiene que hacer el 2.º pago? (fraccionado, con tasa que pagar, no anulada ni temporal) */
export function debeSegundoPago(
  m: Pick<MatriculaLocal, "formaPago" | "ensenanzaCurso" | "reduccionTasas" | "anulacion" | "esTemporal"> &
    Partial<Pick<MatriculaLocal, "repetidor" | "asignaturas">>,
): boolean {
  if (m.esTemporal || m.anulacion || !esPagoFraccionado(m.formaPago)) return false;
  const cuantia = calcularSegundoPago(m);
  return !!cuantia && cuantia.segundoPago > 0;
}

export type SituacionSegundoPago = "pagado" | "pendiente" | null;

/** null si la matrícula no tiene 2.º pago (pago único, beca, exenta…). */
export function situacionSegundoPago(m: MatriculaLocal, pagos: PagosFraccionados): SituacionSegundoPago {
  if (!debeSegundoPago(m)) return null;
  return pagoDe(m, pagos) ? "pagado" : "pendiente";
}

/** Fecha de hoy como YYYY-MM-DD (hora local). */
export function hoyIso(ahora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${ahora.getFullYear()}-${p(ahora.getMonth() + 1)}-${p(ahora.getDate())}`;
}

/** «2026-12-03» → «03/12/2026». */
export function fechaCorta(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/**
 * Importes de los dos pagos del fraccionado, con la regla de la calculadora del
 * formulario web: el 1.º son los gastos administrativos (servicios generales y,
 * en 1.º de EE o EP, apertura de expediente) más la mitad de la parte
 * académica; el 2.º, la otra mitad. Aplica la familia numerosa general; la
 * matrícula de honor no se guarda en Local y no se descuenta. null si no se
 * puede calcular.
 */
export function importesFraccionado(
  m: Pick<MatriculaLocal, "ensenanzaCurso" | "reduccionTasas"> & Partial<Pick<MatriculaLocal, "repetidor" | "asignaturas">>,
): { primerPago: number; segundoPago: number } | null {
  const segundo = calcularSegundoPago(m);
  const fng = /general/i.test(m.reduccionTasas ?? "");
  const tasa = calcularTasaCompleta(
    m,
    { familiaNumerosaGeneral: fng, matriculaHonor: false },
    primerAnoPorDefecto(m.ensenanzaCurso),
  );
  if (!segundo || !tasa) return null;
  return {
    primerPago: Math.round((tasa.total - segundo.segundoPago) * 100) / 100,
    segundoPago: segundo.segundoPago,
  };
}

/** «2.º pago pendiente» o «2.º pago 09/12/2026». */
export function textoSituacionSegundoPago(pago: PagoFraccionado | null): string {
  return pago ? `2.º pago ${fechaCorta(pago.fecha)}` : "2.º pago pendiente";
}

/**
 * Columnas «Pagado 2.º plazo», «Fecha 2.º pago», «Importe 1.er pago»,
 * «Importe 2.º pago» y «Situación 2.º pago» de Informes. Las filas con
 * datos locales se buscan por su matrícula (`_localId`: la marca puede estar
 * por rowId o por localId); las que solo vienen de la nube, por su rowId.
 */
export function enriquecerFilasConPago<
  F extends Pick<MatriculaLocal, "formaPago" | "ensenanzaCurso" | "reduccionTasas"> & {
    rowId: string;
    anulacion?: boolean;
    esTemporal?: boolean;
    _localId?: string;
    pagado2Plazo?: string | null;
    fecha2Plazo?: string | null;
    importe1Pago?: number | null;
    importe2Pago?: number | null;
    situacion2Pago?: string | null;
  },
>(filas: F[], matriculas: MatriculaLocal[], pagos: PagosFraccionados): F[] {
  const porLocalId = new Map(matriculas.map((m) => [m.localId, m] as const));
  return filas.map((f) => {
    const m = f._localId ? porLocalId.get(f._localId) : undefined;
    const debe = debeSegundoPago({
      formaPago: f.formaPago,
      ensenanzaCurso: f.ensenanzaCurso,
      reduccionTasas: f.reduccionTasas,
      anulacion: !!f.anulacion,
      esTemporal: !!f.esTemporal,
      repetidor: m?.repetidor,
      asignaturas: m?.asignaturas,
    });
    if (!debe) {
      return { ...f, pagado2Plazo: null, fecha2Plazo: null, importe1Pago: null, importe2Pago: null, situacion2Pago: null };
    }
    const pago = pagoDe(m ?? { rowId: f.rowId, localId: f.rowId }, pagos);
    const importes = importesFraccionado({
      ensenanzaCurso: f.ensenanzaCurso,
      reduccionTasas: f.reduccionTasas,
      repetidor: m?.repetidor,
      asignaturas: m?.asignaturas,
    });
    return {
      ...f,
      pagado2Plazo: pago ? "Sí" : "No",
      fecha2Plazo: pago?.fecha ?? null,
      importe1Pago: importes?.primerPago ?? null,
      importe2Pago: importes?.segundoPago ?? null,
      situacion2Pago: textoSituacionSegundoPago(pago),
    };
  });
}

/** Forma de pago normalizada (en la nube y en local se escribe de varias maneras). */
export type CategoriaFormaPago = "unico" | "solicitaBeca" | "becado" | "fraccionado";

export function categoriaFormaPago(formaPago: string | null | undefined): CategoriaFormaPago | null {
  const f = (formaPago ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  if (!f) return null;
  if (f.includes("fraccion")) return "fraccionado";
  if (f.includes("becad")) return "becado";
  if (f.includes("beca")) return "solicitaBeca";
  if (f.includes("unico") || f.includes("total")) return "unico";
  return null;
}
