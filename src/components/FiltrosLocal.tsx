import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Ban, ChevronDown, ChevronUp, Euro, Ghost, Repeat, Search, Wallet, X } from "lucide-react";
import type { MatriculaLocal } from "../api/types";
import {
  categoriaFormaPago,
  situacionSegundoPago,
  type CategoriaFormaPago,
  type PagosFraccionados,
} from "../utils/pagosFraccionados";
import {
  CICLOS,
  FILTROS_LOCAL_INICIALES,
  contextoFiltrosLocal,
  siguienteOrden,
  type CampoOrden,
  type ContextoFiltrosLocal,
  type FiltrosLocal,
} from "../utils/filtrosLocal";

const BOTONES_ORDEN: { campo: CampoOrden; texto: string }[] = [
  { campo: "nombre", texto: "Nombre" },
  { campo: "nOrden", texto: "NºOrden" },
  { campo: "especialidad", texto: "Especialidad" },
  { campo: "ensenanza", texto: "Curso" },
];

const ETIQUETA_FORMA_PAGO: Record<CategoriaFormaPago | "all", string> = {
  all: "F. pago",
  unico: "Pago total",
  solicitaBeca: "Sol. beca",
  becado: "Becado",
  fraccionado: "Fraccionado",
};

const SIN_PAGOS: PagosFraccionados = {};

export interface EstadoFiltrosLocal {
  filtros: FiltrosLocal;
  setFiltros: Dispatch<SetStateAction<FiltrosLocal>>;
  ctx: ContextoFiltrosLocal;
  ensenanzas: string[];
  especialidades: string[];
  cuentaSegundoPago: { pendiente: number; pagado: number };
  cuentaFormaPago: Record<CategoriaFormaPago, number>;
}

/**
 * Estado de los filtros de Local sobre unas matrículas. `cursosEspecialidades`
 * da las opciones de los desplegables Curso y Especialidad (por defecto, las de
 * las propias matrículas).
 */
export function useFiltrosLocal({
  matriculas,
  curso,
  pagos = SIN_PAGOS,
  cursosEspecialidades,
}: {
  matriculas: MatriculaLocal[];
  curso: string;
  pagos?: PagosFraccionados;
  cursosEspecialidades?: { ensenanzaCurso: string; especialidad: string | null | undefined }[];
}): EstadoFiltrosLocal {
  const [filtros, setFiltros] = useState<FiltrosLocal>(FILTROS_LOCAL_INICIALES);
  // Fecha «desde» del Asistente de Alumnos Fantasmas (YYYY-MM-DD): a partir de
  // ella, las matrículas reales se consideran «nuevo alumnado».
  const [fechaCorte, setFechaCorte] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const cfg = await window.adminAPI.temporales.getConfig(curso);
        if (!cancelado) setFechaCorte(cfg.selectorDesde ?? cfg.fechaProgramada ?? null);
      } catch {
        if (!cancelado) setFechaCorte(null);
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [curso, matriculas]);

  const ctx = useMemo(() => contextoFiltrosLocal(matriculas, fechaCorte, pagos), [matriculas, fechaCorte, pagos]);

  const fuente = cursosEspecialidades ?? matriculas;
  const { ensenanzas, especialidades } = useMemo(() => {
    const ensenanzas = [...new Set(fuente.map((m) => m.ensenanzaCurso).filter(Boolean))].sort();
    const especialidades = [
      ...new Set(
        fuente
          .filter((m) => !filtros.ensenanza || m.ensenanzaCurso === filtros.ensenanza)
          .map((m) => m.especialidad)
          .filter((e): e is string => !!e),
      ),
    ].sort();
    return { ensenanzas, especialidades };
  }, [fuente, filtros.ensenanza]);

  const cuentaSegundoPago = useMemo(() => {
    let pendiente = 0;
    let pagado = 0;
    for (const m of matriculas) {
      const s = situacionSegundoPago(m, pagos);
      if (s === "pendiente") pendiente++;
      else if (s === "pagado") pagado++;
    }
    return { pendiente, pagado };
  }, [matriculas, pagos]);

  const cuentaFormaPago = useMemo(() => {
    const c: Record<CategoriaFormaPago, number> = { unico: 0, solicitaBeca: 0, becado: 0, fraccionado: 0 };
    for (const m of matriculas) {
      if (m.esTemporal) continue;
      const cat = categoriaFormaPago(m.formaPago);
      if (cat) c[cat]++;
    }
    return c;
  }, [matriculas]);

  return { filtros, setFiltros, ctx, ensenanzas, especialidades, cuentaSegundoPago, cuentaFormaPago };
}

const pastilla = (activo: boolean) =>
  "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
  (activo ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-primary)]" : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]");

/**
 * Buscador, desplegables Curso/Especialidad y la barra de órdenes y filtros de
 * Local, uno debajo de otro. Lo usa Local; «Horarios › 3 · Comunicar › Correos»
 * coloca las dos partes (`BuscadorLocal` y `CapsulaFiltrosLocal`) en columnas.
 */
export function BarraFiltrosLocal({
  estado,
  placeholder = "Buscar alumno...",
}: {
  estado: EstadoFiltrosLocal;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <BuscadorLocal estado={estado} placeholder={placeholder} />
      <CapsulaFiltrosLocal estado={estado} />
    </div>
  );
}

/** Buscador y desplegables Curso / Especialidad de los filtros de Local. */
export function BuscadorLocal({
  estado,
  placeholder = "Buscar alumno...",
}: {
  estado: EstadoFiltrosLocal;
  placeholder?: string;
}) {
  const { filtros: f, setFiltros, ensenanzas, especialidades } = estado;
  const cambiar = (parcial: Partial<FiltrosLocal>) => setFiltros((prev) => ({ ...prev, ...parcial }));

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--tc-ink-mute)]" />
        <input
          value={f.busqueda}
          onChange={(e) => cambiar({ busqueda: e.target.value })}
          placeholder={placeholder}
          className="w-full pl-9 pr-8 py-2 text-xs bg-[var(--tc-bg)] border border-[var(--tc-border)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary-border)] placeholder:text-[var(--tc-ink-mute)]"
        />
        {f.busqueda && (
          <button
            type="button"
            onClick={() => cambiar({ busqueda: "" })}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-[var(--tc-primary-tint)]"
            title="Limpiar búsqueda"
          >
            <X className="w-3.5 h-3.5" style={{ color: "var(--tc-ink-mute)" }} />
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <select
          aria-label="Curso"
          value={f.ensenanza}
          onChange={(e) => cambiar({ ensenanza: e.target.value, especialidad: "" })}
          className={
            "flex-1 text-xs py-1.5 px-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary-border)] " +
            (f.ensenanza
              ? "border-[var(--tc-primary-border)] bg-[var(--tc-primary-tint)] text-[var(--tc-primary)] font-medium"
              : "border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)]")
          }
        >
          <option value="">Curso: Todos</option>
          {ensenanzas.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <select
          aria-label="Especialidad"
          value={f.especialidad}
          onChange={(e) => cambiar({ especialidad: e.target.value })}
          disabled={especialidades.length === 0}
          className={
            "flex-1 text-xs py-1.5 px-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--tc-primary-border)] disabled:opacity-40 " +
            (f.especialidad
              ? "border-[var(--tc-primary-border)] bg-[var(--tc-primary-tint)] text-[var(--tc-primary)] font-medium"
              : "border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)]")
          }
        >
          <option value="">Especialidad</option>
          {especialidades.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/**
 * Cápsula de órdenes (Nombre, NºOrden…) y filtros en pastilla (Rep., Fantasma,
 * F. pago…) de Local. `redondeo` cambia la forma cuando ocupa varias líneas.
 */
export function CapsulaFiltrosLocal({
  estado,
  redondeo = "rounded-full",
}: {
  estado: EstadoFiltrosLocal;
  redondeo?: string;
}) {
  const { filtros: f, setFiltros, cuentaSegundoPago, cuentaFormaPago } = estado;
  const cambiar = (parcial: Partial<FiltrosLocal>) => setFiltros((prev) => ({ ...prev, ...parcial }));

  return (
    <div className={`bg-[var(--tc-bg-panel)] ${redondeo} p-1 flex items-center gap-0.5 flex-wrap border border-[var(--tc-border-soft)]`}>
      {BOTONES_ORDEN.map(({ campo, texto }) => {
        const activo = f.orden.campo === campo;
        return (
          <button
            key={campo}
            type="button"
            onClick={() => cambiar({ orden: siguienteOrden(f.orden, campo) })}
            className={pastilla(activo).replace("gap-1 ", "gap-0.5 ")}
          >
            {texto}
            {activo && f.orden.dir === "asc" && <ChevronUp className="w-3 h-3" />}
            {activo && f.orden.dir === "desc" && <ChevronDown className="w-3 h-3" />}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => cambiar({ repetidor: CICLOS.repetidor(f.repetidor) })}
        title="Filtrar por repetidor"
        className={pastilla(f.repetidor !== "all").replace("gap-1 ", "gap-0.5 ")}
      >
        {f.repetidor === "repetidor" && "Rep. Sí"}
        {f.repetidor === "noRepetidor" && "Rep. No"}
        {f.repetidor === "all" && "Rep."}
      </button>
      <button
        type="button"
        onClick={() => cambiar({ fantasma: CICLOS.fantasma(f.fantasma) })}
        title="Filtrar Fantasma: No › Sí › Todo › No"
        className={pastilla(f.fantasma !== "todo")}
      >
        <Ghost className="w-3.5 h-3.5 shrink-0" />
        {f.fantasma === "no" && "No"}
        {f.fantasma === "si" && "Sí"}
      </button>
      <button
        type="button"
        onClick={() => cambiar({ sustitucion: CICLOS.sustitucion(f.sustitucion) })}
        title="Filtrar sustitución: Pendientes › Vinculados › Sustituidos › Sin Estado › Discrepancia › Mostrar todos"
        className={
          "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
          (f.sustitucion === "pendiente"
            ? "bg-[var(--tc-card)] shadow-sm text-orange-600"
            : f.sustitucion === "vinculado"
              ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-info-ink)]"
              : f.sustitucion === "sustituido" || f.sustitucion === "sinEstado"
                ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-ink-soft)]"
                : f.sustitucion === "discrepancia"
                  ? "bg-[var(--tc-card)] shadow-sm"
                  : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
        }
        style={f.sustitucion === "discrepancia" ? { color: "var(--tc-violet-ink)" } : undefined}
      >
        <Repeat className="w-3.5 h-3.5 shrink-0" />
        {f.sustitucion === "pendiente" && "Pendientes"}
        {f.sustitucion === "vinculado" && "Vinculados"}
        {f.sustitucion === "sustituido" && "Sustituidos"}
        {f.sustitucion === "sinEstado" && "Sin Estado"}
        {f.sustitucion === "discrepancia" && "Discrepancia"}
      </button>
      <button
        type="button"
        onClick={() => cambiar({ dosEspec: !f.dosEspec })}
        title="Solo alumnos con el mismo nombre y dos instrumentos (dos especialidades)"
        className={pastilla(f.dosEspec).replace("gap-1 ", "gap-0.5 ")}
      >
        2Espec
      </button>
      <button
        type="button"
        onClick={() => cambiar({ ampliacion: !f.ampliacion })}
        title="Solo matrículas ampliadas: la matrícula de origen y su ampliación"
        className={pastilla(f.ampliacion).replace("gap-1 ", "gap-0.5 ")}
      >
        Amplia.
      </button>
      <button
        type="button"
        onClick={() => cambiar({ anulacion: CICLOS.anulacion(f.anulacion) })}
        title="Filtrar anulación: Desactivado › Solo anuladas › Solo no anuladas"
        className={
          "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
          (f.anulacion === "anuladas"
            ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-danger-ink)]"
            : f.anulacion === "noAnuladas"
              ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-success-ink)]"
              : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
        }
      >
        <Ban className="w-3.5 h-3.5 shrink-0" />
        {f.anulacion === "all" && "Anul."}
        {f.anulacion === "anuladas" && "Anuladas"}
        {f.anulacion === "noAnuladas" && "No anul."}
      </button>
      <button
        type="button"
        onClick={() => cambiar({ formaPago: CICLOS.formaPago(f.formaPago) })}
        title={
          "Forma de pago: Todas › Pago total › Solicita beca › Becado › Fraccionado\n" +
          `Total: ${cuentaFormaPago.unico} · Sol. beca: ${cuentaFormaPago.solicitaBeca} · ` +
          `Becado: ${cuentaFormaPago.becado} · Fraccionado: ${cuentaFormaPago.fraccionado}`
        }
        className={pastilla(f.formaPago !== "all")}
      >
        <Wallet className="w-3.5 h-3.5 shrink-0" />
        {ETIQUETA_FORMA_PAGO[f.formaPago]}
        {f.formaPago !== "all" && ` (${cuentaFormaPago[f.formaPago]})`}
      </button>
      <button
        type="button"
        onClick={() => cambiar({ segundoPago: CICLOS.segundoPago(f.segundoPago) })}
        title={
          "2.º pago de la tasa (pago fraccionado): Desactivado › Pendientes › Pagados\n" +
          `Pendientes: ${cuentaSegundoPago.pendiente} · Pagados: ${cuentaSegundoPago.pagado}`
        }
        className={
          "flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all " +
          (f.segundoPago === "pendiente"
            ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-warn-ink)]"
            : f.segundoPago === "pagado"
              ? "bg-[var(--tc-card)] shadow-sm text-[var(--tc-success-ink)]"
              : "text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)]")
        }
      >
        <Euro className="w-3.5 h-3.5 shrink-0" />
        {f.segundoPago === "all" && "2.º pago"}
        {f.segundoPago === "pendiente" && `Pendientes (${cuentaSegundoPago.pendiente})`}
        {f.segundoPago === "pagado" && `Pagados (${cuentaSegundoPago.pagado})`}
      </button>
    </div>
  );
}
