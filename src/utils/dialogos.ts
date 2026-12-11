/**
 * Sustitutos de `window.confirm` y `window.alert` con el aspecto de la app
 * (ConfirmDialog). Devuelven una promesa: `if (!(await confirmar(…))) return;`.
 *
 * Funcionan en cualquier ventana (la principal y las de diálogo): la primera
 * vez que se usan montan solos `DialogoSistema` al final del <body>, así que
 * no hace falta ningún provider. Si llegan varios a la vez se muestran en
 * orden, de uno en uno.
 */

export interface OpcionesDialogo {
  /** Título; si falta se saca del primer párrafo del mensaje. */
  titulo?: string;
  /** Texto del botón principal (por defecto «Aceptar»). */
  aceptar?: string;
  /** Texto del botón de cancelar (por defecto «Cancelar»). */
  cancelar?: string;
  /** Botón principal en rojo. Si falta se deduce del mensaje (borrar, eliminar…). */
  peligro?: boolean;
}

export interface PeticionDialogo {
  id: number;
  tipo: "confirmar" | "avisar";
  titulo: string;
  mensaje: string;
  aceptar: string;
  cancelar: string;
  peligro: boolean;
  icono: "aviso" | "info" | "error";
  resolver: (ok: boolean) => void;
}

const TITULO_MAX = 120;
const RE_PELIGRO =
  /\b(borrar|eliminar|quitar|romper|sustituir|deshacer|cerrar el curso|restaurar)\b|no se puede deshacer|\bBORRAR\b/i;
const RE_ERROR = /^\s*(❌\s*)?error\b|no se (ha )?(podido|pudo|puede)\b|no est[áa] configurada/i;

/** Separa el mensaje en título (primer párrafo corto) y cuerpo. */
export function partirMensaje(
  mensaje: string,
  tituloPorDefecto: string,
): { titulo: string; cuerpo: string } {
  const limpio = mensaje.replace(/^\s*[✅❌⚠️]+\s*/u, "").trim();
  const corte = limpio.indexOf("\n\n");
  const primero = corte === -1 ? limpio : limpio.slice(0, corte);
  if (primero.length <= TITULO_MAX && !primero.includes("\n")) {
    return { titulo: primero, cuerpo: corte === -1 ? "" : limpio.slice(corte + 2).trim() };
  }
  return { titulo: tituloPorDefecto, cuerpo: limpio };
}

// ── Cola y suscripción (la usa DialogoSistema) ───────────────────────────────

const cola: PeticionDialogo[] = [];
const oyentes = new Set<() => void>();
let montaje: Promise<void> | null = null;
let siguienteId = 1;

function avisarOyentes() {
  for (const o of oyentes) o();
}

export function peticionActual(): PeticionDialogo | null {
  return cola[0] ?? null;
}

export function suscribirDialogos(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Cierra el diálogo visible con la respuesta dada y pasa al siguiente. */
export function responderDialogo(ok: boolean) {
  const actual = cola.shift();
  avisarOyentes();
  actual?.resolver(ok);
}

function montar() {
  montaje ??= import("../components/DialogoSistema").then((m) => m.montarDialogoSistema());
  return montaje;
}

function encolar(p: Omit<PeticionDialogo, "resolver" | "id">): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    cola.push({ ...p, id: siguienteId++, resolver: resolve });
    avisarOyentes();
    void montar();
  });
}

// ── API pública ──────────────────────────────────────────────────────────────

/** Pregunta Sí/No. Resuelve `true` si se pulsa el botón principal. */
export function confirmar(mensaje: string, opciones: OpcionesDialogo = {}): Promise<boolean> {
  const { titulo, cuerpo } = opciones.titulo
    ? { titulo: opciones.titulo, cuerpo: mensaje }
    : partirMensaje(mensaje, "¿Continuar?");
  return encolar({
    tipo: "confirmar",
    titulo,
    mensaje: cuerpo,
    aceptar: opciones.aceptar ?? "Aceptar",
    cancelar: opciones.cancelar ?? "Cancelar",
    peligro: opciones.peligro ?? RE_PELIGRO.test(mensaje),
    icono: "aviso",
  });
}

/** Aviso con un solo botón. Resuelve cuando se cierra. */
export async function avisar(mensaje: string, opciones: OpcionesDialogo = {}): Promise<void> {
  const error = RE_ERROR.test(mensaje);
  const { titulo, cuerpo } = opciones.titulo
    ? { titulo: opciones.titulo, cuerpo: mensaje }
    : partirMensaje(mensaje, error ? "Error" : "Aviso");
  await encolar({
    tipo: "avisar",
    titulo,
    mensaje: cuerpo,
    aceptar: opciones.aceptar ?? "Aceptar",
    cancelar: "",
    peligro: false,
    icono: error ? "error" : "info",
  });
}
