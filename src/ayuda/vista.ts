import { escapar, renderMarkdown, type Renderizado } from "./markdown";
import { EFECTOS, TIPOS, type Articulo, type Efecto } from "./tipos";

/**
 * HTML de un artículo completo (título, insignias, «Dónde está», aviso de
 * Solo Lectura y cuerpo). Lo comparten la ventana de ayuda y el `.html`
 * exportado, para que se vean igual.
 */

const ICONOS: Record<Efecto, string> = {
  nube: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>',
  equipo: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  correo: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  deshacer: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  irreversible: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  soloAdmin: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
};

export function iconoEfecto(e: Efecto): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[e]}</svg>`;
}

export function htmlInsignias(efectos: Efecto[]): string {
  return efectos
    .map(
      (e) =>
        `<span class="ay-insignia ay-insignia-${e}" title="${escapar(EFECTOS[e].explicacion)}">${iconoEfecto(e)}${escapar(EFECTOS[e].texto)}</span>`,
    )
    .join("");
}

export function htmlArticulo(a: Articulo, prefijo = ""): Renderizado {
  const cuerpo = renderMarkdown(a.cuerpo, prefijo);
  const donde = a.donde
    ? `<div class="ay-donde"><b>Dónde está</b><span>${escapar(a.donde)}</span></div>`
    : "";
  const soloLectura = a.efectos.includes("soloAdmin")
    ? '<div class="ay-aviso ay-aviso-soloLectura ay-aviso-perfil"><p class="ay-aviso-titulo">En Solo Lectura no podrás hacer esto</p>' +
      "<p>Los botones salen en gris. Puedes leerlo para saber cómo funciona.</p></div>"
    : "";
  const html =
    `<h1>${escapar(a.titulo)}</h1>` +
    `<div class="ay-meta">${htmlInsignias(a.efectos)}<span class="ay-tipo">${TIPOS[a.tipo]}</span></div>` +
    donde +
    soloLectura +
    cuerpo.html;
  return { ...cuerpo, html };
}
