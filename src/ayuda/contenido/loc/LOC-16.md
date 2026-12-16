---
id: LOC-16
titulo: Recordatorio del 2.º plazo de la tasa
zona: LOC
tipo: procedimiento
efectos: [correo, equipo, soloAdmin]
donde: "Local › ficha › e-Mail's › Recordatorio 2.º plazo de la tasa"
quiero: [recordatorio, "segundo plazo", "2 plazo", "pago fraccionado", "recordar el pago", "tasa", "diciembre", "avisar a los que no han pagado"]
relacionados: [LOC-17, LOC-14, FAQ-04]
revisado: 1.43.0
---
Envía a todas las familias con **pago fraccionado** un correo que recuerda el 2.º plazo de la tasa, con el importe que le toca a cada una. Se abre desde cualquier ficha, pero trabaja con **todo el curso**.

:::pasos
1. Pulsa **e-Mail's › Recordatorio 2.º plazo de la tasa**.
2. En **Destinatarios**, elige:
   «Solo con el 2.º pago pendiente» (quien ya pagó no lo recibe) o «Todos los de pago fraccionado».
3. Escribe el **Plazo de pago** y, si quieres, un **Texto añadido** (por ejemplo, cómo hacer el pago).
4. Revisa la lista. Puedes quitar o poner alumnos con su casilla, o usar «Todos» y «Ninguno».
   Al pulsar un alumno, la vista previa muestra su correo. Matrícula y ampliación del mismo alumno van en **un solo correo**.
5. Pulsa **«Enviar a N alumnos»** y confirma con **«Sí, enviar»**.
   Se envían uno a uno. Cada fila dice «Enviado ahora» o «No salió» con el motivo.
:::

Los que fallan **siguen marcados**: pulsa otra vez enviar para reintentarlo solo con ellos.

:::aviso equipo Quién lo recibió se recuerda en este equipo
La lista marca «Ya enviado el …» a quien ya lo recibió **desde este ordenador**. Otro equipo no lo sabe.
:::

:::aviso consejo Marca antes los pagos
Si marcas el 2.º pago de quien ya ha pagado ([LOC-17](#LOC-17)), la opción «Solo con el 2.º pago pendiente» no le escribe.
:::
