import type { MatriculaLocal } from "../api/types";
import { calcularTasaCompleta, type ReduccionesTasa, type TasaCompleta } from "./ampliacionUtils";

/**
 * Correo «Pago tasas de becarios rechazados» (menú e-Mail's de Local): a quien
 * solicitó beca y no se la han concedido se le dice cuánto debe pagar de tasa,
 * con el enlace al Modelo 046. La cuantía sale de la calculadora del formulario
 * web (`calcularTasaCompleta`). Solo caben dos reducciones parciales: familia
 * numerosa general y matrícula de honor (una, otra o las dos); el resto de
 * reducciones son exención total y no pagan nada.
 *
 * Si Secretaría no indica la reducción, el correo lleva un cuadro con todas
 * las posibilidades.
 */

/** null = no se sabe: el correo muestra el cuadro con todas las posibilidades. */
export type EleccionReduccion = ReduccionesTasa | null;

export interface EscenarioTasa {
  id: "ninguna" | "fng" | "mh" | "fng-mh";
  etiqueta: string;
  reducciones: ReduccionesTasa;
  tasa: TasaCompleta;
}

const ESCENARIOS: { id: EscenarioTasa["id"]; etiqueta: string; reducciones: ReduccionesTasa }[] = [
  { id: "ninguna", etiqueta: "Sin reducción", reducciones: { familiaNumerosaGeneral: false, matriculaHonor: false } },
  { id: "fng", etiqueta: "Familia numerosa general (50 %)", reducciones: { familiaNumerosaGeneral: true, matriculaHonor: false } },
  { id: "mh", etiqueta: "Matrícula de honor (−58 €)", reducciones: { familiaNumerosaGeneral: false, matriculaHonor: true } },
  { id: "fng-mh", etiqueta: "Familia numerosa general + matrícula de honor", reducciones: { familiaNumerosaGeneral: true, matriculaHonor: true } },
];

type DatosMatricula = Pick<MatriculaLocal, "ensenanzaCurso" | "repetidor" | "asignaturas">;

/** Las cuatro posibilidades, con su importe (vacío si no se puede calcular). */
export function escenariosTasa(m: DatosMatricula, primerAno: boolean): EscenarioTasa[] {
  return ESCENARIOS.flatMap((e) => {
    const tasa = calcularTasaCompleta(m, e.reducciones, primerAno);
    return tasa ? [{ ...e, tasa }] : [];
  });
}

/** Etiqueta de una reducción elegida («Sin reducción», «Familia numerosa general (50 %)»…). */
export function etiquetaReduccion(r: ReduccionesTasa): string {
  return ESCENARIOS.find(
    (e) => e.reducciones.familiaNumerosaGeneral === r.familiaNumerosaGeneral && e.reducciones.matriculaHonor === r.matriculaHonor,
  )!.etiqueta;
}

/** ¿Aparece la familia numerosa general en el correo (elegida o en el cuadro)? */
export function mencionaFamiliaNumerosa(eleccion: EleccionReduccion): boolean {
  return eleccion === null || eleccion.familiaNumerosaGeneral;
}

/** La apertura de expediente se paga el primer año: por defecto, en 1.º de EE o EP. */
export function primerAnoPorDefecto(ensenanzaCurso: string): boolean {
  return /^[A-Z]{2}1$/.test((ensenanzaCurso ?? "").trim());
}

const normalizar = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Elección de partida según la reducción guardada en la matrícula: familia
 * numerosa general si la tiene; si no, ninguna indicada (cuadro completo).
 */
export function eleccionInicial(reduccionTasas: string | null | undefined): EleccionReduccion {
  const r = normalizar(reduccionTasas);
  if (r.includes("general")) return { familiaNumerosaGeneral: true, matriculaHonor: false };
  return null;
}

/**
 * Reducción guardada que da derecho a no pagar nada (familia numerosa especial,
 * discapacidad, etc.), o null. La beca y la familia numerosa general no cuentan.
 */
export function exencionTotalGuardada(reduccionTasas: string | null | undefined): string | null {
  const r = normalizar(reduccionTasas);
  if (!r || r === "ninguna" || r.includes("beca") || r.includes("solicitante") || r.includes("general")) return null;
  return reduccionTasas!.trim();
}

/** ¿La matrícula figura como solicitante de beca? */
export function solicitoBeca(m: Pick<MatriculaLocal, "formaPago" | "reduccionTasas">): boolean {
  return /beca/.test(normalizar(m.formaPago)) || /beca|solicitante/.test(normalizar(m.reduccionTasas));
}

export const PLAZO_POR_DEFECTO = "los diez días siguientes a la recepción de este correo";
