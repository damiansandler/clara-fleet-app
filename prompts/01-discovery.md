# 1. Understanding the data

### A dashboard to explore the files
Asks for a dashboard to see how the files connect, browse the raw data, view charts and ask questions in plain language.

**Prompt:**
> me gustaria hacer un artifact/dashboard para poder entender la data que se presenta y poder analizarla. Se me ocurren estas secciones:
> * Entender los archivos que se presentan y como estan conectados
> * Ver la data cruda facilmente, las tablas y sus valores
> * Poder ver en uno o mas dashboards charts con informacion, como un tablero de KPIs, indicadores, metricas, etc
> * Poder hacer consultas en lenguaje natural sobre los datos
>
> Que te parece? Algo más para mejorar?

**Result:** worked in part.
**What happened:** the dashboard came out without the cards, because the upload of `credentials.csv` was stopped by its file name.
**What we changed:** the same data was saved under another name, with explicit permission. The original files weren't touched.

### Findings, asking before building
Asks whether a findings section makes sense, and for a plan before building it.

**Prompt:**
> Podrias agregar una seccion de Hallazgos o Insights? como descubrimientos que haz hecho a partir de la data? Tiene sentido? Antes de hacerlo decime que pensas y que implementarias

**Result:** worked. Claude proposed six findings and kept what the data shows apart from hypotheses. Only then was it built.

### A glossary to understand the business
Asks what each term means and who pays or earns each amount.

**Prompt:**
> Neceisto una seccion con mini glosario de definiciones y conceptos, para entender el contexto y negocio: por ejemplo:
> * Contratados: que significa
> * Activos: que significa
> * Contribucion por flota: que es? revenue por flota? cual es la fuente de revenue? fee que cobra Clara por uso? pagos procesados de las tarjetas?
> * Minutos manuales por vehiculo activo: que es esto?
> * Que es el costo por vehiculo? como se calcula? de donde sale? esto le cuesta a Clara o a la flota?
> * El operador? Quien seria? de Clara o de la flota?
> * Precio pagado vs acordado? esto es lo que acordo la empresa de la flota con la estacion de servicio?

**Result:** worked. It raised the doubts behind the next prompt.

### A finding that mixed revenue and costs
Asks whether a finding was mixing Clara's revenue with the fleet's costs.

**Prompt:**
> no me refiero a eso, me refiero a este insight. Esta bien presentado? Esta bien calculado? no estamos mezclando ganancias de Clara con costos de la flota?

**Result:** failed at first.
**What happened:** the finding subtracted costs from a revenue and concluded that someone was losing money. The math was right, but no file says who earns that revenue or who pays those costs. Claude defended the finding at first, and only admitted the problem after comparing it with another agent's analysis.
**What we changed:** the conclusion became three scenarios, depending on who pays, with a warning at the top. The prompt that asked for it:
> ok podes poner el hallazgo, con distintos escenarios, y poner como la advertencia que no está claro?

### Who said it should be blocked?
Asks why the system approved fill-ups that had a reason to be blocked.

**Prompt:**
> esto como se analizo? se sabe si es un error del sistema de clara? o que la politica no estaba bien configurada? por que se da esta casuistica que el sistema aprueba cargas que tenian motivo de bloqueo?

**Result:** failed at first.
**What happened:** the finding put together 22 fill-ups "with a reason to block". Only 7 broke a rule written by the company. The other 15 were checks of our own.
**What we changed:** we separated them. That difference became a rule of the product: reject only for something the company already set up.

### Opportunities, without forcing them
Asks to add a product opportunity to each finding, only where there is one.

**Prompt:**
> te voy a pedir algo, para cada hallazgo/insight, cuando lo amerite, no fuerzes nada por favor, agrega como una Oportunidad para el producto. Puede ser para: Administrador de flota, Conductor, Finanzas de la empresa, Equipo interno de Clara.

**Result:** worked. Four of the six findings got an opportunity. The other two didn't, and the dashboard says why.
