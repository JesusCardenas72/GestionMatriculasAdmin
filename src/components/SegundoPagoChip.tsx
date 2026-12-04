import { useState } from "react";
import { CheckCircle2, Clock, X } from "lucide-react";
import { fechaCorta, hoyIso, type SituacionSegundoPago } from "../utils/pagosFraccionados";

interface Props {
  situacion: Exclude<SituacionSegundoPago, null>;
  /** Fecha del pago (YYYY-MM-DD) si está pagado. */
  fecha: string | null;
  readOnly: boolean;
  disabled?: boolean;
  /** `fecha` solo al marcarlo como pagado o al cambiar la fecha. */
  onCambiar: (pagado: boolean, fecha?: string) => void;
}

/**
 * Marca del 2.º pago de la tasa (pago fraccionado) en la carátula de la ficha
 * Local: «Pendiente» → un clic lo da por pagado hoy; ya pagado, se puede
 * cambiar la fecha o quitar la marca (con confirmación).
 */
export default function SegundoPagoChip({ situacion, fecha, readOnly, disabled, onCambiar }: Props) {
  const [quitando, setQuitando] = useState(false);
  const base = "inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap";

  if (situacion === "pendiente") {
    return (
      <button
        type="button"
        onClick={() => onCambiar(true, hoyIso())}
        disabled={readOnly || disabled}
        title={readOnly ? "No disponible en modo Solo Lectura" : "Marcar el 2.º pago como hecho (con fecha de hoy)"}
        className={`${base} px-2.5 py-1 border transition-colors disabled:cursor-not-allowed hover:brightness-95`}
        style={{ fontSize: 12, background: "var(--tc-warn-bg)", color: "var(--tc-warn-ink)", borderColor: "var(--tc-warn-border)" }}
      >
        <Clock className="w-3.5 h-3.5" />
        2.º pago pendiente
      </button>
    );
  }

  if (quitando) {
    return (
      <span className={`${base} gap-1.5`} style={{ fontSize: 12, color: "var(--tc-ink-soft)" }}>
        ¿Quitar el 2.º pago?
        <button
          type="button"
          onClick={() => { setQuitando(false); onCambiar(false); }}
          className="px-2 py-0.5 rounded-md text-white"
          style={{ background: "var(--tc-danger-ink)" }}
        >
          Sí
        </button>
        <button type="button" onClick={() => setQuitando(false)} className="px-1.5 py-0.5 rounded-md" style={{ color: "var(--tc-ink-soft)" }}>
          No
        </button>
      </span>
    );
  }

  return (
    <span
      className={`${base} pl-2.5 pr-1 py-0.5 border`}
      style={{ fontSize: 12, background: "var(--tc-success-bg)", color: "var(--tc-success-ink)", borderColor: "var(--tc-success-border)" }}
      title={fecha ? `2.º pago hecho el ${fechaCorta(fecha)}` : "2.º pago hecho"}
    >
      <CheckCircle2 className="w-3.5 h-3.5" />
      2.º pago
      {readOnly ? (
        <span className="pr-1.5">{fecha ? fechaCorta(fecha) : "hecho"}</span>
      ) : (
        <>
          <input
            type="date"
            aria-label="Fecha del 2.º pago"
            value={fecha ?? ""}
            max={hoyIso()}
            disabled={disabled}
            onChange={(e) => e.target.value && onCambiar(true, e.target.value)}
            className="bg-transparent outline-none tabular-nums"
            style={{ fontSize: 12, color: "inherit", width: 112 }}
          />
          <button
            type="button"
            onClick={() => setQuitando(true)}
            disabled={disabled}
            aria-label="Quitar la marca del 2.º pago"
            title="Quitar la marca: el 2.º pago vuelve a quedar pendiente"
            className="p-0.5 rounded-full hover:bg-[var(--tc-card)]"
          >
            <X className="w-3 h-3" />
          </button>
        </>
      )}
    </span>
  );
}
