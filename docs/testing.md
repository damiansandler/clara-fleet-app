# Testing

I tested the first part of V3 as a fleet manager and as a driver, on the published app with the data of the case. Claude guided me on what to test, screen by screen. For each point we wrote down what I tested, what I found and the change we agreed.

| Points reviewed | Changes done | Next improvements | Planned for later | Worked as expected |
|---|---|---|---|---|
| 69 | 51 | 15 | 2 | 1 |

The 51 changes are already in the [app](https://clara-fleet-app.up.railway.app/?lang=en). After them, I did the 24 high-priority tests of the test guide, and all of them worked. They left the [next improvements](#next-improvements). There is also a list of [what is left to test](#what-is-left-to-test).

The [test guide](https://clara-fleet.up.railway.app/case/testing-guide/) has the tests step by step. You can do your own and see my results.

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

The numbers follow the order of the review. Points 39 to 53 come from a later round: costs, own tanks, stations and requests without signal, tested on a preview before publishing them. Points 54 to 61 come from starting with no fill-ups and following one from the request to Accounting. Every step worked, and these are the improvements. Points 62 to 69 come from the rest of the high-priority tests: resolving fill-ups, requests that need an answer, Reports, Accounting, costs, and requests by message or without signal. Everything worked there too.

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
| 34 | The steps of a fill-up with its charge, receipt and invoice | The charge was listed before the receipt and the invoice, although it came later | The steps are listed by date | Done |
| 43 | The location, the odometer and the price of a fill-up | It was not clear if they belong to the fill-up or to the vehicle | They stay in the fill-up, because they compare what happened when it was paid. The vehicle’s page adds a summary: last odometer, last location, distance and its fill-ups with alerts | Done |
| 50 | Resolving a fill-up from a list, and leaving it | It should go back to the same section, so I can go on with the rest. The same in the whole app | Leaving goes back to the same list, at the same place. It works this way in every section | Done |
| 56 | A new fill-up in the list, as the manager | The vehicle and the driver share a column, and the station is not there | A column for each one, and filters by vehicle, driver and station | Next improvement |
| 57 | A fill-up after simulating its payment | I wanted to go from the charge to its transaction | A link from the charge to its transaction in Reports | Next improvement |
| 61 | A station that charged too much | It was not clear if claiming the difference sends a message or if I have to do it myself | The answer says what the app does and what is left for a person to do | Next improvement |
| 62 | A fill-up with a shop purchase, choosing who pays | It worked, but I could not tell what happens with each answer, where the decision shows later, or if it changes the entry for the accounting system | Each answer explains what happens next and where to see it. The same in the other cases to review | Next improvement |
| 68 | Finding one fill-up in the list | I had to choose “See more” several times to find it | Pages in the table, and a search by fill-up, driver or vehicle | Next improvement |

### Rules

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 9 | The rule for retired vehicles | It named one vehicle, as if there could only be one | It says what it checks and how many there are, with a link to the list | Done |
| 14 | The whole page | It was hard to follow, and I could not tell which rules only alert | Four groups by what they control. Each rule says if it rejects or alerts | Done |
| 15 | Changing who can authorize an exception | The app does not allow it. It should depend on each person’s role | Permissions by role are in the [PRD](https://clara-fleet.up.railway.app/case/prd/) as a next step | Planned |
| 51 | The page, with all the rules | It was hard to read. Each table could have a frame | Each group of rules has its own card, with the table inside | Done |

### Drivers and authorizations

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 16 | A driver’s request | It looked as if the authorization had not been sent | Nothing. The request was already approved, so there was nothing to authorize | No change |
| 17 | The driver’s page, after the request | The new request was not there | New requests show at the top of the driver’s page and the vehicle’s page | Done |
| 18 | A request at a blocked station, as the manager | The button said “Authorize” before I could read the reason | The button says “Review”, and the driver’s reason is in view | Done |
| 26 | The different cases, as a driver | The app suggested cases of other drivers, I had to choose who to enter as first, and the phone showed too many stations | One button to enter as a driver. Nine cases next to the phone set the driver, the vehicle and the card, and fill in the request. One station is already chosen | Done |
| 27 | The name at the top, as a driver | It did not match the driver on the phone | It is the name of the driver on the phone. The role menu only says Admin or Driver | Done |
| 28 | A new request, seen from the Dashboard | It was not there | It was first added as a card on the Dashboard, and then moved to the notifications (point 32). Each answer has a link to see it as the Admin. It does not add to the spending, because there is no charge yet | Done |
| 29 | Following an approved request to the end | It stays approved. The charge, the receipt and the invoice only come with a file | A “Simulate” button on the approved request. The same fill-up gets its documents, marked as simulated, and reaches Accounting and Reports | Done |
| 30 | Trying the same case again | “Try again” deleted the request as soon as I tapped it | The old request is replaced only when the new one is sent. Two open tabs stay up to date with each other | Done |
| 37 | The button to simulate the payment | It should say “Simulate” and let me choose what happens | Eight cases: everything in order, the charge is missing, the papers are missing, the amount does not match, there is a shop purchase, the plate is another vehicle’s, the charge arrived twice, and the payment was cancelled. Each one says where the fill-up ends up. You can also simulate that what was missing arrived, or remove the simulation | Done |
| 38 | The documents, after paying | How do the receipt and the invoice arrive? | In the data, the receipt is a photo from the driver and the invoice comes from the tax authority. Next improvement: the driver sends the receipt from their screen after paying | Planned |
| 45 | The answers on the phone | The icon should be centered, in a circle, and the request should be in a card | Every answer shows first what happened, with the icon centered, and then the request in a card | Done |
| 46 | A request without signal | It was not clear what the driver has to do. It should also be one of the cases in the list | It is the tenth case. The phone checks with the last data it had and says “You can fill up” or “Don’t fill up here”, with the reason. It makes clear that this is not an approval. The lack of signal is simulated | Done |
| 64 | A request that was not authorized, as the driver | It worked, but the message is split into three cards and could be simpler | A simpler message | Next improvement |
| 67 | The notice “It is not an approval”, without signal | I did not understand “The network decides when you pay”. “Network” can be read as the signal of the phone | “The card is approved or rejected only when you pay” | Next improvement |
| 69 | Asking for a fill-up with a message | It worked, but the odometer had to be filled in apart, in a field below | The message box says that the odometer can be written too. The app already understands it | Next improvement |

### Vehicles, drivers, cards and stations

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 19 | List of vehicles | No search or filters | Search, and filters by model, fuel and status | Done |
| 20 | List of drivers | No search or filters | Search, and filters by shift, shared card, and no vehicle or card | Done |
| 21 | List of cards | No search or filters | Search, and filters by type, status and shared card | Done |
| 22 | One card | It could not be opened | A page with its spending and its fill-ups. The limit and the block are changed there | Done |
| 23 | List of stations | No search or filters | Search, and filters by fuel, price and status | Done |
| 24 | One station | It could not be opened or edited | A page to see its activity and edit its fuels and negotiated prices, with their dates | Done |
| 47 | The prices, in the list of stations | It was hard to read. I could not tell what the list price is, or which station is the cheapest | Each price has its own column and says if it is negotiated or the list price, with an explanation. An arrow marks the cheapest and the most expensive station of each city | Done |
| 48 | The fuel filter, in Stations | There was no option to see all of them. The filter should go below the search | It opens with all the fuels, one column each. The filter is below the others | Done |
| 53 | Editing the prices of a station | The buttons were too big and badly aligned | Small buttons in one line, and an icon to remove a fuel | Done |

### Dashboard, dates and notifications

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 25 | Changing the dates | I could not choose dates outside the file | Any date can be chosen. If there is no data, it says so and offers to see everything. Long periods are shown by week or by month | Done |
| 31 | Going back to all the dates | The button was there even when nothing had changed | It shows only after changing the dates, and says “Back to all dates” | Done |
| 32 | The card with the new requests on the Dashboard | It looked out of place. It should be a notification that can be closed, and say that the request was approved automatically | A bell with three kinds of notification: needs your answer, approved automatically and rejected automatically. The card is gone from the Dashboard. Reading a notification does not resolve the request | Done |
| 33 | The date of a new fill-up | I made it today, but it had another date | The app takes the last moment of the file as today, so that requests are checked against its data. The strip at the top now shows the demo date and explains why | Done |
| 59 | The fill-ups that are ready for accounting | They could stand out more | A green sign next to them on the Dashboard | Next improvement |
| 60 | A fill-up whose charge has not arrived | It is under “Waiting for documents”, which can be misleading | It may get its own card | Next improvement |

### Accounting and Reports

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 35 | Reports, with one fill-up | I thought the row was only the payment. It was not clear what happens with a request that has no charge yet, or a payment with no request | A sentence says that each row is a whole fill-up, and that both of those cases are there too. “See more columns” shows that the table continues to the right | Done |
| 36 | Accounting, the file with the entries | Downloading the file does not mean that it was loaded into the accounting system | “Export journal entries” downloads the file and moves its fill-ups to “Exported”, not “accounted for”. A history lets you download the same file again or return the fill-ups to “Ready”, with the note “Exported before”. An exported fill-up cannot be changed until it is returned | Done |
| 49 | The lists in Accounting | They were hard to read. They could be tables, with the number and the money in cards | One card for each list, with how many and how much. Each list has its own table | Done |
| 58 | The file with the entries, with one fill-up | It was not clear that one fill-up makes two lines, the expense and the debt | The app shows it before the download | Next improvement |
| 63 | The table in Reports | It worked, but the decision is too far to the right, and the table is hard to go through | The status further to the left, filters, a choice of columns, pages and a better scroll | Next improvement |
| 65 | Exporting the entries, and what comes next | Nothing shows which entries were already accounted for, so I could not tell which ones still have to be loaded into the accounting system | A button, “I loaded it into the ERP”, and two states: exported and still to load, and accounted for | Next improvement |

### Costs and own tanks

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 39 | The cost of the vehicles, above the list | Too much text. It needed metrics, as in a dashboard | Four cards, each with its icon: total, fuel, workshop and tolls | Done |
| 40 | The spending with “No vehicle yet” | I did not understand it. It could be a warning, with a button to fix it | A yellow notice says how many fill-ups have no vehicle and how much they add up to, with a button to assign one | Done |
| 41 | The lists of costs | I should be able to open a vehicle from the table, and to sort by cost | The whole row can be opened. “Sort by” is in Vehicles and in both reports | Done |
| 44 | The company’s own tanks | The text left the buttons out of line, and the name of the one for measurements was not clear | The explanation moved to a tooltip. The buttons are aligned and say “Record fuel in or out” and “Record measured liters” | Done |
| 66 | Costs, when new files bring prices that are missing today | I asked if the app would use them. Claude checked: it says that it does not know them and the total does not change. If the price of an own tank comes in the file of stations, it gives no notice | Proposed: calculate the cost of the own tanks when their price comes, add insurance and salaries as other costs, and give a notice in that case | Next improvement |

### Upload data

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 54 | Uploading files with no fill-ups | It worked, but the message could make it clearer | A success message with a green check | Next improvement |
| 55 | Choosing what to upload | I wanted to upload a zip instead of a folder | It takes a zip | Done |

### The whole app

| # | What I tested | What I found | What changed | Status |
|---|---|---|---|---|
| 42 | Going from one page to another | There are many, and I could not tell at a glance if it was a fill-up, a vehicle, a card or a driver | Each page says what it is at the top, with its icon. The sections show their menu icon next to the title | Done |
| 52 | The cards, the metrics and the columns | Anything that is not obvious should have an explanation, in every section | Every section of the Admin has tooltips that explain each card, each metric and the columns that are not obvious | Done |

## Next improvements

These 12 improvements came from my tests and are not in the app yet. The numbers in brackets are the points above. The search, the confirmation of the exported files and the new costs are new features, so they are also in the [roadmap](https://clara-fleet.up.railway.app/case/#roadmap).

1. Fill-ups: a column each for the vehicle, the driver and the station, with filters. A search by fill-up number, driver or vehicle, and the list in pages. (56, 68)
2. Reports: the decision further to the left, filters, a choice of columns, and pages. (63)
3. Go from the charge to its transaction. (57)
4. When resolving a fill-up, explain what happens with each answer, where to see it later and if it changes the entry. When claiming from the station, make clear that the app sends no message. (61, 62)
5. Accounting: say before the download how many lines the file has and why. On the Dashboard, a green check on what is ready. (58, 59)
6. Each exported file stays pending until a person confirms that it was loaded into the accounting system, with who and when. (65)
7. “Waiting for the charge”, in its own card on the Dashboard when there is one. (60)
8. Driver: “Not authorized”, in a single message. (64)
9. Driver: the message box says that the odometer can be written too. The app already understands it. (69)
10. Without signal: “The card is approved or rejected only when you pay.” (67)
11. Upload data: a clearer success message, with a green check. (54)
12. Costs: add the fuel of the own tanks, insurance and salaries when the files bring them, and give a notice if the app does not use a price. (66)

## Trying to break it

I wanted to know what happens with files that aren’t the ones of the case. So I asked Claude to invent companies, damage their files and then attack the app with files made on purpose to stop it or to make it count wrong: 16 companies and 81 folders in all. They turned up 25 problems. Each one is now corrected, or named before the data is loaded. These are the ones that matter.

To try one, download it and choose the zip in “Upload data”, on the first screen of the [app](https://clara-fleet-app.up.railway.app/?lang=en). All the data is invented.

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
| D6 | Later: a fill-up with no request, and a badly read receipt that shows another vehicle’s plate | It gave the fill-up to that vehicle, with no warning | It goes to review as “Receipt badly read”, and a person confirms the vehicle | No public file |

What no file can show is a false charge with a believable amount. It counts in the spending, and it only goes to review if its papers don’t match.

## What is left to test

- The 36 tests of medium and low priority in the [test guide](https://clara-fleet.up.railway.app/case/testing-guide/)
- The changes that the 24 high-priority tests did not reach
- The next improvements, when they are in the app
- Changing a limit and checking that it rejects a request above it
- Asking a driver for a missing receipt
- Opening the file that Reports downloads
- The app in English and in Portuguese
- The app on a phone and in Safari
- Asking for a fill-up with the microphone and a real voice
