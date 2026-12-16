/**
 * Tipos y catálogos fijos del Centro de Ayuda (PLAN-Ayuda.md).
 *
 * Cada artículo es un archivo Markdown en `src/ayuda/contenido/<zona>/<ID>.md`
 * con una cabecera (ver `frontmatter.ts`). Este archivo no importa nada pesado:
 * lo usan la ventana de ayuda, la exportación a HTML y los tests.
 */

export type ZonaId = "INI" | "SOL" | "LOC" | "INF" | "HOR" | "PRO" | "CFG" | "RUT" | "CAL" | "FAQ";

export type TipoArticulo = "concepto" | "procedimiento" | "referencia" | "problema";

/** Lo que pasa al usar lo que explica el artículo (insignias de la cabecera). */
export type Efecto = "nube" | "equipo" | "correo" | "deshacer" | "irreversible" | "soloAdmin";

export interface Zona {
  id: ZonaId;
  nombre: string;
  descripcion: string;
  /** Color del punto de la zona, de la paleta `--tc-*`. */
  color: string;
}

export interface Articulo {
  id: string;
  titulo: string;
  zona: ZonaId;
  tipo: TipoArticulo;
  efectos: Efecto[];
  /** Ruta de clics separada por « › ». */
  donde: string | null;
  /** Frases con las que alguien podría buscarlo («enviar el horario»…). */
  quiero: string[];
  relacionados: string[];
  /** Versión de la app con la que se revisó por última vez. */
  revisado: string;
  /** Texto del artículo en Markdown (sin la cabecera). */
  cuerpo: string;
}

export const ZONAS: Zona[] = [
  { id: "INI", nombre: "Primeros pasos", descripcion: "Entrar, moverse por la app y saber qué se guarda dónde.", color: "var(--tc-primary)" },
  { id: "SOL", nombre: "Solicitudes", descripcion: "Pnte. Tramitación, Pnte. Validación y Tramitado.", color: "var(--tc-warn-ink)" },
  { id: "LOC", nombre: "Local", descripcion: "Las matrículas tramitadas: editar, subir, ampliar, correos.", color: "var(--tc-info-ink)" },
  { id: "INF", nombre: "Informes", descripcion: "Listados a medida, Excel, PDF y certificados.", color: "var(--tc-violet-ink)" },
  { id: "HOR", nombre: "Horarios", descripcion: "Preparar, revisar, comunicar y seguir los horarios.", color: "var(--tc-success-ink)" },
  { id: "PRO", nombre: "Profesorado", descripcion: "Plantilla, sustituciones, Claustro, CCP y firmas.", color: "var(--tc-ink-soft)" },
  { id: "CFG", nombre: "Engranaje y mantenimiento", descripcion: "Conexión, cursos, notas y copias de seguridad.", color: "var(--tc-ink-mute)" },
  { id: "RUT", nombre: "Procedimientos completos", descripcion: "De principio a fin.", color: "var(--tc-primary-dark)" },
  { id: "CAL", nombre: "Calendario del curso", descripcion: "Qué toca hacer cada mes.", color: "var(--tc-warn-ink)" },
  { id: "FAQ", nombre: "Problemas frecuentes", descripcion: "Algo no sale como esperabas.", color: "var(--tc-danger-ink)" },
];

export const EFECTOS: Record<Efecto, { texto: string; explicacion: string }> = {
  nube: { texto: "Cambia la nube", explicacion: "Lo verán todos los equipos del centro." },
  equipo: { texto: "Solo en este equipo", explicacion: "Se guarda en este ordenador; los demás no lo ven." },
  correo: { texto: "Envía correo", explicacion: "Sale un correo electrónico." },
  deshacer: { texto: "Se puede deshacer", explicacion: "Hay forma de volver atrás." },
  irreversible: { texto: "No se puede deshacer", explicacion: "Piénsalo antes de pulsar." },
  soloAdmin: { texto: "No en Solo Lectura", explicacion: "Hace falta entrar como Administrador." },
};

export const TIPOS: Record<TipoArticulo, string> = {
  concepto: "Concepto",
  procedimiento: "Procedimiento",
  referencia: "Referencia",
  problema: "Solución de problemas",
};

export type Perfil = "admin" | "sololectura";
