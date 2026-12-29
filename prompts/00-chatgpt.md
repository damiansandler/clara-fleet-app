# 0. First look at the data, with ChatGPT

### Choose which questions to investigate
Asks for a discovery based only on the case files, with evidence, open questions and opportunities.

**Prompt:**

````text
Acabo de completar el encuadre del business case de Clara. Ahora quiero hacer el discovery inicial con los datos y decidir qué oportunidades merecen una investigación más profunda. Trabajá únicamente con los materiales originales de […]. Tomá la consigna como contexto y elegí vos qué preguntas vale la pena investigar.

Empezá explicando brevemente qué preguntas elegirías y qué decisión de producto o negocio podría cambiar según la respuesta. Después ejecutá el análisis necesario para responderlas. Priorizá las preguntas con mayor valor para el caso […].

Prepará un informe breve en español que me permita discutir:
- Qué observaste, con evidencia concreta y cálculos que pueda reproducir.
- Qué interpretaciones admite cada hallazgo y qué información falta para distinguirlas.
- Qué oportunidades surgen, para quién serían relevantes y por qué alguna podría merecer prioridad frente a las demás.
- Qué convendría investigar después con clientes, competidores u otras fuentes.

Cuando presentes una cifra, indicá su fuente, período y denominador cuando corresponda. Comprobá que los archivos que cruces permitan sostener la comparación. Si una intuición atractiva tiene poco respaldo o algún dato la contradice, hacelo explícito.

Cerrá con tu juicio provisional sobre qué oportunidad o pregunta investigaría primero y qué evidencia te haría cambiar de opinión. El entregable de esta etapa es el discovery basado en los datos. La investigación externa, la definición del MVP, la construcción y las slides quedan para las etapas siguientes.
````

**Result:** worked. Among other things, the report found that the current system had approved every fill-up, three of them at stations the fleet had blocked. That led to the [dashboard to explore the files](01-discovery.md).

### Make it easier to read
Asks for a clearer structure, and whether a section on problems and opportunities would repeat what was already there.

**Prompts:**
> Podes reestrutrucar un poco el archivo, sin alterar lo que encontraste, pero que tenga: Introduccion, Hallazgos principales, Conclusiones, Next steps? Que te parece esta estructura? Se te ocurre algo mejor? No quiero que se extienda, solo que sea mas facil de leer.

> Agregaria una seccion luego de Hallazgos principales, Problemas y Oportunidades identificados, antes de las conclusiones
> Tiene sentido? o seria redudnante?

### Separate what helps Clara from what helps the fleet
Asks to split each opportunity between Clara and the company that owns the fleet.

**Prompt:**
> Reenfocá el análisis para distinguir **las oportunidades para Clara**, como dueña de la plataforma, de **las oportunidades para la empresa cliente**, como dueña de la flota. Para cada hallazgo, explicá a quién afecta y qué podría mejorar para cada parte.
>
> A partir de las oportunidades que identifiques para la flota, proponé ideas que Clara podría incorporar en dos ámbitos:
> - **Herramientas internas de Clara** para verificar que la plataforma funciona bien y detectar o resolver problemas.
> - **Producto que usa la flota**, tanto para el administrador como para los conductores.
>
> Mantene el contenido del informe que hiciste, o sea los hallazgos e insights, conclusiones, etc. Solamente re-enfoca esto un poco

**Result:** worked. The app focuses on the opportunities for the fleet.
