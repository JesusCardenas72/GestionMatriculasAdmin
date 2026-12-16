---
id: LOC-03
titulo: Editar la ficha de una matrícula
zona: LOC
tipo: procedimiento
efectos: [equipo, deshacer, soloAdmin]
donde: "Local › ficha"
quiero: [editar matricula, "corregir datos", "cambiar dni", "cambiar correo", "cambiar telefono", "cambiar nombre", "cambiar forma de pago", "se guarda solo", editado, "campo en rojo"]
relacionados: [LOC-07, LOC-04, LOC-01, SOL-04]
revisado: 1.43.0
---
En Local se pueden corregir todos los datos de la matrícula: nombre, DNI, correo, teléfono, domicilio, forma de pago, reducción de tasas, hora de salida…

:::esquema Ficha de Local
| #07 · Lucía Prado Ferrer · Curso 3EP · Esp. Piano · Tutor/a (1) x4 | !Borrar | Ampliación (2) | Forma de Pago (2) | 2.º pago (2) |
| ~ x4 | !e-Mail's (3) | !⋮ (4) |
| Datos Personales (5) x6 |
| Datos de Matrícula · Asignaturas · Forma de Pago · Observaciones · Gestión Local (5) x6 |
1. **Cabecera**: nº de orden, nombre y apellidos (se pueden corregir aquí mismo), curso, especialidad, tutor/a y unidad.
2. **Arriba a la derecha**: Ampliación de matrícula ([LOC-10](#LOC-10)), Forma de Pago y 2.º pago ([LOC-17](#LOC-17)).
3. **e-Mail's**: los correos al alumno ([LOC-14](#LOC-14)).
4. **⋮**: subir, descargar y ampliaciones ([LOC-07](#LOC-07)).
5. **Bloques plegables** con todos los datos. «Contraer todo / Expandir todo» los abre o cierra a la vez.
:::

## Cómo se hace

:::pasos
1. Busca al alumno en la lista y abre su ficha.
2. Pulsa en el campo y escribe el valor correcto.
3. Sal del campo (pulsa en otro sitio o {{Tab}}).
   Se guarda solo, en este equipo. No hay botón «Guardar».
4. Comprueba que el campo sale en **rojo** con «Editado» y que la cabecera dice **«Pendiente de subir»**.
5. Cuando termines, súbelo: **⋮ › Subir a la Nube** ([LOC-07](#LOC-07)).
:::

## Conviene saber

- **Solo se guarda lo que de verdad cambia.** Si entras en un campo y sales sin tocar nada, o solo añades un espacio al final, no cuenta como cambio.
- **Rojo** = cambiado y pendiente de subir. **Verde** = cambiado y ya subido.
- Para **deshacer** un cambio antes de subirlo, escribe el valor anterior o usa **⋮ › Descargar de la Nube** ([LOC-08](#LOC-08)).

:::aviso soloLectura En Solo Lectura
Los campos se ven, pero no se pueden cambiar.
:::
