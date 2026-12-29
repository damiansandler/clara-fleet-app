# 3. Clickable mockup

### A prototype of the first version, before any code
Asks whether a visual prototype is worth the effort, and sets a limit: the app doesn't start yet.

**Prompts:**
> vale la pena hacer un prototipo visual antes que empieces a construir? o es el mism oesfuerzo?

> […] aun no arranques a construir nada

This is the brief to build it from the PRD, the design guide and the case data. I approved its five screens first: sign-in, the driver's request, the answer, the Admin's list and one fill-up in detail. Prepared with Claude.

**Build brief:** (excerpt)

````text
[…] una página privada (artifact) con cinco pantallas y clicks entre ellas. Es solo el boceto. […]

Fuentes:
- PRD: la copia más nueva […].
- Diseño: […] Componentes propios […].
- Datos: […] No inventar cifras de Serra Alta; si un ejemplo necesita un dato que no existe, marcarlo como ejemplo.

[…]

La página tiene que decir que es un boceto con casos preparados: no calcula, no sube archivos y no guarda nada.
````

With the mockup done, this one compares it with what the PRD has for V1.

**Prompt:**
> y que mas falta de lo que iria en V1 en el boceot?

**What changed:** two screens of V1 were missing, changing a card's limit and loading other data. They were added to the mockup.
**Why it mattered:** almost every screen change was made on the mockup, without touching the app's code.

### Who can authorize a rejected fill-up?
Follows the flow as a driver at the station would, and finds a missing step.

**Prompts:**
> pero si se le bloqueo, deberia autorizar el Admin? o solo deberia las que quedan en Revision?

> y el flujo seria, […] llama por telefono al Admin y le pide que la autorice?

> pero en el boceto no dice: "Pedir autorizacion"

**What happened:** the mockup only told the driver to talk to the manager.
**What changed:** the driver can ask for authorization in the app. The Admin can authorize three kinds of rejection, such as a fill-up over the card's limit. The other four need the problem fixed first.

### Do these statuses say what really happened?
Questions the names on the screen, one by one.

**Prompts:**
> Que significa el estado: "Habria aprobado"?

> Bloqueda deberia ser rechazada no?

> el pago fue autorizado pero el vehiculo retirado que signifca eso? esta bien?

**What happened:** the list mixed the state of each fill-up with what this app would have decided. A new row of filters made it worse. Another screen showed "Payment authorized" with a green tick next to a retired vehicle.
**What changed:** one state per fill-up and one row of filters. A fill-up is rejected, and only a card or a station is blocked. Next to the problem, the screen says that it was paid anyway.

### Where does the company set its own rules?
Asks where the rules are set, and whether they apply to one fleet or to all of them.

**Prompts:**
> donde se configuran las reglas de que se puede autorizar, que se puede rechazar?

> Las reglas del a flota, se aplican por flota? a todas? como pensanste eso?

**What happened:** the mockup rejected fill-ups with rules that no screen showed.
**What changed:** "Rules" became its own section, by fleet. An Admin can change a value and apply it to other fleets.

### Would this screen make sense with other data?
Two of nine points I raised after going through the Dashboard.

**Prompt:** (excerpt)
> 4. Que tengo para resolver se centra todo en "Cargas" no en "Vehiculos" ni otra cosa. Tiene sentido eso? […]
>
> […]
>
> 6. El problema del "Tanque de Joiville" si suben datos que no tienen esos problemas, apareceria ese card? esta medio raro no?

**Why it mattered:** the screen had been designed around the sample data, and the app has to work with other fleets.
**What changed:** the tanks only appear if the data includes them. The Dashboard was left with two groups: what needs attention, and how spending is going.
