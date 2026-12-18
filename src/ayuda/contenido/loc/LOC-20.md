---
id: LOC-20
titulo: Pago de la tasa para becarios rechazados
zona: LOC
tipo: procedimiento
efectos: [correo, soloAdmin]
donde: "Local › ficha › e-Mail's › Pago tasas de becarios rechazados"
quiero: [beca denegada, "beca no admitida", "beca rechazada", "becarios rechazados", "pagar la tasa", "modelo 046", "familia numerosa general", "matricula de honor", "cuanto tiene que pagar"]
relacionados: [LOC-14, LOC-16]
revisado: 1.47.0
---
Cuando a un alumno que pidió beca **no se la admiten**, este correo le dice cuánto tiene que pagar de tasa, le da el enlace al **Modelo 046** y le explica cómo rellenarlo.

La cantidad la calcula la app con la misma calculadora del formulario web: curso, repetición, asignaturas pendientes y convalidadas de su matrícula.

:::pasos
1. Abre la ficha del alumno y pulsa **e-Mail's › Pago tasas de becarios rechazados**.
2. Revisa **Enviar a** y el **Asunto**.
3. En **Reducción de la tasa**, marca la que tenga: **Familia numerosa general** (50 %), **Matrícula de honor** (−58 €), las dos, o **Ninguna** (importe completo).
   Si no marcas nada, el correo lleva un **cuadro con todas las posibilidades** y su cantidad.
4. Comprueba la casilla **Primer año en el centro**: suma la apertura de expediente. Viene marcada en 1.º de Elemental y de Profesional.
5. Cambia el **Plazo de pago** si hace falta y, si quieres, escribe un **Texto añadido**.
6. Mira la vista previa y pulsa **«Enviar correo»**.
:::

:::aviso cuidado Familia numerosa general
Siempre que aparece la familia numerosa general (marcada o en el cuadro), el correo avisa de que debe enviar, **además del justificante de pago**, la documentación que lo acredita (tarjeta o título, resolución…). Sin ella no tiene derecho a la reducción.
:::

:::aviso consejo Exención total
Las demás reducciones (familia numerosa especial, discapacidad…) son exención total: no se paga nada. Si la matrícula tiene guardada una de ellas, la ventana te avisa. En el cuadro, el correo también lo explica.
:::
