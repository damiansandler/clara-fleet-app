# Checks and limits

## How the numbers were checked

- The 322 fill-ups of the case give the results worked out in the [PRD](04_PRD_MVP_Clara_Fleet.md#apéndice-f-criterios-de-aceptación): 269 approved, 35 with an alert and 18 rejected.
- Answering every fill-up in doubt leaves 311 ready, 9 waiting for a document and 2 cancelled. The entries of each one add up to zero and match what was charged.
- With the case data, 288 fill-ups are ready without anyone touching them, 25 need an answer, 7 are waiting and 2 were cancelled.
- The transactions file has one row per fill-up, 322 in all, and adds up to the spending on the Dashboard: R$ 277,165.74.
- A second folder, with other fleets, dates, rules and time offset, gives results worked out by hand. No fleet, date or fill-up of the case is written into the code.
- Files with one day, a whole year (8,372 fill-ups) and another year were uploaded in the browser: the dates follow the files and the totals match.
- With six times the data (546 vehicles and 36,954 events), it reads and calculates everything in about half a second on the machine where it was built.
- Sixteen invented companies were uploaded in the browser, from 5 to 504 vehicles: other fuels, other time zones, one day and six months, without rules, without GPS, without negotiated prices. Each one was made with known problems, and the app found them. The spending matches the total worked out apart in all of them.
- The same folder saved again by a spreadsheet gives the same results: semicolons, decimal commas, dates such as 15/03/2026, capitals, repeated rows or numbers between quotes. What can't be read is left out, and the app says which file, line and value.
- Files made on purpose to break it were uploaded too: charges below zero or without a number, dates of the year 9999, the same charge with two amounts, a column that comes twice, names with code inside. What can't be right is left out or named before replacing the data, and the rest of the total stays right.

The tests run on every push, in [ci.yml](../.github/workflows/ci.yml).

## Known limits

- Changes stay in one browser. A phone and a computer don't share requests.
- The vehicle and driver of a fill-up are the ones the driver declares.
- An alert is a sign to look closer, not proof of fraud. Fuel efficiency is an estimate: the files don't say whether the tank was filled each time.
- New requests carry the date and time the data ends, not today's, so they are decided with the rules in force at that point.
- The clock of the demo doesn't move, so an authorization says it ends with the day but you can't see it expire.
- What happens after a new request is chosen by hand, among eight cases, and carries the date of the demo. A payment without a request, a retired vehicle and a repeated invoice can't come from an approved request: they show with the fill-ups in the files.
- "Exported" means the file was downloaded. The app can't tell if it was loaded into an accounting system, so it never says "booked".
- Asking the driver for a receipt or for the vehicle is simulated: the app remembers it was asked, but no answer arrives.
- The voice has been tried with the sample, not with a real microphone. A browser without speech recognition says so and offers the sample or typing.
- Without signal, the phone only knows what it had before. Its answer is a check, not an approval, and the final decision is made when the request is sent. Losing the signal and that payment are simulated.
- The cost adds fuel, workshop and tolls. The fuel from the company's own tanks goes in liters, because the files don't bring its price. Workshop and tolls go to the driver assigned on that date, who may not have been driving.
- The last location is named after the nearest station: the files bring coordinates, not addresses.
- The suggested vehicle is an inference from location, shift, fuel or earlier requests. It says how sure it is, and nothing changes until someone accepts it.
- Without a request, a receipt that was badly read (below 0.6 of the confidence in the files) doesn't choose the vehicle: a person confirms it. In the case data the three below it have a request that matches.
- The receipt is drawn from the data read from it. The files have no photos.
- The app keeps the list of differences to claim, but it doesn't contact the station.
- Changing a price, a card or a vehicle applies to new requests only, and the station isn't told.
- The invoice key has 44 digits. A spreadsheet that opens a file by double click can round it. Import that column as text.
- When every date in the CSV files could be read both ways, such as 03/04/2026, the app takes the day first and says so.
- A vehicle marked as flex can take gasoline or ethanol, and the driver chooses. The files don't say how much of each is in the tank, so the fuel efficiency doesn't tell them apart.
- A false charge with a believable amount can't be told from a real one by the files alone. It counts in the spending, and it goes to review if its papers don't match.
- The amounts are always shown in reais. If a request, charge or document says it's in another currency, it's left out of the total and the app says so.
- A wrong date far in the future moves the date of the demo, because it's the last one in the files. The app shows the dates it found before replacing the data.
- The app only knows the rules and data in the case files. If a folder brings something else (a rule, a type of message, a column, a file, a state), the app names it before loading and says what happens if you go on. **Copy change request** copies a text to ask for it to be added. Rules it can't check stay listed in **Rules**.

## Languages

- The app opens in Spanish and remembers the language you choose. A link can choose it too: add `?lang=en`, `?lang=es` or `?lang=pt-BR`.
- The English and Portuguese texts haven't been reviewed by a native speaker.
- The date fields and the names in the files (stations, fleets, vehicles) don't follow the language chosen. The browser writes the first ones and the files bring the others.

## Publishing it

`npm run build`, then `npm start` on any server with Node. [railway.json](../railway.json) already has this for Railway. The app is open to anyone with the link, unless you set a password in `DEMO_PASSWORD`. Search engines are asked not to list it.

## Versions

The first version is commit [22ee244](https://github.com/damiansandler/clara-fleet-app/commit/22ee244a140e9a601f03f4ca7f0097259d5a7513). The second one is commit [1b112ba](https://github.com/damiansandler/clara-fleet-app/commit/1b112baaa3f6d31c1ae888977b53479643682e0b). The current code adds the third one, without the accountant role and the Excel files, and the fourth one. The plan for the next ones is in section 3 of the [PRD](04_PRD_MVP_Clara_Fleet.md#3-plan-por-versiones).
