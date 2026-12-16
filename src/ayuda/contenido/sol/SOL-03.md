---
id: SOL-03
titulo: Leer la ficha de una solicitud
zona: SOL
tipo: referencia
quiero: [ficha de la solicitud, "ver la solicitud", "datos del alumno", "ver el pdf", "contraer todo", "expandir todo", "notas del administrador", observaciones]
relacionados: [SOL-02, SOL-05, SOL-12, SOL-13]
revisado: 1.43.0
---
La ficha de una solicitud cambia un poco según la pestaña: en las dos pendientes se puede trabajar con ella, y en Tramitado solo se consulta.

## Pnte. Tramitación y Pnte. Validación

:::esquema Ficha de una solicitud pendiente
| #07 · Solicitud Nº 07 · Pendiente de tramitación · Lucía Prado Ferrer (1) x4 | !Borrar (2) |
| Comprobación con las notas (3) x2 | Solicitud en PDF (4) x3 |
| Asignaturas matriculadas (5) x2 | ~Visor del PDF x3 |
| Notas del Administrador (6) x2 | ~ x3 |
| !Imprimir PDF (7) | ~ x2 | !Pedir documentación (8) | !Aprobar y tramitar (8) |
1. **Cabecera**: nº de orden, estado, nombre, curso y especialidad. Aquí salen también las etiquetas «Ampliación de matrícula» y «REPETIDOR».
2. **Borrar**: elimina la solicitud de la nube ([SOL-14](#SOL-14)).
3. **Comprobación con las notas del curso anterior**: solo aparece si hay notas cargadas ([SOL-06](#SOL-06)).
4. **Solicitud en PDF** con sus herramientas: añadir documento, quitar hojas, enviar al alumno ([SOL-12](#SOL-12)).
5. **Asignaturas matriculadas**, agrupadas por estado (Matriculada, Pendiente, Convalidada…). Aquí se corrigen ([SOL-05](#SOL-05)).
6. **Notas del Administrador**: texto libre de hasta 500 caracteres. Es el texto que sale en el correo al pedir documentación o al tramitar.
7. **Imprimir PDF** ({{Ctrl}}+{{P}}): abre la barra de impresión rápida ([SOL-13](#SOL-13)).
8. **Botones de estado**: cambian según la pestaña ([SOL-01](#SOL-01)).
:::

## Tramitado

En Tramitado la ficha es de **solo consulta**. Muestra los datos en bloques plegables:

- Datos Personales
- Datos de Matrícula
- Asignaturas
- Forma de Pago
- Solicitud en PDF

El botón **«Contraer todo / Expandir todo»** abre o cierra todos los bloques a la vez. Si la solicitud tenía observaciones, salen en un recuadro amarillo. Abajo solo queda «Imprimir PDF».

:::aviso nota ¿Y para cambiar algo ya tramitado?
Se hace en **Local**, que es la copia de trabajo de las matrículas ([LOC-03](#LOC-03)).
:::

## Ver el PDF en grande

Pulsa {{Ctrl}}+{{→}} para que el PDF ocupe toda la ficha.

- Con {{↑}} y {{↓}} pasas a la solicitud anterior o siguiente sin cerrarlo.
- {{Esc}} o {{Ctrl}}+{{←}} lo devuelven a su sitio.
