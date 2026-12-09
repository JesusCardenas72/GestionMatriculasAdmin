import type { PagoFraccionado, PagosFraccionados } from "../../electron/pagos-fraccionados-store";
import type { MatriculaLocal } from "../api/types";
import { calcularSegundoPago } from "./ampliacionUtils";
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
 * Columnas «Pagado 2.º plazo» y «Fecha 2.º pago» de Informes. Las filas con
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
    if (!debe) return { ...f, pagado2Plazo: null, fecha2Plazo: null };
    const pago = pagoDe(m ?? { rowId: f.rowId, localId: f.rowId }, pagos);
    return { ...f, pagado2Plazo: pago ? "Sí" : "No", fecha2Plazo: pago?.fecha ?? null };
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
