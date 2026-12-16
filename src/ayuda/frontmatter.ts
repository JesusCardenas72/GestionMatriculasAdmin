import { EFECTOS, TIPOS, ZONAS, type Articulo, type Efecto, type TipoArticulo, type ZonaId } from "./tipos";

/**
 * Lee la cabecera de un artículo de ayuda. Es un YAML mínimo, sin librerías:
 *
 * ```
 * ---
 * id: INI-04
 * titulo: Entrar como Administrador o en Solo Lectura
 * zona: INI
 * tipo: procedimiento
 * efectos: [soloAdmin]
 * donde: "Pantalla de entrada"
 * quiero: [entrar, "clave de administrador"]
 * relacionados: [INI-10]
 * revisado: 1.41.0
 * ---
 * ```
 *
 * Una línea `clave: valor` por campo; las listas van entre corchetes, separadas
 * por comas, con o sin comillas. Lanza un error con el nombre del archivo si
 * falta algo, para que el test de contenido lo señale.
 */

type Crudo = Record<string, string | string[]>;

function quitarComillas(v: string): string {
  const t = v.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function leerLista(v: string): string[] {
  const dentro = v.trim().slice(1, -1).trim();
  if (!dentro) return [];
  const items: string[] = [];
  let actual = "";
  let comilla: string | null = null;
  for (const c of dentro) {
    if (comilla) {
      if (c === comilla) comilla = null;
      else actual += c;
    } else if (c === '"' || c === "'") {
      comilla = c;
    } else if (c === ",") {
      items.push(actual.trim());
      actual = "";
    } else {
      actual += c;
    }
  }
  items.push(actual.trim());
  return items.filter(Boolean);
}

export function separarCabecera(texto: string): { crudo: Crudo; cuerpo: string } {
  const limpio = texto.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const m = limpio.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) throw new Error("falta la cabecera entre líneas ---");
  const crudo: Crudo = {};
  for (const linea of m[1].split("\n")) {
    if (!linea.trim() || linea.trim().startsWith("#")) continue;
    const i = linea.indexOf(":");
    if (i < 0) throw new Error(`línea de cabecera sin «:»: ${linea}`);
    const clave = linea.slice(0, i).trim();
    const valor = linea.slice(i + 1).trim();
    crudo[clave] = valor.startsWith("[") && valor.endsWith("]") ? leerLista(valor) : quitarComillas(valor);
  }
  return { crudo, cuerpo: limpio.slice(m[0].length).trim() };
}

function texto(crudo: Crudo, clave: string, obligatorio = true): string {
  const v = crudo[clave];
  if (Array.isArray(v)) throw new Error(`«${clave}» no puede ser una lista`);
  if (obligatorio && !v) throw new Error(`falta «${clave}»`);
  return v ?? "";
}

function lista(crudo: Crudo, clave: string): string[] {
  const v = crudo[clave];
  if (v === undefined || v === "") return [];
  if (!Array.isArray(v)) throw new Error(`«${clave}» debe ser una lista entre corchetes`);
  return v;
}

/** Convierte el texto de un archivo `.md` en un artículo validado. */
export function leerArticulo(textoArchivo: string, archivo = "artículo"): Articulo {
  try {
    const { crudo, cuerpo } = separarCabecera(textoArchivo);
    const id = texto(crudo, "id");
    if (!/^[A-Z]{3}-\d{2}$/.test(id)) throw new Error(`id «${id}» no tiene la forma ZZZ-00`);
    const zona = texto(crudo, "zona") as ZonaId;
    if (!ZONAS.some((z) => z.id === zona)) throw new Error(`zona desconocida «${zona}»`);
    if (!id.startsWith(zona + "-")) throw new Error(`el id ${id} no es de la zona ${zona}`);
    const tipo = texto(crudo, "tipo") as TipoArticulo;
    if (!(tipo in TIPOS)) throw new Error(`tipo desconocido «${tipo}»`);
    const efectos = lista(crudo, "efectos") as Efecto[];
    const malo = efectos.find((e) => !(e in EFECTOS));
    if (malo) throw new Error(`efecto desconocido «${malo}»`);
    if (!cuerpo) throw new Error("el artículo está vacío");
    return {
      id,
      titulo: texto(crudo, "titulo"),
      zona,
      tipo,
      efectos,
      donde: texto(crudo, "donde", false) || null,
      quiero: lista(crudo, "quiero"),
      relacionados: lista(crudo, "relacionados"),
      revisado: texto(crudo, "revisado"),
      cuerpo,
    };
  } catch (e) {
    throw new Error(`${archivo}: ${(e as Error).message}`);
  }
}
