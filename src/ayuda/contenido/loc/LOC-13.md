---
id: LOC-13
titulo: Deshacer una ampliación y «Quitar marca»
zona: LOC
tipo: procedimiento
efectos: [nube, irreversible, soloAdmin]
donde: "Local › ficha de la ampliación › ⋮ › Deshacer ampliación"
quiero: [deshacer ampliacion, "borrar ampliacion", "ampliacion por error", "quitar marca", "sin ampliacion", "matricula ampliada sin ampliacion", "volver a ampliar"]
relacionados: [LOC-10, LOC-12, SOL-14]
revisado: 1.43.0
---
## Deshacer ampliación

Úsalo cuando una ampliación no debía existir: se hizo por error o la familia renunció.

:::aviso cuidado Borra la ampliación de la nube
La ampliación se borra **en la nube y en este equipo**, y no se puede recuperar. Si la familia ya hizo esa ampliación por el formulario web, se perderá.
:::

:::pasos
1. Abre la ficha de la **ampliación** (la «N,1»), no la de la original.
2. Pulsa **⋮ › «Deshacer ampliación»**.
3. Lee la ventana: dice qué se borra y qué pasa con la original.
4. Escribe **DESHACER** en el recuadro para confirmar.
5. Pulsa **«Sí, deshacer ampliación»**.
:::

**La matrícula original no se borra.** Pierde la marca «Matrícula ampliada», se sube a la nube y puede volver a ampliarse con el interruptor.

## Sin ampliación · Quitar marca…

A veces una matrícula dice «Matrícula ampliada» pero su ampliación ya no existe (por ejemplo, se borró desde Solicitudes). Entonces su cabecera muestra el botón **«Sin ampliación · Quitar marca…»**.

:::pasos
1. Pulsa **«Sin ampliación · Quitar marca…»**.
2. Confirma con **«Quitar la marca»**.
   No se borra nada: solo se quita la marca, también en la nube.
:::

:::problema
**Síntoma:** «La marca se ha quitado en este equipo, pero no se ha podido subir a la nube».

**Qué hacer:** queda pendiente de subir. Súbela con ⋮ › Subir a la Nube cuando haya conexión ([LOC-07](#LOC-07)).
:::
