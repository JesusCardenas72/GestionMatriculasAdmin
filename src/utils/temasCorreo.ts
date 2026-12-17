/**
 * Colores e iconos del correo genérico (menú e-Mail's → Genérico) y sus
 * plantillas guardadas.
 *
 * Los iconos son emojis a propósito: Gmail y Outlook quitan los SVG y las
 * imágenes incrustadas (data:), así que un emoji es lo único que el alumno ve
 * igual en cualquier programa de correo.
 */

/** Juego de colores de un correo: el principal y los que se derivan de él. */
export interface TemaCorreo {
  id: string;
  nombre: string;
  /** Inicio del degradado de la cabecera, nombre del alumno y sello del pie. */
  oscuro: string;
  /** Color base: enlaces, enseñanza y botones. */
  medio: string;
  /** Final del degradado y raya separadora. */
  claro: string;
  /** Fondo del correo y de la ficha del alumno. */
  fondo: string;
  /** Bordes de la ficha y del pie. */
  borde: string;
  /** Subtítulo y fecha sobre la cabecera. */
  textoCabecera: string;
}

/** Los 10 colores base que se pueden elegir. El primero es el de siempre. */
export const TEMAS_CORREO: TemaCorreo[] = [
  { id: "azul", nombre: "Azul", oscuro: "#1e3a8a", medio: "#2563eb", claro: "#60a5fa", fondo: "#eff6ff", borde: "#bfdbfe", textoCabecera: "#dbeafe" },
  { id: "indigo", nombre: "Índigo", oscuro: "#312e81", medio: "#4f46e5", claro: "#818cf8", fondo: "#eef2ff", borde: "#c7d2fe", textoCabecera: "#e0e7ff" },
  { id: "violeta", nombre: "Violeta", oscuro: "#4c1d95", medio: "#7c3aed", claro: "#a78bfa", fondo: "#f5f3ff", borde: "#ddd6fe", textoCabecera: "#ede9fe" },
  { id: "rosa", nombre: "Rosa", oscuro: "#831843", medio: "#db2777", claro: "#f472b6", fondo: "#fdf2f8", borde: "#fbcfe8", textoCabecera: "#fce7f3" },
  { id: "granate", nombre: "Granate", oscuro: "#7f1d1d", medio: "#dc2626", claro: "#f87171", fondo: "#fef2f2", borde: "#fecaca", textoCabecera: "#fee2e2" },
  { id: "terracota", nombre: "Terracota", oscuro: "#6b2f1a", medio: "#b85c3a", claro: "#e09a72", fondo: "#fbf3ec", borde: "#f0d3c0", textoCabecera: "#fbe4d6" },
  { id: "ambar", nombre: "Ámbar", oscuro: "#78350f", medio: "#b45309", claro: "#f59e0b", fondo: "#fffbeb", borde: "#fde68a", textoCabecera: "#fef3c7" },
  { id: "verde", nombre: "Verde", oscuro: "#14532d", medio: "#16a34a", claro: "#4ade80", fondo: "#f0fdf4", borde: "#bbf7d0", textoCabecera: "#dcfce7" },
  { id: "turquesa", nombre: "Turquesa", oscuro: "#134e4a", medio: "#0d9488", claro: "#2dd4bf", fondo: "#f0fdfa", borde: "#99f6e4", textoCabecera: "#ccfbf1" },
  { id: "pizarra", nombre: "Pizarra", oscuro: "#0f172a", medio: "#475569", claro: "#94a3b8", fondo: "#f8fafc", borde: "#cbd5e1", textoCabecera: "#e2e8f0" },
];

export const TEMA_CORREO_POR_DEFECTO = TEMAS_CORREO[0];
export const ICONO_CORREO_POR_DEFECTO = "✉️";

/** El tema con ese id; si no existe (plantilla antigua o borrada), el de siempre. */
export function temaCorreo(id: string | null | undefined): TemaCorreo {
  return TEMAS_CORREO.find((t) => t.id === id) ?? TEMA_CORREO_POR_DEFECTO;
}

export interface IconoCorreo {
  emoji: string;
  nombre: string;
}

export interface GrupoIconos {
  grupo: string;
  iconos: IconoCorreo[];
}

/**
 * Iconos de la cabecera, agrupados por el tipo de aviso. Solo emojis que
 * Windows, Android, iPhone y los correos web dibujan bien (nada de Unicode 15+).
 */
export const ICONOS_CORREO: GrupoIconos[] = [
  {
    grupo: "Secretaría",
    iconos: [
      { emoji: "✉️", nombre: "Carta" },
      { emoji: "🏛️", nombre: "Centro" },
      { emoji: "💬", nombre: "Mensaje" },
      { emoji: "📞", nombre: "Teléfono" },
      { emoji: "ℹ️", nombre: "Información" },
    ],
  },
  {
    grupo: "Matrícula",
    iconos: [
      { emoji: "📝", nombre: "Formulario" },
      { emoji: "📋", nombre: "Ficha" },
      { emoji: "🗂️", nombre: "Expediente" },
      { emoji: "✅", nombre: "Tramitada" },
      { emoji: "🎓", nombre: "Enseñanza" },
    ],
  },
  {
    grupo: "Clases y horarios",
    iconos: [
      { emoji: "🗓️", nombre: "Calendario" },
      { emoji: "⏰", nombre: "Hora" },
      { emoji: "🏫", nombre: "Aula" },
      { emoji: "🎼", nombre: "Partitura" },
      { emoji: "🎵", nombre: "Nota" },
      { emoji: "🎹", nombre: "Piano" },
      { emoji: "🎻", nombre: "Violín" },
      { emoji: "🎸", nombre: "Guitarra" },
      { emoji: "🎺", nombre: "Trompeta" },
      { emoji: "🎷", nombre: "Saxofón" },
      { emoji: "🥁", nombre: "Percusión" },
      { emoji: "🎤", nombre: "Canto" },
    ],
  },
  {
    grupo: "Envío de documentación",
    iconos: [
      { emoji: "📄", nombre: "Documento" },
      { emoji: "📑", nombre: "Varios documentos" },
      { emoji: "📎", nombre: "Adjunto" },
      { emoji: "📨", nombre: "Envío" },
      { emoji: "🖨️", nombre: "Imprimir" },
    ],
  },
  {
    grupo: "Requerimiento de documentación",
    iconos: [
      { emoji: "⚠️", nombre: "Aviso" },
      { emoji: "❗", nombre: "Importante" },
      { emoji: "🔍", nombre: "Revisión" },
      { emoji: "⏳", nombre: "Plazo" },
      { emoji: "📌", nombre: "Pendiente" },
    ],
  },
  {
    grupo: "Pago de tasas",
    iconos: [
      { emoji: "💶", nombre: "Euros" },
      { emoji: "💳", nombre: "Tarjeta" },
      { emoji: "🧾", nombre: "Justificante" },
      { emoji: "🏦", nombre: "Banco" },
      { emoji: "🔔", nombre: "Recordatorio" },
    ],
  },
  {
    grupo: "Información docente",
    iconos: [
      { emoji: "🧑‍🏫", nombre: "Docente" },
      { emoji: "👩‍🏫", nombre: "Profesora" },
      { emoji: "👨‍🏫", nombre: "Profesor" },
      { emoji: "📚", nombre: "Materiales" },
      { emoji: "📖", nombre: "Programación" },
    ],
  },
  {
    grupo: "2.ª especialidad",
    iconos: [
      { emoji: "2️⃣", nombre: "Segunda" },
      { emoji: "🔀", nombre: "Cambio" },
      { emoji: "🎯", nombre: "Objetivo" },
      { emoji: "🎶", nombre: "Dos notas" },
    ],
  },
  {
    grupo: "Ampliación de matrícula",
    iconos: [
      { emoji: "📈", nombre: "Subir de curso" },
      { emoji: "⬆️", nombre: "Ampliar" },
      { emoji: "➕", nombre: "Añadir" },
      { emoji: "🧩", nombre: "Asignatura nueva" },
    ],
  },
  {
    grupo: "Avisos y actividades",
    iconos: [
      { emoji: "📢", nombre: "Anuncio" },
      { emoji: "📅", nombre: "Fecha" },
      { emoji: "🎉", nombre: "Celebración" },
      { emoji: "🎟️", nombre: "Concierto" },
      { emoji: "🏆", nombre: "Premio" },
      { emoji: "🤝", nombre: "Beca o ayuda" },
      { emoji: "⭐", nombre: "Destacado" },
    ],
  },
];

/** Todos los emojis del catálogo, en orden. */
export const TODOS_LOS_ICONOS: IconoCorreo[] = ICONOS_CORREO.flatMap((g) => g.iconos);

// ── Plantillas ──────────────────────────────────────────────────────────────

/**
 * Plantilla del correo genérico: todo lo que se escribe y se elige en la
 * ventana menos los destinatarios y los adjuntos. Se llama como su título.
 */
export interface PlantillaCorreo {
  id: string;
  /** El «Título del correo»: es el nombre de la plantilla. */
  titulo: string;
  asunto: string;
  mensaje: string;
  conFicha: boolean;
  tema: string;
  icono: string;
  /** ISO, última vez que se guardó. */
  actualizada: string;
}

/** Dos plantillas con el mismo título (sin mayúsculas ni espacios de más) son la misma. */
export function mismoTitulo(a: string, b: string): boolean {
  const n = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
  return n(a) === n(b);
}

/** Lista ordenada por título, como se muestra en el desplegable. */
export function ordenarPlantillas(lista: PlantillaCorreo[]): PlantillaCorreo[] {
  return [...lista].sort((a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }));
}

/** Limpia lo que llega del archivo: descarta lo que no tiene título y repara colores/iconos. */
export function sanearPlantilla(p: unknown): PlantillaCorreo | null {
  if (!p || typeof p !== "object") return null;
  const o = p as Record<string, unknown>;
  const titulo = typeof o.titulo === "string" ? o.titulo.trim().slice(0, 80) : "";
  if (!titulo) return null;
  return {
    id: typeof o.id === "string" && o.id ? o.id : `pl-${Date.now()}`,
    titulo,
    asunto: typeof o.asunto === "string" ? o.asunto.slice(0, 200) : "",
    mensaje: typeof o.mensaje === "string" ? o.mensaje.slice(0, 5000) : "",
    conFicha: o.conFicha !== false,
    tema: temaCorreo(typeof o.tema === "string" ? o.tema : null).id,
    icono: typeof o.icono === "string" && o.icono ? o.icono.slice(0, 16) : ICONO_CORREO_POR_DEFECTO,
    actualizada: typeof o.actualizada === "string" ? o.actualizada : new Date().toISOString(),
  };
}
