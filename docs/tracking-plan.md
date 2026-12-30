# Tracking plan

What is counted in the case page, the website and the app, and why. The three send to one Amplitude project, "Clara Fleet Case", so a visit that goes from one to the next is read as one. The same file is in both repositories.

## Questions it answers

1. Who arrives, from where, and at which of the three addresses?
2. Of those who open the case, how many go on to the website, to the app, and in as Admin or Driver?
3. Which pieces of the case are opened, and which parts of the website are read?
4. Inside the app, what do people do: requests, authorizations, fill-ups resolved, journal entries, rules, their own data?

## Events

| Event | Where | When | Its own properties |
|---|---|---|---|
| Page Viewed | All | A page or a screen is shown. The letter, the prompts and the roadmap, which open over the case, count as pages | `page`, `role` (app), `referrer` (only the site, on arrival) |
| Section Viewed | Website | The title of a section was in sight for a second. Once per page load | `section` |
| Link Clicked | All | A link or a step of the first section is clicked. In the app, the logo that goes back to the website | `link`, `location` |
| Demo Opened | Website | "See demo", "Try demo" or a link to one screen of the app | `location`, `opens` |
| File Downloaded | All | A PDF, a zip, or a file made by the app | `file`, `location` |
| Role Entered | App | Someone goes in as Admin or Driver, or changes role | `role` |
| Request Sent | App | A driver asks for a fill-up | `how`, `case`, `result`, `reason` |
| Exception Requested | App | The driver asks for authorization | |
| Exception Answered | App | The Admin authorizes it or says no | `granted` |
| Payment Simulated | App | What happens after an approved request is chosen | `outcome` |
| Fill-up Resolved | App | A question about a fill-up is answered | `question` |
| Driver Asked | App | The driver is asked for the vehicle or the receipt | `about` |
| Setting Changed | App | A rule, limit, station, price, card or vehicle is changed | `setting` |
| Tank Movement Added | App | A movement or a measurement of an own tank is added | `kind` |
| Data Uploaded | App | Files are uploaded, and loaded or rejected | `result`, `problem` |
| Sample Data Restored | App | Someone goes back to the example | |
| Language Changed | App | Another language is chosen | `to` |

Every event also carries:

| Property | Values |
|---|---|
| `site` | `case`, `website`, `app` |
| `language` | Language of the page when it happened |
| `traffic` | `visitor`; `internal`, a browser marked with `?internal=1` (`?internal=off` undoes it); `automated`, a browser driven by a test |
| `ref` | Which link was used: `?ref=name` in the address. It goes along from one site to the next |
| `data` | App only: `sample` or `own` files |

Each visitor keeps the first site, the first `ref` and the first site they came from (`first_site`, `first_ref`, `first_referrer`).

## What is never sent

Names, plates, amounts, codes of vehicles, cards or fill-ups, typed or spoken text, and uploaded files or their names. There are no session recordings, and Amplitude's automatic capture and remote settings are off. Visitors are an anonymous number kept in a cookie. Amplitude receives the visitor's internet address, which it uses to tell the country and city.

## How it works

- **One visit across three addresses.** A click from one to another adds the anonymous number to the link, valid for five minutes. The page that opens reads it and takes it out of the address.
- **Each site forwards its own events.** The pages send to `/relay/e` on their own address, and the server hands them to Amplitude. It keeps nothing. On damiansandler.com, that site's own `/relay/e` does it.
- **Only the published addresses count.** Copies, tests and `localhost` send nothing. Neither does a browser with Global Privacy Control on.
- **If Amplitude fails, nothing changes for the visitor.**

The code: `assets/track.js` and `analytics.mjs` in the website's repository, `src/lib/track.ts` and `server/relay.js` in the app's.
