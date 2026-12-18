import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { Check, Copy, ExternalLink, FileText, LayoutPanelLeft, Minus, Square } from "lucide-react";
import {
  CLAVE_ALMACEN_FICHA,
  ESTADO_FICHA_INICIAL,
  NOMBRES_DISPOSICION,
  anchoPdf,
  conAncho,
  conTamano,
  leerEstadoFicha,
  limitarAncho,
  pasoTamano,
  tamanoActual,
  tamanoRestaurado,
  tieneDivisor,
  type Disposicion,
  type EstadoFicha,
  type TamanoPdf,
} from "../utils/disposicionFicha";

// Ficha en dos columnas (Local, Pte. Tramitación, Pte. Validación, Tramitado):
// los datos a la izquierda, sin desplegables, y el PDF a la derecha en un
// panel con botones como los de una ventana de Windows. Las reglas de tamaños
// están en `utils/disposicionFicha.ts`; aquí solo se dibujan.

// ── Estado compartido (este equipo) ─────────────────────────────────────────

let estadoFicha: EstadoFicha | null = null;
const oyentes = new Set<() => void>();

function leerFicha(): EstadoFicha {
  if (!estadoFicha) {
    try {
      estadoFicha = leerEstadoFicha(localStorage.getItem(CLAVE_ALMACEN_FICHA));
    } catch {
      estadoFicha = ESTADO_FICHA_INICIAL;
    }
  }
  return estadoFicha;
}

function escribirFicha(nuevo: EstadoFicha) {
  if (nuevo === estadoFicha) return;
  estadoFicha = nuevo;
  try {
    localStorage.setItem(CLAVE_ALMACEN_FICHA, JSON.stringify(nuevo));
  } catch {
    /* sin almacenamiento: solo dura esta sesión */
  }
  oyentes.forEach((f) => f());
}

function suscribir(f: () => void) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}

/** Disposición de la ficha y su tamaño de PDF, iguales en las cuatro pantallas. */
export function useDisposicionFicha(): [EstadoFicha, (cambio: (e: EstadoFicha) => EstadoFicha) => void] {
  const e = useSyncExternalStore(suscribir, leerFicha, leerFicha);
  return [e, (cambio) => escribirFicha(cambio(leerFicha()))];
}

/** Solo para pruebas: olvida lo leído para volver a leer localStorage. */
export function reiniciarDisposicionFichaParaPruebas() {
  estadoFicha = null;
}

const DisposicionCtx = createContext<Disposicion>("C");

// ── Piezas de la columna izquierda ──────────────────────────────────────────

/**
 * Un bloque de datos de la ficha, con su propio fondo para distinguir los
 * apartados: en B es una tarjeta blanca sobre fondo tostado; en A y C, un
 * recuadro tostado suave. `completo` lo estira a todo el ancho de la rejilla.
 */
export function SeccionFicha({
  titulo,
  acciones,
  completo = false,
  children,
}: {
  titulo: ReactNode;
  acciones?: ReactNode;
  completo?: boolean;
  children: ReactNode;
}) {
  const tarjeta = useContext(DisposicionCtx) === "B";
  return (
    <section
      className="min-w-0"
      style={{
        gridColumn: completo ? "1 / -1" : undefined,
        ...(tarjeta
          ? {
              background: "var(--tc-card)",
              border: "1px solid var(--tc-border)",
              borderRadius: 12,
              padding: "10px 14px 12px",
              boxShadow: "0 1px 2px rgba(45,36,29,0.05)",
            }
          : {
              background: "var(--tc-bg-panel)",
              border: "1px solid var(--tc-border-soft)",
              borderRadius: 10,
              padding: "8px 12px 11px",
            }),
      }}
    >
      <div className="flex items-center gap-2 mb-2">
        <h3
          className="font-display text-[15.5px] font-normal whitespace-nowrap"
          style={{ color: "var(--tc-ink)", letterSpacing: -0.2 }}
        >
          {titulo}
        </h3>
        <div className="flex-1 h-px" style={{ background: "var(--tc-border-soft)" }} />
        {acciones}
      </div>
      {children}
    </section>
  );
}

/**
 * Rejilla de campos que se recoloca sola según el ancho: tantas columnas como
 * quepan (mín. 170 px cada una). Por eso la ficha pasa de 2 a 5 columnas al
 * cambiar el tamaño del PDF. Un campo con `col-span-full` ocupa toda la fila.
 */
export const ESTILO_REJILLA: CSSProperties = {
  gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 170px), 1fr))",
  gap: "10px 16px",
};

export function RejillaCampos({ children }: { children: ReactNode }) {
  return (
    <div className="grid" style={ESTILO_REJILLA}>
      {children}
    </div>
  );
}

// ── Ficha ───────────────────────────────────────────────────────────────────

interface Props {
  /** Bloques de datos (`SeccionFicha`). */
  izquierda: ReactNode;
  /** Visor del PDF (o su aviso de «sin PDF»). `null`: la ficha no tiene panel de PDF. */
  pdf: ReactNode | null;
  /** Botones del PDF (HerramientasPdf…), debajo del título del panel. */
  herramientas?: ReactNode;
  tituloPdf?: string;
  /**
   * PDF para la ventana aparte. `base64` undefined = aún
   * cargando (no se toca la ventana); null = esta ficha no tiene PDF.
   */
  aparte?: { base64: string | null | undefined; titulo: string };
  /** Contenedor del visor (para quien necesite medirlo). */
  pdfRef?: RefObject<HTMLDivElement | null>;
}

export default function FichaDosColumnas({
  izquierda,
  pdf,
  herramientas,
  tituloPdf = "Solicitud en PDF",
  aparte,
  pdfRef,
}: Props) {
  const [e, actualizar] = useDisposicionFicha();
  const d = e.disposicion;
  const hayPdf = pdf !== null;
  const t: TamanoPdf = hayPdf ? tamanoActual(e) : "min";
  const cuerpoRef = useRef<HTMLDivElement>(null);
  // Ancho mientras se arrastra el divisor (A y B); se guarda al soltar.
  const [arrastre, setArrastre] = useState<number | null>(null);

  // Al volver de la ventana aparte, el visor de Chromium a veces se queda en
  // blanco hasta que algo cambia su tamaño: se vuelve a montar un momento
  // después, cuando la ventana principal ya está delante.
  const [vuelta, setVuelta] = useState(0);
  const tAnterior = useRef(t);
  useEffect(() => {
    const antes = tAnterior.current;
    tAnterior.current = t;
    if (antes !== "aparte" || t === "aparte") return;
    const id = window.setTimeout(() => setVuelta((v) => v + 1), 350);
    return () => window.clearTimeout(id);
  }, [t]);

  // Ctrl+→ agranda el PDF, Ctrl+← lo achica; Esc lo saca de maximizado.
  useEffect(() => {
    if (!hayPdf) return;
    function onKeyDown(ev: KeyboardEvent) {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) {
        ev.preventDefault();
        escribirFicha(pasoTamano(leerFicha(), ev.key === "ArrowRight" ? 1 : -1));
        return;
      }
      if (ev.key === "Escape" && tamanoActual(leerFicha()) === "max") {
        const actual = leerFicha();
        escribirFicha(conTamano(actual, tamanoRestaurado()));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hayPdf]);

  // Ventana aparte: se le manda el PDF de la ficha que se está viendo.
  const enAparte = hayPdf && t === "aparte";
  const base64Aparte = aparte?.base64;
  const tituloAparte = aparte?.titulo ?? tituloPdf;
  useEffect(() => {
    if (!enAparte || base64Aparte === undefined) return;
    void window.adminAPI?.pdf?.abrirVentanaAparte?.(base64Aparte, tituloAparte);
  }, [enAparte, base64Aparte, tituloAparte]);

  // Si el usuario cierra la ventana aparte, el PDF vuelve a la ficha.
  useEffect(() => {
    return window.adminAPI?.pdf?.onVentanaAparteCerrada?.(() => {
      const actual = leerFicha();
      if (tamanoActual(actual) === "aparte") escribirFicha(conTamano(actual, "normal"));
    });
  }, []);

  const fijar = (nuevo: TamanoPdf) => {
    const antes = tamanoActual(leerFicha());
    actualizar((x) => conTamano(x, nuevo));
    if (antes === "aparte" && nuevo !== "aparte") void window.adminAPI?.pdf?.cerrarVentanaAparte?.();
  };

  const ancho = arrastre ?? anchoPdf(e);
  const maximizado = hayPdf && t === "max";

  function empezarArrastre(ev: React.PointerEvent<HTMLDivElement>) {
    const cuerpo = cuerpoRef.current;
    if (!cuerpo) return;
    ev.preventDefault();
    const rect = cuerpo.getBoundingClientRect();
    const calcular = (x: number) => limitarAncho(((rect.right - x) / rect.width) * 100);
    let ultimo = anchoPdf(leerFicha());
    const mover = (m: PointerEvent) => {
      ultimo = calcular(m.clientX);
      setArrastre(ultimo);
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      setArrastre(null);
      escribirFicha(conAncho(leerFicha(), ultimo));
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
  }

  const transicion = arrastre === null ? "flex-basis 0.22s ease" : "none";

  return (
    <DisposicionCtx.Provider value={d}>
      <div ref={cuerpoRef} className="flex-1 min-h-0 flex relative" data-disposicion={d} data-tamano-pdf={t}>
        {/* Columna izquierda: los datos */}
        <div
          className="min-w-0 overflow-auto"
          style={{
            flex: "1 1 0",
            display: maximizado ? "none" : undefined,
            padding: "14px 18px 18px",
            background: d === "B" ? "var(--tc-bg-panel)" : undefined,
          }}
          data-testid="ficha-datos"
        >
          {/* Los bloques pequeños se ponen uno al lado del otro cuando hay
              anchura; los marcados «completo» ocupan siempre la fila entera. */}
          <div
            className="grid items-start"
            style={
              d === "B"
                ? { gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: 12 }
                : { gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))", gap: 10 }
            }
          >
            {izquierda}
          </div>
        </div>

        {/* Divisor arrastrable (A y B, tamaño normal) */}
        {hayPdf && tieneDivisor(d) && t === "normal" && (
          <div
            role="separator"
            aria-orientation="vertical"
            title="Arrastra para repartir el ancho entre la ficha y el PDF"
            onPointerDown={empezarArrastre}
            className="shrink-0 relative group"
            style={{ width: 7, cursor: "col-resize", background: "var(--tc-border-soft)" }}
          >
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full group-hover:opacity-100"
              style={{ width: 3, height: 44, background: "var(--tc-ink-mute)", opacity: 0.45 }}
            />
          </div>
        )}

        {/* PDF minimizado: franja estrecha que lo vuelve a abrir */}
        {hayPdf && t === "min" && (
          <button
            type="button"
            onClick={() => fijar(tamanoRestaurado())}
            title={`Mostrar el PDF (Ctrl+→)`}
            className="shrink-0 flex flex-col items-center justify-center gap-2 font-semibold text-[13px] transition-colors"
            style={{
              width: 34,
              writingMode: "vertical-rl",
              background: "var(--tc-primary-tint)",
              color: "var(--tc-primary)",
              borderLeft: "1px solid var(--tc-primary-border)",
            }}
          >
            <FileText className="w-4 h-4" style={{ transform: "rotate(90deg)" }} />
            {tituloPdf}
          </button>
        )}

        {/* Panel del PDF */}
        {hayPdf && t !== "min" && t !== "aparte" && (
          <div
            className="min-w-0 min-h-0 flex flex-col"
            style={{
              flex: maximizado ? "1 1 auto" : `0 0 ${ancho}%`,
              transition: transicion,
              background: "var(--tc-bg-panel)",
              borderLeft: tieneDivisor(d) ? undefined : "1px solid var(--tc-border-soft)",
              // Mientras se arrastra el divisor, el visor no se queda con el ratón.
              pointerEvents: arrastre === null ? undefined : "none",
            }}
            data-testid="ficha-panel-pdf"
          >
            <div
              className="flex items-stretch shrink-0"
              style={{ height: 36, background: "var(--tc-card)", borderBottom: "1px solid var(--tc-border-soft)" }}
            >
              <div className="flex items-center gap-2 pl-3 min-w-0 flex-1">
                <FileText className="w-4 h-4 shrink-0" style={{ color: "var(--tc-primary)" }} />
                <span className="font-display text-[15px] truncate" style={{ color: "var(--tc-ink)" }}>
                  {tituloPdf}
                </span>
              </div>
              <SelectorDisposicion />
              <BotonesVentana tamano={t} onTamano={fijar} />
            </div>
            {herramientas && (
              <FilaHerramientas>{herramientas}</FilaHerramientas>
            )}
            <div ref={pdfRef} className="flex-1 min-h-0 p-2.5">
              <div key={vuelta} className="h-full">
                {pdf}
              </div>
            </div>
          </div>
        )}

        {/* PDF en ventana aparte */}
        {enAparte && (
          <div
            className="absolute flex items-center gap-2 pl-3 pr-1 py-1 rounded-lg text-[12.5px] z-10"
            style={{
              right: 14,
              bottom: 14,
              background: "var(--tc-card)",
              border: "1px solid var(--tc-border)",
              boxShadow: "0 8px 24px -10px rgba(45,36,29,0.35)",
              color: "var(--tc-ink-soft)",
            }}
          >
            <ExternalLink className="w-3.5 h-3.5" style={{ color: "var(--tc-primary)" }} />
            El PDF está en una ventana aparte
            <button
              type="button"
              onClick={() => fijar("normal")}
              className="ml-1 px-2 py-1 rounded-md font-semibold"
              style={{ color: "var(--tc-primary)", border: "1px solid var(--tc-primary-border)", background: "var(--tc-primary-tint)" }}
            >
              Volver a la ficha
            </button>
            <SelectorDisposicion />
          </div>
        )}
      </div>
    </DisposicionCtx.Provider>
  );
}

// ── Fila de herramientas del PDF ────────────────────────────────────────────

type Rotulos = "largo" | "corto" | "icono";

/**
 * Los botones del PDF (Deshacer, Enviar, Quitar, Añadir) eligen su rótulo según
 * el sitio que hay de verdad: completo si cabe, corto («Enviar») si no, y solo
 * el icono si tampoco. Se vuelve a medir al cambiar el ancho del panel (tirador,
 * minimizar, ventana) y cuando aparece o desaparece un botón. Los estilos de
 * cada modo están en index.css (`.herramientas-pdf[data-rotulos=…]`).
 */
function FilaHerramientas({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const fila = ref.current;
    if (!fila) return;
    const ajustar = () => {
      const modos: Rotulos[] = ["largo", "corto", "icono"];
      for (const modo of modos) {
        fila.dataset.rotulos = modo;
        if (fila.scrollWidth <= fila.clientWidth + 1) break;
      }
    };
    ajustar();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(ajustar);
    ro?.observe(fila);
    const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(ajustar);
    mo?.observe(fila, { childList: true, subtree: true, characterData: true });
    return () => {
      ro?.disconnect();
      mo?.disconnect();
    };
  }, []);
  return (
    <div
      ref={ref}
      data-rotulos="largo"
      className="herramientas-pdf flex items-center justify-end gap-2 px-3 py-2 shrink-0 min-w-0 overflow-hidden"
      style={{ background: "var(--tc-card)", borderBottom: "1px solid var(--tc-border-soft)" }}
    >
      {children}
    </div>
  );
}

// ── Botones de ventana ──────────────────────────────────────────────────────

function BotonVentana({
  titulo,
  activo = false,
  onClick,
  children,
}: {
  titulo: string;
  activo?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={titulo}
      aria-pressed={activo}
      onClick={onClick}
      className="flex items-center justify-center text-[12px] font-semibold transition-colors hover:bg-[var(--tc-bg-panel)]"
      style={{
        width: 38,
        color: activo ? "var(--tc-primary)" : "var(--tc-ink-soft)",
        background: activo ? "var(--tc-primary-tint)" : undefined,
      }}
    >
      {children}
    </button>
  );
}

function BotonesVentana({
  tamano,
  onTamano,
}: {
  tamano: TamanoPdf;
  onTamano: (t: TamanoPdf) => void;
}) {
  const maximizado = tamano === "max";
  return (
    <div className="flex shrink-0">
      <BotonVentana titulo="Abrir el PDF en una ventana aparte (en el otro monitor, si lo hay)" onClick={() => onTamano("aparte")}>
        <ExternalLink className="w-3.5 h-3.5" />
      </BotonVentana>
      <BotonVentana titulo="Minimizar el PDF (Ctrl+←)" onClick={() => onTamano("min")}>
        <Minus className="w-4 h-4" />
      </BotonVentana>
      {maximizado ? (
        <BotonVentana titulo="Restaurar (Esc)" onClick={() => onTamano("normal")}>
          <Copy className="w-3.5 h-3.5" style={{ transform: "scaleX(-1)" }} />
        </BotonVentana>
      ) : (
        <BotonVentana titulo="Maximizar el PDF (Ctrl+→)" onClick={() => onTamano("max")}>
          <Square className="w-3.5 h-3.5" />
        </BotonVentana>
      )}
    </div>
  );
}

// ── Selector discreto de disposición ────────────────────────────────────────

function SelectorDisposicion() {
  const [e, actualizar] = useDisposicionFicha();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    function fuera(ev: MouseEvent) {
      if (ref.current && !ref.current.contains(ev.target as Node)) setAbierto(false);
    }
    function esc(ev: KeyboardEvent) {
      if (ev.key === "Escape") setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, [abierto]);

  // Si el PDF está en la ventana aparte, sigue allí con la nueva disposición.
  const elegir = (d: Disposicion) => {
    actualizar((x) => {
      const nueva = { ...x, disposicion: d };
      if (tamanoActual(x) === "aparte") return conTamano(nueva, "aparte");
      return tamanoActual(nueva) === "aparte" ? conTamano(nueva, "normal") : nueva;
    });
    setAbierto(false);
  };

  return (
    <div ref={ref} className="relative flex shrink-0">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        title="Disposición de la ficha"
        aria-label="Disposición de la ficha"
        aria-expanded={abierto}
        className="flex items-center justify-center transition-colors hover:bg-[var(--tc-bg-panel)]"
        style={{ width: 32, color: "var(--tc-ink-mute)" }}
      >
        <LayoutPanelLeft className="w-3.5 h-3.5" />
      </button>
      {abierto && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 w-72 rounded-xl overflow-hidden z-50"
          style={{
            background: "var(--tc-card)",
            border: "1px solid var(--tc-border)",
            boxShadow: "0 10px 30px -8px rgba(45,36,29,0.22)",
          }}
        >
          <p
            className="px-3 pt-2.5 pb-1 text-[11px] font-bold uppercase tracking-wide"
            style={{ color: "var(--tc-ink-mute)" }}
          >
            Disposición de la ficha
          </p>
          {(["A", "B", "C"] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="menuitemradio"
              aria-checked={e.disposicion === d}
              onClick={() => elegir(d)}
              className="w-full text-left px-3 py-2 flex items-start gap-2 transition-colors hover:bg-[var(--tc-bg-panel)]"
            >
              <span className="w-4 pt-0.5 shrink-0" style={{ color: "var(--tc-primary)" }}>
                {e.disposicion === d && <Check className="w-4 h-4" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold" style={{ color: "var(--tc-ink)" }}>
                  {d} · {NOMBRES_DISPOSICION[d].titulo}
                </span>
                <span className="block text-xs" style={{ color: "var(--tc-ink-mute)" }}>
                  {NOMBRES_DISPOSICION[d].detalle}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
