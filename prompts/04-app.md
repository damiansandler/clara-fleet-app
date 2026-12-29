# 4. Building the app

**Input:** the [PRD](https://clara-fleet.up.railway.app/case/prd/) and the approved [mockup](03-boceto.md).
**Output:** the published [app](https://clara-fleet-app.up.railway.app), with results that match the PRD. The 18 fill-ups it declines also appear in the presentation and in the card flow.

The app follows the [plan by versions](https://clara-fleet.up.railway.app/case/prd/#6-plan-por-versiones). First comes the brief for the first version, and then the prompts that set how it had to work. The second version followed the same plan, and added exceptions, closing and three languages.

### Build the first version
Asks to build V1 from the PRD and the mockup: the driver's request, the decision and its reason, the list of fill-ups, the Dashboard, and loading other data. Prepared with Claude from the PRD, the mockup and the product decisions.

**Build brief:** (excerpt)

````text
[…] construir la V1 de Clara Fleet […]

En la V1 va solo lo que no lleva marca V2 o V3.

[…]

- "Subir datos" tiene que leer de verdad otra carpeta con el mismo esquema. No dejes números del caso fijos en el código.

[…]

Antes de decir que está lista, comprobá que los resultados coincidan con los números de control del PRD y recorré la app como Admin y como Conductor.

[…]

Decí con claridad lo que no hayas podido probar.
````

**What happened:** the tests caught two fill-ups with a repeated invoice shown as "Waiting", and a driver who saw stations from two cities.
**Result:** both were fixed, and the first version gives the same results as the PRD: 322 fill-ups, 27 to review, 7 waiting, 286 ready and 2 cancelled.

### Does it work with data nobody has seen?
Asks for a way to load other fleets without touching the code. I asked for it while defining the PRD, and it became a line in the brief above.

**Prompts:**
> Este prototipo admite subir la data de las flotas, ¿no? ¿Y que si me pasan otra data, se pueda subir también?

> La idea sería tener un botón de upload y ahí subís los datos

**Why it mattered:** an app that only works with the sample would prove very little.
**What changed:** no fleet, date or fill-up is written into the code, and it is tested with a second set of data.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> La app tiene que abrir datos de flotas que no conocemos, con los mismos archivos y columnas que los del caso. Quiero cargarlos con un botón, sin tocar el código.
>
> - Ningún nombre de flota, fecha ni total del ejemplo puede estar escrito en el código.
> - Si falta un archivo o una columna, la app dice cuál es y conserva los datos que ya tenía.
> - Si algo no se puede calcular, lo dice. No muestra un cero ni un número viejo.
>
> Compruébalo con un segundo juego de datos inventado, con otras flotas, fechas y reglas. Calcula a mano los resultados esperados antes de correr la app, y muéstrame los dos.

### Is a database too much for this scope?
Says where the app will be hosted, and asks whether a database is needed or goes beyond the scope.

**Prompt:**
> Yo voy a querer hostear esto en un Railway, ¿precisamos armar una base de datos también? ¿O no hace falta y es demasiado para el scope?

**What I decided:** no database, knowing that two people can't see the same data on two devices and that a real product would need a server.
