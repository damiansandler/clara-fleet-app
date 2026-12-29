# 4. Building the app

The app was built from the [PRD](https://clara-fleet.up.railway.app/case/prd/) and the mockup, following the [plan by versions](../docs/04_PRD_MVP_Clara_Fleet.md#6-plan-por-versiones). First comes the brief for the first version, and then the prompts that set how it had to work.

### Build the first version
Sets what to read, the limits, and what to check before calling it ready. Prepared with Claude from the PRD, the mockup and the product decisions.

**Build brief:** (excerpt)

````text
Qué leer […]:
- El PRD más nuevo […]. Define el alcance de la V1, las reglas, los números de control y la tecnología. […]
- […] el boceto […]. Es la referencia de pantallas y textos. En la V1 va solo lo que no lleva marca V2 o V3.
[…]

Límites […]:
[…]
- "Subir datos" tiene que leer de verdad otra carpeta con el mismo esquema. No dejes números del caso fijos en el código.
- Guardá los prompts, incluidos los que fallaron, sin inventar ninguno. […]
- […] No copies código, textos ni ilustraciones de Clara. […]

Antes de decir que está lista, comprobá que los resultados coincidan con los números de control del PRD y recorré la app como Admin y como Conductor. […] Decí con claridad lo que no hayas podido probar.

[…]
- Hay eventos repetidos a propósito: deduplicá por `event_id` y `network_ref`.
[…]
- Números de control: 322 cargas; 27 para revisar, 7 esperando, 286 listas y 2 anuladas; 269 aprobadas, 35 con aviso y 18 rechazadas; gasto en cargas R$ 277.165,74.
````

**Result:** the first version, with the same results as the PRD.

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
