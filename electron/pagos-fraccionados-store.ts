import { app } from "electron";
import fs from "node:fs";
import path from "node:path";

/**
 * 2.º pago de la tasa de los alumnos con pago fraccionado: quién lo ha hecho.
 * Solo vive en este equipo (no se sube a Dataverse). Un archivo por curso,
 * junto a las matrículas, para que entre en la copia de seguridad con ellas:
 *   cursos/pagos-fraccionados-26-27.json
 *
 * La clave es el rowId de la matrícula (o su localId si aún no está en la
 * nube), así la marca sobrevive a «Descargar de la nube», que borra y vuelve
 * a crear el registro local con otro localId pero el mismo rowId.
 */

export interface PagoFraccionado {
  /** Fecha del pago (YYYY-MM-DD). */
  fecha: string;
  /** Cuándo se marcó en la app (ISO). */
  marcadoEn: string;
}

export type PagosFraccionados = Record<string, PagoFraccionado>;

const cursoSafe = (curso: string): string => curso.replace(/[^0-9A-Za-z_-]+/g, "-");

export const rutaPagosFraccionados = (curso: string): string =>
  path.join(app.getPath("userData"), "cursos", `pagos-fraccionados-${cursoSafe(curso)}.json`);

export function pagosFraccionadosObtener(curso: string): PagosFraccionados {
  const ruta = rutaPagosFraccionados(curso);
  if (!fs.existsSync(ruta)) return {};
  try {
    const datos = JSON.parse(fs.readFileSync(ruta, "utf-8")) as unknown;
    return datos && typeof datos === "object" ? (datos as PagosFraccionados) : {};
  } catch {
    return {};
  }
}

/** `pago` null quita la marca (el 2.º pago vuelve a quedar pendiente). */
export function pagosFraccionadosMarcar(
  curso: string,
  clave: string,
  pago: PagoFraccionado | null,
): PagosFraccionados {
  const todos = pagosFraccionadosObtener(curso);
  if (pago === null) delete todos[clave];
  else todos[clave] = pago;
  const ruta = rutaPagosFraccionados(curso);
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  fs.writeFileSync(ruta, JSON.stringify(todos), "utf-8");
  return todos;
}
