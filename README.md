# Clara Fleet

An app to control every fuel purchase in a fleet, from the driver's request to the invoice.

Drivers know whether they can fuel before they pay. The fleet manager sets the rules and decides the exceptions. Finance gets fill-ups already compared with their receipt and invoice, or with one question to answer.

**[Open the app →](https://clara-fleet-app.up.railway.app/?lang=en)** No password needed.

> **This is a prototype for an interview case. It is not an official Clara product.** It uses the made-up data from the case. The rules and calculations are real. The card network is simulated.

![Dashboard: what needs attention first, spending second](docs/images/dashboard.png)

## The main finding

**The company's current system approved all 322 fill-ups in the sample. This app would have rejected 18 of them before payment, worth R$ 16,502.76.** Seven broke rules the company itself had marked as "block". The other 11 went against something it had already set up, such as a card limit or a blocked card.

*Sample of five fleets, March 2 to 15, 2026. The files don't say whether someone had approved an exception.*

## Try it in five minutes

1. **Request a fill-up as a driver.** [Open the app](https://clara-fleet-app.up.railway.app/?lang=en) and tap Ana Esteves, under "Enter as Driver". In "What to try here", choose "A blocked station" and tap "Request fill-up". The app rejects it and says why.
2. **Ask for an exception.** Tap "Ask for authorization", choose a reason and send it.
3. **Answer as the manager.** Switch to Admin with "Role", at the top. The request is on the Dashboard, under "Awaiting authorization". Authorize it with a reason.
4. **See the answer.** Go back to Ana Esteves with "Role". It is under "Your requests". If you send the same case again, it is rejected again: the authorization was for one request.
5. **Resolve a fill-up in doubt.** As Admin, open "Fill-ups", then OP010250, and answer which vehicle it was.
6. **Close the month.** In "Closing", tap "Download the journal entries". OP010250 is now in the file.

To go further, change a rule in "Rules", or tap "Upload data" on the start screen to use other fleets. There is a second, invented set of files in [tests/fixtures/second-data/](tests/fixtures/second-data/).

What you do stays in your browser. Nobody else sees it.

![A driver's request, rejected before paying, with the reason and what to do](docs/images/driver-rejected.png)

## How we got to the product

Before the app, we built a [data explorer](https://claude.ai/artifact/MPTYr3kC13ef9SgnCNgJQh) to understand the case. It is a working tool, not part of the product, and it keeps what the data show apart from our hypotheses. It opens in Spanish and can be switched to English. We used it to:

- **Understand the data we were given:** the eight files, how they connect, and every table.
- **Understand the product and the business:** what each user needs, what the terms mean, and what the files don't say.
- **Look for product opportunities** for the fleet manager, the driver, the company's finance team and Clara's internal team.

![Data explorer: how the files connect](docs/images/discovery-map.png)

What we saw there, and where it went:

| What the data showed | What we did with it |
|---|---|
| 22 of the 322 approved fill-ups had a reason to be stopped | The app decides before payment. It rejects 18. The other 4 pass with an alert: 2 with the wrong fuel and 2 on a card with no valid assignment |
| 200 of 310 fill-ups were made at stations with no negotiated price in force | The driver sees the negotiated price before paying |
| 386.1 liters were missing from the company's own tank in Joinville, with a tolerance of 60 | The Dashboard warns about it, without calling it a theft: there is only one measurement |
| 386 of 954 contracted vehicles didn't fuel in the latest week | Left out of the app. A view for Clara's internal team is a possible next step |

![One finding, with the data, the hypothesis and the product opportunity](docs/images/discovery-finding.png)

## Decisions worth reading

| Decision | Why |
|---|---|
| Control before payment | After payment, all that's left is to dispute it |
| Reject only for something the company already set up | A driver shouldn't be left without fuel because of a rule nobody asked for |
| Two labels per fill-up, papers and vehicle | The amounts can match and still leave the wrong vehicle paying |
| An exception is for one request | The limit and the rules stay the same, so the next request is checked again |
| The main screen says what needs to be done | Pending work first, spending second |
| No database | The case doesn't ask for one. Uploaded data never leaves the browser |

All of them, with the options we turned down: [Product decisions](docs/07_Decisiones_de_producto.md) (in Spanish).

## What is real and what is simulated

| Real | Simulated | Not in this version |
|---|---|---|
| The decision on each request, with the rules in the files | The card network's response | Cost per vehicle and driver, and the fuel tanks section |
| Matching the charge, the receipt and the invoice | Signing in, which has no password | Accountant role and exporting the list of fill-ups |
| Spending, prices and vehicles, by date and fleet | The connection to the accounting system. The file is real and its account codes are samples | Voice and message requests, offline use |
| Resolving fill-ups, journal entries, changing rules, authorizing once | The manager's phone alert. In the demo you switch roles | |
| Reading any folder with the same files | | |

## Good to know when you try it

- Changes stay in one browser. A phone and a computer don't share requests.
- New requests carry the date the data ends, March 15, 2026, not today's.
- The vehicle and driver of a fill-up are the ones the driver declares.
- An alert is a sign to look closer, not proof of fraud.
- The app is in English, Spanish and Portuguese. The translations haven't been read by a native speaker.

The rest of the limits, and how the numbers were checked: [Checks and limits](docs/checks-and-limits.md).

## Where everything is

| What | Where |
|---|---|
| Prototype | [Open the app](https://clara-fleet-app.up.railway.app/?lang=en), or [run it on your computer](#run-it-on-your-computer) |
| Website that presents it | [clara-fleet.up.railway.app](https://clara-fleet.up.railway.app) |
| Data explorer from discovery | [Open it](https://claude.ai/artifact/MPTYr3kC13ef9SgnCNgJQh) |
| Prompts, including the ones that failed | [prompts/](prompts/README.md) (in Spanish) |
| Product requirements, with the plan for the next versions | [docs/04](docs/04_PRD_MVP_Clara_Fleet.md) (in Spanish) |
| Product decisions | [docs/07](docs/07_Decisiones_de_producto.md) (in Spanish) |
| Design guide and current colors | [docs/05](docs/05_Guia_de_diseno_Clara.md) and [docs/06](docs/06_Estilo_azul_variables.md) (in Spanish) |
| Rules: approve, alert or reject | [src/rules/](src/rules/) |
| Papers and vehicle labels, answers and journal entries | [src/closing/](src/closing/) |
| Reading and checking the files | [src/data/](src/data/) |
| Spending, prices and fuel tanks | [src/metrics/](src/metrics/) |
| Screens, and their texts in three languages | [src/screens/](src/screens/) and [src/i18n/](src/i18n/) |
| Tests | [tests/](tests/) |
| The files of the case, unmodified | [public/sample-data/](public/sample-data/) |

## Run it on your computer

You need Node 22.12 or newer.

```bash
npm install
npm run dev             # starts the app
npm test                # runs the tests
npm run build:one-file  # makes dist-single/clara-fleet.html, which opens with a double click
```
