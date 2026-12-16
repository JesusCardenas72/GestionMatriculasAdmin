/**
 * Markdown → HTML para los artículos de ayuda. Propio y pequeño a propósito
 * (sin librerías): solo lo que usan los artículos, siempre con el texto
 * escapado. Lo usan la ventana de ayuda y la exportación a `.html`, así que
 * las dos muestran exactamente lo mismo.
 *
 * Bloques:
 * - `## Título` (sección, sale en «En esta página») y `### Subtítulo`
 * - párrafos, listas `-` y `1.`, tablas `| a | b |`, citas `>`
 * - `:::aviso consejo|cuidado|nube|equipo|soloLectura|nota [Título]` … `:::`
 * - `:::pasos` con una lista numerada: pasos con casilla; las líneas sangradas
 *   bajo un paso son su nota pequeña
 * - `:::problema` (caja de síntoma / causa / solución)
 * - `:::comparativa` con columnas separadas por una línea `+++`
 * - `:::resumen` (recuadro destacado)
 *
 * En línea: `**negrita**`, `*cursiva*`, `` `código` ``, `{{Ctrl}}` (tecla),
 * `[texto](#INI-04)` (otro artículo) y `[texto](https://…)`.
 */

export interface Seccion {
  id: string;
  titulo: string;
}

export interface Renderizado {
  html: string;
  secciones: Seccion[];
  /** Cuántos pasos con casilla tiene el artículo. */
  pasos: number;
}

export function escapar(t: string): string {
  return t
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const ID_ARTICULO = /^#([A-Z]{3}-\d{2})$/;

export function enLinea(texto: string): string {
  const guardados: string[] = [];
  const guardar = (html: string) => `\u0000${guardados.push(html) - 1}\u0000`;
  let t = texto.replace(/`([^`]+)`/g, (_, c: string) => guardar(`<code>${escapar(c)}</code>`));
  t = t.replace(/\{\{([^}]+)\}\}/g, (_, k: string) => guardar(`<kbd>${escapar(k.trim())}</kbd>`));
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, etiqueta: string, destino: string) => {
    const art = destino.match(ID_ARTICULO);
    if (art) {
      return guardar(`<a href="#${art[1]}" data-articulo="${art[1]}">${enLinea(etiqueta)}</a>`);
    }
    if (/^https:\/\//.test(destino)) {
      return guardar(
        `<a href="${escapar(destino)}" target="_blank" rel="noopener noreferrer">${enLinea(etiqueta)}</a>`,
      );
    }
    return guardar(enLinea(etiqueta));
  });
  t = escapar(t);
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?![*\w])/g, "$1<em>$2</em>");
  return t.replace(/\u0000(\d+)\u0000/g, (_, i: string) => guardados[Number(i)]);
}

const TITULO_AVISO: Record<string, string> = {
  consejo: "Consejo",
  cuidado: "Cuidado",
  nube: "Afecta a la nube",
  equipo: "Solo en este equipo",
  soloLectura: "En Solo Lectura",
  nota: "Nota",
};

interface Estado {
  prefijo: string;
  secciones: Seccion[];
  pasos: number;
}

/** Agrupa las líneas sangradas bajo el elemento de lista anterior. */
function itemsDeLista(lineas: string[], patron: RegExp): { texto: string; nota: string[] }[] {
  const items: { texto: string; nota: string[] }[] = [];
  for (const l of lineas) {
    const m = l.match(patron);
    if (m) items.push({ texto: m[1], nota: [] });
    else if (items.length && l.trim()) items[items.length - 1].nota.push(l.trim());
  }
  return items;
}

function renderTabla(filas: string[]): string {
  const celdas = (f: string) =>
    f.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  const cab = celdas(filas[0]);
  const cuerpo = filas.slice(1).filter((f) => !/^\s*\|?\s*:?-{2,}/.test(f));
  return (
    `<div class="ay-tabla"><table><thead><tr>${cab.map((c) => `<th>${enLinea(c)}</th>`).join("")}</tr></thead>` +
    `<tbody>${cuerpo
      .map((f) => `<tr>${celdas(f).map((c) => `<td>${enLinea(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody></table></div>`
  );
}

/** Una caja del esquema: `!Tramitar (3) x2` → botón ancho con el punto 3. */
function cajaEsquema(celda: string, leyenda: Map<string, string>): string {
  let t = celda.trim();
  let ancho = 1;
  const a = t.match(/\s+x([2-6])$/);
  if (a) { ancho = Number(a[1]); t = t.slice(0, a.index).trim(); }
  let clase = "ay-esq-caja";
  if (t.startsWith("!")) { clase += " ay-esq-boton"; t = t.slice(1).trim(); }
  else if (t.startsWith("~")) { clase += " ay-esq-apagada"; t = t.slice(1).trim(); }
  else if (t.startsWith("#")) { clase += " ay-esq-barra"; t = t.slice(1).trim(); }
  const puntos: string[] = [];
  t = t.replace(/\s*\((\d{1,2})\)/g, (_, n: string) => {
    const ayuda = leyenda.get(n) ?? "";
    puntos.push(`<span class="ay-esq-n" data-n="${n}" title="${escapar(ayuda)}">${n}</span>`);
    return "";
  });
  const estilo = ancho > 1 ? ` style="flex-grow:${ancho}"` : "";
  return `<div class="${clase}"${estilo}>${puntos.join("")}<span>${enLinea(t.trim())}</span></div>`;
}

/** `:::esquema`: filas de cajas con puntos numerados y su explicación debajo. */
function renderEsquema(lineas: string[], titulo: string): string {
  const leyenda = new Map<string, string>();
  const textoLeyenda: [string, string][] = [];
  for (const l of lineas) {
    const m = l.match(/^\s*(\d{1,2})\.\s+(.*)$/);
    if (m) {
      leyenda.set(m[1], m[2].replace(/[*`]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
      textoLeyenda.push([m[1], m[2]]);
    }
  }
  const filas = lineas
    .filter((l) => /^\s*\|/.test(l))
    .map((l) => {
      const celdas = l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
      return `<div class="ay-esq-fila">${celdas.map((c) => cajaEsquema(c, leyenda)).join("")}</div>`;
    })
    .join("");
  const cab = titulo ? `<figcaption>${enLinea(titulo)}</figcaption>` : "";
  const lista = textoLeyenda.length
    ? `<ol class="ay-esq-leyenda">${textoLeyenda
        .map(([n, t]) => `<li data-n="${n}"><span class="ay-esq-n">${n}</span><span>${enLinea(t)}</span></li>`)
        .join("")}</ol>`
    : "";
  return `<figure class="ay-esquema">${cab}<div class="ay-esq-pantalla" aria-hidden="true">${filas}</div>${lista}</figure>`;
}

function renderBloques(md: string, est: Estado, enPasos = false): string {
  const lineas = md.replace(/\r\n/g, "\n").split("\n");
  const salida: string[] = [];
  let i = 0;

  const esInicioDeBloque = (l: string) =>
    /^(#{2,3})\s/.test(l) || /^\s*[-*]\s/.test(l) || /^\s*\d+\.\s/.test(l) ||
    /^\s*\|/.test(l) || /^>\s?/.test(l) || /^:::/.test(l);

  while (i < lineas.length) {
    const l = lineas[i];
    if (!l.trim()) { i++; continue; }

    // Contenedores :::
    const cont = l.match(/^:::(\w+)\s*(.*)$/);
    if (cont) {
      const [, tipo, resto] = cont;
      const dentro: string[] = [];
      let nivel = 1;
      i++;
      while (i < lineas.length) {
        if (/^:::\w/.test(lineas[i])) nivel++;
        else if (/^:::\s*$/.test(lineas[i])) { nivel--; if (nivel === 0) break; }
        dentro.push(lineas[i]);
        i++;
      }
      i++; // cierre
      const interior = dentro.join("\n");
      if (tipo === "aviso") {
        const [clase, ...tit] = resto.split(/\s+/);
        const c = clase && clase in TITULO_AVISO ? clase : "nota";
        const titulo = tit.join(" ") || TITULO_AVISO[c];
        salida.push(
          `<div class="ay-aviso ay-aviso-${c}"><p class="ay-aviso-titulo">${enLinea(titulo)}</p>${renderBloques(interior, est)}</div>`,
        );
      } else if (tipo === "pasos") {
        salida.push(renderBloques(interior, est, true));
      } else if (tipo === "comparativa") {
        const cols = interior.split(/^\+\+\+\s*$/m);
        salida.push(
          `<div class="ay-comparativa">${cols.map((c) => `<div class="ay-columna">${renderBloques(c, est)}</div>`).join("")}</div>`,
        );
      } else if (tipo === "esquema") {
        salida.push(renderEsquema(dentro, resto.trim()));
      } else if (tipo === "problema" || tipo === "resumen") {
        salida.push(`<div class="ay-${tipo}">${renderBloques(interior, est)}</div>`);
      } else {
        salida.push(renderBloques(interior, est));
      }
      continue;
    }

    const h = l.match(/^(#{2,3})\s+(.+)$/);
    if (h) {
      if (h[1] === "##") {
        const id = `${est.prefijo}s${est.secciones.length + 1}`;
        est.secciones.push({ id, titulo: h[2].replace(/[*`]/g, "") });
        salida.push(`<h2 id="${id}">${enLinea(h[2])}</h2>`);
      } else {
        salida.push(`<h3>${enLinea(h[2])}</h3>`);
      }
      i++;
      continue;
    }

    if (/^\s*\|/.test(l)) {
      const filas: string[] = [];
      while (i < lineas.length && /^\s*\|/.test(lineas[i])) filas.push(lineas[i++]);
      salida.push(renderTabla(filas));
      continue;
    }

    if (/^>\s?/.test(l)) {
      const cita: string[] = [];
      while (i < lineas.length && /^>\s?/.test(lineas[i])) cita.push(lineas[i++].replace(/^>\s?/, ""));
      salida.push(`<blockquote>${renderBloques(cita.join("\n"), est)}</blockquote>`);
      continue;
    }

    const ordenada = /^\s*\d+\.\s/.test(l);
    if (ordenada || /^\s*[-*]\s/.test(l)) {
      const patron = ordenada ? /^\d+\.\s+(.*)$/ : /^[-*]\s+(.*)$/;
      const bloque: string[] = [];
      while (i < lineas.length && lineas[i].trim() && (patron.test(lineas[i]) || /^\s{2,}\S/.test(lineas[i]))) {
        bloque.push(lineas[i++]);
      }
      const items = itemsDeLista(bloque, patron);
      if (ordenada && enPasos) {
        salida.push(
          `<ol class="ay-pasos">${items
            .map((it) => {
              const n = ++est.pasos;
              return (
                `<li class="ay-paso" data-paso="${n}"><label class="ay-paso-num"><input type="checkbox" data-paso="${n}" aria-label="Paso hecho">` +
                `<span>${items.indexOf(it) + 1}</span></label><div class="ay-paso-texto"><p>${enLinea(it.texto)}</p>` +
                `${it.nota.length ? `<p class="ay-paso-nota">${enLinea(it.nota.join(" "))}</p>` : ""}</div></li>`
              );
            })
            .join("")}</ol>`,
        );
      } else {
        const tag = ordenada ? "ol" : "ul";
        salida.push(
          `<${tag}>${items
            .map((it) => `<li>${enLinea([it.texto, ...it.nota].join(" "))}</li>`)
            .join("")}</${tag}>`,
        );
      }
      continue;
    }

    // Párrafo: hasta línea en blanco o inicio de otro bloque
    const parrafo: string[] = [l.trim()];
    i++;
    while (i < lineas.length && lineas[i].trim() && !esInicioDeBloque(lineas[i])) {
      parrafo.push(lineas[i++].trim());
    }
    salida.push(`<p>${enLinea(parrafo.join(" "))}</p>`);
  }
  return salida.join("\n");
}

/**
 * Convierte el cuerpo de un artículo en HTML.
 * `prefijo` distingue los ids de sección cuando hay varios artículos en la
 * misma página (exportación a `.html`).
 */
export function renderMarkdown(md: string, prefijo = ""): Renderizado {
  const est: Estado = { prefijo, secciones: [], pasos: 0 };
  const html = renderBloques(md, est);
  return { html, secciones: est.secciones, pasos: est.pasos };
}

/** Texto plano del artículo (para el buscador). */
export function textoPlano(md: string): string {
  return md
    .replace(/^:::.*$/gm, " ")
    .replace(/\{\{([^}]+)\}\}/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*`>|_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
