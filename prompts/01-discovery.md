# 1. Entender los datos

### Un tablero para explorar los archivos
**Pedido:**
> me gustaria hacer un artifact/dashboard para poder entender la data que se presenta y poder analizarla. Se me ocurren estas secciones:
> * Entender los archivos que se presentan y como estan conectados
> * Ver la data cruda facilmente, las tablas y sus valores
> * Poder ver en uno o mas dashboards charts con informacion, como un tablero de KPIs, indicadores, metricas, etc
> * Poder hacer consultas en lenguaje natural sobre los datos
>
> Que te parece? Algo más para mejorar?

**Resultado:** sirvió en parte.
**Qué pasó:** el tablero salió, pero sin las tarjetas: la subida de `credentials.csv` se frenó por el nombre del archivo.
**Qué cambiamos:** los mismos datos se guardaron con otro nombre, con permiso explícito. Los originales no se tocaron.

### Hallazgos, preguntando antes de hacer
**Pedido:**
> Podrias agregar una seccion de Hallazgos o Insights? como descubrimientos que haz hecho a partir de la data? Tiene sentido? Antes de hacerlo decime que pensas y que implementarias

**Resultado:** sirvió.
**Qué pasó:** propuso seis hallazgos y separar lo que muestran los datos de lo que es hipótesis. Recién después se construyó.

### Un glosario para entender el negocio
**Pedido:**
> Neceisto una seccion con mini glosario de definiciones y conceptos, para entender el contexto y negocio: por ejemplo:
> * Contratados: que significa
> * Activos: que significa
> * Contribucion por flota: que es? revenue por flota? cual es la fuente de revenue? fee que cobra Clara por uso? pagos procesados de las tarjetas?
> * Minutos manuales por vehiculo activo: que es esto?
> * Que es el costo por vehiculo? como se calcula? de donde sale? esto le cuesta a Clara o a la flota?
> * El operador? Quien seria? de Clara o de la flota?
> * Precio pagado vs acordado? esto es lo que acordo la empresa de la flota con la estacion de servicio?

**Resultado:** sirvió. De acá salieron las dudas del punto que sigue.

### El hallazgo que mezclaba ingresos y costos
**Pedido:**
> no me refiero a eso, me refiero a este insight. Esta bien presentado? Esta bien calculado? no estamos mezclando ganancias de Clara con costos de la flota?

**Resultado:** falló la primera versión.
**Qué pasó:** un hallazgo restaba costos a un ingreso y concluía que alguien perdía plata. La cuenta estaba bien, pero ningún archivo dice quién cobra ese ingreso ni quién paga esos costos. Ante la primera pregunta, Claude defendió el hallazgo. Lo reconoció recién con la segunda, después de comparar con el análisis de otro agente.
**Qué cambiamos:** la conclusión pasó a tres escenarios, según quién paga, con la advertencia arriba:
> ok podes poner el hallazgo, con distintos escenarios, y poner como la advertencia que no está claro?

### ¿Quién dijo que había que bloquear?
**Pedido:**
> esto como se analizo? se sabe si es un error del sistema de clara? o que la politica no estaba bien configurada? por que se da esta casuistica que el sistema aprueba cargas que tenian motivo de bloqueo?

**Resultado:** falló la primera versión.
**Qué pasó:** el hallazgo juntaba 22 cargas "con motivo de bloqueo". Solo 7 rompían una regla escrita por la empresa. Las otras 15 eran controles nuestros.
**Qué cambiamos:** se separaron. Esa diferencia terminó siendo una regla del producto: rechazar solo por algo que la empresa ya configuró.

### Oportunidades sin forzar
**Pedido:**
> te voy a pedir algo, para cada hallazgo/insight, cuando lo amerite, no fuerzes nada por favor, agrega como una Oportunidad para el producto. Puede ser para: Administrador de flota, Conductor, Finanzas de la empresa, Equipo interno de Clara.

**Resultado:** sirvió. Cuatro de los seis hallazgos tuvieron una oportunidad y dos quedaron sin nada, con el motivo.
