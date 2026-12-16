import { textoPlano } from "./markdown";
import type { Articulo } from "./tipos";

/**
 * Buscador «¿Qué quieres hacer?». Sin tildes ni mayúsculas, tolera una errata
 * en palabras de 5 letras o más, e ignora palabras vacías («cómo», «el»…).
 * Pesa más el título y las frases `quiero` que el texto del artículo.
 */

export function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const VACIAS = new Set(
  "el la los las de del un una unos unas a en y o u que como cómo quiero para por al mi mis se me no con lo le les su sus es hay hacer hago puedo donde esta este esto".split(
    " ",
  ).map(normalizar),
);

function palabras(t: string): string[] {
  return normalizar(t).split(" ").filter((w) => w && !VACIAS.has(w));
}

/** Distancia de edición limitada: ¿se diferencian en una letra como mucho? */
export function unaErrata(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let errores = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++errores > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return errores + (a.length - i) + (b.length - j) <= 1;
}

interface Indice {
  articulo: Articulo;
  titulo: string[];
  quiero: string[];
  texto: string[];
  tituloNorm: string;
}

export interface Resultado {
  articulo: Articulo;
  puntos: number;
}

export function crearIndice(articulos: Articulo[]): Indice[] {
  return articulos.map((a) => ({
    articulo: a,
    titulo: palabras(a.titulo),
    quiero: palabras(a.quiero.join(" ")),
    texto: [...new Set(palabras(textoPlano(a.cuerpo)))],
    tituloNorm: normalizar(a.titulo),
  }));
}

function parecido(w: string, lista: string[]): number {
  let mejor = 0;
  for (const v of lista) {
    if (v === w) return 3;
    if (w.length >= 3 && v.startsWith(w)) mejor = Math.max(mejor, 2);
    else if (w.length >= 4 && v.includes(w)) mejor = Math.max(mejor, 1.5);
    else if (w.length >= 5 && unaErrata(w, v)) mejor = Math.max(mejor, 1.5);
  }
  return mejor;
}

export function buscar(consulta: string, indice: Indice[], maximo = 8): Resultado[] {
  const q = consulta.trim();
  if (!q) return [];
  const exacto = indice.find((x) => x.articulo.id.toLowerCase() === q.toLowerCase());
  if (exacto) return [{ articulo: exacto.articulo, puntos: 100 }];
  const ws = palabras(q);
  if (!ws.length) return [];
  const qNorm = normalizar(q);
  return indice
    .map((x) => {
      let puntos = 0;
      let encontradas = 0;
      for (const w of ws) {
        const p = Math.max(parecido(w, x.titulo) * 2, parecido(w, x.quiero) * 2, parecido(w, x.texto) * 0.6);
        if (p > 0) encontradas++;
        puntos += p;
      }
      if (encontradas < Math.ceil(ws.length / 2)) return { articulo: x.articulo, puntos: 0 };
      if (x.tituloNorm.includes(qNorm)) puntos += 6;
      return { articulo: x.articulo, puntos: puntos * (encontradas / ws.length) };
    })
    .filter((r) => r.puntos > 0)
    .sort((a, b) => b.puntos - a.puntos || a.articulo.id.localeCompare(b.articulo.id))
    .slice(0, maximo);
}
