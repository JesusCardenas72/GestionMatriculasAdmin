---
id: LOC-07
titulo: Subir a la nube — una, todas o «Forzar subida completa»
zona: LOC
tipo: procedimiento
efectos: [nube, soloAdmin]
donde: "Local › ⋮ › Subir a la Nube · abajo de la lista › Subir todo a la nube"
quiero: [subir a la nube, "subir cambios", "subir todo", "forzar subida completa", "pendiente de subir", "guardar en la nube", "que lo vean los demas"]
relacionados: [LOC-01, SOL-15, FAQ-03, LOC-08]
revisado: 1.43.0
---
Los cambios de Local solo los ves tú hasta que los subes. Al subir, la nube queda **igual que Local** ([LOC-01](#LOC-01)).

## Subir una matrícula

:::pasos
1. Abre la ficha que dice **«Pendiente de subir»**.
2. Pulsa **⋮** (abajo a la derecha de la cabecera).
3. Elige **«Subir a la Nube»**.
   Solo está activo si esa matrícula tiene cambios.
4. Comprueba que desaparece «Pendiente de subir» y que los campos cambiados pasan a verde.
:::

## Subir todas las pendientes

:::pasos
1. Abajo de la lista, pulsa **«Subir todo a la nube (N)»**. También está en el menú ⋮.
   N es el número de matrículas con cambios.
2. Confirma en la ventana «Subir todo a la nube».
3. Espera a que termine la barra de progreso.
   Si alguna falla, se indica cuántas y el motivo de la primera.
:::

## Forzar subida completa

Sube **todas** las matrículas de Local, aunque no tengan cambios. Sobrescribe la nube con lo que hay en este equipo, incluidas las correcciones de formato de los apellidos. Puede tardar varios minutos.

:::aviso cuidado Solo si sabes por qué
Úsala, por ejemplo, después de restaurar una copia de seguridad en la que confías. Si otro equipo tiene cambios más nuevos en la nube, los pisarás.
:::

## Avisos al subir

- **«Esta matrícula no tiene ninguna asignatura en Local»**: al subir se borrarían también las de la nube. Cancela si no era tu intención ([LOC-04](#LOC-04)).
- **«Esta matrícula ha sido modificada en la nube»**: otro equipo la cambió. Elige qué versión se queda ([SOL-15](#SOL-15)).

:::aviso nota El PDF va por su cuenta
Lo que haces con «Añadir documento» o «Quitar hojas» se sube **en el momento**. «Subir a la Nube» sube los datos y las asignaturas ([LOC-09](#LOC-09)).
:::
