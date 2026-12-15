# ESTUDIO — Conectar una IA (Copilot) a la app para trabajar con agentes

> Estudio del 15 dic 2026 sobre la **v1.40.0**. No hay nada implementado: es para decidir.
> Punto de partida: el centro trabaja con **Microsoft 365**, la app ya habla con **Dataverse** a través de **flows de Power Automate** con `x-api-key`, **no hay acceso a Azure ni a Entra ID** (registro de aplicaciones), y el cortafuegos **Fortinet** del centro bloquea algunos servicios (GitHub), pero **Power Automate sí pasa**.

## 1. Conclusión

La mejor forma de usar Copilot con esta app **no es meter Copilot dentro de la app de golpe**. Es hacerlo en tres escalones, aprovechando lo que ya funciona (los flows):

1. **Un agente de Copilot Studio en Teams** que responde «¿cómo hago…?» con el contenido del Centro de Ayuda (PLAN-Ayuda.md). No toca la app ni datos de alumnos: riesgo casi nulo y sirve desde el primer día.
2. **Un flow nuevo `AdminAsistenteIA`** (igual que los demás: HTTP + `x-api-key`) que llama a ese agente o a una instrucción de IA. Con él, la app gana un panel **«Asistente»** y botones como **«Redactar con IA»** en el correo genérico. **La IA solo propone; la persona revisa y pulsa.**
3. **Consultas de solo lectura sobre Dataverse** («¿cuántas solicitudes de Piano siguen en Pnte. Validación?») dando al agente herramientas de lectura. **Las acciones que cambian algo (tramitar, subir, borrar, enviar) siguen siendo siempre de la app y de una persona.**

Antes de empezar hay que confirmar **cuatro cosas con quien administra Microsoft 365 del centro y con el Delegado de Protección de Datos** (apartado 6). Sin ellas no se puede prometer nada.

## 2. Qué ofrece hoy Microsoft (dic 2026)

| Pieza | Qué es | Lo que importa aquí |
|---|---|---|
| **Copilot Chat** | El chat de Copilot con cuenta del centro | Sin coste para personal con licencia A1, A3 o A5. Usar agentes dentro de él se cobra por consumo |
| **Copilot Studio** | Donde se crean **agentes**: instrucciones + conocimiento (documentos, SharePoint, Dataverse) + **herramientas** (flows, conectores, servidores MCP) | Se publica en Teams, en Copilot Chat o en una web. Se paga por consumo (**Copilot Credits**) o con un complemento por centro |
| **Acción «Execute Agent and wait»** (conector Microsoft Copilot Studio en Power Automate) | Un flow manda un mensaje a un agente y espera su respuesta | **Es el puente natural con la app**: la app ya llama a flows |
| **«Run a prompt»** (AI Builder, en Power Automate) | Un flow ejecuta una instrucción de IA fija con datos que le pasas | Más simple que un agente para tareas cerradas (redactar, resumir). Desde el 1 nov 2026 consume Copilot Credits (los créditos de AI Builder desaparecen) |
| **Servidor MCP de Dataverse** | Dataverse ofrece sus tablas como herramientas para agentes | Copilot Studio lo añade desde «Tools». Hay que habilitarlo en el entorno de Power Platform. Si lo usa un agente **de fuera** de Copilot Studio (por ejemplo, Claude), se cobra desde el 15 dic 2025 |
| **MCP en Copilot Studio** | Un agente puede usar herramientas de cualquier servidor MCP | Disponible de forma general, pero el servidor tiene que estar **en internet con HTTPS**. Un servidor dentro de la app de escritorio no le sirve |
| **Publicar el agente en una web o app** | Chat del agente dentro de una página, vía Direct Line | Sin autenticación, cualquiera con el identificador del agente puede usarlo. Con autenticación hace falta Entra ID, **que no tenemos** |

## 3. Las cinco maneras posibles, comparadas

| # | Manera | Cambios en la app | Ve datos de alumnos | Pasa Fortinet | Necesita Entra ID | Valoración |
|---|---|---|---|---|---|---|
| A | **Agente en Teams con la ayuda como conocimiento** | Ninguno | No | Sí (Teams) | No | ✅ **Empezar por aquí** |
| B | **Flow `AdminAsistenteIA` → agente o prompt**, llamado desde la app | Panel «Asistente» y botones «… con IA» | Solo lo que la app le mande en cada pregunta | Sí (es un flow) | No | ✅ **Segundo paso** |
| C | **Agente con herramientas de lectura de Dataverse** (MCP de Dataverse o los flows `AdminListar…`) | Ninguno (en Teams) o vía B | Sí, solo lectura | Sí | No (lo configura el administrador del entorno) | 🟡 Tercer paso, tras la consulta de datos |
| D | **Chat del agente incrustado** en una ventana de la app (Direct Line con clave secreta guardada como la API key) | Ventana nueva | Sí | **Sin probar** (`directline.botframework.com`) | No, si se usa clave secreta | 🟠 Solo si B se queda corto |
| E | **La app como servidor MCP** (sus funciones como herramientas) | Grande | Sí | — | — | ❌ Copilot Studio no llega a un servidor que vive en un PC del centro. Solo serviría a programas de escritorio como Claude o VS Code |

**Por qué B y no D:** B reutiliza el mismo camino que ya funciona en el centro (flows con `x-api-key`), no necesita nada nuevo en el cortafuegos y deja que la app controle exactamente qué datos salen en cada pregunta.

## 4. Qué podría hacer el agente (por orden de riesgo)

| Tarea | Dónde | Datos personales | Quién decide |
|---|---|---|---|
| Responder «¿cómo hago…?» con el Centro de Ayuda | Teams y panel «Asistente» | No | — |
| Explicar un aviso o error de la app («¿qué significa ERROR DESCARGA?») | Panel «Asistente» | No | — |
| Redactar un **correo genérico** a una familia a partir de unas notas | `CorreoGenericoModal` → «Redactar con IA» | Nombre y curso | La persona edita y envía |
| Resumir una solicitud y señalar rarezas (complementa la comprobación de notas, no la sustituye) | Ficha de la solicitud | Sí (los de esa solicitud) | La persona tramita |
| Consultas en lenguaje normal sobre lo que hay en Dataverse | Teams o panel | Sí (lectura) | — |
| Preparar listas para Informes o Horarios («los de 2.º EP de Viento sin horario enviado») | Panel | Sí (lectura) | La persona aplica el filtro |
| **Tramitar, subir, borrar, enviar correos** | — | — | **Nunca el agente.** Sigue siendo un botón de la app pulsado por una persona |

## 5. Cómo encajaría en la app (parte técnica)

- **Flow nuevo `AdminAsistenteIA`**: disparador HTTP con comprobación de `x-api-key` (como los demás). Entrada `{ tarea, pregunta, contexto }`; salida `{ texto, fuentes? }`. Dentro: «Execute Agent and wait» (preguntas abiertas) o «Run a prompt» (tareas cerradas como redactar). Se configura su dirección en **Conexión a Power Automate** (`urlAsistenteIA`, opcional), guardada con `safeStorage` como el resto.
- **Plazo de respuesta:** una respuesta HTTP de un flow tiene un límite de tiempo, y un agente puede tardar. Si se pasa, el flow responde «en curso» y la app vuelve a preguntar (mismo patrón asíncrono que convenga probar).
- **Qué datos salen:** cada tarea define en código qué campos manda (`src/ia/tareas.ts`). Nunca DNI, datos de salud ni la clave de ampliación. Test que lo comprueba, como el de la ayuda.
- **Panel «Asistente»:** dentro de la ventana del Centro de Ayuda (`dialog-ayuda`), para no añadir otra ventana. Si no hay `urlAsistenteIA`, no aparece.
- **Botones «… con IA»:** abren una vista previa del texto propuesto; nada se guarda ni se envía sin pulsar el botón de siempre.
- **Solo Lectura:** puede preguntar y consultar; no tiene botones que escriban (como hoy).
- **Peso:** nada de librerías de IA en la app: todo ocurre en Microsoft. La app solo hace una llamada HTTP más.
- **Registro:** el flow guarda en su historial cada llamada (Power Automate ya lo hace). Útil para revisar el uso.

## 6. Lo que hay que confirmar antes de empezar

| # | Pregunta | A quién |
|---|---|---|
| C1 | ¿Está habilitado **Copilot Studio** en el tenant del centro y en el entorno de Power Platform donde viven los flows? ¿Hay **Copilot Credits** o complemento de Copilot Studio? | Administrador de Microsoft 365 / Power Platform |
| C2 | ¿La política de datos (DLP) del entorno permite usar el conector **Microsoft Copilot Studio** y **AI Builder** junto al disparador HTTP? | Administrador de Power Platform |
| C3 | ¿Se puede habilitar el **servidor MCP de Dataverse** para el cliente Copilot Studio? (solo para el escalón 3) | Administrador del entorno |
| C4 | ¿Se autoriza tratar con IA de Microsoft datos de alumnado (muchos menores) para estas tareas? ¿Hace falta actualizar el registro de actividades de tratamiento? | **Delegado de Protección de Datos** y Dirección |

Mientras no se resuelva C4, solo se hace el escalón 1 (sin datos personales).

## 7. Fases propuestas

| Fase | Qué | Requisitos | Cambios en la app |
|---|---|---|---|
| **IA-0 · Comprobaciones** | Resolver C1–C4. Probar desde un equipo del centro un flow con «Run a prompt» | Ninguno | Ninguno |
| **IA-1 · Agente de ayuda en Teams** | Agente en Copilot Studio con los artículos del Centro de Ayuda (los Markdown de `src/ayuda/contenido/` o el `.html` exportado, en una carpeta de Teams) | C1 · Fases 1–3 de PLAN-Ayuda | Ninguno |
| **IA-2 · Asistente en la app** | Flow `AdminAsistenteIA` + panel «Asistente» en el Centro de Ayuda + «Redactar con IA» en el correo genérico | C1, C2, C4 | Versión MENOR |
| **IA-3 · Consultas** | Herramientas de solo lectura (Dataverse) para el agente; respuestas con enlace a la ficha | C3, C4 | Versión MENOR |
| **IA-4 · Acciones con confirmación** (si llega) | El agente **prepara** (filtro, borrador, lista); la app lo muestra y la persona ejecuta | Fase E del plan v3 (datos compartidos en Dataverse) | Versión MENOR |

**Relación con el Centro de Ayuda:** los artículos en Markdown del PLAN-Ayuda son justo lo que necesita el agente como conocimiento. Escribir la ayuda bien es también preparar la IA.

**Relación con el plan v3:** hoy muchas cosas viven **solo en un equipo** (horarios, profesorado, espera de ampliación, 2.º pago…). Un agente en la nube **no las ve**. Si se quiere que también responda sobre eso, primero hace falta la fase E (almacén compartido en Dataverse).

## 8. Riesgos

| Riesgo | Medida |
|---|---|
| La IA se inventa algo (un plazo, una norma) | Responde citando el artículo de ayuda; en correos, siempre revisión humana antes de enviar |
| Salen datos personales de más | Cada tarea manda solo los campos que necesita (lista en código + test); consulta previa al DPD |
| Coste que se dispara | Copilot Credits con tope en el entorno; registro de llamadas del flow |
| Un agente hace algo irreversible | No tiene herramientas que escriban: tramitar, subir, borrar y enviar son solo de la app |
| El agente publicado sin autenticación queda abierto | No se publica en web; solo en Teams (con cuenta del centro) o detrás del flow con `x-api-key` |
| Microsoft cambia nombres y precios a menudo | Revisar la documentación oficial al empezar cada fase |

## 9. Fuentes consultadas (15 dic 2026)

- [MCP disponible de forma general en Copilot Studio](https://www.microsoft.com/en-us/microsoft-copilot/blog/copilot-studio/model-context-protocol-mcp-is-now-generally-available-in-microsoft-copilot-studio) · [Añadir un servidor MCP a un agente](https://learn.microsoft.com/en-us/microsoft-copilot-studio/agent-extend-action-mcp)
- [Llamar a un agente de Copilot Studio desde Power Automate](https://learn.microsoft.com/power-automate/call-copilot-studio-agent) · [Conector Microsoft Copilot Studio](https://learn.microsoft.com/en-us/connectors/microsoftcopilotstudio)
- [Dataverse como servidor MCP](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/data-platform-mcp) · [Dataverse MCP en Copilot Studio](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-mcp-copilot-studio)
- [Publicar un agente en una web](https://learn.microsoft.com/en-us/microsoft-copilot-studio/publication-connect-bot-to-web-channels) · [Seguridad del canal web y Direct Line](https://learn.microsoft.com/microsoft-copilot-studio/configure-web-security)
- [Copilot en educación](https://www.microsoft.com/en-us/education/products/copilot-in-education) · [Complementos de Copilot para educación](https://learn.microsoft.com/en-us/microsoft-365/education/guide/1-addons/addons-copilot)
- [Licencias de AI Builder y Copilot Credits](https://learn.microsoft.com/en-us/ai-builder/administer-licensing) · [Retirada de los créditos de AI Builder](https://mc.merill.net/message/MC1526652)
