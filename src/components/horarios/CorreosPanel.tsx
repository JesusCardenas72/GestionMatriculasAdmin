import { useMemo, type ReactNode } from "react";
import { Group, Panel, Separator, useDefaultLayout } from "react-resizable-panels";
import {
  AlertCircle,
  CheckSquare,
  History,
  ListChecks,
  Mail,
  MailCheck,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import type { EstadoTramite, MatriculaLocal } from "../../api/types";
import type { FormatoHorario, HorarioAlumno } from "../../horarios/types";
import { buildCursoLabel } from "../../horarios/types";
import {
  FILTROS_CORREOS,
  contarPorFiltro,
  cumpleFiltroCorreos,
  type CriteriosFiltro,
  type FiltroCorreos,
} from "../../utils/filtrosHorarios";
import { compararOrden, cumpleFiltrosLocal, cumpleFiltrosSinMatricula } from "../../utils/filtrosLocal";
import { construirFilasComunicar, datosOrdenFila, type FilaComunicar } from "../../utils/filasComunicar";
import type { PagosFraccionados } from "../../utils/pagosFraccionados";
import { BuscadorLocal, CapsulaFiltrosLocal, useFiltrosLocal } from "../FiltrosLocal";
import MenuEmails from "../MenuEmails";
import { FiltroSegmentado, SelectorFormato } from "./ControlesHorarios";

/** Correos del menú «e-Mail's» de Local que se pueden pedir desde una fila. */
export type TipoCorreoFila = "generico" | "situacion" | "horario" | "certificado";
/** Lo mismo para varias filas marcadas (más el recordatorio del 2.º plazo solo a ellas). */
export type TipoCorreoVarios = TipoCorreoFila | "fraccionado";

/** Las plazas fantasma no reciben correos: no se pueden marcar. */
const marcable = (f: FilaComunicar) => !f.matricula?.esTemporal;

/** Filtro de envío del horario aplicado a una fila (con o sin horario). */
function cumpleFiltroFila(f: FilaComunicar, filtro: FiltroCorreos, c: CriteriosFiltro): boolean {
  if (filtro === "sinHorario") return !f.horario;
  if (f.horario) return cumpleFiltroCorreos(f.horario, filtro, c);
  switch (filtro) {
    case "todos":
      return true;
    case "sinEmail":
      return !f.email;
    case "nuevos":
      return !!f.matricula && !f.matricula.esTemporal && !!f.matricula.sustituyeATemporalId;
    default:
      return false;
  }
}

/** Dónde busca el buscador: nombre (en los dos órdenes), DNI, email, curso y especialidad. */
const textoBusqueda = (f: FilaComunicar) =>
  [f.matricula?.nombre, f.matricula?.apellidos, f.nombre, f.horario?.nombre, f.matricula?.dni, f.email, f.ensenanzaCurso, f.especialidad]
    .filter(Boolean)
    .join(" ");

const SIN_LOCAL = "Este horario no casa con ninguna matrícula de Local";

/** Paneles de la cabecera de filtros (el ancho elegido se recuerda en este equipo). */
const PANEL_BUSCAR = "buscar";
const PANEL_FILTRAR = "filtrar";

/** Rótulo pequeño de cada bloque de la cabecera de filtros. */
function Rotulo({ icono, children }: { icono: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--tc-ink-mute)]">
      {icono}
      {children}
    </p>
  );
}

/**
 * «3 · Comunicar › Correos»: a la izquierda, las matrículas de Local (con los
 * mismos filtros y órdenes que la pestaña Local) y, en cada una, su estado de
 * envío del horario y el menú «e-Mail's» con los mismos correos que la ficha
 * Local; a la derecha, el panel de envío del horario (selección, atajos,
 * formato y botones).
 *
 * Las plazas fantasma de la carga no llegan aquí, y quien no tiene email nunca
 * recibe correo (lo filtra también quien abre la ventana de envío). Solo se
 * pueden marcar para el envío del horario las filas que tienen horario.
 */
export function CorreosPanel({
  alumnos,
  matriculas,
  curso,
  pagos,
  criterios,
  fechaEnvio,
  seleccionados,
  onCambiarSeleccion,
  filtro,
  onCambiarFiltro,
  formato,
  onCambiarFormato,
  cobertura,
  onVerCobertura,
  onEnviar,
  historico,
  onVolverActual,
  error,
  readOnly,
  estadoEnNube,
  onCorreo,
  onCorreoVarios,
  onRecordatorioFraccionado,
}: {
  /** Alumnado real de la carga (sin plazas fantasma). */
  alumnos: HorarioAlumno[];
  /** Matrículas de Local del curso. */
  matriculas: MatriculaLocal[];
  curso: string;
  pagos: PagosFraccionados;
  criterios: CriteriosFiltro;
  /** Fecha ISO del último envío correcto, si lo hay. */
  fechaEnvio: (a: HorarioAlumno) => string | undefined;
  seleccionados: Set<string>;
  onCambiarSeleccion: (s: Set<string>) => void;
  filtro: FiltroCorreos;
  onCambiarFiltro: (f: FiltroCorreos) => void;
  formato: FormatoHorario;
  onCambiarFormato: (f: FormatoHorario) => void;
  cobertura: { recibidos: number; total: number };
  onVerCobertura: () => void;
  onEnviar: (claves: string[]) => void;
  historico: boolean;
  onVolverActual: () => void;
  error: string | null;
  readOnly: boolean;
  /** Estado de la matrícula en la nube (null: aún no lo tiene; sin correo de situación). */
  estadoEnNube: (m: MatriculaLocal) => EstadoTramite | null;
  onCorreo: (tipo: TipoCorreoFila, fila: FilaComunicar) => void;
  /** Botón «e-Mail's» de las marcadas: el mismo correo para todas las filas marcadas. */
  onCorreoVarios: (tipo: TipoCorreoVarios, filas: FilaComunicar[]) => void;
  onRecordatorioFraccionado: () => void;
}) {
  const filas = useMemo(() => construirFilasComunicar(alumnos, matriculas), [alumnos, matriculas]);
  const filtrosLocal = useFiltrosLocal({ matriculas, curso, pagos, cursosEspecialidades: filas });
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: "panel-correos-filtros",
    storage: localStorage,
    panelIds: [PANEL_BUSCAR, PANEL_FILTRAR],
  });
  const { filtros, ctx } = filtrosLocal;

  // Filas que pasan los filtros de Local (los números del filtro de envío salen de aquí).
  const base = useMemo(
    () =>
      filas.filter((f) =>
        f.matricula
          ? cumpleFiltrosLocal(f.matricula, filtros, ctx, textoBusqueda(f))
          : cumpleFiltrosSinMatricula({ texto: textoBusqueda(f), ensenanzaCurso: f.ensenanzaCurso, especialidad: f.especialidad }, filtros),
      ),
    [filas, filtros, ctx],
  );
  const cuenta = useMemo(
    () => contarPorFiltro(base, FILTROS_CORREOS, (f, fc) => cumpleFiltroFila(f, fc, criterios)),
    [base, criterios],
  );
  const visibles = useMemo(
    () =>
      base
        .filter((f) => cumpleFiltroFila(f, filtro, criterios))
        .sort((a, b) => compararOrden(datosOrdenFila(a), datosOrdenFila(b), filtros.orden)),
    [base, filtro, criterios, filtros.orden],
  );
  const pendientes = useMemo(
    () => alumnos.filter((a) => cumpleFiltroCorreos(a, "pendientes", criterios)),
    [alumnos, criterios],
  );
  const nuevosSinEnviar = useMemo(
    () => pendientes.filter((a) => criterios.esNuevo(a)),
    [pendientes, criterios],
  );
  const conEmail = useMemo(() => alumnos.filter((a) => (a.email ?? "").trim()), [alumnos]);

  const elegidos = alumnos.filter((a) => seleccionados.has(a.clave));
  const elegidosConEmail = elegidos.filter((a) => (a.email ?? "").trim());
  const elegidosSinEmail = elegidos.length - elegidosConEmail.length;

  // Las marcas son por fila (la clave del horario o, sin horario, `m:<localId>`):
  // el envío del horario usa las que tienen horario y el botón «e-Mail's» de las
  // marcadas, todas. Siguen marcadas aunque un filtro las oculte.
  const marcadas = useMemo(() => filas.filter((f) => seleccionados.has(f.id)), [filas, seleccionados]);
  const visiblesMarcables = visibles.filter(marcable);
  const todosVisiblesElegidos =
    visiblesMarcables.length > 0 && visiblesMarcables.every((f) => seleccionados.has(f.id));
  const alternarVisibles = () => {
    const s = new Set(seleccionados);
    if (todosVisiblesElegidos) visiblesMarcables.forEach((f) => s.delete(f.id));
    else visiblesMarcables.forEach((f) => s.add(f.id));
    onCambiarSeleccion(s);
  };
  const marcadasSinHorario = marcadas.filter((f) => !f.horario).length;
  const alternarUno = (clave: string) => {
    const s = new Set(seleccionados);
    if (s.has(clave)) s.delete(clave);
    else s.add(clave);
    onCambiarSeleccion(s);
  };
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });

  return (
    <div className="flex-1 flex overflow-hidden min-h-0">
      {/* ── Lista de matrículas ─────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col bg-[var(--tc-card)] border-r border-[var(--tc-border)]">
        {/* Cabecera de filtros en dos columnas; el separador se arrastra para repartir el ancho. */}
        <div className="border-b border-[var(--tc-border)] bg-[var(--tc-card)]">
          <Group
            orientation="horizontal"
            id="panel-correos-filtros"
            defaultLayout={defaultLayout}
            onLayoutChanged={onLayoutChanged}
          >
            {/* Izquierda: buscar y acotar por Curso / Especialidad */}
            <Panel id={PANEL_BUSCAR} defaultSize="34%" minSize="220px">
              <div className="p-3 space-y-2">
                <Rotulo icono={<Search className="w-3 h-3" />}>Buscar</Rotulo>
                <BuscadorLocal estado={filtrosLocal} placeholder="Buscar alumno, DNI, email, curso o especialidad…" />
              </div>
            </Panel>
            <Separator
              title="Arrastra para dar más ancho a un lado o al otro"
              className="group relative w-3 flex items-stretch justify-center cursor-col-resize"
            >
              <div className="w-px my-3 bg-[var(--tc-border)] group-hover:bg-[var(--tc-primary-border)] transition-colors" />
              <div className="absolute top-1/2 -translate-y-1/2 flex gap-0.5 px-0.5 py-1 rounded-full bg-[var(--tc-card)] border border-[var(--tc-border)] group-hover:border-[var(--tc-primary-border)] transition-colors">
                <div className="w-0.5 h-3.5 rounded-full bg-[var(--tc-ink-mute)] opacity-50 group-hover:opacity-100" />
                <div className="w-0.5 h-3.5 rounded-full bg-[var(--tc-ink-mute)] opacity-50 group-hover:opacity-100" />
              </div>
            </Separator>
            {/* Derecha: ordenar y filtrar, envío del horario y acciones sobre la lista */}
            <Panel id={PANEL_FILTRAR} minSize="280px">
              <div className="p-3 space-y-2.5">
                <div className="space-y-2">
                  <Rotulo icono={<SlidersHorizontal className="w-3 h-3" />}>Ordenar y filtrar</Rotulo>
                  <CapsulaFiltrosLocal estado={filtrosLocal} redondeo="rounded-2xl" />
                </div>
                <div className="space-y-2">
                  <Rotulo icono={<MailCheck className="w-3 h-3" />}>Envío del horario</Rotulo>
                  <FiltroSegmentado
                    etiqueta="Filtrar por envío del horario"
                    valor={filtro}
                    onCambiar={onCambiarFiltro}
                    opciones={[
                      { id: "todos", texto: "Todos", n: cuenta.todos },
                      { id: "pendientes", texto: "Pendientes", n: cuenta.pendientes, titulo: "Con horario y email, y sin ningún envío todavía" },
                      { id: "enviados", texto: "Enviados", n: cuenta.enviados },
                      { id: "sinEmail", texto: "Sin email", n: cuenta.sinEmail, titulo: "No se les puede enviar: falta el email en Local" },
                      { id: "nuevos", texto: "Nuevos", n: cuenta.nuevos, titulo: "Matriculados que sustituyeron a un alumno fantasma" },
                      { id: "sinHorario", texto: "Sin horario", n: cuenta.sinHorario, titulo: "Matrículas de Local que no tienen horario en la carga" },
                    ]}
                  />
                </div>
                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--tc-border-soft)]">
                  <span className="inline-flex items-baseline gap-1 text-[12px] text-[var(--tc-ink-soft)] tabular-nums">
                    {visibles.length === filas.length ? (
                      <>
                        <strong className="text-[14px] text-[var(--tc-ink)]">{filas.length}</strong> matrículas
                      </>
                    ) : (
                      <>
                        <strong className="text-[14px] text-[var(--tc-ink)]">{visibles.length}</strong> de {filas.length}
                      </>
                    )}
                  </span>
                  <span className="ml-auto flex items-center gap-2 flex-wrap justify-end">
                    <button
                      type="button"
                      onClick={alternarVisibles}
                      disabled={visiblesMarcables.length === 0}
                      title="Marca (o quita) todas las matrículas que se ven con estos filtros"
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
                    >
                      {todosVisiblesElegidos ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[var(--tc-primary)]" />
                      ) : (
                        <Square className="w-3.5 h-3.5" />
                      )}
                      {todosVisiblesElegidos
                        ? `Quitar estos (${visiblesMarcables.length})`
                        : `Marcar estos (${visiblesMarcables.length})`}
                    </button>
                    <MenuEmails
                      compacto
                      enBarra
                      readOnly={readOnly}
                      disabled={marcadas.length === 0}
                      etiqueta={marcadas.length > 0 ? `e-Mail's · ${marcadas.length} marcada${marcadas.length === 1 ? "" : "s"}` : "e-Mail's de las marcadas"}
                      titulo={marcadas.length > 0 ? "Enviar el mismo correo a todas las matrículas marcadas" : "Marca varias matrículas para enviarles el mismo correo"}
                      descripciones={{
                        generico: "El mismo mensaje, un correo a cada uno",
                        situacion: "Una detrás de otra, cada una con su ventana",
                        horario: "Su horario a las marcadas que lo tienen",
                        certificado: "Uno detrás de otro, para imprimir o guardar",
                        fraccionado: "Solo a las marcadas de pago fraccionado",
                      }}
                      motivos={{
                        generico: marcadas.some((f) => f.matricula) ? null : "Ninguna de las marcadas está en Local",
                        situacion: marcadas.some((f) => f.matricula && estadoEnNube(f.matricula) != null)
                          ? null
                          : "Ninguna de las marcadas tiene estado en la nube",
                        horario: marcadas.some((f) => f.horario) ? null : "Ninguna de las marcadas tiene horario cargado",
                        fraccionado: marcadas.some((f) => f.matricula) ? null : "Ninguna de las marcadas está en Local",
                      }}
                      onGenerico={() => onCorreoVarios("generico", marcadas)}
                      onSituacion={() => onCorreoVarios("situacion", marcadas)}
                      onHorario={() => onCorreoVarios("horario", marcadas)}
                      onCertificadoHorario={() => onCorreoVarios("certificado", marcadas)}
                      onRecordatorioFraccionado={() => onCorreoVarios("fraccionado", marcadas)}
                    />
                  </span>
                </div>
              </div>
            </Panel>
          </Group>
        </div>

        <ul className="flex-1 overflow-y-auto">
          {visibles.map((f) => {
            const h = f.horario;
            const m = f.matricula;
            const marcado = seleccionados.has(f.id);
            const enviadoEl = h ? fechaEnvio(h) : undefined;
            const nuevo = h ? criterios.esNuevo(h) : !!m && !m.esTemporal && !!m.sustituyeATemporalId;
            const idCasilla = `correo-${f.id}`;
            return (
              <li key={f.id} className="border-b border-[var(--tc-border-soft)]">
                <div
                  className={
                    "flex items-start gap-3 px-4 py-2 transition " +
                    (marcado ? "bg-[var(--tc-primary-tint)]" : "hover:bg-[var(--tc-bg-panel)]")
                  }
                >
                  <input
                    id={idCasilla}
                    type="checkbox"
                    checked={marcado}
                    disabled={!marcable(f)}
                    onChange={() => alternarUno(f.id)}
                    aria-label={f.nombre}
                    title={marcable(f) ? undefined : "Las plazas fantasma no reciben correos"}
                    className="mt-1 w-4 h-4 accent-[var(--tc-primary)] disabled:opacity-30"
                  />
                  <label htmlFor={idCasilla} className={"flex-1 min-w-0 " + (marcable(f) ? "cursor-pointer" : "")}>
                    <span className="flex items-center gap-1.5 text-sm font-medium text-[var(--tc-ink)] min-w-0">
                      {m?.nOrden != null && (
                        <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[var(--tc-ink-mute)]">
                          Nº {m._nOrdenDisplay ?? m.nOrden}
                        </span>
                      )}
                      <span className="truncate">{f.nombre || "—"}</span>
                      {nuevo && (
                        <Etiqueta clase="bg-orange-100 text-orange-700 border-orange-200" titulo="Alumno nuevo (sustituyó a un alumno fantasma)">
                          NUEVO
                        </Etiqueta>
                      )}
                      {m?.esTemporal && (
                        <Etiqueta clase="bg-orange-100 text-orange-700 border-orange-200" titulo="Plaza fantasma: nunca recibe correo">
                          FANTASMA
                        </Etiqueta>
                      )}
                      {m?.anulacion && (
                        <Etiqueta clase="bg-[var(--tc-danger-bg)] text-[var(--tc-danger-ink)] border-[var(--tc-danger-border)]" titulo="Matrícula anulada">
                          ANULADA
                        </Etiqueta>
                      )}
                      {m?.ampliacion && (
                        <Etiqueta clase="bg-[var(--tc-violet-bg)] text-[var(--tc-violet-ink)] border-[var(--tc-violet-border)]" titulo="Ampliación de matrícula">
                          AMPLIACIÓN
                        </Etiqueta>
                      )}
                      {!m && (
                        <Etiqueta clase="bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]" titulo={SIN_LOCAL}>
                          SIN LOCAL
                        </Etiqueta>
                      )}
                    </span>
                    <span className="block text-[12px] text-[var(--tc-ink-soft)] truncate">
                      {buildCursoLabel(f.ensenanzaCurso, f.especialidad) || "—"}
                      {f.email ? <span className="text-[var(--tc-primary)]"> · {f.email}</span> : null}
                    </span>
                  </label>
                  <span className="shrink-0 mt-0.5 flex items-center gap-2">
                    {!h ? (
                      <Estado clase="bg-[var(--tc-bg-panel)] text-[var(--tc-ink-soft)] border-[var(--tc-border)]">Sin horario</Estado>
                    ) : enviadoEl ? (
                      <span
                        title={`Horario enviado el ${new Date(enviadoEl).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}`}
                      >
                        <Estado clase="bg-[var(--tc-success-bg)] text-[var(--tc-success-ink)] border-[var(--tc-success-border)]">
                          Enviado {fmt(enviadoEl)}
                        </Estado>
                      </span>
                    ) : f.email ? (
                      <Estado clase="bg-[var(--tc-info-bg)] text-[var(--tc-info-ink)] border-[var(--tc-info-border)]">Pendiente</Estado>
                    ) : (
                      <Estado clase="bg-[var(--tc-warn-bg)] text-[var(--tc-warn-ink)] border-[var(--tc-warn-border)]">Sin email</Estado>
                    )}
                    {!m?.esTemporal && (
                      <MenuEmails
                        compacto
                        alumno={f.nombre}
                        readOnly={readOnly}
                        sinMatricula={m ? null : SIN_LOCAL}
                        onGenerico={() => onCorreo("generico", f)}
                        onSituacion={m && estadoEnNube(m) != null ? () => onCorreo("situacion", f) : null}
                        onHorario={() => onCorreo("horario", f)}
                        onCertificadoHorario={() => onCorreo("certificado", f)}
                        onRecordatorioFraccionado={onRecordatorioFraccionado}
                      />
                    )}
                  </span>
                </div>
              </li>
            );
          })}
          {visibles.length === 0 && (
            <li className="text-sm text-[var(--tc-ink-mute)] text-center mt-8">Nadie cumple estos filtros.</li>
          )}
        </ul>
      </div>

      {/* ── Panel de envío ───────────────────────────────────────────────── */}
      <aside aria-label="Envío por email" className="w-80 shrink-0 overflow-y-auto bg-[var(--tc-bg)] p-4 space-y-4">
        {historico && (
          <div className="rounded-lg border border-[var(--tc-warn-border)] bg-[var(--tc-warn-bg)] px-3 py-2.5 text-[12px] text-[var(--tc-warn-ink)] space-y-2">
            <p className="flex items-start gap-1.5">
              <History className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Estás viendo un horario histórico. Los envíos deben hacerse sobre la carga actual.
            </p>
            <button
              type="button"
              onClick={onVolverActual}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-600 text-white font-semibold hover:bg-amber-700"
            >
              <RotateCcw className="w-3 h-3" /> Volver a la carga actual
            </button>
          </div>
        )}

        <section className="rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--tc-ink)] flex items-center gap-1.5">
            <Mail className="w-4 h-4 text-[var(--tc-primary)]" /> Envío por email
          </h3>
          <p className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-[var(--tc-ink)]">{elegidos.length}</span>
            <span className="text-sm text-[var(--tc-ink-soft)]">
              {elegidos.length === 1 ? "alumno marcado con horario" : "alumnos marcados con horario"}
            </span>
            {marcadas.length > 0 && (
              <button
                type="button"
                onClick={() => onCambiarSeleccion(new Set())}
                title="Quitar todas las marcas"
                className="ml-auto inline-flex items-center gap-1 text-[12px] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]"
              >
                <X className="w-3 h-3" /> Quitar
              </button>
            )}
          </p>
          {elegidosSinEmail > 0 && (
            <p className="text-[12px] text-[var(--tc-warn-ink)]">
              {elegidosSinEmail} sin email: no recibirán nada.
            </p>
          )}
          {marcadasSinHorario > 0 && (
            <p className="text-[12px] text-[var(--tc-ink-mute)]">
              {marcadasSinHorario} marcada{marcadasSinHorario === 1 ? "" : "s"} sin horario: no entra{marcadasSinHorario === 1 ? "" : "n"} en este envío (sí en «e-Mail's» de las marcadas).
            </p>
          )}

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-[var(--tc-ink-soft)]">Marcar de una vez</p>
            <button
              type="button"
              onClick={() => onCambiarSeleccion(new Set(pendientes.map((a) => a.clave)))}
              disabled={pendientes.length === 0}
              title="Marca a quienes aún no han recibido el horario y ya tienen email"
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
            >
              <ListChecks className="w-3.5 h-3.5 text-[var(--tc-primary)]" />
              Pendientes con email
              <span className="ml-auto tabular-nums text-[var(--tc-ink-mute)]">{pendientes.length}</span>
            </button>
            <button
              type="button"
              onClick={() => onCambiarSeleccion(new Set(nuevosSinEnviar.map((a) => a.clave)))}
              disabled={nuevosSinEnviar.length === 0}
              title="Marca a los alumnos nuevos (sustituciones) que aún no han recibido el horario"
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
            >
              <ListChecks className="w-3.5 h-3.5 text-orange-600" />
              Nuevos sin enviar
              <span className="ml-auto tabular-nums text-[var(--tc-ink-mute)]">{nuevosSinEnviar.length}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-medium text-[var(--tc-ink-soft)]">Formato del horario</p>
            <SelectorFormato formato={formato} onCambiar={onCambiarFormato} />
          </div>

          <button
            type="button"
            onClick={() => onEnviar(elegidos.map((a) => a.clave))}
            disabled={elegidosConEmail.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[var(--tc-primary)] text-white text-sm font-medium hover:opacity-90 transition disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
            {elegidosConEmail.length === 0
              ? "Marca a quién enviar"
              : `Enviar a ${elegidosConEmail.length} ${elegidosConEmail.length === 1 ? "alumno" : "alumnos"}`}
          </button>
          <button
            type="button"
            onClick={() => onEnviar(conEmail.map((a) => a.clave))}
            disabled={conEmail.length === 0}
            title="Envía el horario a todo el alumnado con email, ya lo haya recibido o no"
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[13px] text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] transition disabled:opacity-40"
          >
            Enviar a todos con email ({conEmail.length})
          </button>
          <p className="text-[11px] leading-snug text-[var(--tc-ink-mute)]">
            Antes de enviar se abre una ventana para elegir los adjuntos y confirmar. Las plazas fantasma y el alumnado sin
            email nunca reciben correo.
          </p>
          {error && (
            <p className="text-[12px] text-[var(--tc-warn-ink)] flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {error}
            </p>
          )}
        </section>

        <section className="rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-4 space-y-2">
          <h3 className="text-sm font-semibold text-[var(--tc-ink)]">Cobertura</h3>
          <p className="text-[13px] text-[var(--tc-ink-soft)]">
            <strong className="text-[var(--tc-ink)] tabular-nums">{cobertura.recibidos}</strong> de{" "}
            <strong className="text-[var(--tc-ink)] tabular-nums">{cobertura.total}</strong> matrículas tienen su
            horario enviado.
          </p>
          <button
            type="button"
            onClick={onVerCobertura}
            className="text-[12px] font-medium text-[var(--tc-primary)] hover:underline"
          >
            Ver quién falta
          </button>
        </section>
      </aside>
    </div>
  );
}

function Etiqueta({ clase, titulo, children }: { clase: string; titulo: string; children: string }) {
  return (
    <span title={titulo} className={"shrink-0 px-1.5 py-px rounded-md text-[10px] font-bold border " + clase}>
      {children}
    </span>
  );
}

function Estado({ clase, children }: { clase: string; children: ReactNode }) {
  return <span className={"px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap " + clase}>{children}</span>;
}
