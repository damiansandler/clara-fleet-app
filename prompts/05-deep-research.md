# 5. Deep Research for go-to-market, with ChatGPT

**Input:** the brief.
**Output:** two reports. The first left gaps in price and costs, the second covered them, and both fed the [presentation](06-go-to-market.md).

Both were for the go-to-market plan, and did not shape the app.

### Deep Research 1: Why would a customer switch, and why not?
Asks for customers, competitors, and how Mexico and Brazil differ. It also asks to question whether Clara can compete at all. Prepared with ChatGPT.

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

**What happened:** when the sources were checked for the presentation, two competitors already offered features the report said they lacked.
**What changed:** the errors were corrected, and what couldn't be verified was left out.

[Read the research](https://clara-fleet.up.railway.app/case/research/market-and-competitors.pdf) (PDF, in Spanish).

### Deep Research 2: What the first one couldn't answer
The first research was good on customers and competitors, and weak on numbers. The prompt that started the second one was a single line with the topic, already agreed in the same ChatGPT conversation, so it isn't shown. The gap it had to cover is explained in the brief for the presentation, prepared with ChatGPT.

**From the presentation brief:** (excerpt)
> Aunque proporciona una buena base cualitativa y competitiva, todavía no tiene suficiente profundidad cuantitativa, financiera y comercial para construir una propuesta de negocio completa.
>
> […]
>
> Un aspecto especialmente importante es determinar si Clara puede ofrecer financiación competitiva sin destruir el margen del negocio.

**What happened:** the report assumed that Clara earns 1.7% on each payment in Brazil, and the case data shows 1.1%.
**What changed:** the first version of the presentation used the case data, and the break-even price went from R$ 6 to R$ 23 per vehicle a month. The published version doesn't use the case data.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> Con la primera investigación terminada, investiga lo que falta para decidir el precio y el lanzamiento: una flota de 500 vehículos en México y otra en Brasil.
>
> 1. Cuánto gasta en combustible por mes.
> 2. Qué cobran los competidores, y cómo.
> 3. Cuánto ingresaría Clara por vehículo, cuánto le costaría y qué queda.
> 4. Cómo cambia ese margen con el plazo de pago del cliente.
> 5. Cuánto le cuesta al cliente cambiar de proveedor, y qué pasos hay entre el contrato y la primera carga.
>
> Para cada cifra, da la fuente, el país y la fecha, y di si es un dato, una estimación o un supuesto. Lo que Clara no publica, como su costo de fondeo, va como un rango.
>
> No recomiendes una estrategia. Muéstrame qué supuestos cambian más el resultado, para saber cuáles tengo que confirmar primero.

[Read the research](https://clara-fleet.up.railway.app/case/research/business-model-and-unit-economics.pdf) (PDF, in Spanish).
