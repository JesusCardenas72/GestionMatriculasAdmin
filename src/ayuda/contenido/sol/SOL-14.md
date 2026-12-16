---
id: SOL-14
titulo: Borrar una solicitud
zona: SOL
tipo: procedimiento
efectos: [nube, irreversible, soloAdmin]
donde: "Ficha de la solicitud › «Borrar» (arriba a la derecha)"
quiero: [borrar solicitud, "eliminar solicitud", "solicitud duplicada", "enviada dos veces", "solicitud de prueba"]
relacionados: [LOC-19, LOC-13, SOL-01]
revisado: 1.43.0
---
Sirve para quitar solicitudes que **no deben existir**: una enviada dos veces, una de prueba… Para dar de baja a un alumno ya matriculado, usa la **anulación** en Local ([LOC-06](#LOC-06)).

:::aviso cuidado No se puede deshacer
La solicitud se borra **de la nube**, con su PDF y sus asignaturas. Desaparece de todos los equipos y no hay papelera.
:::

:::pasos
1. Abre la ficha de la solicitud que sobra.
2. Comprueba el nombre y el nº de orden: que sea la que quieres borrar, no su gemela buena.
3. Pulsa **«Borrar»**, arriba a la derecha.
4. Lee la confirmación («Vas a eliminar la solicitud de…») y pulsa **«Borrar»**.
:::

La copia de Local, si no tenía cambios pendientes, desaparece sola en la siguiente sincronización.

:::aviso consejo Si es una ampliación
Para quitar una ampliación es mejor **«Deshacer ampliación»** en Local: también quita la marca de la matrícula original ([LOC-13](#LOC-13)).
:::
