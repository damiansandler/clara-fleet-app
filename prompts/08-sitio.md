# 8. El sitio y la página del caso

Los pedidos a Claude para armar el [sitio](https://clara-fleet.up.railway.app) que presenta la app y la [página del caso](https://clara-fleet.up.railway.app/case/). "[…]" marca lo que se sacó.

## El sitio

### Una página que lleve a la app
**Pedido:** (con una captura)
> voy a publicar una pagina como esta: https://www.clara.com/fleet y el boton de "See demo" es el que va a ejectuar nuestra app que venimos haciendo
>
> Anda armando una version de esta pagina de clara fleet, en base a lo que hemos aprendido hasta ahora ok?
>
> llega hasta esa imagen que te paso
>
> O sea Overview, con las secciones de features/beneficios, what is Clara FLeet (en vez de mobility), built for mx and brazil, xplore the app...
>
> usa la estetica de esta pagina: https://www.clara.com/ como referencia (los colores, componentes, etc)
>
> entendido?
>
> o sea vamos a publicar un sitio web de clara fleet y luego una app con la demo?

**Resultado:** sirvió. Los textos y los dibujos se hicieron desde cero, y la página dice que es un prototipo y no un producto oficial. Lo que la app no tiene para México figura como próximo paso.

### Idiomas, sin clave y con movimiento
**Pedidos:**
> me gusto el website que armaste de CLara fleet, si suma español e ingles.
>
> no pongas clave
>
> saca la barrita superior celesite que dice "Prototype"
>
> installa el skill de https://github.com/emilkowalski/skills para hacer una animacion similar a la que tiene clara

> […] podes hacer la landing tmb en portugues mientrs tanto?

**Resultado:** sirvió. El sitio está en tres idiomas y "See demo" abre la app en el que la persona estaba leyendo. El aviso de prototipo pasó al pie.

### Dos errores en el camino
| Qué falló | Qué cambiamos |
|---|---|
| Claude subió el sitio y la app juntos a un repositorio que era solo para el sitio | Se separaron en dos, y se reemplazó lo que se había subido |
| El sitio decía 5 flotas y 85 vehículos, y la portada de la app, 12 y 91 | Se corrigió el sitio en los tres idiomas |

## La página del caso

### Todo en un solo lugar
**Pedido:** (extracto)
> se me ocurrio una cosa, a ver que opinas si es overkill o no, hacer un sitio del entregable bien simple, que tenga todo lo que pidierion:
>
> […]
>
> Y una estructura como:
> Objetivo (la consigna del case)
> El problema
> La solucion

**Resultado:** sirvió. "Try the app" lleva primero al sitio y no directo a la app, por pedido de Damian.

### Más vida, y después menos detalle
**Pedidos:**
> como podemos hacer esa pagina de case un poquitin más atractiva? alguna animación del repo que te habia pasado con animaciones? algun colorcito más en algun texto para levantar?

> en la vista previa que me mandaste no me gusto tanto detalle en la solucion y en el problema. Creo que el problema debe ser mas generico, cual es el problema que la app resuelve para las empresas con flotas y cual es la solucion

**Resultado:** falló la primera propuesta.
**Qué pasó:** para sumar vida, Claude dibujó las 322 cargas como puntos y tres pedidos con su respuesta. Era demasiado detalle para una página que se lee de un vistazo.
**Qué cambiamos:** el problema y la solución quedaron en un solo bloque, para cualquier empresa con flotas. Debajo del título va una imagen de la app.

### Contar cómo se construyó
**Pedido:** (extracto)
> hay algo que me gustaria agregar en mi pagina que fue el proceso de como lo construi.
>
> […]
>
> Tenes la info para constar esa historia? Y los links a todo? Antes de comenzar confirmame eso

**Después de ver la primera versión:** (extracto)
> Pone que se vea claro que es un finding, con una UI que marque la diferenia entre que fue lo que se hizo y un ejemplo del o que aprendi

**Resultado:** sirvió en la segunda vuelta. La primera mezclaba en el mismo párrafo lo que se hizo con lo que se aprendió. Ahora cada aprendizaje va en un bloque aparte.
