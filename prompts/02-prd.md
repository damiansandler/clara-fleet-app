# 2. Defining the product

### Narrow down another agent's proposal
Asks for a recommendation based on the analysis, the brief and an MVP proposed by another agent. The full proposal followed.

**Prompt:**
> En base a todo lo que vos has analizado, en base a esas conclusiones, en base a la consigna de Clara (lo que me pidieron) y en base a esta propuesta de MVP que me sugirio otro agente, que me sugeris vos?

**Result:** worked. The focus stayed, following one fill-up from start to finish, with a smaller scope.
**What we changed:** one question took the internal panel for Clara out of scope:
> espera, un panel para Clara se escapa del scope?

### Build the PRD one answer at a time
Asks to write the PRD as I answer the open questions.

**Prompt:**
> Te voy respondiendo para ir armando un PRD en md ok?

**Result:** worked. Each point was marked as decided or proposed, so that Claude's ideas weren't mistaken for decisions.

### Two roles
Proposes two roles, Admin and Driver, and asks whether Finance needs its own.

**Prompt:**
> me parece que debemos tener 2 Roles de usuarios: Admin que es el Gerente de la Flota y Conductor. Lo que me queda duda es si no deberiamos tener un Rol: Finanzas tmb?

**Result:** worked. Admin and Driver stayed. Finance became a section for the Admin, to be built later.

### Check the PRD against the brief
Asks whether the PRD covers everything the case asks for.

**Prompt:**
> chequeaste que el PRD cubra todo lo que pide la consigna de Clara?

**Result:** failed. The previous work had gaps.
**What happened:** the PRD had been called complete. Compared line by line, only three of the nine points in the brief were fully covered.
**What we changed:** we added six changes.

### Change the data without touching the code
Asks to upload fleet data with a button, including data we hadn't seen.

**Prompts:**
> Este prototipo admite subir la data de las flotas no? y que si me pasan otra data, se pueda subir tmb?

> la idea seria tener un boton de upload y ahi subis los datos

**Result:** worked. This is why no fleet, date or fill-up is written into the code.

### What to work with
Asks for the pros and cons of using only Claude, with no framework.

**Prompt:**
> y no usar nada? y usarte solo a ti? que pro y cons tiene para esto?

**Result:** it changed the recommendation.
**What happened:** Claude had suggested an agent framework. Asked about using none, it found that better for this case.
**What we changed:** only Claude, with a short `CLAUDE.md`.

### A second opinion on the PRD
Feedback from another agent: keep "do the documents match?" apart from "do we know which vehicle it was?", and check the count of 292 ready fill-ups.

**Prompt:** (excerpt)
> Una carga puede tener importes coincidentes y aun así quedar pendiente de imputación. Definí dos estados independientes:
> - Estado documental: ¿el cargo neto, el recibo y la factura coinciden?
> - Estado de imputación: ¿hay evidencia suficiente para asignar el gasto al vehículo correcto?
>
> Revisá la cifra de 292 cargas listas para contabilizar con este criterio. Hasta recalcularla, marcala como pendiente de verificación.

**Result:** it found two mistakes in the PRD.
**What happened:** the PRD counted 6 fill-ups as ready when the vehicle was in doubt. It also didn't separate a request saved without signal from a payment the network had already decided.
**What we changed:** each fill-up now has two labels, papers and vehicle, and the ready ones went from 292 to 286. Before accepting it, I asked for a clearer explanation:
> neceisto que me expliques cada punto porque no entendi bien

### A plan by versions
Asks for a first version to release that day, and a plan to add more each day.

**Prompt:**
> actualiza el PRD, suma el recorrido, tmb propone una primera version para que salga hoy, y luego mañana voy sumando mas cosas, se te ocurre un plan incremental?

**Result:** worked. The first version is small but complete: upload data, request a fill-up and understand the decision.

### A PRD that was too long
Says the PRD reads as if it were written for an AI agent, and asks for a single version with the essentials first and the rest in appendices.

**Prompt:** (excerpt)
> es un monton, tiene muchas secciones demasiado detallado, como el historial de cambios, el recorrido de las pantallas, entregas de la consigna. Es un PRD para un agente de AI creo pero no para un humano. Estaba pensando en hacer dos versiones una mas amigable reducida y otra mas larga, pero tal vez para no mabejar dos versiones, podemos tener una sola, y todo lo relevante primero, y en Apendice todo lo que sobra

**Result:** failed. The long version had to be rewritten.
**What happened:** it was useful to build from, but nobody was going to read all of it.
**What we changed:** seven sections to read, and the detail in appendices. The product decisions, which were in another file, became the first one. Later we added a summary of the case and a table showing where each point is solved.
