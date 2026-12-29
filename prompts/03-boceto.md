# 3. Clickable mockup

**Input:** the [PRD](https://clara-fleet.up.railway.app/case/prd/), the design guide and the case data.
**Output:** an approved [mockup](https://clara-fleet.up.railway.app/case/mockup/), and changes that went back into the PRD, such as exceptions and a Rules section.

### A prototype of the first version, before any code
Asks whether a visual prototype is worth the effort before building. The app didn't start until the mockup was approved.

**Prompt:**
> ¿Vale la pena hacer un prototipo visual antes que empieces a construir? ¿O es el mismo esfuerzo?

This is the brief to build it from the PRD, the design guide and the case data. I approved its five screens first: sign-in, the driver's request, the answer, the Admin's list and one fill-up in detail. Prepared with Claude.

**Build brief:** (excerpt)

````text
[…] una página privada (artifact) con cinco pantallas y clicks entre ellas. Es solo el boceto.

[…]

No inventar cifras de Serra Alta; si un ejemplo necesita un dato que no existe, marcarlo como ejemplo.

[…]

La página tiene que decir que es un boceto con casos preparados: no calcula, no sube archivos y no guarda nada.
````

With the mockup done, this one compares it with what the PRD has for V1.

**Prompt:**
> ¿Y qué más falta de lo que iría en V1 en el boceto?

**What changed:** two screens of V1 were missing, changing a card's limit and loading other data, and they were added to the mockup.
**Why it mattered:** the states, the rules and the exceptions below were settled on the mockup, before coding them.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> Haz un prototipo navegable de la primera versión del PRD, para decidir el diseño antes de escribir código.
>
> Muestra un solo recorrido: el conductor pide una carga, recibe la respuesta con su motivo, y el gerente la encuentra y entiende qué pasó.
>
> - Usa datos reales del caso. Si falta uno, márcalo como ejemplo.
> - No calcules ni guardes nada, y dilo en la pantalla.
> - No agregues pantallas que el PRD no pide.
>
> Está listo cuando pueda recorrer una carga aprobada y una rechazada sin que me expliques nada. Al final, dime qué parte de la primera versión no se ve en el prototipo y qué dudas del PRD aparecieron al armarlo.

### Who can authorize a rejected fill-up?
Follows the flow as a driver at the station would, and finds a missing step.

**Prompts:**
> Pero si se le bloqueó, ¿debería autorizar el Admin? ¿O solo debería las que quedan en Revisión?

> Y el flujo sería, ¿[…] llama por teléfono al Admin y le pide que la autorice?

**What happened:** the mockup only told the driver to talk to the manager.
**What changed:** the driver can ask for authorization in the app, and the Admin can authorize three kinds of rejection, such as a fill-up over the card's limit.

### Do these statuses say what really happened?
Asks for one more filter, then what the statuses are for. Also questions two names that didn't match what had happened.

**Prompts:**
> ¿No falta entonces un filtro de "Aprobadas"?

> No entiendo lo de los estados […]. ¿Cuál es el objetivo de todo esto?

> Bloqueada debería ser rechazada, ¿no?

> El pago fue autorizado pero el vehículo retirado, ¿qué significa eso? ¿Está bien?

**What happened:** the list mixed each fill-up's state with what this app would have decided, and a second row of filters made it worse.
**What changed:** each fill-up has one state, only a card or a station is "blocked", and next to a problem the screen says that it was paid anyway.

### Where does the company set its own rules?
Asks where the rules are set, and whether they apply to one fleet or to all of them.

**Prompts:**
> ¿Dónde se configuran las reglas de qué se puede autorizar, qué se puede rechazar?

> Las reglas de la flota, ¿se aplican por flota? ¿A todas? ¿Cómo pensaste eso?

**What happened:** the mockup rejected fill-ups with rules that no screen showed.
**What changed:** "Rules" became its own section, where an Admin can change a fleet's rule and apply it to other fleets.

### Would this screen make sense with other data?
Two of nine points I raised after going through the Dashboard.

**Prompt:** (excerpt)
> 4. "Qué tengo para resolver" se centra todo en "Cargas", no en "Vehículos" ni otra cosa. ¿Tiene sentido eso? […]
>
> […]
>
> 6. El problema del "Tanque de Joinville", si suben datos que no tienen esos problemas, ¿aparecería ese card? Está medio raro, ¿no?

**Why it mattered:** the screen had been designed around the sample data, and the app has to work with other fleets.
**What changed:** the list stays about fill-ups, because that is where money goes out. The tanks only appear if the data includes them.
