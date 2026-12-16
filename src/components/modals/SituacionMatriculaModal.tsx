import type { AppConfig } from "../../../electron/config-store";
import { ESTADO, type EstadoTramite, type MatriculaLocal } from "../../api/types";
import { describirFlowError } from "../../api/client";
import { actualizarSolicitud } from "../../api/solicitudes";
import { enviarEmail, type CorreoPreparado } from "../../api/email";
import { useEstadoYCorreo } from "../../hooks/useEstadoYCorreo";
import TramitarEmailModal from "../TramitarEmailModal";
import type { AsignaturaEmail } from "../../utils/emailTemplate";
import { avisar } from "../../utils/dialogos";

/**
 * Correo «Situación de la matrícula» (Tramitada o documentación pendiente) de
 * una matrícula de Local: guarda primero el estado en la nube (sin correo) y
 * después envía el correo por el Flow único. Lo abren el menú «e-Mail's» de la
 * ficha Local y «Horarios › 3 · Comunicar › Correos».
 */
export default function SituacionMatriculaModal({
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
