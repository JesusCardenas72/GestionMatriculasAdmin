---
id: LOC-04
titulo: Asignaturas en Local
zona: LOC
tipo: procedimiento
efectos: [equipo, soloAdmin]
donde: "Local › ficha › Asignaturas (N)"
quiero: [asignaturas en local, "añadir asignatura en local", "quitar asignatura tramitada", "cambiar estado asignatura", "asignatura de una matricula tramitada"]
relacionados: [SOL-05, LOC-07, LOC-03]
revisado: 1.43.0
---
En Local se pueden cambiar las asignaturas de cualquier matrícula, también de las ya tramitadas. Funciona como en Solicitudes ([SOL-05](#SOL-05)), con una diferencia: **todo se guarda primero en este equipo**.

:::pasos
1. Abre la ficha y despliega **Asignaturas (N)**.
   Están agrupadas: Matriculadas, Solicitud de Convalidación, Convalidadas, Simultaneadas y Pendientes.
2. Cambia el estado con el desplegable de la asignatura, o quítala con su papelera.
3. Para añadir una, pulsa **«+ Añadir asignatura»**, elige estado y asignatura, y pulsa «Añadir».
   Solo se ofrecen asignaturas de su especialidad. Si la matrícula no tiene especialidad, no se puede añadir ninguna.
4. Sube la matrícula: **⋮ › Subir a la Nube** ([LOC-07](#LOC-07)).
:::

:::aviso cuidado Una matrícula sin asignaturas
Si quitas todas las asignaturas, al subir te pregunta: **se borrarán también todas las que tenga en la nube**. Confirma solo si es lo que quieres.
:::

:::aviso nota No sale correo
Cambiar asignaturas en Local no avisa a la familia. Si quieres contárselo, usa **e-Mail's › Situación de la matrícula** o **Genérico** ([LOC-15](#LOC-15), [LOC-14](#LOC-14)).
:::
