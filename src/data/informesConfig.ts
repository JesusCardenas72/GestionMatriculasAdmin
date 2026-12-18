import { ESTADO, ESTADO_ASIGNATURA } from '../api/types';
import type { CampoKey, CampoKeyComplementario, ConfigInforme, OperadorFiltro } from '../api/types';
import { CODIGOS_COMPLEMENTARIO, type CodigoComplementario } from '../../electron/profesorado-complementario';
import { ETIQUETA_COMPLEMENTARIO } from '../utils/horarioComplementario';

export interface CampoMeta {
  key: CampoKey;
  label: string;
  tipo: 'texto' | 'booleano' | 'fecha' | 'numero' | 'estado' | 'estado_asignatura';
  /** El valor del filtro se elige de una lista derivada de los datos cargados */
  valorType?: 'select_data';
  /** Número que se muestra como importe («116,00 €»). En el Excel sale como número. */
  formato?: 'euros';
}

/** Valor de una celda de importe: «116,00 €». */
export function formatoEurosCelda(n: number): string {
  return n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

export const CAMPOS_META: CampoMeta[] = [
  { key: 'nOrden',               label: 'N.º Orden',          tipo: 'numero'   },
  { key: 'apellidos',            label: 'Apellidos',           tipo: 'texto'    },
  { key: 'nombre',               label: 'Nombre',              tipo: 'texto'    },
  { key: 'nombreCompleto',       label: 'Nombre Completo',     tipo: 'texto'    },
  { key: 'dni',                  label: 'DNI/NIE',             tipo: 'texto'    },
  { key: 'email',                label: 'Email',               tipo: 'texto'    },
  { key: 'telefono',             label: 'Teléfono',            tipo: 'texto'    },
  { key: 'fechaNacimiento',      label: 'F. Nacimiento',       tipo: 'fecha'    },
  { key: 'domicilio',            label: 'Domicilio',           tipo: 'texto'    },
  { key: 'localidad',            label: 'Localidad',           tipo: 'texto'    },
  { key: 'provincia',            label: 'Provincia',           tipo: 'texto'    },
  { key: 'cp',                   label: 'Cód. Postal',         tipo: 'texto'    },
  { key: 'fechaInscripcion',     label: 'F. Inscripción',      tipo: 'fecha'    },
  { key: 'ensenanzaCurso',       label: 'Enseñanza / Curso',   tipo: 'texto',   valorType: 'select_data' },
  { key: 'especialidad',         label: 'Especialidad',        tipo: 'texto',   valorType: 'select_data' },
  { key: 'formaPago',            label: 'Forma de Pago',       tipo: 'texto',   valorType: 'select_data' },
  { key: 'reduccionTasas',       label: 'Reducción Tasas',     tipo: 'texto',   valorType: 'select_data' },
  { key: 'autorizacionImagen',   label: 'Aut. Imagen',         tipo: 'booleano' },
  { key: 'disponibilidadManana', label: 'Disp. Mañana',        tipo: 'booleano' },
  { key: 'horaSalida',           label: 'Hora Salida',         tipo: 'texto'    },
  { key: 'estado',               label: 'Estado',              tipo: 'estado'   },
  { key: 'docFaltante',          label: 'Observaciones',       tipo: 'texto'    },
  { key: 'ampliacion',           label: 'Ampliación',          tipo: 'booleano' },
  { key: 'ampliada',             label: 'Matrícula ampliada',  tipo: 'booleano' },
  { key: 'anulacion',            label: 'Anulación',           tipo: 'booleano' },
  { key: 'repetidor',            label: 'Repetidor',           tipo: 'booleano' },
];

// Campos específicos del modo "por asignatura" (una fila por alumno × asignatura)
export const CAMPOS_ASIGNATURA: CampoMeta[] = [
  { key: 'asigNombre',       label: 'Asignatura',         tipo: 'texto',            valorType: 'select_data' },
  { key: 'asigCodigo',       label: 'Código',             tipo: 'numero'   },
  { key: 'asigEstado',       label: 'Estado asignatura',  tipo: 'estado_asignatura' },
  { key: 'asigHorario',      label: 'Horario (nube)',     tipo: 'texto'    },
  { key: 'asigObservaciones',label: 'Obs. asignatura',  tipo: 'texto'    },
];

/**
 * Campos de horario volcados del almacén interno (Excel de horarios). Solo
 * disponibles en modo «asignatura». Las cinco columnas categóricas (profesor,
 * grupo, aula, día 1 y día 2) usan desplegable de valores para filtrar sin teclear.
 */
export const CAMPOS_HORARIO: CampoMeta[] = [
  { key: 'h_prof',   label: 'Profesor/a',    tipo: 'texto', valorType: 'select_data' },
  { key: 'h_grupo',  label: 'Grupo',         tipo: 'texto', valorType: 'select_data' },
  { key: 'h_aula',   label: 'Aula',          tipo: 'texto', valorType: 'select_data' },
  { key: 'h_dia1',   label: 'Día 1',         tipo: 'texto', valorType: 'select_data' },
  { key: 'h_ent1',   label: 'Entrada 1',     tipo: 'texto' },
  { key: 'h_sal1',   label: 'Salida 1',      tipo: 'texto' },
  { key: 'h_dia2',   label: 'Día 2',         tipo: 'texto', valorType: 'select_data' },
  { key: 'h_ent2',   label: 'Entrada 2',     tipo: 'texto' },
  { key: 'h_sal2',   label: 'Salida 2',      tipo: 'texto' },
  { key: 'horario1', label: 'Horario 1',     tipo: 'texto' },
  { key: 'horario2', label: 'Horario 2',     tipo: 'texto' },
];

/**
 * Tutoría de la matrícula. `tutor` es el profesor que le da Instrumento y
 * `unidad` la que hereda de su ficha. Al calcularse cruzando horarios y
 * profesorado (y no venir de Dataverse), se tratan igual que los campos de
 * horario: se ven y se filtran en el informe, pero no salen al Excel.
 */
export const CAMPOS_TUTORIA: CampoMeta[] = [
  { key: 'tutor',  label: 'Tutor/a', tipo: 'texto', valorType: 'select_data' },
  { key: 'unidad', label: 'Unidad',  tipo: 'texto', valorType: 'select_data' },
];

/**
 * Campos del modo «profesorado»: una fila por profesor/a del centro.
 *
 * Los primeros son la ficha tal cual se guarda en el almacén de profesorado.
 * Los de «carga docente» (clases, alumnos, tutorías, horas, asignaturas, aulas
 * y días) no están en ninguna ficha: se calculan cruzándola con las clases
 * guardadas del curso activo, igual que Tutor/a y Unidad en los otros modos.
 * El horario complementario va aparte, en `CAMPOS_PROFESORADO_COMPLEMENTARIO`.
 */
export const CAMPOS_PROFESORADO: CampoMeta[] = [
  { key: 'prof_nombre',       label: 'Apellidos y nombre', tipo: 'texto'   },
  { key: 'prof_especialidad', label: 'Especialidad',       tipo: 'texto',  valorType: 'select_data' },
  { key: 'prof_unidad',       label: 'Unidad',             tipo: 'texto',  valorType: 'select_data' },
  { key: 'prof_departamento', label: 'Departamento',       tipo: 'texto',  valorType: 'select_data' },
  { key: 'prof_cargo',        label: 'Cargo',              tipo: 'texto',  valorType: 'select_data' },
  { key: 'prof_email',        label: 'Correo',             tipo: 'texto'   },
  { key: 'prof_telefono',     label: 'Teléfono',           tipo: 'texto'   },
  { key: 'prof_activo',       label: 'En activo',          tipo: 'booleano' },
  { key: 'prof_sustituto',    label: 'Sustituido/a por',   tipo: 'texto',  valorType: 'select_data' },
  { key: 'prof_sustDesde',    label: 'Sustitución desde',  tipo: 'fecha'   },
  { key: 'prof_sustHasta',    label: 'Sustitución hasta',  tipo: 'fecha'   },
];

/** Carga docente calculada a partir de las clases guardadas del curso. */
export const CAMPOS_PROFESORADO_CARGA: CampoMeta[] = [
  { key: 'prof_clases',      label: 'N.º de clases',    tipo: 'numero' },
  { key: 'prof_alumnos',     label: 'N.º de alumnos',   tipo: 'numero' },
  { key: 'prof_tutorias',    label: 'N.º de tutorías',  tipo: 'numero' },
  { key: 'prof_horas',       label: 'Horas semanales',  tipo: 'numero' },
  { key: 'prof_asignaturas', label: 'Asignaturas',      tipo: 'texto'  },
  { key: 'prof_aulas',       label: 'Aulas',            tipo: 'texto', valorType: 'select_data' },
  { key: 'prof_dias',        label: 'Días con clase',   tipo: 'texto'  },
];

/** Clave de un tramo del horario complementario, p. ej. `prof_comp_tial`. */
function keyTramoComplementario(c: CodigoComplementario): CampoKeyComplementario {
  return `prof_comp_${c.toLowerCase()}` as CampoKeyComplementario;
}

/**
 * Horario complementario (horas no lectivas) del profesorado: el resumen de todo
 * lo declarado en el formulario «Comunicación horario complementario», un campo
 * por cada fila del mismo (TIAL, TIF, RD…) con su día y su horario, y otro con
 * las clases de apoyo. Como la ficha, se saca del almacén de profesorado del
 * curso activo.
 */
export const CAMPOS_PROFESORADO_COMPLEMENTARIO: CampoMeta[] = [
  { key: 'prof_comp',         label: 'Horario complementario', tipo: 'texto' },
  ...CODIGOS_COMPLEMENTARIO.map<CampoMeta>(c => ({
    key: keyTramoComplementario(c),
    label: `${c} · ${ETIQUETA_COMPLEMENTARIO[c]}`,
    tipo: 'texto',
  })),
  { key: 'prof_comp_apoyo',   label: 'Clases de apoyo',        tipo: 'texto' },
];

/**
 * Campos del modo «notasAnterior»: el archivo de notas del curso anterior
 * (Delphos) cargado desde el engranaje, una fila por alumno × asignatura.
 * No comparte columnas con los demás modos: el archivo no trae DNI, correo ni
 * nada de la matrícula de este curso.
 */
export const CAMPOS_NOTAS_ANTERIOR: CampoMeta[] = [
  { key: 'na_apellidos',      label: 'Apellidos',              tipo: 'texto'    },
  { key: 'na_nombre',         label: 'Nombre',                 tipo: 'texto'    },
  { key: 'na_nombreCompleto', label: 'Nombre Completo',        tipo: 'texto'    },
  { key: 'na_matricula',      label: 'Matrícula Delphos',      tipo: 'texto'    },
  { key: 'na_ensenanzaCurso', label: 'Enseñanza / Curso',      tipo: 'texto',   valorType: 'select_data' },
  { key: 'na_especialidad',   label: 'Especialidad',           tipo: 'texto',   valorType: 'select_data' },
  { key: 'na_asignatura',     label: 'Asignatura',             tipo: 'texto',   valorType: 'select_data' },
  { key: 'na_codigo',         label: 'Código materia',         tipo: 'texto'    },
  { key: 'na_subgrupo',       label: 'Situación',              tipo: 'texto',   valorType: 'select_data' },
  { key: 'na_ordinaria',      label: 'Nota Ordinaria',         tipo: 'numero'   },
  { key: 'na_extraordinaria', label: 'Nota Extraordinaria',    tipo: 'numero'   },
  { key: 'na_notaFinal',      label: 'Nota final',             tipo: 'numero'   },
  { key: 'na_superada',       label: 'Superada',               tipo: 'booleano' },
  { key: 'na_matriculadas',   label: 'N.º asignaturas',        tipo: 'numero'   },
  { key: 'na_suspensas',      label: 'N.º suspensas',          tipo: 'numero'   },
  { key: 'na_media',          label: 'Nota media',             tipo: 'numero'   },
];

/**
 * Pago fraccionado: importes de los dos pagos (calculados) y el 2.º pago
 * marcado en la ficha de Local. Salen en el grupo «Matrícula» de los dos modos
 * de alumnado; vacíos en quien no tiene pago fraccionado con tasa.
 */
export const CAMPOS_PAGO: CampoMeta[] = [
  { key: 'importe1Pago',   label: 'Importe 1.er pago',  tipo: 'numero', formato: 'euros' },
  { key: 'importe2Pago',   label: 'Importe 2.º pago',   tipo: 'numero', formato: 'euros' },
  { key: 'situacion2Pago', label: 'Situación 2.º pago', tipo: 'texto' },
  { key: 'pagado2Plazo',   label: 'Pagado 2.º plazo',   tipo: 'texto', valorType: 'select_data' },
  { key: 'fecha2Plazo',    label: 'Fecha 2.º pago',     tipo: 'fecha' },
];

/** Claves del modo profesorado (ficha + carga docente + horario complementario). */
export const PROFESORADO_KEYS = new Set<CampoKey>(
  [...CAMPOS_PROFESORADO, ...CAMPOS_PROFESORADO_CARGA, ...CAMPOS_PROFESORADO_COMPLEMENTARIO].map(c => c.key),
);

/** Claves de los campos de horario, para distinguirlos del resto de columnas. */
export const HORARIO_KEYS = new Set<CampoKey>(
  [...CAMPOS_HORARIO, ...CAMPOS_TUTORIA].map(c => c.key),
);

/** ¿La columna proviene del almacén de horarios (no debe entrar en el Excel de horarios)? */
export function esCampoHorario(key: CampoKey): boolean {
  return HORARIO_KEYS.has(key);
}

export const CAMPO_MAP = new Map<CampoKey, CampoMeta>(
  [
    ...CAMPOS_META,
    ...CAMPOS_ASIGNATURA,
    ...CAMPOS_HORARIO,
    ...CAMPOS_TUTORIA,
    ...CAMPOS_PAGO,
    ...CAMPOS_PROFESORADO,
    ...CAMPOS_PROFESORADO_CARGA,
    ...CAMPOS_PROFESORADO_COMPLEMENTARIO,
    ...CAMPOS_NOTAS_ANTERIOR,
  ].map(c => [c.key, c]),
);

/**
 * Campos disponibles según el modo del informe. En modo asignatura se ofrecen
 * también los del alumno y los de horario. Tutor/a y Unidad salen en los dos
 * modos de matrícula: son de la matrícula, no de la asignatura. El modo
 * profesorado es aparte: sus filas son profesores, no alumnos, así que no
 * comparte ninguna columna con los otros dos. Lo mismo el de notas del curso
 * anterior, que solo tiene las columnas del archivo de Delphos.
 */
export function camposDeModo(modo: ConfigInforme['modo']): CampoMeta[] {
  if (modo === 'notasAnterior') return [...CAMPOS_NOTAS_ANTERIOR];
  if (modo === 'profesorado') {
    return [...CAMPOS_PROFESORADO, ...CAMPOS_PROFESORADO_CARGA, ...CAMPOS_PROFESORADO_COMPLEMENTARIO];
  }
  return modo === 'asignatura'
    ? [...CAMPOS_ASIGNATURA, ...CAMPOS_HORARIO, ...CAMPOS_TUTORIA, ...CAMPOS_META, ...CAMPOS_PAGO]
    : [...CAMPOS_TUTORIA, ...CAMPOS_META, ...CAMPOS_PAGO];
}

/**
 * Columnas con las que arranca un informe al cambiar de modo cuando ninguna de
 * las que había sigue siendo válida (p. ej. al pasar a «Profesorado», donde no
 * sirve ningún campo de matrícula).
 */
export const CAMPOS_DEFECTO_MODO: Record<NonNullable<ConfigInforme['modo']>, CampoKey[]> = {
  alumno: ['apellidos', 'nombre', 'ensenanzaCurso', 'email'],
  asignatura: ['apellidos', 'nombre', 'asigNombre', 'asigEstado'],
  profesorado: ['prof_nombre', 'prof_especialidad', 'prof_unidad', 'prof_email', 'prof_telefono'],
  notasAnterior: ['na_apellidos', 'na_nombre', 'na_ensenanzaCurso', 'na_asignatura', 'na_notaFinal'],
};

// ── Operadores por tipo ────────────────────────────────────────────────────────

export interface OperadorMeta {
  key: OperadorFiltro;
  label: string;
  needsValor: boolean;
}

const OPS_TEXTO: OperadorMeta[] = [
  { key: 'igual',    label: 'es igual a',      needsValor: true  },
  { key: 'contiene', label: 'contiene',         needsValor: true  },
  { key: 'distinto', label: 'es distinto de',   needsValor: true  },
  { key: 'vacio',    label: 'está vacío',        needsValor: false },
  { key: 'no_vacio', label: 'no está vacío',     needsValor: false },
];

const OPS_BOOLEANO: OperadorMeta[] = [
  { key: 'es_true',  label: 'es Sí',  needsValor: false },
  { key: 'es_false', label: 'es No',  needsValor: false },
];

const OPS_NUMERO: OperadorMeta[] = [
  { key: 'igual',       label: 'es igual a',           needsValor: true  },
  { key: 'mayor_que',   label: 'es mayor que',          needsValor: true  },
  { key: 'menor_que',   label: 'es menor que',          needsValor: true  },
  { key: 'mayor_igual', label: 'es mayor o igual que',  needsValor: true  },
  { key: 'menor_igual', label: 'es menor o igual que',  needsValor: true  },
  { key: 'vacio',       label: 'está vacío',             needsValor: false },
  { key: 'no_vacio',    label: 'no está vacío',          needsValor: false },
];

export function getOperadores(tipo: CampoMeta['tipo']): OperadorMeta[] {
  if (tipo === 'booleano') return OPS_BOOLEANO;
  if (tipo === 'numero')   return OPS_NUMERO;
  return OPS_TEXTO;
}

// ── Labels de estado ──────────────────────────────────────────────────────────

export const ESTADO_TRAMITE_LABELS: Record<number, string> = {
  [ESTADO.PENDIENTE_TRAMITACION]: 'Pendiente tramitación',
  [ESTADO.PENDIENTE_VALIDACION]:  'Pendiente validación',
  [ESTADO.TRAMITADO]:             'Tramitado',
};

export const ESTADO_ASIGNATURA_LABELS: Record<number, string> = {
  [ESTADO_ASIGNATURA.MATRICULADA]:             'Matriculada',
  [ESTADO_ASIGNATURA.SOLICITUD_CONVALIDACION]: 'Solicitud de Convalidación',
  [ESTADO_ASIGNATURA.CONVALIDADA]:             'Convalidada',
  [ESTADO_ASIGNATURA.SIMULTANEADA]:            'Simultaneada',
  [ESTADO_ASIGNATURA.PENDIENTE]:               'Pendiente',
};

// ── Configuraciones de informe ────────────────────────────────────────────────

export const INFORME_VACIO: ConfigInforme = {
  id: 'personalizado',
  nombre: 'Informe personalizado',
  camposVisibles: ['apellidos', 'nombre', 'ensenanzaCurso', 'email'],
  filtros: [],
  orden: [],
  agruparPor: null,
  modo: 'alumno',
};

export const INFORMES_PREDEFINIDOS: ConfigInforme[] = [
  {
    id: 'listado-especialidad',
    nombre: 'Listado por especialidad',
    descripcion: 'Alumnos de una especialidad, ordenados por enseñanza, curso y apellidos',
    predefinido: true,
    modo: 'alumno',
    camposVisibles: [
      'apellidos',
      'nombre',
      'ensenanzaCurso',
      'autorizacionImagen',
      'disponibilidadManana',
      'horaSalida',
      'email',
      'telefono',
    ],
    filtros: [
      { id: 'f1', campo: 'especialidad', operador: 'igual', valor: '' },
    ],
    orden: [
      { id: 'o1', campo: 'ensenanzaCurso', direccion: 'asc' },
      { id: 'o2', campo: 'apellidos',      direccion: 'asc' },
    ],
  },
  {
    id: 'pago-fraccionado',
    nombre: 'Pago fraccionado',
    descripcion: 'Alumnos con pago fraccionado: importe del 1.er y del 2.º pago y si el 2.º ya está pagado (con su fecha) o pendiente',
    predefinido: true,
    modo: 'alumno',
    camposVisibles: [
      'apellidos',
      'nombre',
      'ensenanzaCurso',
      'especialidad',
      'reduccionTasas',
      'importe1Pago',
      'importe2Pago',
      'situacion2Pago',
    ],
    filtros: [
      { id: 'f1', campo: 'situacion2Pago', operador: 'no_vacio', valor: '' },
    ],
    orden: [
      { id: 'o1', campo: 'apellidos', direccion: 'asc' },
      { id: 'o2', campo: 'nombre',    direccion: 'asc' },
    ],
  },
  {
    id: 'alumnos-por-asignatura-matriculadas',
    nombre: 'Alumnos por asignatura (matriculadas)',
    descripcion: 'Una sección por asignatura con los alumnos matriculados en ella',
    predefinido: true,
    modo: 'asignatura',
    camposVisibles: ['apellidos', 'nombre', 'asigEstado', 'email', 'telefono'],
    filtros: [
      { id: 'f1', campo: 'asigEstado', operador: 'igual', valor: String(ESTADO_ASIGNATURA.MATRICULADA) },
    ],
    orden: [
      { id: 'o1', campo: 'apellidos', direccion: 'asc' },
    ],
    agruparPor: 'asigNombre',
  },
  {
    id: 'alumnos-por-asignatura-todas',
    nombre: 'Alumnos por asignatura (todos los estados)',
    descripcion: 'Una sección por asignatura con todos los alumnos, sea cual sea el estado',
    predefinido: true,
    modo: 'asignatura',
    camposVisibles: ['apellidos', 'nombre', 'asigEstado', 'email', 'telefono'],
    filtros: [],
    orden: [
      { id: 'o1', campo: 'apellidos', direccion: 'asc' },
    ],
    agruparPor: 'asigNombre',
  },
  {
    id: 'asignaturas-por-alumno',
    nombre: 'Asignaturas por alumno',
    descripcion: 'Una sección por alumno con las asignaturas en las que está matriculado',
    predefinido: true,
    modo: 'asignatura',
    camposVisibles: ['asigNombre', 'asigEstado', 'asigCodigo', 'especialidad'],
    filtros: [],
    orden: [
      { id: 'o1', campo: 'asigNombre', direccion: 'asc' },
    ],
    agruparPor: 'apellidos',
  },
  {
    id: 'clases-por-profesor',
    nombre: 'Clases por profesor/a',
    descripcion: 'Una sección por profesor/a con sus clases (alumno, asignatura, día y hora, aula), a partir de los horarios importados',
    predefinido: true,
    modo: 'asignatura',
    camposVisibles: ['nombreCompleto', 'asigNombre', 'horario1', 'horario2', 'h_aula'],
    filtros: [
      { id: 'f1', campo: 'h_prof', operador: 'no_vacio', valor: '' },
    ],
    orden: [
      { id: 'o1', campo: 'nombreCompleto', direccion: 'asc' },
    ],
    agruparPor: 'h_prof',
  },
  {
    id: 'profesorado-directorio',
    nombre: 'Directorio del profesorado',
    descripcion: 'Datos de contacto del profesorado en activo, ordenado alfabéticamente',
    predefinido: true,
    modo: 'profesorado',
    camposVisibles: [
      'prof_nombre',
      'prof_especialidad',
      'prof_unidad',
      'prof_departamento',
      'prof_email',
      'prof_telefono',
    ],
    filtros: [
      { id: 'f1', campo: 'prof_activo', operador: 'es_true', valor: '' },
    ],
    orden: [
      { id: 'o1', campo: 'prof_nombre', direccion: 'asc' },
    ],
  },
  {
    id: 'profesorado-carga-docente',
    nombre: 'Carga docente del profesorado',
    descripcion: 'Clases, alumnado, tutorías y horas semanales de cada profesor/a, según los horarios guardados',
    predefinido: true,
    modo: 'profesorado',
    camposVisibles: [
      'prof_nombre',
      'prof_especialidad',
      'prof_clases',
      'prof_alumnos',
      'prof_tutorias',
      'prof_horas',
      'prof_dias',
    ],
    filtros: [
      { id: 'f1', campo: 'prof_activo', operador: 'es_true', valor: '' },
    ],
    orden: [
      { id: 'o1', campo: 'prof_nombre', direccion: 'asc' },
    ],
  },
  {
    id: 'profesorado-por-departamento',
    nombre: 'Profesorado por departamento',
    descripcion: 'Una sección por departamento con su profesorado y las asignaturas que imparte',
    predefinido: true,
    modo: 'profesorado',
    camposVisibles: [
      'prof_nombre',
      'prof_especialidad',
      'prof_asignaturas',
      'prof_email',
    ],
    filtros: [
      { id: 'f1', campo: 'prof_activo', operador: 'es_true', valor: '' },
    ],
    orden: [
      { id: 'o1', campo: 'prof_nombre', direccion: 'asc' },
    ],
    agruparPor: 'prof_departamento',
  },
  {
    id: 'profesorado-tutorias',
    nombre: 'Tutorías por unidad',
    descripcion: 'Profesorado que ejerce tutoría (imparte Instrumento), con su unidad y su número de tutorandos',
    predefinido: true,
    modo: 'profesorado',
    camposVisibles: [
      'prof_unidad',
      'prof_nombre',
      'prof_tutorias',
      'prof_email',
      'prof_telefono',
    ],
    filtros: [
      { id: 'f1', campo: 'prof_tutorias', operador: 'mayor_que', valor: '0' },
    ],
    orden: [
      { id: 'o1', campo: 'prof_unidad', direccion: 'asc' },
      { id: 'o2', campo: 'prof_nombre', direccion: 'asc' },
    ],
  },
];
