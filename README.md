# Clara Fleet

An app to control every fuel purchase in a fleet, from the driver's request to the invoice.

The fleet manager sets how much each card can spend. Drivers know whether they can fuel before they pay. Purchases arrive already compared with their receipt and invoice, or with the exact difference to look at.

> **This is a prototype for an interview case. It is not an official Clara product.** It uses the made-up data from the case. The rules and calculations are real. The card network is simulated.

![Dashboard: what needs attention first, spending second](docs/images/dashboard.png)

The app is in Spanish. Portuguese and English are planned, and every text already lives outside the screens, in [src/i18n/](src/i18n/).

## Try it in three minutes

1. **Sign in as Driver** (tap a name under "Entrar como Conductor"). Under "Qué probar acá", choose "Supera el límite de la tarjeta" and send the request. The app rejects it and says why.
2. **Switch to Admin** with "Rol", in the strip at the top. The request is in "Cargas", with the rule that was applied.
3. **Raise that card's limit** from the request ("Cambiar el límite") and choose the same case again as Driver. It is decided with the new limit, and the earlier decision doesn't change.
4. **Open the Dashboard** to see what needs attention and how spending is going.
5. **Upload other data** ("Subir datos") from the sign-in screen. It needs the same files and columns. There is a second, invented folder in [tests/fixtures/second-data/](tests/fixtures/second-data/).

What you do stays in your browser. Nobody else sees it.

## What we found in the data

The current system approved all 322 fuel purchases in the sample. These rules would have rejected 18 of them before payment, worth R$ 16,502.76. Seven broke rules the company itself had marked as "block".

*Sample of five fleets, March 2 to 15, 2026. The files don't say whether someone had approved an exception.*

## Decisions worth reading

| Decision | Why |
|---|---|
| Control before payment | After payment, all that's left is to dispute it |
| Reject only for something the company already set up | A driver shouldn't be left without fuel because of a rule nobody asked for |
| Two labels per purchase, papers and vehicle | The amounts can match and still leave the wrong vehicle paying |
| The main screen says what needs to be done | Pending work first, spending second |
| No database | The case doesn't ask for one. Uploaded data never leaves the browser |

All of them, with the options we turned down: [Product decisions (in Spanish)](docs/07_Decisiones_de_producto.md).

## What is real and what is simulated

| Real | Simulated | Not in this version |
|---|---|---|
| The decision on each request, with the rules in the files | The card network's response | Approving an exception and editing the other rules |
| Matching the charge, the receipt and the invoice | Signing in, which has no password | Closing a purchase and exporting it to the ERP |
| Spending, prices and vehicles, by date and fleet | | Costs, fuel tanks, voice and message requests, offline use |
| Reading any folder with the same files | | Portuguese and English |

The plan for the next versions is in section 10 of the [product requirements](docs/04_PRD_MVP_Clara_Fleet.md).

## Where everything is

| What | Where |
|---|---|
| Rules: approve, alert or reject | [src/rules/](src/rules/) |
| Papers and vehicle labels | [src/closing/](src/closing/) |
| Reading and checking the files | [src/data/](src/data/) |
| Spending and prices | [src/metrics/](src/metrics/) |
| Screens | [src/screens/](src/screens/) |
| Tests | [tests/](tests/) |
| Prompts, including the ones that failed (in Spanish) | [prompts/](prompts/README.md) |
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

To publish it: `npm run build`, then `npm start` with a password in `DEMO_PASSWORD`. Without one, it doesn't start on a server.

## How it is checked

- The 322 purchases of the case give the results worked out in the product requirements: 269 approved, 35 with an alert and 18 rejected.
- A second folder, with other fleets, dates, rules and time offset, gives results worked out by hand. No fleet, date or purchase of the case is written into the code.
- With six times the data (546 vehicles and 36,954 events), it reads and calculates everything in about half a second on the machine where it was built.

## Known limits

- Changes stay in one browser. A phone and a computer don't share requests.
- The vehicle and driver of a purchase are the ones the driver declares.
- An alert is a sign to look closer, not proof of fraud. Fuel efficiency is an estimate: the files don't say whether the tank was filled each time.
- New requests carry the date and time the data ends, not today's, so they are decided with the rules in force at that point.
- The app only knows the rules in the case files. If a folder brings another one, it says so and doesn't apply it.
