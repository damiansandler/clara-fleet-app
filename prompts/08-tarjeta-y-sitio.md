# 8. Card flow, website and case page

The prompts for Claude to build the [card flow](https://clara-fleet.up.railway.app/case/card-diagram/), the [website](https://clara-fleet.up.railway.app) that presents the app, and the [case page](https://clara-fleet.up.railway.app/case/).

### An interactive card flow
Asks for the diagram of the case, and whether an interactive one with movement would be better.

**Prompts:**
> […]

**What it was built from:** the data of the case and public sources on how cards work. The page marks as assumed what the data doesn't include: settlement and the company's repayment.

**Result:** worked. You can follow a real fill-up from the data, approved, declined or cancelled.
**What happened:** before drawing, Claude checked the numbers we already had against the data and found a mistake. The charges that arrived twice are 5, not 3: two repeated the same event number.
**What we changed:** we corrected the number. We also added a step before authorization, because 7 of the 18 rejections need the driver's request.

### A page that leads to the app
Asks for a page with the structure of Clara Fleet's, where "See demo" opens our app.

**Prompt:**
> […]
>
> […]

**Result:** worked. Texts and drawings were made from scratch, and the page says it's a prototype and not an official product. What the app doesn't have for Mexico is shown as a next step.

### Every deliverable in one place
Asks for an opinion on a very simple page with every deliverable, the goal, the problem and the solution.

**Prompt:** (excerpt)
> […]
>
> […]

**Result:** worked. At my request, "Try the app" leads to the site first, and not straight to the app.
