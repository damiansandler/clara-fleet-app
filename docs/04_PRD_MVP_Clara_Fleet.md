# PRD · Clara Fleet

**[Leer con mejor formato →](https://clara-fleet.up.railway.app/case/prd/)**

**Autor: Damian Sandler**

Última actualización: 30 de diciembre de 2026

Una app para controlar cada carga de combustible de una flota, desde el pedido del conductor hasta el asiento contable.

> Es el prototipo de un caso de entrevista. No es un producto oficial de Clara. Usa datos inventados.

**Estado:** la V1, la V2, la V3 y la V4 están construidas y publicadas. Dos partes de la V3 quedan pendientes: el rol Contador y la descarga en Excel. [Abrir la app](https://clara-fleet-app.up.railway.app).

**Cómo leerlo:** después de un resumen de lo que pide el caso, ocho secciones cuentan el producto. El [apéndice A](#apéndice-a-decisiones-de-producto) reúne las decisiones, con lo que se descartó. Los demás tienen el detalle para quien construye: [pantallas](#apéndice-b-pantallas), [reglas](#apéndice-c-reglas-de-decisión), [cierre](#apéndice-d-cierre-costos-y-tanques), [parte técnica](#apéndice-e-parte-técnica), [criterios de aceptación](#apéndice-f-criterios-de-aceptación), [hallazgos](#apéndice-g-hallazgos-en-los-datos), [glosario](#apéndice-h-fuentes-y-glosario) y [los nueve puntos por versión](#apéndice-i-los-nueve-puntos-versión-por-versión).

## Qué pide el caso

Clara trabaja con empresas que tienen flotas en México y Brasil. El caso pide un prototipo que funcione: una app para manejar las cargas de combustible que una empresa con 500 vehículos prefiera antes que la que usa hoy. Tiene que cubrir la carga completa, desde decidir si se aprueba hasta pasar el gasto a la contabilidad, y también el costo de cada vehículo y los tanques propios.

El caso trae datos inventados de una empresa de Brasil. La app tiene que funcionar con ellos y con los de otras flotas que lleguen en los mismos archivos. Lo demás se puede simular, si se aclara. La sección 2 muestra [los nueve puntos y dónde está resuelto cada uno](#qué-pidió-el-caso-y-dónde-está-resuelto).

## 1. El problema y para quién es

**La empresa se entera tarde de los problemas de una carga, cuando ya se pagó.** El gerente escribe reglas que no se aplican. El conductor elige estación sin saber si tiene precio negociado. Finanzas recibe importes que no coinciden y tiene que buscar por qué.

Los datos de ejemplo son de una empresa de Brasil con 12 flotas. En una muestra de cinco, del 2 al 15 de marzo de 2026, se ve en cada momento de la carga:

| Momento | Qué muestran los datos |
|---|---|
| Al elegir la estación | 200 de 310 cargas se hicieron sin un precio negociado vigente. No cuenta las 10 sin pedido ni 2 que pidieron un combustible que esa estación no tiene. |
| Antes de pagar | El sistema actual aprobó las 322 cargas. Siete rompían una regla que la propia empresa había marcado como "bloquear". |
| Al cobrar | 4 cargas tenían precio negociado y se cobraron más caras: R$ 101,54 de más |
| Después de pagar | En 2 cargas, el cobro no coincide con el recibo ni con la factura, y ningún ajuste lo explica |

### Para quién

| Rol | Qué necesita | Dónde la usa |
|---|---|---|
| **Admin**, el gerente de flota. Es el usuario principal. | Saber si se respetaron sus reglas y cuánto cuesta cada vehículo | Computadora |
| **Conductor** | Saber si puede cargar y, si no, por qué y qué hacer | Celular |
| **Contador**, pendiente | Ver qué se puede contabilizar, qué falta y descargarlo | Computadora |

El objetivo es que una empresa con 500 vehículos la elija en lugar de lo que usa hoy.

### Qué gana la empresa al cambiar

| Hoy | Con la app | Cuánto es, en dos semanas de datos |
|---|---|---|
| Las reglas están escritas, pero el pago pasa igual | Se controlan antes de pagar | 18 cargas se habrían rechazado, por R$ 16.502,76. Es gasto para controlar, no una pérdida comprobada. |
| El conductor no sabe qué estación tiene precio negociado | Lo ve antes de elegir | Hasta R$ 7.134 menos, el 2,6% del gasto. Es un máximo: no descuenta desvíos. |
| Alguien junta el cobro, el recibo y la factura | La app los compara y solo pregunta por lo que no cierra | 288 de 322 cargas, el 89%, quedan listas sin que nadie las toque |

Son datos inventados de una sola empresa: muestran dónde está el valor, no cuánto ahorraría otro cliente. Lo que gana Clara está en la [presentación de go-to-market](https://clara-fleet.up.railway.app/case/go-to-market/).

## 2. La solución

> El gerente define dónde y cuánto se puede cargar, el conductor conoce las condiciones antes de pagar y Finanzas recibe el gasto conciliado o una diferencia concreta para resolver.

**Qué hace hoy:**

- **El conductor pide la carga antes de pagar.** Ve el precio de cada estación y recibe una respuesta con el motivo. En algunos rechazos puede pedir una excepción. También puede pedir con un mensaje, por voz o sin señal.
- **El Admin ve primero lo que tiene que resolver,** con las cinco cargas más urgentes, y después cómo viene el gasto. Autoriza excepciones, cambia reglas, límites y precios, y contesta las cargas dudosas.
- **La app compara el cobro, el recibo y la factura.** Si coinciden y se sabe qué vehículo cargó, la carga queda lista. Si no, hace una pregunta concreta y, cuando los datos alcanzan, sugiere la respuesta con su nivel de seguridad.
- **El Admin descarga un archivo para la contabilidad,** solo con lo que está bien o lo que resolvió una persona. Otro archivo, en Reportes, trae todas las transacciones.
- **El Admin ve cuánto cuesta cada vehículo y cada conductor,** con combustible, taller y peajes, y lleva la cuenta de los tanques propios.
- **Funciona con otros datos.** Se puede subir un zip con los mismos archivos.

**Qué se simula:** la falta de señal, una voz de ejemplo para probar sin micrófono, la red de tarjetas, el pago de un pedido nuevo, el aviso al celular del gerente, el envío de un pedido de recibo o de una pregunta al conductor, la conexión con el sistema contable y el ingreso, que no pide contraseña. Las reglas y los cálculos son reales.

**Qué queda afuera:**

| Fuera de alcance | Por qué |
|---|---|
| Un panel para el equipo interno de Clara | Es otro usuario y otro producto. Está en [Próximas mejoras](#7-próximas-mejoras-y-roadmap). |
| Base de datos y varios dispositivos con los mismos datos | El prototipo no la necesita. En un producto real haría falta, junto con usuarios y permisos. |
| Crear reglas nuevas o cambiar un aviso por un rechazo | Se editan los valores de las reglas que la empresa ya tiene |
| Dar de alta vehículos, conductores y tarjetas | Llegan en los archivos. Sí se puede retirar un vehículo y bloquear una tarjeta. |
| Mandarle el reclamo a la estación | La app lleva la lista de lo que hay que reclamar. El reclamo lo hace el Admin. Está en [Próximas mejoras](#7-próximas-mejoras-y-roadmap). |
| Mapa en vivo | Alcanza con la distancia a la estación y la hora de la señal |
| Leer fotos de recibos | Los archivos ya traen los datos leídos. Es la V5, en el [plan por versiones](#3-plan-por-versiones). |
| Automatizar el trabajo manual | Los datos no dicen qué tarea es |
| Reglas fiscales de Brasil y documentos de México | No están confirmadas, y los datos son solo de Brasil |

### Qué pidió el caso y dónde está resuelto

Los nueve puntos están resueltos. La última columna dice qué parte es simulada.

| # | Punto | Estado | Qué hay hoy |
|---|---|---|---|
| 1 | Tener a mano vehículos, conductores y tarjetas, y definir cuánto y dónde se carga | **Resuelto** (V1 a V3) | Vehículos, Conductores y Tarjetas tienen su lugar en el menú, con buscador y filtros, y cada uno tiene su ficha. El Admin cambia el límite de cada tarjeta y las estaciones bloqueadas, bloquea una tarjeta y retira un vehículo. |
| 2 | Decidir cada carga antes del pago | **Resuelto** (V1) | La app aprueba o rechaza, con el motivo. La V2 suma las excepciones. La red de tarjetas es simulada. |
| 3 | Comparar cobro, recibo y factura, y saber a qué vehículo corresponden | **Resuelto** (V1 y V2) | Dos etiquetas marcan lo que no cierra, y el Admin lo resuelve con una respuesta |
| 4 | Usar la ubicación y el odómetro | **Resuelto** (V1 y V3) | La app los usa para avisar si algo no cierra. Cada carga muestra a qué distancia de la estación estaba el vehículo, la hora de la señal y su odómetro. Cada vehículo muestra lo último que se sabe de los dos. |
| 5 | Aprovechar los precios acordados con las estaciones | **Resuelto** (V1 y V2) | El conductor los ve antes de elegir. El Admin ve su vencimiento, los renueva y ve qué estaciones cobraron de más. |
| 6 | Saber cuánto cuesta cada vehículo y cada conductor, con taller y peajes | **Resuelto** (V3) | Combustible, taller y peajes, en la página de cada vehículo, en el panel de cada conductor y en Reportes. En el conductor es una estimación: los archivos no dicen quién manejaba. |
| 7 | Que el conductor pida desde el celular, también por mensaje, por voz o sin señal | **Resuelto** (V1 y V4) | Formulario, mensaje, voz y pedido sin señal. La app entiende el texto de verdad y el conductor lo confirma. La voz de ejemplo y la falta de señal son simuladas. |
| 8 | Pasar los gastos al sistema contable | **Resuelto** (V2) | Contabilidad exporta los asientos contables en un archivo y guarda qué se exportó. La conexión con el sistema es simulada. |
| 9 | Controlar los tanques propios y el patio | **Resuelto** (V2 y V3) | La app avisa si lo medido no coincide con lo registrado. Tanques propios muestra la cuenta de cada tanque y permite registrar entradas, salidas y mediciones. |

## 3. Plan por versiones

| Versión | Qué suma | Estado |
|---|---|---|
| **V1 · Pedir y decidir** | Pedido del conductor, decisión con su motivo, lista de cargas con sus etiquetas, Dashboard, reglas a la vista, límite de cada tarjeta y subir otros datos | Publicada |
| **V2 · Autorizar, resolver y cerrar** | Excepciones, cambio de reglas, respuestas a las cargas dudosas, cierre con el archivo de asientos, Flota, aviso de tanques y tres idiomas | Publicada |
| **V3, parte 1 · Encontrar y priorizar** | Menú ordenado por uso, las cinco cargas más urgentes, pedir un recibo que falta, ficha de cada vehículo, conductor, tarjeta y estación, buscadores y filtros, vehículo sugerido, reclamos a las estaciones, precios negociados que se editan y archivo con todas las transacciones | Publicada |
| **V3, parte 2 · Costos y patio** | Costo por vehículo y conductor, tanques propios, distancia, odómetro y precio pagado en cada carga, y el precio de todos los combustibles de cada estación | Publicada. Faltan el rol Contador y la descarga en Excel. |
| **V4 · Conductor completo** | Pedidos sin señal, por mensaje y por voz | Publicada |
| **V5 · Recibo con foto** | El conductor le saca una foto al recibo después de pagar. La app lee los litros, el importe y la placa, y el conductor los confirma. Si no se lee bien, lo revisa una persona. | Propuesta |
| **V6 · Terminación** | Ajustes finos de diseño, detalle de las filas que no se pudieron leer y una revisión completa | Propuesta |

**Por qué este orden.** La V1 prueba lo central: decidir antes del pago. La V2 termina la historia de una carga, hasta la contabilidad. La V3 va en dos partes: la primera ordena lo que ya había, para encontrarlo más rápido, y la segunda suma lo que pasa alrededor de la carga, que son los costos, los tanques y la ubicación. La V4 agrega otras formas de hacer un pedido que ya funciona con el formulario. La V5 quita el trabajo a mano que queda: que alguien consiga el recibo y copie sus datos.

Lo que todavía no tiene versión está en [Próximas mejoras y roadmap](#7-próximas-mejoras-y-roadmap). El [apéndice I](#apéndice-i-los-nueve-puntos-versión-por-versión) muestra qué suma cada versión a los nueve puntos del caso.

## 4. Las decisiones clave

| Decisión | Qué muestran los datos | Por qué | Qué se resigna |
|---|---|---|---|
| **Controlar antes de pagar** | El sistema actual aprobó las 322 cargas. Con estas reglas, 18 se habrían rechazado. | Después del pago solo queda reclamar | El conductor tiene que pedir la carga |
| **Rechazar solo por algo que la empresa ya cargó** | Las 18 van contra algo que la empresa ya había configurado: 7, contra reglas marcadas "bloquear", y 11, contra otros datos | Nadie se queda sin combustible por una regla que nadie pidió | Lo demás pasa, con un aviso |
| **Una persona puede destrabar un rechazo** | 9 de los 18 rechazos son por el límite, la estación o las cargas por día, que pueden tener una buena razón | Un viaje más largo, por ejemplo, puede necesitar más combustible | El conductor espera la respuesta |
| **La excepción vale para un solo pedido** | Sin dato: es un criterio de producto | El límite y las reglas siguen igual, y el próximo pedido se controla de nuevo | Si se repite, hay que cambiar la regla |
| **Dos etiquetas por carga: Papeles y Vehículo** | En 15 cargas los papeles coinciden, pero no se sabe bien qué vehículo cargó | Los importes pueden coincidir y el gasto ir al vehículo equivocado | Son dos cosas para entender en lugar de una |
| **Nada dudoso pasa a la contabilidad** | Son pocas: 25 de 322 necesitan una respuesta, y 288 quedan listas solas | Un error es más fácil de corregir antes de contabilizarlo | Algunas cargas esperan una respuesta |
| **Un cambio de regla no toca lo ya decidido** | El tope de importe alto cambió el 9 de marzo, en la mitad de los datos | Cada decisión se explica con lo que se sabía en ese momento | Las cargas anteriores no se recalculan |
| **Sin base de datos** | Sin dato: es un criterio técnico | Los datos que se suben no salen del navegador | Dos personas no comparten los cambios |

El [apéndice A](#apéndice-a-decisiones-de-producto) tiene las demás, las opciones que se descartaron y [otras decisiones respaldadas con datos](#decisiones-respaldadas-con-datos). El [apéndice G](#apéndice-g-hallazgos-en-los-datos) explica cada hallazgo.

## 5. Cómo se decide y se cierra una carga

### Antes de pagar

El pedido se compara con la tarjeta, el vehículo, la estación y las reglas de la flota vigentes en ese momento.

| Resultado | Cuándo |
|---|---|
| **Se rechaza** | Más litros que el tanque, estación bloqueada, más cargas por día que las permitidas, límite de la tarjeta superado, tipo de compra no permitido, tarjeta bloqueada o vehículo retirado |
| **Pasa con un aviso** | Algo llama la atención, pero no alcanza para frenar: distancia, tiempo entre cargas, rendimiento, importe alto, combustible, odómetro o asignación de la tarjeta |
| **Se aprueba** | Nada de lo anterior |

**La excepción.** Tres rechazos se pueden autorizar: el límite de la tarjeta, la estación bloqueada y las cargas por día. En los otros cuatro hay que corregir antes el pedido o el dato.

**Si falta el pedido.** Cuando el conductor no lo mandó o llegó tarde, la carga pasa si la tarjeta, el importe y la estación están bien, y el Admin recibe un aviso. Un pedido que llega tarde se une a la carga que ya existe y no genera otro pago.

**El resultado con los datos de ejemplo:** de las 322 cargas que el sistema actual aprobó, estas reglas habrían rechazado **18, por R$ 16.502,76**. Siete rompían una regla marcada "bloquear" y 11 iban contra otro dato que la empresa ya tenía cargado, como el límite de la tarjeta. Otras 35 habrían pasado con un aviso y 269, sin ninguno. Los archivos no dicen si alguien había autorizado una excepción.

### Después de pagar

La app pone dos etiquetas. Nadie las carga a mano.

| Etiqueta | Pregunta | Valores |
|---|---|---|
| **Papeles** | ¿El cobro con sus ajustes, el recibo y la factura coinciden? | Coinciden, No coinciden, Esperando |
| **Vehículo** | ¿Hay evidencia suficiente para asignar el gasto a ese vehículo? | Confirmado, En duda |

Con las dos bien, la carga queda lista para contabilizar. Si falta un documento, espera, y el Admin le puede pedir el recibo al conductor. Si algo no cierra, el Admin contesta una sola pregunta, como "¿Qué vehículo cargó?", y da un motivo. Si alguien pagó con una tarjeta que no tenía asignada, el vehículo queda confirmado y la pregunta es por la tarjeta.

**El resultado con los datos de ejemplo:** 288 listas, 25 para revisar, 7 esperando y 2 anuladas.

**Un ejemplo, OP010250.** El cobro, el recibo y la factura coinciden en R$ 1.364,43. Pero el vehículo estaba retirado desde el 10 de marzo y cargó el 11. Con una sola etiqueta parecería una carga correcta.

## 6. Cómo medimos si funciona

Tres métricas, una por cada persona que usa el producto.

| Métrica | A quién le importa | Hoy | Objetivo |
|---|---|---|---|
| **1. Principal: gasto que queda listo para contabilizar sin que nadie lo toque** | Finanzas | 89%, con los datos del caso | 75% en los pilotos |
| **2. Cargas que rompen una regla "bloquear" y se aprueban** sin una excepción registrada | Gerente de flota | 7 de 322 | 0 |
| **3. Cargas válidas que se aprueban** | Conductor | Todas, porque hoy no se rechaza ninguna | 98% |

**Por qué estas tres.** La primera dice si el producto ahorra trabajo. La segunda, si las reglas se respetan. La tercera cuida que las otras dos no mejoren a costa de dejar conductores sin combustible.

**Cómo se conecta con el negocio.** La [presentación](https://clara-fleet.up.railway.app/case/go-to-market/) propone que, al día 90, el 60% del gasto se pague con Clara y no necesite registro a mano. Sale de pagar con Clara el 80% del gasto y no tocar a mano el 75% de eso. Ese 75% es la parte que depende de la app. El 89% viene de datos inventados y no es una promesa para un cliente real.

**También se miran,** sin un objetivo todavía: las cargas sin precio negociado vigente, que hoy son 200 de 310, y los rechazos que el Admin destraba con una excepción. Si un mismo motivo se destraba seguido, conviene revisar esa regla. Los objetivos se definen con el cliente, porque dos semanas de datos no alcanzan para fijarlos.

## 7. Próximas mejoras y roadmap

El [roadmap](https://clara-fleet.up.railway.app/case/roadmap/) tiene tres columnas: lo publicado, lo que sigue y lo que puede venir después. Las versiones están en el [plan](#3-plan-por-versiones).

De mis pruebas de la app salieron tres que pasan a "Next", todavía sin versión:

- **Confirmar lo que se cargó en el sistema contable.** Cada archivo exportado queda pendiente hasta que una persona confirma que lo cargó. La app guarda quién y cuándo.
- **Buscar una carga** por número, conductor o vehículo, y recorrer la lista por páginas.
- **Otros costos:** el combustible de los tanques propios, los seguros y los sueldos, cuando los archivos traigan cuánto costaron.

Esta sección es la tercera columna, "Later": ideas que todavía no tienen versión. Las primeras dos apuntan a quitar trabajo manual.

| Mejora | Para qué sirve | Por qué queda para después |
|---|---|---|
| La factura llega directo del organismo fiscal | No depender de que la estación o el conductor la manden | Cada país tiene su sistema y sus permisos, y hay que confirmarlos |
| Conexión con el sistema contable, que confirma o rechaza cada asiento | Saber qué se contabilizó de verdad. Hoy la app solo sabe qué se exportó. | Cada empresa usa un sistema distinto. Un archivo sirve para casi todos. |
| Rol de dueño de la cuenta | Que quien pone una regla no sea quien decide cuándo se la puede saltar. También decide quién tiene acceso. | Importa cuando la usan más personas, y cada una tiene que ingresar con su usuario |
| Admin por flota | Hace lo mismo que el Admin, pero solo en las flotas que tiene a cargo | Sirve en una empresa grande, con vehículos en varias ciudades |
| [Permisos por rol](#permisos-por-rol-próximo-paso) que se editan | Que el dueño cambie qué puede ver y hacer cada rol | Primero tienen que funcionar los roles |
| Elegir la estación con el GPS del celular | Mostrarle al conductor la más cercana que tenga permitida | El prototipo se prueba desde una computadora, lejos de las estaciones |
| Avisarle a la estación de un reclamo | Que el Admin no tenga que hacerlo por fuera | Hay que acordar el canal con cada estación |

Tres más quedaron anotadas fuera del roadmap: ver qué cargas habrían cambiado con otro valor de una regla, antes de guardarla; atajos de fechas, con un aviso cuando el período está incompleto, porque los datos del caso cubren dos semanas; y un panel para el equipo interno de Clara, porque es otro usuario y otro producto.

**Con inteligencia artificial.** Hoy la app decide con reglas, que se pueden explicar y corregir. Estas mejoras se suman a las reglas y no las reemplazan. Leer la foto del recibo llega antes, en la V5. Pedir por voz o por mensaje ya está en la app: la voz la pasa a texto el navegador, con su reconocimiento de voz, y el texto se entiende con reglas, sin un modelo de IA. Entender mensajes libres con un modelo de IA es lo que sigue ("Next").

| Mejora | Para qué sirve | Por qué queda para después |
|---|---|---|
| Preguntarle a la flota | Escribir "¿qué vehículo gastó más este mes?" y recibir la respuesta con sus cargas | Conviene probar primero qué preguntas no responden las listas y los reportes |
| Avisar un posible robo de combustible | Mira el patrón y no una sola carga: muy seguidas, a horas raras, lejos del vehículo o con más litros de los que gasta | Hacen falta meses de datos para saber qué es normal, y el caso trae dos semanas. Es una señal para mirar y no una prueba contra una persona. |
| Avisar que un vehículo puede necesitar taller | Detecta que gasta más por kilómetro que antes, o que otros iguales, antes de que se rompa | Necesita la misma historia de varios meses |

## 8. Riesgos y preguntas abiertas

| Riesgo | Qué hacemos |
|---|---|
| Se rechaza a un conductor que tenía que cargar | Solo rechaza lo que la empresa ya configuró. En tres casos el conductor pide autorización desde la app. |
| El conductor no manda el pedido | Pasó en 14 de 322 cargas: 10 sin pedido y 4 que llegaron tarde. La carga pasa si la tarjeta, el importe y la estación están bien, y el Admin recibe un aviso. |
| Los avisos son tantos que nadie los mira | No frenan al conductor ni piden una acción. El Admin puede cambiar los valores de distancia, tiempo entre cargas, importe alto y rendimiento. |
| El conductor declara un vehículo que no es | La app lo compara con la placa del recibo, el combustible y la asignación de la tarjeta. Si no cierra, la carga queda para revisar. |
| Otra empresa trae datos que no previmos | Si falta algo, la app dice qué es y conserva los datos anteriores. Si hay una regla que no conoce, avisa que no la va a controlar. |

| Pregunta abierta | Qué hacemos mientras tanto |
|---|---|
| ¿Cuánto tiempo da la red de tarjetas para responder, y qué pasa si la app no contesta? Todo el producto depende de poder decidir antes del pago. | La red es simulada. Hay que confirmarlo con Clara antes de un piloto. |
| ¿Quién cobra el 1,1% del combustible, y quién paga el proveedor de datos y el trabajo manual? | Se muestran escenarios, no una conclusión. En la app no aparecen. |
| ¿Qué tarea son los minutos manuales de la flota F03 y quién la hace? | No se automatiza |
| ¿El sistema actual tenía cargadas las reglas que no aplicó? ¿Alguien aprobó una excepción? | Se dice que aprobó esas cargas, sin afirmar por qué |
| ¿Quién negoció los precios con las estaciones? | El ahorro se presenta como un máximo, y de la flota |
| ¿Qué puede hacer cada persona de la empresa? | El prototipo tiene dos roles. La propuesta está en [Permisos por rol](#permisos-por-rol-próximo-paso). |
| ¿Cómo operan las flotas en México? | Los datos son solo de Brasil. No se suman reglas ni documentos de México. |

## Apéndice A. Decisiones de producto

Qué otra opción había en cada caso y por qué no se eligió. Lo que quedó afuera del producto está en la [sección 2](#2-la-solución).

- **Todas están decididas,** y casi todas ya están en la app.
- **Las que todavía no están en la app llevan su versión,** V5 o V6. El Contador y la descarga en Excel figuran como pendientes.
- **No todas las opciones se compararon en su momento.** Algunas son la alternativa más obvia y se agregaron al escribir esto, para que se entienda qué se eligió.

### Qué se descartó en las decisiones clave

El motivo de cada una está en la [sección 4](#4-las-decisiones-clave).

| Decisión | Qué otra opción había |
|---|---|
| Controlar antes de pagar | Revisar después del pago |
| Rechazar solo por algo que la empresa ya cargó | Rechazar ante cualquier duda, o solo avisar |
| Una persona puede destrabar un rechazo | Permitirlo siempre o nunca |
| La excepción vale para un solo pedido y vence ese día | Subir el límite o apagar la regla |
| Dos etiquetas por carga | Una sola |
| Nada dudoso pasa a la contabilidad | Exportar todo y corregir después |
| Un cambio de regla no toca lo ya decidido | Recalcular las decisiones anteriores |
| Sin base de datos | Guardar en un servidor |

### Decisiones respaldadas con datos

Además de las decisiones clave. El dato respalda la decisión, aunque no siempre fue lo que la originó.

| Qué muestran los datos | Qué se decidió |
|---|---|
| 200 de 310 cargas se hicieron sin un precio negociado vigente | El conductor ve el precio negociado antes de elegir la estación |
| 14 de 322 cargas no tenían un pedido a tiempo. En 4, el pedido se hizo sin señal y llegó unas seis horas después. | Sin pedido, la carga pasa con un aviso si la tarjeta, el importe y la estación están bien |
| En 9 de las 10 cargas sin pedido hay indicios fuertes de qué vehículo fue | La app sugiere el vehículo, y una persona lo confirma |
| En OP010267 y OP010299 el pedido decía otro combustible, y el recibo confirma el correcto | No se pregunta lo que el recibo ya aclara |
| A 4 cargas les falta el recibo. A otras 3, el cobro. | Se separa lo que se le puede pedir al conductor de lo que llega solo |
| En 280 cargas la factura llegó antes que el cobro | El recorrido de una carga va en el orden en que pasó cada cosa |
| 3 cobros llegaron dos veces, con la misma referencia | Se cuentan una sola vez, y se avisa |
| La misma factura aparece en 3 cargas | Se pregunta una sola vez para las tres |
| 4 cargas se cobraron más caras que el precio negociado: R$ 101,54 de más | La app avisa y muestra la diferencia de cada una |
| 11 tarjetas las usa más de un conductor | El gasto de una tarjeta se muestra aparte del gasto de cada conductor |
| El tope de importe alto es R$ 2.900 en camiones y R$ 560 en livianos | Cada flota tiene sus propias reglas |
| Al tanque de Joinville le faltan 386,1 litros, con una tolerancia de 60, y hay una sola medición | La app avisa la diferencia, pero no dice que fue un robo |

**Lo que los datos no alcanzan a decir también decidió cosas:**

| Qué falta en los datos | Qué se decidió |
|---|---|
| Qué tarea son los 31,1 minutos manuales por vehículo de la flota F03 | No se automatiza |
| Quién cobra el 1,1% del combustible y quién paga los costos | En la app no aparece ninguna ganancia de Clara |
| Un período anterior: solo hay dos semanas | El Dashboard no compara con el período anterior |
| El precio del combustible de los tanques propios | Sus litros se muestran sin importe |

### Usuarios

| Decisión | Qué otra opción había | Por qué |
|---|---|---|
| El usuario principal es el gerente de flota, con el rol Admin | Centrarla en Finanzas o en el conductor | Necesita saber si se respetaron sus reglas y cuánto cuesta cada vehículo |
| El Conductor la usa dentro de la app de Clara que ya tiene | Una app nueva para él | Clara dice que los conductores siguen usando su tarjeta y su app. Así no instalan otra. |
| Un tercer rol, Contador, que solo lee y exporta (pendiente) | Que el Admin haga todo | Clara ya describe un rol así, el "Bookkeeper" |
| Una sola app para todos los roles | Una app por rol | Todos trabajan sobre los mismos datos |
| El rol se cambia desde la franja de demo | Cambiarlo desde el usuario, en la barra de arriba | Cambiar de rol es parte de la demo, no de la app |
| Se entra como Conductor, y se elige un caso para probar | Elegir primero entre tres conductores | Un caso solo le pasa a algunos conductores. Al elegirlo, cambian solos el conductor, el vehículo y la tarjeta. |
| "Probar otra vez" reemplaza el pedido recién al enviar el nuevo | Borrarlo al tocar el botón | Quien se arrepiente no pierde lo que hizo |
| En un pedido aprobado, "Simular" deja elegir qué pasó después, entre ocho casos | Un solo botón que paga y deja todo en orden, o que el pago llegue solo | Con un pedido propio se llega a todos los finales de una carga, sin subir otros archivos. Queda claro que es simulado. |
| Quedan afuera un pago sin pedido, un vehículo retirado y una factura repetida | Ofrecer también esos | No pueden salir de un pedido aprobado. Se ven con las cargas de los archivos. |
| Lo simulado sigue en la misma carga, con el mismo código | Crear otra carga | Es una sola compra. Con dos filas, el gasto se contaría dos veces. |
| Los pedidos nuevos llevan la fecha en que terminan los datos, y la franja lo dice | Usar la fecha de hoy | Las reglas, los límites y las ubicaciones son de esas fechas. Con la de hoy quedarían fuera de todos los períodos. |
| Los casos se buscan en los datos cargados | Dejar fijos los del ejemplo | Esos conductores pueden no estar en otros datos |
| Cada caso muestra un solo problema y usa otro conductor | Usar el mismo conductor en varios | Se entiende qué regla actuó, y un pedido no cambia el resultado de otro |
| El Conductor ve una sola estación, ya elegida | Mostrarle todas las de su zona | Es menos para leer en el celular. Las otras están en "Cambiar estación". |
| Portugués, español e inglés | Un solo idioma | Clara trabaja en México y Brasil, y el caso está en inglés |
| El español usa "tú" y dice "placa" | "Vos" y "patente", como hasta la V2 | Uno de los dos mercados es México |

*Fuente de los roles: [página de Clara Fleet](https://www.clara.com/fleet), consultada en diciembre de 2026.*

### Rechazos, avisos y excepciones

| Decisión | Qué otra opción había | Por qué |
|---|---|---|
| Distancia, horas entre cargas, rendimiento, odómetro, combustible y asignación solo avisan | Rechazar también esos casos | Son señales para mirar, no pruebas. Hay 35 cargas con aviso. |
| El importe alto solo avisa | Frenar la carga hasta que alguien apruebe | La empresa lo marcó "revisar", no "bloquear" |
| Sin pedido, la carga se aprueba si la tarjeta, el importe y la estación están bien | Rechazar todo lo que no tenga pedido | Pasa en 14 cargas: 10 nunca tuvieron pedido y 4 llegaron tarde por falta de señal |
| Un pedido que llega tarde se une a la carga que ya existe | Tratarlo como un pedido nuevo | Evita un segundo pago |
| Cada flota tiene sus reglas, y un cambio se puede aplicar a otras | Una sola regla para todas | Los archivos ya traen reglas por flota. El importe alto es R$ 2.900 en camiones y R$ 560 en livianos. |
| Qué rechazos admiten una excepción es fijo | Que cada empresa lo elija | Mantiene simple el prototipo. Es un tema de permisos, y está en [Próximas mejoras](#7-próximas-mejoras-y-roadmap). |

### Permisos por rol (próximo paso)

Quien pone una regla no debería ser el mismo que decide cuándo se la puede saltar. Hoy no está en la app: hay dos roles, Admin y Conductor.

| | Dueño de la cuenta | Admin de flota | Finanzas (Contador) | Conductor |
|---|---|---|---|---|
| Decidir qué reglas admiten excepción | Sí | No | No | No |
| Cambiar los valores de las reglas | Sí | Sí | No | No |
| Autorizar una excepción | Sí | Sí | No | La pide |
| Resolver cargas dudosas | Sí | Sí | No | No |
| Ver y descargar la contabilidad | Sí | Sí | Sí | No |

### Pantallas

| Decisión | Qué otra opción había | Por qué |
|---|---|---|
| El menú se ordena por uso: Dashboard y Cargas primero, después Flota, Combustible, Finanzas y Configuración | Una lista de cinco secciones, o empezar por el vehículo | Lo de todos los días va primero. Finanzas se usa sobre todo al cierre del mes, y las reglas se tocan de vez en cuando. |
| Vehículos, Conductores y Tarjetas van cada uno en el menú | Pestañas dentro de una sección Flota | Quien busca una tarjeta no tiene que adivinar que está adentro de Flota |
| La sección de los asientos se llama "Contabilidad" | "Cierre" | Es la palabra que usa quien va a buscar el archivo |
| El Dashboard muestra las cinco cargas más urgentes, con un botón "Revisar" en cada una | Solo los contadores, o la lista completa | Con el contador había que entrar a la lista para saber por dónde empezar. La lista completa ya está en Cargas. |
| Un pedido nuevo se avisa en una campanita, en todas las pantallas | Una tarjeta fija en el Dashboard | Un aviso se lee y se cierra. La tarjeta ocupaba lugar aunque no hubiera nada que hacer. |
| El recorrido de una carga va en el orden en que pasó cada cosa | Un orden fijo: pedido, cobro, recibo y factura | La factura puede llegar antes que el cobro. El orden fijo no coincidía con las fechas. |
| Primero va quien espera en la estación y después, lo más viejo | Ordenar por importe | Hay una persona parada. Entre las demás, la más vieja es la que más demora el cierre. |
| Las reglas se agrupan por lo que controlan: límite de carga, dónde y qué se puede comprar, quién carga y con qué, y consumo raro | Agruparlas por lo que hacen, rechazar o avisar | Quien busca una regla piensa en el tema. Una etiqueta dice si rechaza o avisa. |
| Cada tarjeta y cada estación tiene su página | Cambiar todo desde la lista | Bloquear una tarjeta o cambiar un precio se decide mirando su gasto y sus cargas |
| Los filtros aparecen solo si hay casos | Mostrarlos siempre | Un filtro que da cero confunde |
| El conductor se abre en un panel al costado de la lista | Una página aparte | Permite mirar varios sin perder el lugar |
| Cada vehículo tiene su página, con lo que hizo y sus datos | Verlo solo en la lista | Junta sus cargas, tarjetas y conductores. También muestra su costo. |
| El gasto de una tarjeta se muestra aparte del gasto de cada conductor con ella | Mostrar uno solo | Hay 11 tarjetas con más de un conductor, así que no son lo mismo |
| Las fichas muestran solo lo que traen los archivos | Dejar lugares vacíos para licencia, seguro o teléfono | Los datos no los traen, y un campo vacío parece un error |
| Todo gira alrededor de la carga | Partir del vehículo | En cada carga sale la plata, y de ahí se llega al vehículo, al conductor y a la tarjeta |
| El Dashboard tiene dos tarjetas: "Qué tengo que resolver" y "Resumen" | Mostrar todo en una pantalla | Que se entienda de un vistazo qué hacer |
| Lo que hay para resolver no cambia con el período | Filtrar todo por fecha | Una carga vieja sin resolver no puede desaparecer |
| El período se elige con desde y hasta, sin límite de fechas | Botones de 7, 30 y 90 días, como en Mobility | Los datos traen solo dos semanas, y las fechas salen de los archivos |
| Tres métricas: gasto en cargas, precio por litro y vehículos con cargas | Gasto promedio por carga y comparación con el período anterior | El promedio mezcla camiones y autos, y no hay un período anterior en los datos |
| "Gasto en cargas" en lugar de "Gasto en combustible" | Restar las compras de tienda | Incluye R$ 102,91 de tienda, así que el otro nombre no sería exacto |
| "Mayor gasto" se muestra por flota | Mostrarlo por vehículo | Por vehículo las barras salen casi iguales |
| "Por qué hay que revisar" está en Cargas | Ponerlo en el Dashboard | Sirve para filtrar la lista. Al Dashboard le alcanza con decir cuántas hay. |
| Una ayuda explica cobro, recibo y factura, con su nombre en Brasil | Cambiar los nombres | Son tres comprobantes que se confunden fácil |
| El estilo es el azul de la demo en español de Clara Fleet | El verde de la demo de Mobility | [Esa demo](https://www.clara.com/es-mx/fleet/demo/mobility/vehicles) dice "Así se verá la sección de flotas de Clara". No hay fechas que confirmen cuál es más nueva. |
| Los gráficos van en el verde de Mobility | El mismo azul del resto de la app | Elección de diseño |
| La portada tiene fondo azul y el título "Explora Clara Fleet" | La pantalla de ingreso simple que había antes | Elección de diseño, a partir de la portada de la demo de Clara |
| En la portada, entrar como Admin va primero y subir datos, al final | Tres tarjetas iguales, con subir datos primero | El Admin es el usuario principal. Subir archivos es parte de la demo. |
| La portada aclara que es un prototipo y no un producto oficial | No aclararlo | La pantalla usa el logo de Clara |
| El logo completo va solo en la portada. Adentro va el símbolo. | El logo completo en toda la app | Elección de diseño |
| El menú lateral se puede plegar | Un menú fijo | Elección de diseño |

### Revisión y cierre

| Decisión | Qué otra opción había | Por qué |
|---|---|---|
| "Esperando documentos" y "Esperando cobro" van separados | Un solo grupo, "Esperando" | El cobro llega solo. Un recibo que falta se le puede pedir al conductor, y eso sí es una tarea. |
| Contabilidad muestra cinco cargas de cada grupo | La lista completa de cada uno | El archivo es lo principal de esa pantalla. "Ver las 25" abre Cargas ya filtrada. |
| Lo que ya se descargó pasa a "Exportadas" | Llamarlas "Contabilizadas", o dejarlas en "Listas" | La app sabe que se descargó un archivo, pero no si se cargó en el sistema contable. Si quedaran en "Listas", se podrían contabilizar dos veces. |
| Hay un historial, y un archivo se puede devolver a la lista | Que exportar sea definitivo | Un archivo se puede perder o no cargarse. La nota "Ya exportada antes" avisa que hay que comprobarlo. |
| Una carga exportada no cambia hasta que vuelve a la lista | Dejar cambiar la respuesta | El archivo ya descargado diría otra cosa |
| El botón dice "Exportar asientos contables" | "Exportar cargas" | Es la palabra que usa quien lleva la contabilidad. Una línea explica qué es y cómo se llama en México. |
| En Reportes, cada fila es una carga completa, y la pantalla lo dice | Una fila por cada paso | Pedido, cobro y factura son partes de la misma compra |
| Los asientos y las transacciones son dos archivos, en dos secciones | Un solo archivo | Los asientos llevan solo lo que está listo, para contabilizar. Las transacciones llevan todo, para comparar o pasar a otro sistema. |
| Las transacciones se descargan en CSV. La descarga en Excel está pendiente. | Las dos cosas desde el principio | Un CSV se abre en Excel y en casi cualquier sistema |
| Una transacción es una fila, también si fue rechazada | Solo las cobradas | Un rechazo también es algo que pasó, y quien compara necesita verlo |
| Las etiquetas las pone la app | Que alguien las cargue a mano | Menos trabajo para el Admin |
| Sin pedido, la app sugiere el vehículo, dice por qué y con qué seguridad | Dejar que el Admin lo busque, o confirmarlo sola | Ahorra la búsqueda, y la decisión sigue siendo de una persona. También se le puede preguntar al conductor. |
| Si el recibo confirma el combustible del vehículo, un pedido con otro combustible no se revisa | Preguntar igual | El error está en el pedido, y el recibo ya lo aclara. Queda una nota en la carga. |
| Pagar con una tarjeta sin asignar es una pregunta sobre la tarjeta | Poner el vehículo en duda | El pedido y la placa del recibo dicen qué vehículo fue. Lo que falta saber es si podía usar esa tarjeta. |
| El recibo se dibuja como un ticket | Solo sus datos en una tabla | Se ve de dónde sale cada importe. Aclara que es una representación y no una copia. |
| Una factura repetida se contesta una sola vez | Preguntar en cada carga | Es una sola duda, aunque aparezca en tres cargas |
| Una diferencia para reclamar queda en una lista de Contabilidad | Que quede solo en su cuenta | Alguien tiene que hacer el reclamo y anotar cuándo se devolvió |
| Resolver es contestar una pregunta y dar un motivo | Un formulario para corregir datos | Es más rápido y queda registrado quién decidió y por qué |
| La deuda es siempre lo que se cobró. Una diferencia va a una cuenta aparte. | Ajustar la deuda al importe de la factura | Lo cobrado se debe igual, y las líneas del asiento siempre suman cero |
| Los litros del tanque propio van aparte y sin importe | Estimar un precio | Los datos no traen el precio |
| La app avisa si falta combustible en un tanque, pero no dice que fue un robo | Marcarlo como pérdida | Hay una sola medición por tanque. En Joinville faltan 386,1 litros, con una tolerancia de 60. |

### Tecnología

| Decisión | Qué otra opción había | Por qué |
|---|---|---|
| La app abre otra carpeta con los mismos archivos | Dejar fijos los datos del ejemplo | Que sirva para otras flotas, y no solo para las del ejemplo |
| Si falta un archivo o una columna, se conservan los datos anteriores | Cargar lo que se pueda | No dejar la app a medias, con números incompletos |
| React, TypeScript y Vite | Next.js | La app no necesita funciones de servidor |
| Se publica en Railway | Otro servicio, o abrirla solo con un comando | Ya es una herramienta conocida y permite compartir la app con un link |
| El link se abre sin clave | Pedir una clave a quien entra | Que probar la app sea abrir un link. La contra: entra cualquiera que lo tenga, y los datos de ejemplo quedan a la vista. |
| La app y el sitio que la presenta van en dos repositorios | Uno solo con las dos cosas | Son dos cosas distintas, y así cada una se publica por separado |
| Se construye con Claude, con un archivo corto de instrucciones y pruebas para las reglas | Un framework de desarrollo con agentes | El PRD ya define qué construir y el repositorio queda más fácil de explicar. La contra: nada obliga a probar cada cambio. |

### Lo que cambió de rumbo

| Antes | Ahora | Por qué cambió |
|---|---|---|
| La lista de cargas tenía dos filas de filtros: el estado y qué hubiera decidido la app | Una sola fila: Todas, Para revisar, Esperando documentos, Esperando cobro y Listas | Mezclaba dos preguntas y confundía. El Admin necesita saber qué hacer hoy. |
| La app mostraba qué hubiera decidido en cada carga vieja | Esa comparación está en el [apéndice G](#apéndice-g-hallazgos-en-los-datos), hallazgo 4 | Muestra el valor del producto, pero no ayuda en el trabajo diario del Admin |
| Una carga que no pasaba decía "Bloqueada" | Dice "Rechazada". "Bloqueada" queda para tarjetas y estaciones. | Una misma palabra nombraba dos cosas distintas |
| Las reglas se editaban en la V4 | Se editan en la V2 | Ver una regla, cambiarla y autorizar una excepción son parte de lo mismo |
| El rol Contador y exportar las cargas entraban en la V2 | Exportar está en la parte 1 de la V3, como Reportes. El Contador está pendiente. | Hacer lugar a la edición de reglas. Son útiles, pero no cambian la historia principal. |
| La V3 era una sola versión, con los costos adentro | Va en dos partes | Primero ordenar lo que ya hay y probarlo. Los costos y los tanques necesitan ese lugar. |
| Un pedido con otro combustible siempre se revisaba | Se revisa solo si el recibo no confirma el del vehículo | En OP010267 y OP010299 el recibo ya lo aclaraba |
| Costos iba a ser una sección propia | Va adentro de cada vehículo y cada conductor | Se lee al lado de sus cargas, sin saltar de pantalla |
| Flota era una sección con cuatro pestañas | Vehículos, Conductores, Tarjetas y Estaciones van en el menú | Está explicado en Pantallas |
| La sección de los asientos se llamaba "Cierre" | Se llama "Contabilidad" | Está explicado en Pantallas |
| "Esperando" decía que no había nada que hacer | Se separa en documentos y cobro | Un recibo que falta se puede pedir |
| Los tres idiomas llegaban en la V5 | Están desde la V2 | Se adelantaron |
| "Reglas" estaba dentro de Flota | Es una sección propia del menú | Se encuentra más fácil |
| Los gráficos eran opcionales | Entraron en la V1 | Suman a la parte visual |
| La pantalla principal se llamaba "Resumen" y tenía más tarjetas | Se llama "Dashboard" y tiene dos | Sacar lo que no ayuda a decidir qué hacer |
| El conductor tenía que llamar al Admin para destrabar una carga | La pide desde la app | No depender de un llamado. El teléfono queda como respaldo. |
| "Subir datos" estaba en la vista del Admin | Está en la portada | Subir archivos es parte de la demo, no una tarea del gerente |
| El estilo era el verde de la demo de Mobility | Es el azul de la demo en español, con los gráficos en verde | Está explicado en Pantallas |
| Había 292 cargas listas para contabilizar | Son 288 | La cuenta anterior incluía 2 cargas con un vehículo retirado y 2 con una tarjeta sin asignar |

## Apéndice B. Pantallas

Lo que lleva una versión entre paréntesis, o dice pendiente, todavía no está en la app.

### El recorrido completo

| Paso | En la vida real | En el prototipo |
|---|---|---|
| 1. Configurar | El Admin carga una vez vehículos, tarjetas, límites, estaciones y reglas | Vienen en los archivos. El Admin puede cambiar límites, estaciones, precios negociados y reglas, bloquear una tarjeta y retirar un vehículo. |
| 2. Pedir | El conductor pide la carga desde el celular | Real |
| 3. Decidir | La app aprueba o rechaza, y explica el motivo | Real |
| 4. Pagar | El conductor paga con la tarjeta. El cobro llega por la red. | El cobro viene de los archivos |
| 5. Recibo | El conductor le saca una foto | El recibo ya leído viene de los archivos |
| 6. Factura | Llega la factura electrónica, a veces días después | Viene de los archivos |
| 7. Comparar | La app compara todo y actualiza las dos etiquetas | Real |
| 8. Revisar | Si algo no cierra, la app avisa al Admin | Real |
| 9. Contabilizar | Con las dos etiquetas bien, el gasto pasa al sistema contable | Archivo real, conexión simulada |

Un pedido nuevo llega hasta el paso 3. Para verlo seguir está **Simular**, con ocho casos. Los pasos 4 a 9 también se ven con las cargas de los archivos.

### Portada e ingreso

- Dos tarjetas del mismo tamaño, con distinto fondo: primero **Entrar como Admin**, que es el usuario principal, y después **Entrar como Conductor**. Al final, un link para **Subir datos**. El Contador está pendiente.
- Arriba, el logo completo, que lleva al sitio que presenta la app, y la etiqueta que aclara que es un prototipo y no un producto oficial. Adentro de la app va solo el símbolo.
- No pide contraseña.
- Un botón borra lo hecho y vuelve a los datos de ejemplo.

### Franja de demo, barra y menú

- **Franja de demo:** tiene lo que solo existe porque es una demo. El botón **Rol** cambia entre Admin y Conductor, y **Volver al ingreso** lleva a la portada. Al volver a Conductor se sigue en el mismo caso, con la respuesta a la vista. **Fecha de la demo** dice qué día toma la app como hoy, que es el último de los datos cargados, y explica por qué.
- **Barra de arriba:** empresa, idioma, notificaciones (solo el Admin), ayuda y quién usa la app: "Admin", o el nombre del conductor que está en el celular. La empresa son las palabras con las que empiezan todas las razones sociales, si son dos o más. Si no, dice cuántas empresas hay.
- **Ayuda:** una guía dentro de la app, en los tres idiomas, con tres partes.
  - "Qué es Clara Fleet": el recorrido de una carga y quién hace cada paso, qué cambia para la empresa, qué es para cada persona, y qué es real y qué es simulado en la demo.
  - "Cómo funciona": diecisiete temas con sus pasos y un video corto de la app en dieciséis de ellos. El video se reproduce solo cuando está a la vista, sin sonido, y se puede pausar, ampliar o llevar a un paso. Si el dispositivo pide menos movimiento, espera a que lo toquen.
  - "Para consultar": roles y permisos, secciones, estados, reglas, números y palabras.
  - "Volver a la app" lleva a la pantalla desde donde se abrió.
- **Notificaciones:** la campanita del Admin, con el número de las que no leyó. Hay una por cada pedido nuevo: "Necesita tu respuesta", "Aprobada automáticamente" o "Rechazada automáticamente", con conductor, importe, estación y motivo.
  - Primero va quien espera una respuesta; después, lo más nuevo. Tocar una abre el pedido y la deja leída. También se pueden marcar todas.
  - Al pasar a Admin, o si el pedido llega mientras la app está abierta, aparece un aviso chico que se cierra solo o con una cruz.
  - Leer una notificación no contesta nada: el pedido sigue en "Esperan autorización".
  - Un pedido aprobado no le pide nada al Admin, así que no ocupa lugar en el Dashboard. Se ve en Cargas y no suma al gasto, porque todavía no tiene cobro.
- **Simular:** un botón adentro de un pedido aprobado o autorizado. Abre ocho casos, y cada uno dice dónde queda la carga:

  | Caso | Dónde queda |
  |---|---|
  | Todo en orden | Listas |
  | Falta el cobro | Esperando cobro |
  | Faltan los papeles | Esperando documentos |
  | El importe no coincide | Para revisar |
  | Hay una compra de tienda | Para revisar |
  | La placa es de otro vehículo | Para revisar |
  | El cobro llegó dos veces | Listas, contado una sola vez |
  | Se anuló el pago | Anulada |

  - Es la misma carga, con el mismo código, y lo que se agregó dice "Simulado".
  - Si falta algo, **Simular que llegó lo que faltaba** la completa, y pasa sola a "Listas".
  - **Quitar la simulación** la devuelve a pedido aprobado, para elegir otro caso.
  - Es solo de la demo: en un producto real, todo eso llega solo.
- **Menú lateral:** se puede plegar, y la app recuerda cómo quedó. En el celular se abre con un botón. Cargas lleva el número de pedidos y cargas que hay que resolver.

| Grupo | Qué tiene |
|---|---|
| Sin título, para todos los días | Dashboard y Cargas |
| Flota | Vehículos, Conductores y Tarjetas |
| Combustible | Estaciones y precios. Tanques propios, si los datos traen tanques. |
| Finanzas | Contabilidad y Reportes |
| Configuración | Reglas |

### Subir datos

Está solo en la portada, porque es parte de la demo. En la vida real los datos llegarían solos.

- **Qué acepta:** un zip con los ocho archivos, aunque estén adentro de una carpeta, o los ocho sueltos. El zip se abre en el navegador. Los reconoce por su nombre. A los demás los nombra y no los abre.
- **Qué revisa:** que estén los archivos y las columnas que usa. Si falta algo, no carga nada, dice qué falta y conserva los datos anteriores.
- **Qué tolera:** archivos y columnas de más, archivos con encabezado y sin filas, y la falta de `fleet_weeks.csv`, que ninguna pantalla usa.
- **Zip que no puede usar:** dañado, con contraseña, de más de 300 MB o con dos juegos de archivos. Dice cuál es el problema y conserva los datos anteriores.
- **Filas que no puede leer:** las saltea y dice cuántas fueron y en qué archivo. Cuáles y por qué (V6).
- **Lo que no conoce** (reglas, tipos de aviso, columnas, archivos, estados): lo nombra y dice qué pasa si se ignora. Se elige **Ignorar y seguir** o **Copiar pedido de cambio**, un prompt listo para pedir que se sume. Si conoce todo, el botón dice solo **Seguir**. Las reglas que no puede controlar quedan a la vista en Reglas.
- **Otra moneda:** esos importes quedan fuera del total, con aviso.
- **Flotas sin vehículos ni cargas:** lo aclara. En los datos de ejemplo pasa con F06 a F12.
- **Cómo reemplaza:** revisa los archivos nuevos, avisa qué se va a borrar, pide confirmar y reemplaza todo. No mezcla datos, porque un mismo código, como F01, puede ser otra flota.

### Vista del Conductor

Se presenta como una pantalla más de la app de Clara que ya usa, no como una app nueva. La conexión con esa app no se construye.

1. Ve su vehículo, su tarjeta y su límite.
2. Ve una estación ya elegida, con su precio, si está permitida y si tiene un precio negociado vigente. **Cambiar estación** muestra las otras de la zona y un buscador para el resto. Elegir la más cercana con el GPS del celular está en [Próximas mejoras](#7-próximas-mejoras-y-roadmap).
3. Ingresa litros, importe y odómetro. También puede escribir un mensaje o hablar. La app muestra qué entendió, el conductor lo confirma o lo corrige, y recién ahí se envía. Hay una voz de ejemplo, simulada, para probarlo sin micrófono.
4. Recibe la respuesta. Si se rechaza, dice por qué y qué puede hacer.
5. Si el rechazo admite una excepción, puede tocar **Pedir autorización** y elegir un motivo. Queda en "Esperando respuesta" hasta que contesta el Admin.
6. Sin señal, el celular revisa el pedido con los datos que tenía y dice "Puedes cargar" o "No cargues aquí". Nunca dice que está aprobado. El pedido queda guardado y se envía solo al volver la señal. Si el conductor ya pagó, se une a ese pago.

**Elige un caso** está al lado del celular y ofrece diez pedidos ya completos. Al tocar uno cambian el conductor, el vehículo y la tarjeta, y solo falta tocar "Pedir carga". En el celular, la lista va arriba y se pliega.

| Resultado | Caso | Con los datos de ejemplo |
|---|---|---|
| Se aprueba | Un pedido normal | Carla Farias, V177 |
| Se aprueba | Odómetro menor al anterior, con un aviso al Admin | Ana Nunes, V150 |
| Se aprueba | Precio negociado vencido: paga el precio de lista | Ana Pires, V146 |
| Se rechaza; puede pedir autorización | Supera el límite de la tarjeta | Tânia Ramos, V143 |
| Se rechaza; puede pedir autorización | Una estación bloqueada | Bruno Campos, V166 |
| Se rechaza; puede pedir autorización | La tercera carga del día | Ana Esteves, V117 |
| Se rechaza, sin excepción | Más litros que el tanque | Bruno Lima, V134 |
| Se rechaza, sin excepción | Una tarjeta bloqueada | Fábio Campos, V167 |
| Se rechaza, sin excepción | Un vehículo retirado | Gisele Queiroz, V123 |
| Espera la señal | Sin señal en la estación (simulado) | Carla Pires, V137 |

- **De dónde salen:** la app los busca en los datos cargados, con sus reglas originales. Con otros datos encuentra otros ejemplos, y no muestra los que no existen.
- **Qué queda anotado:** cada caso muestra su respuesta, también la del Admin. Tocarlo vuelve a ese pedido. **Probar otro caso** lleva al próximo sin probar. **Probar otra vez** completa el mismo pedido, y el anterior se reemplaza recién al enviar el nuevo.
- **Verlo como Admin** abre el pedido en la vista del Admin, aprobado o rechazado.
- **La tercera carga del día:** la app hace antes las otras dos, más temprano ese mismo día, y lo dice. El Admin las ve en Cargas.
- **Si el Admin cambió una regla** y la respuesta ya no es la misma, el caso lo aclara.
- **Probar con otro conductor** busca a cualquiera de los que tienen tarjeta y vehículo, para hacer un pedido desde cero. **Empezar de nuevo** borra solo los pedidos hechos en la demo.

### Vista del Admin

| Sección | Qué muestra | Qué puede hacer |
|---|---|---|
| **Dashboard** | Qué hay que resolver, las cinco cargas más urgentes y el resumen del gasto | Tocar un número y ver qué lo forma. Abrir una carga urgente para revisarla. |
| **Cargas** | La lista, con el estado y el motivo de cada una | Filtrar por estado, flota y período. Pedir el recibo que falta (envío simulado). |
| **Detalle de una carga** | Pedido, decisión, cobro, ajustes, recibo dibujado como ticket y factura. La compra al lado de sus comprobantes. Distancia a la estación, hora de la señal, odómetro y precio pagado contra el negociado. | Contestar una carga dudosa, o aceptar el vehículo sugerido. Autorizar o no un pedido. Ir al vehículo, al conductor, a la tarjeta o a la estación, y volver. Marcar la compra como revisada, que no cambia su estado. |
| **Vehículos** | La lista y la página de cada uno: resumen, cargas, pedidos nuevos, tarjetas y conductores, y sus datos | Buscar por placa, modelo o conductor. Filtrar por modelo, combustible, estado o sin tarjeta. Retirar un vehículo o volver a activarlo. |
| **Conductores** | La lista y un panel con sus cargas, sus pedidos nuevos y sus tarjetas, y cuánto gastó con cada una | Buscar por nombre, placa o tarjeta. Filtrar por turno, sin vehículo, sin tarjeta o con tarjeta compartida. |
| **Tarjetas** | La lista y la página de cada una: tipo, conductor, vehículo, estado, límite, gasto en el tiempo y cargas | Buscar y filtrar por tipo, estado, compartida o sin uso. Cambiar el límite. Bloquear o desbloquear. |
| **Estaciones y precios** | La lista y la página de cada una: precio de lista, negociado con su vencimiento, cargas, litros, gasto, lo que cobró de más y qué flotas la bloquean | Buscar por nombre o ciudad. Filtrar por combustible, precio o bloqueo. Agregar o quitar un combustible, y cambiar o renovar un precio negociado. |
| **Contabilidad** | Cargas listas, para revisar, esperando documentos y esperando cobro, con sus días de espera, y las diferencias para reclamar | Exportar los asientos contables. Volver a descargar un archivo ya exportado o devolver sus cargas a la lista. Ver todas las de un grupo. Anotar que una estación ya devolvió la diferencia. |
| **Reportes** | Una vista previa de todas las transacciones | Descargarlas en CSV, por flota y período |
| **Reglas** | Todas las reglas de una flota | Cambiar un valor, bloquear o permitir una estación y aplicarlo a otras flotas |
| **Costos** | Combustible, taller y peajes, adentro de Vehículos, de Conductores y de Reportes | Ver qué gastos forman cada total. Ordenar por costo. Asignar un vehículo a las cargas que no lo tienen. |
| **Tanques propios** | Lo que había, entró, salió, debería quedar y se midió | Registrar una entrada, una salida o los litros medidos |

### Dashboard

| Tarjeta | Qué muestra | Con los datos de ejemplo | ¿Cambia con el período? |
|---|---|---|---|
| **Qué tengo que resolver** | Pedidos que esperan autorización. Van primeros, porque hay alguien en la estación. | Solo hay si se piden en la demo | No |
| | Para revisar | 25 cargas, R$ 25.974,54 | No |
| | Esperando documentos | 4 cargas, R$ 4.629,37. Otras 3 esperan el cobro. | No |
| | Tanques con problema | 1 | No |
| | Las más urgentes: hasta cinco, con el motivo, los días que pasaron y un botón | Las cinco más viejas para revisar | No |
| | Listas para contabilizar | 288 cargas, R$ 246.561,83 | No |
| **Resumen** | Gasto en cargas | R$ 277.165,74 en 317 cargas | Sí |
| | Precio por litro, por combustible | Diésel S10 R$ 6,08 · Gasolina R$ 6,21 · Etanol R$ 4,25 | Sí |
| | Vehículos con cargas | 85 de 85 | Sí |
| | Gráficos de gasto en el tiempo y mayor gasto | Más abajo | Sí |

**Cómo se calcula cada métrica**

- **Gasto en cargas:** cobros más ajustes, sin contar los repetidos. No entran las anuladas (2), las que no tienen cobro (3) ni los pedidos nuevos. Incluye R$ 102,91 de compras de tienda, y por eso no se llama "gasto en combustible".
- **Precio por litro:** importe dividido por litros, de los renglones de combustible del recibo. No es un promedio de precios. Usa el combustible del recibo: en OP010267 y OP010299 el conductor declaró gasolina y el recibo dice diésel. Entran 219 cargas de diésel, 60 de gasolina y 34 de etanol. Las 4 sin recibo no entran. Con cuatro decimales: 6,0753, 6,2086 y 4,2479.
- **Vehículos con cargas:** los que tuvieron al menos una carga cobrada, sobre los que estaban en uso o cargaron. No cuenta los que solo usan el tanque propio ni las 10 cargas sin pedido, porque no se sabe con seguridad cuál cargó.
- **Lo que no se muestra:** el gasto promedio por carga, porque mezcla camiones y autos, y la comparación con el período anterior, porque hay solo dos semanas.

**Gasto en el tiempo.** Se ve por día o acumulado, según la fecha de la carga. Con más de dos meses, las barras son por semana, y con más de seis, por mes.

| Día de marzo | Gasto del día | Acumulado |
|---|---|---|
| 2 | R$ 36.293,86 | R$ 36.293,86 |
| 3 | R$ 30.298,52 | R$ 66.592,38 |
| 4 | Sin cargas | R$ 66.592,38 |
| 5 | R$ 32.999,81 | R$ 99.592,19 |
| 6 | R$ 35.093,35 | R$ 134.685,54 |
| 7 | R$ 6.120,03 | R$ 140.805,57 |
| 8 | R$ 31.117,43 | R$ 171.923,00 |
| 9 | R$ 20.620,33 | R$ 192.543,33 |
| 10 | R$ 17.103,63 | R$ 209.646,96 |
| 11 | R$ 43.227,88 | R$ 252.874,84 |
| 12 | R$ 24.290,90 | R$ 277.165,74 |
| 13 a 15 | Sin cargas | R$ 277.165,74 |

**Mayor gasto.** Barras por flota. Al tocar una se ven sus cinco vehículos con más gasto. No empieza por vehículo, porque las barras saldrían casi iguales: los tres primeros tienen entre 2,4% y 2,5% del total cada uno.

| Flota | Gasto | Del total | Cargas | Sin vehículo |
|---|---|---|---|---|
| F01 | R$ 87.589,52 | 31,6% | 69 | R$ 1.467,91 |
| F03 | R$ 83.257,58 | 30,0% | 62 | R$ 4.981,42 |
| F05 | R$ 81.439,39 | 29,4% | 61 | R$ 3.026,81 |
| F02 | R$ 12.907,56 | 4,7% | 61 | R$ 530,72 |
| F04 | R$ 11.971,69 | 4,3% | 64 | R$ 401,05 |
| **Total** | **R$ 277.165,74** | **100%** | **317** | **R$ 10.407,91** |

- **La flota de una carga es la de la tarjeta,** porque ahí llega el cobro. En OP010032 y OP010049 el vehículo es de otra flota. Las dos tienen una asignación vigente, así que son normales.
- **"Sin vehículo"** son las 10 cargas sin pedido.
- Una carga con el vehículo en duda se suma al vehículo de su pedido hasta que el Admin la resuelve.

### Período

- Se elige con desde y hasta. Se puede elegir cualquier fecha, y debajo se ve de qué día a qué día hay datos. Si no son las de todos los datos, aparece **Volver a todas las fechas**.
- Al subir otros datos, el período pasa a ser el de esos archivos.
- **Si no hay nada en esas fechas,** la pantalla lo dice, muestra hasta dónde llegan los datos y ofrece "Ver todos los datos". Si los archivos no traen ninguna carga, invita a pedir una como Conductor. No deja descargar un archivo vacío.
- Usa la fecha de la carga, no la del cobro.
- **Lo que hay para resolver se ve siempre,** aunque sea de otra fecha. También los pedidos nuevos, los tanques y las reglas.
- En Contabilidad, el archivo lleva las cargas listas del período, y la app avisa cuántas quedaron afuera.
- Las reglas se calculan con toda la historia: la carga anterior de un vehículo cuenta aunque sea de antes del período.
- Para comprobarlo: del 9 al 15 de marzo son R$ 105.242,74 en 116 cargas y 79 de 85 vehículos, con diésel a R$ 6,10, gasolina a R$ 6,23 y etanol a R$ 4,27.

### Lista de cargas

| Filtro | Qué significa | Cargas |
|---|---|---|
| **Todas** | Incluye las 2 anuladas | 322 |
| **Para revisar** | El Admin tiene que contestar algo | 25 |
| **Esperando documentos** | Falta el recibo o la factura. Se le puede pedir el recibo al conductor. | 4 |
| **Esperando cobro** | La compra se autorizó y el cobro todavía no llegó. No hay que hacer nada. | 3 |
| **Listas** | Se pueden contabilizar | 288 |
| **Exportadas** | Ya salieron en un archivo de asientos. El filtro aparece cuando hay alguna. | 0 al empezar |

- **En las cargas del historial** se muestran los hechos, por ejemplo "Se pagó igual. El vehículo estaba retirado desde el 10/3". No se dice que la app las hubiera rechazado: eso no ayuda a decidir qué hacer hoy.
- **Los pedidos nuevos** aparecen arriba de todo, marcados como "Nuevo", con "Aprobada" o "Rechazada".
- **Al elegir "Para revisar"** aparecen los motivos, y cada uno filtra la lista.
- **Cobro, recibo y factura** tienen una ayuda con su nombre en Brasil: el recibo es "comprovante" o "cupom" y la factura, "nota fiscal eletrônica (NF-e)". La ayuda no dice reglas fiscales.

### Exportar los asientos contables

- **El botón** dice "Exportar asientos contables" y aclara que en México se llaman pólizas.
- **Al exportar,** se descarga el archivo y sus cargas pasan de "Listas" a "Exportadas". Si la descarga falla, nada cambia.
- **"Ver el archivo"** solo lo muestra.
- **Historial de exportaciones:** archivo, fecha, quién lo hizo, cantidad de cargas e importe. Se puede descargar otra vez el mismo archivo.
- **"Devolver a la lista"** es para un archivo que no se cargó en el sistema contable. Se hace con todo el archivo o con una sola carga, y pide confirmar.
- **Las que vuelven** quedan con la nota "Ya exportada antes", y Contabilidad avisa cuántas son.
- **Una carga exportada no se puede cambiar.** Para corregir una respuesta, primero se devuelve a la lista.

### Reportes

- **Es un archivo CSV con una fila por transacción,** de la más nueva a la más vieja: 322 con los datos de ejemplo, por R$ 277.165,74.
- **Cada fila es una carga completa,** y se va completando: un pedido aprobado sale sin cobro y, cuando se paga, es la misma fila con el importe cobrado. La pantalla lo explica y avisa que la tabla sigue hacia la derecha.
- **Entra todo:** lo que está listo, lo que tiene problemas y los pedidos nuevos, también los rechazados. En los datos de ejemplo no hay compras rechazadas, porque el sistema actual aprobó todas.
- **Respeta la flota y el período** elegidos.
- **Trae 19 columnas:** fecha, hora, carga, placa, vehículo, conductor, tarjeta, estación, ciudad, combustible, litros, odómetro, importe, cobrado, decisión, comprobantes, flota, centro de costos y clave de la factura.
- **También está el costo por vehículo y por conductor,** con su archivo, en el orden que se ve en pantalla.
- **La descarga en Excel** está pendiente.

### Cambios en vehículos, tarjetas y estaciones

- **Valen para los pedidos nuevos.** Lo que ya se decidió o se pagó no cambia.
- **Llevan un motivo,** y la ficha muestra quién lo cambió y cuándo.
- **Retirar un vehículo o bloquear una tarjeta** hace que sus pedidos nuevos se rechacen. Las dos cosas se pueden deshacer.
- **El precio de lista lo pone la estación,** así que se ve y no se edita. El negociado rige desde la fecha elegida y es el que ve el conductor.
- **Sin tarjeta:** son ocho vehículos. Seis son tractores de patio, que cargan del tanque propio. Los otros dos, V131 y V167, tienen la tarjeta bloqueada.
- **Sin vehículo en uso:** son dos conductores, D123 y D140. La lista sale de las asignaciones, así que no se ve a quien nunca tuvo una.

### Contador (pendiente)

- **El Contador** usa las pantallas del Admin, sin los botones que cambian algo. Descarga los asientos y las transacciones. No autoriza, no resuelve y no edita.

Los roles siguen los que Clara describe en [la página de Clara Fleet](https://www.clara.com/fleet): el Admin equivale al dueño de la cuenta y el Contador, a quien lleva los libros.

### Estilo

- Azul de la [demo en español de Clara Fleet](https://www.clara.com/es-mx/fleet/demo/mobility/vehicles), porque muestra cómo se va a ver la sección de flotas. Los gráficos van en verde, `#007c80`.
- Dos grises se oscurecieron para que se lean mejor.
- Los valores están en [Estilo azul](06_Estilo_azul_variables.md) y el resto, en la [Guía de diseño](05_Guia_de_diseno_Clara.md).
- No se copiaron las ilustraciones, los textos ni el código de Clara.

## Apéndice C. Reglas de decisión

### Las que rechazan

| Regla | Valor en los datos | ¿Admite excepción? | Por qué | Cargas |
|---|---|---|---|---|
| Litros por carga | Hasta el 100% del tanque | No | Esos litros no entran. El conductor corrige el pedido. | 3 |
| Estación bloqueada | Una por flota | Sí | Puede ser la única cerca | 3 |
| Cargas por día y vehículo | Hasta 2 | Sí | Puede ser un viaje largo | 1 |
| Límite de la tarjeta | El de cada tarjeta, por carga | Sí | El Admin puede cambiar ese límite | 5 |
| Tipo de compra | Los permitidos en cada tarjeta | No | La tarjeta es solo para combustible | 2 |
| Tarjeta bloqueada | | No | Puede estar perdida o robada | 2 |
| Vehículo retirado | | No | Primero hay que corregir el estado del vehículo | 2 |
| **Total** | | | | **18** |

Las tres primeras son las 7 cargas que rompían una regla marcada "bloquear". Las otras 11 van contra algo que la empresa ya había configurado. De las 18, 9 admitirían una excepción.

### Las que solo avisan

| Regla | Cuándo avisa | De dónde sale | Cargas |
|---|---|---|---|
| Rendimiento | Menos del 60% o más del 170% de los km por litro esperados | Empresa | 10 |
| Distancia a la estación | Más de 5 km, con una ubicación de 30 minutos o menos | Empresa | 4 |
| Tiempo entre cargas | Menos de 4 horas | Empresa | 2 |
| Importe alto | Más de R$ 2.900 en F01, F03 y F05, y de R$ 560 en F02 y F04 | Empresa | 2 |
| Combustible | Distinto al del vehículo | App | 2 |
| Asignación | La tarjeta no corresponde a ese vehículo, conductor y turno | App | 2 |
| Odómetro | Marca menos que en el pedido anterior | App | 3 |
| Sin pedido | El conductor no lo mandó | App | 10 |
| Pedido tarde | Llegó cuando la red ya había decidido | App | 4 |
| **Suma de motivos** | | | **39** |

- **Son 35 cargas y no 39,** porque OP010238, OP010253, OP010282 y OP010296 tienen dos motivos. No cuenta las rechazadas, aunque también tengan un aviso.
- **Precio mayor que el negociado:** pasa en 4 cargas. Se sabe después de pagar, con el recibo. Se muestra en la carga, pero no cuenta como aviso de la decisión.
- **Tanque propio:** avisa con más de 60 litros de diferencia. Solo F01 y F03 tienen tanque.
- **Importe alto:** la empresa lo marcó "revisar" y no "bloquear", así que la carga pasa.

### Cómo se calculan

- **Qué se sabía al decidir:** solo se usa lo disponible en ese momento, según `available_at`. En el historial, ese momento es la autorización de la red. En un pedido nuevo, es el pedido.
- **Varios motivos:** se muestran todos. Con uno que rechace, la carga se rechaza.
- **Qué flota manda:** la de la tarjeta.
- **Vigencia:** cada carga se controla con la regla de su fecha. El importe alto cambió el 9 de marzo de 2026. Antes era R$ 3.200 en F01, F03 y F05, y R$ 620 en F02 y F04.
- **Rendimiento:** kilómetros desde el pedido anterior, divididos por los litros de este. No se evalúa en la primera carga del vehículo ni si el odómetro retrocede. Es una estimación, porque no se sabe si el tanque se llenó cada vez.
- **Distancia:** usa la última ubicación conocida al decidir. Sin una reciente no se controla, y el pedido lo dice.
- **Pedidos nuevos:** llevan la fecha y la hora del cierre de los datos. A esa hora, 35 de los 85 vehículos tienen una ubicación reciente, y casi todos están lejos de una estación. Para ver una carga sin avisos conviene elegir otro vehículo.

### Cambiar una regla

| Se edita | No se edita |
|---|---|
| Cargas por día, horas entre cargas, litros contra el tanque, distancia, importe alto y kilómetros por litro | Tipo de compra: depende de cada tarjeta. Un vehículo se retira y una tarjeta se bloquea en su página. |
| Bloquear o permitir una estación | Si una regla rechaza o avisa |
| El límite de cada tarjeta | Qué rechazos admiten una excepción |
| | La tolerancia del tanque propio |

- Vale para los pedidos nuevos de esa flota. Cada pedido guarda la regla y el valor con que se decidió.
- Se puede aplicar a otras flotas. Ninguna viene marcada, y se ve el valor actual de cada una. En estaciones se suma o se saca solo esa, sin reemplazar la lista.
- No acepta valores imposibles, y se puede volver al valor original.
- Al subir otros datos, los cambios se borran.
- La acción de cada regla viene en `policies.csv`, así que con otra carpeta una regla puede pasar de avisar a rechazar.
- Falta mostrar qué cargas del período habrían cambiado con otro valor. No tiene una versión asignada.

### Autorizar una excepción

1. El conductor toca **Pedir autorización** y elige un motivo.
2. Al Admin le aparece primero: quién es, en qué estación está, cuánto pide y por qué se rechazó.
3. El Admin autoriza o no, con un motivo.
4. El conductor ve la respuesta en los dos casos.

- **Vale para ese pedido:** misma tarjeta, vehículo y estación, y hasta el importe y los litros pedidos. Se usa una vez y vence al terminar el día.
- **Si hay varios motivos,** todos tienen que admitirla.
- **Quedan las dos cosas:** "Rechazada" y la respuesta. La decisión original no se borra.
- **Si el conductor llama por teléfono,** el Admin puede abrir el pedido rechazado y autorizarlo igual.
- **Solo para pedidos nuevos.** Las cargas del historial ya se pagaron.

### Si falta el pedido

Pasa en 14 de las 322 cargas: en 10 nunca hubo pedido y en 4 se hizo sin señal y llegó unas seis horas después. Las 14 pasan con el criterio de la [sección 5](#5-cómo-se-decide-y-se-cierra-una-carga).

- El pedido tardío se une a la carga que ya existe y no genera otro intento de pago.
- La decisión original no cambia.
- Lo que llegó tarde se agrega con dos horas: cuándo ocurrió y cuándo se supo.
- La app revisa la carga de nuevo y avisa si encuentra un problema.
- En los archivos se unen por el número de operación. En un pedido nuevo sin señal, el conductor dice que ya pagó, y el pedido se une a ese pago cuando vuelve la señal.

**Ejemplo, OP010290:**

| Hora | Qué supo la app |
|---|---|
| 14:27 | La red autorizó R$ 1.256,65. Todavía no había pedido. |
| 20:35 | Llegó el pedido, hecho a las 14:25 sin señal |
| 20:41 | Llegó el recibo, sacado a las 14:31 |

## Apéndice D. Cierre, costos y tanques

### Qué da cada etiqueta

| Papeles | Motivo | Cargas |
|---|---|---|
| Coinciden | Los tres importes son iguales | 305 |
| Esperando | Falta el cobro (3), o falta el recibo o la factura (4) | 7 |
| No coinciden | El importe es distinto (2), la misma factura aparece en más de una carga (3) o hay compras de tienda (3) | 8 |
| Sin etiqueta | La carga se anuló | 2 |

| Vehículo | Motivo | Cargas |
|---|---|---|
| Confirmado | Nada lo contradice, o el recibo confirma la placa y el combustible | 307 |
| En duda | No hubo pedido y el recibo no trae placa | 10 |
| En duda | La placa del recibo es de otro vehículo | 3 |
| En duda | El vehículo ya estaba retirado | 2 |

Hay 2 cargas más con el vehículo confirmado que se pagaron con una tarjeta sin asignar: OP010235 y OP010273. También se revisan.

De las 322 salen 17 por los papeles o porque se anularon, 15 por el vehículo y 2 por la tarjeta. Ninguna tiene dos problemas, así que quedan **288 listas**.

### Cómo se resuelve cada caso

| Caso | Pregunta | Respuestas |
|---|---|---|
| Vehículo en duda | ¿Qué vehículo cargó? | Fue este, o fue otro, con un buscador. Si estaba retirado, también "fue este, y sigue en uso". Si no hubo pedido, aceptar el sugerido o preguntarle al conductor (envío simulado). |
| Tarjeta sin asignar | ¿Podía pagar con esta tarjeta? | Está bien por esta vez, asignársela, o no debía usarla. En el último caso ofrece bloquearla. |
| Importe distinto | ¿Qué hacemos con la diferencia? | Reclamar a la estación, o aceptar la diferencia como gasto |
| Factura repetida | ¿De cuál de estas cargas es? | Una de ellas, o ninguna. Se contesta una vez para todas. |
| Compra de tienda | ¿Quién la paga? | La empresa o el conductor |

- Siempre se pide un motivo. Queda registrado qué decía la etiqueta, quién contestó, cuándo y por qué.
- Si falta un documento, la etiqueta cambia sola cuando llega. El Admin le puede pedir el recibo al conductor. En la demo el envío es simulado: queda anotado que se pidió, y el recibo no llega.
- **En las 10 cargas sin pedido la app sugiere un vehículo.** En 7, porque su GPS lo ubica a menos de 500 metros de la estación unos 11 minutos antes del pago. En OP010261 y OP010304, porque el otro que usa esa tarjeta tiene otro combustible u otro turno. Esas 9 llevan seguridad alta. OP010319 lleva seguridad media: hay indicios, no una prueba.
- **Si no hubo pedido y el recibo se leyó mal,** la app tampoco elige el vehículo sola, aunque la placa sea de uno conocido: una letra mal leída puede ser la placa de otro. Pide confirmarlo. Los archivos dicen qué tan bien se leyó cada recibo, de 0 a 1, y la app desconfía por debajo de 0,6. En los datos de ejemplo hay tres por debajo, con 0,31. Los tres tienen un pedido que coincide, así que quedan listos.
- **La sugerencia es una inferencia,** y la pantalla lo dice. No cambia nada hasta que el Admin la acepta.
- **Confirmar un vehículo no toca el recibo ni la factura.** El gasto va al vehículo elegido y el recibo sigue diciendo lo mismo.
- **Factura repetida:** OP010056, OP010169 y OP010270 muestran la misma. El importe y los litros coinciden solo con OP010056, y la app lo dice. Las otras dos quedan esperando la suya.
- **Una diferencia para reclamar** queda en una lista de Contabilidad, con la estación, el importe y los días que pasaron. La app no le avisa a la estación.
- **Si fue otro vehículo,** el costo pasa a ese vehículo.
- **Un aviso de precio, distancia u odómetro** no impide contabilizar.
- **Los cobros que llegan dos veces** con la misma referencia se cuentan una vez y se avisa. Hay 3.

### Asientos

Es un archivo CSV con las cargas listas del período.

- **Las líneas de cada carga suman cero:** el gasto de un lado y la deuda con la línea de crédito del otro. La deuda es siempre lo que se cobró, con sus ajustes. La respuesta del Admin solo decide a qué cuenta va la diferencia.
- **Cada línea lleva** fecha, razón social, centro de costos, carga, vehículo, cuenta, importe y clave de la factura.
- **La razón social y el centro de costos** son los de la flota de la tarjeta. Si el vehículo es de otra razón social, el archivo lo indica. No reparte el gasto entre empresas.
- **Los ajustes** van en líneas separadas del cobro.
- **Las cuentas son de ejemplo,** porque los datos no traen un plan de cuentas.
- **No entran** impuestos, taller, peajes ni tanques.

| Respuesta | Gasto en combustible | Otra línea | Deuda |
|---|---|---|---|
| Aceptar la diferencia (OP010034) | R$ 144,30 | R$ 39,76, gasto sin factura | R$ 184,06 |
| Reclamarla (OP010034) | R$ 144,30 | R$ 39,76, diferencia a reclamar | R$ 184,06 |
| La tienda la paga la empresa (OP010135) | R$ 1.417,62 | R$ 38,61, compras de tienda | R$ 1.456,23 |
| La tienda la paga el conductor (OP010135) | R$ 1.417,62 | R$ 38,61, a cobrar al conductor | R$ 1.456,23 |

La app no reclama ni le cobra a nadie. Deja el importe en una cuenta aparte, para que Finanzas lo siga. "Gasto en cargas" no cambia al resolver, porque muestra lo que se cobró.

### Costos

- **Qué suma:** combustible cobrado con sus ajustes, taller (repuestos y mano de obra) y peajes. En los datos son R$ 277.165,74, R$ 39.621,58 y R$ 2.789,10. Los eventos repetidos se cuentan una vez.
- **Por conductor:** los peajes y el taller no dicen quién manejaba. Se usa el conductor asignado en esa fecha y turno, y se muestra como "Conductor asignado", con una aclaración: los archivos no dicen quién manejaba. Un gasto de taller no significa que esa persona lo haya causado.
- **Litros del tanque propio:** van aparte y sin importe, porque los datos no traen su precio. Los usan seis tractores de patio, tres en F01 y tres en F03: 12.833,2 litros en el período.

### Tanques

Lo que debería quedar es lo que había, más lo que entró, menos lo que salió. Si la diferencia con lo medido supera la tolerancia, el Dashboard avisa y muestra la cuenta.

La app no dice que fue un robo, porque hay una sola medición por tanque. Al registrar una entrada, una salida o una medición, la cuenta se actualiza.

## Apéndice E. Parte técnica

### Cómo está hecho

| Para qué | Qué se usa |
|---|---|
| Pantallas | React con TypeScript, armado con Vite |
| Diseño | Tailwind y shadcn/ui |
| Leer los CSV | Papa Parse |
| Guardar en el navegador | IndexedDB |
| Tres idiomas | i18next |
| Gráficos | Recharts |
| Probar las reglas | Vitest |

- **Dos repositorios:** uno para la app y otro para el sitio que la presenta. Cada uno se publica por separado, en Railway.
- **Sin base de datos:** el servidor solo entrega la app y reenvía a Amplitude qué pantallas y acciones se usan. Los cálculos, los datos subidos y los cambios quedan en el navegador. Si alguien borra los datos del navegador, pierde lo que hizo.
- **Sin clave:** entra cualquiera que tenga el link, y se les pide a los buscadores que no lo muestren. Se le puede poner una clave sin tocar el código.
- **Las reglas y los cálculos** van separados de las pantallas y siempre con pruebas.
- **Ningún código de flota, fecha o carga** va fijo en el código.
- **Se construyó con Claude.** `CLAUDE.md` tiene las reglas de trabajo.

### Requisitos no funcionales

- **Volumen:** tiene que funcionar bien con 500 vehículos. Se probó con 546 vehículos y 36.954 eventos.
- **Celular:** la vista del Conductor se usa completa en 375 px de ancho, sin desplazarse hacia los costados.
- **Idiomas:** portugués, español e inglés. Abre en español y recuerda el elegido. El español usa "tú", porque uno de los mercados es México. Los nombres que vienen en los archivos no se traducen.
- **Privacidad:** los archivos que se suben no salen del navegador. Se cuentan visitas y acciones con Amplitude, sin nombres, textos ni datos de los archivos.
- **Claridad:** un estado nunca se indica solo con color. Lo simulado lleva una etiqueta visible.

Los límites conocidos y cómo se comprobaron los números están en [Checks and limits](checks-and-limits.md), en inglés.

## Apéndice F. Criterios de aceptación

### Lo que tiene que cumplir la versión publicada

1. Abrir la app desde el link, ver qué datos están cargados y subir otros.
2. Subir datos a los que les falta un archivo o una columna, ver cuál es y comprobar que los anteriores siguen.
3. Reemplazar los datos por otros, sin que quede nada de los anteriores.
4. Como Conductor, mandar un pedido que se aprueba y otro que se rechaza, y entender el motivo. Como Admin, encontrar los dos.
5. Pedir autorización para un pedido rechazado, contestarla como Admin y ver la respuesta como Conductor. El siguiente pedido igual se vuelve a rechazar. Si el rechazo no admite una excepción, el botón no aparece.
6. Cambiar un límite, bloquear una estación o editar una regla, y ver que cambia la decisión de un pedido nuevo y no la de los anteriores. Con 2 cargas por día, el tercer pedido se rechaza. Con 3, pasa.
7. Aplicar una regla a otra flota y comprobar que las demás siguen igual.
8. Entrar como Admin y ver primero qué hay para resolver, con su importe, y después el gasto.
9. Cambiar el período y ver que cambian la lista y las métricas, pero que lo que está para revisar sigue a la vista.
10. Ver el gasto por día y acumulado, y qué flotas y vehículos gastan más.
11. Abrir una carga y ver qué se sabía al decidir, qué llegó después, cuánto costó y sus dos etiquetas.
12. Resolver una carga en duda con un motivo, exportar los asientos y comprobar que suman cero y que no hay cargas sin resolver. Sus cargas pasan a "Exportadas", y al devolver una vuelve a "Listas" con la nota "Ya exportada antes".
13. Distinguir qué es real y qué es simulado.
14. Usar la app en portugués, español o inglés.
15. Ver en el Dashboard las cinco cargas más urgentes, con los pedidos que esperan en la estación primero, y abrir cada una con un toque.
16. Pedir el recibo de una carga que lo espera y ver que quedó pedido.
17. Abrir un vehículo y un conductor desde su lista, y llegar desde ahí a sus cargas y tarjetas.
18. Descargar las transacciones y comprobar que hay una fila por carga y que suman lo mismo que el gasto del Dashboard. Un pedido simulado sigue siendo una sola fila, y termina donde dice cada caso de "Simular".
19. Aceptar un vehículo sugerido, y ver por qué se sugirió y con qué seguridad.
20. Retirar un vehículo o bloquear una tarjeta, y ver que un pedido nuevo se rechaza y los anteriores no cambian.
21. Renovar un precio negociado y verlo en la pantalla del Conductor.
22. Buscar y filtrar vehículos, conductores, tarjetas y estaciones, abrir uno y volver a la lista como estaba.
23. Marcar una diferencia para reclamar y anotar cuando la estación la devuelve.
24. Elegir fechas sin datos y ver el aviso, y volver a ver todo con un toque. Con un año de datos, el gráfico se ve por mes.
25. Como Conductor, tocar los diez casos y recibir en cada uno el resultado que anuncia. Pasar a Admin, contestar un pedido y volver al mismo caso con la respuesta.
26. Abrir un vehículo y un conductor, y ver su costo. Los totales coinciden con el [apéndice D](#apéndice-d-cierre-costos-y-tanques).
27. En Joinville, ver 386,1 litros de diferencia, registrar una medición y ver que cambia.
28. Convertir un mensaje o una voz de ejemplo en un pedido, confirmarlo y recibir la respuesta.
29. Pedir sin señal, ver que queda guardado sin decir que está aprobado, y que se envía al volver la señal. Si ya se pagó, no se genera otro pago.

### Los números que tienen que dar

| Qué | Resultado |
|---|---|
| En la pantalla | 25 para revisar, 4 esperando documentos, 3 esperando el cobro y 288 listas |
| En el archivo de Reportes | 322 filas, con R$ 277.165,74 cobrados |
| En la prueba automática de las reglas | 269 aprobadas, 35 con aviso y 18 rechazadas |
| Después de contestar todas las dudosas | 311 listas, 9 esperando un documento y 2 anuladas |

Se prueba también con una segunda carpeta inventada, con otras flotas, fechas y reglas, y resultados calculados a mano.

### Lo que se suma en las próximas versiones

| Versión | Está lista cuando |
|---|---|
| **V3, lo pendiente** | El Contador descarga los asientos y las transacciones, también en Excel, y no encuentra ningún botón que cambie datos. |
| **V5** | Una foto nítida de un recibo completa los litros, el importe y la placa, y la carga deja de esperar ese documento. Una que no se lee bien queda para que la revise una persona. |
| **V6** | Al subir datos se ve qué filas no se pudieron leer y por qué, y se cumplen todos los puntos anteriores. |

### Casos para recorrer

| Caso | Carga | Qué muestra |
|---|---|---|
| Regla de la empresa | OP010286 | Pidió 56,64 litros para un tanque de 48 |
| Límite de la tarjeta | OP010159 | R$ 1.909,43 con un límite de R$ 1.520 |
| Pedido sin señal | OP010290 | La red autorizó a las 14:27 y el pedido llegó a las 20:35 |
| Precio negociado que no se respetó | OP010144 | Tenía R$ 5,93 por litro y se cobró R$ 6,15: R$ 48,69 de más |
| Papeles bien, vehículo en duda | OP010250 | Los tres importes son R$ 1.364,43, pero el vehículo ya estaba retirado |
| Vehículo sugerido | OP010304 | No hubo pedido. Queda uno solo: el otro que usa esa tarjeta trabaja de noche. |
| Tarjeta de otra persona | OP010235 | El vehículo está confirmado. La tarjeta es de otro conductor. |
| Diferencia sin explicar | OP010034 | Se cobraron R$ 184,06. El recibo y la factura dicen R$ 144,30. |
| Diferencia mayor | OP010084 | Se cobraron R$ 1.341,61. El recibo y la factura dicen R$ 1.267,43. |
| Diferencia explicada | OP010186 | Se cobraron R$ 809,03 y un ajuste de R$ 40 lo iguala al recibo de R$ 769,03 |
| Odómetro que retrocede | OP010320 | Marca 48.248 km y el pedido anterior marcaba 49.420 |
| Tanque propio | Joinville | Faltan 386,1 litros, con una tolerancia de 60 |

## Apéndice G. Hallazgos en los datos

Son seis. Hay dos bases que no se mezclan:

- **Base 1:** las 12 flotas completas, semana del 9 al 15 de marzo de 2026. Sale de `fleet_weeks.csv`.
- **Base 2:** una muestra de vehículos de F01 a F05, del 2 al 15 de marzo de 2026. Sale de `events.jsonl`.

El **dato** se puede comprobar en los archivos. La **hipótesis** es una interpretación que falta validar.

### 1. Cuatro flotas explican la mayor parte de los vehículos que no cargan · Base 1

- **Dato:** 386 de 954 vehículos contratados no cargaron en la semana. 270 de ellos, el 70%, están en F09, F10, F11 y F12. F09 y F11 tienen 176 tarjetas entregadas y ninguna primera carga. F12 no recibió tarjetas. En F10, 37 de 40 vehículos cargaron alguna vez, pero solo 4 esa semana.
- **Hipótesis:** son tres problemas distintos: entrega de tarjetas (F12), puesta en marcha (F09 y F11) y uso continuo (F10).
- **A qué llevó:** no entra en la app.

### 2. F03 necesita mucho más trabajo manual · Base 1

- **Dato:** usa 31,1 minutos por vehículo activo, contra 3,4 en el resto de las flotas que cargan (sin F09, F11 y F12, que no tuvieron cargas), y concentra el 67% de los minutos de la semana. Ese trabajo cuesta R$ 3.431,40 por semana.
- **Escenarios:** los archivos no dicen quién paga. Si el ingreso por pagos es de Clara, F03 le deja por semana:

| Quién paga | Lo que le queda a Clara |
|---|---|
| Clara paga el proveedor de datos y el trabajo manual | −R$ 1.388,09 |
| La flota paga el proveedor de datos | −R$ 912,49 |
| La flota paga el trabajo manual | R$ 2.043,31 |

- **Hipótesis:** F03 tiene un proceso manual propio que las demás no tienen.
- **A qué llevó:** automatizarlo quedó afuera, porque no sabemos qué tarea es.

### 3. Un vehículo liviano deja mucho menos que uno pesado · Base 1

- **Dato:** un liviano activo genera R$ 3,63 de ingreso por pagos por semana. Un pesado, sin contar F03, genera R$ 21,02.
- **Escenarios:** según quién pague los costos, a Clara le quedarían entre −R$ 0,78 y R$ 2,43 por liviano, y entre R$ 12,88 y R$ 16,98 por pesado sin F03. También supone que el ingreso es de Clara. No incluye riesgo de crédito, venta ni soporte.
- **Hipótesis:** solo con el 1,1% del combustible, un liviano deja menos que un pesado. Con un fijo por vehículo se puede empezar por flotas livianas y mixtas.
- **A qué llevó:** no cambia la app. La [propuesta comercial](https://clara-fleet.up.railway.app/case/go-to-market/) empieza por flotas livianas que ya son clientes de Clara y deja las pesadas para después. El precio de lista es de MXN 45 o R$ 10 al mes por vehículo activo, y se bonifica si la empresa paga con Clara sus demás gastos, desde MXN 4.500 o R$ 1.000 al mes por vehículo. Se apoya en fuentes públicas y supuestos propios, no en estos datos.

### 4. El sistema actual aprobó cargas con motivos para frenarlas · Base 2

- **Dato:** aprobó las 322 cargas. **7** rompían una regla que la empresa había marcado como "bloquear" en `policies.csv`.
- **Criterio de la app:** otras **15** tienen algo que no cierra, aunque no hay una regla en `policies.csv`. En 11, el dato ya estaba cargado por la empresa: límite de la tarjeta, tipo de compra, tarjeta bloqueada o vehículo retirado. En las otras 4, el aviso lo suma la app: combustible o asignación. En total son 22, el 7%.
- **Hipótesis:** el sistema actual no aplica las reglas antes de pagar. También puede ser que no estuvieran cargadas o que alguien haya aprobado una excepción. No prueba fraude ni mide una pérdida.
- **A qué llevó:** a decidir antes del pago. La app rechaza las 7 y 11 de las otras 15. Las 4 restantes solo generan un aviso. Con los demás motivos del [apéndice C](#apéndice-c-reglas-de-decisión), las cargas con aviso son 35.

### 5. Casi 2 de cada 3 cargas se hacen sin precio negociado · Base 2

- **Dato:** en 200 de 310 cargas, la estación no tenía un precio negociado vigente: en 198 no figura ninguno y en 2 ya había vencido.
- **Cálculo:** al mejor precio negociado ese día en la misma ciudad, la flota habría gastado hasta **R$ 7.134** menos. Es un máximo teórico, porque no descuenta desvíos. El ahorro sería de la flota, no un ingreso de Clara.
- **Hipótesis:** el conductor elige dónde cargar sin saber qué estación tiene precio negociado.
- **A qué llevó:** el Conductor ve el precio negociado antes de pagar, y el Admin ve los precios con su vencimiento.

### 6. Faltan 386,1 litros en el tanque propio de Joinville · Base 2

- **Dato:** es un tanque de la empresa, que usa la flota F03 y no se paga con tarjeta. Había 6.900 litros, entraron 9.000 y salieron 6.299,3. Deberían quedar 9.600,7 y se midieron 9.214,6. La tolerancia de la empresa es de 60 litros. En el tanque de Campinas, que usa F01, faltan 34, dentro de lo aceptado.
- **Hipótesis:** puede ser un despacho sin registrar, un error de medición o una pérdida. Con una sola medición por tanque no se puede saber.
- **A qué llevó:** al aviso del Dashboard y a la sección Tanques propios de la V3.

### Cuidados al usar estos números

- Las 12 flotas pertenecen a tres razones sociales del mismo grupo, Serra Alta. No representan al mercado.
- F06 a F12 no traen detalle de vehículos ni de cargas.
- El ingreso por pagos es siempre el 1,1% del combustible. Los archivos no dicen quién lo cobra.

## Apéndice H. Fuentes y glosario

### Los ocho archivos

| Archivo | Qué trae | Filas | Con qué se conecta |
|---|---|---|---|
| `fleets.csv` | Flotas: razón social, centro de costos, vehículos contratados y crédito | 12 | Es la base: los demás llegan a ella por la flota |
| `vehicles.csv` | Una muestra de vehículos de F01 a F05: placa, combustible, tanque y fecha de retiro | 91 | Flota |
| `credentials.csv` | Tarjetas: estado, límite por carga y tipos de compra permitidos | 85 | Flota |
| `assignments.csv` | Qué conductor usa qué tarjeta y qué vehículo, en qué turno y fechas | 96 | Tarjeta y vehículo. Es la única lista de conductores. |
| `sites.csv` | Estaciones y tanques propios, con precio de lista y precio negociado por combustible | 38 | Eventos, por sitio y combustible |
| `policies.csv` | Reglas de la empresa por flota, con su acción y vigencia | 57 | Flota, y estación si la regla la bloquea |
| `fleet_weeks.csv` | 13 semanas de uso, ingreso y costos | 156 | Flota. La app no lo usa. |
| `events.jsonl` | Todo lo que pasó: pedidos, autorizaciones, cobros, recibos, facturas, ubicación, taller, peajes y tanques | 6.159 | Flota, vehículo, tarjeta y sitio, cuando la fuente los conoce |

**Cómo se arma una carga.** El pedido, la autorización, el cobro, los ajustes, el recibo y la factura comparten un número de operación, como OP010290. Taller, peajes y ubicación se unen por vehículo. Los movimientos de un tanque se unen por sitio.

**Cuidado con los repetidos.** 11 eventos llegaron dos veces y se cuentan una sola vez.

### Glosario

| Término | Qué significa aquí |
|---|---|
| **Ajuste** | Corrección de un cobro ya hecho |
| **Asiento** | Registro contable de un gasto |
| **Autorización** | El sí o no antes de pagar. Reserva el importe, pero todavía no es el cobro. |
| **`available_at`** | Cuándo se pudo saber algo. `occurred_at` es cuándo pasó. Difieren si no había señal. |
| **Carga** | Una compra de combustible, desde el pedido hasta la factura |
| **Cobro** | El importe final que llega por la red de tarjetas. En inglés, *clearing*. |
| **Factura** | El documento electrónico que informa la autoridad fiscal |
| **Línea de crédito** | Lo que la empresa puede gastar y después devuelve. |
| **Odómetro** | El cuentakilómetros del vehículo |
| **Papeles y Vehículo** | Las dos etiquetas que la app le pone a cada carga. Ver la [sección 5](#5-cómo-se-decide-y-se-cierra-una-carga). |
| **Patio** | El predio de la empresa, donde están sus tanques y sus tractores internos |
| **Precio negociado** | Precio por litro acordado con una estación, con fecha de vencimiento |
| **Recibo** | El comprobante de la estación, leído de una foto |
| **Rechazada** | Una carga o un pedido que la app no deja pasar. "Bloqueada" se usa solo para tarjetas y estaciones, y "bloquear" es la acción que la empresa pone en sus reglas. |
| **Sistema contable** | Donde la empresa lleva su contabilidad. También se lo llama ERP. |
| **Tipo de compra** | Lo que permite una tarjeta, por ejemplo combustible |
| **Tolerancia** | La diferencia de litros que la empresa acepta en un tanque |

## Apéndice I. Los nueve puntos, versión por versión

Las cuatro versiones están publicadas. De la V3 quedan pendientes el rol Contador y la descarga en Excel. La V5 suma la foto del recibo al punto 3. La V6 no aparece porque no suma nada nuevo a estos puntos.

| # | Punto del caso | V1 | V2 | V3, parte 1 | V3, parte 2 | V4 |
|---|---|---|---|---|---|---|
| 1 | Vehículos, conductores y tarjetas | Límite de cada tarjeta | Sección Flota y estaciones bloqueadas | Un lugar propio en el menú, ficha de cada uno, buscadores y filtros, bloquear una tarjeta y retirar un vehículo | | |
| 2 | Aprobar o rechazar antes del pago | Decisión con su motivo | Excepciones y cambio de reglas | El pedido que espera va primero, con el motivo del conductor | | |
| 3 | Cobro, recibo y factura | Dos etiquetas marcan lo que no cierra | El Admin lo resuelve | Las más urgentes en el Dashboard, pedir el recibo que falta, vehículo sugerido y lista de reclamos | | |
| 4 | Ubicación y odómetro | Avisos si algo no cierra | | | Distancia, hora de la señal y odómetro en cada carga, y lo último de cada vehículo | |
| 5 | Precios negociados | El conductor los ve antes de pagar. Aviso si se cobró de más. | El Admin los ve con su vencimiento | Página de cada estación, para renovar o cambiar precios y ver lo que cobró de más | Precio pagado contra el negociado en cada carga | |
| 6 | Costo por vehículo y conductor | | | | Combustible, taller y peajes | |
| 7 | El conductor en el celular | Formulario | | | | Mensaje, voz y sin señal |
| 8 | Asientos para el sistema contable | | Archivo de asientos | Archivo con todas las transacciones | Costo por vehículo y por conductor, en un archivo. Pendiente: Excel. | |
| 9 | Tanques propios y patio | | Aviso en el Dashboard si lo medido no coincide | | Sección Tanques propios, con entradas, salidas y mediciones | |

El estado de cada punto, y qué es simulado, está en la [sección 2](#qué-pidió-el-caso-y-dónde-está-resuelto).
