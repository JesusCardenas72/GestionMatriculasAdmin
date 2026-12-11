import { useEffect, useRef, useState } from "react";
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Clock,
  FileSpreadsheet,
  Plus,
  Minus,
  RefreshCw,
  Eye,
  CheckCircle2,
  Pencil,
  Check,
  X,
  UserCog,
  UserPlus,
} from "lucide-react";
import type { HorariosCursoData, HorariosSnapshot, HorariosSnapshotRef } from "../../../electron/horarios-data-store";
import { avisar, confirmar } from "../../utils/dialogos";

const ACCION_LABELS: Record<HorariosSnapshot["accion"], string> = {
  carga_excel: "Carga de Excel",
  generacion_excel: "Generación de Excel",
  restauracion: "Restauración",
  importacion: "Importación",
  sustitucion_profesorado: "Sustitución de profesorado",
  asignacion_alumnos: "Asignación de alumnos",
};

const ACCION_ICONS: Record<HorariosSnapshot["accion"], typeof Clock> = {
  carga_excel: Upload,
  generacion_excel: FileSpreadsheet,
  restauracion: RotateCcw,
  importacion: Download,
  sustitucion_profesorado: UserCog,
  asignacion_alumnos: UserPlus,
};

const ACCION_COLORS: Record<HorariosSnapshot["accion"], string> = {
  carga_excel: "text-[var(--tc-info-ink)] bg-[var(--tc-info-bg)] border-[var(--tc-info-border)]",
  generacion_excel: "text-[var(--tc-success-ink)] bg-[var(--tc-success-bg)] border-[var(--tc-success-border)]",
  restauracion: "text-[var(--tc-warn-ink)] bg-[var(--tc-warn-bg)] border-[var(--tc-warn-border)]",
  importacion: "text-purple-500 bg-purple-50 border-purple-200",
  sustitucion_profesorado: "text-indigo-500 bg-indigo-50 border-indigo-200",
  asignacion_alumnos: "text-teal-500 bg-teal-50 border-teal-200",
};

/** Nº de entradas de una carga: lo anota el almacén; la recién creada aún las lleva encima. */
function numEntradas(snap: HorariosSnapshotRef): number {
  return snap.total ?? snap.entries?.length ?? 0;
}

interface Props {
  curso: string;
  /**
   * Cuando se provee, se muestra el pie con «Abrir en la app» para abrir el
   * snapshot seleccionado (lo usa la ventana flotante de Horarios Individuales).
   */
  onActivar?: (snapshot: HorariosSnapshot, esActual: boolean) => void;
  /** Id del snapshot abierto ahora mismo; `null` = la carga actual (la última). */
  activoId?: string | null;
  /** Cierra el contenedor al «Abrir en la app» (solo en la ventana flotante). */
  onClose?: () => void;
  /** Al cambiar este número, se recarga el historial desde disco. */
  reloadToken?: number;
}

/**
 * Cuerpo reutilizable del «Historial de horarios»: lista de snapshots (cargas y
 * generaciones de Excel) con nombre editable, restauración, borrado y
 * exportar/importar. Lo usa la ventana del botón «Historial de horarios» de la
 * pantalla Horarios.
 */
export function HistorialHorariosContenido({ curso, onActivar, activoId, onClose, reloadToken }: Props) {
  const [data, setData] = useState<HorariosCursoData | null>(null);
  const [cargando, setCargando] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [restaurando, setRestaurando] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [seleccionId, setSeleccionId] = useState<string | null>(null);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editNombre, setEditNombre] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  const cargar = async () => {
    setCargando(true);
    try {
      const d = await window.adminAPI.horarios.data.obtener(curso);
      setData(d);
      const masReciente = [...d.snapshots].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
      setSeleccionId((prev) => prev ?? activoId ?? masReciente?.id ?? null);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curso, reloadToken]);

  useEffect(() => {
    if (editandoId) {
      // setTimeout garantiza el foco tras el repintado en Electron
      const t = setTimeout(() => editInputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [editandoId]);

  const handleExportar = async () => {
    setExportando(true);
    try {
      const historial = await window.adminAPI.horarios.data.exportar(curso);
      const json = JSON.stringify(historial, null, 2);
      const base64 = btoa(unescape(encodeURIComponent(json)));
      await window.adminAPI.informe.exportar({
        contenidoBase64: base64,
        nombreArchivo: `Historial Horarios ${curso.replace("/", "-")}`,
        extension: "json",
      });
    } finally {
      setExportando(false);
    }
  };

  const handleImportar = async () => {
    setImportando(true);
    try {
      const sel = await window.adminAPI.informe.seleccionarArchivo(["json"]);
      if (!sel) return;
      const json = JSON.parse(atob(sel.base64));
      const resultado = await window.adminAPI.horarios.data.importar(curso, json);
      await avisar(`Se importaron ${resultado.importados} snapshot(s) del historial.`);
      await cargar();
    } catch (e) {
      await avisar(e instanceof Error ? e.message : "No se pudo importar el historial.");
    } finally {
      setImportando(false);
    }
  };

  // Las entradas de cada carga no vienen con el historial: se piden al almacén
  // solo cuando hacen falta (restaurar o abrir).
  const obtenerCompleta = async (ref: HorariosSnapshotRef): Promise<HorariosSnapshot | null> => {
    if (ref.entries) return { ...ref, entries: ref.entries };
    const completa: HorariosSnapshot | null = await window.adminAPI.horarios.data.snapshot(curso, ref.id);
    if (!completa) await avisar("No se han encontrado los datos de esta carga.");
    return completa;
  };

  const handleRestaurar = async (ref: HorariosSnapshotRef) => {
    if (!data) return;
    const msg = [
      `¿Restaurar el estado del ${new Date(ref.timestamp).toLocaleString("es-ES")}?`,
      "",
      `Acción: ${ACCION_LABELS[ref.accion]}`,
      `Entradas: ${numEntradas(ref)}`,
      "",
      "Esto reemplazará los horarios actuales con los de ese momento.",
      "Se creará un nuevo snapshot de restauración.",
    ].join("\n");
    if (!await confirmar(msg)) return;

    setRestaurando(ref.id);
    try {
      const snapshot = await obtenerCompleta(ref);
      if (!snapshot) return;
      const ahora = new Date().toISOString();
      const nuevoSnapshot: HorariosSnapshot = {
        id: crypto.randomUUID(),
        timestamp: ahora,
        accion: "restauracion",
        resumen: { anadidas: 0, actualizadas: 0, eliminadas: 0, sinCambio: snapshot.entries.length },
        fileName: `Restaurado desde ${snapshot.id.slice(0, 8)}`,
        nombre: snapshot.nombre ? `Restaurado: ${snapshot.nombre}` : undefined,
        entries: [...snapshot.entries],
      };
      const newData: HorariosCursoData = {
        ...data,
        entries: [...snapshot.entries],
        snapshots: [...data.snapshots, nuevoSnapshot],
        lastUpdated: ahora,
      };
      await window.adminAPI.horarios.data.guardar(curso, newData);
      setData(newData);
    } finally {
      setRestaurando(null);
    }
  };

  const handleEliminar = async (snapshotId: string) => {
    if (!data) return;
    if (!await confirmar("¿Eliminar este snapshot del historial?")) return;

    setEliminando(snapshotId);
    try {
      const newData: HorariosCursoData = {
        ...data,
        snapshots: data.snapshots.filter((s) => s.id !== snapshotId),
      };
      await window.adminAPI.horarios.data.guardar(curso, newData);
      setData(newData);
    } finally {
      setEliminando(null);
    }
  };

  const empezarEdicion = (snap: HorariosSnapshotRef) => {
    setEditandoId(snap.id);
    setEditNombre(snap.nombre ?? "");
  };

  const guardarNombre = async () => {
    if (!data || !editandoId) return;
    const nombre = editNombre.trim() || undefined;
    const newData: HorariosCursoData = {
      ...data,
      snapshots: data.snapshots.map((s) => (s.id === editandoId ? { ...s, nombre } : s)),
    };
    await window.adminAPI.horarios.data.guardar(curso, newData);
    setData(newData);
    setEditandoId(null);
    setEditNombre("");
  };

  const snapshotsOrdenados = data
    ? [...data.snapshots].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    : [];

  // La carga "actual" es la más reciente (primera tras ordenar por fecha desc).
  const idActual = snapshotsOrdenados[0]?.id ?? null;

  const handleAbrir = async () => {
    if (!onActivar) return;
    const ref = snapshotsOrdenados.find((s) => s.id === seleccionId);
    if (!ref) return;
    const snap = await obtenerCompleta(ref);
    if (!snap) return;
    onActivar(snap, snap.id === idActual);
    onClose?.();
  };

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div className="px-1 py-2 border-b border-[var(--tc-border-soft)] flex items-center gap-2 shrink-0">
        <button
          onClick={handleExportar}
          disabled={exportando || snapshotsOrdenados.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tc-border)] text-xs font-medium text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg)] disabled:opacity-40 transition"
        >
          <Download className="w-3.5 h-3.5" />
          {exportando ? "Exportando…" : "Exportar historial"}
        </button>
        <button
          onClick={handleImportar}
          disabled={importando}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tc-border)] text-xs font-medium text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg)] disabled:opacity-40 transition"
        >
          <Upload className="w-3.5 h-3.5" />
          {importando ? "Importando…" : "Importar historial"}
        </button>
        <div className="flex-1" />
        <span className="text-xs text-[var(--tc-ink-mute)]">
          {data?.entries.length ?? 0} entradas · {snapshotsOrdenados.length} snapshots
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-1 py-3 min-h-0">
        {cargando ? (
          <div className="flex items-center justify-center py-12 text-[var(--tc-ink-mute)] text-sm">
            <RefreshCw className="w-4 h-4 animate-spin mr-2" />
            Cargando historial…
          </div>
        ) : snapshotsOrdenados.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[var(--tc-ink-mute)]">
            <Clock className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">No hay snapshots en el historial.</p>
            <p className="text-xs mt-1">Los snapshots se crean al cargar o generar Excel de horarios.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {snapshotsOrdenados.map((snap) => {
              const Icon = ACCION_ICONS[snap.accion];
              const colorClass = ACCION_COLORS[snap.accion];
              const fecha = new Date(snap.timestamp);
              const esActual = snap.id === idActual;
              const estaSeleccionado = snap.id === seleccionId;
              const estaActivo = activoId == null ? esActual : activoId === snap.id;
              const editando = editandoId === snap.id;
              return (
                <div
                  role="button"
                  tabIndex={0}
                  key={snap.id}
                  onClick={() => setSeleccionId(snap.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSeleccionId(snap.id);
                    }
                  }}
                  className={
                    "w-full text-left rounded-xl border p-3 transition cursor-pointer " +
                    (estaSeleccionado
                      ? "border-[var(--tc-primary,#6366f1)] ring-2 ring-[var(--tc-primary,#6366f1)]/30 bg-indigo-50/40"
                      : "border-[var(--tc-border)] bg-[var(--tc-surface)] hover:border-[var(--tc-border)]")
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`shrink-0 w-9 h-9 rounded-lg border flex items-center justify-center ${colorClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Línea 1: nombre (título) + botón editar + estado */}
                      {editando ? (
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            ref={editInputRef}
                            value={editNombre}
                            onChange={(e) => setEditNombre(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") void guardarNombre();
                              if (e.key === "Escape") { setEditandoId(null); setEditNombre(""); }
                            }}
                            placeholder="Nombre de la carga (p. ej. 1ª ronda Piano)"
                            className="flex-1 min-w-0 text-sm border border-[var(--tc-border)] rounded-md px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary,#6366f1)]/30"
                          />
                          <button
                            onClick={() => void guardarNombre()}
                            title="Guardar nombre"
                            className="shrink-0 p-1 rounded-md text-[var(--tc-success-ink)] hover:bg-[var(--tc-success-bg)]"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => { setEditandoId(null); setEditNombre(""); }}
                            title="Cancelar"
                            className="shrink-0 p-1 rounded-md text-[var(--tc-ink-mute)] hover:bg-[var(--tc-bg-panel)]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 min-w-0">
                          {snap.nombre ? (
                            <span className="text-sm font-semibold text-[var(--tc-ink)] truncate">{snap.nombre}</span>
                          ) : (
                            <span className="text-sm italic text-[var(--tc-ink-mute)] truncate">Sin nombre</span>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); empezarEdicion(snap); }}
                            title="Editar el nombre de esta carga"
                            className="shrink-0 p-0.5 rounded text-[var(--tc-ink-mute)] hover:text-[var(--tc-primary,#6366f1)] hover:bg-[var(--tc-bg-panel)]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {esActual && (
                            <span className="shrink-0 px-1.5 py-px rounded-full text-[10px] font-bold border bg-[var(--tc-success-bg)] text-[var(--tc-success-ink)] border-[var(--tc-success-border)]">
                              ACTUAL
                            </span>
                          )}
                          {estaActivo && (
                            <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-px rounded-full text-[10px] font-bold border bg-indigo-100 text-indigo-700 border-indigo-200">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              ABIERTO
                            </span>
                          )}
                        </div>
                      )}

                      {/* Línea 2: fecha/hora · acción · archivo · cambios */}
                      <div className="flex items-center gap-2 text-[12px] text-[var(--tc-ink-mute)] mt-0.5 min-w-0">
                        <span className="shrink-0">
                          {fecha.toLocaleDateString("es-ES")}{" "}
                          {fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span className="shrink-0">· {ACCION_LABELS[snap.accion]}</span>
                        {snap.fileName && (
                          <span className="truncate min-w-0" title={snap.fileName}>· {snap.fileName}</span>
                        )}
                        <span className="shrink-0 flex items-center gap-2">
                          {snap.resumen.anadidas > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[var(--tc-success-ink)]">
                              <Plus className="w-3 h-3" />{snap.resumen.anadidas}
                            </span>
                          )}
                          {snap.resumen.actualizadas > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[var(--tc-warn-ink)]">
                              <RefreshCw className="w-3 h-3" />{snap.resumen.actualizadas}
                            </span>
                          )}
                          {snap.resumen.eliminadas > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[var(--tc-danger-ink)]">
                              <Minus className="w-3 h-3" />{snap.resumen.eliminadas}
                            </span>
                          )}
                          <span>· {numEntradas(snap)} entradas</span>
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleRestaurar(snap); }}
                        disabled={restaurando !== null}
                        title="Restaurar este estado (sobrescribe los horarios actuales)"
                        className="p-1.5 rounded-lg text-[var(--tc-ink-mute)] hover:text-[var(--tc-warn-ink)] hover:bg-[var(--tc-warn-bg)] disabled:opacity-40 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEliminar(snap.id); }}
                        disabled={eliminando !== null}
                        title="Eliminar del historial"
                        className="p-1.5 rounded-lg text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] disabled:opacity-40 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {onActivar && (
        <div className="flex items-center justify-between gap-3 px-1 py-2 border-t border-[var(--tc-border-soft)] shrink-0">
          <span className="text-xs text-[var(--tc-ink-mute)]">
            {seleccionId
              ? seleccionId === idActual
                ? "Seleccionada la carga actual (la más reciente)."
                : "Se abrirá esta carga como Horario Histórico."
              : "Selecciona una carga para abrirla en la app."}
          </span>
          <button
            onClick={() => void handleAbrir()}
            disabled={!seleccionId}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white rounded-lg bg-[var(--tc-primary,#6366f1)] hover:opacity-90 disabled:opacity-40 transition-colors"
          >
            <Eye className="w-4 h-4" />
            Abrir en la app
          </button>
        </div>
      )}
    </div>
  );
}
