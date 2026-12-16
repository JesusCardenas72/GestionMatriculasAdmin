---
id: INI-04
titulo: Entrar como Administrador o en Solo Lectura
zona: INI
tipo: procedimiento
efectos: []
donde: "Pantalla de entrada «¿Cómo quieres entrar?»"
quiero: [entrar, "clave de administrador", "solo lectura", "cambiar de modo", "clave incorrecta", "iniciar sesion"]
relacionados: [INI-10, INI-05]
revisado: 1.41.0
---
Al abrir la aplicación sale la pantalla **«Gestión de Matrículas — ¿Cómo quieres entrar?»** con dos botones:

:::comparativa
### Administrador
**Acceso completo · requiere clave.** Puedes tramitar, editar, subir a la nube, borrar y enviar correos.
+++
### Solo Lectura
**Consulta sin permisos de edición · acceso directo.** Para mirar sin riesgo. Lo que no se puede hacer sale en gris ([INI-10](#INI-10)).
:::

## Entrar como Administrador

:::pasos
1. Pulsa **«Administrador»** (o déjalo marcado y pulsa {{Enter}}).
2. Escribe la **Clave de Administrador**.
   No hace falta pulsar Enter: en cuanto la clave es correcta, entra sola.
:::

Si la clave no es la buena sale «Clave incorrecta. Inténtalo de nuevo.».

## Entrar en Solo Lectura

Pulsa **«Solo Lectura»**. Entra directamente, sin clave.

:::aviso consejo Con el teclado
Las flechas {{↑}} {{↓}} eligen el botón y {{Enter}} entra.
:::

## Cambiar de modo sin cerrar

En la cabecera de la aplicación, junto a la indicación del modo, hay un botón para **salir** a esta pantalla y volver a elegir.

:::aviso nota Antes de entrar puede salir otra pantalla
Si hay una versión nueva, primero verás «Buscando actualizaciones…» o la descarga en curso ([INI-11](#INI-11)).
:::
