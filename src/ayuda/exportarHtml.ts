import { escapar, textoPlano } from "./markdown";
import { htmlArticulo } from "./vista";
import { ZONAS, type Articulo } from "./tipos";

/**
 * Arma un único `.html` con toda la ayuda: estilos, artículos, índice y un
 * buscador sencillo. Se abre en cualquier navegador, sin la app. No lleva
 * «Muéstramelo» ni nada que dependa de la app.
 */

export interface OpcionesExportar {
  articulos: Articulo[];
  /** Contenido de `ayuda.css`. */
  css: string;
  /** Variables `--tc-*` del tema claro y del oscuro, ya resueltas. */
  variables: { claro: Record<string, string>; oscuro: Record<string, string> };
  version: string;
  fecha: string;
}

const declarar = (v: Record<string, string>) =>
  Object.entries(v)
    .map(([k, val]) => `${k}:${val};`)
    .join("");

/** Evita que un texto cierre la etiqueta <script> que lo contiene. */
const paraScript = (json: string) => json.replace(/</g, "\\u003c");

export function construirHtmlAyuda(o: OpcionesExportar): string {
  const zonas = ZONAS.map((z) => ({ zona: z, arts: o.articulos.filter((a) => a.zona === z.id) })).filter(
    (g) => g.arts.length,
  );
  const indice = zonas
    .map(
      (g) =>
        `<details open><summary><span class="ay-punto" style="background:${g.zona.color}"></span>${escapar(g.zona.nombre)}<span class="ay-n">${g.arts.length}</span></summary><ul>` +
        g.arts
          .map((a) => `<li><button data-ir="${a.id}"><span class="ay-k">${a.id}</span>${escapar(a.titulo)}</button></li>`)
          .join("") +
        "</ul></details>",
    )
    .join("");
  const secciones = o.articulos
    .map(
      (a) =>
        `<article class="ay-articulo" id="art-${a.id}" hidden><div class="ay-migas"><button data-ir="">Inicio</button>›<span>${escapar(
          ZONAS.find((z) => z.id === a.zona)!.nombre,
        )}</span>›<span>${a.id}</span></div>${htmlArticulo(a, `${a.id}-`).html}</article>`,
    )
    .join("\n");
  const portada =
    `<section id="portada"><div class="ay-hero"><div><h2>¿Qué quieres hacer?</h2>` +
    `<p>Copia de la ayuda de Gestión de Matrículas (versión ${escapar(o.version)}, ${escapar(o.fecha)}). ` +
    `Busca arriba o elige una zona.</p></div></div><div class="ay-sec"><h3>Por zonas</h3><div class="ay-zonas">` +
    zonas
      .map(
        (g) =>
          `<button class="ay-zona" data-ir="${g.arts[0].id}"><b><span class="ay-punto" style="background:${g.zona.color}"></span>${escapar(
            g.zona.nombre,
          )}</b><span>${escapar(g.zona.descripcion)}</span><small>${g.arts.length} artículos</small></button>`,
      )
      .join("") +
    "</div></div></section>";
  const datos = o.articulos.map((a) => ({
    id: a.id,
    t: a.titulo,
    z: ZONAS.find((z) => z.id === a.zona)!.nombre,
    q: `${a.titulo} ${a.quiero.join(" ")} ${textoPlano(a.cuerpo)}`,
  }));

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ayuda — Gestión de Matrículas ${escapar(o.version)}</title>
<style>
:root{${declarar(o.variables.claro)}}
@media (prefers-color-scheme: dark){:root{${declarar(o.variables.oscuro)}}}
body{margin:0}
${o.css}
</style>
</head>
<body>
<div class="ay-app">
<header class="ay-top">
<button class="ay-marca" data-ir=""><h1>Ayuda</h1><small>${o.articulos.length} artículos · v${escapar(o.version)}</small></button>
<div class="ay-buscar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
<input id="q" type="search" placeholder="¿Qué quieres hacer?" autocomplete="off" aria-label="Buscar en la ayuda"><div class="ay-resultados" id="res" hidden></div></div>
</header>
<div class="ay-cols">
<nav class="ay-side"><button class="ay-inicio" data-ir="">Inicio</button>${indice}</nav>
<main class="ay-main" id="main">${portada}${secciones}</main>
</div>
</div>
<script>
{
const DATOS=${paraScript(JSON.stringify(datos))};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');
const main=document.getElementById('main'),q=document.getElementById('q'),res=document.getElementById('res');
function ir(id){
  document.getElementById('portada').hidden=!!id;
  document.querySelectorAll('article').forEach(a=>a.hidden=a.id!=='art-'+id);
  document.querySelectorAll('.ay-side li button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.ir===id));
  try{history.replaceState(null,'',id?'#'+id:location.pathname)}catch(e){}
  main.scrollTop=0;
}
document.addEventListener('click',e=>{
  const p=e.target.closest('input[data-paso]');
  if(p){p.closest('.ay-paso').classList.toggle('ay-hecho',p.checked);return}
  const a=e.target.closest('a[data-articulo]');
  if(a){e.preventDefault();ir(a.dataset.articulo);return}
  const b=e.target.closest('[data-ir]');
  if(b){ir(b.dataset.ir);res.hidden=true}
});
q.addEventListener('input',()=>{
  const ws=norm(q.value).split(/\\s+/).filter(w=>w.length>1);
  if(!ws.length){res.hidden=true;return}
  const r=DATOS.map(d=>({d,n:ws.filter(w=>norm(d.q).includes(w)).length+(norm(d.t).includes(ws.join(' '))?2:0)})).filter(x=>x.n>=ws.length).sort((x,y)=>y.n-x.n).slice(0,8);
  res.innerHTML='';
  if(!r.length){const p=document.createElement('p');p.textContent='No encuentro nada. Prueba con otras palabras.';res.append(p)}
  r.forEach(({d})=>{const b=document.createElement('button');b.dataset.ir=d.id;const k=document.createElement('span');k.className='ay-id';k.textContent=d.id;const t=document.createElement('span');t.className='ay-res-t';t.textContent=d.t;const z=document.createElement('span');z.className='ay-res-z';z.textContent=d.z;t.append(z);b.append(k,t);res.append(b)});
  res.hidden=false;
});
const h=decodeURIComponent(location.hash.slice(1));
ir(DATOS.some(d=>d.id===h)?h:'');
}
</script>
</body>
</html>
`;
}
