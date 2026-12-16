---
id: INI-03
titulo: Primer arranque, conectar con Power Automate
zona: INI
tipo: procedimiento
efectos: [equipo, soloAdmin]
donde: "Engranaje › Conexión a Power Automate"
quiero: [conectar, "conexion a power automate", "api key", "direcciones de los flows", "configuracion", "probar conexion", "importar configuracion"]
relacionados: [INI-02, INI-04, INI-12]
revisado: 1.41.0
---
La aplicación habla con la nube a través de unos **flujos de Power Automate**. Cada flujo tiene una dirección (empieza por `https://`) y todos comparten una **clave de acceso** (API key). Sin ellas, la aplicación no puede leer ni guardar nada en la nube.

La primera vez que se abre en un equipo, la aplicación pide estos datos antes de dejarte entrar.

## La forma fácil: importar la configuración

:::pasos
1. En un equipo que ya funcione, abre el engranaje › **Conexión a Power Automate** y exporta la configuración a un archivo.
2. Lleva ese archivo al equipo nuevo (por ejemplo, por Teams o con un pendrive).
3. En la pantalla de conexión del equipo nuevo, impórtalo.
   Se rellenan todas las direcciones y la clave.
4. Pulsa **«Probar»** para comprobar que la clave es correcta, y guarda.
:::

:::aviso cuidado Ese archivo es una llave
Quien tenga el archivo de configuración puede entrar en la nube del centro. No lo mandes por correo a nadie de fuera ni lo dejes en una carpeta compartida; bórralo cuando hayas terminado.
:::

## A mano

Rellena cada dirección (AdminListarSolicitudes, AdminObtenerPDF, AdminEnviarEmail…) y la **API key**, que debe tener al menos 20 caracteres. «AdminBorrarCurso» es opcional.

:::problema
**Síntoma:** «Debe empezar por https://» o «URL inválida».

**Por qué:** la dirección está incompleta o tiene espacios.

**Qué hacer:** cópiala entera otra vez desde el equipo que funciona.
:::

:::problema
**Síntoma:** al pulsar «Probar» sale «Clave rechazada (401)».

**Por qué:** la API key no es la que esperan los flujos.

**Qué hacer:** pide la clave correcta al responsable de la aplicación.
:::

La clave se guarda **cifrada** en este equipo.
