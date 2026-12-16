---
id: SOL-04
titulo: Dónde se corrigen los datos personales y de matrícula
zona: SOL
tipo: concepto
efectos: [soloAdmin]
quiero: [corregir datos, "cambiar el dni", "corregir el nombre", "cambiar el correo", "error en los datos", "editar solicitud", "cambiar forma de pago"]
relacionados: [LOC-03, SOL-05, SOL-07, LOC-07]
revisado: 1.43.0
---
En las pestañas de Solicitudes **los datos personales no se editan**: nombre, DNI, correo, domicilio, forma de pago… se ven tal como los escribió la familia en el formulario web.

Lo único que se corrige en la propia solicitud son las **asignaturas** ([SOL-05](#SOL-05)).

## Entonces, ¿cómo corrijo un dato?

:::pasos
1. Si el dato hace falta para decidir (por ejemplo, el curso está mal), pide aclaración a la familia con **«Pedir documentación»** ([SOL-07](#SOL-07)).
2. Si es un error menor (una tilde, el teléfono), tramita la solicitud con normalidad.
3. Abre **Local**, busca al alumno y corrige el campo en su ficha ([LOC-03](#LOC-03)).
   Se guarda al salir del campo y la matrícula queda «Pendiente de subir».
4. Pulsa **⋮ › Subir a la Nube** para que el cambio llegue a todos los equipos ([LOC-07](#LOC-07)).
:::

:::aviso consejo No hace falta esperar a tramitar
Local tiene también las solicitudes pendientes. Puedes corregir allí un dato antes de tramitar, y subirlo.
:::
