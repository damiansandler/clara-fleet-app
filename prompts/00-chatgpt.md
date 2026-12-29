# 0. Data analysis and market research, with ChatGPT

## First look at the data

### Choose which questions to investigate
Asks for a discovery based only on the case files, with evidence, open questions and opportunities.

**Prompt:**

````text
Acabo de completar el encuadre del business case de Clara. Ahora quiero hacer el discovery inicial con los datos y decidir qué oportunidades merecen una investigación más profunda. Trabajá únicamente con los materiales originales de `Received/Fleet Business Case`. Tomá la consigna como contexto y elegí vos qué preguntas vale la pena investigar.

Empezá explicando brevemente qué preguntas elegirías y qué decisión de producto o negocio podría cambiar según la respuesta. Después ejecutá el análisis necesario para responderlas. Priorizá las preguntas con mayor valor para el caso […].

Prepará un informe breve en español que me permita discutir:
- Qué observaste, con evidencia concreta y cálculos que pueda reproducir.
- Qué interpretaciones admite cada hallazgo y qué información falta para distinguirlas.
- Qué oportunidades surgen, para quién serían relevantes y por qué alguna podría merecer prioridad frente a las demás.
- Qué convendría investigar después con clientes, competidores u otras fuentes.

Cuando presentes una cifra, indicá su fuente, período y denominador cuando corresponda. Comprobá que los archivos que cruces permitan sostener la comparación. Si una intuición atractiva tiene poco respaldo o algún dato la contradice, hacelo explícito.

Cerrá con tu juicio provisional sobre qué oportunidad o pregunta investigaría primero y qué evidencia te haría cambiar de opinión. El entregable de esta etapa es el discovery basado en los datos. La investigación externa, la definición del MVP, la construcción y las slides quedan para las etapas siguientes.
````

**Result:** worked. Among other things, the report found that the current system had approved every fill-up, three of them at stations the fleet had blocked. That led to the [dashboard to explore the files](01-discovery.md).

### Make it easier to read
Asks for a clearer structure, and whether a section on problems and opportunities would repeat what was already there.

**Prompts:**
> Podes reestrutrucar un poco el archivo, sin alterar lo que encontraste, pero que tenga: Introduccion, Hallazgos principales, Conclusiones, Next steps? Que te parece esta estructura? Se te ocurre algo mejor? No quiero que se extienda, solo que sea mas facil de leer.

> Agregaria una seccion luego de Hallazgos principales, Problemas y Oportunidades identificados, antes de las conclusiones
> Tiene sentido? o seria redudnante?

### Separate what helps Clara from what helps the fleet
Asks to split each opportunity between Clara and the company that owns the fleet.

**Prompt:**
> Reenfocá el análisis para distinguir **las oportunidades para Clara**, como dueña de la plataforma, de **las oportunidades para la empresa cliente**, como dueña de la flota. Para cada hallazgo, explicá a quién afecta y qué podría mejorar para cada parte.
>
> A partir de las oportunidades que identifiques para la flota, proponé ideas que Clara podría incorporar en dos ámbitos:
> - **Herramientas internas de Clara** para verificar que la plataforma funciona bien y detectar o resolver problemas.
> - **Producto que usa la flota**, tanto para el administrador como para los conductores.
>
> Mantene el contenido del informe que hiciste, o sea los hallazgos e insights, conclusiones, etc. Solamente re-enfoca esto un poco

**Result:** worked. The app focuses on the opportunities for the fleet.

## Market research

For the go-to-market proposal, not for the app. Both were done with Deep Research.

### First: customers, competitors and the two countries
Asks for customers, competitors, Clara's opportunity, and how Mexico and Brazil differ.

**Prompt:**

````text
# Deep Research — Clara Fleet | Go-to-Market Discovery

[…] Adjunto la consigna original.

El objetivo es lanzar una solución de Fleet Management para empresas
con aproximadamente 500 vehículos en México y Brasil.

Necesito una investigación de mercado que me permita tomar decisiones
estratégicas de producto y Go-to-Market.

Investigar ambos países por separado y luego compararlos.

## 1. Clientes y problemas

- ¿Cuáles son los principales segmentos de clientes potenciales?
- ¿Cuáles son sus principales problemas operativos y financieros?
- ¿Cómo gestionan actualmente sus gastos de combustible y flota?
- ¿Quién decide la compra y qué criterios utiliza?
- ¿Qué segmentos serían más atractivos para Clara y por qué?

Buscar casos reales de clientes, testimonios y evidencia cuantitativa.

## 2. Competidores y alternativas actuales

Identificar los tres competidores más relevantes de cada país.

Analizar y comparar en una tabla:

- Propuesta de valor y segmento objetivo.
- Funcionalidades, tomando como referencia la consigna adjunta.
- Red de aceptación y cobertura.
- Pricing, monetización y financiamiento.
- Ventajas, debilidades y barreras de migración.

Considerar también soluciones indirectas y procesos manuales.

## 3. Oportunidad para Clara

Investigar qué ofrece Clara actualmente en cada país y responder:

- ¿Qué capacidades existentes podría aprovechar?
- ¿Qué problemas ya están bien resueltos por los competidores?
- ¿Qué necesidades siguen estando insatisfechas?
- ¿Dónde podría Clara diferenciarse?
- ¿Por qué un cliente cambiaría su proveedor actual por Clara?
- ¿Por qué podría decidir no hacerlo?

## 4. Diferencias entre México y Brasil

Identificar las principales diferencias comerciales, competitivas,
fiscales, regulatorias y operativas que afectarían al producto,
su monetización y su estrategia de lanzamiento.

## Metodología

- Investigar en español, portugués e inglés.
- Priorizar fuentes primarias, locales y recientes.
- Incluir fuentes verificables.
- Diferenciar hechos, inferencias e hipótesis.
- No asumir que una funcionalidad no existe por falta de información.
- Cuestionar críticamente las posibilidades de Clara de competir.
- Priorizar profundidad y evidencia sobre extensión.

Entregar un informe ejecutivo en español, con tablas comparativas,
hallazgos accionables y conclusiones estratégicas.

El objetivo es obtener evidencia para construir posteriormente
nuestra propia estrategia de Go-to-Market.
````

**Result:** worked in part.
**What happened:** when we checked the sources for the presentation, some facts were wrong. For example, two competitors already offered features the report said they lacked.
**What we changed:** we corrected them, and left out what we couldn't verify.

### Second: pricing, costs and launch
This one came out of a conversation. After a question of mine, ChatGPT suggested closing the first stage and running a second research on the business model. It also made two points:

- The research should give evidence to decide with, not make the decisions.
- Some of Clara's figures aren't public, such as its cost of funding or of winning a customer. Those needed explicit assumptions and a range of values, not to be shown as facts.

My final prompt asks to start that second research, using the name ChatGPT had suggested.

**Prompt:**

````text
[$deep-research](app://connector_openai_deep_research) ok comenza la segunda investigacion para lo que falta: Clara Fleet — Business Model, Unit Economics & Commercial Discovery.
````

**Result:** worked. It was the basis for the price and the cost calculation in the presentation, which keeps facts apart from assumptions.
