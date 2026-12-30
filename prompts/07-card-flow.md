# 7. Card flow

**Input:** a research note on card payments, the case data and the PRD's rules, not the presentation.
**Output:** the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/), showing what Clara can control at each step.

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

**What happened:** it found two errors: the flow said that Clara sets the card limits, when the company does, and it showed a paid fill-up as declined. It also mixed two kinds of repeated charges in one count.
**What changed:** I approved the fixes, and each step now says who decides and with what data, with what can be stopped at authorization next to what is only detected later.

### Do all the deliverables say the same?
The same data fed the PRD, the app, the first version of the presentation and the card flow, and one count had been made in two ways.

**Proposed, not used:** written afterwards with Claude. It is a check I would build into the process from the start.

> Compara las cifras del PRD, la app, la presentación y el flujo de la tarjeta.
>
> Haz una tabla con cada cifra que aparece en más de un entregable: qué mide, de qué archivo sale, qué período cubre y qué valor tiene en cada uno.
>
> Cuando no coincidan, di si es un error o si se está contando distinto. No corrijas nada: propón una sola definición para usar en todos, y yo la apruebo.
