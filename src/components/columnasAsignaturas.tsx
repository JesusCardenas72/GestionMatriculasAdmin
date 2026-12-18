import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

/** Como mucho, tres columnas de asignaturas. */
export const MAX_COLUMNAS_ASIGNATURAS = 3;

/**
 * Cuántas columnas caben: cada una necesita `necesario` px (el nombre más
 * largo entero + su desplegable + la papelera) y entre ellas hay `hueco` px.
 */
export function columnasQueCaben(
  ancho: number,
  necesario: number,
  hueco: number,
  max = MAX_COLUMNAS_ASIGNATURAS,
): number {
  if (!(ancho > 0) || !(necesario > 0)) return 1;
  const caben = Math.floor((ancho + hueco) / (necesario + hueco));
  return Math.max(1, Math.min(max, caben));
}

/**
 * Reparte las asignaturas en tantas columnas como quepan (hasta tres) sin que
 * se corte ningún nombre ni se tapen el desplegable o la papelera; un nombre
 * largo puede ocupar hasta tres líneas (estilos `.nombre-asig` en index.css;
 * con una sola columna se ve siempre entero). Todos los
 * grupos (Matriculadas, Convalidadas…) usan el mismo número de columnas para
 * que queden alineados. Marcas en el HTML:
 *  - `data-rejilla-asig` en cada rejilla de un grupo;
 *  - `data-fila-asig` en cada asignatura y `data-nombre-asig` en su nombre.
 * Se vuelve a medir al cambiar el ancho y al añadir o quitar asignaturas.
 */
export function useColumnasAsignaturas(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const caja = ref.current;
    if (!caja) return;
    let midiendo = false;
    const ajustar = () => {
      if (midiendo) return;
      midiendo = true;
      const rejillas = Array.from(caja.querySelectorAll<HTMLElement>("[data-rejilla-asig]"));
      let necesario = 0;
      for (const fila of Array.from(caja.querySelectorAll<HTMLElement>("[data-fila-asig]"))) {
        const nombre = fila.querySelector<HTMLElement>("[data-nombre-asig]");
        if (!nombre) continue;
        // Ancho del texto entero del nombre (aunque ahora salga recortado) más
        // el resto de la fila (desplegable, papelera, márgenes).
        const resto = fila.getBoundingClientRect().width - nombre.clientWidth;
        // Un nombre largo puede partirse en líneas (hasta tres, se sigue
        // leyendo entero): con algo más de un tercio de su ancho le sobra sitio.
        const texto = anchoTexto(nombre);
        const partido = Math.min(texto, Math.max(texto * 0.42, 110));
        necesario = Math.max(necesario, partido + resto + 4);
      }
      for (const rejilla of rejillas) {
        const hueco = parseFloat(getComputedStyle(rejilla).columnGap) || 0;
        const n = columnasQueCaben(rejilla.clientWidth, necesario, hueco);
        const valor = `repeat(${n}, minmax(0, 1fr))`;
        if (rejilla.style.gridTemplateColumns !== valor) rejilla.style.gridTemplateColumns = valor;
        rejilla.dataset.columnas = String(n);
      }
      midiendo = false;
    };
    ajustar();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => ajustar());
    ro?.observe(caja);
    const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => ajustar());
    mo?.observe(caja, { childList: true, subtree: true, characterData: true });
    return () => {
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [ref]);
}

/** Ancho que ocuparía el texto de un elemento escrito en una sola línea. */
function anchoTexto(el: HTMLElement): number {
  if (typeof document.createRange !== "function") return el.scrollWidth;
  const rango = document.createRange();
  rango.selectNodeContents(el);
  const trozos = Array.from(rango.getClientRects?.() ?? []);
  const ancho = trozos.reduce((t, r) => t + r.width, 0);
  return ancho > 0 ? Math.ceil(ancho) : el.scrollWidth;
}


/** Contenedor de los grupos de asignaturas que reparte sus columnas (ver arriba). */
export function ContenedorAsignaturas({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useColumnasAsignaturas(ref);
  return (
    <div ref={ref} className={className} data-asignaturas>
      {children}
    </div>
  );
}
