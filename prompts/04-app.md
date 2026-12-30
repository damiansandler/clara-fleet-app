# 4. Building the app

**Input:** the [PRD](https://clara-fleet.up.railway.app/case/prd/) and the approved [mockup](03-boceto.md).
**Output:** the published [app](https://clara-fleet-app.up.railway.app), with results that match the PRD. The 18 fill-ups it declines also appear in the card flow.

The app follows the [plan by versions](https://clara-fleet.up.railway.app/case/prd/#3-plan-por-versiones). First comes the brief for the first version, and then the prompts that set how it had to work. The second version followed the same plan, and added exceptions, closing and three languages. The third started with a new menu, tried on a prototype first.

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
**Result:** both were fixed, and the first version gave the same results as the PRD at that point: 322 fill-ups, 27 to review, 7 waiting, 286 ready and 2 cancelled.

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

### Does the menu follow the people who use it?
The start of V3. Asks how to organize everything the case needs, using Clara's demos and other products as references. The proposal became a clickable prototype, and the second prompt is what I saw when I went through it.

**Prompts:**
> […] estoy entendiendo cuál es la mejor manera de presentar todos los features que nos pide Clara […]
>
> ¿Qué opciones sugerís?
>
> * Evaluá a nivel de UX cómo organizar toda esta info, features y acciones
> * Evaluá también las demos de Clara […]
> * Evaluá competidores que hayas encontrado también, si tenés de referencia

> Me hace un poco de ruido, porque hay secciones ahí que se usan una vez por mes, supongo que las de ERP, contabilidad, reportería, y aparecen primero, y son las que vería alguien de Finanzas […]
>
> Y las que se usan más en el día a día, Vehículos, Conductores, Tarjetas, aparecen abajo
>
> Creo que hay que orientar eso al usuario y al caso de uso […]

**What happened:** of three menus, I chose the one in groups. On the prototype, Accounting and Reports came before the vehicles.
**What changed:** the menu goes from what a fleet manager opens every day to what is used once in a while. Finance has its own group, and Rules comes last. How often each section is used is our assumption, because the data doesn't say.

### What can I do from each status?
Part of my feedback on the same prototype. Asks what action each status leads to, and whether two kinds of waiting belong together.

**Prompt:** (excerpt)
> En Cargas:
>
> * Veo que están "Esperando recibo" algunas, ¿qué acción hago de ahí?
> * Listas para contabilizar, lo mismo, ¿qué acción hago desde ahí?
>
> […]
>
> * No estoy seguro: ¿está OK mezclar esperando cobro con esperando documentos?

**What happened:** the list showed 7 fill-ups as waiting, and only 4 of them needed someone to act.
**What changed:** those 4 wait for documents, and the Admin can ask the driver for the receipt. The other 3 wait for the charge, which arrives on its own. The ready ones lead to Accounting.

### Is downloading the entries the same as posting them?
Claude proposed to mark the fill-ups as done once their entries were downloaded. This questions that, and asks how other products solve it.

**Prompts:**
> Pero descargar no te garantiza que ya se cargó en el sistema

> Fijate Ramp, Brex y Mercury cómo lo resuelven esto

**What changed:** the fill-ups become "Exported", which is all the app can know. There is a history of exports, the same file can be downloaded again, and a fill-up can go back to the list, marked as exported before.
