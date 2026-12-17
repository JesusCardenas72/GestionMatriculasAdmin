import { useCallback, useEffect, useState } from "react";
import { BookmarkPlus, Check, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { avisar, confirmar } from "../utils/dialogos";
import {
  ICONOS_CORREO,
  TEMAS_CORREO,
  mismoTitulo,
  ordenarPlantillas,
  temaCorreo,
  type PlantillaCorreo,
} from "../utils/temasCorreo";

const etiqueta = "block text-xs font-semibold uppercase tracking-wide mb-1.5";

/** Lo que hay ahora en la ventana y se guarda en una plantilla. */
export interface ValoresCorreo {
  titulo: string;
  asunto: string;
  mensaje: string;
  conFicha: boolean;
  tema: string;
  icono: string;
}

/**
 * Desplegable «Plantilla» con los botones Guardar y Borrar. La plantilla se
 * llama como el «Título del correo»: guardar con un título que ya existe la
 * sustituye (tras preguntar).
 */
export function SelectorPlantilla({
  valores,
  onAplicar,
  disabled,
}: {
  valores: ValoresCorreo;
  onAplicar: (p: PlantillaCorreo) => void;
  disabled?: boolean;
}) {
  const [lista, setLista] = useState<PlantillaCorreo[]>([]);
  const [elegida, setElegida] = useState("");
  const [guardada, setGuardada] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setLista(ordenarPlantillas(await window.adminAPI.plantillasCorreo.listar()));
    } catch {
      setLista([]);
    }
  }, []);
  useEffect(() => {
    void cargar();
  }, [cargar]);

  async function aplicar(id: string) {
    const p = lista.find((x) => x.id === id);
    if (!p) {
      setElegida("");
      return;
    }
    const escrito = valores.mensaje.trim();
    if (escrito && escrito !== p.mensaje.trim()) {
      const ok = await confirmar(
        `¿Usar la plantilla «${p.titulo}»?\n\nSe sustituyen el asunto, el título, el mensaje, el color y el icono por los de la plantilla. Lo que has escrito en el mensaje se pierde.`,
        { aceptar: "Usar la plantilla" },
      );
      if (!ok) return;
    }
    setElegida(id);
    onAplicar(p);
  }

  async function guardar() {
    const titulo = valores.titulo.trim();
    if (!titulo) {
      await avisar("Falta el título del correo.\n\nLa plantilla se guarda con el nombre que pongas en «Título del correo».");
      return;
    }
    const existente = lista.find((p) => mismoTitulo(p.titulo, titulo));
    if (existente) {
      const ok = await confirmar(
        `Ya hay una plantilla «${existente.titulo}».\n\n¿Sustituirla por el asunto, mensaje, color e icono que tienes ahora en la ventana?`,
        { aceptar: "Sustituir" },
      );
      if (!ok) return;
    }
    const plantilla: PlantillaCorreo = {
      id: existente?.id ?? `pl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      titulo,
      asunto: valores.asunto,
      mensaje: valores.mensaje,
      conFicha: valores.conFicha,
      tema: valores.tema,
      icono: valores.icono,
      actualizada: new Date().toISOString(),
    };
    try {
      await window.adminAPI.plantillasCorreo.guardar(plantilla);
    } catch (e) {
      await avisar(`No se pudo guardar la plantilla.\n\n${(e as Error).message}`);
      return;
    }
    await cargar();
    setElegida(plantilla.id);
    setGuardada(true);
    window.setTimeout(() => setGuardada(false), 2000);
  }

  async function borrar() {
    const p = lista.find((x) => x.id === elegida);
    if (!p) return;
    const ok = await confirmar(`¿Borrar la plantilla «${p.titulo}»?\n\nLo que hay ahora en la ventana no cambia.`, {
      aceptar: "Borrar",
      peligro: true,
    });
    if (!ok) return;
    await window.adminAPI.plantillasCorreo.eliminar(p.id);
    setElegida("");
    await cargar();
  }

  const boton =
    "inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-medium border disabled:opacity-50 shrink-0";
  const estiloBoton = { borderColor: "var(--tc-border)", color: "var(--tc-ink-soft)", background: "var(--tc-card)" };

  return (
    <div>
      <label htmlFor="correo-plantilla" className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>
        Plantilla
      </label>
      <div className="flex items-center gap-1.5">
        <select
          id="correo-plantilla"
          value={elegida}
          onChange={(e) => void aplicar(e.target.value)}
          disabled={disabled}
          className="flex-1 min-w-0 px-2.5 py-2 text-sm border rounded-lg focus:outline-none"
          style={{ borderColor: "var(--tc-border)", background: "var(--tc-bg-panel)", color: "var(--tc-ink)" }}
        >
          <option value="">{lista.length ? "— Elegir plantilla —" : "— Sin plantillas guardadas —"}</option>
          {lista.map((p) => (
            <option key={p.id} value={p.id}>
              {p.icono} {p.titulo}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void guardar()}
          disabled={disabled}
          title="Guardar como plantilla con el nombre del «Título del correo»"
          aria-label="Guardar como plantilla"
          className={boton}
          style={estiloBoton}
        >
          {guardada ? <Check className="w-4 h-4" style={{ color: "var(--tc-success-ink, #15803d)" }} /> : <BookmarkPlus className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => void borrar()}
          disabled={disabled || !elegida}
          title="Borrar la plantilla elegida"
          aria-label="Borrar la plantilla elegida"
          className={boton}
          style={estiloBoton}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
      <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--tc-ink-mute)" }}>
        {guardada
          ? "Plantilla guardada en este equipo."
          : "Guarda asunto, título, mensaje, color e icono con el nombre del título."}
      </p>
    </div>
  );
}

/** Los 10 colores del correo y el catálogo de iconos de la cabecera. */
export function SelectorAspecto({
  tema,
  icono,
  onTema,
  onIcono,
  disabled,
}: {
  tema: string;
  icono: string;
  onTema: (id: string) => void;
  onIcono: (emoji: string) => void;
  disabled?: boolean;
}) {
  const [verIconos, setVerIconos] = useState(false);
  const actual = temaCorreo(tema);

  return (
    <div className="flex flex-col gap-3">
      <div>
        <span className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>
          Color · <span className="normal-case font-medium">{actual.nombre}</span>
        </span>
        <div role="radiogroup" aria-label="Color del correo" className="grid grid-cols-10 gap-1">
          {TEMAS_CORREO.map((t) => {
            const activo = t.id === actual.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={activo}
                aria-label={t.nombre}
                title={t.nombre}
                onClick={() => onTema(t.id)}
                disabled={disabled}
                className="aspect-square rounded-full flex items-center justify-center disabled:opacity-50 transition-transform hover:scale-110"
                style={{
                  background: `linear-gradient(135deg, ${t.oscuro} 0%, ${t.medio} 55%, ${t.claro} 100%)`,
                  boxShadow: activo ? `0 0 0 2px var(--tc-surface), 0 0 0 4px ${t.medio}` : undefined,
                }}
              >
                {activo && <Check className="w-3.5 h-3.5 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className={etiqueta} style={{ color: "var(--tc-ink-soft)" }}>Icono de la cabecera</span>
        <button
          type="button"
          onClick={() => setVerIconos((v) => !v)}
          disabled={disabled}
          aria-expanded={verIconos}
          className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border text-sm disabled:opacity-50"
          style={{ borderColor: "var(--tc-border)", background: "var(--tc-bg-panel)", color: "var(--tc-ink)" }}
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center text-lg shrink-0"
            style={{ background: `linear-gradient(135deg, ${actual.oscuro}, ${actual.claro})` }}
          >
            {icono}
          </span>
          <span className="flex-1 text-left text-xs" style={{ color: "var(--tc-ink-soft)" }}>
            {verIconos ? "Ocultar iconos" : "Cambiar icono…"}
          </span>
          {verIconos ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {verIconos && (
          <div
            className="mt-2 rounded-lg p-2 flex flex-col gap-2"
            style={{ background: "var(--tc-bg-panel)", border: "1px solid var(--tc-border-soft)" }}
          >
            {ICONOS_CORREO.map((g) => (
              <div key={g.grupo}>
                <p className="text-[11px] font-semibold mb-1" style={{ color: "var(--tc-ink-mute)" }}>{g.grupo}</p>
                <div className="flex flex-wrap gap-1">
                  {g.iconos.map((i) => {
                    const activo = i.emoji === icono;
                    return (
                      <button
                        key={g.grupo + i.emoji}
                        type="button"
                        onClick={() => onIcono(i.emoji)}
                        disabled={disabled}
                        title={i.nombre}
                        aria-label={`Icono ${i.nombre}`}
                        aria-pressed={activo}
                        className="w-8 h-8 rounded-md flex items-center justify-center text-lg transition-colors"
                        style={{
                          background: activo ? actual.fondo : "transparent",
                          outline: activo ? `2px solid ${actual.medio}` : undefined,
                        }}
                      >
                        {i.emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
