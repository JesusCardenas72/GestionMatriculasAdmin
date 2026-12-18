// Disposición de la ficha (Local, Pte. Tramitación, Pte. Validación y
// Tramitado): datos a la izquierda y el PDF a la derecha, con tres maneras de
// repartir el espacio. La elección y el tamaño del PDF se recuerdan en este
// equipo (localStorage) y son los mismos en las cuatro pantallas.
//
//   A · Ficha y visor con divisor: los apartados con fondo tostado; el PDF
//       empieza en el 45 % del ancho.
//   B · Tarjetas con divisor: los apartados en tarjetas blancas.
//   C · Mitad y divisor: como A, pero empieza con el PDF a la mitad.
//
// En las tres: un tirador para repartir el ancho (cada una recuerda el suyo),
// minimizar / normal / maximizar y «aparte», que saca el PDF a una ventana
// propia (en el otro monitor, si lo hay).
//
// Aquí solo están las reglas (sin React) para poder probarlas.

export type Disposicion = "A" | "B" | "C";
export type TamanoPdf = "min" | "normal" | "max" | "aparte";

export interface EstadoFicha {
  disposicion: Disposicion;
  tamanoA: TamanoPdf;
  /** Ancho del PDF en la disposición A, en % del cuerpo de la ficha. */
  anchoA: number;
  tamanoB: TamanoPdf;
  /** Ancho del PDF en la disposición B, en % del cuerpo de la ficha. */
  anchoB: number;
  tamanoC: TamanoPdf;
  /** Ancho del PDF en la disposición C, en % del cuerpo de la ficha. */
  anchoC: number;
}

export const ESTADO_FICHA_INICIAL: EstadoFicha = {
  disposicion: "C",
  tamanoA: "normal",
  anchoA: 45,
  tamanoB: "normal",
  anchoB: 45,
  tamanoC: "normal",
  anchoC: 50,
};

export const CLAVE_ALMACEN_FICHA = "ficha-disposicion";

export const ANCHO_MIN = 25;
export const ANCHO_MAX = 75;

export const NOMBRES_DISPOSICION: Record<Disposicion, { titulo: string; detalle: string }> = {
  A: {
    titulo: "Ficha y visor con divisor",
    detalle: "Arrastra la barra entre columnas para repartir el ancho.",
  },
  B: {
    titulo: "Tarjetas con divisor",
    detalle: "Los apartados en tarjetas y una barra para repartir el ancho.",
  },
  C: {
    titulo: "Mitad y divisor",
    detalle: "Empieza con el PDF a la mitad; la barra lo ajusta como en A.",
  },
};

const SECUENCIA: readonly TamanoPdf[] = ["min", "normal", "max"];

/** Tamaño del PDF en la disposición elegida. */
export function tamanoActual(e: EstadoFicha): TamanoPdf {
  if (e.disposicion === "A") return e.tamanoA;
  if (e.disposicion === "B") return e.tamanoB;
  return e.tamanoC;
}

/** Tamaño al que vuelve el PDF al pulsar la franja de minimizado o «Volver». */
export function tamanoRestaurado(): TamanoPdf {
  return "normal";
}

/** Fija el tamaño del PDF en la disposición elegida (ignora los que no existen). */
export function conTamano(e: EstadoFicha, t: TamanoPdf): EstadoFicha {
  if (!esTamano(t)) return e;
  if (e.disposicion === "A") return { ...e, tamanoA: t };
  if (e.disposicion === "B") return { ...e, tamanoB: t };
  return { ...e, tamanoC: t };
}

/**
 * Un paso más grande (+1) o más pequeño (-1): Ctrl+→ / Ctrl+←. Desde la
 * ventana aparte cualquier paso vuelve a acoplar el PDF.
 */
export function pasoTamano(e: EstadoFicha, dir: 1 | -1): EstadoFicha {
  const actual = tamanoActual(e);
  if (actual === "aparte") return conTamano(e, "normal");
  const i = SECUENCIA.indexOf(actual);
  const j = Math.max(0, Math.min(SECUENCIA.length - 1, (i < 0 ? 1 : i) + dir));
  return conTamano(e, SECUENCIA[j]);
}

/** Las tres disposiciones tienen barra para arrastrar (con el PDF en tamaño normal). */
export function tieneDivisor(_d: Disposicion): boolean {
  return true;
}

/** Guarda el ancho arrastrado en la disposición elegida (cada una recuerda el suyo). */
export function conAncho(e: EstadoFicha, pct: number): EstadoFicha {
  if (e.disposicion === "A") return { ...e, anchoA: limitarAncho(pct) };
  if (e.disposicion === "B") return { ...e, anchoB: limitarAncho(pct) };
  return { ...e, anchoC: limitarAncho(pct) };
}

export function limitarAncho(pct: number): number {
  if (!Number.isFinite(pct)) return ESTADO_FICHA_INICIAL.anchoA;
  return Math.round(Math.max(ANCHO_MIN, Math.min(ANCHO_MAX, pct)));
}

/**
 * Ancho del PDF en % del cuerpo de la ficha. 0 = no ocupa columna (minimizado
 * se dibuja como una franja fija; «aparte» no se dibuja). 100 = maximizado.
 */
export function anchoPdf(e: EstadoFicha): number {
  const t = tamanoActual(e);
  if (t === "min" || t === "aparte") return 0;
  if (t === "max") return 100;
  if (e.disposicion === "A") return e.anchoA;
  if (e.disposicion === "B") return e.anchoB;
  return e.anchoC;
}

/** Lee lo guardado; cualquier valor raro vuelve al inicial. */
export function leerEstadoFicha(raw: string | null): EstadoFicha {
  if (!raw) return ESTADO_FICHA_INICIAL;
  try {
    const o = JSON.parse(raw) as Record<string, unknown> | null;
    if (!o || typeof o !== "object") return ESTADO_FICHA_INICIAL;
    const base = ESTADO_FICHA_INICIAL;
    // La ventana aparte no sobrevive a un reinicio: vuelve acoplado. Los
    // antiguos tamaños de C (⅓, ½, ⅔) pasan a la mitad fija.
    const tam = (v: unknown, def: TamanoPdf): TamanoPdf =>
      esTamano(v) && v !== "aparte" ? v : v === "t1" || v === "t2" || v === "t3" ? "normal" : def;
    const ancho = (v: unknown, def: number) => (typeof v === "number" ? limitarAncho(v) : def);
    return {
      disposicion: o.disposicion === "A" || o.disposicion === "B" || o.disposicion === "C" ? o.disposicion : base.disposicion,
      tamanoA: tam(o.tamanoA, base.tamanoA),
      anchoA: ancho(o.anchoA, base.anchoA),
      tamanoB: tam(o.tamanoB, base.tamanoB),
      anchoB: ancho(o.anchoB, base.anchoB),
      tamanoC: tam(o.tamanoC, base.tamanoC),
      anchoC: ancho(o.anchoC, base.anchoC),
    };
  } catch {
    return ESTADO_FICHA_INICIAL;
  }
}

function esTamano(t: unknown): t is TamanoPdf {
  return t === "min" || t === "normal" || t === "max" || t === "aparte";
}
