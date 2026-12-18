---
id: LOC-03
titulo: Editar la ficha de una matrícula
zona: LOC
tipo: procedimiento
efectos: [equipo, deshacer, soloAdmin]
donde: "Local › ficha"
quiero: [editar matricula, "corregir datos", "cambiar dni", "cambiar correo", "cambiar telefono", "cambiar nombre", "cambiar forma de pago", "se guarda solo", editado, "campo en rojo"]
relacionados: [LOC-07, LOC-04, LOC-01, SOL-04, INI-14]
revisado: 1.46.0
---
En Local se pueden corregir todos los datos de la matrícula: nombre, DNI, correo, teléfono, domicilio, forma de pago, reducción de tasas, hora de salida…

:::esquema Ficha de Local
| #07 · Lucía Prado Ferrer · Curso 3EP · Esp. Piano · Tutor/a (1) x4 | !Borrar | Ampliación (2) | Forma de Pago (2) | 2.º pago (2) |
| ~ x4 | !e-Mail's (3) | !⋮ (4) |
| ~ x4 | Gestión local (7) x2 |
| Datos personales · Datos de matrícula · Forma de pago · Observaciones (5) x3 | PDF de matrícula (6) x3 |
| Asignaturas (5) x3 | ~Visor del PDF x3 |
1. **Cabecera**: nº de orden, nombre y apellidos (se pueden corregir aquí mismo), curso, especialidad, tutor/a y unidad.
2. **Arriba a la derecha**: Ampliación de matrícula ([LOC-10](#LOC-10)), Forma de Pago y 2.º pago ([LOC-17](#LOC-17)).
3. **e-Mail's**: los correos al alumno ([LOC-14](#LOC-14)).
4. **⋮**: subir, descargar y ampliaciones ([LOC-07](#LOC-07)).
5. **Los datos**, a la izquierda y siempre abiertos, cada apartado con su fondo; las asignaturas, al final. Se recolocan en más o menos columnas según el ancho que deje el PDF.
6. **El PDF** con sus herramientas y los botones para abrirlo en otra ventana, minimizarlo o maximizarlo ([INI-14](#INI-14), [LOC-09](#LOC-09)).
7. **Gestión local**: una línea en letra pequeña al pie de la cabecera, con cuándo se guardó en este equipo, la última modificación y el identificador de la nube. Si no cabe entera, se recorta el final del identificador (al pasar el ratón se ve completo).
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
