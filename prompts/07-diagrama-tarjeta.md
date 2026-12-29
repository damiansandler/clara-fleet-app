# 7. El flujo de la tarjeta

Los pedidos a Claude para armar el [flujo de la tarjeta](https://clara-fleet.up.railway.app/case/card-diagram/). "[…]" marca lo que se sacó.

### Que sea interactivo
**Pedidos:**
> y te pido algo mas, me piden esto:
>
> […] vos podrias hacer ese diagrama?

> y no seria mejor un artifact interactivo que se mueva?

**Con qué se construyó:** los datos del caso y fuentes públicas sobre cómo funcionan las tarjetas. La página marca como supuesto lo que los datos no traen: el *settlement* y el pago de la empresa.

**Resultado:** sirvió. Se puede seguir una carga real de los datos, aprobada, rechazada o anulada.
**Qué pasó:** antes de dibujar, Claude comprobó con los datos los números que ya se habían calculado y encontró un error. Los cobros que llegaron dos veces son 5, no 3: dos se repetían con el mismo número de evento.
**Qué cambiamos:** se corrigió el número. También se sumó un paso antes de la autorización, porque 7 de los 18 rechazos necesitan el pedido del conductor.

### Un fondo difícil de leer y un título raro
**Pedido:** (con dos capturas)
> me parece que en flujo de tarjeta el fondo azul tan oscuro lo hace dificil de leer, capaz algo mas en estos tonos? No se que opinas?
>
> y lo otro el titulo es raro: "Authorization is the only moment Clara can say no"
>
> El titulo deberia ser lo que es: el flujo de autorizacion de tarjetas para los fill ups de clara fleet no?
>
> Despues cual es la ocnexion de eso con esot de la imagen?
>
> Si es relevante, hace como un enganche, una intro para conectarlo

**Resultado:** fallaron tres cosas de la primera versión.
**Qué pasó:** el fondo cansaba, el título era una conclusión y no decía qué se estaba viendo, y dos gráficos aparecían debajo sin explicar por qué.
**Qué cambiamos:** fondo claro y un título que describe la página. No dice solo "autorización", porque el flujo tiene más pasos. Una intro une los gráficos con el flujo, y cada uno lleva el nombre de su paso.
