import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import ConfirmDialog from "./ConfirmDialog";
import { peticionActual, responderDialogo, suscribirDialogos } from "../utils/dialogos";

/**
 * Muestra las peticiones de `confirmar` / `avisar` (src/utils/dialogos.ts).
 * No se monta a mano: lo hace `dialogos.ts` la primera vez que se usa.
 */
export function DialogoSistema() {
  const p = useSyncExternalStore(suscribirDialogos, peticionActual);
  if (!p) return null;
  return (
    <ConfirmDialog
      // key: cada petición empieza limpia (foco, texto escrito).
      key={p.id}
      open
      title={p.titulo}
      message={p.mensaje}
      confirmLabel={p.aceptar}
      cancelLabel={p.cancelar}
      tone={p.peligro ? "danger" : "primary"}
      soloAceptar={p.tipo === "avisar"}
      icono={p.icono}
      onConfirm={() => responderDialogo(true)}
      onCancel={() => responderDialogo(false)}
    />
  );
}

export function montarDialogoSistema() {
  const contenedor = document.createElement("div");
  contenedor.id = "dialogo-sistema";
  document.body.appendChild(contenedor);
  createRoot(contenedor).render(<DialogoSistema />);
}
