# 4. Building the app

The app was built from the [PRD](https://clara-fleet.up.railway.app/case/prd/) and the mockup, following the [plan by versions](../docs/04_PRD_MVP_Clara_Fleet.md#6-plan-por-versiones). First comes the brief for the first version, and then the prompts that set how it had to work.

### Build the first version
Asks to build V1 from the PRD and the mockup: the driver's request, the decision and its reason, the list of fill-ups, the Dashboard, and loading other data. Prepared with Claude from the PRD, the mockup and the product decisions.

**Build brief:** (excerpt)

````text
[…] construir la V1 de Clara Fleet […].

Qué leer […]:
- El PRD más nuevo […]. Define el alcance de la V1, las reglas, los números de control y la tecnología. Lo propuesto se construye así.
- […] el boceto […]. Es la referencia de pantallas y textos. En la V1 va solo lo que no lleva marca V2 o V3.

[…]

- "Subir datos" tiene que leer de verdad otra carpeta con el mismo esquema. No dejes números del caso fijos en el código.
- Guardá los prompts, incluidos los que fallaron, sin inventar ninguno.

[…]

Antes de decir que está lista, comprobá que los resultados coincidan con los números de control del PRD y recorré la app como Admin y como Conductor. […] Decí con claridad lo que no hayas podido probar.
````

**What happened:** the tests compared the results with the control numbers in the PRD. They caught two fill-ups with a repeated invoice shown as "Waiting", and a driver who saw stations from two cities.
**Result:** both were fixed, and the first version gives the same results as the PRD: 322 fill-ups, 27 to review, 7 waiting, 286 ready and 2 cancelled.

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
