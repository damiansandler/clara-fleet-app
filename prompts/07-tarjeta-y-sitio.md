# 7. Card flow and case page

The prompts that changed what the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/) and the [case page](https://clara-fleet.up.railway.app/case/) say.

### Does this page explain the card flow?
Questions a title that didn't say what the page was, and two charts that seemed unrelated to it.

**Prompt:** (excerpt)
> […] el título es raro: "Authorization is the only moment Clara can say no"
>
> El título debería ser lo que es: el flujo de autorización de tarjetas para los fill ups de Clara Fleet, ¿no?
>
> Después, ¿cuál es la conexión de eso con esto de la imagen?
>
> Si es relevante, hacé como un enganche, una intro para conectarlo

**What changed:** the title says what the page shows, and a short introduction linked each chart to a step of the flow.
**Result:** the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/), built from a research note on how card payments work, the data of the case and public sources.

### What is proven, and what is assumed?
A review of the card flow, run once it was already published. It sets the sources and five criteria, and asks for the findings before any change. Prepared with Claude.

**Review brief:**
> Revisa el flujo de la tarjeta como si fueras alguien de Clara que lo ve por primera vez y tiene un minuto. Usa tres fuentes: la consigna, los datos del caso y las reglas del PRD.
>
> 1. Cada paso, desde la autorización hasta el repago, tiene que decir qué se decide, quién lo decide y con qué dato.
> 2. Separa lo que se puede frenar al autorizar de lo que solo se puede detectar después, como una factura que no coincide.
> 3. Marca qué está probado con los datos y qué es supuesto. Si algo no se puede probar, no lo presentes como un hecho.
> 4. Usa cargas reales: una aprobada, una rechazada y una anulada.
> 5. Saca lo que no ayude a entender el flujo.
>
> Antes de cambiar nada, dime qué falta, qué sobra y qué está mal.

**What happened:** it found three errors: the flow said that Clara sets the card limits, when the company does; it showed a paid fill-up as declined; and it counted 5 repeated charges instead of 3.
**What changed:** I approved the fixes, and each step now says who decides and with what data, with what can be stopped at authorization next to what is only detected later.

### The problem comes before the detail
Asks to explain the problem and the solution for any company with a fleet, and not through the sample data.

**Prompt:** (excerpt)
> […] no me gustó tanto detalle en la solución y en el problema. Creo que el problema debe ser más genérico, cuál es el problema que la app resuelve para las empresas con flotas y cuál es la solución

**What changed:** the figures and the examples from the sample came out, and two short texts were left.
