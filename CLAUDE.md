# Clara Fleet

App para controlar cargas de combustible. Se conversa en español y en
palabras simples.

## Reglas
1. El PRD manda (docs/04_PRD_MVP_Clara_Fleet.md). Lo que no esté ahí se pregunta.
2. Las reglas y los cálculos van en src/rules, src/closing y src/metrics,
   separados de las pantallas y siempre con pruebas.
3. Las pruebas tienen que pasar antes de guardar cada cambio.
4. Cada cambio se guarda por separado, con un mensaje que diga qué cambia para
   el usuario.
5. Los prompts se guardan en prompts/, incluidos los que fallan.

## Cuidados
- No modificar public/sample-data/.
- Ningún código de flota, fecha o carga va fijo en el código: la app tiene que
  funcionar con otros datos.
- Los textos van en src/i18n/, no en las pantallas.
- Lo simulado lleva una etiqueta visible.
- Estilo: docs/06_Estilo_azul_variables.md. El resto de la guía: docs/05.
