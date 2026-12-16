---
id: LOC-14
titulo: Correo genérico al alumno, con adjuntos y el PDF de la matrícula
zona: LOC
tipo: procedimiento
efectos: [correo, soloAdmin]
donde: "Local › ficha › e-Mail's › Genérico"
quiero: [correo generico, "escribir al alumno", "mandar un correo", "enviar un aviso", "adjuntar archivo", "enviar el pdf de la matricula", "mensaje libre", "e-mail's"]
relacionados: [LOC-15, SOL-10, LOC-16]
revisado: 1.43.0
---
Para cualquier aviso que no encaja en los otros correos. Junto al botón ⋮ de la ficha está **e-Mail's**, con todos los correos al alumno.

:::esquema Menú e-Mail's
| !e-Mail's x2 | ~ x3 |
| Genérico (1) x2 | ~Mensaje libre para cualquier aviso x3 |
| Situación de la matrícula (2) x2 | ~Tramitada o documentación pendiente x3 |
| Horario (3) x2 | ~Su horario de clases x3 |
| Certificado horario (3) x2 | ~Firmado por Secretaría x3 |
| #Envío a varios alumnos x5 |
| Recordatorio 2.º plazo de la tasa (4) x2 | ~A todos los de pago fraccionado x3 |
1. **Genérico**: texto libre y adjuntos. Es el que explica este artículo.
2. **Situación de la matrícula**: vuelve a enviar el correo de tramitada o de documentación pendiente ([LOC-15](#LOC-15)).
3. **Horario** y **Certificado horario**: el horario de clases y su certificado firmado ([LOC-15](#LOC-15)).
4. **Recordatorio 2.º plazo de la tasa**: un correo a cada familia con pago fraccionado ([LOC-16](#LOC-16)).
:::

## Cómo se hace

:::pasos
1. Abre la ficha y pulsa **e-Mail's › Genérico**.
2. Revisa **Enviar a** y escribe el **Asunto**.
3. Cambia el **Título del correo** si quieres. Por defecto es «Comunicación de Secretaría».
4. Escribe el **Mensaje**. Deja una línea en blanco para separar párrafos.
   El saludo («Estimado/a …») y la firma de Secretaría se ponen solos.
5. Marca **«Incluir la ficha con la enseñanza y especialidad»** si quieres que el correo lleve esos datos.
6. En **Adjuntos (opcional)**, marca **«PDF de la matrícula»** o pulsa **«Añadir archivo…»**.
   El PDF de la matrícula lleva ya los documentos añadidos. Si no está en este equipo, pulsa «Traerlo de la nube».
7. Revisa la vista previa y pulsa **«Enviar correo»**.
:::

:::aviso nota Límite de los adjuntos
Entre todos no pueden pasar de **20 MB**.
:::

Si el correo falla, la ventana dice el motivo y el botón pasa a **«Reintentar envío»**.

:::aviso consejo Para varios alumnos a la vez
En Horarios › 3 · Comunicar › Correos cada matrícula tiene también su botón e-Mail's, con los mismos filtros que Local.
:::
