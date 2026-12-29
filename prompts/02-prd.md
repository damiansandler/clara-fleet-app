# 2. Definir el producto

### Achicar la propuesta de otro agente
**Pedido:** (seguido del texto completo de la propuesta)
> En base a todo lo que vos has analizado, en base a esas conclusiones, en base a la consigna de Clara (lo que me pidieron) y en base a esta propuesta de MVP que me sugirio otro agente, que me sugeris vos?

**Resultado:** sirvió. Quedó el foco, seguir una carga de punta a punta, con menos alcance.
**Qué cambiamos:** el panel interno para Clara salió con una pregunta:
> espera, un panel para Clara se escapa del scope?

### El PRD, respondiendo de a poco
**Pedido:**
> Te voy respondiendo para ir armando un PRD en md ok?

**Resultado:** sirvió. Cada punto quedó marcado como decidido o propuesto, para no confundir una idea de Claude con una decisión.

### Dos roles
**Pedido:**
> me parece que debemos tener 2 Roles de usuarios: Admin que es el Gerente de la Flota y Conductor. Lo que me queda duda es si no deberiamos tener un Rol: Finanzas tmb?

**Resultado:** sirvió. Quedaron Admin y Conductor. Finanzas quedó como una sección del Admin, para más adelante.

### Comparar el PRD con la consigna
**Pedido:**
> chequeaste que el PRD cubra todo lo que pide la consigna de Clara?

**Resultado:** falló lo anterior.
**Qué pasó:** el PRD se había dado por completo. Al compararlo frase por frase, de los nueve puntos de la consigna solo tres estaban completos.
**Qué cambiamos:** se sumaron seis cambios.

### Cambiar los datos sin tocar el código
**Pedido:**
> Este prototipo admite subir la data de las flotas no? y que si me pasan otra data, se pueda subir tmb?

> la idea seria tener un boton de upload y ahi subis los datos

**Resultado:** sirvió. De acá sale que ningún código de flota, fecha o carga esté fijo en la app.

### Con qué trabajar
**Pedido:**
> y no usar nada? y usarte solo a ti? que pro y cons tiene para esto?

**Resultado:** cambió la recomendación.
**Qué pasó:** Claude había recomendado usar un framework de agentes. Al preguntarle por la opción de no usar ninguno, le pareció mejor para este caso.
**Qué cambiamos:** solo Claude, con un `CLAUDE.md` corto.

### Feedback de otro agente sobre el PRD
**Pedido:** (extracto)
> Una carga puede tener importes coincidentes y aun así quedar pendiente de imputación. Definí dos estados independientes:
> - Estado documental: ¿el cargo neto, el recibo y la factura coinciden?
> - Estado de imputación: ¿hay evidencia suficiente para asignar el gasto al vehículo correcto?
>
> Revisá la cifra de 292 cargas listas para contabilizar con este criterio. Hasta recalcularla, marcala como pendiente de verificación.

**Resultado:** encontró dos errores del PRD.
**Qué pasó:** el PRD daba por listas 6 cargas con dudas sobre el vehículo. Tampoco distinguía el pedido guardado sin señal del pago que ya había decidido la red.
**Qué cambiamos:** cada carga lleva dos etiquetas, Papeles y Vehículo, y las listas pasaron de 292 a 286. Antes de aceptarlo, hubo que pedir otra explicación:
> neceisto que me expliques cada punto porque no entendi bien

### Un plan por versiones
**Pedido:**
> actualiza el PRD, suma el recorrido, tmb propone una primera version para que salga hoy, y luego mañana voy sumando mas cosas, se te ocurre un plan incremental?

**Resultado:** sirvió. La primera versión es chica pero completa: subir datos, pedir una carga y entender la decisión.

### Un PRD demasiado largo
**Pedido:** (extracto)
> es un monton, tiene muchas secciones demasiado detallado, como el historial de cambios, el recorrido de las pantallas, entregas de la consigna. Es un PRD para un agente de AI creo pero no para un humano. Estaba pensando en hacer dos versiones una mas amigable reducida y otra mas larga, pero tal vez para no mabejar dos versiones, podemos tener una sola, y todo lo relevante primero, y en Apendice todo lo que sobra

**Resultado:** falló la versión larga.
**Qué pasó:** servía para construir, pero nadie la iba a leer entera.
**Qué cambiamos:** siete secciones para leer y el detalle en apéndices. Las decisiones de producto, que estaban en otro archivo, pasaron a ser el primero. Después se sumó un resumen del caso y una tabla con dónde está resuelto cada punto.
