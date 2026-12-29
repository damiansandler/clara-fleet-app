# 1. Understanding the data

**Input:** the same case files.
**Output:** six findings, with scenarios where the data is unclear, and opportunities. This analysis and the one with ChatGPT met in [my conclusions](https://clara-fleet.up.railway.app/case/discovery/), the base for the PRD.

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

### Is this finding mixing Clara's money with the fleet's?
First, what each term means and who pays it. Then, how a finding that some fleets lose money was calculated.

**Prompts:**
> Necesito una sección con mini glosario de definiciones y conceptos, para entender el contexto y negocio, por ejemplo: […]
> * Contribución por flota: ¿qué es? ¿Revenue por flota? ¿Cuál es la fuente de revenue? ¿Fee que cobra Clara por uso? ¿Pagos procesados de las tarjetas? […]
> * ¿Qué es el costo por vehículo? ¿Cómo se calcula? ¿De dónde sale? ¿Esto le cuesta a Clara o a la flota? […]
> * ¿Precio pagado vs. acordado? ¿Esto es lo que acordó la empresa de la flota con la estación de servicio? […]

> Este insight no lo entiendo, no entiendo si es el ingreso de Clara y el costo de Clara, o es el ingreso de la flota y el costo de la flota. Explicame esto, cómo lo estás calculando y si no estás mezclando costo de la flota con ingreso de Clara

> ¿En ningún lugar define qué es payment_revenue, data_provider_cost, manual_minutes ni manual_cost?

> Ok, ¿podés poner el hallazgo, con distintos escenarios, y poner como la advertencia que no está claro?

**What happened:** the first answer defended the finding. Only when I asked again did it accept that no file says who earns the revenue or pays the costs.
**What I decided:** to show the finding as scenarios, depending on who pays, with a warning at the top.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> Antes de usar este hallazgo, comprueba si se sostiene.
>
> La cuenta le resta unos costos a un ingreso por pagos y concluye que algunas flotas pierden plata. No sé si ese ingreso y esos costos son de la misma empresa.
>
> 1. Para cada columna que usa la cuenta, di qué archivo la trae y dónde está definida. Si no está definida, dilo.
> 2. Di quién cobra y quién paga cada monto. Si los archivos no lo dicen, no lo supongas: muestra el resultado en cada caso posible.
> 3. Muestra la fórmula y los valores, para que yo pueda rehacer la cuenta.
>
> Termina con una de estas tres respuestas: se sostiene, se sostiene solo con un supuesto, o hay que sacarlo.

### Whose rule was broken, the company's or ours?
A finding said the system had approved 22 fill-ups that should have been blocked. Asks how that was worked out, and whether the system or the setup was to blame.

**Prompt:**
> ¿Esto cómo se analizó? ¿Se sabe si es un error del sistema de Clara? ¿O que la política no estaba bien configurada? ¿Por qué se da esta casuística que el sistema aprueba cargas que tenían motivo de bloqueo?

**What happened:** only 7 broke a rule written by the company, and the other 15 were checks proposed in the analysis.
**What changed:** that difference became a rule of the product: reject only for something the company already set up. The app declines 18: those 7, and 11 that go against data the company had loaded, such as card limits.

### Which findings deserve an opportunity?
Sets who each opportunity can be for, and a limit: only where the data supports one.

**Prompt:**
> Te voy a pedir algo, para cada hallazgo/insight, cuando lo amerite, no fuerces nada por favor, agregá como una Oportunidad para el producto. Puede ser para: Administrador de flota, Conductor, Finanzas de la empresa, Equipo interno de Clara. […]

**Result:** four of the six findings got an opportunity, and the dashboard says why the other two didn't.
