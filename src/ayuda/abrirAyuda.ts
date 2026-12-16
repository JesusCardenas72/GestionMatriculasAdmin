import { esSoloLectura } from "../config/modeGuard";

/**
 * Abre el Centro de Ayuda en su propia ventana (o la trae delante) por un
 * artículo concreto. Se lleva el modo activo para que la ayuda marque lo que
 * no se puede hacer en Solo Lectura. No importa el contenido: la ventana
 * principal no carga ni un artículo.
 */
export function abrirAyuda(articulo?: string): void {
  void window.adminAPI?.ayuda?.abrir({
    articulo,
    perfil: esSoloLectura() ? "sololectura" : "admin",
  });
}
