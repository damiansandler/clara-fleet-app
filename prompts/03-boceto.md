# 3. Boceto navegable

### Aprender el estilo de la demo pública de Clara
**Pedido:**
> tengo un portal de demo de Clara abierto en mi browser, vos podrias tomar el control por mi, analizar todas las paginas, aprender los estilos de UX/UI, features, etc? para luego poder incoporar por lo menos la guia de diseño? y luego tal vez algu nfeature?

**Resultado:** sirvió en parte.
**Qué pasó:** no pudo usar el navegador ya abierto, así que recorrió la demo pública en otro. Muchas pantallas eran capturas fijas.
**Qué cambiamos:** la [guía de diseño](../docs/05_Guia_de_diseno_Clara.md) dice qué se vio, qué se vio a medias y qué no. Se usan los valores del estilo, con componentes propios. No se copió código, textos ni ilustraciones.

### Un boceto antes de construir
**Pedido:**
> vale la pena hacer un prototipo visual antes que empieces a construir? o es el mism oesfuerzo?

**Resultado:** sirvió. Casi todos los cambios de pantalla se hicieron sobre el boceto, sin tocar código de la app.

### Un hueco en el recorrido
**Pedido:**
> y el flujo seria, el tipo llama por telefono al Admin y le pide que la autorice?

**Resultado:** mostró que faltaba un paso. "Pedir autorización" quedó para la segunda versión.

### La lista de cargas que mareaba
**Pedidos:**
> Que significa el estado: "Habria aprobado"?

> no falta entonces un filtro de "Aprobadas"?

> no entiendo lo de los estados, me maree. Cual es el objetivo de tod oesot?

**Resultado:** falló dos veces.
**Qué pasó:** la lista mezclaba el estado de cada carga con lo que hubiera decidido esta app. Primero se cambiaron los nombres. Después se sumó otra fila de filtros, y fue peor.
**Qué cambiamos:** una sola fila de filtros y un solo estado por carga. La comparación con el sistema actual salió de la app, porque le sirve a quien evalúa y no al gerente.

### Rechazada, no bloqueada
**Pedido:**
> Bloqueda deberia ser rechazada no?

**Resultado:** sirvió. Una carga se rechaza. Bloqueada es solo una tarjeta o una estación.

### Nueve cosas que hacían ruido
**Pedido:** (extracto)
> 4. Que tengo para resolver se centra todo en "Cargas" no en "Vehiculos" ni otra cosa. Tiene sentido eso?
> 6. El problema del "Tanque de Joiville" si suben datos que no tienen esos problemas, apareceria ese card? esta medio raro no?
> 8. Si dejamos "Pedidos neuvos" ese boton que dice: "Entrar como conductor" no iria no?
> 9. 286 de 322 cargas listas que sginficia eso? Las que no estan listas por que es?

**Resultado:** sirvió. El Dashboard quedó con dos grupos: qué hay que resolver y cómo viene el gasto.

### Tarjetas muy chicas y después muy grandes
**Pedidos:**
> Creo que los textos y numeros en las Cards de "Que tengo que resolver" estan como chiquitos no?

> quedo muy grande ahoraa te fuiste al otro extremo

**Resultado:** falló dos veces.
**Qué cambiamos:** el tamaño se tomó de las métricas de al lado, con las tarjetas en una sola fila.

### Pago autorizado junto a un problema
**Pedidos:**
> el pago fue autorizado pero el vehiculo retirado que signifca eso? esta bien?

> que es lo que hay que resolver?

**Resultado:** falló.
**Qué pasó:** el dato estaba bien, pero la pantalla mostraba "Pago autorizado" con una tilde verde al lado del problema.
**Qué cambiamos:** ahora cuenta qué pasó: "Se pagó igual. El vehículo estaba retirado desde el 10/3".

### Cobro, recibo y factura
**Pedidos:**
> cual esl a diferencia entre recibo yfactura?

> dejalo pone un tooltip que explique que es cada uno en brasil

**Resultado:** sirvió. Claude quería esconder esa tarjeta cuando todo coincidía. Se quedó, con una ayuda en cada palabra.
