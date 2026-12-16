---
id: SOL-06
titulo: La comprobación con las notas del curso anterior
zona: SOL
tipo: procedimiento
efectos: [nube, equipo]
donde: "Pnte. Tramitación o Pnte. Validación › ficha › recuadro superior de la columna izquierda"
quiero: [comprobacion de notas, "notas del curso anterior", suspensas, "asignaturas pendientes", "no me deja tramitar", "corregir todo", "es correcto asi", "dados por buenos", delphos, promocion]
relacionados: [SOL-05, SOL-07, FAQ-07]
revisado: 1.43.0
---
Cuando hay cargadas las notas del curso anterior (el CSV de Delphos), cada solicitud de un **antiguo alumno** se compara con ellas. La comprobación mira si las asignaturas suspensas están matriculadas como **pendientes** y si el curso que pide cuadra con lo que aprobó.

:::aviso cuidado Bloquea el tramitado
Mientras queden avisos sin resolver, **«Aprobar y tramitar»** y **«Documentación recibida — Tramitar»** están desactivados. Es a propósito: evita tramitar una matrícula con pendientes olvidadas.
:::

## Qué indica la cabecera del recuadro

| Lo que pone | Qué significa |
|---|---|
| **Sin archivo de notas** | No se han cargado las notas de este curso. Se cargan desde el engranaje › «Notas del curso AA/AA». |
| **No se comprueba** | 1º de Enseñanzas Elementales: no hay notas anteriores. |
| **Todo correcto** | Las asignaturas cuadran con las notas. Se puede tramitar. |
| **N avisos** | Hay cosas que revisar. |
| **Guarda los cambios** | Has corregido algo y falta pulsar «Guardar cambios». |

No se comprueban las ampliaciones ni las anulaciones. En 1º EP, un alumno que no está en las notas se da por **alumno nuevo** (prueba de acceso).

## Resolver los avisos

:::pasos
1. Lee cada aviso. Dice qué ha encontrado: una suspensa que no está como pendiente, una pendiente que ya aprobó, un curso que no cuadra…
2. Si el aviso trae un botón de corrección (**«Añadir como pendiente»**, **«Pasar a Pendiente»** o **«Quitar de la matrícula»**), púlsalo.
   Con varios avisos corregibles aparece **«Corregir todo (N)»**, que los arregla de una vez.
3. Si el aviso es correcto tal como está (por ejemplo, el alumno viene de otro centro), pulsa **«Es correcto así»**, escribe el motivo si quieres y pulsa **«Confirmar»**.
   Pasa a la lista **«Dados por buenos»**, donde se puede deshacer.
4. Pulsa **«Guardar cambios»** en las asignaturas.
   El motivo de cada corrección se añade a las Notas del Administrador, para que la familia lo lea en el correo.
5. Cuando la cabecera diga «Todo correcto», tramita la solicitud o pide documentación.
:::

## Avisos especiales

- **El curso no cuadra** (por ejemplo, pide 3º y suspendió demasiadas): pulsa **«Preparar texto para pedir documentación»**. Se añade una explicación a las Notas del Administrador. Después usa «Pedir documentación» ([SOL-07](#SOL-07)).
- **No aparece en las notas, o hay varios con ese nombre**: las notas no traen DNI, así que se busca por nombre dentro de la especialidad. Pulsa **«Buscar en las notas»** y elige al alumno correcto. Si el nombre es parecido, **«Sí, es este alumno»** lo confirma. La elección se puede **«Deshacer»**.

## Las reglas que aplica

- Nota final: la de la Extraordinaria si tiene número; si no, la de la Ordinaria. Suspensa = menos de 5 o «No presentado».
- Promociona con **2 suspensas como máximo en Profesionales** y **1 en Elementales**. Si no, repite el curso completo.
- Toda suspensa de un curso inferior va como «Asignatura (Nº)» en estado Pendiente.
- 6º EP: quien repite solo cursa las suspensas. 4º EE: quien repite hace el curso completo.
- De 4º EE a 1º EP (prueba de acceso) no pasa ninguna pendiente.

:::aviso equipo Las decisiones se quedan en este equipo
«Es correcto así» y la elección a mano del alumno se guardan **en este ordenador**. Las correcciones de asignaturas sí van a la nube al guardar.
:::
