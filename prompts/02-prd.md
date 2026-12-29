# 2. Defining the product

### Is a panel for Clara out of scope?
The first proposal for the product included an internal panel for Clara. This prompt questions it.

**Prompt:**
> espera, un panel para Clara se escapa del scope?

**Why it mattered:** the case asks for an app that the company with the fleet would choose. A panel for Clara would have taken effort away from the nine points in the brief.
**Decision:** it stayed out of the product.

### Two roles, or three?
Proposes Admin and Driver, and asks whether Finance needs its own role.

**Prompt:**
> me parece que debemos tener 2 Roles de usuarios: Admin que es el Gerente de la Flota y Conductor. Lo que me queda duda es si no deberiamos tener un Rol: Finanzas tmb?

**Decision:** two roles. What Finance needs became a section for the Admin, called "Closing".

### Does the PRD cover everything the case asks for?
The PRD had been presented as complete. Asks to check it against the brief, and to wait before building.

**Prompts:**
> chequeaste que el PRD cubra todo lo que pide la consigna de Clara?

> espera aun no hagas el prototipo

**What happened:** compared line by line, only three of the nine points in the brief were fully covered.
**What changed:** six changes went into the PRD before any screen was made.

### Is a fill-up ready if we don't know which vehicle it was?
I asked another agent to review the PRD and brought its feedback here. It separates two questions, "do the documents match?" and "do we know the vehicle?", and asks to recalculate a number.

**Prompt:** (excerpt)
> Una carga puede tener importes coincidentes y aun así quedar pendiente de imputación. Definí dos estados independientes:
> - Estado documental: ¿el cargo neto, el recibo y la factura coinciden?
> - Estado de imputación: ¿hay evidencia suficiente para asignar el gasto al vehículo correcto?
>
> Revisá la cifra de 292 cargas listas para contabilizar con este criterio. Hasta recalcularla, marcala como pendiente de verificación.

**What happened:** the PRD counted 6 fill-ups as ready when the vehicle was in doubt.
**What changed:** each fill-up has two labels, papers and vehicle, and the ready ones went from 292 to 286.

### Is this PRD for a person or for an AI agent?
Says what is wrong with the PRD, compares two versions with one, and proposes a structure.

**Prompt:** (excerpt)
> es un monton, tiene muchas secciones demasiado detallado, como el historial de cambios, el recorrido de las pantallas, entregas de la consigna. Es un PRD para un agente de AI creo pero no para un humano. Estaba pensando en hacer dos versiones una mas amigable reducida y otra mas larga, pero tal vez para no mabejar dos versiones, podemos tener una sola, y todo lo relevante primero, y en Apendice todo lo que sobra

**Why it mattered:** the long version was useful to build from, but hard for a person to read.
**What I decided:** a single PRD, with seven sections to read and the detail in appendices.
