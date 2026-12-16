---
id: SOL-10
titulo: La ventana del correo al cambiar de estado
zona: SOL
tipo: referencia
efectos: [correo]
quiero: [vista previa del email, "cambiar el asunto", "enviar a otro correo", "varios correos", "el correo no ha salido", "reintentar envio", destinatarios, adjuntar]
relacionados: [SOL-07, SOL-08, FAQ-04, LOC-14]
revisado: 1.43.0
---
Al pedir documentación o tramitar se abre la ventana **«Vista previa del email»**. A la izquierda se prepara el correo y a la derecha se ve cómo lo recibirá la familia.

:::esquema Vista previa del email
| #Vista previa del email · Revisa y edita el mensaje y elige a quién enviarlo x4 |
| Enviar a (1) x2 | Vista previa del correo (6) x3 |
| Asunto del correo (2) x2 | ~ x3 |
| Observaciones / Documentación requerida (3) x2 | ~ x3 |
| Documento adjunto (4) x2 | ~ x3 |
| ~Cancelar | ~ x2 | !Confirmar y enviar email (5) x2 |
1. **Enviar a**: la casilla «Correo de la matrícula» usa el correo del formulario. En «Otros correos (opcional)» puedes añadir más, separados por coma. Cada dirección recibe su propio correo.
2. **Asunto**: se puede cambiar. Al final se añade solo « (Secretaría)». No puede quedar vacío.
3. **El texto para la familia**, de hasta 500 caracteres. Empieza con lo que haya en las Notas del Administrador.
4. **Documento adjunto**: un archivo opcional con «Adjuntar…».
5. **Confirmar**: primero cambia el estado en la nube y después envía el correo.
6. **Vista previa**: se actualiza mientras escribes.
:::

## Si el correo falla

El estado y el correo van **por separado**. Si el estado se guarda pero el correo no sale, la ventana lo dice en rojo: «El estado ya se ha guardado, pero el correo no ha salido», con el motivo.

:::pasos
1. Lee el motivo. Lo más habitual es una dirección mal escrita o un fallo de conexión.
2. Corrige la dirección si hace falta.
3. Pulsa **«Reintentar envío del correo»**. Solo se envía el correo: el estado ya está cambiado.
:::

:::aviso nota Direcciones mal escritas
Si una dirección no parece un correo, la ventana la señala en rojo y no deja enviar hasta corregirla.
:::
