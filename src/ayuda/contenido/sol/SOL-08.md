---
id: SOL-08
titulo: Aprobar y tramitar una solicitud
zona: SOL
tipo: procedimiento
efectos: [nube, correo, soloAdmin]
donde: "Pnte. Tramitación › ficha › «Aprobar y tramitar»"
quiero: [aprobar, tramitar, "aprobar y tramitar", "dar por buena", "matricula correcta", "terminar solicitud", "pasar a tramitado"]
relacionados: [SOL-09, SOL-10, SOL-06, SOL-11, LOC-01]
revisado: 1.43.0
---
Cuando la solicitud está completa y correcta, se tramita: pasa a **Tramitado** y la familia recibe el correo de confirmación.

## Antes de tramitar

1. Revisa los datos y el PDF ([SOL-03](#SOL-03)).
2. Si hay comprobación de notas, su cabecera debe decir «Todo correcto» ([SOL-06](#SOL-06)).
3. Si has cambiado asignaturas, pulsa «Guardar cambios» ([SOL-05](#SOL-05)).

## Cómo se hace

:::pasos
1. Pulsa **«Aprobar y tramitar»** (botón grande, abajo a la derecha).
2. En la ventana «Vista previa del email», revisa **Enviar a** y el **Asunto**.
3. En **Observaciones** puedes añadir un texto para la familia. Es opcional; empieza con lo que haya en las Notas del Administrador.
4. Si quieres, adjunta un archivo con **«Adjuntar…»**.
5. Pulsa **«Confirmar y enviar email»**.
:::

La solicitud pasa a la pestaña **Tramitado** y, desde ese momento, se trabaja con ella en **Local** ([LOC-01](#LOC-01)).

:::aviso nota Si es una ampliación sin enlazar
Al pulsar el botón se abre primero la ventana para enlazarla con su matrícula original. Puedes elegir **«Enlazar y tramitar»** o **«Seguir sin enlazar»** ([SOL-11](#SOL-11)).
:::

:::problema
**Síntoma:** el botón está gris.

**Por qué:** estás en Solo Lectura, quedan avisos de la comprobación de notas o hay cambios de asignaturas sin guardar. Al pasar el ratón por encima se ve el motivo.

**Qué hacer:** [FAQ-07](#FAQ-07).
:::
