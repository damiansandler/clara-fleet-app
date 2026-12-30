# Testing

I tested the first part of V3 as a fleet manager and as a driver, on the published app with the data of the case. Claude guided me on what to test, screen by screen. For each point we wrote down what I tested, what I found and the change we agreed.

| Points reviewed | Changes done | Planned for later | Worked as expected |
|---|---|---|---|
| 30 | 28 | 1 | 1 |

The 28 changes are already in the [app](https://clara-fleet.up.railway.app/). I still have to test them again: see [what is left to test](#what-is-left-to-test).

## The three findings that changed the app most

### The app can suggest the vehicle, but a person confirms it

Ten fill-ups had no request, and their receipts had no plate. The app asked which vehicle it was and gave no clue. Now it suggests one, says why and shows how sure it is. The manager can accept it, ask the driver or choose another vehicle.

![The app suggests a vehicle, with its reason and medium confidence, and offers to accept it or ask the driver](https://clara-fleet.up.railway.app/case/assets/testing-suggestion.webp)

### The receipt has to be in view

A fill-up was flagged for a shop purchase, but the screen did not show where the amount came from. Now the receipt is drawn as a ticket, with the shop purchase highlighted. It says it is drawn from the data and is not a copy of the original.

![A receipt drawn as a ticket, with the shop purchase of R$ 38.61 highlighted](https://clara-fleet.up.railway.app/case/assets/testing-receipt.webp)

### If the documents already answer, there is nothing to ask

Two requests named the wrong fuel, but both receipts showed the right fuel and the right plate. Those fill-ups are now ready on their own, with a note. The list to review went from 27 to 25.

## Every point

The numbers follow the order of the review.

### Fill-ups

The app had the information to resolve each case, but the screen did not show it or did not say what happens next.

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 1 | A charge higher than its receipt | It was not clear who to claim from, or what accepting the difference meant | Two clear answers, claim it from the station or accept it as an expense, each with what happens next | Done |
| 2 | The same fill-up, after answering | I could not find what had been claimed | A “To claim” list in Accounting, with the station, the amount and the days pending | Done |
| 3 | A receipt with another vehicle’s plate | I could not tell if my answer changed the receipt | It says which vehicle takes the expense, and that the receipt stays as it is | Done |
| 4 | The same invoice on three fill-ups | The screen did not explain the problem | It shows the three together, suggests the one that matches and needs only one answer | Done |
| 5 | A receipt with a shop purchase | I could not see where the R$ 38.61 came from | The shop purchase is highlighted on the receipt and has its own label | Done |
| 6 | The receipt in the other fill-ups | It would help to see it every time | The receipt is drawn in the 318 fill-ups that have one. The other 4 offer to ask for it | Done |
| 7 | A payment with no request and no plate, on a card two drivers use | The app gave no clue about the vehicle | It suggests one, with the reason and how sure it is. It never confirms it alone | Done |
| 8 | A fill-up by a retired vehicle, answering that it was another one | I needed a way to search for the other vehicle | A search by plate, model or driver | Done |
| 10 | The same retired vehicle | I could not find where to change that it was retired | Its page lets you retire it or put it back in use | Done |
| 11 | The top of a fill-up | I wanted to open the vehicle, the driver and the card from there | Links to all of them and to the station, and back to the same fill-up | Done |
| 12 | A request for gasoline by a diesel vehicle | It was not clear what each answer did, or if a tax document could be changed | If the receipt confirms the fuel and the plate, there is nothing to answer. The receipt and the invoice never change | Done |
| 13 | A payment with another driver’s card | It was not clear why it can happen or how to resolve it | It says whose card it is and gives three answers: fine this once, assign the card, or it should not have been used | Done |

### Rules

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 9 | The rule for retired vehicles | It named one vehicle, as if there could only be one | It says what it checks and how many there are, with a link to the list | Done |
| 14 | The whole page | It was hard to follow, and I could not tell which rules only alert | Four groups by what they control. Each rule says if it rejects or alerts | Done |
| 15 | Changing who can authorize an exception | The app does not allow it. It should depend on each person’s role | Permissions by role are in the [PRD](https://clara-fleet.up.railway.app/case/prd/) as a next step | Planned |

### Drivers and authorizations

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 16 | A driver’s request | It looked as if the authorization had not been sent | Nothing. The request was already approved, so there was nothing to authorize | No change |
| 17 | The driver’s page, after the request | The new request was not there | New requests show at the top of the driver’s page and the vehicle’s page | Done |
| 18 | A request at a blocked station, as the manager | The button said “Authorize” before I could read the reason | The button says “Review”, and the driver’s reason is in view | Done |
| 26 | The different cases, as a driver | The app suggested cases of other drivers, I had to choose who to enter as first, and the phone showed too many stations | One button to enter as a driver. Nine cases next to the phone set the driver, the vehicle and the card, and fill in the request. One station is already chosen | Done |
| 27 | The name at the top, as a driver | It did not match the driver on the phone | It is the name of the driver on the phone. The role menu only says Admin or Driver | Done |
| 28 | A new request, seen from the Dashboard | It was not there | New requests show on the Dashboard, rejected ones too, and each answer has a link to see it as the Admin. They do not add to the spending, because there is no charge yet | Done |
| 29 | Trying the same case again | “Try again” deleted the request as soon as I tapped it | The old request is replaced only when the new one is sent. Two open tabs stay up to date with each other | Done |

### Vehicles, drivers, cards and stations

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 19 | List of vehicles | No search or filters | Search, and filters by model, fuel and status | Done |
| 20 | List of drivers | No search or filters | Search, and filters by shift, shared card, and no vehicle or card | Done |
| 21 | List of cards | No search or filters | Search, and filters by type, status and shared card | Done |
| 22 | One card | It could not be opened | A page with its spending and its fill-ups. The limit and the block are changed there | Done |
| 23 | List of stations | No search or filters | Search, and filters by fuel, price and status | Done |
| 24 | One station | It could not be opened or edited | A page to see its activity and edit its fuels and negotiated prices, with their dates | Done |

### Dashboard

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 25 | Changing the dates | I could not choose dates outside the file | Any date can be chosen. If there is no data, it says so and offers to see everything. Long periods are shown by week or by month | Done |
| 30 | Going back to all the dates | The button was there even when nothing had changed | It shows only after changing the dates, and says “Back to all dates” | Done |

## Trying to break it

I wanted to know what happens with files that aren’t the ones of the case. So I asked Claude to invent companies, damage their files and then attack the app with files made on purpose to stop it or to make it count wrong: 16 companies and 81 folders in all. They turned up 25 problems. Each one is now corrected, or named before the data is loaded. These are the ones that matter.

To try one, download it, unzip it and choose the folder in “Upload data”, on the first screen of the [app](https://clara-fleet.up.railway.app/). All the data is invented.

### Other companies

| # | What I tried | What happened | What changed | File |
|---|---|---|---|---|
| A1 | Sixteen companies, from 5 to 504 vehicles, with problems placed on purpose | The spending matched the total worked out apart in all of them, and the problems showed up with the right reason | Nothing | [One company](https://clara-fleet.up.railway.app/case/assets/test-files/another-company.zip), [light vehicles](https://clara-fleet.up.railway.app/case/assets/test-files/light-vehicles.zip), [504 vehicles](https://clara-fleet.up.railway.app/case/assets/test-files/504-vehicles.zip) |
| A2 | Two days in which most fill-ups have something wrong | Each one landed where it should: 30 ready, 6 to review, 3 waiting and 2 cancelled | Nothing | [Mostly wrong](https://clara-fleet.up.railway.app/case/assets/test-files/mostly-wrong.zip) |
| A3 | Flex vehicles, which take gasoline or ethanol | The app didn’t know them: 98 of 248 fill-ups went to review | Both fuels are right and the driver chooses. It went down to 7 | [Flex vehicles](https://clara-fleet.up.railway.app/case/assets/test-files/flex-vehicles.zip) |

### Files saved another way

| # | What I tried | What happened | What changed | File |
|---|---|---|---|---|
| B1 | Decimal commas and dates such as 15/03/2026, as a spreadsheet saves them | It lost 21 of 35 vehicles, or sent almost every fill-up to review | It reads them, and says in which order it read the dates | [Spreadsheet copy](https://clara-fleet.up.railway.app/case/assets/test-files/spreadsheet-copy.zip) |
| B2 | Capitals, and numbers between quotes | It rejected 246 of 248 fill-ups, or the spending was zero | It reads them the same | The same file |
| B3 | Repeated rows, and names such as “fleets (1).csv” | It showed twice the vehicles, or refused the files | Each row counts once, and the names are accepted | The same file |

### Files made to stop the app

| # | What I tried | What happened | What changed | File |
|---|---|---|---|---|
| C1 | A date in the year 9999 | The chart worked out 95,669 bars and took about 4 seconds | The row is left out, and the app says which one | [Made to break](https://clara-fleet.up.railway.app/case/assets/test-files/made-to-break.zip) |
| C2 | A quote that never closes | 32 of 35 vehicles disappeared, and it only spoke of one row | Only that row is lost | The same file |
| C3 | A name with 50,000 letters | It pushed most screens out of shape | It is cut | The same file |
| C4 | A vehicle with a code the browser keeps for itself | Its page showed an error | It is left out, and the app says so | The same file |
| C5 | Code and spreadsheet formulas hidden in names | Nothing ran, and the formulas were already switched off in the downloads | Nothing | The same file |

### Files made to miscount

| # | What I tried | What happened | What changed | File |
|---|---|---|---|---|
| D1 | A negative charge, and a gigantic one | The spending went down, or became infinite | They are left out, and the app says so | [Made to miscount](https://clara-fleet.up.railway.app/case/assets/test-files/made-to-miscount.zip), and the gigantic one in [Made to break](https://clara-fleet.up.railway.app/case/assets/test-files/made-to-break.zip) |
| D2 | A charge with no fill-up number, or with its type misspelled | It was missing from the spending, with no warning | It is named before the data is loaded | The same file |
| D3 | The same charge with two amounts | It used the first one and said nothing | It still uses the first one, and asks to check that fill-up | The same file |
| D4 | The same vehicle twice, with different data | It called it a repeated row | It says the data is different and which one it used | The same file |
| D5 | A refund larger than its charge | The spending went down, with no warning | It still counts, with a warning | The same file |

What no file can show is a false charge with a believable amount. It counts in the spending, and it only goes to review if its papers don’t match.

## What is left to test

- The 28 changes, on the new version
- Answering a driver’s request, yes and no, and what the driver sees
- Changing a limit and checking that it rejects a request above it
- Asking a driver for a missing receipt
- Accounting: downloading the entries and finding a resolved fill-up
- Reports: downloading the file and opening it
- The app in English and in Portuguese
- The app on a phone and in Safari
