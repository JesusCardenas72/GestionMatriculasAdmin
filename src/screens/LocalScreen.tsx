import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AppConfig } from "../../electron/config-store";
import {
  ESTADO,
  ESTADO_ASIGNATURA_LABEL,
  type AsignaturaLocal,
  type EstadoTramite,
  type MatriculaLocal,
  type Solicitud,
} from "../api/types";
import { cursosStore } from "../api/cursosStore";
import { describirFlowError } from "../api/client";
import { actualizarSolicitud, borrarSolicitud, crearAmpliacion, listarAsignaturasSolicitud, obtenerPDF, subirMatriculaEditada } from "../api/solicitudes";
import { enviarEmail, type CorreoPreparado } from "../api/email";
import { useEstadoYCorreo } from "../hooks/useEstadoYCorreo";
import { useSolicitudes } from "../hooks/useSolicitudes";
import { useLocalMatriculas } from "../hooks/useLocalMatriculas";
import { usePagosFraccionados } from "../hooks/usePagosFraccionados";
import { pagoDe, situacionSegundoPago } from "../utils/pagosFraccionados";
import { useCursoContext } from "../contexts/CursoContextProvider";
import { useAppMode } from "../contexts/AppModeProvider";
import LocalList from "../components/LocalList";
import LocalDetail from "../components/LocalDetail";
import ResizableColumns from "../components/ResizableColumns";
import TramitarEmailModal from "../components/TramitarEmailModal";
import type { AsignaturaEmail } from "../utils/emailTemplate";
import type { AmpliacionPdfProps } from "../pdf/buildAmpliacionPdf";
import { calcularCuantiaAmpliacion, cursoActualDesdeAmpliacion } from "../utils/ampliacionUtils";
import { calcularCursoEscolar } from "../utils/cursoEscolar";
import { solicitudALocal } from "../utils/solicitudALocal";
import { normNombre } from "../utils/horarioEnvio";
import { buscarHorarioDeMatricula } from "../utils/certificadoHorario";
import { construirCargaDesdeStore } from "../utils/horariosPersistencia";
import type { HorarioAlumno } from "../horarios/types";
import { CertificadoHorarioModal } from "../components/modals/CertificadoHorarioModal";
import CorreoGenericoModal from "../components/modals/CorreoGenericoModal";
import RecordatorioFraccionadoModal from "../components/modals/RecordatorioFraccionadoModal";
import { ConflictoNubeModal } from "../components/modals/ConflictoNubeModal";
import ConfirmDialog from "../components/ConfirmDialog";
import ProgressDialog from "../components/modals/ProgressDialog";
import EnlazarAmpliacionModal from "../components/modals/EnlazarAmpliacionModal";
import { candidatasOriginal, enlacesLocalesReconstruidos, enlazarLocal, tieneAmpliacion } from "../utils/enlaceAmpliacion";
import { estaEnEspera } from "../utils/ampliacionEnEspera";
import { avisar, confirmar } from "../utils/dialogos";


function LocalEmailModal({
  matricula,
  estado,
  config,
  open,
  onClose,
}: {
  matricula: MatriculaLocal;
  estado: EstadoTramite;
  config: AppConfig;
  open: boolean;
  onClose: () => void;
}) {
  const envioCorreo = useEstadoYCorreo();
  const esDocumentacion = estado === ESTADO.PENDIENTE_VALIDACION;
  const solicitudLike = {
    rowId: matricula.rowId ?? "",
    nOrden: matricula.nOrden ?? null,
    nombre: matricula.nombre,
    apellidos: matricula.apellidos,
    dni: matricula.dni,
    email: matricula.email,
    ensenanzaCurso: matricula.ensenanzaCurso,
    especialidad: matricula.especialidad,
    estado,
    docFaltante: matricula.docFaltante ?? "",
    repetidor: matricula.repetidor ?? false,
    cursoEscolar: null,
    telefono: matricula.telefono ?? null,
    fechaNacimiento: matricula.fechaNacimiento ?? null,
    domicilio: matricula.domicilio ?? null,
    localidad: matricula.localidad ?? null,
    provincia: matricula.provincia ?? null,
    cp: matricula.cp ?? null,
    formaPago: matricula.formaPago ?? null,
    reduccionTasas: matricula.reduccionTasas ?? null,
    autorizacionImagen: matricula.autorizacionImagen ?? false,
    disponibilidadManana: matricula.disponibilidadManana ?? false,
    horaSalida: matricula.horaSalida ?? null,
  };
  const asignaturas: AsignaturaEmail[] = matricula.asignaturas.map((a) => ({
    nombre: a.nombre,
    estado: a.estado,
  }));

  /** Primero guarda el estado (sin correo) y después envía el correo por el Flow único. */
  async function handleConfirm(observaciones: string, correo: CorreoPreparado) {
    const rowId = matricula.rowId;
    if (!rowId) return;
    try {
      const ok = await envioCorreo.ejecutar(
        () => actualizarSolicitud(config, {
          rowId,
          nuevoEstado: estado,
          docFaltante: observaciones,
          email: matricula.email,
          enviarEmail: false,
        }),
        () => enviarEmail(config, {
          nombre: `${matricula.nombre} ${matricula.apellidos}`,
          ...correo,
        }),
      );
      if (ok) onClose();
    } catch (e) {
      await avisar(`No se ha podido cambiar el estado, así que no se ha enviado el correo.\n\n${describirFlowError(e)}`);
    }
  }

  return (
    <TramitarEmailModal
      mode={esDocumentacion ? "documentacion" : "tramitar"}
      open={open}
      solicitud={solicitudLike as never}
      asignaturas={asignaturas}
      observacionesIniciales={esDocumentacion ? (matricula.docFaltante ?? "") : ""}
      loading={envioCorreo.enviando}
      errorCorreo={envioCorreo.errorCorreo}
      onConfirm={(observaciones, correo) => void handleConfirm(observaciones, correo)}
      onCancel={onClose}
    />
  );
}

interface Props {
  config: AppConfig;
}


function toIsoDate(s: string | null | undefined): string | null {
  if (!s) return null;
  return s.split("T")[0];
}

export default function LocalScreen({ config }: Props) {
  const qc = useQueryClient();
  const { curso } = useCursoContext();
  const { isSoloLectura } = useAppMode();
  const { matriculas, isLoading, isFetching, refetch, actualizar, eliminar, marcarSubida, guardarLote } = useLocalMatriculas(curso);
  const pagosFraccionados = usePagosFraccionados(curso);
  const eliminarRef = useRef(eliminar);
  eliminarRef.current = eliminar;
  const actualizarRef = useRef(actualizar);
  actualizarRef.current = actualizar;
  const pendienteTramitacionQuery = useSolicitudes(config, ESTADO.PENDIENTE_TRAMITACION, curso);
  const pendienteValidacionQuery = useSolicitudes(config, ESTADO.PENDIENTE_VALIDACION, curso);
  const tramitadasQuery = useSolicitudes(config, ESTADO.TRAMITADO, curso);
  const [selected, setSelected] = useState<MatriculaLocal | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const isSyncingRef = useRef(false);
  isSyncingRef.current = isSyncing;
  const [isSaving, setIsSaving] = useState(false);
  const [showEnlazarAmpliacion, setShowEnlazarAmpliacion] = useState(false);
  const [subirError, setSubirError] = useState<string | null>(null);
  const [isSubiendoTodo, setIsSubiendoTodo] = useState(false);
  const [subirTodoError, setSubirTodoError] = useState<string | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [conflictoNube, setConflictoNube] = useState<{ local: MatriculaLocal; nube: Solicitud } | null>(null);
  const [isActualizandoDesdeNube, setIsActualizandoDesdeNube] = useState(false);

  // Estados para diálogos de confirmación y progreso de nube
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    tone?: "primary" | "danger";
    confirmLabel?: string;
    textoConfirmacion?: string;
    onConfirm: () => void;
  } | null>(null);
  const [progressDialog, setProgressDialog] = useState<{
    title: string;
    current: number;
    total: number;
  } | null>(null);

  // Auto-sincronización: descarga matrículas telemáticas de Dataverse que no estén en local
  // (estados: Pendiente de tramitación, Pendiente de validación y Tramitado)
  useEffect(() => {
    if (
      isLoading ||
      !pendienteTramitacionQuery.data ||
      !pendienteValidacionQuery.data ||
      !tramitadasQuery.data ||
      isSyncingRef.current
    )
      return;

    // RED DE SEGURIDAD: si alguna lista devuelve menos filas de las que dice tener en
    // total (lista truncada / paginación incompleta), no borrar ningún registro local.
    // Las altas nuevas sí se incorporan igualmente.
    const listaCompleta =
      (pendienteTramitacionQuery.data.total === 0 ||
        pendienteTramitacionQuery.data.solicitudes.length >= pendienteTramitacionQuery.data.total) &&
      (pendienteValidacionQuery.data.total === 0 ||
        pendienteValidacionQuery.data.solicitudes.length >= pendienteValidacionQuery.data.total) &&
      (tramitadasQuery.data.total === 0 ||
        tramitadasQuery.data.solicitudes.length >= tramitadasQuery.data.total);

    // Mapa para «actualizar desde la nube»: SOLO registros sin cambios pendientes,
    // para no pisar ediciones locales aún sin subir.
    const localPorRowId = new Map(
      matriculas
        .filter((m) => m.rowId !== null && !m._pendienteSubida && !m.esTemporal)
        .map((m) => [m.rowId!, m]),
    );
    // Conjunto para detectar re-descargas: TODOS los registros reales con rowId,
    // INCLUIDOS los pendientes de subida. Si se excluyeran, al editar una matrícula
    // su gemela de la nube se volvería a descargar como un duplicado nuevo.
    const localRowIds = new Set(
      matriculas
        .filter((m) => m.rowId !== null && !m.esTemporal)
        .map((m) => m.rowId!),
    );
    const remotas = [
      ...pendienteTramitacionQuery.data.solicitudes,
      ...pendienteValidacionQuery.data.solicitudes,
      ...tramitadasQuery.data.solicitudes,
    ];
    const remoteRowIds = new Set(remotas.map((s) => s.rowId));
    const vistos = new Set<string>();
    const nuevas = remotas.filter((s) => {
      if (localRowIds.has(s.rowId)) return false;
      if (vistos.has(s.rowId)) return false;
      vistos.add(s.rowId);
      return true;
    });

    // Detecta duplicados y huérfanos. Solo se borra si la lista de la nube llegó
    // completa (red de seguridad). Se agrupan los registros reales por rowId:
    //  · Huérfano (rowId ya no está en la nube): se borran los NO pendientes.
    //  · Duplicado (varios registros con el mismo rowId): si alguno tiene cambios
    //    pendientes se conservan TODOS los pendientes y se borran las copias
    //    re-descargadas; si ninguno es pendiente, se conserva el primero.
    const obsoletosSet = new Set<string>();
    if (listaCompleta) {
      const porRowId = new Map<string, MatriculaLocal[]>();
      for (const m of matriculas) {
        if (m.esTemporal) continue; // placeholder de horarios, nunca existe en la nube
        if (m.rowId === null) continue; // creación local en curso (ampliación no subida)
        if (!porRowId.has(m.rowId)) porRowId.set(m.rowId, []);
        porRowId.get(m.rowId)!.push(m);
      }
      for (const [rowId, grupo] of porRowId) {
        if (!remoteRowIds.has(rowId)) {
          for (const m of grupo) {
            if (!m._pendienteSubida) obsoletosSet.add(m.localId);
          }
          continue;
        }
        if (grupo.length <= 1) continue;
        if (grupo.some((m) => m._pendienteSubida)) {
          // Conservar el trabajo local: borrar solo las copias re-descargadas.
          for (const m of grupo) {
            if (!m._pendienteSubida) obsoletosSet.add(m.localId);
          }
        } else {
          // Todas son copias de la nube: conservar la primera, borrar el resto.
          let conservado = false;
          for (const m of grupo) {
            if (!conservado) {
              conservado = true;
              continue;
            }
            obsoletosSet.add(m.localId);
          }
        }
      }
    }
    const obsoletos: string[] = [...obsoletosSet];

    // Detecta registros que ya existen en local pero que la nube ha modificado desde
    // la última sincronización (compara modifiedon de Dataverse con _nubeModificadoEn).
    // Se omiten los marcados como obsoletos (se van a borrar en este mismo ciclo).
    const vistosAct = new Set<string>();
    const actualizadas = remotas.filter((s) => {
      const local = localPorRowId.get(s.rowId);
      if (!local) return false;
      if (obsoletosSet.has(local.localId)) return false;
      if (vistosAct.has(s.rowId)) return false;
      vistosAct.add(s.rowId);
      if (!local._nubeModificadoEn) return true; // sin marca de sincronización → re-descargar
      return s.modifiedon > local._nubeModificadoEn;
    });

    // Detecta duplicados y huérfanos: registros locales con rowId que ya no está en
    // ninguna de las 3 listas remotas o cuyo rowId ya quedó representado por otro localId.
    // Solo se borran si la lista de la nube llegó completa (red de seguridad).
    //
    // La copia con _pendienteSubida tiene prioridad: si hay varias copias del mismo
    // rowId, se conserva la primera que tiene cambios pendientes (edits del usuario)
    // y se borran las copias sincronizadas redundantes.
    const pendingByRowId = new Map<string, string>(); // rowId → localId de la copia pendiente
    for (const m of matriculas) {
      if (m.esTemporal || !m.rowId || !m._pendienteSubida) continue;
      if (!pendingByRowId.has(m.rowId)) pendingByRowId.set(m.rowId, m.localId);
    }

    const conservados = new Set<string>();
    const huerfanos: string[] = [];
    if (listaCompleta) {
      for (const m of matriculas) {
        if (m.esTemporal) continue; // placeholder de horarios, nunca existe en la nube
        if (m.rowId === null) continue; // creación local en curso (ampliación no subida)
        if (!remoteRowIds.has(m.rowId)) {
          if (!m._pendienteSubida) obsoletos.push(m.localId); // huérfano sin cambios
          continue;
        }
        if (conservados.has(m.rowId)) {
          obsoletos.push(m.localId); // duplicado del mismo rowId
          continue;
        }
        // Si existe una copia pendiente para este rowId y esta no lo es → redundante
        const canonicalPendingId = pendingByRowId.get(m.rowId);
        if (canonicalPendingId && m.localId !== canonicalPendingId) {
          obsoletos.push(m.localId);
          continue;
        }
        conservados.add(m.rowId);
      }
    }

    obsoletos.push(...huerfanos);

    if (nuevas.length === 0 && obsoletos.length === 0 && actualizadas.length === 0) return;

    setIsSyncing(true);

    (async () => {
      try {
        // 1) Borrar obsoletos (uno a uno, son pocos normalmente)
        await Promise.allSettled(obsoletos.map((localId) => eliminarRef.current(localId)));

        // 2) Descargar asignaturas + PDF de Dataverse para todas las nuevas en paralelo
        if (nuevas.length > 0) {
          // Comprobar en bloque qué rowIds ya tienen PDF (descargados por el hook de fondo)
          const rowIdsNuevas = nuevas.map((s) => s.rowId);
          const pdfsCacheados = await cursosStore.tienePdfBatch(curso, rowIdsNuevas);

          const resultados = await Promise.allSettled(
            nuevas.map(async (solicitud) => {
              // Si el hook de fondo ya descargó el PDF para este rowId, aprovecharlo
              const pdfKey = solicitud.rowId; // siempre tenemos rowId aquí
              if (pdfsCacheados[pdfKey]) {
                const asigs = await listarAsignaturasSolicitud(config, {
                  matriculaId: solicitud.rowId,
                });
                return { ...solicitudALocal(solicitud, asigs), _tienePdf: true };
              }

              // Asignaturas y PDF de Dataverse en paralelo
              const [asigResult, pdfResult] = await Promise.allSettled([
                listarAsignaturasSolicitud(config, { matriculaId: solicitud.rowId }),
                obtenerPDF(config, solicitud.rowId),
              ]);
              const asigs = asigResult.status === "fulfilled" ? asigResult.value : [];
              const record = solicitudALocal(solicitud, asigs);

              // PDF de Dataverse obtenido correctamente
              if (pdfResult.status === "fulfilled" && pdfResult.value.contentBase64) {
                await cursosStore.guardarPdf(curso, pdfKey, pdfResult.value.contentBase64);
                return { ...record, _tienePdf: true };
              }

              // Si pdfResult es rejected = error real (502, red, etc.) → generar con marca de agua
              // Si fulfilled pero sin contentBase64 = Dataverse no tiene adjunto → no generar nada
              if (pdfResult.status === "rejected") {
                try {
                  const { matriculaLocalToPdfProps } = await import("../pdf/buildMatriculaPdf");
                  const { buildMatriculaPdfHtml } = await import("../utils/pdfMatricula");
                  const { addWatermarkToHtml } = await import("../utils/pdfWatermark");
                  const html = addWatermarkToHtml(
                    buildMatriculaPdfHtml(matriculaLocalToPdfProps(record)),
                    "ERROR DESCARGA",
                    "generado localmente",
                  );
                  const gen = await window.adminAPI.pdf.generarBase64(html);
                  if (gen.success && gen.base64) {
                    await cursosStore.guardarPdf(curso, pdfKey, gen.base64);
                    return { ...record, _tienePdf: true };
                  }
                } catch {
                  // silencioso — se podrá obtener manualmente
                }
              }

              return record; // _tienePdf: false si todo falló
            }),
          );
          const records = resultados
            .filter((r): r is PromiseFulfilledResult<MatriculaLocal> => r.status === "fulfilled")
            .map((r) => r.value);
          // 3) Guardar todo el lote en una sola escritura del archivo
          if (records.length > 0) await guardarLote(records);
        }

        // 4) Actualizar registros que ya existen en local pero la nube ha cambiado
        if (actualizadas.length > 0) {
          await Promise.allSettled(
            actualizadas.map(async (solicitud) => {
              const localExistente = localPorRowId.get(solicitud.rowId)!;

              const asigs = await listarAsignaturasSolicitud(config, {
                matriculaId: solicitud.rowId,
              });

              // Preservar horarios asignados manualmente por localId de asignatura
              const horariosPorRowId = new Map<string, string | null>(
                localExistente.asignaturas
                  .filter((a) => a.rowId !== null)
                  .map((a) => [a.rowId!, a.horario]),
              );

              const asignaturasActualizadas: AsignaturaLocal[] = asigs.map((a) => ({
                localId:
                  localExistente.asignaturas.find((la) => la.rowId === a.rowId)?.localId ??
                  crypto.randomUUID(),
                rowId: a.rowId,
                asignaturaId: a.asignaturaId,
                codigo:
                  localExistente.asignaturas.find((la) => la.rowId === a.rowId)?.codigo ?? 0,
                nombre: a.nombre,
                estado: a.estado,
                observaciones: a.observaciones,
                horario: horariosPorRowId.get(a.rowId) ?? null,
              }));

              const now = new Date().toISOString();
              await actualizarRef.current(localExistente.localId, {
                nOrden: solicitud.nOrden,
                nombreMatricula: solicitud.nombreMatricula,
                nombre: solicitud.nombre,
                apellidos: solicitud.apellidos,
                dni: solicitud.dni,
                email: solicitud.email,
                telefono: solicitud.telefono,
                fechaNacimiento: solicitud.fechaNacimiento,
                domicilio: solicitud.domicilio,
                localidad: solicitud.localidad,
                provincia: solicitud.provincia,
                cp: solicitud.cp,
                ensenanzaCurso: solicitud.ensenanzaCurso,
                especialidad: solicitud.especialidad,
                formaPago: solicitud.formaPago,
                reduccionTasas: solicitud.reduccionTasas,
                autorizacionImagen: solicitud.autorizacionImagen,
                disponibilidadManana: solicitud.disponibilidadManana,
                horaSalida: solicitud.horaSalida,
                docFaltante: solicitud.docFaltante,
                repetidor: solicitud.repetidor ?? localExistente.repetidor ?? false,
                anulacion: solicitud.anulacion ?? localExistente.anulacion ?? false,
                ampliacion: solicitud.ampliacion ?? localExistente.ampliacion ?? false,
                ampliada: solicitud.ampliada ?? localExistente.ampliada ?? false,
                asignaturas: asignaturasActualizadas,
                _nubeModificadoEn: solicitud.modifiedon,
                _modificadoEn: now,
              });
            }),
          );
        }
      } finally {
        setIsSyncing(false);
      }
    })();
  }, [
    isLoading,
    pendienteTramitacionQuery.data,
    pendienteValidacionQuery.data,
    tramitadasQuery.data,
    matriculas,
    config,
    qc,
  ]);

  // Reconciliación de punteros de sustitución. La relación fantasma↔real es
  // bidireccional: el fantasma «sustituido» guarda `sustituidoPorLocalId` (→ real)
  // y la matrícula real debe guardar el puntero inverso `sustituyeATemporalId`
  // (→ fantasma). Algunas operaciones (p. ej. «Quitar vínculo») o datos de
  // versiones antiguas podían dejar la real sin su puntero directo: el fantasma
  // quedaba «sustituido» pero la ficha real mostraba el desplegable vacío. Aquí
  // se restaura el vínculo directo cuando falta.
  //
  // Se ejecuta UNA sola vez por curso (ref): `actualizar` tiene referencia
  // inestable y cada escritura invalida la query, así que dejarlo reactivo
  // provocaría un bucle de recargas ("Cargando" infinito).
  const reconciliadoRef = useRef<string | null>(null);
  useEffect(() => {
    if (isLoading || isSyncingRef.current) return;
    if (reconciliadoRef.current === curso) return;
    reconciliadoRef.current = curso; // marcar antes de escribir → sin reintentos
    const porLocalId = new Map(matriculas.map((m) => [m.localId, m] as const));
    const arreglos: Array<{ realLocalId: string; temporalId: string }> = [];
    for (const t of matriculas) {
      if (!t.esTemporal || t.temporalEstado !== "sustituido" || !t.sustituidoPorLocalId) continue;
      const real = porLocalId.get(t.sustituidoPorLocalId);
      if (!real || real.esTemporal || real.sustituyeATemporalId) continue;
      arreglos.push({ realLocalId: real.localId, temporalId: t.localId });
    }
    if (arreglos.length === 0) return;
    (async () => {
      for (const a of arreglos) {
        await actualizar(a.realLocalId, { sustituyeATemporalId: a.temporalId });
      }
    })();
  }, [isLoading, matriculas, actualizar, curso]);

  // Ampliaciones descargadas de la nube que ya están enlazadas allí (mismo curso
  // y mismo nº de orden que su original) pero llegan a Local sin el vínculo:
  // se les pone `origenRowId` y el «N,1». Solo toca Local; Dataverse ya está bien.
  // La ref evita repetir la misma escritura mientras la query se recarga.
  const enlacesEnCursoRef = useRef(new Set<string>());
  useEffect(() => {
    if (isLoading || isSyncingRef.current) return;
    const arreglos = enlacesLocalesReconstruidos(matriculas).filter(
      (a) => !enlacesEnCursoRef.current.has(a.localId),
    );
    if (arreglos.length === 0) return;
    for (const a of arreglos) enlacesEnCursoRef.current.add(a.localId);
    (async () => {
      for (const a of arreglos) {
        try {
          await actualizarRef.current(a.localId, a.cambios);
        } finally {
          enlacesEnCursoRef.current.delete(a.localId);
        }
      }
    })();
  }, [isLoading, matriculas]);

  // Mantiene el panel derecho actualizado si el registro seleccionado cambia en la lista
  useEffect(() => {
    if (!selected) return;
    const actualizado = matriculas.find((m) => m.localId === selected.localId);
    if (actualizado) setSelected(actualizado);
  }, [matriculas, selected]);

  async function handleSaveEdit(changes: Partial<MatriculaLocal>) {
    if (!selected) return;
    setIsSaving(true);
    try {
      await actualizar(selected.localId, changes);
    } finally {
      setIsSaving(false);
    }
  }

  /**
   * Obtiene el PDF para la matrícula seleccionada.
   * Orden de preferencia:
   *   1. PDF de Dataverse (original con documentación adjunta) — solo si tiene rowId y no es ampliación
   *   2. PDF generado desde los datos del formulario (fallback automático)
   * Las ampliaciones siempre generan su propio PDF (no tienen adjunto en Dataverse).
   */
  async function handleObtenerPdf() {
    if (!selected) return;
    setIsSaving(true);
    try {
      // ── Ampliación: siempre generar PDF propio ──────────────────────────────
      if (selected.ampliacion) {
        const { buildAmpliacionPdfBytes, uint8ToBase64 } = await import("../pdf/buildAmpliacionPdf");
        const pdfProps: AmpliacionPdfProps = {
          nombre: selected.nombre,
          apellidos: selected.apellidos,
          dni: selected.dni,
          email: selected.email,
          telefono: selected.telefono,
          fechaNacimiento: selected.fechaNacimiento,
          domicilio: selected.domicilio,
          localidad: selected.localidad,
          provincia: selected.provincia,
          cp: selected.cp,
          autorizacionImagen: selected.autorizacionImagen,
          disponibilidadManana: selected.disponibilidadManana,
          horaSalida: selected.horaSalida,
          cursoActual: cursoActualDesdeAmpliacion(selected.ensenanzaCurso),
          nuevoCurso: selected.ensenanzaCurso,
          especialidad: selected.especialidad,
          fechaInscripcion: selected.fechaInscripcion,
          asignaturas: selected.asignaturas.map((a) => ({
            nombre: a.nombre,
            estadoLabel: ESTADO_ASIGNATURA_LABEL[a.estado],
            horario: a.horario ?? undefined,
          })),
          formaPago: selected.formaPago,
          cuantia: calcularCuantiaAmpliacion(selected.ensenanzaCurso, selected.reduccionTasas),
          reduccionTasas: selected.reduccionTasas,
          nOrden: selected.nOrden,
        };
        const bytes = await buildAmpliacionPdfBytes(pdfProps);
        const base64 = uint8ToBase64(bytes);
        await cursosStore.guardarPdf(curso, selected.localId, base64);
        await actualizar(selected.localId, { _tienePdf: true, _pendienteSubida: true });
        return;
      }

      // Clave del fichero PDF: rowId para solicitudes de Dataverse, localId si es puramente local
      const pdfKey = selected.rowId ?? selected.localId;

      // ── Solicitud normal: 1º intentar PDF de Dataverse ─────────────────────
      if (selected.rowId) {
        let errorDataverse = false;
        try {
          const resp = await obtenerPDF(config, selected.rowId);
          if (resp.contentBase64) {
            await cursosStore.guardarPdf(curso, pdfKey, resp.contentBase64);
            await actualizar(selected.localId, { _tienePdf: true, _pendienteSubida: true });
            return;
          }
          // resp vacío = Dataverse no tiene adjunto → generar limpio (sin marca de agua)
        } catch (e) {
          console.warn("Error al obtener PDF de Dataverse, generando localmente:", e);
          errorDataverse = true;
        }

        if (errorDataverse) {
          // Error real (502, red, etc.) → generar con marca de agua
          const { matriculaLocalToPdfProps } = await import("../pdf/buildMatriculaPdf");
          const { buildMatriculaPdfHtml } = await import("../utils/pdfMatricula");
          const { addWatermarkToHtml } = await import("../utils/pdfWatermark");
          const html = addWatermarkToHtml(
            buildMatriculaPdfHtml(matriculaLocalToPdfProps(selected)),
            "ERROR DESCARGA",
            "generado localmente",
          );
          const res = await window.adminAPI.pdf.generarBase64(html);
          if (res.success && res.base64) {
            await cursosStore.guardarPdf(curso, pdfKey, res.base64);
            await actualizar(selected.localId, { _tienePdf: true, _pendienteSubida: true });
          }
          return;
        }
      }

      // ── Sin adjunto en Dataverse o sin rowId: generar PDF limpio ────────────
      const { matriculaLocalToPdfProps } = await import("../pdf/buildMatriculaPdf");
      const { buildMatriculaPdfHtml } = await import("../utils/pdfMatricula");
      const html = buildMatriculaPdfHtml(matriculaLocalToPdfProps(selected));
      const result = await window.adminAPI.pdf.generarBase64(html);
      if (!result.success || !result.base64) {
        console.error("Error generando PDF de matrícula:", result.error);
        return;
      }
      await cursosStore.guardarPdf(curso, pdfKey, result.base64);
      await actualizar(selected.localId, { _tienePdf: true, _pendienteSubida: true });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleBorrar() {
    if (!selected) return;
    setIsSaving(true);
    try {
      await eliminar(selected.localId);
      setSelected(null);
    } finally {
      setIsSaving(false);
    }
  }

  /**
   * Deshace una ampliación (la copia «,1»): la borra en la nube y en este equipo
   * y quita la marca «Matrícula ampliada» de su original, que vuelve a poder
   * ampliarse con el interruptor.
   */
  function handleDeshacerAmpliacion() {
    if (!selected?.ampliacion || isSoloLectura) return;
    const amp = selected;
    const original = originalAmpliacion;
    const numero = amp._nOrdenDisplay ?? (amp.nOrden != null ? String(amp.nOrden) : "");
    setConfirmDialog({
      title: "Deshacer ampliación",
      message:
        `Se borrará la ampliación ${numero} (${amp.ensenanzaCurso}) de ${amp.nombre} ${amp.apellidos}` +
        (amp.rowId ? ", también en la nube, y no se puede recuperar" : "") +
        ".\n\n" +
        (original
          ? `La matrícula original Nº ${original.nOrden ?? "—"} (${original.ensenanzaCurso}) no se borra: deja de estar marcada como ampliada y podrá activar de nuevo «Ampliación de matrícula».`
          : "No se ha encontrado su matrícula original en este equipo: solo se borrará la ampliación.") +
        "\n\nSi la familia ya hizo esta ampliación por el formulario web, se perderá.",
      tone: "danger",
      confirmLabel: "Sí, deshacer ampliación",
      textoConfirmacion: "DESHACER",
      onConfirm: () => void ejecutarDeshacerAmpliacion(amp, original),
    });
  }

  /**
   * Matrícula marcada «Matrícula ampliada» cuya ampliación ya no existe (se
   * borró): le quita la marca y la sube, para poder volver a ampliarla.
   */
  function handleQuitarMarcaAmpliada() {
    if (!selected?.ampliada || selected.ampliacion || isSoloLectura) return;
    const m = selected;
    setConfirmDialog({
      title: "Quitar la marca «Matrícula ampliada»",
      message:
        `La matrícula Nº ${m.nOrden ?? "—"} (${m.ensenanzaCurso}) de ${m.nombre} ${m.apellidos} está marcada como ampliada, ` +
        "pero su ampliación ya no existe.\n\nSe quitará la marca (también en la nube) y podrás activar de nuevo «Ampliación de matrícula». " +
        "No se borra nada.",
      confirmLabel: "Quitar la marca",
      onConfirm: () => void ejecutarQuitarMarcaAmpliada(m),
    });
  }

  async function ejecutarQuitarMarcaAmpliada(m: MatriculaLocal) {
    setConfirmDialog(null);
    setIsSaving(true);
    try {
      const cambios: Partial<MatriculaLocal> = { ampliada: false, _pendienteSubida: true };
      await actualizar(m.localId, cambios);
      if (m.rowId) {
        try {
          await doSubirNube({ ...m, ...cambios });
        } catch (e) {
          await avisar(
            `La marca se ha quitado en este equipo, pero no se ha podido subir a la nube. Queda pendiente: súbela con «Subir a la nube».\n\n${describirFlowError(e)}`,
          );
        }
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function ejecutarDeshacerAmpliacion(amp: MatriculaLocal, original: MatriculaLocal | null) {
    setConfirmDialog(null);
    setIsSaving(true);
    try {
      if (amp.rowId) {
        try {
          await borrarSolicitud(config, { rowId: amp.rowId });
        } catch (e) {
          await avisar(`No se ha podido borrar la ampliación en la nube. No se ha cambiado nada.\n\n${describirFlowError(e)}`);
          return;
        }
      }
      try {
        await cursosStore.eliminarPdf(curso, amp.rowId ?? amp.localId);
      } catch {
        // Sin PDF guardado: nada que borrar.
      }
      await eliminar(amp.localId);
      setSelected(original);
      if (!original) return;
      const cambios: Partial<MatriculaLocal> = { ampliada: false, _pendienteSubida: true };
      await actualizar(original.localId, cambios);
      if (original.rowId) {
        try {
          await doSubirNube({ ...original, ...cambios });
        } catch (e) {
          await avisar(
            `La ampliación se ha borrado, pero la matrícula original no se ha podido subir a la nube. Queda pendiente: súbela con «Subir a la nube».\n\n${describirFlowError(e)}`,
          );
        }
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleEnviarCorreo() {
    if (!selected || !estadoSeleccionado) return;

    // Si tiene cambios pendientes de subida, sube primero
    if (selected._pendienteSubida) {
      setIsSaving(true);
      setSubirError(null);
      try {
        if (selected.rowId) {
          const res = await subirEspejo(selected);
          if (!res) {
            setIsSaving(false);
            return; // cancelado por el usuario: no se abre el modal de email
          }
          if (res.asignaturas) await actualizar(selected.localId, { asignaturas: res.asignaturas });
          await marcarSubida(selected.localId);
        }
      } catch (e) {
        setSubirError(e instanceof Error ? e.message : "Error al subir los datos");
        setIsSaving(false);
        return;
      } finally {
        setIsSaving(false);
      }
    }

    // Abre el modal de email
    setShowEmailModal(true);
  }

  function handleEnviarHorario() {
    if (!selected) return;
    void window.adminAPI.dialogoEnviarHorario.abrir(
      JSON.stringify({
        matricula: selected,
        candidatosNombre: candidatosNombreHorario,
        config,
        curso,
      }),
    );
  }

  const [showCorreoGenerico, setShowCorreoGenerico] = useState(false);
  const [showRecordatorioFraccionado, setShowRecordatorioFraccionado] = useState(false);

  const [certificado, setCertificado] = useState<{
    alumno: HorarioAlumno;
    nombre: string;
    dni: string;
    aviso?: string;
  } | null>(null);

  async function handleCertificadoHorario() {
    if (!selected) return;
    const ensenanzaCurso = (selected.ensenanzaCurso ?? "").trim();
    const especialidad = (selected.especialidad ?? "").trim();
    let horario: HorarioAlumno | null = null;
    let aviso: string | undefined;
    try {
      const store = await window.adminAPI.horarios.data.obtener(curso);
      horario = buscarHorarioDeMatricula(construirCargaDesdeStore(store).alumnos, {
        nOrden: selected.nOrden,
        ensenanzaCurso,
        especialidad,
        candidatosNombre: candidatosNombreHorario,
      });
      if (!horario) aviso = "Este alumno no tiene horario cargado en Horarios: la tabla saldrá vacía.";
    } catch (e) {
      aviso = `No se pudo leer el horario: ${e instanceof Error ? e.message : String(e)}`;
    }
    setCertificado({
      alumno: {
        clave: selected.localId,
        nombre: `${selected.apellidos}, ${selected.nombre}`,
        email: selected.email,
        ensenanzaCurso,
        especialidad,
        clases: horario?.clases ?? [],
      },
      nombre: [selected.nombre, selected.apellidos].map((s) => (s ?? "").trim()).filter(Boolean).join(" "),
      dni: (selected.dni ?? "").trim(),
      aviso,
    });
  }

  function buscarEnNube(rowId: string): Solicitud | undefined {
    const remotas = [
      ...(pendienteTramitacionQuery.data?.solicitudes ?? []),
      ...(pendienteValidacionQuery.data?.solicitudes ?? []),
      ...(tramitadasQuery.data?.solicitudes ?? []),
    ];
    return remotas.find((s) => s.rowId === rowId);
  }

  async function handleActualizarDesdeNube(local: MatriculaLocal, solicitudNube: Solicitud) {
    setIsActualizandoDesdeNube(true);
    try {
      const asigs = await listarAsignaturasSolicitud(config, { matriculaId: solicitudNube.rowId });

      const horariosPorRowId = new Map<string, string | null>(
        local.asignaturas
          .filter((a) => a.rowId !== null)
          .map((a) => [a.rowId!, a.horario]),
      );

      const asignaturasActualizadas: AsignaturaLocal[] = asigs.map((a) => ({
        localId: local.asignaturas.find((la) => la.rowId === a.rowId)?.localId ?? crypto.randomUUID(),
        rowId: a.rowId,
        asignaturaId: a.asignaturaId,
        codigo: local.asignaturas.find((la) => la.rowId === a.rowId)?.codigo ?? 0,
        nombre: a.nombre,
        estado: a.estado,
        observaciones: a.observaciones,
        horario: horariosPorRowId.get(a.rowId) ?? null,
      }));

      await actualizar(local.localId, {
        nOrden: solicitudNube.nOrden,
        nombreMatricula: solicitudNube.nombreMatricula,
        nombre: solicitudNube.nombre,
        apellidos: solicitudNube.apellidos,
        dni: solicitudNube.dni,
        email: solicitudNube.email,
        telefono: solicitudNube.telefono,
        fechaNacimiento: solicitudNube.fechaNacimiento,
        domicilio: solicitudNube.domicilio,
        localidad: solicitudNube.localidad,
        provincia: solicitudNube.provincia,
        cp: solicitudNube.cp,
        ensenanzaCurso: solicitudNube.ensenanzaCurso,
        especialidad: solicitudNube.especialidad,
        formaPago: solicitudNube.formaPago,
        reduccionTasas: solicitudNube.reduccionTasas,
        autorizacionImagen: solicitudNube.autorizacionImagen,
        disponibilidadManana: solicitudNube.disponibilidadManana,
        horaSalida: solicitudNube.horaSalida,
        docFaltante: solicitudNube.docFaltante,
        repetidor: solicitudNube.repetidor ?? local.repetidor ?? false,
        anulacion: solicitudNube.anulacion ?? local.anulacion ?? false,
        ampliacion: solicitudNube.ampliacion ?? local.ampliacion ?? false,
        ampliada: solicitudNube.ampliada ?? local.ampliada ?? false,
        asignaturas: asignaturasActualizadas,
        _nubeModificadoEn: solicitudNube.modifiedon,
        _pendienteSubida: false,
        _modificadoEn: new Date().toISOString(),
      });

      setConflictoNube(null);
    } finally {
      setIsActualizandoDesdeNube(false);
    }
  }

  // Resume los fallos de una subida masiva. Incluye el motivo real del primer
  // error (antes se descartaba con un `catch {}` y solo se veía el recuento),
  // que casi siempre es el mismo para todos: URL del flow mal configurada,
  // API key rechazada (401) o timeout.
  function resumenFallosSubida(fallos: string[], singular: string, plural: string): string {
    const n = fallos.length;
    const cabecera = `${n} ${n > 1 ? plural : singular} no se ${n > 1 ? "pudieron" : "pudo"} subir`;
    return `${cabecera}. Motivo: ${fallos[0]}${n > 1 ? ` (y ${n - 1} más; detalle completo en la consola)` : ""}`;
  }

  /**
   * Sube la matrícula a Dataverse en modo espejo (la nube queda como Local).
   *
   * Devuelve null si el usuario cancela; si no, las asignaturas releídas de la
   * nube ya con su rowId real (o null dentro del objeto si la relectura falló).
   *
   * Releer no es opcional: una asignatura creada en la subida sigue teniendo
   * rowId null en Local, y sin su identificador la siguiente subida volvería a
   * mandarla como nueva y Dataverse crearía otra fila.
   */
  async function subirEspejo(
    m: MatriculaLocal,
  ): Promise<{ asignaturas: AsignaturaLocal[] | null } | null> {
    // Una matrícula sin asignaturas en Local vaciaría las de la nube. Es lo
    // correcto si el usuario las ha borrado, pero también ocurre cuando la
    // descarga inicial de asignaturas falló y el registro quedó vacío sin avisar.
    if (m.asignaturas.length === 0) {
      const seguir = await confirmar(
        "Esta matrícula no tiene ninguna asignatura en Local.\n\n" +
          "Al subir, se borrarán también todas las que tenga en la nube.\n\n¿Continuar?",
      );
      if (!seguir) return null;
    }

    await subirMatriculaEditada(config, {
      rowId: m.rowId!,
      nOrden: m.nOrden != null ? String(m.nOrden) : null,
      nombre: m.nombre,
      apellidos: m.apellidos,
      dni: m.dni,
      email: m.email,
      telefono: m.telefono,
      fechaNacimiento: toIsoDate(m.fechaNacimiento),
      domicilio: m.domicilio,
      localidad: m.localidad,
      provincia: m.provincia,
      cp: m.cp,
      ensenanzaCurso: m.ensenanzaCurso,
      especialidad: m.especialidad,
      formaPago: m.formaPago,
      reduccionTasas: m.reduccionTasas,
      autorizacionImagen: m.autorizacionImagen,
      disponibilidadManana: m.disponibilidadManana,
      horaSalida: m.horaSalida,
      repetidor: m.repetidor,
      docFaltante: m.docFaltante,
      anulacion: m.anulacion,
      ampliacion: m.ampliacion,
      ampliada: m.ampliada,
      asignaturas: m.asignaturas.map((a) => ({
        rowId: a.rowId,
        codigo: a.codigo,
        nombre: a.nombre,
        estado: a.estado,
        observaciones: a.observaciones,
      })),
    });

    try {
      const enNube = await listarAsignaturasSolicitud(config, { matriculaId: m.rowId! });
      const porRowId = new Map(m.asignaturas.filter((a) => a.rowId).map((a) => [a.rowId!, a]));
      const porNombre = new Map(
        m.asignaturas.filter((a) => !a.rowId).map((a) => [a.nombre.trim().toLowerCase(), a]),
      );
      const asignaturas = enNube.map((a): AsignaturaLocal => {
        // Las recién creadas no tienen rowId que casar: se reconocen por nombre,
        // que es único dentro de una matrícula. Así conservan su horario y código.
        const previa = porRowId.get(a.rowId) ?? porNombre.get(a.nombre.trim().toLowerCase());
        return {
          localId: previa?.localId ?? crypto.randomUUID(),
          rowId: a.rowId,
          asignaturaId: a.asignaturaId,
          codigo: previa?.codigo ?? 0,
          nombre: a.nombre,
          estado: a.estado,
          observaciones: a.observaciones,
          horario: previa?.horario ?? null,
        };
      });
      return { asignaturas };
    } catch {
      // La subida sí ha ido bien. Si falla la relectura, la sincronización
      // automática traerá los rowId en la siguiente vuelta.
      return { asignaturas: null };
    }
  }

  async function doSubirNube(m: MatriculaLocal) {
    if (m.rowId) {
        const res = await subirEspejo(m);
        if (!res) return; // cancelado por el usuario
        await actualizar(m.localId, {
          ...(res.asignaturas ? { asignaturas: res.asignaturas } : {}),
          _pendienteSubida: false,
          _fueEditado: true,
          _nubeModificadoEn: new Date().toISOString(),
        });
      } else {
        const result = await crearAmpliacion(config, {
          nombre: m.nombre,
          apellidos: m.apellidos,
          dni: m.dni,
          email: m.email,
          telefono: m.telefono,
          fechaNacimiento: toIsoDate(m.fechaNacimiento),
          domicilio: m.domicilio,
          localidad: m.localidad,
          provincia: m.provincia,
          cp: m.cp,
          ensenanzaCurso: m.ensenanzaCurso,
          especialidad: m.especialidad,
          formaPago: m.formaPago,
          reduccionTasas: m.reduccionTasas,
          autorizacionImagen: m.autorizacionImagen,
          disponibilidadManana: m.disponibilidadManana,
          horaSalida: m.horaSalida,
          repetidor: m.repetidor,
          cursoEscolar: m.cursoEscolar ?? calcularCursoEscolar(new Date().toISOString()) ?? "",
          asignaturas: m.asignaturas.map((a) => ({
            codigo: a.codigo,
            nombre: a.nombre,
            estado: a.estado,
          })),
          pdfBase64: m._tienePdf ? await cursosStore.leerPdf(curso, m.localId) : null,
        });
        await actualizar(m.localId, { rowId: result.rowId, _pendienteSubida: false, _fueEditado: true });
      }
  }

  async function handleSubirNube() {
    if (!selected) return;

    if (selected.rowId && selected._nubeModificadoEn && !selected.esTemporal) {
      const solicitudNube = buscarEnNube(selected.rowId);
      if (solicitudNube && solicitudNube.modifiedon > selected._nubeModificadoEn) {
        setConflictoNube({ local: selected, nube: solicitudNube });
        return;
      }
    }

    setIsSaving(true);
    setSubirError(null);
    try {
      await doSubirNube(selected);
    } catch (e) {
      setSubirError(e instanceof Error ? e.message : "Error desconocido al subir");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubirNubeConflicto() {
    if (!conflictoNube) return;
    setConflictoNube(null);
    setIsSaving(true);
    setSubirError(null);
    try {
      await doSubirNube(conflictoNube.local);
    } catch (e) {
      setSubirError(e instanceof Error ? e.message : "Error desconocido al subir");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubirNubeTodo() {
    const pendientes = matriculas.filter((m) => m._pendienteSubida && !m.esTemporal);
    if (pendientes.length === 0) return;
    setConfirmDialog({
      title: "Subir todo a la nube",
      message: `Se subirán ${pendientes.length} matrícula${pendientes.length > 1 ? "s" : ""} pendiente${pendientes.length > 1 ? "s" : ""} a Dataverse.\n\n¿Desea continuar?`,
      onConfirm: () => ejecutarSubirNubeTodo(pendientes),
    });
  }

  async function ejecutarSubirNubeTodo(pendientes: MatriculaLocal[]) {
    setConfirmDialog(null);
    setIsSubiendoTodo(true);
    setSubirTodoError(null);
    setProgressDialog({ title: "Subiendo a la nube…", current: 0, total: pendientes.length });
    const fallos: string[] = [];
    for (let i = 0; i < pendientes.length; i++) {
      const m = pendientes[i];
      try {
        await doSubirNube(m);
      } catch (e) {
        const motivo = describirFlowError(e);
        console.error(`[SubirTodo] ${m.apellidos}, ${m.nombre} (${m.localId})`, e);
        fallos.push(`${m.apellidos}, ${m.nombre}: ${motivo}`);
      }
      setProgressDialog({ title: "Subiendo a la nube…", current: i + 1, total: pendientes.length });
    }
    setProgressDialog(null);
    setIsSubiendoTodo(false);
    if (fallos.length > 0) {
      setSubirTodoError(resumenFallosSubida(fallos, "matrícula", "matrículas"));
    }
  }

  async function handleForzarSubidaTodo() {
    const todos = matriculas.filter((m) => !m.esTemporal && m.rowId);
    if (todos.length === 0) return;
    setConfirmDialog({
      title: "Forzar subida completa",
      message: `¿Subir TODOS los registros locales a la nube (${todos.length})?\n\nEsto sobreescribirá los datos de Dataverse con los valores actuales en local, incluyendo correcciones de formato de apellidos. La operación puede tardar varios minutos.`,
      tone: "danger",
      onConfirm: () => ejecutarForzarSubidaTodo(todos),
    });
  }

  async function ejecutarForzarSubidaTodo(todos: MatriculaLocal[]) {
    setConfirmDialog(null);
    setIsSubiendoTodo(true);
    setSubirTodoError(null);
    setProgressDialog({ title: "Forzando subida completa…", current: 0, total: todos.length });
    const fallos: string[] = [];
    for (let i = 0; i < todos.length; i++) {
      const m = todos[i];
      try {
        await doSubirNube(m);
      } catch (e) {
        const motivo = describirFlowError(e);
        console.error(`[ForzarSubida] ${m.apellidos}, ${m.nombre} (${m.localId})`, e);
        fallos.push(`${m.apellidos}, ${m.nombre}: ${motivo}`);
      }
      setProgressDialog({ title: "Forzando subida completa…", current: i + 1, total: todos.length });
    }
    setProgressDialog(null);
    setIsSubiendoTodo(false);
    if (fallos.length > 0) {
      setSubirTodoError(resumenFallosSubida(fallos, "registro", "registros"));
    }
  }

  async function handleDescargarNube() {
    if (!selected || !selected.rowId || selected.esTemporal) return;
    if (selected._pendienteSubida) {
      setConfirmDialog({
        title: "Descargar desde la nube",
        message: "Este registro tiene cambios sin subir. Si continúas, se perderán.\n\n¿Descargar de todas formas?",
        tone: "danger",
        onConfirm: () => ejecutarDescargarNube(),
      });
      return;
    }
    await ejecutarDescargarNube();
  }

  async function ejecutarDescargarNube() {
    if (!selected || !selected.rowId) return;
    setConfirmDialog(null);
    setIsSaving(true);
    try {
      const pdfKey = selected.rowId;
      await cursosStore.eliminarPdf(curso, pdfKey);
      await eliminar(selected.localId);
      setSelected(null);
      await Promise.all([
        pendienteTramitacionQuery.refetch(),
        pendienteValidacionQuery.refetch(),
        tramitadasQuery.refetch(),
      ]);
    } finally {
      setIsSaving(false);
    }
  }

  const [isDescargandoTodo, setIsDescargandoTodo] = useState(false);
  const [descargarTodoError, setDescargarTodoError] = useState<string | null>(null);

  async function handleDescargarTodo() {
    const conRowId = matriculas.filter((m) => !m.esTemporal && m.rowId !== null);
    if (conRowId.length === 0) return;
    const pendientes = conRowId.filter((m) => m._pendienteSubida);
    const aviso = pendientes.length > 0
      ? `${pendientes.length} matrícula${pendientes.length > 1 ? "s tienen" : " tiene"} cambios sin subir y se perderán.\n\n`
      : "";
    setConfirmDialog({
      title: "Descargar todo desde la nube",
      message: `${aviso}Se borrarán ${conRowId.length} registros locales y se volverán a descargar desde Dataverse.\n\n¿Desea continuar?`,
      tone: pendientes.length > 0 ? "danger" : "primary",
      onConfirm: () => ejecutarDescargarTodo(conRowId),
    });
  }

  async function ejecutarDescargarTodo(conRowId: MatriculaLocal[]) {
    setConfirmDialog(null);
    setIsDescargandoTodo(true);
    setDescargarTodoError(null);
    setSelected(null);
    setProgressDialog({ title: "Descargando desde la nube…", current: 0, total: conRowId.length });
    try {
      for (let i = 0; i < conRowId.length; i++) {
        const m = conRowId[i];
        await cursosStore.eliminarPdf(curso, m.rowId!);
        await eliminar(m.localId);
        setProgressDialog({ title: "Descargando desde la nube…", current: i + 1, total: conRowId.length });
      }
      setProgressDialog({ title: "Sincronizando con Dataverse…", current: conRowId.length, total: conRowId.length });
      await Promise.all([
        pendienteTramitacionQuery.refetch(),
        pendienteValidacionQuery.refetch(),
        tramitadasQuery.refetch(),
      ]);
    } catch {
      setDescargarTodoError("Error al limpiar los datos locales");
    } finally {
      setProgressDialog(null);
      setIsDescargandoTodo(false);
    }
  }

  const pendingUploads = matriculas.filter((m) => m._pendienteSubida && !m.esTemporal).length;

  // Temporales pendientes ofrecibles en el selector "Sustituye a…": los que no
  // están ya vinculados por OTRA matrícula real distinta de la seleccionada.
  const temporalesPendientes = useMemo(() => {
    const usados = new Set<string>();
    for (const m of matriculas) {
      if (!m.esTemporal && m.sustituyeATemporalId && m.localId !== selected?.localId) {
        usados.add(m.sustituyeATemporalId);
      }
    }
    return matriculas.filter(
      (m) => m.esTemporal && m.temporalEstado !== "sustituido" && !usados.has(m.localId),
    );
  }, [matriculas, selected?.localId]);

  const todosTemporales = useMemo(
    () => matriculas.filter((m) => m.esTemporal),
    [matriculas],
  );

  // Nombres (normalizados) con los que el horario del alumno seleccionado puede
  // estar cargado: su propio «Apellidos, Nombre» y, si sustituyó a un fantasma,
  // también el nombre _Temp del fantasma (el horario suele seguir bajo ese nombre).
  const candidatosNombreHorario = useMemo(() => {
    if (!selected) return [];
    const clave = (apellidos?: string | null, nombre?: string | null): string | null => {
      const a = (apellidos ?? "").trim();
      const n = (nombre ?? "").trim();
      const completo = a && n ? `${a}, ${n}` : a || n;
      return completo ? normNombre(completo) : null;
    };
    const out: string[] = [];
    const propio = clave(selected.apellidos, selected.nombre);
    if (propio) out.push(propio);
    if (selected.sustituyeATemporalId) {
      const temporal = matriculas.find((m) => m.localId === selected.sustituyeATemporalId);
      const claveTemp = clave(temporal?.apellidos, temporal?.nombre);
      if (claveTemp) out.push(claveTemp);
    }
    return out;
  }, [selected, matriculas]);

  // Cuando la ficha seleccionada es un fantasma, la matrícula real que lo
  // sustituyó (estado sustituido) o que lo tiene vinculado (pendiente de ejecutar).
  const sustitutoRealSeleccionado = useMemo(() => {
    if (!selected?.esTemporal) return null;
    if (selected.temporalEstado === "sustituido" && selected.sustituidoPorLocalId) {
      return matriculas.find((r) => r.localId === selected.sustituidoPorLocalId) ?? null;
    }
    return matriculas.find((r) => !r.esTemporal && r.sustituyeATemporalId === selected.localId) ?? null;
  }, [selected, matriculas]);

  const handleRomperRelacion = async (temporal: MatriculaLocal) => {
    if (isSoloLectura) return;
    const real =
      temporal.temporalEstado === "sustituido" && temporal.sustituidoPorLocalId
        ? matriculas.find((r) => r.localId === temporal.sustituidoPorLocalId)
        : matriculas.find((r) => !r.esTemporal && r.sustituyeATemporalId === temporal.localId);
    const quien = real ? `${real.apellidos}, ${real.nombre}` : "el alumno real";
    if (!await confirmar(`¿Romper la relación entre este alumno fantasma y ${quien}? El fantasma volverá al estado «pendiente».`)) return;
    if (real) await actualizar(real.localId, { sustituyeATemporalId: null, discrepanciaRevisada: false });
    if (temporal.temporalEstado === "sustituido") {
      await actualizar(temporal.localId, { temporalEstado: "pendiente", sustituidoPorLocalId: null });
    }
  };

  const estadoPorRowId = new Map<string, EstadoTramite>();
  for (const s of pendienteTramitacionQuery.data?.solicitudes ?? []) {
    estadoPorRowId.set(s.rowId, ESTADO.PENDIENTE_TRAMITACION);
  }
  for (const s of pendienteValidacionQuery.data?.solicitudes ?? []) {
    estadoPorRowId.set(s.rowId, ESTADO.PENDIENTE_VALIDACION);
  }
  for (const s of tramitadasQuery.data?.solicitudes ?? []) {
    estadoPorRowId.set(s.rowId, ESTADO.TRAMITADO);
  }
  const estadoSeleccionado: EstadoTramite | null =
    selected?.rowId ? estadoPorRowId.get(selected.rowId) ?? null : null;

  // Ampliación seleccionada: su matrícula original (si ya está enlazada) o las
  // que pueden serlo (si no lo está todavía).
  const matriculasReales = matriculas.filter((m) => !m.esTemporal);
  const originalAmpliacion =
    selected?.ampliacion && selected.origenRowId !== selected.rowId
      ? matriculasReales.find(
          (m) => !m.ampliacion && m.localId !== selected.localId && m.rowId === selected.origenRowId,
        ) ?? null
      : null;
  const ampliacionSinEnlazar = !!selected?.ampliacion && !!selected.rowId && selected.origenRowId === selected.rowId;
  const candidatasAmpliacion =
    selected && ampliacionSinEnlazar ? candidatasOriginal(selected, matriculasReales) : [];

  async function handleEnlazarAmpliacion(originalLocalId: string) {
    const original = matriculasReales.find((m) => m.localId === originalLocalId);
    if (!selected || !original) return;
    const cambios = enlazarLocal(original);
    await actualizar(selected.localId, cambios.ampliacion);
    await actualizar(original.localId, cambios.original);
    setShowEnlazarAmpliacion(false);
  }

  const yaTieneAmpliacion = selected
    ? tieneAmpliacion(selected, matriculas)
    : false;

  return (
    <>
      <ResizableColumns
        id="local"
        defaultLeftSize="380px"
        rightHandle
        className="flex-1 overflow-hidden pr-2"
        left={
          <div className="h-full pl-6 pr-3 py-5">
            <div className="h-full bg-[var(--tc-card)] rounded-2xl border border-[var(--tc-border)] shadow-sm overflow-hidden flex flex-col">
            <div className="flex-1 min-h-0 flex flex-col">
              <LocalList
                data={matriculas}
                curso={curso}
                pagos={pagosFraccionados.pagos}
                isLoading={isLoading || isFetching}
                isSyncing={isSyncing}
                selectedId={selected?.localId ?? null}
                onSelect={setSelected}
                onRefresh={() => {
                  void refetch();
                  void pendienteTramitacionQuery.refetch();
                  void pendienteValidacionQuery.refetch();
                  void tramitadasQuery.refetch();
                }}
              />
            </div>
            {(pendingUploads > 0 || !isSoloLectura || matriculas.some((m) => !m.esTemporal && m.rowId)) && (
              <div className="shrink-0 p-3 border-t border-[var(--tc-border)] flex flex-col gap-1.5">
                {pendingUploads > 0 && (
                  <button
                    onClick={() => !isSoloLectura && void handleSubirNubeTodo()}
                    disabled={isSubiendoTodo || isSaving || isSoloLectura}
                    title={isSoloLectura ? "No disponible en modo Solo Lectura" : undefined}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl disabled:opacity-60 text-white text-xs font-semibold transition-colors shadow-sm disabled:cursor-not-allowed"
                    style={{ background: isSoloLectura ? "var(--tc-border)" : "var(--tc-primary)" }}
                  >
                    {isSubiendoTodo ? (
                      <>
                        <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Subiendo…
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 16V4m0 0L8 8m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M20 16v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2" strokeLinecap="round" />
                        </svg>
                        Subir todo a la nube ({pendingUploads})
                      </>
                    )}
                  </button>
                )}
                {!isSoloLectura && (
                  <button
                    onClick={() => void handleForzarSubidaTodo()}
                    disabled={isSubiendoTodo || isSaving}
                    title="Sube todos los registros locales a Dataverse, sobreescribiendo los datos de la nube con los valores locales actuales"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl disabled:opacity-60 text-xs font-semibold transition-colors border border-[var(--tc-border)] text-[var(--tc-ink-mute)] hover:text-[var(--tc-ink)] hover:border-[var(--tc-ink-mute)] disabled:cursor-not-allowed"
                  >
                    {isSubiendoTodo ? (
                      <>
                        <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                        Subiendo…
                      </>
                    ) : (
                      <>
                        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 16V4m0 0L8 8m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M20 16v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2" strokeLinecap="round" />
                        </svg>
                        Forzar subida completa
                      </>
                    )}
                  </button>
                )}
                {subirTodoError && (
                  <p className="text-xs text-[var(--tc-danger-ink)] text-center">{subirTodoError}</p>
                )}
                <button
                  onClick={() => void handleDescargarTodo()}
                  disabled={isDescargandoTodo || isSaving || isSyncing}
                  title="Borra todos los registros locales y los vuelve a descargar desde Dataverse"
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border disabled:opacity-60 text-xs font-semibold transition-colors disabled:cursor-not-allowed"
                  style={{ borderColor: "var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-bg-panel)" }}
                >
                  {isDescargandoTodo ? (
                    <>
                      <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Descargando…
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 8v8m0 0l-4-4m4 4l4-4" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M20 16v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2" strokeLinecap="round" />
                        <path d="M4 8V6a2 2 0 012-2h12a2 2 0 012 2v2" strokeLinecap="round" />
                      </svg>
                      Descargar todo
                    </>
                  )}
                </button>
                {descargarTodoError && (
                  <p className="text-xs text-[var(--tc-danger-ink)] text-center">{descargarTodoError}</p>
                )}
              </div>
            )}
            </div>
          </div>
        }
        right={
          <div className="h-full ml-3 mr-3 py-5 flex flex-col">
            {selected ? (
              <LocalDetail
                matricula={selected}
                config={config}
                estado={estadoSeleccionado}
                isSaving={isSaving}
                subirError={subirError}
                yaTieneAmpliacion={yaTieneAmpliacion}
                originalAmpliacion={originalAmpliacion}
                onEnlazarAmpliacion={
                  ampliacionSinEnlazar && !isSoloLectura ? () => setShowEnlazarAmpliacion(true) : undefined
                }
                readOnly={isSoloLectura}
                temporalesPendientes={temporalesPendientes}
                todosTemporales={todosTemporales}
                onSave={(changes) => void handleSaveEdit(changes)}
                onRevertirSustitucion={(temporalId) => {
                  if (isSoloLectura) return;
                  void actualizar(temporalId, { temporalEstado: "pendiente", sustituidoPorLocalId: null });
                }}
                sustitutoReal={sustitutoRealSeleccionado}
                onRomperRelacion={(temporal) => void handleRomperRelacion(temporal)}
                onMarcarDiscrepanciaRevisada={(realLocalId, revisada) => {
                  if (isSoloLectura) return;
                  void actualizar(realLocalId, { discrepanciaRevisada: revisada });
                }}
                onSubirNube={() => { if (!isSoloLectura) void handleSubirNube(); }}
                onDeshacerAmpliacion={handleDeshacerAmpliacion}
                onQuitarMarcaAmpliada={handleQuitarMarcaAmpliada}
                onSubirNubeTodo={() => { if (!isSoloLectura) void handleSubirNubeTodo(); }}
                pendingUploads={pendingUploads}
                onGenerarPdf={() => void handleObtenerPdf()}
                onBorrar={() => { if (!isSoloLectura) void handleBorrar(); }}
                onEnviarCorreo={() => void handleEnviarCorreo()}
                onCorreoGenerico={() => { if (!isSoloLectura) setShowCorreoGenerico(true); }}
                onRecordatorioFraccionado={() => { if (!isSoloLectura) setShowRecordatorioFraccionado(true); }}
                segundoPago={(() => {
                  const situacion = situacionSegundoPago(selected, pagosFraccionados.pagos);
                  return situacion ? { situacion, fecha: pagoDe(selected, pagosFraccionados.pagos)?.fecha ?? null } : null;
                })()}
                onMarcarSegundoPago={(pagado, fecha) => {
                  if (isSoloLectura) return;
                  pagosFraccionados.marcar(selected, pagado, fecha).catch((e: unknown) =>
                    void avisar(`No se ha podido guardar la marca del 2.º pago.\n\n${e instanceof Error ? e.message : String(e)}`),
                  );
                }}
                onEnviarHorario={() => { if (!isSoloLectura) handleEnviarHorario(); }}
                onCertificadoHorario={() => void handleCertificadoHorario()}
                onDescargarNube={() => void handleDescargarNube()}
                onDescargarTodo={() => void handleDescargarTodo()}
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-[var(--tc-primary-tint)] border border-[var(--tc-primary-border)] flex items-center justify-center mb-1">
                  <svg className="w-6 h-6 text-[var(--tc-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M3 9h18M9 21V9" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-[var(--tc-ink-soft)]">Selecciona una matrícula</p>
                {pendingUploads > 0 ? (
                  <p className="text-xs text-[var(--tc-warn-ink)] font-medium">
                    {pendingUploads} matrícula{pendingUploads > 1 ? "s" : ""} pendiente{pendingUploads > 1 ? "s" : ""} de subir
                  </p>
                ) : (
                  <p className="text-xs text-[var(--tc-ink-mute)]">Elige un registro del listado para ver sus detalles</p>
                )}
              </div>
            )}
          </div>
        }
      />
      {showCorreoGenerico && selected && !isSoloLectura && (
        <CorreoGenericoModal
          key={selected.localId}
          config={config}
          curso={curso}
          matricula={selected}
          onEnviado={() => setShowCorreoGenerico(false)}
          onCancel={() => setShowCorreoGenerico(false)}
        />
      )}
      {showRecordatorioFraccionado && !isSoloLectura && (
        <RecordatorioFraccionadoModal
          config={config}
          curso={curso}
          matriculas={matriculas}
          pagos={pagosFraccionados.pagos}
          onCerrar={() => setShowRecordatorioFraccionado(false)}
        />
      )}
      {certificado && (
        <CertificadoHorarioModal
          alumno={certificado.alumno}
          nombreInicial={certificado.nombre}
          dniInicial={certificado.dni}
          aviso={certificado.aviso}
          onCerrar={() => setCertificado(null)}
        />
      )}
      {selected && (
        <EnlazarAmpliacionModal
          open={showEnlazarAmpliacion && ampliacionSinEnlazar && !isSoloLectura}
          alumno={`${selected.nombre} ${selected.apellidos} · ${selected.ensenanzaCurso} · ${selected.especialidad ?? "—"}`}
          cursoAmpliacion={selected.ensenanzaCurso}
          candidatas={candidatasAmpliacion.map((c) => ({
            id: c.localId,
            nOrden: c.nOrden,
            nombre: `${c.nombre} ${c.apellidos}`,
            ensenanzaCurso: c.ensenanzaCurso,
            especialidad: c.especialidad,
            enEspera: estaEnEspera(c) ? c.ampliacionEnEspera!.cursoDestino : null,
          }))}
          confirmLabel="Enlazar"
          onConfirm={(id) => void handleEnlazarAmpliacion(id)}
          onCancel={() => setShowEnlazarAmpliacion(false)}
        />
      )}
      {showEmailModal && selected && estadoSeleccionado && (
        <LocalEmailModal
          matricula={selected}
          estado={estadoSeleccionado}
          config={config}
          open={showEmailModal}
          onClose={() => setShowEmailModal(false)}
        />
      )}
      {conflictoNube && (
        <ConflictoNubeModal
          local={conflictoNube.local}
          nube={conflictoNube.nube}
          onSubirMisambios={() => void handleSubirNubeConflicto()}
          onActualizarDesdeNube={() => void handleActualizarDesdeNube(conflictoNube.local, conflictoNube.nube)}
          onCancelar={() => setConflictoNube(null)}
          isLoading={isSaving || isActualizandoDesdeNube}
        />
      )}
      {confirmDialog && (
        <ConfirmDialog
          open
          title={confirmDialog.title}
          message={confirmDialog.message}
          tone={confirmDialog.tone}
          confirmLabel={confirmDialog.confirmLabel ?? "Continuar"}
          cancelLabel="Cancelar"
          textoConfirmacion={confirmDialog.textoConfirmacion}
          onConfirm={() => void confirmDialog.onConfirm()}
          onCancel={() => setConfirmDialog(null)}
        />
      )}
      {progressDialog && (
        <ProgressDialog
          open
          title={progressDialog.title}
          current={progressDialog.current}
          total={progressDialog.total}
        />
      )}
    </>
  );
}
