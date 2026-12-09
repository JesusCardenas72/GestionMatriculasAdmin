import { useMemo, useState } from "react";
import { AlertCircle, BellRing, CheckCircle2, Loader2, Send, X, XCircle } from "lucide-react";
import type { AppConfig } from "../../../electron/config-store";
import type { MatriculaLocal } from "../../api/types";
import { enviarEmail } from "../../api/email";
import { asuntoRecordatorioSegundoPlazo } from "../../utils/emailAsuntos";
import { buildRecordatorioSegundoPlazoHtml } from "../../utils/emailsAlumno";
import {
  alumnosSegundoPlazo,
  formatoEuros,
  guardarEnviado,
  leerEnviados,
  plazoPorDefecto,
  type AlumnoSegundoPlazo,
} from "../../utils/recordatorioFraccionado";
import { CampoAsunto } from "../CampoAsunto";
import { pagoDe, type PagosFraccionados } from "../../utils/pagosFraccionados";

interface Props {
  config: AppConfig;
  /** Curso escolar del selector de la cabecera («26/27»). */
  curso: string;
  /** Matrículas locales del curso. */
  matriculas: MatriculaLocal[];
  /** Marcas del 2.º pago: quien ya pagó no recibe el recordatorio. */
  pagos: PagosFraccionados;
  onCerrar: () => void;
}

type FiltroDestinatarios = "pendientes" | "todos";

type EstadoEnvio ={ tipo: "ok" } | { tipo: "error"; motivo: string };

/**
 * Envío masivo (última semana de noviembre) del recordatorio del 2.º plazo de
 * la tasa a quienes eligieron pago fraccionado, con el importe de cada uno.
 * Se envía uno a uno; quien ya lo recibió queda marcado en este equipo.
 */
export default function RecordatorioFraccionadoModal({ config, curso, matriculas, pagos, onCerrar }: Props) {
  const [filtro, setFiltro] = useState<FiltroDestinatarios>("pendientes");
  const { alumnos, excluidos } = useMemo(
    () => alumnosSegundoPlazo(matriculas, filtro === "pendientes" ? (m) => !!pagoDe(m, pagos) : () => false),
    [matriculas, pagos, filtro],
  );
  /** Alumnos cuyas matrículas fraccionadas ya tienen el 2.º pago marcado. */
  const clavesPagadas = useMemo(() => {
    const pagadas = new Set(matriculas.filter((m) => pagoDe(m, pagos)).map((m) => m.localId));
    return new Set(alumnos.filter((a) => a.conceptos.every((c) => pagadas.has(c.localId))).map((a) => a.clave));
  }, [matriculas, pagos, alumnos]);
  const [enviadosAntes, setEnviadosAntes] = useState(() => leerEnviados(curso));
  const [marcados, setMarcados] = useState<Set<string>>(
    () => new Set(alumnos.filter((a) => !enviadosAntes[a.clave]).map((a) => a.clave)),
  );
  const [vistaClave, setVistaClave] = useState<string | null>(alumnos[0]?.clave ?? null);

  function cambiarFiltro(nuevo: FiltroDestinatarios) {
    if (nuevo === filtro) return;
    const { alumnos: lista } = alumnosSegundoPlazo(
      matriculas,
      nuevo === "pendientes" ? (m) => !!pagoDe(m, pagos) : () => false,
    );
    setFiltro(nuevo);
    setMarcados(new Set(lista.filter((a) => !enviadosAntes[a.clave]).map((a) => a.clave)));
    setVistaClave(lista[0]?.clave ?? null);
  }
  const [asunto, setAsunto] = useState(asuntoRecordatorioSegundoPlazo(curso));
  const [plazo, setPlazo] = useState(plazoPorDefecto(curso));
  const [nota, setNota] = useState("");
  const [estados, setEstados] = useState<Record<string, EstadoEnvio>>({});
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [totalEnvio, setTotalEnvio] = useState(0);
  const [confirmando, setConfirmando] = useState(false);

  const htmlDe = (a: AlumnoSegundoPlazo) =>
    buildRecordatorioSegundoPlazoHtml({
      nombre: a.nombre,
      apellidos: a.apellidos,
      curso,
      conceptos: a.conceptos,
      segundoPagoTotal: a.segundoPagoTotal,
      plazo: plazo.trim() || plazoPorDefecto(curso),
      notaAdicional: nota,
    });

  const vista = alumnos.find((a) => a.clave === vistaClave) ?? null;
  const seleccionados = alumnos.filter((a) => marcados.has(a.clave));
  const totalOk = Object.values(estados).filter((e) => e.tipo === "ok").length;
  const totalError = Object.values(estados).filter((e) => e.tipo === "error").length;

  const alternar = (clave: string) =>
    setMarcados((s) => {
      const n = new Set(s);
      if (n.has(clave)) n.delete(clave);
      else n.add(clave);
      return n;
    });

  async function enviarTodos() {
    setConfirmando(false);
    setEnviando(true);
    setProgreso(0);
    const lista = seleccionados;
    setTotalEnvio(lista.length);
    for (let i = 0; i < lista.length; i++) {
      const a = lista[i];
      try {
        await enviarEmail(config, {
          email: a.email,
          nombre: `${a.nombre} ${a.apellidos}`.trim(),
          asunto,
          emailHtml: htmlDe(a),
          adjuntos: [],
        });
        const ahora = new Date().toISOString();
        guardarEnviado(curso, a.clave, ahora);
        setEnviadosAntes((e) => ({ ...e, [a.clave]: ahora }));
        setEstados((e) => ({ ...e, [a.clave]: { tipo: "ok" } }));
        setMarcados((s) => { const n = new Set(s); n.delete(a.clave); return n; });
      } catch (e) {
        setEstados((s) => ({ ...s, [a.clave]: { tipo: "error", motivo: (e as Error).message } }));
      }
      setProgreso(i + 1);
    }
    setEnviando(false);
  }

  const etiqueta = "block text-xs font-semibold uppercase tracking-wide mb-1.5";
  const estiloCampo = { borderColor: "var(--tc-border)", background: "var(--tc-bg-panel)", color: "var(--tc-ink)" };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-6 overflow-y-auto" style={{ background: "var(--tc-surface-overlay)" }}>
      <div
        role="dialog"
        aria-label="Recordatorio del 2.º plazo de la tasa"
        className="rounded-2xl shadow-2xl w-full flex flex-col"
        style={{ maxWidth: 1240, height: "calc(100vh - 48px)", background: "var(--tc-surface)", border: "1px solid var(--tc-border)" }}
      >
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--tc-border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--tc-warn-bg)" }}>
              <BellRing className="w-5 h-5" style={{ color: "var(--tc-warn-ink)" }} />
            </div>
            <div>
              <h2 className="text-base font-semibold" style={{ color: "var(--tc-ink)" }}>Recordatorio del 2.º plazo de la tasa · Curso {curso}</h2>
              <p className="text-xs" style={{ color: "var(--tc-ink-mute)" }}>
                Alumnos con pago fraccionado: {alumnos.length} · cada uno recibe su importe (40 % de la tasa)
              </p>
            </div>
          </div>
          <button onClick={onCerrar} disabled={enviando} aria-label="Cerrar" className="p-1.5 rounded-md disabled:opacity-50" style={{ color: "var(--tc-ink-mute)" }}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Ajustes del correo */}
          <div className="w-72 shrink-0 flex flex-col p-5 gap-4 overflow-y-auto" style={{ borderRight: "1px solid var(--tc-border)" }}>
            <fieldset disabled={enviando} className="min-w-0">
              <legend className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Destinatarios</legend>
              <label className="flex items-start gap-2 text-sm mb-1.5 cursor-pointer" style={{ color: "var(--tc-ink)" }}>
                <input
                  type="radio"
                  name="filtro-destinatarios"
                  checked={filtro === "pendientes"}
                  onChange={() => cambiarFiltro("pendientes")}
                  className="mt-1"
                />
                <span>Solo con el 2.º pago pendiente <span className="text-[11px]" style={{ color: "var(--tc-ink-mute)" }}>(quien ya pagó no lo recibe)</span></span>
              </label>
              <label className="flex items-start gap-2 text-sm cursor-pointer" style={{ color: "var(--tc-ink)" }}>
                <input
                  type="radio"
                  name="filtro-destinatarios"
                  checked={filtro === "todos"}
                  onChange={() => cambiarFiltro("todos")}
                  className="mt-1"
                />
                <span>Todos los de pago fraccionado <span className="text-[11px]" style={{ color: "var(--tc-ink-mute)" }}>(pendientes y pagados)</span></span>
              </label>
            </fieldset>
            <CampoAsunto value={asunto} onChange={setAsunto} disabled={enviando} />
            <div>
              <label htmlFor="plazo-pago" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Plazo de pago</label>
              <input
                id="plazo-pago"
                value={plazo}
                onChange={(e) => setPlazo(e.target.value.slice(0, 120))}
                disabled={enviando}
                className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none"
                style={estiloCampo}
              />
              <p className="text-[11px] mt-1 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                Se lee: «…durante <em>{plazo || "…"}</em> debe realizar el pago del 2.º plazo».
              </p>
            </div>
            <div>
              <label htmlFor="nota-pago" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Texto añadido (opcional)</label>
              <textarea
                id="nota-pago"
                value={nota}
                onChange={(e) => setNota(e.target.value.slice(0, 1500))}
                rows={5}
                disabled={enviando}
                className="w-full px-3 py-2 text-sm border rounded-lg focus:outline-none resize-y"
                style={estiloCampo}
                placeholder="Por ejemplo, cómo hacer el pago."
              />
            </div>
            {excluidos.length > 0 && (
              <div className="rounded-xl p-3" style={{ background: "var(--tc-bg-panel)", border: "1px solid var(--tc-border-soft)" }}>
                <p className="text-xs font-semibold mb-1.5" style={{ color: "var(--tc-ink-soft)" }}>
                  Fraccionado, pero no se les envía ({excluidos.length})
                </p>
                <ul className="space-y-1">
                  {excluidos.map((x) => (
                    <li key={x.localId} className="text-[11px] leading-snug" style={{ color: "var(--tc-ink-mute)" }}>
                      <span style={{ color: "var(--tc-ink)" }}>{x.nombre}</span> · {x.ensenanzaCurso} — {x.motivo}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Lista de alumnos */}
          <div className="w-[380px] shrink-0 flex flex-col min-h-0" style={{ borderRight: "1px solid var(--tc-border)" }}>
            <div className="flex items-center justify-between px-4 py-2 text-xs shrink-0" style={{ borderBottom: "1px solid var(--tc-border-soft)", color: "var(--tc-ink-soft)" }}>
              <span>{seleccionados.length} de {alumnos.length} marcados</span>
              <span className="flex gap-3">
                <button type="button" disabled={enviando} className="underline disabled:opacity-50" onClick={() => setMarcados(new Set(alumnos.map((a) => a.clave)))}>Todos</button>
                <button type="button" disabled={enviando} className="underline disabled:opacity-50" onClick={() => setMarcados(new Set())}>Ninguno</button>
              </span>
            </div>
            <ul className="flex-1 overflow-y-auto">
              {alumnos.length === 0 && (
                <li className="p-6 text-sm text-center" style={{ color: "var(--tc-ink-mute)" }}>
                  {filtro === "pendientes"
                    ? "No hay matrículas con pago fraccionado y tasa pendiente en este curso."
                    : "No hay matrículas con pago fraccionado en este curso."}
                </li>
              )}
              {alumnos.map((a) => {
                const estado = estados[a.clave];
                const enviadoEn = enviadosAntes[a.clave];
                return (
                  <li
                    key={a.clave}
                    onClick={() => setVistaClave(a.clave)}
                    className="flex items-start gap-2 px-4 py-2.5 cursor-pointer"
                    style={{
                      borderBottom: "1px solid var(--tc-border-soft)",
                      background: vistaClave === a.clave ? "var(--tc-primary-tint)" : undefined,
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Enviar a ${a.nombre} ${a.apellidos}`}
                      checked={marcados.has(a.clave)}
                      disabled={enviando}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => alternar(a.clave)}
                      className="mt-1"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate" style={{ color: "var(--tc-ink)" }}>
                          {a.apellidos}, {a.nombre}
                        </span>
                        <span className="text-sm font-semibold tabular-nums shrink-0" style={{ color: "var(--tc-warn-ink)" }}>
                          {formatoEuros(a.segundoPagoTotal)}
                        </span>
                      </div>
                      <div className="text-[11px] truncate" style={{ color: "var(--tc-ink-mute)" }}>
                        {a.conceptos.map((c) => c.ensenanzaCurso + (c.ampliacion ? " (ampl.)" : "")).join(" + ")} · {a.email}
                      </div>
                      {clavesPagadas.has(a.clave) && (
                        <div className="text-[11px] mt-0.5 font-medium" style={{ color: "var(--tc-warn-ink)" }}>
                          Ya ha hecho el 2.º pago
                        </div>
                      )}
                      {estado?.tipo === "ok" ? (
                        <div className="flex items-center gap-1 text-[11px] mt-0.5" style={{ color: "var(--tc-success-ink)" }}>
                          <CheckCircle2 className="w-3 h-3" /> Enviado ahora
                        </div>
                      ) : estado?.tipo === "error" ? (
                        <div className="flex items-start gap-1 text-[11px] mt-0.5" style={{ color: "var(--tc-danger-ink)" }} title={estado.motivo}>
                          <XCircle className="w-3 h-3 mt-0.5 shrink-0" /> <span className="line-clamp-2">No salió: {estado.motivo}</span>
                        </div>
                      ) : enviadoEn ? (
                        <div className="flex items-center gap-1 text-[11px] mt-0.5" style={{ color: "var(--tc-success-ink)" }}>
                          <CheckCircle2 className="w-3 h-3" /> Ya enviado el {new Date(enviadoEn).toLocaleDateString("es-ES")}
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Vista previa */}
          <div className="flex-1 overflow-auto p-4" style={{ background: "var(--tc-bg-panel)" }}>
            <p className="text-xs text-center mb-3 font-medium uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>
              Vista previa{vista ? ` · ${vista.nombre} ${vista.apellidos}` : ""}
            </p>
            {vista && (
              <iframe
                srcDoc={htmlDe(vista)}
                title="Vista previa del email"
                className="w-full rounded-xl shadow bg-white"
                style={{ minHeight: 900, border: "1px solid var(--tc-border)" }}
                sandbox="allow-same-origin"
              />
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 shrink-0 rounded-b-2xl" style={{ borderTop: "1px solid var(--tc-border)", background: "var(--tc-bg-panel)" }}>
          <div className="mr-auto text-xs" style={{ color: "var(--tc-ink-soft)" }}>
            {enviando ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Enviando {progreso} de {totalEnvio}…
              </span>
            ) : totalOk + totalError > 0 ? (
              <span className="inline-flex items-center gap-2" style={{ color: totalError ? "var(--tc-danger-ink)" : "var(--tc-success-ink)" }}>
                {totalError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                Enviados: {totalOk}{totalError ? ` · Sin enviar: ${totalError} (siguen marcados para reintentar)` : ""}
              </span>
            ) : null}
          </div>
          {confirmando ? (
            <>
              <span className="text-sm font-medium" style={{ color: "var(--tc-ink)" }}>
                ¿Enviar {seleccionados.length} correo{seleccionados.length === 1 ? "" : "s"}?
              </span>
              <button onClick={() => setConfirmando(false)} className="px-4 py-2 text-sm rounded-lg" style={{ color: "var(--tc-ink-soft)" }}>No</button>
              <button
                onClick={() => void enviarTodos()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm text-white rounded-lg font-semibold shadow-sm"
                style={{ background: "var(--tc-warn-ink)" }}
              >
                <Send className="w-4 h-4" /> Sí, enviar
              </button>
            </>
          ) : (
            <>
              <button onClick={onCerrar} disabled={enviando} className="px-4 py-2 text-sm rounded-lg disabled:opacity-50" style={{ color: "var(--tc-ink-soft)" }}>
                Cerrar
              </button>
              <button
                onClick={() => setConfirmando(true)}
                disabled={enviando || seleccionados.length === 0 || !asunto.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm text-white rounded-lg disabled:opacity-50 font-semibold shadow-sm"
                style={{ background: "var(--tc-warn-ink)" }}
              >
                {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Enviar a {seleccionados.length} alumno{seleccionados.length === 1 ? "" : "s"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
