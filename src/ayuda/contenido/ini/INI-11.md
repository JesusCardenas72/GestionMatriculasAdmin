---
id: INI-11
titulo: Las actualizaciones automáticas
zona: INI
tipo: concepto
efectos: [equipo]
quiero: [actualizacion, "version nueva", "buscando actualizaciones", "reiniciar ahora", "no se ha podido comprobar", "actualizar"]
relacionados: [INI-02, INI-04]
revisado: 1.41.0
---
La aplicación instalada **se actualiza sola**. No hay que descargar nada a mano.

## Qué verás

| Mensaje | Qué pasa |
|---|---|
| «Buscando actualizaciones…» | Al abrir, mira si hay una versión nueva. Dura un momento |
| «Descargando la versión X… N %» | Hay una nueva y se está bajando |
| «Instalando la versión X. La aplicación se reiniciará sola.» | Se instala y vuelve a abrirse |
| «Entrar sin esperar (se instalará al cerrar la aplicación)» | Botón para no esperar: la nueva versión se pone al cerrar |
| «No se ha podido comprobar si hay una versión nueva. Puedes entrar igualmente.» | No hay conexión con el servidor de versiones. Funciona igual |
| «Reiniciar ahora» | Ya estabas dentro y se ha descargado una versión: reinicia cuando te venga bien |

También vuelve a mirar cada 4 horas mientras está abierta.

:::aviso nota
La versión **portable** no se actualiza sola. Y en el centro, la red puede bloquear la comprobación: entonces sale el aviso de «No se ha podido comprobar» y basta con entrar.
:::

:::aviso consejo
Tus datos no se tocan al actualizar: viven en la carpeta del usuario, no en la de la aplicación.
:::
