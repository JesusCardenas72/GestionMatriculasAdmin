import { leerArticulo } from "./frontmatter";
import { ZONAS, type Articulo, type ZonaId } from "./tipos";

/**
 * Todos los artículos de `src/ayuda/contenido/**`, leídos al compilar (Vite
 * los mete como texto en el trozo de la ventana de ayuda; nada en la ventana
 * principal). Para añadir un artículo basta con crear su `.md`.
 */
const archivos = import.meta.glob("./contenido/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const ORDEN_ZONA = new Map(ZONAS.map((z, i) => [z.id, i]));

export const ARTICULOS: Articulo[] = Object.entries(archivos)
  .map(([ruta, texto]) => leerArticulo(texto, ruta.replace("./contenido/", "")))
  .sort(
    (a, b) =>
      (ORDEN_ZONA.get(a.zona) ?? 99) - (ORDEN_ZONA.get(b.zona) ?? 99) || a.id.localeCompare(b.id),
  );

export const POR_ID: ReadonlyMap<string, Articulo> = new Map(ARTICULOS.map((a) => [a.id, a]));

/** Zonas que tienen al menos un artículo, en el orden del catálogo. */
export function zonasConArticulos(): { zona: (typeof ZONAS)[number]; articulos: Articulo[] }[] {
  return ZONAS.map((zona) => ({ zona, articulos: ARTICULOS.filter((a) => a.zona === zona.id) })).filter(
    (g) => g.articulos.length > 0,
  );
}

export function articulosDeZona(zona: ZonaId): Articulo[] {
  return ARTICULOS.filter((a) => a.zona === zona);
}

/** Ruta «Empieza aquí» de la portada, para quien llega nuevo. */
export const RUTA_INICIO = ["INI-01", "INI-04", "INI-05", "INI-06", "INI-12", "INI-07"];
