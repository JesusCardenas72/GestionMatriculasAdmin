---
id: SOL-07
titulo: Pedir documentación a la familia
zona: SOL
tipo: procedimiento
efectos: [nube, correo, soloAdmin]
donde: "Pnte. Tramitación › ficha › «Pedir documentación»"
quiero: [pedir documentacion, "falta documentacion", "falta un documento", "pedir aclaracion", "pendiente de validacion", "escribir a la familia", "cambiar estado sin enviar email"]
relacionados: [SOL-09, SOL-10, SOL-01, SOL-06]
revisado: 1.43.0
---
Úsalo cuando a una solicitud le falta algo: un justificante, el pago de la tasa, una aclaración. La solicitud pasa a **Pnte. Validación** y la familia recibe un correo diciendo qué falta.

## Cómo se hace

:::pasos
1. En la ficha (pestaña Pnte. Tramitación), escribe en **Notas del Administrador** qué falta.
   Es opcional: también puedes escribirlo en la ventana siguiente.
2. Pulsa **«Pedir documentación»** (botón amarillo, abajo a la derecha).
3. En la ventana «Vista previa del email», revisa **Enviar a**, el **Asunto** y la **Documentación requerida**.
   A la derecha ves el correo tal como lo recibirá la familia.
4. Si quieres, adjunta un archivo con **«Adjuntar…»** (por ejemplo, un impreso que deben rellenar).
5. Pulsa **«Confirmar y enviar email»**.
:::

Al terminar, la solicitud desaparece de Pnte. Tramitación y aparece en **Pnte. Validación**, con el texto de lo que falta en sus Notas del Administrador.

## Sin enviar correo

Si ya has hablado con la familia por otra vía, pulsa **«Cambiar estado sin enviar email»**. La solicitud pasa igualmente a Pnte. Validación, con el texto guardado, pero no sale ningún correo.

:::aviso nota Hace falta escribir algo
El campo «Documentación requerida» no puede quedar vacío: es lo que la familia necesita saber.
:::

## Y después

Cuando la familia traiga lo que faltaba, búscala en **Pnte. Validación** y sigue con [SOL-09](#SOL-09).

:::aviso cuidado Si la comprobación de notas está activa
Con cambios de asignaturas sin guardar, el botón está desactivado: el motivo de la corrección tiene que ir en el correo. Pulsa antes «Guardar cambios» ([SOL-05](#SOL-05)).
:::
