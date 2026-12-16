---
id: INI-02
titulo: Instalar la aplicación en un equipo nuevo
zona: INI
tipo: procedimiento
efectos: [equipo]
quiero: [instalar, "equipo nuevo", "instalador", "portable", "descargar la aplicacion", "ordenador nuevo"]
relacionados: [INI-03, INI-11, INI-04]
revisado: 1.41.0
---
La aplicación se instala **sin permisos de administrador de Windows**: cualquier usuario puede hacerlo en su propia cuenta.

:::pasos
1. Pide al responsable de la aplicación el enlace del instalador (`GestionMatriculas-Instalador.exe`).
   El nombre es siempre el mismo, así que el enlace no cambia de una versión a otra.
2. Ábrelo. Se instala solo, sin preguntas, y crea su acceso directo.
3. La primera vez te pedirá conectar con Power Automate ([INI-03](#INI-03)).
4. Después ya puedes entrar ([INI-04](#INI-04)).
:::

## Bueno saberlo

- Una vez instalada, **se actualiza sola** al arrancar ([INI-11](#INI-11)).
- Existe también una versión **portable** (un `.exe` que no se instala) como reserva. Esa no se actualiza sola.
- Las dos guardan los datos en la **misma carpeta** del usuario, así que puedes pasar de una a otra sin perder nada.

:::aviso equipo
Lo que se guarda solo en este equipo (horarios, profesorado, informes guardados…) **no** pasa al equipo nuevo por instalar la aplicación. Para llevarlo, usa la copia de seguridad del engranaje: «Guardar copia de seguridad» en el equipo viejo y «Abrir copia de seguridad» en el nuevo.
:::
