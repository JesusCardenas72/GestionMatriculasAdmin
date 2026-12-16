---
id: HOR-04
titulo: Crear alumnos fantasma (a mano o desde Excel/CSV)
zona: HOR
tipo: procedimiento
efectos: [equipo]
donde: "Horarios › 1 · Preparar › Alumnado fantasma"
quiero: [crear alumnos fantasma, "importar fantasmas", "plazas anonimas", "excel de fantasmas", "rango de fechas del selector"]
relacionados: [HOR-03, HOR-08, HOR-05]
revisado: 1.41.0
---
## Opción A: a mano (plazas anónimas «PDTE. N»)

:::pasos
1. Elige el **curso** (EE1–EE4 o EP1–EP6).
2. Elige la **especialidad**.
3. Indica el **número de alumnos** previstos.
4. Pulsa **«Crear alumnos fantasma»**.
   Se generan «PDTE. 1 — Canto EP1», «PDTE. 2 — Canto EP1»…
:::

## Opción B: importar desde Excel o CSV

Pulsa **«Importar desde Excel o CSV»**. La primera fila del archivo debe tener estas 4 columnas:

| Apellidos | Nombre | Grado/Curso | Especialidad |
|---|---|---|---|
| Pérez Ejemplo | Ana | EP4 | Piano |
| Gómez Muestra | Luis | EE2 | Violín |

Se crean con el sufijo **_Temp** para distinguirlos: «Pérez Ejemplo_Temp, Ana_Temp».

## Cuándo se ve el selector en Local

En **«Sustitución por alumnado real»** fijas el rango «Mostrar selector desde … hasta». Solo dentro de esas fechas aparece en Local el desplegable para vincular ([HOR-08](#HOR-08)). Puedes cambiarlas cuando quieras.

:::problema
**Síntoma:** al importar, «la especialidad X no está en el catálogo».

**Por qué:** el nombre es distinto al del catálogo.

**Qué hacer:** corrige la celda con el nombre exacto de la especialidad.
:::
