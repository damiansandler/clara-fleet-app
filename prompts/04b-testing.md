# 4b. Testing

**Input:** the published [app](https://clara-fleet-app.up.railway.app), first with the data of the case and then with invented fleets.
**Output:** the changes in the [testing report](https://clara-fleet.up.railway.app/case/testing/), with the files to try it again.

I tested the app by hand, as a manager and as a driver. Then I asked Claude to test it with data that wasn't the sample, and to try to break it.

### Can an answer in the app change a tax document?
Written while testing a fill-up whose request named the wrong fuel. Asks what each answer does, and doubts that the vehicle could be changed at all.

**Prompt:**
> Acá en este caso, si acepto para ese vehículo, ¿qué pasa? Si acepto para otro, ¿cambia entonces el vehículo? ¿Pero podría cambiarse? ¿No viene en el recibo o factura, que es un documento fiscal?

**What happened:** the receipt already showed the right fuel and the right plate, so there was nothing to ask.
**What changed:** the receipt and the invoice never change, and the screen says so. When they confirm the fuel and the plate, the fill-up is ready on its own, with a note. The list to review went from 27 to 25.

### How sure is the app when it suggests a vehicle?
Ten payments had no request and no plate on the receipt. Claude proposed that the app suggest the vehicle, and this sets the conditions.

**Prompt:**
> Sí, y poné que fue una inferencia o algo así, con el nivel de seguridad. Y la opción igual de preguntar al conductor o aceptar la propuesta que da

**What I decided:** the app can suggest, but a person confirms. Each suggestion says why and how sure it is, and asking the driver is always an option.

### What happens with fleets nobody has seen?
Asks for something harder than a general review: invent different fleets, load them and see that everything works.

**Prompt:**
> […] subir flotas inventadas distintas y ver que todo ande bien, como anticipándonos a los posibles archivos […]

**What happened:** the spending matched a total worked out apart in the 16 invented companies. What failed was the way files are saved: with decimal commas, as a spreadsheet writes them, 21 of 35 vehicles were lost.
**What changed:** 11 problems were corrected, each with its own test.

### What if someone wants to break it?
The files so far had errors made by accident. This asks for files made on purpose to stop the app, or to make it count wrong without anyone noticing.

**Prompt:** (excerpt)
> […] generar archivos con errores o cosas que faltan, ¿has probado algo así?
>
> O sea, archivos que a propósito buscan romper la app, que no funcione directamente o que funcione mal, que calcule las cosas mal

**What happened:** none of the 44 folders left the app blank, but they turned up 13 problems. A gigantic charge made the spending infinite, and a charge with its type misspelled disappeared with no warning.
**What changed:** what can't be true is left out, and what is in doubt is named before the data is loaded. One limit remains, and it is written down: a false charge with a believable amount still counts.

**Refined version:** written afterwards with Claude, to show how I would ask it now.

> Intenta romper la app con archivos hechos a propósito. Busca dos cosas: que deje de funcionar y, sobre todo, que muestre un número equivocado sin avisar.
>
> 1. Antes de probar, dame la lista de ataques y qué debería hacer la app en cada uno.
> 2. Calcula aparte el resultado correcto, sin usar el código de la app.
> 3. Para cada falla, dime qué vería el usuario y si se daría cuenta.
> 4. Corrige cada una con una prueba que falle antes del arreglo. Si la corrección cambia una regla o un número del caso, no la hagas: pregúntame.
>
> Al final, dime qué no se puede detectar con ningún archivo.

### What should the app do with something it doesn't know?
Asks what happens when the files bring a rule or a kind of data that the app doesn't support yet. The second prompt proposes the solution: ignore it knowing the consequences, or get the exact prompt to add it.

**Prompts:**
> Si alguien sube nuevos archivos que traen reglas que aún no tenemos, o datos que aún no soportamos, ¿el sistema funcionaría bien igual?

> Imaginate que se sube algo que no conoce, ahí la app avisaría, ¿y cuál sería la solución? Tal vez "Ignorar" y conocer las consecuencias, o "Corregir app" y que genere el prompt exacto para que te lo pegue y vos la arreglás

**What happened:** the app kept working, but it ignored some things without saying so. A charge in dollars was added as if it were in reais.
**What changed:** before loading the data, the app names what it doesn't know and says what happens if it is ignored. I can go on, or copy a prompt that asks what each new thing means before changing any code. A charge in another currency stays out of the total, and the rules the app can't check yet are marked in Rules.
