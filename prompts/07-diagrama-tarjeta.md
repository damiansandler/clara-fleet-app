# 7. Card flow

The prompts for Claude to build the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/).

### Make it interactive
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

### A background that was hard to read, and an odd title
Asks for lighter tones, a title that says what the page is, and an intro that connects the charts with the flow. It came with two screenshots.

**Prompt:**
> me parece que en flujo de tarjeta el fondo azul tan oscuro lo hace dificil de leer, capaz algo mas en estos tonos? No se que opinas?
>
> y lo otro el titulo es raro: "Authorization is the only moment Clara can say no"
>
> El titulo deberia ser lo que es: el flujo de autorizacion de tarjetas para los fill ups de clara fleet no?
>
> Despues cual es la ocnexion de eso con esot de la imagen?
>
> Si es relevante, hace como un enganche, una intro para conectarlo

**Result:** failed on three things in the first version.
**What happened:** the background was tiring, the title was a conclusion that didn't say what you were looking at, and two charts appeared below without explaining why.
**What we changed:** a light background and a title that describes the page. It doesn't say only "authorization", because the flow has more steps. An intro connects the charts with the flow, and each one carries the name of its step.
