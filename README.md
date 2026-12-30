# Clara Fleet

An app to control every fuel purchase in a fleet, from the driver's request to the invoice.

Drivers know whether they can fuel before they pay. The fleet manager sets the rules and decides the exceptions. Finance gets fill-ups already compared with their receipt and invoice, or with one question to answer.

**[Open the app →](https://clara-fleet-app.up.railway.app/?lang=en)** No password needed.

> **This is a prototype for an interview case. It is not an official Clara product.** It uses the made-up data from the case. The rules and calculations are real. The card network is simulated.

![Dashboard: what needs attention first, spending second](docs/images/dashboard.png)

## Try it in five minutes

1. **Request a fill-up as a driver.** [Open the app](https://clara-fleet-app.up.railway.app/?lang=en) and tap "Enter as Driver". In "Choose a case", pick "A blocked station" and tap "Request fill-up". The app rejects it and says why.
2. **Ask for an exception.** Tap "Ask for authorization", choose a reason and send it.
3. **Answer as the manager.** Switch to Admin with "Role", at the top. The request is the first one under "Most urgent", on the Dashboard. Tap "Review", then "Authorize", and choose a reason.
4. **See the answer.** Go back to Driver with "Role". You are in the same case, with the answer. If you tap "Try again" and send it, it is rejected again: the authorization was for one request.
5. **Resolve a fill-up in doubt.** As Admin, open "Fill-ups", then OP010250, and answer which vehicle it was, with a reason.
6. **Close the month.** In "Accounting", tap "Export journal entries". OP010250 is in the file, and its fill-ups move to "Exported". If the file never gets loaded, "Put back on the list" returns them. For every transaction, ready or not, go to "Reports".
7. **Follow a fill-up to the books.** As Driver, send "An ordinary request". Tap "See it as Admin", then "Simulate", and choose "Everything in order". It is now ready in Accounting and in Reports. The other seven choices show what happens when something is missing or doesn't match.
8. **Use other fleets.** Download [an invented company](https://clara-fleet.up.railway.app/case/assets/test-files/another-company.zip), tap "Back to start" and choose the zip in "Upload data". Fleets, dates and rules now come from those files. [A second set](tests/fixtures/second-data/) has errors on purpose, to show what the app says about them.

The other cases show what else gets approved or rejected, and what the driver sees without signal. An ordinary request can also be typed as a message or said with the sample voice.

Your requests, changes and files stay in your browser. The published app counts visits and which actions are used, without names or data: see the [tracking plan](docs/tracking-plan.md).

![A driver's request, rejected before paying, with the reason and what to do](docs/images/driver-rejected.png)

## How it works

```mermaid
flowchart TB
  A[Driver's request] --> B{Fleet's rules}
  B -->|Passes, with or without an alert| D[Can pay]
  B -->|Doesn't pass| C[Rejected, with the reason]
  C -.->|Some can be authorized once| D
  D --> E[Charge, receipt and invoice arrive]
  E --> F{Do they match? Is the vehicle clear?}
  F -->|Yes| G[Journal entry]
  F -->|No| H[A question for the manager]
  H -->|Answered| G
```

- **Before paying,** the request is compared with the card, the vehicle, the station and the fleet's rules in force at that moment. An alert doesn't stop the driver.
- **After paying,** each fill-up gets two labels. Papers: do the charge, the receipt and the invoice say the same? Vehicle: is it clear which one fueled?
- **To the books** goes only what matches or what a person resolved. The entries of each fill-up add up to zero.

| A fill-up in doubt: the app suggests the vehicle and says why | Accounting: what is ready, and what is missing |
|:---:|:---:|
| <img src="docs/images/fill-up-suggestion.png" width="420" alt="A fill-up with no request and no plate. The app suggests a vehicle because GPS places it 471 meters from the station, and the manager confirms it"> | <img src="docs/images/accounting.png" width="420" alt="Accounting: 288 fill-ups ready to book, 25 to review, and the journal entries that add up to zero"> |

New requests stop at the answer, because the card network is simulated. In an approved one, "Simulate" offers eight things that can happen next, from everything in order to a cancelled payment, and the same fill-up goes on to where each one ends. The 322 fill-ups of the case show the same with the files as they came.

## What the sample data suggested, and what I built from it

The data is made up. It shows what to look at, not how much a real customer would save.

| What the data showed | What I did with it |
|---|---|
| 200 of 310 fill-ups were made at stations with no negotiated price in force (the other 12 can't be compared) | The driver sees the negotiated price before paying |
| The current system approved all 322 fill-ups, and 18 of them went against something the company had already set up: 7 broke a rule marked as "block", and 11 a limit or a status, such as a blocked card | The app checks each request before payment and says why it is rejected. The manager can authorize some exceptions. The files don't say whether someone had approved these |
| 386.1 liters were missing from the company's own tank in Joinville, with a tolerance of 60 | The Dashboard warns about it, without calling it a theft: there is only one measurement. In Own tanks, movements and new measurements can be added |
| 386 of 954 contracted vehicles didn't fuel in the latest week | Left out of the app. A view for Clara's internal team is a possible next step |

## Features

| Feature | What it does | Real or simulated |
|---|---|---|
| **Request a fill-up** | The driver sees each station's price and gets an answer, with the reason | Real decision, simulated payment |
| **Ask by message or by voice** | The driver writes or says what they need. The app shows what it understood, and the driver confirms it before sending | The understanding is real, with fixed rules and no AI model. Typing the message in the app and the sample voice are simulated. A real voice uses the browser's speech recognition |
| **Ask without signal** | The phone checks the request with the data it had and never says it is approved. The request is sent when the signal is back, and joins the payment if there was one | Real check, simulated loss of signal and payment |
| **Ask for an exception** | For the card limit, a blocked station or too many fill-ups in a day. The manager authorizes that request or says no | Real. The alert on the manager's phone is simulated |
| **Dashboard** | What needs attention, with the five most urgent fill-ups, then spending, prices and vehicles, by date and fleet | Real |
| **Fill-ups** | Each one step by step, with a question if something doesn't match. When the vehicle is unknown, it suggests one and says why and how sure it is. The receipt is drawn from its data. It also shows how far the vehicle was, its odometer, and the price paid next to the negotiated one | Real. Messages to the driver are simulated |
| **Accounting** | What is ready, what is missing, the differences to claim from a station, a file with the journal entries, and the history of what was exported | Real file, sample account codes. The connection to an accounting system is simulated |
| **Cost of each vehicle and driver** | Fuel, workshop and tolls, on the vehicle's page, in the driver's panel and in a report to download | Real. For a driver it is an estimate: the files don't say who was driving |
| **Vehicles, Drivers and Cards** | Search and filters, and what each one did. Change a card's limit, block a card or retire a vehicle | Real |
| **Stations and prices** | What each station charges for every fuel, what the negotiated price saves and when it expires, and what was charged above it. Negotiated prices can be added, changed or renewed | Real |
| **Own tanks** | What there should be in each tank and what was measured. Fuel in, fuel out and measurements can be added | Real |
| **Reports** | A file with every transaction, also the ones with problems and the rejected ones | Real |
| **Rules** | Change a rule for one fleet or several. Earlier decisions don't change | Real |
| **Help** | A guide with short videos, in three languages. Cards, metrics and columns that aren't obvious also explain what they mean | Real |
| **Upload data** | A zip with the same files, or the files on their own. It says if something is missing | Real |
| **Sign in** | Choose the manager or a driver | Simulated, without a password |

**Not built yet:** an accountant role, Excel files (downloads are CSV) and reading a photo of the receipt, which is version 5 of the [proposed plan](https://clara-fleet.up.railway.app/case/prd/#3-plan-por-versiones) (PRD, in Spanish). **Left out on purpose:** a database, creating vehicles, drivers, cards or new rules (they come in the files), sending the claim to the station, a live map, a panel for Clara's internal team, and tax rules for Brazil or Mexico.

## Decisions worth reading

| Decision | Why |
|---|---|
| Control before payment | After payment, all that's left is to dispute it |
| Reject only for something the company already set up | A driver shouldn't be left without fuel because of a rule nobody asked for |
| Two labels per fill-up, papers and vehicle | The amounts can match and still leave the wrong vehicle paying |
| An exception is for one request | The limit and the rules stay the same, so the next request is checked again |
| No database | The prototype doesn't need one. Uploaded data never leaves the browser |

All of them, with the options we turned down: [Appendix A of the PRD](https://clara-fleet.up.railway.app/case/prd/#apéndice-a-decisiones-de-producto) (in Spanish).

## How it was built

I made the product decisions and used AI to build: ChatGPT for a first look at the data and for the [market research](prompts/05-deep-research.md), and Claude for the data explorer, the PRD, the code and its tests. The main [prompts](prompts/README.md) are here step by step, including the ones that failed (quoted in Spanish, with notes in English).

1. **[Discovery](prompts/01-discovery.md).** A first look at the data [with ChatGPT](prompts/00-chatgpt.md), and then a [data explorer](https://claude.ai/artifact/MPTYr3kC13ef9SgnCNgJQh) to understand the files, the product and the business, and to find opportunities for the fleet manager, the driver, finance and Clara's internal team. It is a working tool that keeps facts apart from hypotheses. It opens in Spanish and can be switched to English.
2. **[PRD](prompts/02-prd.md).** The [product requirements document](https://clara-fleet.up.railway.app/case/prd/) (in Spanish), checked against the brief point by point.
3. **[Clickable mockup](prompts/03-boceto.md).** Five screens without calculations, to settle the design before writing code.
4. **[First version](prompts/04-app.md).** Request a fill-up, decide it and see the spending.
5. **[Second version](prompts/04-app.md).** Exceptions, answers to fill-ups in doubt, closing, rules and three languages.
6. **[Third version](prompts/04-app.md).** A menu ordered by how often each part is used, the most urgent fill-ups, a page for each vehicle, card and station, a panel for each driver, searches and filters, suggested answers for fill-ups in doubt, the cost of each vehicle and driver, and the company's own fuel tanks.
7. **Fourth version.** The driver can ask by message, by voice or without signal.

Many of the changes in the last two came from [testing the published app](docs/testing.md).

| The files, in the data explorer | One finding, with its hypothesis and opportunity |
|:---:|:---:|
| <img src="docs/images/discovery-map.png" width="420" alt="Map of how the eight files connect"> | <img src="docs/images/discovery-finding.png" width="420" alt="Finding: the current system approved fill-ups that had reasons to be stopped"> |

The explorer counted 22 fill-ups with a reason to be stopped: the app rejects 18 and only alerts on the other 4.

## Where everything is

| What | Where |
|---|---|
| Prototype | [Open the app](https://clara-fleet-app.up.railway.app/?lang=en), or [run it on your computer](#run-it-on-your-computer) |
| Website that presents it | [clara-fleet.up.railway.app](https://clara-fleet.up.railway.app) |
| The rest of the case | [Case page](https://clara-fleet.up.railway.app/case/), [card flow](https://clara-fleet.up.railway.app/case/card-diagram/) and [go-to-market](https://clara-fleet.up.railway.app/case/go-to-market/) (in Spanish) |
| Prompts, step by step | [prompts/](prompts/README.md) (quoted in Spanish) |
| PRD with release plan and product decisions | [Read it on the website](https://clara-fleet.up.railway.app/case/prd/), or [in this repo](docs/04_PRD_MVP_Clara_Fleet.md) (in Spanish) |
| Testing: what I tried, what I found and what changed | [docs/testing.md](docs/testing.md) |
| Test guide: 60 tests to try the app step by step | [Read it on the website](https://clara-fleet.up.railway.app/case/testing-guide/) |
| Roadmap: what is done, what comes next and what could follow | [See it on the website](https://clara-fleet.up.railway.app/case/roadmap/) |
| Design guide and current colors | [docs/05](docs/05_Guia_de_diseno_Clara.md) and [docs/06](docs/06_Estilo_azul_variables.md) (in Spanish) |

And the code:

| Folder | What's in it |
|---|---|
| [src/rules/](src/rules/) | Approve, alert or reject, and exceptions |
| [src/closing/](src/closing/) | Papers and vehicle labels, answers, journal entries, exports and the transactions file |
| [src/data/](src/data/) | Reading, checking and saving the files |
| [src/metrics/](src/metrics/) | Spending, prices, cards and fuel tanks |
| [src/screens/](src/screens/) and [src/i18n/](src/i18n/) | Screens, and their texts in three languages |
| [src/guide/](src/guide/) and [scripts/guide/](scripts/guide/) | The help guide, and the script that records its videos by using the app |
| [tests/](tests/) | Named after what they test: `rules.*`, `closing.*`, `data.*` |
| [public/sample-data/](public/sample-data/) | The files of the case, unmodified |

## Run it on your computer

Built with React, TypeScript, Vite and Tailwind CSS, and tested with Vitest. You need Node 22.12 or newer.

```bash
npm install
npm run dev             # starts the app
npm test                # runs the tests
npm run build:one-file  # makes dist-single/clara-fleet.html, which opens with a double click
```

## Known limits

- Changes stay in one browser. A phone and a computer don't share requests.
- New requests carry the date the data ends, March 15, 2026, not today's.
- The vehicle and driver of a fill-up are the ones the driver declares.
- An alert is a sign to look closer, not proof of fraud.
- Voice was tried with the sample, not with a real microphone.
- The app is in English, Spanish and Portuguese. The English and Portuguese texts haven't been reviewed by a native speaker.

The rest of them, and how the numbers were checked: [Checks and limits](docs/checks-and-limits.md).
