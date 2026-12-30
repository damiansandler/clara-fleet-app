# 6. Go-to-market presentation

**Input:** for the first version, both [research reports](05-deep-research.md), checked against their sources, and the case data. The published version uses public sources and marked assumptions, without the case data.
**Output:** ten [slides](https://clara-fleet.up.railway.app/case/go-to-market/) on customers, price and the first 90 days.

### Start the presentation with the first research
Asks for the structure and a first draft, based on [Deep Research 1](05-deep-research.md#deep-research-1-why-would-a-customer-switch-and-why-not): the market, the customers and the competitors. My request came first, followed by a brief prepared with ChatGPT.

**Prompt:** (excerpt)
> […] andá pensando el formato, estructura de la PPT, y comenzalo con lo que tengas […]

**From the presentation brief:** (excerpt)
> Uno de los entregables es una propuesta de Go-to-Market de máximo 10 slides que debe responder seis preguntas: […]
>
> Investigación 1 — Clara Fleet: Market & Go-to-Market Discovery
>
> […]
>
> El objetivo fue entender el mercado, los clientes, la competencia y el posicionamiento actual de Clara antes de tomar decisiones estratégicas.
>
> […]
>
> Los principales gaps son: […]
>
> - Pricing y willingness to pay.
> - Unit economics.
> - Rentabilidad del negocio para Clara.
> - ROI cuantificado para el cliente. […]

**Result:** a first draft of ten slides, with the figures still missing marked instead of guessed.

### The research informs my strategy, it doesn't decide it
Two more parts of the brief for the presentation. They set what the research is for, and how to treat each piece of evidence. Prepared with ChatGPT.

**From the presentation brief:** (excerpt)
> No quiero que las investigaciones definan automáticamente mi estrategia ni que generen todavía la presentación final.
>
> Quiero construir una base de conocimiento suficientemente profunda para tomar mis propias decisiones como Product Lead, cuestionar las hipótesis, identificar oportunidades, evaluar trade-offs y desarrollar una propuesta de Go-to-Market que sea:
>
> - Centrada en problemas reales del cliente.
> - Competitivamente diferenciada.
> - Económicamente viable.
> - Comercialmente ejecutable.
> - Adaptada a México y Brasil.
> - Realista en términos de implementación.
> - Medible y defendible ante el equipo de liderazgo de Clara.
>
> […]
>
> La investigación es el input para la toma de decisiones, no un sustituto del criterio estratégico y de negocio […]

**From the presentation brief:** (excerpt)
> Es fundamental distinguir entre:
>
> - Hechos verificables.
> - Evidencia de mercado.
> - Benchmarks.
> - Inferencias.
> - Estimaciones.
> - Hipótesis que requieren validación.
>
> Algunos datos internos de Clara, como el interchange neto, costo real de fondeo, acuerdos comerciales, CAC, pérdidas crediticias y composición de su cartera, podrían no estar disponibles públicamente. En esos casos se utilizarán supuestos explícitos, rangos y análisis de sensibilidad, sin presentarlos como hechos.

**What happened:** checking the sources broke two arguments. The first draft said payment revenue in Mexico could finance 64 days of credit, but credit interchange at gas stations there is 0%. The single invoice, one of Clara's strengths in the first research, didn't set it apart either: a competitor already offers one.
**What changed:** the price became a fixed monthly fee per vehicle, with its assumptions marked. The argument for Mexico became financing the fill-up and closing all the spending in one place. In the current version, Fleet is free for companies that use Clara for all their fleet spending, and the others pay the fee.

### The brief comes first, the template is only a guide
With the second research in, asks for a review of the whole deck. Then limits what to take from a generic ten-slide structure, and turns down two titles.

**Prompts:**
> Revisá nuevamente la PPT que hiciste, revisá el contenido, la estructura, que responda las preguntas planeadas, pero que tenga un hilo conductor ejecutivo, como el de un go to market profesional, ¿ok?

> Acá tengo una estructura, pero solo como guía, tomá lo que sirva, la prioridad es responder lo que la consigna dice, esto es solo una guía, ¿ok? […]

> […] que los títulos sean más ejecutivos: "Qué cobramos, cuánto queda...", "A quién le vendemos primero y a quién después" no son títulos ejecutivos de una presentación de Go to Market

**What changed:** the slides were put in a new order and the titles rewritten, to tell one story and still answer the six questions. Only the one-sentence bet, the risks and the conditions to move forward came from the guide.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> Revisa la presentación como si tuvieras que aprobar este lanzamiento.
>
> 1. Lee solo los títulos. ¿Cuentan la historia completa, del problema a lo que se le pide a Clara?
> 2. Para cada una de las seis preguntas de la consigna, di qué slide la responde y con qué dato.
> 3. Marca cada cifra sin fuente y cada supuesto escrito como si fuera un hecho.
> 4. Elige la afirmación más débil y di qué dato la haría caer.
>
> La prioridad es responder la consigna, en diez slides como máximo. La estructura que te paso es solo una guía, y no inventes los costos internos de Clara.
>
> Primero dame los problemas, del más al menos importante. No reescribas nada hasta que yo elija.
