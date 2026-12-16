---
id: SOL-15
titulo: «Esta matrícula ha sido modificada en la nube»
zona: SOL
tipo: procedimiento
efectos: [nube]
donde: "Local › ⋮ › Subir a la Nube (cuando otro equipo cambió la misma matrícula)"
quiero: [conflicto con la nube, "modificada en la nube", "otro usuario actualizo", "tu version", "version de la nube", "subir mis cambios de todos modos", "actualizar local desde la nube"]
relacionados: [LOC-07, LOC-08, INI-12, FAQ-03]
revisado: 1.43.0
---
Aparece al **subir** una matrícula desde Local cuando otro equipo la cambió en la nube después de que tú la descargaras. La aplicación se para y te pregunta, para que nadie pierda su trabajo sin darse cuenta.

## La ventana «Conflicto con la nube»

- Dice **cuándo** se cambió en la nube.
- Muestra una tabla con los campos que no coinciden: **Tu versión (local)** a un lado y **Versión de la nube** al otro, resaltada.
- Si no hay campos distintos, avisa de que el texto es igual pero la nube tiene una fecha más reciente.

## Qué elegir

:::comparativa
### Actualizar local desde la nube
- Descarta tus cambios en este equipo.
- Te quedas con lo que hay en la nube.
- Elígelo si el otro equipo tiene la versión buena.
+++
### Subir mis cambios de todos modos
- Tu versión sustituye a la de la nube.
- Se pierde lo que cambió el otro equipo.
- Elígelo si sabes que tu versión es la buena.
:::

:::pasos
1. Mira la tabla campo a campo.
2. Si cada versión tiene algo bueno, apunta lo que quieras conservar de la nube.
3. Elige **«Subir mis cambios de todos modos»** o **«Actualizar local desde la nube»**.
4. Si hiciste el paso 2, corrige ese campo en la ficha y vuelve a subir.
:::

«Cancelar» cierra la ventana sin cambiar nada. La matrícula sigue «Pendiente de subir».

:::aviso consejo Para que no pase
Evita que dos personas corrijan el mismo alumno a la vez. Sube los cambios en cuanto termines ([LOC-07](#LOC-07)).
:::
