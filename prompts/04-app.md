# 4. Building the app

The app was built from the [PRD](https://clara-fleet.up.railway.app/case/prd/) and the mockup, following the [plan by versions](../docs/04_PRD_MVP_Clara_Fleet.md#6-plan-por-versiones). These are the prompts that set how.

### Does it work with data nobody has seen?
Asks for a way to load other fleets without touching the code.

**Prompts:**
> Este prototipo admite subir la data de las flotas no? y que si me pasan otra data, se pueda subir tmb?

> la idea seria tener un boton de upload y ahi subis los datos

**Why it mattered:** an app that only works with the sample would prove very little.
**What changed:** no fleet, date or fill-up is written into the code. It is tested with a second set of data, with results worked out by hand.

### Is a database too much for this scope?
Says where the app will be hosted, and asks whether a database is needed or goes beyond the scope.

**Prompt:**
> yo voy a querer hostear esto en un railway, preciamos armar una base de datos tmb? o no hace falta y es demasiado para el scope?

**What I decided:** no database. The data stays in the browser. The cost is that two people can't see the same data on two devices, and a real product would need a server.

### An agent framework, or none?
Compares three frameworks and my own. Then asks for the pros and cons of using none.

**Prompts:**
> preciamos usar algun agentic software development frameowork como: https://github.com/addyosmani/agent-skills, https://github.com/obra/superpowers, https://github.com/mattpocock/skills o el mio propio: https://github.com/damiansandler/agentic-software-factory? o seria demasiado? […]

> y no usar nada? y usarte solo a ti? que pro y cons tiene para esto?

**What happened:** the first recommendation was my own framework. The second question changed it, because the PRD already defined what to build.
**What I decided:** only Claude, with a short `CLAUDE.md`. The first rule in it is that the PRD is in charge.

### Where are the product decisions written down?
Asks for the repo to explain the decisions, and not only hold the code.

**Prompt:**
> a mi me gustaria que el repo diga tmb las product decisions de cada cosa que armamos, eso vos lo tenes registrado?

**Result:** [Appendix A of the PRD](../docs/04_PRD_MVP_Clara_Fleet.md#apéndice-a-decisiones-de-producto) shows each decision, the other option there was, and the reason.

### What testing found
Each version was ready only when its results matched the control numbers in the PRD: 322 fill-ups, 27 to review, 7 waiting, 286 ready and 2 cancelled.

| What failed | What changed |
|---|---|
| Two fill-ups with a repeated invoice showed as "Waiting" | The repeated invoice is checked before the missing document |
| A driver saw stations from two cities | First the cities where that card was already used, then the rest of the fleet's |
| Confirming a repeated invoice for a different amount left a difference nobody asked about | The app asks a second question about that difference |
| "Ask again" deleted every answer of the fill-up | It deletes only that answer and what depended on it |
| A number typed in Spanish changed value when read in English: 123.456 became 123,456 | When the language changes, the app rewrites the number so it keeps its value |
