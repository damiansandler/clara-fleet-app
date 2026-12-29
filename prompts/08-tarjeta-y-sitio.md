# 8. Card flow, website and case page

The prompts for Claude to build the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/), the [website](https://clara-fleet.up.railway.app) that presents the app, and the [case page](https://clara-fleet.up.railway.app/case/).

### An interactive card flow
Asks for the diagram of the case, and whether an interactive one with movement would be better.

**Prompts:**
> y te pido algo mas, me piden esto:
>
> […] vos podrias hacer ese diagrama?

> y no seria mejor un artifact interactivo que se mueva?

**What it was built from:** the data of the case and public sources on how cards work. The page marks as assumed what the data doesn't include: settlement and the company's repayment.

**Result:** worked. You can follow a real fill-up from the data, approved, declined or cancelled.
**What happened:** before drawing, Claude checked the numbers we already had against the data and found a mistake. The charges that arrived twice are 5, not 3: two repeated the same event number.
**What we changed:** we corrected the number. We also added a step before authorization, because 7 of the 18 rejections need the driver's request.

### A page that leads to the app
Asks for a page with the structure of Clara Fleet's, where "See demo" opens our app.

**Prompt:**
> voy a publicar una pagina como esta: https://www.clara.com/fleet y el boton de "See demo" es el que va a ejectuar nuestra app que venimos haciendo
>
> Anda armando una version de esta pagina de clara fleet, en base a lo que hemos aprendido hasta ahora ok?
>
> llega hasta esa imagen que te paso
>
> O sea Overview, con las secciones de features/beneficios, what is Clara FLeet (en vez de mobility), built for mx and brazil, xplore the app...
>
> […]
>
> o sea vamos a publicar un sitio web de clara fleet y luego una app con la demo?

**Result:** worked. Texts and drawings were made from scratch, and the page says it's a prototype and not an official product. What the app doesn't have for Mexico is shown as a next step.

### Every deliverable in one place
Asks for an opinion on a very simple page with every deliverable, the goal, the problem and the solution.

**Prompt:** (excerpt)
> se me ocurrio una cosa, a ver que opinas si es overkill o no, hacer un sitio del entregable bien simple, que tenga todo lo que pidierion:
>
> […]
>
> Y una estructura como:
> Objetivo (la consigna del case)
> El problema
> La solucion

**Result:** worked. At my request, "Try the app" leads to the site first, and not straight to the app.
