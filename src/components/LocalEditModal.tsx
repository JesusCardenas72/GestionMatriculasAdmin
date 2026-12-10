import { useState, useMemo } from "react";
import {
  HORAS_SALIDA,
  FORMAS_PAGO,
  REDUCCIONES_TASAS,
  REDUCCIONES_TASAS_MAP,
  REDUCCIONES_TASAS_REVERSE,
} from "../data/matriculaOpciones";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { ContadorEmails } from "./ContadorEmails";
import type { AsignaturaLocal, MatriculaLocal, EstadoAsignatura } from "../api/types";
import { ESTADO_ASIGNATURA, ESTADO_ASIGNATURA_LABEL } from "../api/types";
import {
  getCatalogoLocal,
  ensenanzaDesdeCode,
  nombreAsignaturaConCurso,
  agruparCatalogoPorCurso,
} from "../data/catalogoLocal";
import { esRepetidorSuelta as detectarRepetidorSuelta } from "../utils/repetidorSuelta";
import { toTitleCase } from "../utils/formatText";

type Tab = "datos" | "asignaturas";
type AsignaturaEdit = AsignaturaLocal & { _deleted?: boolean };

interface FormData {
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string;
  fechaNacimiento: string;
  domicilio: string;
  localidad: string;
  provincia: string;
  cp: string;
  formaPago: string;
  reduccionTasas: string;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  horaSalida: string;
  docFaltante: string;
}

interface Props {
  matricula: MatriculaLocal;
  isSaving: boolean;
  onClose: () => void;
  onSave: (changes: Partial<MatriculaLocal>) => void;
}

function parseCurso(ensenanzaCurso: string) {
  const match = ensenanzaCurso.match(/^([A-Z]{2})(\d+)/);
  return {
    cursoActual: match ? parseInt(match[2], 10) : 0,
    ensenanza: ensenanzaDesdeCode(ensenanzaCurso),
  };
}

export default function LocalEditModal({ matricula, isSaving, onClose, onSave }: Props) {
  const [tab, setTab] = useState<Tab>("datos");

  const [form, setForm] = useState<FormData>({
    nombre: matricula.nombre,
    apellidos: matricula.apellidos,
    dni: matricula.dni,
    email: matricula.email,
    telefono: matricula.telefono ?? "",
    fechaNacimiento: matricula.fechaNacimiento ?? "",
    domicilio: matricula.domicilio ?? "",
    localidad: matricula.localidad ?? "",
    provincia: matricula.provincia ?? "",
    cp: matricula.cp ?? "",
    formaPago: matricula.formaPago ?? "",
    reduccionTasas: REDUCCIONES_TASAS_MAP[matricula.reduccionTasas ?? ""] ?? matricula.reduccionTasas ?? "",
    autorizacionImagen: matricula.autorizacionImagen,
    disponibilidadManana: matricula.disponibilidadManana,
    horaSalida: matricula.horaSalida ?? "",
    docFaltante: matricula.docFaltante ?? "",
  });

  const [items, setItems] = useState<AsignaturaEdit[]>(
    matricula.asignaturas.map((a) => ({ ...a })),
  );
  const [showAdd, setShowAdd] = useState(false);
  const [addCodigo, setAddCodigo] = useState("");
  const [addEstado, setAddEstado] = useState<EstadoAsignatura>(ESTADO_ASIGNATURA.MATRICULADA);

  const { cursoActual, ensenanza } = parseCurso(matricula.ensenanzaCurso);
  const especialidad = matricula.especialidad ?? "";

  const esRepetidorSuelta = detectarRepetidorSuelta(
    matricula,
    items.filter((i) => !i._deleted),
  );

  // El catálogo llega hasta el curso del alumno e incluye los anteriores: sus
  // asignaturas pendientes se añaden con el sufijo "(Nº)" del curso al que
  // pertenecen.
  const catalogoFiltrado = useMemo(() => {
    if (!especialidad) return [];
    const yaAgregados = new Set(items.filter((i) => !i._deleted).map((i) => i.codigo));
    return getCatalogoLocal(especialidad, cursoActual, ensenanza).filter(
      (a) => !yaAgregados.has(a.codigo),
    );
  }, [especialidad, cursoActual, ensenanza, items]);

  const gruposCatalogo = useMemo(
    () => agruparCatalogoPorCurso(catalogoFiltrado, cursoActual),
    [catalogoFiltrado, cursoActual],
  );

  function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function cambiarEstadoAsig(localId: string, nuevoEstado: EstadoAsignatura) {
    setItems((prev) =>
      prev.map((i) => (i.localId === localId ? { ...i, estado: nuevoEstado } : i)),
    );
  }

  function eliminarAsig(localId: string) {
    setItems((prev) =>
      prev.map((i) => (i.localId === localId ? { ...i, _deleted: true } : i)),
    );
  }

  function agregarAsig() {
    const asignatura = catalogoFiltrado.find((a) => String(a.codigo) === addCodigo);
    if (!asignatura) return;
    const nueva: AsignaturaEdit = {
      localId: crypto.randomUUID(),
      rowId: null,
      asignaturaId: null,
      codigo: asignatura.codigo,
      nombre: nombreAsignaturaConCurso(asignatura, cursoActual, esRepetidorSuelta),
      estado: addEstado,
      observaciones: null,
      horario: null,
    };
    setItems((prev) => [...prev, nueva]);
    setAddCodigo("");
    setShowAdd(false);
  }

  function handleSave() {
    const now = new Date().toISOString();
    const n = (v: string): string | null => v.trim() || null;

    const asignaturas: AsignaturaLocal[] = items
      .filter((i) => !i._deleted)
      .map(({ _deleted: _d, ...rest }) => rest);

    const tc = (v: string) => toTitleCase(v.trim()) ?? v.trim();
    const tcn = (v: string) => toTitleCase(v.trim()) || null;

    onSave({
      nombre: tc(form.nombre),
      apellidos: tc(form.apellidos),
      dni: form.dni.trim(),
      email: form.email.trim(),
      telefono: n(form.telefono),
      fechaNacimiento: n(form.fechaNacimiento),
      domicilio: tcn(form.domicilio),
      localidad: tcn(form.localidad),
      provincia: tcn(form.provincia),
      cp: n(form.cp),
      formaPago: n(form.formaPago),
      reduccionTasas: n(REDUCCIONES_TASAS_REVERSE[form.reduccionTasas] ?? form.reduccionTasas),
      autorizacionImagen: form.autorizacionImagen,
      disponibilidadManana: form.disponibilidadManana,
      horaSalida: n(form.horaSalida),
      docFaltante: n(form.docFaltante),
      asignaturas,
      _pendienteSubida: true,
      _modificadoEn: now,
    });
  }

  const listaVisible = items.filter((i) => !i._deleted);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="bg-[var(--tc-surface)] rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-[var(--tc-border)]">
          <div>
            <h2 className="text-lg font-semibold text-[var(--tc-ink)]">Editar matrícula local</h2>
            <p className="text-sm text-[var(--tc-ink-soft)] mt-0.5">
              {matricula.nombre} {matricula.apellidos} · {matricula.ensenanzaCurso}
              {especialidad ? ` · ${especialidad}` : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isSaving}
            className="p-1 rounded-md text-[var(--tc-ink-mute)] hover:bg-[var(--tc-bg-panel)] disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--tc-border)] px-6">
          {(["datos", "asignaturas"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={
                "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px " +
                (tab === t
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-[var(--tc-ink-soft)] hover:text-[var(--tc-ink)]")
              }
            >
              {t === "datos" ? "Datos" : `Asignaturas (${listaVisible.length})`}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === "datos" && (
            <div className="space-y-5">
              <FieldGroup label="Datos personales">
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Nombre"
                    value={form.nombre}
                    onChange={(v) => setField("nombre", v)}
                    required
                  />
                  <Field
                    label="Apellidos"
                    value={form.apellidos}
                    onChange={(v) => setField("apellidos", v)}
                    required
                  />
                  <Field
                    label="D.N.I. / N.I.E."
                    value={form.dni}
                    onChange={(v) => setField("dni", v)}
                    required
                  />
                  <Field
                    label="Correo electrónico"
                    extra={<ContadorEmails email={form.email} />}
                    value={form.email}
                    onChange={(v) => setField("email", v)}
                    required
                  />
                  <Field
                    label="Teléfono"
                    value={form.telefono}
                    onChange={(v) => setField("telefono", v)}
                  />
                  <Field
                    label="Fecha de nacimiento"
                    value={form.fechaNacimiento}
                    onChange={(v) => setField("fechaNacimiento", v)}
                    type="date"
                  />
                  <Field
                    label="Domicilio"
                    value={form.domicilio}
                    onChange={(v) => setField("domicilio", v)}
                    className="col-span-2"
                  />
                  <Field
                    label="Localidad"
                    value={form.localidad}
                    onChange={(v) => setField("localidad", v)}
                  />
                  <Field
                    label="Provincia"
                    value={form.provincia}
                    onChange={(v) => setField("provincia", v)}
                  />
                  <Field
                    label="Código postal"
                    value={form.cp}
                    onChange={(v) => setField("cp", v)}
                  />
                </div>
              </FieldGroup>

              <FieldGroup label="Datos de matrícula">
                <div className="grid grid-cols-2 gap-3">
                  <SelectField
                    label="Forma de pago"
                    value={form.formaPago}
                    originalValue={matricula.formaPago ?? ""}
                    options={FORMAS_PAGO}
                    onChange={(v) => setField("formaPago", v)}
                  />
                  <SelectField
                    label="Reducción de tasas"
                    value={form.reduccionTasas}
                    originalValue={REDUCCIONES_TASAS_MAP[matricula.reduccionTasas ?? ""] ?? matricula.reduccionTasas ?? ""}
                    options={REDUCCIONES_TASAS}
                    onChange={(v) => setField("reduccionTasas", v)}
                  />
                  <SelectField
                    label="Hora de salida"
                    value={form.horaSalida}
                    originalValue={matricula.horaSalida ?? ""}
                    options={HORAS_SALIDA}
                    onChange={(v) => setField("horaSalida", v)}
                  />
                  <div className="flex items-center gap-6 pt-5">
                    <CheckField
                      label="Autorización de imagen"
                      checked={form.autorizacionImagen}
                      onChange={(v) => setField("autorizacionImagen", v)}
                    />
                    <CheckField
                      label="Disponibilidad mañana"
                      checked={form.disponibilidadManana}
                      onChange={(v) => setField("disponibilidadManana", v)}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-[var(--tc-ink-soft)] mb-1">
                      Observaciones / Documentación faltante
                    </label>
                    <textarea
                      value={form.docFaltante}
                      onChange={(e) => setField("docFaltante", e.target.value)}
                      rows={3}
                      className="w-full text-sm border border-[var(--tc-border)] rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                    />
                  </div>
                </div>
              </FieldGroup>
            </div>
          )}

          {tab === "asignaturas" && (
            <div className="space-y-3">
              {listaVisible.length === 0 && !showAdd && (
                <p className="text-sm text-[var(--tc-ink-mute)] italic">Sin asignaturas</p>
              )}

              {listaVisible.map((item) => (
                <div
                  key={item.localId}
                  className="flex items-center gap-3 p-3 rounded-lg border border-[var(--tc-border)] bg-[var(--tc-bg)]"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--tc-ink)] truncate">{item.nombre}</p>
                  </div>
                  <select
                    value={item.estado}
                    onChange={(e) =>
                      cambiarEstadoAsig(item.localId, Number(e.target.value) as EstadoAsignatura)
                    }
                    className="text-xs border border-[var(--tc-border)] rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-[var(--tc-surface)]"
                  >
                    {Object.entries(ESTADO_ASIGNATURA).map(([, val]) => (
                      <option key={val} value={val}>
                        {ESTADO_ASIGNATURA_LABEL[val as EstadoAsignatura]}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => eliminarAsig(item.localId)}
                    className="p-1 rounded-md text-[var(--tc-ink-mute)] hover:text-[var(--tc-danger-ink)] hover:bg-[var(--tc-danger-bg)] transition-colors"
                    title="Eliminar asignatura"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {showAdd ? (
                <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50 space-y-3">
                  <p className="text-xs font-semibold text-indigo-700">Añadir asignatura</p>
                  <select
                    value={addEstado}
                    onChange={(e) => {
                      setAddEstado(Number(e.target.value) as EstadoAsignatura);
                      setAddCodigo("");
                    }}
                    className="w-full text-sm border border-[var(--tc-border)] rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-[var(--tc-surface)]"
                  >
                    {Object.entries(ESTADO_ASIGNATURA).map(([, val]) => (
                      <option key={val} value={val}>
                        {ESTADO_ASIGNATURA_LABEL[val as EstadoAsignatura]}
                      </option>
                    ))}
                  </select>

                  {!especialidad ? (
                    <p className="text-xs text-[var(--tc-warn-ink)]">
                      La matrícula no tiene especialidad definida.
                    </p>
                  ) : (
                    <>
                      <select
                        value={addCodigo}
                        onChange={(e) => setAddCodigo(e.target.value)}
                        className="w-full text-sm border border-[var(--tc-border)] rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-[var(--tc-surface)]"
                      >
                        <option value="">— Selecciona una asignatura —</option>
                        {gruposCatalogo.map((g) => (
                          <optgroup key={g.nivel} label={g.etiqueta}>
                            {g.items.map((a) => (
                              <option key={a.codigo} value={String(a.codigo)}>
                                {nombreAsignaturaConCurso(a, cursoActual, esRepetidorSuelta)}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {catalogoFiltrado.length === 0 && (
                        <p className="text-xs text-[var(--tc-ink-soft)]">
                          No hay asignaturas disponibles para añadir.
                        </p>
                      )}
                    </>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={agregarAsig}
                      disabled={!addCodigo}
                      className="px-3 py-1.5 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
                    >
                      Añadir
                    </button>
                    <button
                      onClick={() => {
                        setShowAdd(false);
                        setAddCodigo("");
                      }}
                      className="px-3 py-1.5 text-sm rounded-md text-[var(--tc-ink-soft)] hover:bg-[var(--tc-bg-panel)]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowAdd(true)}
                  className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800"
                >
                  <Plus className="w-4 h-4" /> Añadir asignatura
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-6 py-4 border-t border-[var(--tc-border)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 text-sm rounded-md text-[var(--tc-ink)] hover:bg-[var(--tc-bg-panel)] disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Guardar cambios
          </button>
        </div>
      </div>
    </div>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-[var(--tc-ink-soft)] uppercase tracking-wide mb-2">
        {label}
      </h3>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  className,
  extra,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  className?: string;
  /** Se pinta junto a la etiqueta (p. ej. el contador de correos). */
  extra?: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className="block text-xs text-[var(--tc-ink-soft)] mb-1">
        {label}
        {required && <span className="text-[var(--tc-danger-ink)] ml-0.5">*</span>}
        {extra}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm border border-[var(--tc-border)] rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  originalValue,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  originalValue: string;
  options: string[];
  onChange: (v: string) => void;
  className?: string;
}) {
  const editado = value !== originalValue;
  return (
    <div className={className}>
      <div className="flex items-center gap-2 mb-1">
        <label className="block text-xs text-[var(--tc-ink-soft)]">{label}</label>
        {editado && (
          <span className="text-xs font-semibold text-[var(--tc-danger-ink)] bg-[var(--tc-danger-bg)] px-1.5 py-0.5 rounded">
            Editado
          </span>
        )}
      </div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={
          "w-full text-sm border rounded-md px-3 py-1.5 focus:outline-none focus:ring-2 transition-colors " +
          (editado
            ? "border-[var(--tc-danger-border)] bg-[var(--tc-danger-bg)] focus:ring-red-400"
            : "border-[var(--tc-border)] bg-[var(--tc-surface)] focus:ring-indigo-500")
        }
      >
        <option value="">—</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-[var(--tc-ink)] cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-[var(--tc-border)] text-indigo-600 focus:ring-indigo-500"
      />
      {label}
    </label>
  );
}
