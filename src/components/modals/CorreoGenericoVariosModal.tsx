import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Paperclip, PenLine, Send, X, XCircle } from "lucide-react";
import type { AppConfig } from "../../../electron/config-store";
import type { MatriculaLocal } from "../../api/types";
import { adjuntoDesdeArchivo, enviarEmail, type AdjuntoEmail } from "../../api/email";
import { asuntoGenerico } from "../../utils/emailAsuntos";
import { buildCorreoGenericoHtml } from "../../utils/emailsAlumno";
import { confirmar } from "../../utils/dialogos";
import { CampoAsunto } from "../CampoAsunto";
import { SelectorAspecto, SelectorPlantilla } from "../PersonalizarCorreo";
import { ICONO_CORREO_POR_DEFECTO, TEMA_CORREO_POR_DEFECTO, type PlantillaCorreo } from "../../utils/temasCorreo";

/** Tipos de archivo que se pueden adjuntar (los mismos que en el correo genérico de un alumno). */
const EXTENSIONES_ADJUNTO = ["pdf", "jpg", "jpeg", "png", "doc", "docx", "xls", "xlsx", "odt", "txt"];
const MAX_ADJUNTOS_MB = 20;
const tamanoMb = (a: AdjuntoEmail) => (a.ContentBytes.length * 3) / 4 / 1024 / 1024;

type EstadoEnvio = { tipo: "ok" } | { tipo: "error"; motivo: string };

export interface DestinatarioGenerico {
  clave: string;
  matricula: MatriculaLocal;
  email: string;
}

/**
 * Un destinatario por alumno: si el mismo alumno tiene dos matrículas marcadas
 * (dos instrumentos, o matrícula y ampliación) con el mismo email, recibe un
 * solo correo, con la ficha de la primera.
 */
export function destinatariosGenerico(matriculas: MatriculaLocal[]): {
  conEmail: DestinatarioGenerico[];
  sinEmail: MatriculaLocal[];
} {
  const vistos = new Set<string>();
  const conEmail: DestinatarioGenerico[] = [];
  const sinEmail: MatriculaLocal[] = [];
  for (const m of matriculas) {
    const email = (m.email ?? "").trim();
    if (!email) {
      sinEmail.push(m);
      continue;
    }
    const clave = `${(m.apellidos ?? "").trim()} ${(m.nombre ?? "").trim()}|${email}`.toLowerCase();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    conEmail.push({ clave, matricula: m, email });
  }
  return { conEmail, sinEmail };
}

/**
 * Correo genérico a varias matrículas (Horarios › Comunicar › Correos, botón
 * «e-Mail's» de las marcadas): un mismo texto y los mismos adjuntos, y cada
 * alumno recibe su propio correo con su nombre. Se envían uno a uno.
 */
export default function CorreoGenericoVariosModal({
  config,
  matriculas,
  onCerrar,
}: {
  config: AppConfig;
  matriculas: MatriculaLocal[];
  onCerrar: () => void;
}) {
  const { conEmail, sinEmail } = useMemo(() => destinatariosGenerico(matriculas), [matriculas]);
  const [marcados, setMarcados] = useState<Set<string>>(() => new Set(conEmail.map((d) => d.clave)));
  const [vistaClave, setVistaClave] = useState<string | null>(conEmail[0]?.clave ?? null);
  const [asunto, setAsunto] = useState(asuntoGenerico());
  const [titulo, setTitulo] = useState("Comunicación de Secretaría");
  const [mensaje, setMensaje] = useState("");
  const [conFicha, setConFicha] = useState(true);
  const [tema, setTema] = useState(TEMA_CORREO_POR_DEFECTO.id);
  const [icono, setIcono] = useState(ICONO_CORREO_POR_DEFECTO);
  const aplicarPlantilla = (p: PlantillaCorreo) => {
    setAsunto(p.asunto || asuntoGenerico());
    setTitulo(p.titulo);
    setMensaje(p.mensaje);
    setConFicha(p.conFicha);
    setTema(p.tema);
    setIcono(p.icono);
  };
  const [adjuntos, setAdjuntos] = useState<AdjuntoEmail[]>([]);
  const [estados, setEstados] = useState<Record<string, EstadoEnvio>>({});
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [totalEnvio, setTotalEnvio] = useState(0);

  const htmlDe = (m: MatriculaLocal) =>
    buildCorreoGenericoHtml({
      nombre: m.nombre,
      apellidos: m.apellidos,
      ensenanzaCurso: m.ensenanzaCurso,
      especialidad: m.especialidad,
      titulo,
      mensaje,
      conFicha,
      tema,
      icono,
    });

  const vista = conEmail.find((d) => d.clave === vistaClave) ?? null;
  const elegidos = conEmail.filter((d) => marcados.has(d.clave));
  const totalMb = adjuntos.reduce((s, a) => s + tamanoMb(a), 0);
  const totalOk = Object.values(estados).filter((e) => e.tipo === "ok").length;
  const totalError = Object.values(estados).filter((e) => e.tipo === "error").length;
  const motivo =
    (elegidos.length === 0 ? "Marca al menos un destinatario." : null) ??
    (!asunto.trim() ? "Escribe el asunto." : null) ??
    (!mensaje.trim() ? "Escribe el mensaje." : null) ??
    (totalMb > MAX_ADJUNTOS_MB ? `Los adjuntos superan ${MAX_ADJUNTOS_MB} MB.` : null);

  const alternar = (clave: string) =>
    setMarcados((s) => {
      const n = new Set(s);
      if (n.has(clave)) n.delete(clave);
      else n.add(clave);
      return n;
    });

  async function anadirAdjunto() {
    const archivo = await window.adminAPI.informe.seleccionarArchivo(EXTENSIONES_ADJUNTO);
    if (!archivo) return;
    setAdjuntos((a) =>
      a.some((x) => x.Name === archivo.fileName)
        ? a
        : [...a, adjuntoDesdeArchivo({ nombre: archivo.fileName, base64: archivo.base64 })],
    );
  }

  async function enviarTodos() {
    if (motivo) return;
    const lista = elegidos;
    const ok = await confirmar(
      `¿Enviar el correo a ${lista.length} ${lista.length === 1 ? "alumno" : "alumnos"}?\n\nCada uno recibe su propio correo, con su nombre. Se envían uno a uno.`,
      { aceptar: `Enviar a ${lista.length}` },
    );
    if (!ok) return;
    setEnviando(true);
    setProgreso(0);
    setTotalEnvio(lista.length);
    for (let i = 0; i < lista.length; i++) {
      const d = lista[i];
      try {
        await enviarEmail(config, {
          email: d.email,
          nombre: `${d.matricula.nombre} ${d.matricula.apellidos}`.trim(),
          asunto,
          emailHtml: htmlDe(d.matricula),
          adjuntos,
        });
        setEstados((e) => ({ ...e, [d.clave]: { tipo: "ok" } }));
        setMarcados((s) => {
          const n = new Set(s);
          n.delete(d.clave);
          return n;
        });
      } catch (e) {
        setEstados((s) => ({ ...s, [d.clave]: { tipo: "error", motivo: (e as Error).message } }));
      }
      setProgreso(i + 1);
    }
    setEnviando(false);
  }

  const etiqueta = "block text-xs font-semibold uppercase tracking-wide mb-1.5";
  const campo = "w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2";
  const estiloCampo = { borderColor: "var(--tc-border)", background: "var(--tc-bg-panel)", color: "var(--tc-ink)" };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-6 overflow-y-auto"
      style={{ background: "var(--tc-surface-overlay)" }}
    >
      <div
        role="dialog"
        aria-label="Correo genérico a varios alumnos"
        className="rounded-2xl shadow-2xl w-full flex flex-col"
        style={{ maxWidth: 1240, height: "calc(100vh - 48px)", background: "var(--tc-surface)", border: "1px solid var(--tc-border)" }}
      >
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--tc-border)" }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--tc-primary-tint)" }}>
              <PenLine className="w-5 h-5" style={{ color: "var(--tc-primary)" }} />
            </div>
            <div>
              <h2 className="text-base font-semibold" style={{ color: "var(--tc-ink)" }}>Correo genérico a varios alumnos</h2>
              <p className="text-xs" style={{ color: "var(--tc-ink-mute)" }}>
                {conEmail.length} con email{sinEmail.length > 0 ? ` · ${sinEmail.length} sin email (no recibirán nada)` : ""}
              </p>
            </div>
          </div>
          <button onClick={onCerrar} disabled={enviando} aria-label="Cerrar" className="p-1.5 rounded-md disabled:opacity-50" style={{ color: "var(--tc-ink-mute)" }}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Texto y adjuntos */}
          <div className="w-80 shrink-0 flex flex-col p-5 gap-4 overflow-y-auto" style={{ borderRight: "1px solid var(--tc-border)" }}>
            <SelectorPlantilla
              valores={{ titulo, asunto, mensaje, conFicha, tema, icono }}
              onAplicar={aplicarPlantilla}
              disabled={enviando}
            />
            <CampoAsunto value={asunto} onChange={setAsunto} disabled={enviando} />
            <div>
              <label htmlFor="varios-titulo" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Título del correo</label>
              <input
                id="varios-titulo"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value.slice(0, 80))}
                disabled={enviando}
                className={campo}
                style={estiloCampo}
              />
            </div>
            <div>
              <label htmlFor="varios-mensaje" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Mensaje</label>
              <p className="text-xs mb-2 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                El saludo con el nombre de cada alumno («Estimado/a …») y la firma de Secretaría se ponen solos.
              </p>
              <textarea
                id="varios-mensaje"
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value.slice(0, 5000))}
                rows={10}
                autoFocus
                disabled={enviando}
                className={`${campo} resize-y leading-relaxed`}
                style={estiloCampo}
                placeholder="Le informamos de que…"
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: "var(--tc-ink-soft)" }}>
              <input type="checkbox" checked={conFicha} onChange={(e) => setConFicha(e.target.checked)} disabled={enviando} />
              Incluir la ficha con la enseñanza y especialidad de cada uno
            </label>
            <SelectorAspecto tema={tema} icono={icono} onTema={setTema} onIcono={setIcono} disabled={enviando} />
            <div>
              <span className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Adjuntos para todos (opcional)</span>
              {adjuntos.map((a) => (
                <div key={a.Name} className="flex items-center gap-2 text-xs mb-1" style={{ color: "var(--tc-ink)" }}>
                  <Paperclip className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--tc-primary)" }} />
                  <span className="truncate flex-1" title={a.Name}>{a.Name}</span>
                  <span className="tabular-nums" style={{ color: "var(--tc-ink-mute)" }}>{Math.max(1, Math.round(tamanoMb(a) * 1024))} KB</span>
                  <button
                    type="button"
                    onClick={() => setAdjuntos((l) => l.filter((x) => x.Name !== a.Name))}
                    disabled={enviando}
                    aria-label={`Quitar ${a.Name}`}
                    className="p-0.5 rounded"
                    style={{ color: "var(--tc-ink-mute)" }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => void anadirAdjunto()}
                disabled={enviando}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-50"
                style={{ borderColor: "var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-card)" }}
              >
                <Paperclip className="w-3.5 h-3.5" />
                Añadir archivo…
              </button>
              <p className="text-[11px] mt-2 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
                El PDF de cada matrícula no se adjunta aquí: para eso usa el correo genérico de su ficha.
              </p>
            </div>
          </div>

          {/* Destinatarios */}
          <div className="w-80 shrink-0 flex flex-col min-h-0" style={{ borderRight: "1px solid var(--tc-border)" }}>
            <p className="px-4 pt-4 pb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--tc-ink-soft)" }}>
              Destinatarios ({elegidos.length} de {conEmail.length})
            </p>
            <ul className="flex-1 overflow-y-auto px-2 pb-2">
              {conEmail.map((d) => {
                const est = estados[d.clave];
                return (
                  <li key={d.clave}>
                    <div
                      className={
                        "flex items-start gap-2 px-2 py-1.5 rounded-lg cursor-pointer " +
                        (d.clave === vistaClave ? "bg-[var(--tc-primary-tint)]" : "hover:bg-[var(--tc-bg-panel)]")
                      }
                      onClick={() => setVistaClave(d.clave)}
                    >
                      <input
                        type="checkbox"
                        aria-label={`${d.matricula.apellidos}, ${d.matricula.nombre}`}
                        checked={marcados.has(d.clave)}
                        onChange={() => alternar(d.clave)}
                        onClick={(e) => e.stopPropagation()}
                        disabled={enviando}
                        className="mt-0.5"
                      />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm truncate" style={{ color: "var(--tc-ink)" }}>
                          {d.matricula.apellidos}, {d.matricula.nombre}
                        </span>
                        <span className="block text-[11px] truncate" style={{ color: "var(--tc-ink-mute)" }}>{d.email}</span>
                      </span>
                      {est?.tipo === "ok" && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "var(--tc-success-ink)" }} aria-label="Enviado" />}
                      {est?.tipo === "error" && (
                        <span title={est.motivo}>
                          <XCircle className="w-4 h-4 shrink-0" style={{ color: "var(--tc-danger-ink)" }} aria-label="No ha salido" />
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
              {sinEmail.map((m) => (
                <li key={m.localId} className="px-2 py-1.5 text-[12px]" style={{ color: "var(--tc-warn-ink)" }}>
                  {m.apellidos}, {m.nombre} · sin email
                </li>
              ))}
            </ul>
          </div>

          {/* Vista previa */}
          <div className="flex-1 overflow-auto p-4" style={{ background: "var(--tc-bg-panel)" }}>
            <p className="text-xs text-center mb-3 font-medium uppercase tracking-wide" style={{ color: "var(--tc-ink-mute)" }}>
              Vista previa{vista ? ` · ${vista.matricula.nombre} ${vista.matricula.apellidos}` : ""}
            </p>
            {vista && (
              <iframe
                srcDoc={htmlDe(vista.matricula)}
                title="Vista previa del email"
                className="w-full rounded-xl shadow bg-[var(--tc-surface)]"
                style={{ minHeight: 620, border: "1px solid var(--tc-border)" }}
                sandbox="allow-same-origin"
              />
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 shrink-0 rounded-b-2xl" style={{ borderTop: "1px solid var(--tc-border)", background: "var(--tc-bg-panel)" }}>
          <div className="mr-auto text-xs flex items-center gap-2 min-w-0" style={{ color: "var(--tc-ink-soft)" }}>
            {enviando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Enviando {progreso} de {totalEnvio}…
              </>
            ) : totalOk + totalError > 0 ? (
              <>
                {totalOk > 0 && <span style={{ color: "var(--tc-success-ink)" }}>{totalOk} enviados.</span>}
                {totalError > 0 && (
                  <span className="flex items-center gap-1" style={{ color: "var(--tc-danger-ink)" }}>
                    <AlertCircle className="w-3.5 h-3.5" /> {totalError} no han salido (siguen marcados: puedes reintentar).
                  </span>
                )}
              </>
            ) : null}
          </div>
          <button onClick={onCerrar} disabled={enviando} className="px-4 py-2 text-sm rounded-lg disabled:opacity-50" style={{ color: "var(--tc-ink-soft)" }}>
            {totalOk > 0 ? "Cerrar" : "Cancelar"}
          </button>
          <button
            onClick={() => void enviarTodos()}
            disabled={enviando || !!motivo}
            title={motivo ?? undefined}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm text-white rounded-lg disabled:opacity-50 font-semibold shadow-sm"
            style={{ background: "var(--tc-primary)" }}
          >
            {enviando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Enviar a {elegidos.length} {elegidos.length === 1 ? "alumno" : "alumnos"}
          </button>
        </div>
      </div>
    </div>
  );
}
