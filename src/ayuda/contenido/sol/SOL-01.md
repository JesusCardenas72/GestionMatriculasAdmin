---
id: SOL-01
titulo: El camino de una solicitud, de la web a Local
zona: SOL
tipo: concepto
efectos: [nube]
quiero: [estados, "camino de una solicitud", "pendiente de tramitacion", "pendiente de validacion", tramitado, "donde esta la solicitud", "ciclo de la matricula"]
relacionados: [SOL-07, SOL-08, SOL-09, LOC-01, INI-13]
revisado: 1.43.0
---
Cada solicitud de matrícula pasa por **tres estados**. Cada estado es una pestaña de la cápsula **Matrículas**, y cada paso se da con un botón de la ficha.

:::esquema Los tres estados y los botones que los cambian
| #Formulario web | !Pnte. Tramitación (1) | !Pnte. Validación (2) | !Tramitado (3) |
| ~La familia envía la solicitud | Aprobar y tramitar (4) x2 | Documentación recibida — Tramitar (5) |
| ~ | Pedir documentación (6) x2 | ~ |
1. **Pnte. Tramitación**: aquí entra todo lo que llega del formulario web. Es tu bandeja de entrada.
2. **Pnte. Validación**: solicitudes a las que les falta algo. Ya has escrito a la familia y esperas su respuesta.
3. **Tramitado**: solicitud terminada. A partir de aquí se trabaja con ella en **Local** ([LOC-01](#LOC-01)).
4. Si todo está bien, «Aprobar y tramitar» la lleva directamente a Tramitado ([SOL-08](#SOL-08)).
5. Cuando la familia trae lo que faltaba, este botón la lleva a Tramitado ([SOL-09](#SOL-09)).
6. Si falta un documento o un dato, «Pedir documentación» la pasa a Pnte. Validación y escribe a la familia ([SOL-07](#SOL-07)).
:::

## Qué pasa en cada cambio

- **El estado se guarda en la nube.** Todos los equipos ven la solicitud en su nueva pestaña.
- **Casi siempre sale un correo** a la familia. Antes de enviarlo lo ves en una ventana de vista previa, donde puedes cambiar el texto, el asunto y los destinatarios ([SOL-10](#SOL-10)).
- **No hay vuelta atrás con un botón.** Una solicitud tramitada no vuelve a Pnte. Tramitación. Si te equivocas, los cambios se hacen en Local.

:::aviso nota Las solicitudes también están en Local
Local descarga solo las solicitudes de las **tres** pestañas, no solo las tramitadas. Por eso un alumno puede aparecer en Local aunque su solicitud siga pendiente.
:::

## Las ampliaciones

Una **ampliación de matrícula** que llega del formulario web también entra por Pnte. Tramitación, con la etiqueta morada «Ampliación de matrícula». Antes de tramitarla hay que enlazarla con la matrícula que amplía ([SOL-11](#SOL-11)).
