# Prompts

*In English: the requests that shaped this app and the rest of the case, quoted as they were written, with what came out and what we changed. The ones that failed come first.*

Los pedidos que le dieron forma a la app y al resto del caso, con su resultado. El texto de cada pedido está como se escribió, con sus errores de tipeo. Es una selección, no el registro completo: quedaron afuera las preguntas sueltas, los "sí" y lo que no era sobre el trabajo.

El primer análisis de los datos y las investigaciones de mercado se hicieron con ChatGPT: [esos pedidos](00-chatgpt.md) van aparte. Lo demás se hizo con Claude, sin otro framework: el dashboard de Discovery, el PRD, el diseño, el código, la presentación, el flujo de la tarjeta y el sitio.

| Etapa | Archivo |
|---|---|
| Primer análisis de los datos e investigación de mercado, con ChatGPT | [00-chatgpt.md](00-chatgpt.md) |
| Entender los datos | [01-discovery.md](01-discovery.md) |
| Definir el producto | [02-prd.md](02-prd.md) |
| Boceto navegable | [03-boceto.md](03-boceto.md) |
| Primera versión de la app | [04-v1.md](04-v1.md) |
| Segunda versión de la app | [05-v2.md](05-v2.md) |
| Presentación de go-to-market | [06-go-to-market.md](06-go-to-market.md) |
| Flujo de la tarjeta | [07-diagrama-tarjeta.md](07-diagrama-tarjeta.md) |
| Sitio y página del caso | [08-sitio.md](08-sitio.md) |

## Los que fallaron y qué enseñaron

| Qué falló | Qué aprendimos |
|---|---|
| [Un hallazgo daba por hecho quién paga cada costo](01-discovery.md#el-hallazgo-que-mezclaba-ingresos-y-costos) | Cuando el dato no lo dice, mostrar escenarios y la advertencia arriba |
| [El PRD decía cubrir la consigna y no la cubría](02-prd.md#comparar-el-prd-con-la-consigna) | Pedir la comparación frase por frase, no preguntar si "está completo" |
| [292 cargas "listas" que no estaban listas](02-prd.md#feedback-de-otro-agente-sobre-el-prd) | Otra mirada encontró lo que el mismo agente no veía |
| [La lista de cargas con dos filas de filtros](03-boceto.md#la-lista-de-cargas-que-mareaba) | Si hay que explicar la pantalla, la pantalla está mal |
| [Tarjetas muy chicas y después muy grandes](03-boceto.md#tarjetas-muy-chicas-y-después-muy-grandes) | "Más grande" sin una medida de referencia no alcanza |
| ["Pago autorizado" en verde junto a un problema](03-boceto.md#pago-autorizado-junto-a-un-problema) | Contar qué pasó, no el estado del sistema |
| [Tres errores de la primera versión](04-v1.md#los-errores-que-encontraron-las-pruebas) | Escribir el resultado esperado antes que el código |
| [Un PRD demasiado largo](02-prd.md#un-prd-demasiado-largo) | Lo que necesita quien construye no es lo que necesita quien lee |
| [Una cuenta con un ingreso que en México no existe](06-go-to-market.md#completarla-con-la-segunda-investigación) | Comprobar cada número en la fuente antes de armar un argumento |
| [Un título que no decía qué era la página](07-diagrama-tarjeta.md#un-fondo-difícil-de-leer-y-un-título-raro) | Primero decir qué se está viendo y después la conclusión |
| [La página del caso con demasiado detalle](08-sitio.md#más-vida-y-después-menos-detalle) | Más vida no es más información |
