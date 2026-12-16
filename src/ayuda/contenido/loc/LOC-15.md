---
id: LOC-15
titulo: Correos de situación, horario y certificado de horario
zona: LOC
tipo: procedimiento
efectos: [correo, nube, soloAdmin]
donde: "Local › ficha › e-Mail's"
quiero: [situacion de la matricula, "correo de situacion", "reenviar correo de tramitado", "enviar horario", "certificado de horario", "certificado horario", "justificante de horario", "firma del secretario"]
relacionados: [LOC-14, SOL-10, LOC-16]
revisado: 1.43.0
---
## Situación de la matrícula

Vuelve a enviar a la familia el correo de su estado: el de **tramitada** o el de **documentación pendiente**, según el estado que tenga en la nube.

:::pasos
1. Pulsa **e-Mail's › Situación de la matrícula**.
2. Se abre la misma ventana que al tramitar o pedir documentación ([SOL-10](#SOL-10)). Revisa destinatarios, asunto y texto.
3. Pulsa **«Confirmar y enviar email»**.
:::

:::aviso nube Guarda el texto en la nube
Primero se guarda el estado con el texto de observaciones en la nube y después sale el correo. Si la matrícula tiene cambios sin subir, súbelos antes ([LOC-07](#LOC-07)).
:::

No está disponible si la matrícula aún no tiene estado en la nube.

## Horario

Envía al alumno su horario de clases. Abre la ventana de envío de Horarios con ese alumno ya elegido. Si el alumno no tiene horario cargado, la tabla saldrá vacía.

## Certificado horario

Prepara un certificado de horario firmado por Secretaría.

:::pasos
1. Pulsa **e-Mail's › Certificado horario**.
2. Revisa el **nombre** y el **DNI** del alumno.
3. En **Firma**, elige Secretario o Secretaria y escribe el nombre.
   «Guardar como secretario por defecto» hace que salga solo la próxima vez.
4. Revisa la vista previa y pulsa **«Imprimir»** o **«Guardar PDF»**.
:::

El certificado también se puede abrir en Solo Lectura.
