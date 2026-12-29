# 1. Understanding the data

### See the data before drawing conclusions
Asks for a dashboard that shows how the files connect and the raw tables first, and the charts after.

**Prompt:**
> me gustaria hacer un artifact/dashboard para poder entender la data que se presenta y poder analizarla. Se me ocurren estas secciones:
> * Entender los archivos que se presentan y como estan conectados
> * Ver la data cruda facilmente, las tablas y sus valores
> * Poder ver en uno o mas dashboards charts con informacion, como un tablero de KPIs, indicadores, metricas, etc
> * Poder hacer consultas en lenguaje natural sobre los datos
>
> […]

**Why it mattered:** with the raw tables at hand, any number could be checked against the files.

### Who pays each cost, and who earns the revenue?
Asks what each term means, where each number comes from, and whether it belongs to Clara or to the fleet.

**Prompt:**
> Neceisto una seccion con mini glosario de definiciones y conceptos, para entender el contexto y negocio: por ejemplo:
> * Contratados: que significa
> * Activos: que significa
> * Contribucion por flota: que es? revenue por flota? cual es la fuente de revenue? fee que cobra Clara por uso? pagos procesados de las tarjetas?
> * Minutos manuales por vehiculo activo: que es esto?
> * Que es el costo por vehiculo? como se calcula? de donde sale? esto le cuesta a Clara o a la flota?
> * El operador? Quien seria? de Clara o de la flota?
> * Precio pagado vs acordado? esto es lo que acordo la empresa de la flota con la estacion de servicio?
>
> […]

**Why it mattered:** the files don't say who pays or who earns. That question led to the next one.

### Is this finding mixing Clara's money with the fleet's?
A finding said that some fleets lost money. These four prompts question how it was calculated, in the order I wrote them.

**Prompts:**
> Este insight no lo entiendo, no entiendo si es el ingreso de Clara y el costo de Clara, o es el ingreso de la flota y el costo de la flota. Explicame esto como lo estas clacualndo y si no estas mezclando costo de la flota con ingreso de clara

> en ningun lugar define que es payment_revenue, data_provider_cost, manual_minutes ni manual_cost?

> […] me refiero a este insight. Esta bien presentado? Esta bien calculado? no estamos mezclando ganancias de Clara con costos de la flota?

> ok podes poner el hallazgo, con distintos escenarios, y poner como la advertencia que no está claro?

**What happened:** the first answer said that nothing was mixed. The math was right, but it assumed that Clara earned the revenue and paid the costs, and no file says so.
**What I decided:** to show the finding as scenarios, depending on who pays, with a warning at the top.

### Whose rule was broken, the company's or ours?
A finding said the system had approved 22 fill-ups that should have been blocked. Asks how that was worked out, and whether the system or the setup was to blame.

**Prompt:**
> esto como se analizo? se sabe si es un error del sistema de clara? o que la politica no estaba bien configurada? por que se da esta casuistica que el sistema aprueba cargas que tenian motivo de bloqueo?

**What happened:** only 7 broke a rule written by the company. The other 15 were checks proposed in the analysis, and the files don't say why the system approved them.
**What changed:** the two groups were separated. That difference became a rule of the product: reject only for something the company already set up.

### Findings and opportunities, without forcing them
Two limits: a plan before any findings are added, and an opportunity only where the data supports one.

**Prompts:**
> Podrias agregar una seccion de Hallazgos o Insights? como descubrimientos que haz hecho a partir de la data? Tiene sentido? Antes de hacerlo decime que pensas y que implementarias

> te voy a pedir algo, para cada hallazgo/insight, cuando lo amerite, no fuerzes nada por favor, agrega como una Oportunidad para el producto. Puede ser para: Administrador de flota, Conductor, Finanzas de la empresa, Equipo interno de Clara. […]

**Result:** four of the six findings got an opportunity. The other two didn't, and the dashboard says why.
