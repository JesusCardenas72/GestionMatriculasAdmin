---
id: PRO-02
titulo: Cargar la lista del profesorado (y deshacer la carga)
zona: PRO
tipo: procedimiento
efectos: [equipo, deshacer]
donde: "Profesorado › Cargar lista"
quiero: [cargar lista, "importar profesorado", "csv del profesorado", "excel del profesorado", "principio de curso profesorado", "deshacer carga"]
relacionados: [PRO-03, PRO-13, PRO-01]
revisado: 1.41.0
---
Es lo normal a **principio de curso**: traes de golpe la lista que te da el centro (CSV o Excel) y el programa te enseña qué va a cambiar antes de hacerlo.

:::pasos
1. Pulsa **«Cargar lista»** (botón azul, arriba a la izquierda).
2. Elige el archivo CSV o Excel que te da el centro.
3. Se abre una **pantalla de revisión** con lo que va a pasar: **altas** (gente nueva), **bajas** (los que ya no están, se archivan) y **cambios** campo a campo.
4. Si el archivo va a pisar algo que tú escribiste a mano, te lo avisa antes. Léelo con calma.
5. Confirma.
   Si te arrepientes, aparece el botón «Deshacer carga».
:::

## Deshacer la carga

**«Deshacer carga»** aparece después de cargar (o de importar un JSON) y devuelve la lista tal y como estaba antes.

:::aviso cuidado Una baja nunca se borra
Se archiva. Los horarios de cursos pasados siguen necesitando ese nombre.
:::

## Si solo llega una persona

No hace falta cargar la lista entera: usa **«Nuevo»** ([PRO-03](#PRO-03)).
