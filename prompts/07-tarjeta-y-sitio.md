# 7. Card flow and case page

The prompts that started the card flow, and the ones that changed what the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/) and the [case page](https://clara-fleet.up.railway.app/case/) say.

### Draw the card flow of a fill-up
Shares what the case asks for, and asks whether an interactive page would explain it better than a still diagram.

**Prompts:**
> y te pido algo mas, me piden esto:
>
> Add one diagram of the card core: how a fill-up moves through authorization, clearing, settlement and the repayment of the credit line, and what you can and cannot control at each step.
>
> […] vos podrias hacer ese diagrama?

> y no seria mejor un artifact interactivo que se mueva?

**What it was built from:** the data of the case and public sources on how cards work. The page marks as assumed what the data doesn't include: settlement and the company's repayment.

**Result:** the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/). It follows real fill-ups from the data, approved, declined or cancelled. It has a step before authorization, because 7 of the 18 rejections need the driver's request.

### What does this chart have to do with the card flow?
Questions a title that didn't say what the page was, and two charts that seemed unrelated to it.

**Prompt:** (excerpt)
> […] el titulo es raro: "Authorization is the only moment Clara can say no"
>
> El titulo deberia ser lo que es: el flujo de autorizacion de tarjetas para los fill ups de clara fleet no?
>
> Despues cual es la ocnexion de eso con esot de la imagen?
>
> Si es relevante, hace como un enganche, una intro para conectarlo

**What changed:** the title says what the page shows. A short introduction links each chart to a step of the flow: what can be stopped at authorization, and what happens if the credit line runs out before the company pays.

### The problem comes before the detail
Asks to explain the problem and the solution for any company with a fleet, and not through the sample data.

**Prompt:** (excerpt)
> […] no me gusto tanto detalle en la solucion y en el problema. Creo que el problema debe ser mas generico, cual es el problema que la app resuelve para las empresas con flotas y cual es la solucion

**What changed:** the figures and the examples from the sample came out. Two short texts were left, the problem and the solution.
