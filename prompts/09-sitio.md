# 9. Website and case page

The prompts for Claude to build the [website](https://clara-fleet.up.railway.app) that presents the app, and the [case page](https://clara-fleet.up.railway.app/case/).

## The website

### A page that leads to the app
Asks for a page with the structure of Clara Fleet's and the look of clara.com, where "See demo" opens our app. It came with a screenshot.

**Prompt:**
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

**Result:** worked. Texts and drawings were made from scratch, and the page says it's a prototype and not an official product. What the app doesn't have for Mexico is shown as a next step.

### Languages, no password and some movement
Asks for Spanish and English, no password, no "Prototype" bar at the top and an animation like Clara's. Then, for Portuguese.

**Prompts:**
> me gusto el website que armaste de CLara fleet, si suma español e ingles.
>
> no pongas clave
>
> saca la barrita superior celesite que dice "Prototype"
>
> installa el skill de https://github.com/emilkowalski/skills para hacer una animacion similar a la que tiene clara

> […] podes hacer la landing tmb en portugues mientrs tanto?

**Result:** worked. The site is in three languages, and "See demo" opens the app in the one the person was reading. The prototype notice moved to the footer.

### Two mistakes along the way

| What failed | What we changed |
|---|---|
| Claude pushed the site and the app together to a repository meant only for the site | We split them in two and replaced what had been pushed |
| The site said 5 fleets and 85 vehicles, and the app's start screen, 12 and 91 | The site was corrected in the three languages |

## The case page

### Everything in one place
Asks for an opinion on a very simple page with every deliverable, the goal, the problem and the solution.

**Prompt:** (excerpt)
> se me ocurrio una cosa, a ver que opinas si es overkill o no, hacer un sitio del entregable bien simple, que tenga todo lo que pidierion:
>
> […]
>
> Y una estructura como:
> Objetivo (la consigna del case)
> El problema
> La solucion

**Result:** worked. At my request, "Try the app" leads to the site first, and not straight to the app.

### More life, then less detail
Asks for color and movement. After the preview, asks for a more general problem and solution.

**Prompts:**
> como podemos hacer esa pagina de case un poquitin más atractiva? alguna animación del repo que te habia pasado con animaciones? algun colorcito más en algun texto para levantar?

> en la vista previa que me mandaste no me gusto tanto detalle en la solucion y en el problema. Creo que el problema debe ser mas generico, cual es el problema que la app resuelve para las empresas con flotas y cual es la solucion

**Result:** failed on the first proposal.
**What happened:** to add life, Claude drew the 322 fill-ups as dots, and three requests with their answers. It was too much detail for a page people skim.
**What we changed:** the problem and the solution became a single block, for any company with a fleet. Under the title there is an image of the app.

### Tell how it was built
Asks to add the story of how the case was built, checking first that we had the information and the links.

**Prompt:** (excerpt)
> hay algo que me gustaria agregar en mi pagina que fue el proceso de como lo construi.
>
> […]
>
> Tenes la info para constar esa historia? Y los links a todo? Antes de comenzar confirmame eso

After the first version, it asks to set each finding apart from what was done:
> Pone que se vea claro que es un finding, con una UI que marque la diferenia entre que fue lo que se hizo y un ejemplo del o que aprendi

**Result:** worked the second time. The first version mixed what was done with what was learned in the same paragraph. Now each lesson has its own block.
