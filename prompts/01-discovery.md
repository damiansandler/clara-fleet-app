# 1. Understanding the data

### See the data before drawing conclusions
Asks for a dashboard that shows how the files connect and the raw tables first, and the charts after.

**Prompt:**
> Me gustaría hacer un artifact/dashboard para poder entender la data que se presenta y poder analizarla. Se me ocurren estas secciones:
> * Entender los archivos que se presentan y cómo están conectados
> * Ver la data cruda fácilmente, las tablas y sus valores
> * Poder ver en uno o más dashboards charts con información, como un tablero de KPIs, indicadores, métricas, etc.
> * Poder hacer consultas en lenguaje natural sobre los datos
>
> […]

**Why it mattered:** with the raw tables at hand, any number could be checked against the files.

### Who pays each cost, and who earns the revenue?
Asks what each term means, where each number comes from, and whether it belongs to Clara or to the fleet.

**Prompt:**
> Necesito una sección con mini glosario de definiciones y conceptos, para entender el contexto y negocio, por ejemplo:
> * Contratados: ¿qué significa?
> * Activos: ¿qué significa?
> * Contribución por flota: ¿qué es? ¿Revenue por flota? ¿Cuál es la fuente de revenue? ¿Fee que cobra Clara por uso? ¿Pagos procesados de las tarjetas?
> * Minutos manuales por vehículo activo: ¿qué es esto?
> * ¿Qué es el costo por vehículo? ¿Cómo se calcula? ¿De dónde sale? ¿Esto le cuesta a Clara o a la flota?
> * ¿El operador? ¿Quién sería? ¿De Clara o de la flota?
> * ¿Precio pagado vs. acordado? ¿Esto es lo que acordó la empresa de la flota con la estación de servicio?
>
> […]

**Why it mattered:** the files don't say who pays or who earns, and that led to the next question.

### Is this finding mixing Clara's money with the fleet's?
A finding said that some fleets lost money. These four prompts question how it was calculated, in the order I wrote them.

**Prompts:**
> Este insight no lo entiendo, no entiendo si es el ingreso de Clara y el costo de Clara, o es el ingreso de la flota y el costo de la flota. Explicame esto, cómo lo estás calculando y si no estás mezclando costo de la flota con ingreso de Clara

> ¿En ningún lugar define qué es payment_revenue, data_provider_cost, manual_minutes ni manual_cost?

> […] me refiero a este insight. ¿Está bien presentado? ¿Está bien calculado? ¿No estamos mezclando ganancias de Clara con costos de la flota?

> Ok, ¿podés poner el hallazgo, con distintos escenarios, y poner como la advertencia que no está claro?

**What happened:** the first answer said that nothing was mixed, but it assumed who earned the revenue and who paid the costs, and no file says so.
**What I decided:** to show the finding as scenarios, depending on who pays, with a warning at the top.

### Whose rule was broken, the company's or ours?
A finding said the system had approved 22 fill-ups that should have been blocked. Asks how that was worked out, and whether the system or the setup was to blame.

**Prompt:**
> ¿Esto cómo se analizó? ¿Se sabe si es un error del sistema de Clara? ¿O que la política no estaba bien configurada? ¿Por qué se da esta casuística que el sistema aprueba cargas que tenían motivo de bloqueo?

**What happened:** only 7 broke a rule written by the company, and the other 15 were checks proposed in the analysis.
**What changed:** that difference became a rule of the product: reject only for something the company already set up.

### Findings and opportunities, without forcing them
Two limits: a plan before any findings are added, and an opportunity only where the data supports one.

**Prompts:**
> ¿Podrías agregar una sección de Hallazgos o Insights? ¿Como descubrimientos que has hecho a partir de la data? ¿Tiene sentido? Antes de hacerlo decime qué pensás y qué implementarías

> Te voy a pedir algo, para cada hallazgo/insight, cuando lo amerite, no fuerces nada por favor, agregá como una Oportunidad para el producto. Puede ser para: Administrador de flota, Conductor, Finanzas de la empresa, Equipo interno de Clara. […]

**Result:** four of the six findings got an opportunity, and the dashboard says why the other two didn't.
