---
id: LOC-19
titulo: Borrar una matrícula de Local
zona: LOC
tipo: procedimiento
efectos: [equipo, irreversible, soloAdmin]
donde: "Local › ficha › «Borrar» (arriba a la derecha)"
quiero: [borrar de local, "eliminar matricula local", "quitar de la lista", "matricula duplicada en local", "borrar fantasma"]
relacionados: [SOL-14, LOC-06, LOC-08]
revisado: 1.43.0
---
El botón **Borrar** de Local quita la matrícula **solo de este equipo**. No toca la nube.

:::pasos
1. Abre la ficha.
2. Pulsa **«Borrar»** (botón terracota, arriba a la derecha).
3. Aparece «¿Borrar?». Pulsa **«Sí, borrar»** o «Cancelar».
:::

## Qué pasa después

| Si la matrícula… | Entonces |
|---|---|
| Sigue en la nube | Vuelve a aparecer en la siguiente sincronización, tal como está en la nube. Lo no subido se pierde. |
| Solo existía en este equipo (un fantasma, una ampliación antigua sin subir) | Desaparece del todo. |

:::aviso cuidado ¿Qué querías hacer?
- Para que un alumno **deje de contar** porque se va: **anúlala** ([LOC-06](#LOC-06)).
- Para **tirar tus cambios** y volver a la versión de la nube: **⋮ › Descargar de la Nube** ([LOC-08](#LOC-08)).
- Para quitar una solicitud que **no debía existir**, también de la nube: bórrala desde Solicitudes ([SOL-14](#SOL-14)).
:::
