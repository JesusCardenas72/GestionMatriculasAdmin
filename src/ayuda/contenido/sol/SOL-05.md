---
id: SOL-05
titulo: Corregir las asignaturas de una solicitud
zona: SOL
tipo: procedimiento
efectos: [nube, soloAdmin]
donde: "Pnte. Tramitación o Pnte. Validación › ficha › Asignaturas matriculadas"
quiero: [corregir asignaturas, "añadir asignatura", "quitar asignatura", "cambiar estado de asignatura", "asignatura pendiente", convalidada, simultaneada, "guardar cambios"]
relacionados: [SOL-06, SOL-03, LOC-04]
revisado: 1.43.0
---
Las asignaturas se pueden corregir mientras la solicitud está en **Pnte. Tramitación** o **Pnte. Validación**.

## Cómo se hace

:::pasos
1. Abre la ficha de la solicitud.
2. Para **cambiar el estado** de una asignatura, usa su desplegable: Matriculada, Solicitud de Convalidación, Convalidada, Simultaneada o Pendiente.
3. Para **quitarla**, pulsa la papelera de su fila.
4. Para **añadir** una, pulsa **«+ Añadir asignatura»**, elige el estado y después la asignatura, y pulsa **«Añadir»**.
   La lista solo ofrece asignaturas de la especialidad del alumno. Llega hasta su curso e incluye los cursos anteriores, para las pendientes.
5. Pulsa **«Guardar cambios»**. Solo aparece cuando hay algo cambiado.
   Al guardar, junto al título aparece «✓ Guardado».
:::

## Qué pasa al guardar

- **Los cambios van directamente a la nube.** Todos los equipos los ven.
- **Se añade un resumen a las Notas del Administrador**, del tipo «Lenguaje Musical (2º) ha sido añadida (Pendiente)», con la fecha. Así ese texto sale en el correo cuando pidas documentación o tramites, y la familia se entera de lo que has cambiado.
- Si el alumno ya estaba en Local sin cambios pendientes, sus asignaturas de Local se actualizan solas.

:::aviso cuidado Guarda antes de cambiar de estado
Si hay cambios sin guardar, los botones «Aprobar y tramitar» y «Pedir documentación» se bloquean cuando la comprobación de notas está activa. Guarda primero.
:::

## Las asignaturas con «(2º)», «(3º)»…

Una asignatura con el curso entre paréntesis es una **pendiente de un curso anterior**. Va siempre en estado **Pendiente**. La comprobación de notas te avisa si falta alguna ([SOL-06](#SOL-06)).
