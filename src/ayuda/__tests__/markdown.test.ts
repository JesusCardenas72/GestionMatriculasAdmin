import { enLinea, renderMarkdown, textoPlano } from "../markdown";
import { leerArticulo } from "../frontmatter";

describe("markdown de la ayuda", () => {
  it("escapa el HTML del texto", () => {
    expect(enLinea("<script>alert(1)</script>")).not.toContain("<script>");
    expect(renderMarkdown('<img src=x onerror="a()">').html).not.toContain("<img");
  });

  it("negrita, cursiva, código y teclas", () => {
    const h = enLinea("**uno** y *dos* con `tres` y {{Ctrl}}");
    expect(h).toContain("<strong>uno</strong>");
    expect(h).toContain("<em>dos</em>");
    expect(h).toContain("<code>tres</code>");
    expect(h).toContain("<kbd>Ctrl</kbd>");
  });

  it("no toma por cursiva el asterisco de un código o de una negrita", () => {
    expect(enLinea("`a*b*c`")).toBe("<code>a*b*c</code>");
  });

  it("enlaces a otros artículos y a internet; ignora los peligrosos", () => {
    expect(enLinea("[ver](#INI-04)")).toContain('data-articulo="INI-04"');
    expect(enLinea("[web](https://ejemplo.org)")).toContain('target="_blank"');
    const malo = enLinea("[x](javascript:alert(1))");
    expect(malo).not.toContain("href");
    expect(malo).toContain("x");
  });

  it("secciones para «En esta página»", () => {
    const r = renderMarkdown("## Uno\n\ntexto\n\n### Sub\n\n## Dos");
    expect(r.secciones.map((s) => s.titulo)).toEqual(["Uno", "Dos"]);
    expect(r.html).toContain('<h2 id="s1">');
  });

  it("pasos numerados con casilla y nota sangrada", () => {
    const r = renderMarkdown(":::pasos\n1. Primero\n   nota del primero\n2. Segundo\n:::");
    expect(r.pasos).toBe(2);
    expect(r.html).toContain('class="ay-pasos"');
    expect(r.html).toContain('<p class="ay-paso-nota">nota del primero</p>');
    expect(r.html.match(/type="checkbox"/g)).toHaveLength(2);
  });

  it("avisos con título propio o por defecto", () => {
    expect(renderMarkdown(":::aviso cuidado\nojo\n:::").html).toContain("ay-aviso-cuidado");
    expect(renderMarkdown(":::aviso cuidado\nojo\n:::").html).toContain(">Cuidado<");
    expect(renderMarkdown(":::aviso consejo Mi título\nx\n:::").html).toContain(">Mi título<");
  });

  it("tablas, listas y comparativa", () => {
    const r = renderMarkdown("| a | b |\n|---|---|\n| 1 | 2 |\n\n- x\n- y\n\n:::comparativa\nA\n+++\nB\n:::");
    expect(r.html).toContain("<th>a</th>");
    expect(r.html).toContain("<td>2</td>");
    expect(r.html).toContain("<ul><li>x</li><li>y</li></ul>");
    expect(r.html.match(/ay-columna/g)).toHaveLength(2);
  });

  it("texto plano para el buscador", () => {
    expect(textoPlano("## Hola\n:::pasos\n1. Pulsa **«Nuevo»** {{Ctrl}} [aquí](#INI-01)\n:::")).toBe(
      "Hola 1. Pulsa «Nuevo» Ctrl aquí",
    );
  });
});

describe("cabecera de los artículos", () => {
  const base = `---
id: INI-99
titulo: Prueba
zona: INI
tipo: concepto
efectos: [nube, "equipo"]
quiero: [uno, "dos, tres"]
relacionados: []
revisado: 1.41.0
---
Cuerpo`;

  it("lee los campos y las listas", () => {
    const a = leerArticulo(base);
    expect(a.id).toBe("INI-99");
    expect(a.efectos).toEqual(["nube", "equipo"]);
    expect(a.quiero).toEqual(["uno", "dos, tres"]);
    expect(a.donde).toBeNull();
    expect(a.cuerpo).toBe("Cuerpo");
  });

  it("acepta saltos de línea de Windows", () => {
    expect(leerArticulo(base.replace(/\n/g, "\r\n")).titulo).toBe("Prueba");
  });

  it("señala los errores con el nombre del archivo", () => {
    expect(() => leerArticulo(base.replace("zona: INI", "zona: XXX"), "a.md")).toThrow(/a\.md: zona/);
    expect(() => leerArticulo(base.replace("[nube,", "[volar,"), "a.md")).toThrow(/efecto/);
    expect(() => leerArticulo(base.replace("id: INI-99", "id: SOL-99"), "a.md")).toThrow(/zona INI/);
    expect(() => leerArticulo("sin cabecera", "a.md")).toThrow(/cabecera/);
  });
});

describe("esquemas de pantalla", () => {
  const md = [
    ":::esquema Ficha de prueba",
    "| #Cabecera (1) | !Tramitar (2) |",
    "| Lista x2 | ~Apagada |",
    "1. La **cabecera** del alumno",
    "2. Botón <peligroso>",
    ":::",
  ].join("\n");
  const { html } = renderMarkdown(md);

  it("dibuja filas de cajas con su tipo y anchura", () => {
    expect(html).toContain('<figure class="ay-esquema">');
    expect(html).toContain("<figcaption>Ficha de prueba</figcaption>");
    expect(html.match(/class="ay-esq-fila"/g)).toHaveLength(2);
    expect(html).toContain('class="ay-esq-caja ay-esq-barra"');
    expect(html).toContain('class="ay-esq-caja ay-esq-boton"');
    expect(html).toContain('class="ay-esq-caja ay-esq-apagada"');
    expect(html).toContain('style="flex-grow:2"');
  });

  it("pone los puntos numerados con su explicación y la leyenda", () => {
    expect(html).toContain('data-n="1" title="La cabecera del alumno"');
    expect(html).toContain('<li data-n="2">');
    expect(html).toContain("<strong>cabecera</strong>");
    expect(html).not.toContain("<peligroso>");
    expect(html).not.toContain("(1)");
  });
});
