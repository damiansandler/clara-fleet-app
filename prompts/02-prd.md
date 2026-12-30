# 2. Defining the product

**Input:** the data analysis, [my conclusions](https://clara-fleet.up.railway.app/case/discovery/), the brief and an MVP proposed by another agent.
**Output:** the [PRD](https://clara-fleet.up.railway.app/case/prd/), with rules, control numbers and a plan by versions.

### Turn the discovery into a PRD
Asks for a recommendation from those four sources. The full proposal followed.

**Prompt:**
> En base a todo lo que vos has analizado, en base a esas conclusiones, en base a la consigna de Clara (lo que me pidieron) y en base a esta propuesta de MVP que me sugirió otro agente, ¿qué me sugerís vos? […]

**What happened:** Claude raised the open questions and I settled them one at a time, such as who the main user is and what gets rejected.
**Result:** the [PRD](https://clara-fleet.up.railway.app/case/prd/), with a summary of the case at the start and the findings in an appendix.

### Two roles, or three?
Proposes Admin and Driver, and asks whether Finance needs its own role.

**Prompt:**
> Me parece que debemos tener 2 Roles de usuarios: Admin, que es el Gerente de la Flota, y Conductor. Lo que me queda duda es si no deberíamos tener un Rol: Finanzas también

**Decision:** two roles to start, with a section for the Admin called "Closing". A read-only accountant role was planned for V3 and is still pending.

### Does the PRD cover everything the case asks for?
The PRD had been presented as complete. Asks to check it against the brief. The mockup waited until this was solved.

**Prompt:**
> ¿Chequeaste que el PRD cubra todo lo que pide la consigna de Clara?

**What happened:** compared line by line, only three of the nine points in the brief were fully covered.
**What changed:** six changes went into the PRD before any screen was made.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> Compara el PRD con la consigna, punto por punto. No me digas si está completo: muéstrame dónde está cada cosa.
>
> Para cada punto de la consigna:
> - qué pide;
> - en qué sección del PRD se resuelve;
> - si está cubierto, cubierto en parte o falta.
>
> Marca "en parte" todo lo que el PRD menciona sin decir qué ve o qué hace el usuario. No agregues funciones que la consigna no pide. Si algo conviene dejarlo afuera, dilo con el motivo.
>
> Antes de editar, dame la tabla y los cambios que propones, del más al menos importante. Yo decido cuáles entran.

### Is a fill-up ready if we don't know which vehicle it was?
I brought in a review of the PRD by another agent, and used it as a second opinion. It separates two questions, "do the documents match?" and "do we know the vehicle?", and asks to recalculate a number.

**Feedback I brought in:** (excerpt, written by another agent)
> Una carga puede tener importes coincidentes y aun así quedar pendiente de imputación. Definí dos estados independientes:
> - Estado documental: ¿el cargo neto, el recibo y la factura coinciden?
> - Estado de imputación: ¿hay evidencia suficiente para asignar el gasto al vehículo correcto?
>
> Revisá la cifra de 292 cargas listas para contabilizar con este criterio. Hasta recalcularla, marcala como pendiente de verificación.

**What happened:** the PRD counted 6 fill-ups as ready when the vehicle was in doubt.
**What changed:** each fill-up has two labels, papers and vehicle, and the ready ones went from 292 to 286.

### What goes in the first version, and what waits?
Asks for a first version and a plan to build on it. Then questions where the proposed features came from, and whether the rules should come earlier.

**Prompts:**
> Actualizá el PRD, sumá el recorrido, también proponé una primera versión […], ¿se te ocurre un plan incremental?

> Esas funciones que sumarías, ¿de dónde las sacaste?

> ¿Podríamos sumar todas las reglas en V2? ¿O no tiene sentido?

**What happened:** the features came from Clara's public demos, and stayed because each one helped with a point the brief does ask for.
**What changed:** editing the rules moved up from V4 to V2, and the accountant role and the export of fill-ups moved to V3 to make room.

### Is this PRD for a person or for an AI agent?
Says what is wrong with the PRD, compares two versions with one, and proposes a structure.

**Prompt:** (excerpt)
> Es un montón, tiene muchas secciones, demasiado detallado, como el historial de cambios, el recorrido de las pantallas, entregas de la consigna. Es un PRD para un agente de AI creo, pero no para un humano. Estaba pensando en hacer dos versiones, una más amigable reducida y otra más larga, pero tal vez para no manejar dos versiones, podemos tener una sola, y todo lo relevante primero, y en Apéndice todo lo que sobra

**Why it mattered:** the long version was useful to build from, but hard for a person to read.
**What I decided:** a single PRD, with the main sections first and the detail in appendices.
