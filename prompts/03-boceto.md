# 3. Clickable mockup

### Learn the style of Clara's public demo
Asks to go through Clara's demo portal and learn its style, for a design guide.

**Prompt:**
> tengo un portal de demo de Clara abierto en mi browser, vos podrias tomar el control por mi, analizar todas las paginas, aprender los estilos de UX/UI, features, etc? para luego poder incoporar por lo menos la guia de diseño? y luego tal vez algu nfeature?

**Result:** worked in part.
**What happened:** Claude couldn't use the browser that was already open, so it went through the public demo in another one. Many screens were still images.
**What we changed:** the [design guide](../docs/05_Guia_de_diseno_Clara.md) says what was seen, what was partly seen and what wasn't. The app uses the style values with its own components. No code, texts or illustrations were copied.

### A mockup before building
Asks whether a visual prototype is worth it before writing code.

**Prompt:**
> vale la pena hacer un prototipo visual antes que empieces a construir? o es el mism oesfuerzo?

**Result:** worked. Almost every screen change was made on the mockup, without touching the app's code.

### A gap in the flow
Asks whether a rejected driver would have to phone the Admin.

**Prompt:**
> y el flujo seria, el tipo llama por telefono al Admin y le pide que la autorice?

**Result:** it showed that a step was missing. "Ask for authorization" was planned for the second version.

### The confusing list of fill-ups
Three questions about what the statuses mean and what they are for.

**Prompts:**
> Que significa el estado: "Habria aprobado"?

> no falta entonces un filtro de "Aprobadas"?

> no entiendo lo de los estados, me maree. Cual es el objetivo de tod oesot?

**Result:** failed twice.
**What happened:** the list mixed the state of each fill-up with what this app would have decided. First we changed the names. Then we added another row of filters, which made it worse.
**What we changed:** one row of filters and one state per fill-up. The comparison with the current system left the app, because it helps whoever evaluates the product, not the manager.

### Rejected, not blocked
Asks whether "blocked" should be "rejected".

**Prompt:**
> Bloqueda deberia ser rechazada no?

**Result:** worked. A fill-up is rejected. Only a card or a station is blocked.

### Nine things that felt off
Asks about details of the Dashboard that weren't clear.

**Prompt:** (excerpt)
> 4. Que tengo para resolver se centra todo en "Cargas" no en "Vehiculos" ni otra cosa. Tiene sentido eso?
> 6. El problema del "Tanque de Joiville" si suben datos que no tienen esos problemas, apareceria ese card? esta medio raro no?
> 8. Si dejamos "Pedidos neuvos" ese boton que dice: "Entrar como conductor" no iria no?
> 9. 286 de 322 cargas listas que sginficia eso? Las que no estan listas por que es?

**Result:** worked. The Dashboard ended up with two groups: what needs attention and how spending is going.

### Cards too small, then too big
Says the text on the cards is too small, and then that it went to the other extreme.

**Prompts:**
> Creo que los textos y numeros en las Cards de "Que tengo que resolver" estan como chiquitos no?

> quedo muy grande ahoraa te fuiste al otro extremo

**Result:** failed twice.
**What we changed:** the size was taken from the metrics next to them, with the cards in a single row.

### "Payment authorized" next to a problem
Asks what it means that a payment was authorized for a retired vehicle, and what has to be resolved.

**Prompts:**
> el pago fue autorizado pero el vehiculo retirado que signifca eso? esta bien?

> que es lo que hay que resolver?

**Result:** failed.
**What happened:** the data was right, but the screen showed "Payment authorized" with a green tick next to the problem.
**What we changed:** it now says what happened: it was paid anyway, and the vehicle had been retired since March 10.

### Charge, receipt and invoice
Asks how a receipt differs from an invoice, and for a tooltip that explains each one in Brazil.

**Prompts:**
> cual esl a diferencia entre recibo yfactura?

> dejalo pone un tooltip que explique que es cada uno en brasil

**Result:** worked. Claude wanted to hide that card when everything matched. It stayed, with help next to each word.
