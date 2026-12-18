---
id: SOL-03
titulo: Leer la ficha de una solicitud
zona: SOL
tipo: referencia
quiero: [ficha de la solicitud, "ver la solicitud", "datos del alumno", "ver el pdf", "contraer todo", "expandir todo", "pdf en grande", "notas del administrador", observaciones]
relacionados: [SOL-02, SOL-05, SOL-12, SOL-13, INI-14]
revisado: 1.46.0
---
La ficha de una solicitud va en dos columnas: **los datos a la izquierda y el PDF a la derecha**. En las dos pestañas pendientes se puede trabajar con ella; en Tramitado solo se consulta.

## Pnte. Tramitación y Pnte. Validación

:::esquema Ficha de una solicitud pendiente
| #07 · Solicitud Nº 07 · Pendiente de tramitación · Lucía Prado Ferrer (1) x4 | !Borrar (2) |
| Comprobación con las notas (3) x2 | Solicitud en PDF (4) x3 |
| Datos personales · Matrícula y pago (5) x2 | ~Visor del PDF x3 |
| Notas del administrador (6) x2 | ~ x3 |
| Asignaturas matriculadas (7) x2 | ~ x3 |
| !Imprimir PDF (8) | ~ x2 | !Pedir documentación (9) | !Aprobar y tramitar (9) |
1. **Cabecera**: nº de orden, estado, nombre, curso y especialidad. Aquí salen también las etiquetas «Ampliación de matrícula» y «REPETIDOR».
2. **Borrar**: elimina la solicitud de la nube ([SOL-14](#SOL-14)).
3. **Comprobación con las notas del curso anterior**: solo aparece si hay notas cargadas ([SOL-06](#SOL-06)).
4. **Solicitud en PDF** con sus herramientas (añadir documento, quitar hojas, enviar al alumno, [SOL-12](#SOL-12)) y los botones para minimizarlo o maximizarlo ([INI-14](#INI-14)).
5. **Datos del alumno**: DNI, nacimiento, contacto, domicilio, enseñanza, especialidad, hora de salida, forma de pago y reducción de tasas.
6. **Notas del administrador**: texto libre de hasta 500 caracteres. Es el texto que sale en el correo al pedir documentación o al tramitar.
7. **Asignaturas matriculadas**, al final, agrupadas por estado (Matriculada, Pendiente, Convalidada…). Aquí se corrigen ([SOL-05](#SOL-05)). «Contraer todo / Expandir todo» pliega o abre los grupos.
8. **Imprimir PDF** ({{Ctrl}}+{{P}}): abre la barra de impresión rápida ([SOL-13](#SOL-13)).
9. **Botones de estado**: cambian según la pestaña ([SOL-01](#SOL-01)).
:::

## Tramitado

En Tramitado la ficha es de **solo consulta**. A la izquierda, siempre abiertos:

- Datos personales
- Matrícula y pago
- Observaciones (solo si la solicitud las tenía, en un recuadro amarillo)
- Asignaturas, al final

A la derecha, el PDF. Abajo solo queda «Imprimir PDF».

:::aviso nota ¿Y para cambiar algo ya tramitado?
Se hace en **Local**, que es la copia de trabajo de las matrículas ([LOC-03](#LOC-03)).
:::

## Ver el PDF en grande

Pulsa el botón **maximizar** de la barra del PDF, o {{Ctrl}}+{{→}} hasta que ocupe toda la ficha.

- Con {{↑}} y {{↓}} pasas a la solicitud anterior o siguiente y el PDF sigue igual de grande.
- {{Esc}} o {{Ctrl}}+{{←}} lo devuelven a su sitio.
- Más opciones (tamaños fijos, PDF en otra ventana): [INI-14](#INI-14).
