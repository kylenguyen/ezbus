# Design

How the site works once every task has landed. The rules below are the intended behaviour; [interfaces.md](interfaces.md) holds the same rules as code.

## Parts

```mermaid
flowchart LR
  LTA[DataMall] --> lta[lta.ts]
  lta --> cache["cache.ts<br/>keeps when each stop loaded"]
  cache --> arr["arrivals.ts<br/>services + ageMs"]
  routes[(routes.ts<br/>route index)] --> facts["service-facts.ts<br/>towards, firstBuses"]
  stops[(stops.ts<br/>stop list)] --> facts
  arr --> idx[index.ts]
  facts --> idx
  stops --> links["finder-links.ts<br/>bus and stop names"]
  routes --> links
  links --> idx
  idx -- "/api/board, /api/arrivals, /api/places" --> glue["app.js, stop.js, route.js"]
  rules["origin.js, stop-logic.js, route-logic.js<br/>pure rules, now is a parameter"] --> cells["arrival-cells.js<br/>markup for one bus row"]
  rules --> glue
  cells --> glue
```

| Part | Responsibility |
|---|---|
| `src/cache.ts` | Remembers when each value was loaded, including while it serves an old value after a failure |
| `src/service-facts.ts` | Words for where a bus is headed; the first buses of each kind of day at a stop |
| `src/finder-links.ts` | Turns a finder query into a bus page or stop page link |
| `public/origin.js` | Board rules: freshness, overdue buses, walking time, boot, back link, folding, finder |
| `public/stop-logic.js` | Calendar: holidays, day type, next first bus |
| `public/route-logic.js` | Route rules: which direction, road headings, minutes on the approach |
| `public/arrival-cells.js` | The one copy of the arrival row's markup, used by all three pages |
| `public/app.js`, `stop.js`, `route.js` | Glue: DOM, `fetch`, storage, clock |

There is no new dependency, setting, service or server-side state.

## Old times

- The server sends `ageMs`, how old a stop's times are when it answers. The client turns that into `asOf = receivedAt - ageMs`, so a wrong phone clock does not matter.
- Each page shows `Times are N min old. Trying again.` above the affected rows once `now - asOf` passes 50 s. Normal refreshes never get there: 30 s between refreshes plus the 15 s server cache. The pages repaint every 10 s, so the notice appears within 60 s of the last good update.
- A stop can be old for a harmless reason: the tab was hidden, or the card was off screen. In both cases the page asks for new times at once and holds the notice back for up to 4 s, or until the request settles.
- The browser's `online` event also asks for new times at once.
- A bus more than 2 minutes past its time is dropped from every row. The next bus moves up; with none left the row shows `–`.
- While a route page shows the notice, it draws no bus on the line and dims no stop, because a position worked out from old times would be invented.
- If the first request fails, the page says `Timings unavailable — will retry.` instead of pulsing forever.
- Recovery can take up to about two minutes after the feed returns, because of the existing backoff and breaker. The notice stays up until then.

## Where a bus is headed

`towards` is a finished phrase from the server: `to Blk 112`, or `Loop at Opp Blk 101`. The first rule that gives an answer wins:

1. A loop service: `Loop at <LoopDesc>`, or `Loop service` with no description.
2. The next bus's `DestinationCode` from DataMall, when it is a known stop other than this one.
3. The first direction in the route index that calls here before its last stop: that last stop's name.
4. Nothing. The row has no second line.

It describes the next bus. Later buses on the same row are not compared with it.

## No buses

`firstBuses` is sent only with `services: []`. For each kind of day it holds the earliest service before 04:00 and the earliest from 04:00. The client looks for the next one today, then tomorrow. On the stop page the service rows stay under the sentence, each with its own first bus, as they do for a service that has ended.

## Holidays

The 2027 list is in `public/stop-logic.js`, from the Ministry of Manpower. A holiday uses the `sun` column. A year with no list falls back to the day of the week. Someone adds the next year's list once it is announced.

## Home page start

| Stored on the phone | What happens |
|---|---|
| An address | As today: board around it |
| `gps` door and a fix under 12 h old | As today: board at once, then a fresh fix |
| `gps` door and an older fix, with pins | Pins load at once, the page asks for a fix, then the board replaces them |
| `gps` door with no fix, or no door and no fix, with pins | `pins` journey: pins load, nothing asks for location, and a message offers both doors |
| A fix with no door (from a route page) | As today: `gps` |
| Nothing | As today: the welcome dialog |

A refusal never removes pins from the screen; the message sits above them. The `pins` journey stores nothing, so the next visit works the same way until a door is chosen.

## Reach

- Walking time is distance / 80 m per minute, as the cards already print. A bus that comes sooner than the walk is greyed, and the next bus says `Likely miss` where the crowding label would be. Nothing is marked at a stop the rider is standing at, or with no distance.
- Beyond 5 km there is no walking time. When the nearest stop that is not pinned is beyond 5 km, the unpinned cards are dropped and the page offers the address search. Mock mode is exempt, because its stops are few.

## Cards

- A row is the service number, three times, and a full-width second line for `towards`. The minutes keep their size.
- The number's link covers the row, and the stop name's link covers the card head, through a positioned `::after`. The star sits above it.
- A card with more than 8 services shows 6 and a button that lists the numbers it hides. Opening it lasts for the page view.

## Going back

- The link at the top of a stop or route page reads `document.referrer`. From inside ezbus it names that page and uses `history.back()`, so the browser restores the scroll position. Otherwise it reads `See buses near you` and opens the home page.
- Leaving the board from a card stores that card's place in `sessionStorage`. If the browser rebuilt the page instead of restoring it, the board scrolls back to the card once its stops have loaded. The record lasts 30 minutes and is used once.

## Route page direction

- "Use my location" keeps the direction on screen when it has a stop within 2 km that is at most 400 m further than the nearest stop on either side. Otherwise it switches and says so. When both sides are beyond 2 km, the page offers the stop and asks first, as today.
- `directionFor` still decides for a stop in the URL or a remembered stop.
- Changing direction shows the stop across the road as the place to board. It is still displayed and never stored.
- Minutes on the approach follow one bus: walking back from the boarding stop, they stop at the first stop whose time belongs to a later bus.

## Holding still

Each placeholder has the size of what replaces it: on the stop page one row per service in the server's HTML, on the route page a list at least one screen tall. The tip sits below the arrivals on the stop page.

## Look

- Six text sizes as tokens, `--t-1` to `--t-6`. No other `font-size` value appears in the stylesheet.
- Icons are CSS masks filled with `currentColor`, so they take the palette in both modes and need no script.
- Colours do not change. Notices use the existing text colours.
- From 40rem, cards keep their own height and the next card fills the gap (`grid-auto-flow: dense`, 8 px tracks).

## Limits

- `/api/board` stays `no-store`, and search queries are not logged.
- No page makes more upstream calls per refresh than today. The one extra request is the pins-only load while a returning rider waits for a fix.
- Nothing may be awaited between a tap and `getCurrentPosition` or `navigator.share`.
- Rollback is reverting the commits. The server adds response fields and removes none, so an open tab with old scripts keeps working.
