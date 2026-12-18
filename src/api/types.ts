import type { CodigoComplementario } from '../../electron/profesorado-complementario';

export const ESTADO = {
  PENDIENTE_TRAMITACION: 856530000,
  PENDIENTE_VALIDACION: 856530001,
  TRAMITADO: 856530002,
} as const;

export type EstadoTramite = (typeof ESTADO)[keyof typeof ESTADO];

export interface Solicitud {
  rowId: string;
  nOrden: number | null;
  nombreMatricula: string;
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string | null;
  fechaNacimiento: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  cp: string | null;
  fechaInscripcion: string;
  createdon: string;
  modifiedon: string;
  cursoEscolar: string | null;
  ensenanzaCurso: string;
  especialidad: string | null;
  formaPago: string | null;
  reduccionTasas: string | null;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  horaSalida: string | null;
  estado: EstadoTramite;
  docFaltante: string | null;
  anulacion?: boolean;
  ampliacion?: boolean;
  ampliada?: boolean;
  repetidor?: boolean;
  tieneConvalidacion?: boolean;
}

export interface ListarSolicitudesResponse {
  solicitudes: Solicitud[];
  total: number;
}

export interface ObtenerPDFResponse {
  fileName: string;
  mimeType: string;
  contentBase64: string;
}

export interface ActualizarSolicitudInput {
  rowId: string;
  nuevoEstado: EstadoTramite;
  docFaltante?: string;
  email?: string;
  /**
   * Siempre false: los correos ya no los manda este Flow sino AdminEnviarEmail
   * (ver api/email.ts). Se sigue enviando para que el Flow no entre en su rama
   * de correo antigua mientras exista.
   */
  enviarEmail: false;
}

export interface EditarSolicitudInput {
  rowId: string;
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string | null;
  fechaNacimiento: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  cp: string | null;
  ensenanzaCurso: string;
  especialidad: string | null;
  formaPago: string | null;
  reduccionTasas: string | null;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  horaSalida: string | null;
  repetidor: boolean;
}

export interface BorrarSolicitudInput {
  rowId: string;
}

// ── Asignaturas matriculadas ──────────────────────────────────────────────────

export const ESTADO_ASIGNATURA = {
  MATRICULADA: 904390000,
  SOLICITUD_CONVALIDACION: 904390001,
  CONVALIDADA: 904390002,
  SIMULTANEADA: 904390003,
  PENDIENTE: 904390004,
} as const;

export type EstadoAsignatura = (typeof ESTADO_ASIGNATURA)[keyof typeof ESTADO_ASIGNATURA];

export const ESTADO_ASIGNATURA_LABEL: Record<EstadoAsignatura, string> = {
  [ESTADO_ASIGNATURA.MATRICULADA]: "Matriculada",
  [ESTADO_ASIGNATURA.SOLICITUD_CONVALIDACION]: "Solicitud de Convalidación",
  [ESTADO_ASIGNATURA.CONVALIDADA]: "Convalidada",
  [ESTADO_ASIGNATURA.SIMULTANEADA]: "Simultaneada",
  [ESTADO_ASIGNATURA.PENDIENTE]: "Pendiente",
};

export interface AsignaturaMatriculada {
  rowId: string;
  nombre: string;
  estado: EstadoAsignatura;
  asignaturaId: string;
  observaciones: string | null;
}

export interface AsignaturaCatalogo {
  rowId: string;
  codigo: number;
  abreviatura: string;
  descripcion: string;
  cursoNivel: string;
  ensenanza: string;
  especialidad: string;
  cursoDesc: string;
}

export interface ListarAsignaturasSolicitudInput {
  matriculaId: string;
}

export interface ListarCatalogoAsignaturasInput {
  ensenanza: string;
  especialidad: string;
}

export interface GuardarAsignaturasInput {
  matriculaId: string;
  eliminados: string[];
  actualizados: { matriculaAsignaturaId: string; estado: EstadoAsignatura; observaciones?: string | null }[];
  nuevos: { codigo: number; nombre: string; estado: EstadoAsignatura }[];
}

/**
 * Subida en modo espejo: lo que se manda es el estado completo de la matrícula
 * en Local, y Dataverse queda exactamente así. El Flow reconcilia contra las
 * filas que existen realmente en la nube: borra las que no vienen en
 * `asignaturas`, actualiza las que traen `rowId` y crea las que no lo traen.
 */
export interface SubirMatriculaInput {
  rowId: string;
  nOrden: string | null;
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string | null;
  fechaNacimiento: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  cp: string | null;
  ensenanzaCurso: string;
  especialidad: string | null;
  formaPago: string | null;
  reduccionTasas: string | null;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  horaSalida: string | null;
  repetidor: boolean;
  docFaltante: string | null;
  anulacion: boolean;
  ampliacion: boolean;
  ampliada: boolean;
  /**
   * Lista COMPLETA de asignaturas de la matricula, en una sola coleccion.
   * El flow AdminSubirMatriculaEditada la reparte el mismo: las que llevan
   * `rowId` las actualiza, las que lo llevan a null las crea, y BORRA de
   * Dataverse las que no aparezcan aqui. Es decir, local manda.
   */
  asignaturas: {
    rowId: string | null;
    codigo: number;
    nombre: string;
    estado: EstadoAsignatura;
    observaciones: string | null;
  }[];
}

export interface CrearAmpliacionInput {
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string | null;
  fechaNacimiento: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  cp: string | null;
  ensenanzaCurso: string;
  especialidad: string | null;
  formaPago: string | null;
  reduccionTasas: string | null;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  horaSalida: string | null;
  repetidor: boolean;
  cursoEscolar: string;
  asignaturas: { codigo: number; nombre: string; estado: EstadoAsignatura }[];
  pdfBase64: string | null;
}

// ── Informes ──────────────────────────────────────────────────────────────────

export type CampoKeyAlumno = keyof Omit<Solicitud, 'rowId' | 'nombreMatricula'>;
export type CampoKeyAsignatura = 'asigNombre' | 'asigCodigo' | 'asigEstado' | 'asigHorario' | 'asigObservaciones';
export type CampoKeyCalculado = 'nombreCompleto';
/**
 * Campos de horario que se vuelcan desde el almacén interno de horarios al
 * informe (solo en modo «asignatura»). `h_*` son los 9 valores sueltos del
 * Excel de horarios; `horario1`/`horario2` son combinados legibles
 * («Lun 16:00–17:00») para imprimir.
 */
export type CampoKeyHorario =
  | 'h_prof' | 'h_grupo' | 'h_aula'
  | 'h_dia1' | 'h_ent1' | 'h_sal1'
  | 'h_dia2' | 'h_ent2' | 'h_sal2'
  | 'horario1' | 'horario2';
/**
 * Tutoría: el profesor de Instrumento de la matrícula y la unidad que hereda
 * de él. Se calculan cruzando las clases guardadas con el profesorado, así que
 * no vienen de Dataverse.
 */
export type CampoKeyTutoria = 'tutor' | 'unidad';
/**
 * 2.º pago de la tasa (pago fraccionado): «Sí»/«No» y su fecha. Se marcan en
 * la ficha de Local y solo viven en este equipo (no vienen de Dataverse).
 * Vacíos en quien no tiene 2.º pago (pago único, beca, exento…).
 */
export type CampoKeyPago = 'pagado2Plazo' | 'fecha2Plazo' | 'importe1Pago' | 'importe2Pago' | 'situacion2Pago';
/**
 * Campos del modo «profesorado»: una fila por profesor/a. Los `prof_*` de ficha
 * salen del almacén de profesorado y los de carga docente (clases, alumnos,
 * tutorías, horas, asignaturas, aulas y días) se calculan cruzando esa ficha
 * con las clases guardadas del curso activo.
 */
/**
 * Clave de un tramo del horario complementario: `prof_comp_tial`,
 * `prof_comp_rif`, `prof_comp_rd`… (un campo por código del formulario).
 */
export type CampoKeyComplementario = `prof_comp_${Lowercase<CodigoComplementario>}`;
export type CampoKeyProfesorado =
  | 'prof_nombre' | 'prof_especialidad' | 'prof_unidad'
  | 'prof_departamento' | 'prof_cargo'
  | 'prof_email' | 'prof_telefono' | 'prof_activo'
  | 'prof_sustituto' | 'prof_sustDesde' | 'prof_sustHasta'
  | 'prof_clases' | 'prof_alumnos' | 'prof_tutorias' | 'prof_horas'
  | 'prof_asignaturas' | 'prof_aulas' | 'prof_dias'
  | 'prof_comp' | 'prof_comp_apoyo' | CampoKeyComplementario;
/**
 * Campos del modo «notasAnterior»: una fila por alumno × asignatura del archivo
 * de notas del curso anterior (CSV de Delphos cargado desde el engranaje →
 * «Notas del curso AA/AA»). Los de resumen (`na_suspensas`, `na_media`…) son
 * de la matrícula y se repiten en cada asignatura.
 */
export type CampoKeyNotasAnterior =
  | 'na_apellidos' | 'na_nombre' | 'na_nombreCompleto' | 'na_matricula'
  | 'na_ensenanzaCurso' | 'na_especialidad'
  | 'na_asignatura' | 'na_codigo' | 'na_subgrupo'
  | 'na_ordinaria' | 'na_extraordinaria' | 'na_notaFinal' | 'na_superada'
  | 'na_matriculadas' | 'na_suspensas' | 'na_media';
export type CampoKey =
  | CampoKeyAlumno
  | CampoKeyNotasAnterior
  | CampoKeyAsignatura
  | CampoKeyHorario
  | CampoKeyTutoria
  | CampoKeyPago
  | CampoKeyProfesorado
  | CampoKeyCalculado;

/**
 * Un valor por cada tramo del horario complementario (`prof_comp_tial`…), en la
 * forma en que se escribe en el formulario («Jueves 15:00-16:00»).
 */
type TramosComplementarioFila = { [K in CampoKeyComplementario]?: string | null };

/** Fila de informe: alumno + (opcionalmente) campos de la asignatura matriculada en modo asignatura */
export interface FilaInforme extends Solicitud, TramosComplementarioFila {
  asigNombre?: string;
  asigCodigo?: number | null;
  asigEstado?: EstadoAsignatura;
  asigHorario?: string | null;
  asigObservaciones?: string | null;
  /** Campo calculado: "Apellidos, Nombre" */
  nombreCompleto?: string;
  /** true si la fila proviene de un alumno temporal pendiente (placeholder de horarios) */
  esTemporal?: boolean;
  /**
   * true si la matrícula de origen está ANULADA. Se puede mostrar como columna
   * «Anulación» y además sirve para descartar estas filas donde no deben salir
   * (p. ej. el Excel de horarios, que nunca debe incluir alumnado anulado).
   */
  anulacion?: boolean;
  /** ID "{nOrden}_{asciiSum(asigNombre)}" que identifica de forma única la fila alumno × asignatura. */
  idAlumnoAsignatura?: string;
  /** localId de la MatrículaLocal de origen (solo filas con datos locales; permite editarlas). */
  _localId?: string;
  // ── Horario (volcado del almacén interno; solo modo asignatura) ──
  h_prof?: string | null;
  h_grupo?: string | null;
  h_aula?: string | null;
  h_dia1?: string | null;
  h_ent1?: string | null;
  h_sal1?: string | null;
  h_dia2?: string | null;
  h_ent2?: string | null;
  h_sal2?: string | null;
  // ── Tutoría (calculada: profesor de Instrumento + su unidad) ──
  /** Profesor que le da Instrumento a esta matrícula. */
  tutor?: string | null;
  /** Unidad de la matrícula, heredada de la ficha de su tutor. */
  unidad?: string | null;
  // ── 2.º pago (pago fraccionado; solo en este equipo) ──
  /** «Sí» / «No»; null si la matrícula no tiene 2.º pago. */
  pagado2Plazo?: string | null;
  /** Fecha del 2.º pago (YYYY-MM-DD) si está hecho. */
  fecha2Plazo?: string | null;
  /** Importe del 1.er pago (gastos administrativos + mitad de la parte académica). */
  importe1Pago?: number | null;
  /** Importe del 2.º pago (la otra mitad de la parte académica). */
  importe2Pago?: number | null;
  /** «2.º pago pendiente» o «2.º pago 09/12/2026». */
  situacion2Pago?: string | null;
  /** Combinado legible del primer tramo: "Día Entrada–Salida". */
  horario1?: string | null;
  /** Combinado legible del segundo tramo. */
  horario2?: string | null;
  // ── Profesorado (solo modo «profesorado»: una fila por profesor/a) ──
  /** "Apellidos, Nombre" de la ficha del profesorado. */
  prof_nombre?: string;
  prof_especialidad?: string | null;
  prof_unidad?: string | null;
  prof_departamento?: string | null;
  prof_cargo?: string | null;
  prof_email?: string | null;
  prof_telefono?: string | null;
  /** false = archivado (baja); los archivados siguen estando en la lista. */
  prof_activo?: boolean;
  /** Nombre del profesor/a que le sustituye ahora mismo, si hay sustitución. */
  prof_sustituto?: string | null;
  prof_sustDesde?: string | null;
  prof_sustHasta?: string | null;
  /** Clases guardadas del curso en las que figura como profesor/a. */
  prof_clases?: number;
  /** Alumnado distinto al que atiende. */
  prof_alumnos?: number;
  /** Matrículas de las que es tutor/a (les da Instrumento). */
  prof_tutorias?: number;
  /** Horas lectivas semanales (tramos distintos, en horas con decimales). */
  prof_horas?: number;
  /** Asignaturas que imparte, separadas por coma. */
  prof_asignaturas?: string | null;
  /** Aulas en las que da clase, separadas por coma. */
  prof_aulas?: string | null;
  /** Días de la semana con clase, en orden natural. */
  prof_dias?: string | null;
  /** Todos los tramos y filas de apoyo en una sola cadena («TIAL jue. 15-16h · …»). */
  prof_comp?: string | null;
  /** Filas de «acompañamiento y clases de apoyo», separadas por «·». */
  prof_comp_apoyo?: string | null;
  // ── Notas del curso anterior (solo modo «notasAnterior») ──
  na_apellidos?: string;
  na_nombre?: string;
  na_nombreCompleto?: string;
  /** Código de matrícula de Delphos (MATRICULA). */
  na_matricula?: string;
  /** "EP5", "EE2"… (como `ensenanzaCurso` de las matrículas). */
  na_ensenanzaCurso?: string | null;
  na_especialidad?: string | null;
  na_asignatura?: string;
  na_codigo?: string;
  /** Matriculada, Pendiente, Ya superada, Convalidada… */
  na_subgrupo?: string | null;
  /** Nota numérica, «NP» (No presentado) o vacía. */
  na_ordinaria?: number | 'NP' | null;
  na_extraordinaria?: number | 'NP' | null;
  /** La de la Extraordinaria si es numérica; si no, la de la Ordinaria. */
  na_notaFinal?: number | 'NP' | null;
  /** Nota final ≥ 5 (vacío si no tiene nota final). */
  na_superada?: boolean | null;
  /** Asignaturas que cuentan en la matrícula (del curso y pendientes). */
  na_matriculadas?: number;
  na_suspensas?: number;
  /** Media de las notas finales (NP cuenta 2,5), con dos decimales. */
  na_media?: number | null;
}

export type OperadorFiltro =
  | 'igual'
  | 'contiene'
  | 'distinto'
  | 'es_true'
  | 'es_false'
  | 'vacio'
  | 'no_vacio'
  | 'mayor_que'
  | 'menor_que'
  | 'mayor_igual'
  | 'menor_igual'
  /**
   * Selección de valores tipo Excel (lista de casillas). `valor` es un JSON con
   * el array de valores mostrados seleccionados; la fila pasa si su valor
   * mostrado está en la lista. Se gestiona desde la lista del popover de
   * columna, no desde el desplegable de condiciones.
   */
  | 'en_lista';

export interface FiltroInforme {
  id: string;
  campo: CampoKey;
  operador: OperadorFiltro;
  valor: string;
}

export interface OrdenInforme {
  id: string;
  campo: CampoKey;
  direccion: 'asc' | 'desc';
}

export interface ConfigInforme {
  id: string;
  nombre: string;
  descripcion?: string;
  predefinido?: boolean;
  camposVisibles: CampoKey[];
  filtros: FiltroInforme[];
  orden: OrdenInforme[];
  /** Agrupamiento. Admite varios niveles anidados (en orden). Se acepta también
   *  un único `CampoKey` por compatibilidad con configuraciones antiguas. */
  agruparPor?: CampoKey | CampoKey[] | null;
  /** 'alumno' (una fila por alumno, por defecto), 'asignatura' (una fila por
   *  alumno × asignatura), 'profesorado' (una fila por profesor/a) o
   *  'notasAnterior' (una fila por alumno × asignatura del archivo de notas
   *  del curso anterior) */
  modo?: 'alumno' | 'asignatura' | 'profesorado' | 'notasAnterior';
  /** Anchos manuales por columna en píxeles. Si no se indica, se calcula automáticamente. */
  anchoColumnas?: Partial<Record<CampoKey, number>>;
  /** Campos configurados pero temporalmente ocultos de la vista de tabla. */
  camposOcultos?: CampoKey[];
  /** Mostrar líneas verticales de separación también en el cuerpo de datos
   *  (en la cabecera se muestran siempre). */
  separadoresCuerpo?: boolean;
  /** Configuración de la cabecera del PDF al imprimir (título, subtítulo y qué
   *  datos de selección se muestran). Se recuerda con el preset. */
  pdfCabecera?: {
    titulo?: string;
    subtitulo?: string;
    mostrarFiltros?: boolean;
    mostrarOrden?: boolean;
    mostrarAgrupacion?: boolean;
    mostrarFecha?: boolean;
    /** Repetir la fila de títulos de columna en todas las hojas del PDF. */
    repetirCabeceraTabla?: boolean;
    /**
     * Nivel de agrupamiento que empieza en hoja nueva (0 = el primero).
     * `null` o ausente = el PDF fluye sin saltos de página entre grupos.
     */
    saltoPaginaNivel?: number | null;
    /** Ancho de cada columna del PDF en %, ajustado a mano en la vista previa. */
    anchosColumna?: Partial<Record<CampoKey, number>>;
    /** Listado Horarios.Delphos: horario complementario bajo cada profesor (por defecto sí). */
    incluirComplementario?: boolean;
    /** Listado Horarios.Delphos: también profesores sin clases con horario complementario. */
    incluirSinClases?: boolean;
    /** Numerar las páginas («Página X de Y») en la esquina inferior derecha (por defecto no). */
    numerarPaginas?: boolean;
  };
}

export type EstadoCampoEditado = "pendiente" | "subido";

// ── Matrículas locales (store JSON) ──────────────────────────────────────────

export interface AsignaturaLocal {
  localId: string;
  rowId: string | null;      // cr955_matriculaasignaturaid (null si es nueva de ampliación)
  asignaturaId: string | null; // UUID del catálogo Dataverse (_cr955_asignatura_value)
  codigo: number;            // cr955_coursecode (0 si no se pudo determinar)
  nombre: string;
  estado: EstadoAsignatura;
  observaciones: string | null;
  horario: string | null;    // solo local: día y hora de clase
}

/** Datos del interruptor «Ampliación de matrícula» de una matrícula de Local. */
export interface AmpliacionEnEspera {
  /** Cuándo se activó (ISO). */
  activadaEn: string;
  /** Curso al que amplía, p. ej. "EE4". */
  cursoDestino: string;
  /** Documentos añadidos al PDF al activarla (nombres de archivo). */
  documentos: string[];
  /** Direcciones a las que se envió el ÚLTIMO correo, separadas por coma. */
  correoEnviadoA: string | null;
  /** Cuándo se envió el último correo (ISO). */
  correoEnviadoEn: string | null;
  /** Clave de acceso del último correo (por si la familia la pierde). */
  clave?: string | null;
  /** Todos los correos enviados, del primero al último (cada uno con su clave). */
  envios?: EnvioAmpliacion[];
}

/** Un correo de ampliación enviado: cada uno lleva su propia clave de acceso. */
export interface EnvioAmpliacion {
  enviadoEn: string;
  enviadoA: string;
  clave: string;
  /** Asunto tal como se envió. */
  asunto?: string;
  /** Cuerpo del correo tal como se envió (HTML), para verlo después. */
  emailHtml?: string;
}

export interface MatriculaLocal {
  localId: string;
  rowId: string | null;
  origenRowId: string;

  nOrden: number | null;
  nombreMatricula: string;
  nombre: string;
  apellidos: string;
  dni: string;
  email: string;
  telefono: string | null;
  fechaNacimiento: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  cp: string | null;
  fechaInscripcion: string;
  createdon: string;
  cursoEscolar: string | null;
  ensenanzaCurso: string;
  especialidad: string | null;
  formaPago: string | null;
  reduccionTasas: string | null;
  autorizacionImagen: boolean;
  disponibilidadManana: boolean;
  horaSalida: string | null;
  docFaltante: string | null;
  repetidor: boolean;

  asignaturas: AsignaturaLocal[];

  anulacion: boolean;
  ampliacion: boolean;
  ampliada: boolean;
  textoFormateado?: boolean;
  /**
   * Ampliación autorizada: la matrícula espera a que llegue del formulario web
   * la del curso siguiente. Solo vive en este equipo (no se sube a Dataverse).
   */
  ampliacionEnEspera?: AmpliacionEnEspera | null;

  // ── Alumnos temporales (placeholders para horarios) ──
  /** true si es un registro placeholder creado desde la pestaña Temporales */
  esTemporal?: boolean;
  /** Numeración estable "PDTE. N" dentro del curso escolar (no se reutiliza al borrar) */
  temporalNumero?: number;
  /** Estado del temporal: pendiente de sustituir o ya sustituido por una matrícula real */
  temporalEstado?: "pendiente" | "sustituido";
  /** En temporales: localId de la matrícula real que lo sustituyó */
  sustituidoPorLocalId?: string | null;
  /** En matrículas reales: localId del temporal pendiente al que sustituirá */
  sustituyeATemporalId?: string | null;
  /**
   * En matrículas reales: true si el usuario ha revisado manualmente la
   * discrepancia de nombre con su alumno fantasma vinculado y confirma que no
   * hay error (oculta el aviso DISCREPANCIA). Se reinicia al cambiar el vínculo.
   */
  discrepanciaRevisada?: boolean;

  _pendienteSubida: boolean;
  /**
   * Estado de cada campo que el usuario ha modificado en local:
   *  - "pendiente": editado aqui y aun no subido a Dataverse.
   *  - "subido": editado aqui y ya confirmado en Dataverse.
   * Solo contiene los campos realmente tocados (se compara valor a valor, no
   * basta con que el formulario los reenvie). Se vacia al traer datos de la
   * nube, porque entonces local deja de tener nada propio que reflejar.
   */
  _camposEditados?: Record<string, EstadoCampoEditado>;
  /** true tras una subida exitosa a Dataverse de un registro editado localmente. */
  _fueEditado?: boolean;
  _guardadoEn: string;
  _modificadoEn: string;
  /** Valor de modifiedon de Dataverse en la última descarga. Null en registros creados localmente. */
  _nubeModificadoEn?: string | null;
  /** @deprecated Reemplazado por ficheros sueltos. Mantenido solo para migración. */
  _pdfBase64?: string | null;
  _tienePdf: boolean;
  _nOrdenDisplay?: string | null;
}
