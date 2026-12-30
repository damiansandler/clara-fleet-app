# Prompts

The main prompts behind this case, by stage, in Spanish. Mine are in the Spanish I speak, with "vos"; the refined versions use "tú", like the app. Each stage opens with what it started from and what it handed on. "[…]" marks a cut.

- The **prompts** are the ones I used, including the ones that failed.
- Some were longer and I prepared them with AI. They were used too, and the note above each one says "Prepared with ChatGPT" or "Prepared with Claude".
- A **refined version** was written afterwards with Claude, to show how I would ask it now. It wasn't used in the case. Neither was the one marked "Proposed, not used".

<sub>Typos corrected; wording unchanged.</sub>

| Stage | Prompts |
|---|---|
| First look at the data, with ChatGPT | [00-chatgpt.md](00-chatgpt.md) |
| Understanding the data | [01-discovery.md](01-discovery.md) |
| Defining the product | [02-prd.md](02-prd.md) |
| Clickable mockup | [03-boceto.md](03-boceto.md) |
| Building the app | [04-app.md](04-app.md) |
| Testing | [04b-testing.md](04b-testing.md) |
| Deep Research for go-to-market, with ChatGPT | [05-deep-research.md](05-deep-research.md) |
| Go-to-market presentation | [06-go-to-market.md](06-go-to-market.md) |
| Card flow | [07-card-flow.md](07-card-flow.md) |

## What didn't work, and what I learned

| Stage | What failed | Lesson |
|---|---|---|
| [Understanding the data](01-discovery.md#is-this-finding-mixing-claras-money-with-the-fleets) | A finding assumed who earned the revenue and who paid the costs | When the data doesn't say who pays, ask for scenarios, not a conclusion |
| [Defining the product](02-prd.md#does-the-prd-cover-everything-the-case-asks-for) | The first PRD fully covered three of the nine points in the brief | Ask for a line-by-line comparison with the brief, not whether it's complete |
| [Defining the product](02-prd.md#is-a-fill-up-ready-if-we-dont-know-which-vehicle-it-was) | Six fill-ups counted as ready when their vehicle was in doubt | Get a second opinion, and recalculate any number it questions |
| [Clickable mockup](03-boceto.md#do-these-statuses-say-what-really-happened) | A second row of filters made the list harder to read | Ask what each status is for before asking for another filter |
| [Testing](04b-testing.md#what-happens-with-fleets-nobody-has-seen) | The app passed its own tests, but lost 21 of 35 vehicles from a file saved by a spreadsheet | Its own tests check what we expected: ask for files that nobody expected |
| [Deep Research for go-to-market](05-deep-research.md#deep-research-1-why-would-a-customer-switch-and-why-not) | The report said two competitors lacked features they already offered | Asking for sources wasn't enough: open the ones behind each key claim |
| [Go-to-market presentation](06-go-to-market.md#the-research-informs-my-strategy-it-doesnt-decide-it) | A calculation used payment revenue that doesn't exist in Mexico | Check each input at its source before building on the result |
