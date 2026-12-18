import { useMemo, useState, type ReactNode } from "react";
import { AlertCircle, AlertTriangle, Loader2, Receipt, Send, X } from "lucide-react";
import type { AppConfig } from "../../../electron/config-store";
import type { MatriculaLocal } from "../../api/types";
import { enviarEmail } from "../../api/email";
import { calcularTasaCompleta } from "../../utils/ampliacionUtils";
import { asuntoPagoBecaRechazada } from "../../utils/emailAsuntos";
import { buildPagoBecaRechazadaHtml } from "../../utils/emailsAlumno";
import { formatoEuros } from "../../utils/recordatorioFraccionado";
import {
  eleccionInicial,
  escenariosTasa,
  exencionTotalGuardada,
  PLAZO_POR_DEFECTO,
  primerAnoPorDefecto,
  solicitoBeca,
  type EleccionReduccion,
} from "../../utils/tasaBecaRechazada";
import { CampoAsunto } from "../CampoAsunto";
import { CampoDestinatarios, useDestinatarios } from "../CampoDestinatarios";

interface Props {
  config: AppConfig;
  /** Curso escolar del selector de la cabecera («26/27»). */
  curso: string;
  matricula: Pick<
    MatriculaLocal,
    | "nombre"
    | "apellidos"
    | "email"
    | "ensenanzaCurso"
    | "especialidad"
    | "formaPago"
    | "reduccionTasas"
    | "repetidor"
    | "asignaturas"
  >;
  onEnviado: () => void;
  onCancel: () => void;
}

/**
 * Menú e-Mail's › «Pago tasas de becarios rechazados»: a quien solicitó beca y
 * no se la han admitido le dice cuánto pagar (calculadora del formulario web),
 * con el Modelo 046 y cómo rellenarlo. Secretaría marca la reducción que tiene
 * (familia numerosa general, matrícula de honor o las dos); sin marcar nada, el
 * correo lleva un cuadro con todas las posibilidades.
 */
export default function PagoBecaRechazadaModal({ config, curso, matricula: m, onEnviado, onCancel }: Props) {
  const destinatarios = useDestinatarios(m.email ?? "");
  const [asunto, setAsunto] = useState(asuntoPagoBecaRechazada(curso));
  const inicial = eleccionInicial(m.reduccionTasas);
  const [fng, setFng] = useState(!!inicial?.familiaNumerosaGeneral);
  const [mh, setMh] = useState(!!inicial?.matriculaHonor);
  const [ninguna, setNinguna] = useState(false);
  const [primerAno, setPrimerAno] = useState(primerAnoPorDefecto(m.ensenanzaCurso));
  const [plazo, setPlazo] = useState(PLAZO_POR_DEFECTO);
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eleccion: EleccionReduccion = ninguna
    ? { familiaNumerosaGeneral: false, matriculaHonor: false }
    : fng || mh
      ? { familiaNumerosaGeneral: fng, matriculaHonor: mh }
      : null;
  const escenarios = useMemo(() => escenariosTasa(m, primerAno), [m, primerAno]);
  const tasa = eleccion ? calcularTasaCompleta(m, eleccion, primerAno) : null;
  const sePuedeCalcular = escenarios.length > 0;

  const emailHtml = buildPagoBecaRechazadaHtml({
    nombre: m.nombre,
    apellidos: m.apellidos,
    curso,
    ensenanzaCurso: m.ensenanzaCurso,
    especialidad: m.especialidad,
    eleccion,
    tasa,
    escenarios,
    plazo: plazo.trim() || PLAZO_POR_DEFECTO,
    notaAdicional: nota,
  });

  const exencion = exencionTotalGuardada(m.reduccionTasas);
  const motivo =
    (!sePuedeCalcular ? `No se puede calcular la tasa de «${m.ensenanzaCurso}».` : null) ??
    destinatarios.motivo ??
    (!asunto.trim() ? "Escribe el asunto." : null);

  async function enviar() {
    if (motivo) return;
    setEnviando(true);
    setError(null);
    try {
      await enviarEmail(config, {
        email: destinatarios.texto,
        nombre: `${m.nombre} ${m.apellidos}`.trim(),
        asunto,
        emailHtml,
        adjuntos: [],
      });
      onEnviado();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  const etiqueta = "block text-xs font-semibold uppercase tracking-wide mb-1.5";
  const campo = "w-full px-3 py-2 text-sm border rounded-lg focus:outline-none";
  const estiloCampo = { borderColor: "var(--tc-border)", background: "var(--tc-bg-panel)", color: "var(--tc-ink)" };
  const casilla = "flex items-start gap-2 text-sm cursor-pointer";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-6 overflow-y-auto"
      style={{ background: "var(--tc-surface-overlay)" }}
    >
      <div
        role="dialog"
        aria-label="Pago tasas de becarios rechazados"
        className="rounded-2xl shadow-2xl w-full flex flex-col"
        style={{ maxWidth: 1080, maxHeight: "calc(100vh - 48px)", background: "var(--tc-surface)", border: "1px solid var(--tc-border)" }}
      >
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--tc-border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--tc-danger-bg)" }}>
              <Receipt className="w-5 h-5" style={{ color: "var(--tc-danger-ink)" }} />
            </div>
            <div>
              <h2 className="text-base font-semibold" style={{ color: "var(--tc-ink)" }}>Pago tasas de becarios rechazados · Curso {curso}</h2>
              <p className="text-xs" style={{ color: "var(--tc-ink-mute)" }}>
                {m.nombre} {m.apellidos} · {m.ensenanzaCurso}
                {m.especialidad ? ` · ${m.especialidad}` : ""}
              </p>
            </div>
          </div>
          <button onClick={onCancel} disabled={enviando} aria-label="Cerrar" className="p-1.5 rounded-md disabled:opacity-50" style={{ color: "var(--tc-ink-mute)" }}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          <div className="w-80 shrink-0 flex flex-col p-5 gap-4 overflow-y-auto" style={{ borderRight: "1px solid var(--tc-border)" }}>
            {!solicitoBeca(m) && (
              <Aviso>
                Esta matrícula no figura como solicitante de beca (forma de pago: «{m.formaPago || "—"}»). Revisa que es el alumno correcto.
              </Aviso>
            )}
            {exencion && (
              <Aviso>
                Tiene guardada la reducción «{exencion}», que es una exención total: no debería pagar tasa.
              </Aviso>
            )}

            <CampoDestinatarios emailMatricula={m.email ?? ""} destinatarios={destinatarios} disabled={enviando} />
            <CampoAsunto value={asunto} onChange={setAsunto} disabled={enviando} />

            <fieldset disabled={enviando} className="min-w-0">
              <legend className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Reducción de la tasa</legend>
              <label className={casilla + " mb-1.5"} style={{ color: "var(--tc-ink)" }}>
                <input type="checkbox" checked={fng} onChange={(e) => { setFng(e.target.checked); if (e.target.checked) setNinguna(false); }} className="mt-1" />
                <span>Familia numerosa general <span className="text-[12px]" style={{ color: "var(--tc-ink-mute)" }}>(50 %)</span></span>
              </label>
              <label className={casilla + " mb-1.5"} style={{ color: "var(--tc-ink)" }}>
                <input type="checkbox" checked={mh} onChange={(e) => { setMh(e.target.checked); if (e.target.checked) setNinguna(false); }} className="mt-1" />
                <span>Matrícula de honor <span className="text-[12px]" style={{ color: "var(--tc-ink-mute)" }}>(−58 €)</span></span>
              </label>
              <label className={casilla} style={{ color: "var(--tc-ink)" }}>
                <input
                  type="checkbox"
                  checked={ninguna}
                  onChange={(e) => { setNinguna(e.target.checked); if (e.target.checked) { setFng(false); setMh(false); } }}
                  className="mt-1"
                />
                <span>Ninguna <span className="text-[12px]" style={{ color: "var(--tc-ink-mute)" }}>(importe completo)</span></span>
              </label>
              <p className="text-[12px] mt-2 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                {eleccion
                  ? <>A pagar: <strong style={{ color: "var(--tc-ink)" }}>{tasa ? formatoEuros(tasa.total) : "—"}</strong></>
                  : "Sin marcar nada, el correo lleva un cuadro con todas las posibilidades."}
                {(eleccion === null || fng) && " Con familia numerosa general se pide la documentación que la acredita."}
              </p>
            </fieldset>

            <div>
              <label className={casilla} style={{ color: "var(--tc-ink)" }}>
                <input type="checkbox" checked={primerAno} onChange={(e) => setPrimerAno(e.target.checked)} disabled={enviando} className="mt-1" />
                <span>Primer año en el centro <span className="text-[12px]" style={{ color: "var(--tc-ink-mute)" }}>(apertura de expediente)</span></span>
              </label>
              <p className="text-[12px] mt-1.5 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                Se calcula como en el formulario web: curso{m.repetidor ? ", repetición" : ""}, pendientes y convalidadas de esta matrícula.
              </p>
            </div>

            <div>
              <label htmlFor="beca-plazo" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Plazo de pago</label>
              <input
                id="beca-plazo"
                value={plazo}
                onChange={(e) => setPlazo(e.target.value.slice(0, 120))}
                disabled={enviando}
                className={campo}
                style={estiloCampo}
              />
              <p className="text-[12px] mt-1 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                Se lee: «…debe abonar la tasa de matrícula en <em>{plazo || "…"}</em>».
              </p>
            </div>

            <div>
              <label htmlFor="beca-nota" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Texto añadido (opcional)</label>
              <textarea
                id="beca-nota"
                value={nota}
                onChange={(e) => setNota(e.target.value.slice(0, 1500))}
                rows={4}
                disabled={enviando}
                className={`${campo} resize-y`}
                style={estiloCampo}
              />
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4" style={{ background: "var(--tc-bg-panel)" }}>
            <p className="text-xs text-center mb-3 font-medium uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>
              Vista previa del email
            </p>
            <iframe
              srcDoc={emailHtml}
              title="Vista previa del email"
              className="w-full rounded-xl shadow bg-[var(--tc-surface)]"
              style={{ minHeight: 1100, border: "1px solid var(--tc-border)" }}
              sandbox="allow-same-origin"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 shrink-0 rounded-b-2xl" style={{ borderTop: "1px solid var(--tc-border)", background: "var(--tc-bg-panel)" }}>
          {error && (
            <div role="alert" className="mr-auto flex items-start gap-2 text-xs leading-relaxed min-w-0" style={{ color: "var(--tc-danger-ink)" }}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="min-w-0 break-words"><strong>El correo no ha salido.</strong> Motivo: {error}</span>
            </div>
          )}
          <button onClick={onCancel} disabled={enviando} className="px-4 py-2 text-sm rounded-lg disabled:opacity-50" style={{ color: "var(--tc-ink-soft)" }}>
            Cancelar
          </button>
          <button
            onClick={() => void enviar()}
            disabled={enviando || !!motivo}
            title={motivo ?? undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm text-white rounded-lg disabled:opacity-50 font-semibold shadow-sm"
            style={{ background: "var(--tc-warn-ink)" }}
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {error ? "Reintentar envío" : "Enviar correo"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex items-start gap-2 rounded-lg p-2.5 text-[12px] leading-relaxed"
      style={{ background: "var(--tc-warn-bg)", color: "var(--tc-warn-ink)", border: "1px solid var(--tc-border-soft)" }}
    >
      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{children}</span>
    </div>
  );
}
