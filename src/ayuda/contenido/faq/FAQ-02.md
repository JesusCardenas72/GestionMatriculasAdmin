---
id: FAQ-02
titulo: El PDF sale con la marca «ERROR DESCARGA»
zona: FAQ
tipo: problema
quiero: [error descarga, "marca de agua", "pdf generado localmente", "no se descarga el pdf", "pdf raro", "falta la documentacion en el pdf"]
relacionados: [LOC-08, LOC-09, SOL-12]
revisado: 1.43.0
---
:::problema
**Síntoma:** el PDF de una matrícula tiene, cruzada, la marca **«ERROR DESCARGA — generado localmente»**.

**Por qué:** cuando la aplicación fue a bajar el PDF de la nube, la nube no respondió (corte de red, servidor ocupado…). Para que no te quedes sin nada, la aplicación hizo un **PDF provisional** con los datos de la matrícula. Ese PDF **no lleva** los documentos que tenga el de la nube (justificantes, escaneados…).

**Qué hacer:** vuelve a bajar el PDF bueno.
:::

:::pasos
1. Comprueba que hay conexión: por ejemplo, que las listas de Solicitudes cargan.
2. En Local, abre la ficha de esa matrícula.
3. Si dice «Pendiente de subir», súbela antes (⋮ › Subir a la Nube) para no perder cambios.
4. Pulsa **⋮ › «Descargar de la Nube»** ([LOC-08](#LOC-08)).
5. Abre Gestión Local › «Ver PDF en línea» y comprueba que la marca ha desaparecido.
:::

:::aviso cuidado No trabajes sobre el PDF provisional
No añadas documentos ni quites hojas a un PDF con la marca: lo subirías a la nube en lugar del bueno.
:::
