import { useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Award, BellRing, CalendarClock, ChevronDown, ClipboardCheck, Mail, PenLine, Receipt } from "lucide-react";

export interface OpcionEmail {
  id: string;
  etiqueta: string;
  descripcion: string;
  icono: ComponentType<{ className?: string; style?: CSSProperties }>;
  /** Color del icono y de su fondo. */
  tinta: string;
  fondo: string;
  onClick: () => void;
  /** Motivo por el que no se puede usar (se muestra al pasar el ratón). */
  noDisponible?: string | null;
}

interface Props {
  readOnly: boolean;
  disabled?: boolean;
  /** null si la matrícula no tiene estado en la nube (no hay correo de situación). */
  onSituacion: (() => void) | null;
  onGenerico: () => void;
  onHorario: () => void;
  onCertificadoHorario: () => void;
  /**
   * Pago de la tasa a quien solicitó beca y no se la admitieron. Sin ella (p. ej.
   * en las filas de Horarios › Comunicar) la opción no aparece.
   */
  onBecaRechazada?: () => void;
  /** Envío masivo del recordatorio del 2.º plazo (pago fraccionado). */
  onRecordatorioFraccionado: () => void;
  /**
   * Botón pequeño para una fila de lista (Horarios › Comunicar › Correos): se
   * abre con un clic y el menú flota sobre la pantalla para que no lo corte el
   * final de la lista.
   */
  compacto?: boolean;
  /** Motivo por el que no hay matrícula de Local (Genérico y Situación no se pueden usar). */
  sinMatricula?: string | null;
  /** Nombre del alumno, para el texto de ayuda del botón compacto. */
  alumno?: string;
  /** Texto del botón compacto (por defecto «e-Mail's»). */
  etiqueta?: string;
  /** Texto de ayuda del botón compacto. */
  titulo?: string;
  /** Botón compacto del tamaño de los de una barra (el global de varias matrículas). */
  enBarra?: boolean;
  /** Descripciones propias de cada opción (p. ej. para varias matrículas). */
  descripciones?: Partial<Record<IdOpcionEmail, string>>;
  /** Motivos propios por los que una opción no se puede usar. */
  motivos?: Partial<Record<IdOpcionEmail, string | null>>;
}

export type IdOpcionEmail = "generico" | "situacion" | "horario" | "certificado" | "becaRechazada" | "fraccionado";

const SOLO_LECTURA = "No disponible en modo Solo Lectura";

/**
 * Botón «e-Mail's» de la ficha Local (junto a los tres puntos): reúne todos los
 * correos que se pueden enviar al alumno. Se abre igual que el menú ⋮.
 */
export default function MenuEmails({
  readOnly,
  disabled,
  onSituacion,
  onGenerico,
  onHorario,
  onCertificadoHorario,
  onBecaRechazada,
  onRecordatorioFraccionado,
  compacto = false,
  sinMatricula = null,
  alumno,
  etiqueta,
  titulo,
  enBarra = false,
  descripciones = {},
  motivos = {},
}: Props) {
  const [abierto, setAbierto] = useState(false);

  const base: OpcionEmail[] = [
    {
      id: "generico",
      etiqueta: "Genérico",
      descripcion: "Mensaje libre para cualquier aviso",
      icono: PenLine,
      tinta: "var(--tc-primary)",
      fondo: "var(--tc-primary-tint)",
      onClick: onGenerico,
      noDisponible: readOnly ? SOLO_LECTURA : sinMatricula,
    },
    {
      id: "situacion",
      etiqueta: "Situación de la matrícula",
      descripcion: "Tramitada o documentación pendiente",
      icono: ClipboardCheck,
      tinta: "var(--tc-success-ink)",
      fondo: "var(--tc-success-bg)",
      onClick: () => onSituacion?.(),
      noDisponible: readOnly
        ? SOLO_LECTURA
        : sinMatricula
          ? sinMatricula
          : !onSituacion
          ? "Esta matrícula aún no tiene estado en la nube"
          : null,
    },
    {
      id: "horario",
      etiqueta: "Horario",
      descripcion: "Su horario de clases",
      icono: CalendarClock,
      tinta: "var(--tc-info-ink)",
      fondo: "var(--tc-info-bg)",
      onClick: onHorario,
      noDisponible: readOnly ? SOLO_LECTURA : null,
    },
    {
      id: "certificado",
      etiqueta: "Certificado horario",
      descripcion: "Firmado por Secretaría",
      icono: Award,
      tinta: "var(--tc-violet-ink)",
      fondo: "var(--tc-violet-bg)",
      onClick: onCertificadoHorario,
    },
    ...(onBecaRechazada
      ? [
          {
            id: "becaRechazada",
            etiqueta: "Pago tasas de becarios rechazados",
            descripcion: "Beca no admitida: tasa y Modelo 046",
            icono: Receipt,
            tinta: "var(--tc-danger-ink)",
            fondo: "var(--tc-danger-bg)",
            onClick: onBecaRechazada,
            noDisponible: readOnly ? SOLO_LECTURA : sinMatricula,
          },
        ]
      : []),
  ];
  const opciones = base.map((o) => {
    const id = o.id as IdOpcionEmail;
    return {
      ...o,
      descripcion: descripciones[id] ?? o.descripcion,
      noDisponible: readOnly && id !== "certificado" ? SOLO_LECTURA : (motivos[id] ?? o.noDisponible),
    };
  });
  const motivoFraccionado = readOnly ? SOLO_LECTURA : (motivos.fraccionado ?? null);

  const elegir = (o: OpcionEmail) => {
    if (o.noDisponible) return;
    setAbierto(false);
    o.onClick();
  };

  const panel = (
    <div
      className="rounded-xl border overflow-hidden py-1"
      style={{
        background: "var(--tc-card)",
        borderColor: "var(--tc-border)",
        boxShadow: "0 10px 30px -8px rgba(45,36,29,0.18)",
      }}
    >
      {opciones.map((o) => (
        <FilaOpcion key={o.id} opcion={o} onElegir={() => elegir(o)} />
      ))}
      <div className="mx-3 my-1" style={{ borderTop: "1px solid var(--tc-border-soft)" }} />
      <p className="px-3 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>
        Envío a varios alumnos
      </p>
      <FilaOpcion
        opcion={{
          id: "fraccionado",
          etiqueta: "Recordatorio 2.º plazo de la tasa",
          descripcion: descripciones.fraccionado ?? "A todos los de pago fraccionado",
          icono: BellRing,
          tinta: "var(--tc-warn-ink)",
          fondo: "var(--tc-warn-bg)",
          onClick: onRecordatorioFraccionado,
          noDisponible: motivoFraccionado,
        }}
        onElegir={() => {
          if (motivoFraccionado) return;
          setAbierto(false);
          onRecordatorioFraccionado();
        }}
      />
    </div>
  );

  if (compacto) {
    return (
      <MenuCompacto
        abierto={abierto && !disabled}
        onAlternar={() => setAbierto((v) => !v)}
        onCerrar={() => setAbierto(false)}
        disabled={disabled}
        titulo={titulo ?? (alumno ? `Correos para ${alumno}` : "Correos para este alumno")}
        etiqueta={etiqueta ?? "e-Mail's"}
        enBarra={enBarra}
      >
        {panel}
      </MenuCompacto>
    );
  }

  return (
    <div className="relative" onMouseEnter={() => setAbierto(true)} onMouseLeave={() => setAbierto(false)}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={abierto}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40"
        style={{ border: "1px solid var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-card)" }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "var(--tc-bg-panel)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "var(--tc-card)"; }}
      >
        <Mail className="w-4 h-4" style={{ color: "var(--tc-primary)" }} />
        e-Mail's
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {abierto && !disabled && (
        <div className="absolute right-0 top-full w-72" style={{ zIndex: 50 }} role="menu">
          <div className="h-1" />
          {panel}
        </div>
      )}
    </div>
  );
}

const ANCHO_MENU = 288;

/**
 * Versión de fila: botón pequeño «e-Mail's» y el menú en una capa fija sobre la
 * pantalla, debajo del botón o encima si no cabe. Se cierra al pulsar fuera, con
 * Escape o al desplazar la lista.
 */
function MenuCompacto({
  abierto,
  onAlternar,
  onCerrar,
  disabled,
  titulo,
  etiqueta,
  enBarra,
  children,
}: {
  abierto: boolean;
  onAlternar: () => void;
  onCerrar: () => void;
  disabled?: boolean;
  titulo: string;
  etiqueta: string;
  enBarra: boolean;
  children: ReactNode;
}) {
  const botonRef = useRef<HTMLButtonElement>(null);
  const capaRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);

  useLayoutEffect(() => {
    if (!abierto || !botonRef.current) return;
    const r = botonRef.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.right - ANCHO_MENU, window.innerWidth - ANCHO_MENU - 8));
    const cabeDebajo = window.innerHeight - r.bottom > 340;
    setPos(cabeDebajo ? { left, top: r.bottom + 4 } : { left, bottom: window.innerHeight - r.top + 4 });
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      const t = e.target as Node;
      if (botonRef.current?.contains(t) || capaRef.current?.contains(t)) return;
      onCerrar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
    };
    const desplazar = (e: Event) => {
      if (capaRef.current?.contains(e.target as Node)) return;
      onCerrar();
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", desplazar, true);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", desplazar, true);
    };
  }, [abierto, onCerrar]);

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        onClick={onAlternar}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={abierto}
        title={titulo}
        className={
          "inline-flex items-center rounded-md border border-[var(--tc-border)] bg-[var(--tc-card)] font-medium text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)] hover:text-[var(--tc-ink)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap " +
          (enBarra ? "gap-1.5 px-2.5 py-1 text-xs" : "gap-1 px-2 py-1 text-[12px]")
        }
      >
        <Mail className="w-3.5 h-3.5" style={{ color: "var(--tc-primary)" }} />
        {etiqueta}
        <ChevronDown className="w-3 h-3" />
      </button>
      {abierto &&
        createPortal(
          <div
            ref={capaRef}
            role="menu"
            className="fixed"
            style={{ zIndex: 60, width: ANCHO_MENU, left: pos?.left ?? -9999, top: pos?.top, bottom: pos?.bottom }}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}

function FilaOpcion({ opcion: o, onElegir }: { opcion: OpcionEmail; onElegir: () => void }) {
  const Icono = o.icono;
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onElegir}
      disabled={!!o.noDisponible}
      title={o.noDisponible ?? o.descripcion}
      className="w-full text-left px-3 py-2 flex items-center gap-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--tc-bg-panel)]"
    >
      <span
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: o.fondo, color: o.tinta }}
      >
        <Icono className="w-4 h-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium" style={{ color: "var(--tc-ink)" }}>{o.etiqueta}</span>
        <span className="block text-[12px] truncate" style={{ color: "var(--tc-ink-mute)" }}>{o.descripcion}</span>
      </span>
    </button>
  );
}
