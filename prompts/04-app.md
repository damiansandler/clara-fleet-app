# 4. Building the app

The app was built from the [PRD](https://clara-fleet.up.railway.app/case/prd/) and the mockup, following the [plan by versions](../docs/04_PRD_MVP_Clara_Fleet.md#6-plan-por-versiones). Each version was ready only when its results matched the control numbers in the PRD: 322 fill-ups, 27 to review, 7 waiting, 286 ready and 2 cancelled.

### What testing found in the first version
The tests were written with the results expected by the PRD and, for the second set of data, with results worked out by hand.

| What failed | Why | What we changed |
|---|---|---|
| Two fill-ups with a repeated invoice showed as "Waiting" | They have no invoice of their own, and that was checked first | The repeated invoice is checked before the missing document |
| A driver saw stations from two cities | The app listed those of the whole fleet | First the cities where that card was already used, then the rest of the fleet's |
| Changing driver from a test case cleared the request already filled in | The screen was built again | The case is kept when the driver changes |

The third one wasn't found by a test, but by going through the screens.

### What testing found in the second version

| What happened | What we changed |
|---|---|
| Confirming a repeated invoice on a fill-up with a different amount left a difference nobody asked about | The app asks a second question about that difference |
| "Ask again" deleted every answer of the fill-up | It deletes only that answer and what depended on it |
| Back as the Driver, the Admin's answer was hard to find | "Your requests", above the form |
| If the Admin changed a rule, some cases disappeared from "What to try here" | The cases are found with the original rules |

### Three languages
Asks for English, Spanish and Portuguese.

**Prompt:**
> ok y tmb ya agrega el soporte multilenguaje ingles, español, portugues, te parece?

**Result:** V2 is in three languages, and V1 stayed in Spanish to compare.

| What we found while testing | What we changed |
|---|---|
| "Clear what I did" didn't show on the start screen after only resolving fill-ups or changing rules | It shows after any change |
| A number typed in Spanish changes value when read in English: 123.456 becomes 123,456 | When the language changes, the app rewrites the number so it keeps its value |
| In English, 9/3 can be March or September | The date is written "Mar 9" |
