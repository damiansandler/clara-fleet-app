# Data dictionary

Eight files in `data/`. Everything is invented. Times are ISO 8601 with offset -03:00, money is BRL, volume is liters. The detailed window runs from 2026-03-02 00:00 to 2026-03-16 00:00 (the cutoff). Your app must also open another folder with the same files and other fleets.

| File | One row per | Notes |
|---|---|---|
| `fleets.csv` | Fleet of the operator | Legal entity, cost center, contracted vehicles (`eligible_vehicles`) and fictional credit terms |
| `vehicles.csv` | Vehicle | Only a sample of each fleet, and only for some fleets. `retired_on` is the first day out of service |
| `credentials.csv` | Card | `allowed_categories` is a list separated by `|`. `pin_ref` is a reference, never a PIN |
| `assignments.csv` | Card, vehicle and driver | One card can serve several vehicles. `shift` is `any`, `day` (06:00 to 18:00) or `night` |
| `sites.csv` | Site and fuel | Stations and internal tanks. `agreed_price_brl` applies from `agreed_from` to `agreed_to`, both included |
| `policies.csv` | Fleet and rule | `action` is what the operator wants when the rule is broken. `parameter` rows only feed other rules |
| `fleet_weeks.csv` | Fleet and week | 13 weeks of adoption and economics. `cards_delivered` and `vehicles_with_first_fillup` are cumulative. `active_vehicles` had at least one fill-up that week |
| `events.jsonl` | Event | Everything that happened, in order of arrival |

## Events

Each line has `event_id`, `source`, `type`, `operation_id`, `fleet_id`, `vehicle_id`, `driver_id`, `credential_id`, `site_id`, `occurred_at`, `available_at` and `data`. Fields that the source does not know are empty.

`occurred_at` is when it happened. `available_at` is when your product could have known it. They differ when a phone or a tracker had no signal.

| Type | `data` |
|---|---|
| `fillup_request` | `liters`, `amount_brl`, `fuel_type`, `odometer_km`, `category`, `offline`. Vehicle and driver are declared by the driver. `source` is the channel |
| `authorization` | `amount_brl`, `result` |
| `clearing` | `amount_brl`, `network_ref`: the final charge |
| `adjustment` | `amount_brl` (signed), `network_ref`, `reason` |
| `reversal` | `amount_brl`, `network_ref`: the authorization was cancelled |
| `receipt` | `fiscal_key`, `plate`, `liters`, `amount_brl`, `items`, `confidence`, `text`. Read from a photo |
| `fiscal_doc` | `fiscal_key`, `status`, `liters`, `amount_brl` |
| `telematics` | `lat`, `lon`, `odometer_km` |
| `maintenance` | `kind`, `parts_brl`, `labor_brl` |
| `toll` | `amount_brl`, `plaza` |
| `tank_receipt`, `tank_dispense`, `tank_reading` | `liters`. The reading is measured in the tank |

The history comes from the operator's current system, which approved every purchase. It shows what happened, not what should have happened.

## Load it in one command

`python3 loader.py data packet.sqlite`

It loads the eight files into SQLite, with one view per event type, so you can start in any language. It runs on Python 3.9 or later, with no installs and no network.
