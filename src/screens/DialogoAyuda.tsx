import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Download, Home, Search } from "lucide-react";
import "../ayuda/ayuda.css";
import cssAyuda from "../ayuda/ayuda.css?raw";
import { ARTICULOS, POR_ID, RUTA_INICIO, zonasConArticulos } from "../ayuda/contenido";
import { buscar, crearIndice } from "../ayuda/buscador";
import { htmlArticulo, htmlInsignias } from "../ayuda/vista";
import { construirHtmlAyuda } from "../ayuda/exportarHtml";
import { ZONAS, TIPOS, type Articulo, type Perfil } from "../ayuda/tipos";

/**
 * Ventana del Centro de Ayuda (`#dialog-ayuda?articulo=INI-04&perfil=admin`).
 * Autónoma y no modal: se abre con `abrirAyuda()` desde cualquier parte de la
 * app y se puede tener al lado mientras se trabaja. Sus artículos son los
 * Markdown de `src/ayuda/contenido/` (ver PLAN-Ayuda.md).
 *
 * Progreso (artículos leídos, pasos marcados) solo en este equipo.
 */

const CLAVE_LEIDOS = "ayuda.leidos";
const CLAVE_PASOS = "ayuda.pasos";

function leerJson<T>(clave: string, defecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v ? (JSON.parse(v) as T) : defecto;
  } catch {
    return defecto;
  }
}
function guardarJson(clave: string, v: unknown): void {
  try {
    localStorage.setItem(clave, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: el progreso no se recuerda */
  }
}

function leerDestino(): { articulo: string; perfil: Perfil } {
  const params = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  const articulo = params.get("articulo") ?? "";
  return {
    articulo: POR_ID.has(articulo) ? articulo : "",
    perfil: params.get("perfil") === "sololectura" ? "sololectura" : "admin",
  };
}

/** Variables --tc-* que usa la ayuda, resueltas en el tema indicado. */
function variablesDelTema(tema: "light" | "dark"): Record<string, string> {
  const nombres = [...new Set(cssAyuda.match(/--tc-[a-z-]+/g) ?? [])];
  const raiz = document.documentElement;
  const antes = raiz.getAttribute("data-theme");
  raiz.setAttribute("data-theme", tema);
  const estilo = getComputedStyle(raiz);
  const v = Object.fromEntries(nombres.map((n) => [n, estilo.getPropertyValue(n).trim()]));
  if (antes) raiz.setAttribute("data-theme", antes);
  else raiz.removeAttribute("data-theme");
  return v;
}

export function DialogoAyuda() {
  const inicial = useMemo(leerDestino, []);
  const [actual, setActual] = useState(inicial.articulo);
  const [perfil, setPerfil] = useState<Perfil>(inicial.perfil);
  const [consulta, setConsulta] = useState("");
  const [abiertoRes, setAbiertoRes] = useState(false);
  const [sel, setSel] = useState(0);
  const [leidos, setLeidos] = useState<string[]>(() => leerJson(CLAVE_LEIDOS, []));
  const [aviso, setAviso] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const buscarRef = useRef<HTMLInputElement>(null);

  const indice = useMemo(() => crearIndice(ARTICULOS), []);
  const resultados = useMemo(() => buscar(consulta, indice), [consulta, indice]);
  const grupos = useMemo(zonasConArticulos, []);
  const articulo = actual ? POR_ID.get(actual) ?? null : null;
  const render = useMemo(() => (articulo ? htmlArticulo(articulo) : null), [articulo]);

  // Tema de la app (el mismo que la ventana principal) y título de la ventana.
  useEffect(() => {
    const aplicar = () =>
      document.documentElement.setAttribute("data-theme", localStorage.getItem("theme") ?? "light");
    aplicar();
    window.addEventListener("storage", aplicar);
    return () => window.removeEventListener("storage", aplicar);
  }, []);
  useEffect(() => {
    document.title = articulo ? `${articulo.titulo} — Centro de Ayuda` : "Centro de Ayuda";
  }, [articulo]);

  const ir = useCallback((id: string) => {
    setActual(POR_ID.has(id) ? id : "");
    setAbiertoRes(false);
    mainRef.current?.scrollTo({ top: 0 });
  }, []);

  // Otra parte de la app pide un artículo con la ventana ya abierta.
  useEffect(
    () =>
      window.adminAPI?.ayuda?.onIr((d) => {
        setPerfil(d.perfil === "sololectura" ? "sololectura" : "admin");
        ir(d.articulo);
      }),
    [ir],
  );

  // Marcar como leído al abrir un artículo.
  useEffect(() => {
    if (!actual) return;
    setLeidos((prev) => {
      if (prev.includes(actual)) return prev;
      const sig = [...prev, actual];
      guardarJson(CLAVE_LEIDOS, sig);
      return sig;
    });
  }, [actual]);

  // Casillas de los pasos: estado guardado de este artículo. Sin dependencias a
  // propósito: React puede volver a escribir el HTML del artículo en cualquier
  // redibujado (y con él las casillas), así que se restauran siempre.
  useEffect(() => {
    const cont = cuerpoRef.current;
    if (!cont || !actual) return;
    const marcados = leerJson<Record<string, number[]>>(CLAVE_PASOS, {})[actual] ?? [];
    cont.querySelectorAll<HTMLInputElement>("input[data-paso]").forEach((inp) => {
      const n = Number(inp.dataset.paso);
      inp.checked = marcados.includes(n);
      inp.closest(".ay-paso")?.classList.toggle("ay-hecho", inp.checked);
    });
  });

  const alPulsarCuerpo = (e: React.MouseEvent<HTMLDivElement>) => {
    const objetivo = e.target as HTMLElement;
    const enlace = objetivo.closest<HTMLAnchorElement>("a[data-articulo]");
    if (enlace) {
      e.preventDefault();
      ir(enlace.dataset.articulo ?? "");
      return;
    }
    const casilla = objetivo.closest<HTMLInputElement>("input[data-paso]");
    if (casilla && actual) {
      casilla.closest(".ay-paso")?.classList.toggle("ay-hecho", casilla.checked);
      const todos = leerJson<Record<string, number[]>>(CLAVE_PASOS, {});
      const n = Number(casilla.dataset.paso);
      const set = new Set(todos[actual] ?? []);
      if (casilla.checked) set.add(n);
      else set.delete(n);
      todos[actual] = [...set];
      guardarJson(CLAVE_PASOS, todos);
    }
  };

  const avisar = (t: string) => {
    setAviso(t);
    window.setTimeout(() => setAviso(null), 3500);
  };

  const guardarHtml = async () => {
    const html = construirHtmlAyuda({
      articulos: ARTICULOS,
      css: cssAyuda,
      variables: { claro: variablesDelTema("light"), oscuro: variablesDelTema("dark") },
      version: __APP_VERSION__,
      fecha: new Date().toLocaleDateString("es-ES"),
    });
    const api = window.adminAPI?.ayuda;
    if (!api) {
      avisar("Guardar como HTML solo funciona dentro de la aplicación.");
      return;
    }
    const ruta = await api.guardarHtml(html);
    if (ruta) avisar(`Guardada en ${ruta}`);
  };

  const alTeclearBusqueda = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!resultados.length) return;
      setSel((s) => (s + (e.key === "ArrowDown" ? 1 : -1) + resultados.length) % resultados.length);
    } else if (e.key === "Enter" && resultados[sel]) {
      ir(resultados[sel].articulo.id);
      buscarRef.current?.blur();
    } else if (e.key === "Escape") {
      setAbiertoRes(false);
    }
  };

  // Ctrl+F o «/» llevan al buscador.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const enCampo = (e.target as HTMLElement)?.tagName === "INPUT";
      if ((e.ctrlKey && e.key.toLowerCase() === "f") || (e.key === "/" && !enCampo)) {
        e.preventDefault();
        buscarRef.current?.focus();
        buscarRef.current?.select();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const deZona = articulo ? ARTICULOS.filter((a) => a.zona === articulo.zona) : [];
  const pos = articulo ? deZona.findIndex((a) => a.id === articulo.id) : -1;
  const anterior = pos > 0 ? deZona[pos - 1] : null;
  const siguiente = pos >= 0 && pos < deZona.length - 1 ? deZona[pos + 1] : null;
  const relacionados = (articulo?.relacionados ?? [])
    .map((id) => POR_ID.get(id))
    .filter((a): a is Articulo => !!a);

  return (
    <div className={`ay-app${perfil === "sololectura" ? " ay-solo-lectura" : ""}`}>
      <header className="ay-top">
        <button className="ay-marca" onClick={() => ir("")} title="Volver a la portada">
          <h1>Ayuda</h1>
          <small>{ARTICULOS.length} artículos</small>
        </button>
        <div className="ay-buscar">
          <Search />
          <input
            ref={buscarRef}
            type="search"
            value={consulta}
            placeholder="¿Qué quieres hacer? Por ejemplo: entrar en Solo Lectura"
            aria-label="Buscar en la ayuda"
            autoComplete="off"
            onChange={(e) => {
              setConsulta(e.target.value);
              setSel(0);
              setAbiertoRes(true);
            }}
            onFocus={() => setAbiertoRes(true)}
            onBlur={() => window.setTimeout(() => setAbiertoRes(false), 150)}
            onKeyDown={alTeclearBusqueda}
          />
          {abiertoRes && consulta.trim() && (
            <div className="ay-resultados" role="listbox">
              {resultados.length === 0 ? (
                <p>No encuentro nada. Prueba con otras palabras, por ejemplo «correo» o «curso».</p>
              ) : (
                resultados.map((r, i) => (
                  <button
                    key={r.articulo.id}
                    role="option"
                    aria-selected={i === sel}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => ir(r.articulo.id)}
                  >
                    <span className="ay-id">{r.articulo.id}</span>
                    <span className="ay-res-t">
                      {r.articulo.titulo}
                      <span className="ay-res-z">
                        {ZONAS.find((z) => z.id === r.articulo.zona)?.nombre} · {TIPOS[r.articulo.tipo]}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        <div className="ay-seg" role="group" aria-label="Ver la ayuda como">
          <button aria-pressed={perfil === "admin"} onClick={() => setPerfil("admin")}>
            Administrador
          </button>
          <button aria-pressed={perfil === "sololectura"} onClick={() => setPerfil("sololectura")}>
            Solo Lectura
          </button>
        </div>
        <button className="ay-boton" onClick={() => void guardarHtml()} title="Un único archivo que se abre en cualquier navegador">
          <Download />
          Guardar como HTML
        </button>
      </header>

      <div className="ay-cols">
        <nav className="ay-side" aria-label="Índice">
          <button className="ay-inicio" onClick={() => ir("")}>
            <Home className="w-4 h-4" /> Inicio
          </button>
          {grupos.map((g) => (
            <details key={g.zona.id} open={!articulo || articulo.zona === g.zona.id}>
              <summary>
                <ChevronRight className="w-4 h-4" />
                <span className="ay-punto" style={{ background: g.zona.color }} />
                {g.zona.nombre}
                <span className="ay-n">{g.articulos.length}</span>
              </summary>
              <ul>
                {g.articulos.map((a) => (
                  <li
                    key={a.id}
                    className={[
                      leidos.includes(a.id) ? "ay-leido" : "",
                      a.efectos.includes("soloAdmin") ? "ay-bloqueado" : "",
                    ].join(" ")}
                  >
                    <button aria-current={a.id === actual ? "page" : undefined} onClick={() => ir(a.id)}>
                      <span className="ay-k">{a.id}</span>
                      {a.titulo}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>

        <main className="ay-main" ref={mainRef}>
          {articulo && render ? (
            <>
              <div className="ay-migas">
                <button onClick={() => ir("")}>Inicio</button>›
                <span>{ZONAS.find((z) => z.id === articulo.zona)?.nombre}</span>›<span>{articulo.id}</span>
              </div>
              <div
                ref={cuerpoRef}
                className="ay-articulo"
                onClick={alPulsarCuerpo}
                dangerouslySetInnerHTML={{ __html: render.html }}
              />
              <div className="ay-nav">
                {anterior ? (
                  <button className="ay-boton" onClick={() => ir(anterior.id)}>
                    ← {anterior.titulo}
                  </button>
                ) : (
                  <span />
                )}
                {siguiente && (
                  <button className="ay-boton" onClick={() => ir(siguiente.id)}>
                    {siguiente.titulo} →
                  </button>
                )}
              </div>
            </>
          ) : (
            <Portada leidos={leidos} ir={ir} />
          )}
        </main>

        <aside className="ay-toc">
          {render && render.secciones.length > 0 && (
            <>
              <h4>En esta página</h4>
              {render.secciones.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {s.titulo}
                </a>
              ))}
            </>
          )}
          {relacionados.length > 0 && (
            <div className="ay-rel">
              <h4>Relacionados</h4>
              {relacionados.map((r) => (
                <button key={r.id} onClick={() => ir(r.id)}>
                  {r.titulo}
                  <small>{r.id}</small>
                </button>
              ))}
            </div>
          )}
          {!articulo && (
            <>
              <h4>Qué significan las insignias</h4>
              <div
                className="ay-meta"
                style={{ flexDirection: "column", alignItems: "flex-start" }}
                dangerouslySetInnerHTML={{
                  __html: htmlInsignias(["nube", "equipo", "correo", "deshacer", "irreversible", "soloAdmin"]),
                }}
              />
            </>
          )}
        </aside>
      </div>
      {aviso && <div className="ay-aviso-flotante" role="status">{aviso}</div>}
    </div>
  );
}

function Portada({ leidos, ir }: { leidos: string[]; ir: (id: string) => void }) {
  const ruta = RUTA_INICIO.filter((id) => POR_ID.has(id));
  const pendiente = ruta.find((id) => !leidos.includes(id));
  const total = ARTICULOS.length;
  const hechos = ARTICULOS.filter((a) => leidos.includes(a.id)).length;
  return (
    <>
      <div className="ay-hero">
        <div>
          <h2>¿Qué quieres hacer hoy?</h2>
          <p>
            Aquí está explicado cómo funciona la aplicación: para qué sirve cada pantalla, cómo se hace
            cada trámite paso a paso y, antes de pulsar, qué pasará: si cambia la nube, si envía un correo
            o si se puede deshacer.
          </p>
          <div className="ay-progreso">
            <span>
              Has leído {hechos} de {total}
            </span>
            <div className="ay-barra">
              <i style={{ width: `${Math.round((hechos / Math.max(total, 1)) * 100)}%` }} />
            </div>
          </div>
        </div>
        <div className="ay-ruta">
          <h3>Empieza aquí</h3>
          <ol>
            {ruta.map((id) => (
              <li key={id} className={leidos.includes(id) ? "ay-hecho" : ""}>
                <button onClick={() => ir(id)}>{POR_ID.get(id)!.titulo}</button>
              </li>
            ))}
          </ol>
          <button onClick={() => ir(pendiente ?? ruta[0])}>
            {pendiente && pendiente !== ruta[0] ? "Seguir donde lo dejé" : pendiente ? "Empezar" : "Repasar"}
          </button>
        </div>
      </div>
      <div className="ay-sec">
        <h3>Por zonas de la aplicación</h3>
        <div className="ay-zonas">
          {zonasConArticulos().map((g) => (
            <button key={g.zona.id} className="ay-zona" onClick={() => ir(g.articulos[0].id)}>
              <b>
                <span className="ay-punto" style={{ background: g.zona.color }} />
                {g.zona.nombre}
              </b>
              <span>{g.zona.descripcion}</span>
              <small>{g.articulos.length} artículos</small>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
