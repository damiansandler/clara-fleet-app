# Clara Fleet

An app to control every fuel purchase in a fleet, from the driver's request to the invoice.

The fleet manager sets the rules of each fleet. Drivers know whether they can fuel before they pay, and can ask for an exception. Purchases arrive already compared with their receipt and invoice, or with one question to answer. What is settled goes out as accounting entries.

**[Open the app →](https://clara-fleet-app.up.railway.app)** No password needed.

> **This is a prototype for an interview case. It is not an official Clara product.** It uses the made-up data from the case. The rules and calculations are real. The card network is simulated.

![Dashboard: what needs attention first, spending second](docs/images/dashboard.png)

The app is in Spanish, English and Portuguese. It opens in Spanish and remembers the language you choose. A link can choose it too: add `?lang=en`, `?lang=es` or `?lang=pt-BR`. Every text lives outside the screens, in [src/i18n/](src/i18n/). The translations were written by Claude and haven't been read by a native speaker.

## Try it in five minutes

[Open the app](https://clara-fleet-app.up.railway.app). The names below are the ones in Spanish. The language is changed at the top right.

1. **Sign in as Driver** (tap a name under "Entrar como Conductor"). Under "Qué probar aquí", choose "Una estación bloqueada" and send the request. The app rejects it and says why. Tap "Pedir autorización" and choose a reason.
2. **Switch to Admin** with "Rol", in the strip at the top. The request comes first on the Dashboard. Authorize it, or don't, with a reason.
3. **Go back to the same driver.** The answer is under "Tus pedidos". Send the same case again: it is rejected again, because the authorization was for one request.
4. **Resolve a purchase.** As Admin, open OP010250 in "Cargas" and answer the question about its vehicle.
5. **Close the month.** In "Cierre", download the entries. OP010250 is now in the file, and every purchase adds up to zero.
6. **Change a rule** in "Reglas", for one fleet or several. New requests use the new value and earlier decisions don't change.
7. **Upload other data** ("Subir datos") from the sign-in screen. It needs the same files and columns. There is a second, invented folder in [tests/fixtures/second-data/](tests/fixtures/second-data/).

What you do stays in your browser. Nobody else sees it.

## How we got to the product

Before the app, we built a [data explorer](https://claude.ai/artifact/MPTYr3kC13ef9SgnCNgJQh) to understand the case. It is a working tool from discovery, not part of the product. It opens in Spanish and can be switched to English. In its findings, what the data show is kept apart from our hypotheses. We used it to:

- **Understand the data we were given:** the eight files, how they connect, and every table.
- **Understand the product and the business:** what each user needs, what the terms mean, and what the files don't say.
- **Look for product opportunities** for the fleet manager, the driver, the company's finance team and Clara's internal team.

![Data explorer: how the files connect](docs/images/discovery-map.png)

What we saw there, and where it went:

| What the data showed | What we did with it |
|---|---|
| All 322 purchases were approved, and 22 had a reason to be stopped. Only 7 of those broke a rule the company had marked as "block" | The app decides before payment. It rejects 18 of the 22, for something the company already set up. The other 4 pass with an alert: 2 with the wrong fuel and 2 on a card with no valid assignment |
| 200 of 310 purchases were made at stations with no negotiated price in force | The driver sees the negotiated price before paying |
| 386.1 liters were missing from the company's own tank in Joinville, with a tolerance of 60 | The Dashboard warns about it, without calling it a theft: there is only one measurement |
| 386 of 954 contracted vehicles didn't fuel in the latest week | Left out of the app. A view for Clara's internal team is a possible next step |

![One finding, with the data, the hypothesis and the product opportunity](docs/images/discovery-finding.png)

The requests behind it, including a finding that was wrong at first, are in [prompts/01-discovery.md](prompts/01-discovery.md) (in Spanish).

## What we found in the data

The current system approved all 322 fuel purchases in the sample. These rules would have rejected 18 of them before payment, worth R$ 16,502.76. Seven broke rules the company itself had marked as "block".

*Sample of five fleets, March 2 to 15, 2026. The files don't say whether someone had approved an exception.*

## Decisions worth reading

| Decision | Why |
|---|---|
| Control before payment | After payment, all that's left is to dispute it |
| Reject only for something the company already set up | A driver shouldn't be left without fuel because of a rule nobody asked for |
| Two labels per purchase, papers and vehicle | The amounts can match and still leave the wrong vehicle paying |
| An exception is for one request | The limit and the rules stay the same, so the next request is checked again |
| The main screen says what needs to be done | Pending work first, spending second |
| No database | The case doesn't ask for one. Uploaded data never leaves the browser |

All of them, with the options we turned down: [Product decisions (in Spanish)](docs/07_Decisiones_de_producto.md).

## What is real and what is simulated

| Real | Simulated | Not in this version |
|---|---|---|
| The decision on each request, with the rules in the files | The card network's response | Cost per vehicle and driver, and the fuel tanks section |
| Matching the charge, the receipt and the invoice | Signing in, which has no password | Accountant role and exporting the list of purchases |
| Spending, prices and vehicles, by date and fleet | The connection to the accounting system. The file is real and its account codes are samples | Voice and message requests, offline use |
| Resolving purchases, accounting entries, changing rules, authorizing once | The manager's phone alert. In the demo you switch roles | |
| Reading any folder with the same files | | |

The plan for the next versions is in section 10 of the [product requirements](docs/04_PRD_MVP_Clara_Fleet.md).

The first version is commit [defc003](https://github.com/damiansandler/clara-fleet-app/commit/defc003ce0fcd742063c0d9348b298b584a3eb69). The second one is the current code.

## Where everything is

| What | Where |
|---|---|
| Prototype | [clara-fleet-app.up.railway.app](https://clara-fleet-app.up.railway.app), or [run it on your computer](#run-it-on-your-computer) |
| Data explorer from discovery | [Open it](https://claude.ai/artifact/MPTYr3kC13ef9SgnCNgJQh) |
| Prompts, including the ones that failed (in Spanish) | [prompts/](prompts/README.md) |
| Rules: approve, alert or reject | [src/rules/](src/rules/) |
| Papers and vehicle labels, answers to purchases in doubt, accounting entries | [src/closing/](src/closing/) |
| Reading and checking the files | [src/data/](src/data/) |
| Spending, prices and fuel tanks | [src/metrics/](src/metrics/) |
| Screens | [src/screens/](src/screens/) |
| Tests | [tests/](tests/) |
| The files of the case, unmodified | [public/sample-data/](public/sample-data/) |

Also, in Spanish: the [product requirements](docs/04_PRD_MVP_Clara_Fleet.md), the [product decisions](docs/07_Decisiones_de_producto.md) and the [design guide](docs/05_Guia_de_diseno_Clara.md) with its [current colors](docs/06_Estilo_azul_variables.md).

## Run it on your computer

You need Node 22.12 or newer.

```bash
npm install
npm run dev             # starts the app
npm test                # runs the tests
npm run build:one-file  # makes dist-single/clara-fleet.html, which opens with a double click
```

To publish it: `npm run build`, then `npm start` on any server with Node. [railway.json](railway.json) already has this for Railway. It is open to anyone with the link, unless you set a password in `DEMO_PASSWORD`. Search engines are asked not to list it.

## How it is checked

- The 322 purchases of the case give the results worked out in the product requirements: 269 approved, 35 with an alert and 18 rejected.
- Answering every purchase in doubt leaves 311 ready, 9 waiting for a document and 2 cancelled. The entries of each one add up to zero and match what was charged.
- A second folder, with other fleets, dates, rules and time offset, gives results worked out by hand. No fleet, date or purchase of the case is written into the code.
- With six times the data (546 vehicles and 36,954 events), it reads and calculates everything in about half a second on the machine where it was built.

## Known limits

- Changes stay in one browser. A phone and a computer don't share requests.
- The vehicle and driver of a purchase are the ones the driver declares.
- An alert is a sign to look closer, not proof of fraud. Fuel efficiency is an estimate: the files don't say whether the tank was filled each time.
- New requests carry the date and time the data ends, not today's, so they are decided with the rules in force at that point.
- The clock of the demo doesn't move, so an authorization says it ends with the day but you can't see it expire.
- The invoice key has 44 digits. A spreadsheet that opens the entries by double click can round it. Import that column as text.
- The date fields and the names in the files (stations, fleets, vehicles) don't follow the language chosen. The browser writes the first ones and the files bring the others.
- The app only knows the rules in the case files. If a folder brings another one, it says so and doesn't apply it.
