import { ARTICULOS, POR_ID, RUTA_INICIO } from "../contenido";
import { buscar, crearIndice, unaErrata } from "../buscador";
import { htmlArticulo } from "../vista";
import { construirHtmlAyuda } from "../exportarHtml";

/**
 * Comprueba el contenido real de `src/ayuda/contenido/`. Si un artículo tiene
 * la cabecera mal, enlaza a otro que no existe o lleva datos que parecen
 * reales, falla aquí y no en la ventana de ayuda.
 */

describe("contenido del Centro de Ayuda", () => {
  it("hay artículos de Fase 1 (INI, PRO y HOR) y Fase 2 (SOL, LOC y FAQ)", () => {
    expect(ARTICULOS.filter((a) => a.zona === "INI")).toHaveLength(14);
    expect(ARTICULOS.filter((a) => a.zona === "PRO")).toHaveLength(13);
    expect(ARTICULOS.filter((a) => a.zona === "HOR").length).toBeGreaterThanOrEqual(6);
    expect(ARTICULOS.filter((a) => a.zona === "SOL")).toHaveLength(15);
    expect(ARTICULOS.filter((a) => a.zona === "LOC")).toHaveLength(19);
    expect(ARTICULOS.filter((a) => a.zona === "FAQ").length).toBeGreaterThanOrEqual(8);
  });

  it("los esquemas tienen explicación para cada punto", () => {
    const sueltos: string[] = [];
    for (const a of ARTICULOS) {
      for (const m of a.cuerpo.matchAll(/^:::esquema[^\n]*\n([\s\S]*?)^:::\s*$/gm)) {
        const bloque = m[1];
        const puntos = new Set([...bloque.matchAll(/\((\d{1,2})\)/g)].map((p) => p[1]));
        const leyenda = new Set([...bloque.matchAll(/^\s*(\d{1,2})\.\s/gm)].map((p) => p[1]));
        for (const n of puntos) if (!leyenda.has(n)) sueltos.push(`${a.id}: punto ${n} sin explicar`);
        for (const n of leyenda) if (!puntos.has(n)) sueltos.push(`${a.id}: explicación ${n} sin punto`);
      }
    }
    expect(sueltos).toEqual([]);
  });

  it("los ids no se repiten", () => {
    expect(POR_ID.size).toBe(ARTICULOS.length);
  });

  it("los relacionados, la ruta de inicio y los enlaces internos existen", () => {
    const rotos: string[] = [];
    for (const a of ARTICULOS) {
      for (const r of a.relacionados) if (!POR_ID.has(r)) rotos.push(`${a.id} → relacionado ${r}`);
      for (const m of a.cuerpo.matchAll(/\]\(#([A-Z]{3}-\d{2})\)/g)) {
        if (!POR_ID.has(m[1])) rotos.push(`${a.id} → enlace ${m[1]}`);
      }
    }
    for (const id of RUTA_INICIO) if (!POR_ID.has(id)) rotos.push(`ruta → ${id}`);
    expect(rotos).toEqual([]);
  });

  it("cada artículo tiene título, frases de búsqueda y se convierte sin errores", () => {
    for (const a of ARTICULOS) {
      expect(a.titulo.length, a.id).toBeGreaterThan(5);
      expect(a.quiero.length, a.id).toBeGreaterThan(0);
      const r = htmlArticulo(a);
      expect(r.html, a.id).not.toContain(":::");
      expect(r.html, a.id).not.toMatch(/\*\*/);
    }
  });

  it("los procedimientos tienen pasos", () => {
    const sinPasos = ARTICULOS.filter(
      (a) => a.tipo === "procedimiento" && htmlArticulo(a).pasos === 0,
    ).map((a) => a.id);
    expect(sinPasos).toEqual([]);
  });

  it("no hay correos, DNI ni teléfonos que parezcan reales", () => {
    const sospechoso: string[] = [];
    for (const a of ARTICULOS) {
      const t = a.cuerpo;
      if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(t)) sospechoso.push(`${a.id}: correo`);
      if (/\b\d{8}[A-HJ-NP-TV-Z]\b/.test(t)) sospechoso.push(`${a.id}: DNI`);
      if (/\b[6789]\d{2}[ ]?\d{3}[ ]?\d{3}\b/.test(t)) sospechoso.push(`${a.id}: teléfono`);
    }
    expect(sospechoso).toEqual([]);
  });
});

describe("buscador de la ayuda", () => {
  const indice = crearIndice(ARTICULOS);
  const primero = (q: string) => buscar(q, indice)[0]?.articulo.id;

  it("encuentra por frases de «quiero», sin tildes y con mayúsculas", () => {
    expect(primero("modo oscuro")).toBe("INI-08");
    expect(primero("ATAJOS DE TECLADO")).toBe("INI-09");
    expect(primero("baja laboral")).toBe("PRO-06");
    expect(primero("alumno fantasma")).toBe("HOR-03");
    expect(primero("pedir documentacion")).toBe("SOL-07");
    expect(primero("ampliacion de matricula")).toBe("LOC-10");
    expect(primero("error descarga")).toBe("FAQ-02");
    expect(primero("subir a la nube")).toBe("LOC-07");
    expect(primero("no me deja tramitar")).toBe("FAQ-07");
    expect(primero("pedir documentacion")).toBe("SOL-07");
    expect(primero("ampliacion de matricula")).toBe("LOC-10");
    expect(primero("error descarga")).toBe("FAQ-02");
    expect(primero("subir a la nube")).toBe("LOC-07");
    expect(primero("no me deja tramitar")).toBe("FAQ-07");
  });

  it("tolera una errata en palabras largas", () => {
    expect(unaErrata("sustituto", "sustitoto")).toBe(true);
    expect(unaErrata("claustro", "claustros")).toBe(true);
    expect(unaErrata("piano", "plano")).toBe(true);
    expect(unaErrata("piano", "pino")).toBe(true);
    expect(unaErrata("curso", "carta")).toBe(false);
    expect(primero("sustitucion temporl")).toBe("PRO-06");
  });

  it("el id exacto lleva a su artículo", () => {
    expect(buscar("pro-10", indice)).toHaveLength(1);
    expect(primero("pro-10")).toBe("PRO-10");
  });

  it("palabras vacías o texto sin sentido no dan resultados", () => {
    expect(buscar("cómo el de la", indice)).toEqual([]);
    expect(buscar("zzzqqq", indice)).toEqual([]);
  });
});

describe("exportar la ayuda a HTML", () => {
  it("arma una página independiente con todos los artículos", () => {
    const html = construirHtmlAyuda({
      articulos: ARTICULOS,
      css: ".ay-app{color:var(--tc-ink)}",
      variables: { claro: { "--tc-ink": "#222" }, oscuro: { "--tc-ink": "#eee" } },
      version: "9.9.9",
      fecha: "1/1/2027",
    });
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain(":root{--tc-ink:#222;}");
    expect(html).toContain("prefers-color-scheme: dark");
    for (const a of ARTICULOS) expect(html).toContain(`id="art-${a.id}"`);
    // Los datos del buscador van en un <script>: nada puede cerrarlo antes de tiempo.
    const script = html.slice(html.indexOf("const DATOS="), html.indexOf("</script>"));
    expect(script).not.toMatch(/<\/script/i);
  });
});
