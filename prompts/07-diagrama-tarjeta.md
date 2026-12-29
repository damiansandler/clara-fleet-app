# 7. El flujo de la tarjeta

Los pedidos a Claude para armar el [flujo de la tarjeta](https://clara-fleet.up.railway.app/case/card-diagram/). "[…]" marca lo que se sacó.

### Que sea interactivo
**Pedidos:**
> […]

**Con qué se construyó:** los datos del caso y fuentes públicas sobre cómo funcionan las tarjetas. La página marca como supuesto lo que los datos no traen: el *settlement* y el pago de la empresa.

**Resultado:** sirvió. Se puede seguir una carga real de los datos, aprobada, rechazada o anulada.
**Qué pasó:** antes de dibujar, Claude comprobó con los datos los números que ya se habían calculado y encontró un error. Los cobros que llegaron dos veces son 5, no 3: dos se repetían con el mismo número de evento.
**Qué cambiamos:** se corrigió el número. También se sumó un paso antes de la autorización, porque 7 de los 18 rechazos necesitan el pedido del conductor.

### Un fondo difícil de leer y un título raro
**Pedido:** (con dos capturas)
> […]
>
> El titulo deberia ser lo que es: el flujo de autorizacion de tarjetas para los fill ups de clara fleet no?
>
> […]
>
> Si es relevante, hace como un enganche, una intro para conectarlo

**Resultado:** fallaron tres cosas de la primera versión.
**Qué pasó:** el fondo cansaba, el título era una conclusión y no decía qué se estaba viendo, y dos gráficos aparecían debajo sin explicar por qué.
**Qué cambiamos:** fondo claro y un título que describe la página. No dice solo "autorización", porque el flujo tiene más pasos. Una intro une los gráficos con el flujo, y cada uno lleva el nombre de su paso.
