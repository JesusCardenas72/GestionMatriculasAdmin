import { useCallback, useMemo, useState, type ComponentProps } from "react";
import { ListOrdered, X } from "lucide-react";
import type { AppConfig } from "../../../electron/config-store";
import { ESTADO, type EstadoTramite, type MatriculaLocal } from "../../api/types";
import { useSolicitudes } from "../../hooks/useSolicitudes";
import { usePagosFraccionados } from "../../hooks/usePagosFraccionados";
import { useAppMode } from "../../contexts/AppModeProvider";
import type { HorarioAlumno } from "../../horarios/types";
import { nombreNatural } from "../../utils/certificadoHorario";
import type { FilaComunicar } from "../../utils/filasComunicar";
import { avisar } from "../../utils/dialogos";
import { CertificadoHorarioModal } from "../modals/CertificadoHorarioModal";
import CorreoGenericoModal from "../modals/CorreoGenericoModal";
import RecordatorioFraccionadoModal from "../modals/RecordatorioFraccionadoModal";
import SituacionMatriculaModal from "../modals/SituacionMatriculaModal";
import CorreoGenericoVariosModal from "../modals/CorreoGenericoVariosModal";
import { CorreosPanel, type TipoCorreoFila, type TipoCorreoVarios } from "./CorreosPanel";

type PropsPanel = ComponentProps<typeof CorreosPanel>;

/**
 * «3 · Comunicar › Correos» con los correos del menú «e-Mail's» de Local en
 * cada fila: Genérico, Situación de la matrícula, Horario y Certificado horario,
 * más el recordatorio del 2.º plazo a todos los de pago fraccionado. Abren las
 * mismas ventanas que en la ficha Local.
 */
export function CorreosComunicar({
  config,
  curso,
  matriculas,
  onEnviarHorario,
  ...panel
}: Omit<
  PropsPanel,
  "matriculas" | "curso" | "pagos" | "readOnly" | "estadoEnNube" | "onCorreo" | "onCorreoVarios" | "onRecordatorioFraccionado"
> & {
  config: AppConfig;
  curso: string;
  matriculas: MatriculaLocal[];
  /** Abre la ventana de envío del horario (queda en Seguimiento) para esa clave de horario. */
  onEnviarHorario: (clave: string) => void;
}) {
  const { isSoloLectura } = useAppMode();
  const { pagos } = usePagosFraccionados(curso);

  // Estado de cada matrícula en la nube (el correo de situación lo necesita).
  const pteTramitacion = useSolicitudes(config, ESTADO.PENDIENTE_TRAMITACION, curso);
  const pteValidacion = useSolicitudes(config, ESTADO.PENDIENTE_VALIDACION, curso);
  const tramitadas = useSolicitudes(config, ESTADO.TRAMITADO, curso);
  const estadoPorRowId = useMemo(() => {
    const mapa = new Map<string, EstadoTramite>();
    for (const s of pteTramitacion.data?.solicitudes ?? []) mapa.set(s.rowId, ESTADO.PENDIENTE_TRAMITACION);
    for (const s of pteValidacion.data?.solicitudes ?? []) mapa.set(s.rowId, ESTADO.PENDIENTE_VALIDACION);
    for (const s of tramitadas.data?.solicitudes ?? []) mapa.set(s.rowId, ESTADO.TRAMITADO);
    return mapa;
  }, [pteTramitacion.data, pteValidacion.data, tramitadas.data]);
  const estadoEnNube = useCallback(
    (m: MatriculaLocal) => (m.rowId ? estadoPorRowId.get(m.rowId) ?? null : null),
    [estadoPorRowId],
  );

  const [generico, setGenerico] = useState<MatriculaLocal | null>(null);
  const [genericoVarios, setGenericoVarios] = useState<MatriculaLocal[] | null>(null);
  // Situación y certificado de varias matrículas: una ventana detrás de otra.
  const [colaSituacion, setColaSituacion] = useState<Cola<{ m: MatriculaLocal; estado: EstadoTramite }> | null>(null);
  const [colaCertificado, setColaCertificado] = useState<Cola<DatosCertificado> | null>(null);
  // Recordatorio del 2.º plazo: null = cerrado; lista = a esas matrículas (todas, desde una fila).
  const [recordatorio, setRecordatorio] = useState<MatriculaLocal[] | null>(null);

  const datosCertificado = (f: FilaComunicar): DatosCertificado => {
    const m = f.matricula;
    return {
      alumno: f.horario ?? {
        clave: m?.localId ?? f.id,
        nombre: f.nombre,
        email: f.email,
        ensenanzaCurso: f.ensenanzaCurso,
        especialidad: f.especialidad,
        clases: [],
      },
      nombre: m
        ? [m.nombre, m.apellidos].map((s) => (s ?? "").trim()).filter(Boolean).join(" ")
        : nombreNatural(f.nombre),
      dni: (m?.dni ?? "").trim(),
      aviso: f.horario ? undefined : "Este alumno no tiene horario cargado en Horarios: la tabla saldrá vacía.",
    };
  };

  const onCorreo = (tipo: TipoCorreoFila, f: FilaComunicar) => {
    const m = f.matricula;
    if (tipo === "generico") {
      if (m && !isSoloLectura) setGenerico(m);
      return;
    }
    if (tipo === "situacion") {
      const estado = m ? estadoEnNube(m) : null;
      if (!m || estado == null || isSoloLectura) return;
      if (m._pendienteSubida) {
        void avisar(
          "Esta matrícula tiene cambios sin subir a la nube.\n\nSúbelos antes desde la pestaña Local («Subir a la nube») y vuelve a enviar el correo de situación.",
        );
        return;
      }
      setColaSituacion({ lista: [{ m, estado }], i: 0 });
      return;
    }
    if (tipo === "horario") {
      if (isSoloLectura) return;
      if (f.horario) onEnviarHorario(f.horario.clave);
      else void avisar(`${f.nombre || "Este alumno"} no tiene horario en la carga actual.\n\nNo hay horario que enviar.`);
      return;
    }
    // Certificado horario: con la tabla de su horario (vacía si no tiene).
    setColaCertificado({ lista: [datosCertificado(f)], i: 0 });
  };

  /** Botón «e-Mail's» de las marcadas. */
  const onCorreoVarios = async (tipo: TipoCorreoVarios, filas: FilaComunicar[]) => {
    const enLocal = filas.flatMap((f) => (f.matricula && !f.matricula.esTemporal ? [f.matricula] : []));
    if (tipo === "certificado") {
      if (filas.length) setColaCertificado({ lista: filas.map(datosCertificado), i: 0 });
      return;
    }
    if (isSoloLectura) return;
    if (tipo === "generico") {
      if (enLocal.length) setGenericoVarios(enLocal);
      return;
    }
    if (tipo === "horario") {
      panel.onEnviar(filas.flatMap((f) => (f.horario ? [f.horario.clave] : [])));
      return;
    }
    if (tipo === "fraccionado") {
      // Con sus otras matrículas (ampliación o segundo instrumento), que van en el mismo correo.
      const nombres = new Set(enLocal.map(claveAlumno));
      setRecordatorio(matriculas.filter((m) => nombres.has(claveAlumno(m))));
      return;
    }
    // Situación de la matrícula: solo las que tienen estado en la nube y nada pendiente de subir.
    const lista: { m: MatriculaLocal; estado: EstadoTramite }[] = [];
    const sinEstado: string[] = [];
    const sinSubir: string[] = [];
    for (const m of enLocal) {
      const estado = estadoEnNube(m);
      const nombre = `${m.apellidos}, ${m.nombre}`;
      if (estado == null) sinEstado.push(nombre);
      else if (m._pendienteSubida) sinSubir.push(nombre);
      else lista.push({ m, estado });
    }
    const avisos = [
      sinEstado.length ? `Sin estado en la nube (se saltan): ${sinEstado.join("; ")}.` : "",
      sinSubir.length ? `Con cambios sin subir (súbelos antes desde Local; se saltan): ${sinSubir.join("; ")}.` : "",
    ].filter(Boolean);
    if (avisos.length) {
      await avisar(
        `${lista.length ? `Se abrirán ${lista.length} correos de situación, uno detrás de otro.` : "No hay ninguna matrícula marcada a la que enviar la situación."}\n\n${avisos.join("\n\n")}`,
      );
    }
    if (lista.length) setColaSituacion({ lista, i: 0 });
  };

  const siguiente = <T,>(c: Cola<T> | null): Cola<T> | null => (c && c.i + 1 < c.lista.length ? { ...c, i: c.i + 1 } : null);
  const situacion = colaSituacion?.lista[colaSituacion.i] ?? null;
  const certificado = colaCertificado?.lista[colaCertificado.i] ?? null;

  return (
    <>
      <CorreosPanel
        {...panel}
        matriculas={matriculas}
        curso={curso}
        pagos={pagos}
        readOnly={isSoloLectura}
        estadoEnNube={estadoEnNube}
        onCorreo={onCorreo}
        onCorreoVarios={(tipo, filas) => void onCorreoVarios(tipo, filas)}
        onRecordatorioFraccionado={() => {
          if (!isSoloLectura) setRecordatorio(matriculas);
        }}
      />
      {generico && (
        <CorreoGenericoModal
          key={generico.localId}
          config={config}
          curso={curso}
          matricula={generico}
          onEnviado={() => setGenerico(null)}
          onCancel={() => setGenerico(null)}
        />
      )}
      {genericoVarios && (
        <CorreoGenericoVariosModal config={config} matriculas={genericoVarios} onCerrar={() => setGenericoVarios(null)} />
      )}
      {situacion && colaSituacion && (
        <>
          <SituacionMatriculaModal
            key={`${colaSituacion.i}-${situacion.m.localId}`}
            matricula={situacion.m}
            estado={situacion.estado}
            config={config}
            open
            onClose={() => setColaSituacion(siguiente)}
          />
          <AvisoCola texto="Situación de la matrícula" cola={colaSituacion} onParar={() => setColaSituacion(null)} />
        </>
      )}
      {recordatorio && (
        <RecordatorioFraccionadoModal
          config={config}
          curso={curso}
          matriculas={recordatorio}
          pagos={pagos}
          onCerrar={() => setRecordatorio(null)}
        />
      )}
      {certificado && colaCertificado && (
        <>
          <CertificadoHorarioModal
            key={`${colaCertificado.i}-${certificado.alumno.clave}`}
            alumno={certificado.alumno}
            nombreInicial={certificado.nombre}
            dniInicial={certificado.dni}
            aviso={certificado.aviso}
            onCerrar={() => setColaCertificado(siguiente)}
          />
          <AvisoCola texto="Certificado horario" cola={colaCertificado} onParar={() => setColaCertificado(null)} />
        </>
      )}
    </>
  );
}

interface Cola<T> {
  lista: T[];
  /** La que está abierta ahora. */
  i: number;
}

interface DatosCertificado {
  alumno: HorarioAlumno;
  nombre: string;
  dni: string;
  aviso?: string;
}

const claveAlumno = (m: MatriculaLocal) => `${(m.apellidos ?? "").trim()} ${(m.nombre ?? "").trim()}`.toLowerCase();

/** Franja sobre la ventana abierta cuando hay varias en cola: «2 de 5» y «Parar aquí». */
function AvisoCola({ texto, cola, onParar }: { texto: string; cola: Cola<unknown>; onParar: () => void }) {
  if (cola.lista.length < 2) return null;
  return (
    <div
      role="status"
      className="fixed top-2 left-1/2 -translate-x-1/2 flex items-center gap-3 px-4 py-2 rounded-xl border shadow-lg text-[13px]"
      style={{ zIndex: 70, background: "var(--tc-card)", borderColor: "var(--tc-border)", color: "var(--tc-ink)" }}
    >
      <ListOrdered className="w-4 h-4 shrink-0" style={{ color: "var(--tc-primary)" }} />
      <span>
        <strong>{texto}</strong> · {cola.i + 1} de {cola.lista.length}
        <span style={{ color: "var(--tc-ink-mute)" }}> · al cerrar esta ventana se abre la siguiente</span>
      </span>
      <button
        type="button"
        onClick={onParar}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[12px] font-medium"
        style={{ borderColor: "var(--tc-border)", color: "var(--tc-ink-soft)" }}
      >
        <X className="w-3 h-3" /> Parar aquí
      </button>
    </div>
  );
}
