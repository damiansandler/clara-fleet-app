# 6. Go-to-market presentation

The prompts for the market research are in [00b-deep-research.md](00b-deep-research.md). These are the ones for Claude, to build the [presentation](https://clara-fleet.up.railway.app/case/go-to-market/).

### Start with what we had
Asks for a structure and a first draft in Clara's style, and says the research should inform my decisions, not make them. The original goes on with an outline of both researches.

**Prompt:** (excerpt)
> no esta todo el discovery terminado pero hay bastante
>
> anda pensando el formato, estructura de la ppt, y comenzalo con lo que tengas, usando el branding de clara por supuesto
>
> […]
>
> No quiero que las investigaciones definan automáticamente mi estrategia ni que generen todavía la presentación final.
>
> Quiero construir una base de conocimiento suficientemente profunda para tomar mis propias decisiones como Product Lead, cuestionar las hipótesis, identificar oportunidades, evaluar trade-offs y desarrollar una propuesta de Go-to-Market […]

**Result:** worked as a first draft, with ten slides and the gaps marked in yellow.
**What happened:** when we checked the sources, one argument fell apart. A single invoice didn't set Clara apart in Mexico, because a competitor already offers it.
**What we changed:** the argument became financing the fill-up and closing all the spending in one place.

### Finish it with the second research
Asks to finish the presentation with the second research, answer everything, and leave a list of decisions for me to review.

**Prompts:**
> te paso mientras tanto la 2da investigacion para la ppt de go to market asi la terminas?

> responde vos todo, y luego dejame las decisiones que deberia revisar

**Result:** failed on one number of the first draft.
**What happened:** Claude had calculated that, in Mexico, payment revenue was enough to finance 64 days. It relied on revenue that doesn't exist there: the central bank publishes a 0% credit interchange for gas stations.
**What we changed:** the pricing slide was redone with a fixed fee per vehicle. Assumptions are marked, and Claude left a list of decisions to review, in order of importance.

### Make it tell a story
Asks for a review of content and structure, with the thread of a professional go-to-market. Then shares a generic ten-slide structure, only as a guide.

**Prompts:**
> revisa nuevamente la ppt que hiciste, revisa el contenido, la estructura, que responda las preguntas planeadas, pero que tenga un hilo conductor ejecutivo, como el de un go to market profesional ok?

> aca tengo una estructura, pero solo como guia, toma lo que sirva, la prioridad es responder lo que la consigna dice, esto es solo una guia, ok?

**Result:** worked. The story can be followed by reading only the titles.
**What happened:** from the guide we took the one-sentence bet, the risks and the conditions to move forward. We left out the budget, because we would have had to make it up.

### A cover with too much text
Asks for a clean cover, more natural writing, the Brazil slides in Spanish and more executive titles.

**Prompt:**
> la presentacion de Clara, necesito que la caratula no tenga tanta info, las presentaciones no usan la caratula para poner un monton de texto
>
> necesito que uses /humanize-writing:humanize-writing para ver si tenes que humanizar algun texto
>
> necesito que las slides de de Brasil sean en español
>
> tmb que los titulos sean mas ejecutivos: "Que cobramos, cuanto queda..", "A quien le vendemos primero y a quien despues" no son titulos ejecutivos de una presentacion de Go to Market

**Result:** failed on the cover and the titles of the previous version.
**What happened:** the cover summed up the whole proposal, and the titles repeated the questions of the case.
**What we changed:** the cover has the title, the name and the date. Each title now states the conclusion of its slide.

### From PDF to web page
Asks how much work it would be to show the slides online and still download the same PDF, since the content would keep changing.

**Prompt:** (excerpt)
> Cual es el esfuerzo de que la PPT de Go to market, sea una pagina como el flujo de la tarjeta, que se vea bien que son 10 slides, como si uno viera que es un PDF, pero que sea online, y que tenga un boton de exportar a PDF y al exportarse se vea tal cual es el PDF que tenemos ahora?
>
> […]
>
> No hagas nada, solo deciem el esfuerzo, y tene en cuenta que tengo que iterar mas esa PPT.

**Result:** worked. The page and the PDF come from the same source, so one change updates both.
