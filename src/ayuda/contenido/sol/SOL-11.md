---
id: SOL-11
titulo: Llega una ampliación del formulario web — enlazarla
zona: SOL
tipo: procedimiento
efectos: [nube, soloAdmin]
donde: "Pnte. Tramitación › ficha de la ampliación › «Sin enlazar · Enlazar con su matrícula»"
quiero: [enlazar ampliacion, "ampliacion de matricula", "sin enlazar", "matricula original", "n,1", "numero de orden de la ampliacion", "seguir sin enlazar"]
relacionados: [LOC-10, LOC-12, FAQ-05, FAQ-06, SOL-08]
revisado: 1.43.0
---
Cuando un alumno amplía su matrícula a otro curso, la familia rellena el formulario web en modo ampliación ([LOC-10](#LOC-10)). Esa solicitud llega a **Pnte. Tramitación** con la etiqueta morada **«Ampliación de matrícula»**.

Para que la aplicación sepa qué matrícula amplía, hay que **enlazarlas**.

## Cómo se hace

:::pasos
1. Abre la ficha de la ampliación. Junto al estado verás el botón **«Sin enlazar · Enlazar con su matrícula»**.
2. Púlsalo. La ventana busca matrículas de este curso escolar con el **mismo DNI y la misma especialidad**.
3. Comprueba la propuesta o, si hay varias, elige la correcta.
   La que tiene activada la espera en Local sale marcada como «Esperaba ampliación a…».
4. Pulsa **«Enlazar»**.
:::

## Qué cambia al enlazar

- La ampliación toma el **nº de orden de la original** y se muestra como **«N,1»** (por ejemplo, «07,1»).
- La original queda marcada como **«Matrícula ampliada»**.
- En las listas, las dos salen juntas en un **bloque morado**: arriba la ampliación y debajo la original.
- Si la original estaba «en espera» en Local, la espera termina sola ([LOC-12](#LOC-12)).

Todo esto se guarda en la nube.

## Si tramitas sin haberla enlazado

Al pulsar «Aprobar y tramitar» se abre esta misma ventana. Tienes dos opciones:

- **«Enlazar y tramitar»**: enlaza y sigue con el correo de tramitado.
- **«Seguir sin enlazar»**: tramita sin enlazar. Podrás enlazarla más tarde desde Local.

:::aviso cuidado Si ninguna matrícula estaba en espera
La ventana avisa: «Ninguna de estas matrículas tiene activada la ampliación en Local». Comprueba que la ampliación está autorizada antes de enlazarla.
:::

:::problema
**Síntoma:** la ventana dice que no hay ninguna matrícula con el mismo DNI y especialidad.

**Por qué:** la familia escribió otro DNI u otra especialidad, o la original es de otro curso escolar.

**Qué hacer:** revisa los datos de las dos. Si la ampliación llegó como matrícula normal, mira [FAQ-05](#FAQ-05).
:::
