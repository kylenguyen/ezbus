# ezbus design improvements plan

- Plan: `design-improvements`
- Source: `docs/design-improvements/prd.md`
- Base branch: `main`
- Feature branch: `feature/design-improvements`
- Worker model: `opencode-go/deepseek-v4.1-flash`
- Max parallel: `3`

## Goal

- Within 60 s of bus times going stale, the first screen of the board, stop and route pages says so and how old they are.
- Every bus on the board and on stop pages says where it is headed, and the route page never changes direction without saying so.
- Pinned stops show on the home page whether or not location is available, and going back returns a rider to where they were.
- Every page uses one set of text sizes and icons, in today's colours, with rows that are easy to tap and pages that hold still while loading.

## Value

- Users: riders stop waiting on the wrong side of the road or for a bus that has gone. People who arrive from Google and pin a stop find it again the next day. Regular riders reach their usual bus with less scrolling.
- Maintainers: one copy of the arrival row's markup in place of three, tested directly, and one short set of text sizes.

Added complexity:

| Item | Who benefits | What changes for them | Without it |
|---|---|---|---|
| `src/service-facts.ts`: where a bus is headed, and a stop's first buses | Riders at a pair of stops | Each row says `to Blk 112`; an empty stop names its first bus | The right side of the road is known only after opening a route page |
| `src/finder-links.ts`: bus and stop names in the address search | Riders who type `157` or `toa payoh int` | One tap to that bus or stop | The search answers "No address matched." |
| `public/arrival-cells.js`: markup for one bus row | Riders on all three pages; whoever edits a row | Old, overdue and too-soon buses look the same on the board, stop and route pages | The same rules written three times in files no test can load |
| `ageMs`, `towards`, `firstBuses` and `links` in the API | Riders with an open board | Old times are dated correctly even if the phone's clock is wrong | The phone cannot tell a fresh answer from a 10-minute-old one |
| 2027 holiday list in `public/stop-logic.js` | Riders on a public holiday | The stop page opens on the timetable buses follow that day | New Year's Day opens on Weekdays. Needs a yearly update |
| `pins` start on the home page | People who pinned a stop after a search | Their stop is there the next day without giving a location | They see only "Location is blocked for this site." |
| `bus-board.return.v1` in `sessionStorage` | Riders going back to a long board | The card they left is on screen again | They land at the top, 709 px away |
| CSS mask icons and six text-size tokens | Riders on any phone; whoever edits styles | The same drawing everywhere, and steadier pages | Emoji differ per phone; 13 to 15 text sizes |
| A short script that packs cards on wide screens | Riders on tablets and desktops | No empty column beside a long card | A short card stretches to the height of its neighbour |

## Scope

In scope:
- Every requirement in areas A1 to A6 of the PRD.
- The doc lines in `AGENTS.md`, `style-guide.md` and `README.md` that these changes make untrue.

Out of scope:
- Ideas I1, I2 and I3.
- Changing any colour value.
- The tab title after a stop page loads, which the PRD leaves as an open question.
- Automating the yearly holiday update.
- Saying where the second and third bus go when they differ from the next one.

## Requirements

| Requirement | Tasks | Proven by |
|---|---|---|
| A1.1 Old times are marked, with their age | T1, T4, T7, T8, T9, T18 | J1 |
| A1.2 A bus long past its time is not shown as arriving | T4, T7, T8, T9 | J1, and "drops a bus more than two minutes past its time" |
| A1.3 The asterisk is explained on the first screen | T4, T7, T8, T9 | J1 |
| A1.4 An empty stop says when the next bus starts | T2, T5, T7, T8 | J2 |
| A1.5 A public holiday shows the timetable followed that day | T5, T8 | J2 |
| A2.1 Every bus shows where it is headed | T2, T4, T7, T8 | J1 |
| A2.2 "Use my location" does not silently change direction | T10, T17 | J3 |
| A2.3 The stop after switching is where the rider boards | T10 | J3 |
| A2.4 The stop list shows roads | T10 | J3 |
| A2.5 Minutes before the rider's stop read in order | T10 | "never falls on the way to the boarding stop" |
| A3.1 Pins show without location | T11 | J2 |
| A3.2 Location is explained before the browser asks | T11 | J2 |
| A3.3 The top link goes back, or says what it opens | T13 | J1, J2 |
| A3.4 Pinning says what it did | T8 | J2 |
| A3.5 Route and stop pages hold still | T15 | J3 |
| A4.1 The whole row and the whole heading can be tapped | T12 | J1 |
| A4.2 Going back returns to the same place | T12, T13 | J1 |
| A4.3 A long stop does not bury the next ones | T12, T17 | J1 |
| A4.4 A failed search says what to try, and finds buses and stops | T3, T14 | J2 |
| A4.5 Buses that leave before the walk is over are marked | T4, T7 | J2 |
| A5.1 One short set of text sizes | T16 | J3 |
| A5.2 Every link is turquoise | T16 | J3 |
| A5.3 One drawn icon set | T6, T8, T9 | J3, and the no-emoji tests |
| A5.4 Input outlines are easy to see | T16 | J3 |
| A5.5 Short cards take only their own height on wide screens | T16 | J3 |
| A6.1 Focus stays on the direction control | T10 | J3 |
| A6.2 A wrong stop code is answered in plain words | T8 | J2 |
| A6.3 Out of reach, the board offers the address search | T11 | J2 |

## Constraints and assumptions

- Times count as old after 50 s. A bus is dropped 2 minutes after its time. A card folds above 8 services and shows 6. Walking is judged at 80 m a minute and not at all beyond 5 km.
- `towards` describes the next bus on the row.
- "Use my location" keeps the direction on screen when its nearest stop is at most 400 m further than the nearest stop overall.
- No colour token changes value, and no new colour is added.
- The server only adds response fields, so a tab opened before a deploy keeps working.
- `/api/board` and `/api/arrivals` stay `no-store`; search queries are never logged.
- With an empty feed in the middle of the day, the board still says "No buses at this hour", followed by tomorrow's first bus.

## Shared context

- Stack: Node 22 or later, TypeScript 5.7 (strict, `noUncheckedIndexedAccess`), ESM with `.js` import extensions, Express 4. Hand-written HTML, CSS and JavaScript in `public/`, with no bundler.
- Install: `npm ci`
- Build: `npm run build`
- Typecheck: `npm run build`
- Lint: none
- Test, whole suite: `npm test`
- Test, one file: `npm run build && node --test dist/<name>.test.js` for `src/<name>.test.ts`
- Conventions:
  - Rules live in pure modules (`public/origin.js`, `public/stop-logic.js`, `public/route-logic.js`, `public/arrival-cells.js`): no DOM, `fetch`, `localStorage` or clock, and `now` is a parameter. `public/app.js`, `public/stop.js` and `public/route.js` hold only elements, requests, storage and events.
  - Tests are `src/*.test.ts`, run by `node:test`. They load a pure module with `await import(new URL('../public/origin.js', import.meta.url).href)`. The three glue files cannot be loaded, so tests read them as text: `readFileSync(new URL('../public/app.js', import.meta.url), 'utf8')`. Copy `src/pin-fold.test.ts:18-31`.
  - Every value put into `innerHTML` goes through `escape()` in the glue files, `escapeHtml` in `src/stop-page.ts:25`.
  - Exported functions in `public/` carry a JSDoc block with `@param` and `@returns`. Comments say why, in plain English and the present tense, and never mention plans, tasks or what the code used to do.
  - Colours come only from the tokens at `public/styles.css:46-73`. Green, amber and red (`--seats`, `--standing`, `--limited`) mean crowding and nothing else.
  - Anything tappable is at least 2.75rem tall. No text is under 0.7rem. Everything must fit at 320 px wide.
  - When a change makes a sentence in `AGENTS.md`, `style-guide.md` or `README.md` untrue, edit that sentence in the same commit, if the file is in the task's `files`.
- Gotchas:
  - Never run `node --test dist/`: it hangs. Name the file.
  - Nothing may be awaited between a tap and `getCurrentPosition` or `navigator.share`; iPhones then refuse silently, and no test can catch it.
  - `services: null` means the request failed; `services: []` means nothing is running. Keep them apart.
  - `src/modulepreload.test.ts` requires each page's `<link rel="modulepreload">` list to equal its script's import graph.
  - Several tests match source text exactly. When a step changes text that a test pins, the step says so; update that test to the new text and keep what it checks.
  - Server and client render some of the same markup, and both must change together: `buildStopPlate` with `renderPlate`, `buildRouteHead` with `renderHead`.
  - `docs/design-improvements/` is read-only for every task.
- Supporting docs:
  - [design.md](design.md): how the parts fit and the rules behind them. Read for the reason behind a rule.
  - [interfaces.md](interfaces.md): exact types, signatures, strings and CSS. Read the sections a task lists.
  - [e2e.md](e2e.md): made-up feed and browser scripts for the journeys. Workers don't need it.

## Task overview

| Task | Title | Depends on | Wave | Executor |
|---|---|---|---|---|
| T1 | Report how old each stop's times are | - | 1 | worker |
| T2 | Send where each bus is headed and a stop's first bus | T1 | 2 | worker |
| T3 | Find buses and stops by name in the address search | T2 | 3 | worker |
| T4 | Write the shared rules and markup for one bus row | - | 1 | worker |
| T5 | Know public holidays and the next first bus | - | 1 | worker |
| T6 | Draw icons from one set on the board and bus list | - | 1 | worker |
| T7 | Show destinations and old times on the board | T2, T4, T5, T6 | 3 | worker |
| T8 | Show destinations, old times and holidays on stop pages | T2, T4, T5, T6 | 3 | worker |
| T9 | Show old times and drawn icons on route pages | T3, T4, T6 | 4 | worker |
| T10 | Keep riders on the right side of the road | T9 | 5 | worker |
| T11 | Show pinned stops without a location | T7 | 4 | worker |
| T12 | Make whole rows tappable and fold long stops | T8, T11 | 5 | worker |
| T13 | Make the top link go back to where the rider came from | T10, T12 | 6 | worker |
| T14 | Offer buses and stops in the address search | T3, T13 | 7 | worker |
| T15 | Hold stop and route pages still while they load | T13 | 7 | worker |
| T16 | Use one set of text sizes and tidy links, outlines and cards | T14, T15 | 8 | worker |
| T17 | Show the walk after a location tap, and the buses a card unfolds | T16 | 9 | worker |
| T18 | Mark old times only on cards the page refreshes | T17 | 10 | worker |

## Tasks

### T1: Report how old each stop's times are
- depends_on: []
- executor: worker
- spec: outcome
- files: `src/cache.ts`, `src/cache.test.ts`, `src/arrivals.ts`, `src/arrivals.test.ts` (new), `src/types.ts`, `src/index.ts`, `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#server-arrivals`
- context:
  - Outcome: each stop in `/api/board` and `/api/arrivals` carries `ageMs`, the age of its times when the server answered, and it keeps growing while the feed is down.
  - `src/cache.ts:25-91` holds the class. The success branch at `:61-69` sets the entry; the failure branch at `:70-83` re-stamps an old value and must keep that value's `loadedAt`.
  - Produce in `src/cache.ts`: `interface Entry<T> { value: T; expiresAt: number; loadedAt: number }` and the method `loadedAt(key: string): number | null`.
  - Produce in `src/arrivals.ts`: `export interface StopArrivals { services: ArrivalService[]; ageMs: number }` and `arrivalsForMany(codes): Promise<Map<string, StopArrivals | null>>`. `ageMs` is `Math.max(0, Date.now() - loadedAt)`, read after the fetch settles.
  - Produce in `src/types.ts`:
    ```ts
    export interface StopTimes { services: ArrivalService[] | null; ageMs: number | null }
    ```
    `BoardStop` extends `BusStop` and `StopTimes`; each `ArrivalsResponse.arrivals` entry is `{ code: string } & StopTimes`. Keep the comment on `services` at `src/types.ts:196-202` and move it to `StopTimes`.
  - Callers: `src/index.ts:157-215` builds board stops with `services: null` in two places and fills them after the fetch. `src/index.ts:218-233` builds the arrivals entries.
  - Cache tests use the hand-driven clock at `src/cache.test.ts:11-19`.
- steps:
  1. Add `loadedAt` to `src/cache.ts` and its tests. Mention it in the class comment.
  2. Return `StopArrivals` from `src/arrivals.ts`, and test it in `src/arrivals.test.ts`. That file sets `process.env.LTA_ACCOUNT_KEY = 'test-key'` and `process.env.LTA_BASE_URL = 'http://datamall.test/ltaodataservice'` before a dynamic `import('./arrivals.js')`, and replaces `globalThis.fetch`, as `src/stops.test.ts:30-34` and the rest of that file do.
  3. Add `StopTimes` to `src/types.ts` and send `ageMs` from both endpoints in `src/index.ts`. `ageMs` is null exactly when `services` is null.
  4. In `AGENTS.md`, extend the `src/cache.ts` and `src/arrivals.ts` bullets (`AGENTS.md:388-397`): a failed refresh keeps the time the value was loaded, and the client uses `ageMs` to say how old times are.
- test_cases:
  - "reports when a value was loaded": a load at clock 1,000,000 gives `loadedAt('10001') === 1_000_000`, and `null` for a key never loaded.
  - "keeps the load time while serving a stale value": load, advance past the TTL, fail the next load; the old value is returned and `loadedAt` is still the first load's time.
  - "moves the load time on the next success": after that failure, advance past the backoff and load again; `loadedAt` is the new time.
  - "gives each stop its age": a successful stub for `10001` gives `services` and an `ageMs` from 0 to 1000.
  - "maps a stop that never loaded to null": a stub answering 500 for stop `10002`, which no other case loads, gives `null`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/cache.test.js dist/arrivals.test.js` → expect: exit 0, `fail 0`, with the five names above.
  3. `(PORT=18101 node dist/index.js >/dev/null 2>&1 & p=$!; sleep 2; curl -s 'localhost:18101/api/arrivals?stops=10001' | grep -o '"ageMs":[0-9]*'; kill $p)` → expect: prints one line, `"ageMs":` and a number under 1000.
- out_of_scope: TTL values, backoff and breaker behaviour, and anything under `public/`.

### T2: Send where each bus is headed and a stop's first bus
- depends_on: [T1]
- executor: worker
- spec: outcome
- files: `src/service-facts.ts` (new), `src/service-facts.test.ts` (new), `src/lta.ts`, `src/lta.arrivals.test.ts` (new), `src/mock.ts`, `src/types.ts`, `src/index.ts`, `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#wire-types`, `docs/design-improvements/interfaces.md#service-facts`
- context:
  - Outcome: every service in `/api/board` and `/api/arrivals` carries `towards`, and a stop with nothing running carries `firstBuses`.
  - T1 added `StopArrivals { services: ArrivalService[]; ageMs: number }` in `src/arrivals.ts` and `StopTimes` in `src/types.ts`. Import `StopArrivals`. Edit `StopTimes` in place: `services` becomes `ServiceTimes[] | null`, and `firstBuses` is added.
  - `src/lta.ts:449-455` is `RawBus` and `:484-504` is `fetchArrivals`. Add `DestinationCode?: string` to `RawBus`, and set `destinationCode` from `NextBus` only, trimmed, `''` becoming null. Real DataMall sends this field.
  - `mockArrivals` in `src/mock.ts:100-132` sets `destinationCode: null`, so mock mode uses the route index.
  - `routes.get(no)` returns `RouteService | null`, `routes.servicesAt(code)` returns `StopService[]`, and `stops.get(code)` returns `BusStop | null`. `RouteService.directions` is a `Map<1 | 2, { stops: string[], ... }>` (`src/routes.ts:31-44`).
  - `src/service-facts.ts` is pure: it takes records and a `nameOf` function, and imports only types.
- steps:
  1. Add the types from `interfaces.md#wire-types` to `src/types.ts`, and `destinationCode` to `src/lta.ts` and `src/mock.ts`.
  2. Write `towardsFor` and `firstBusesFor` in `src/service-facts.ts`, with tests.
  3. In `src/index.ts`, add one helper, `const stopTimes = (code: string, found: StopArrivals | null): StopTimes`, used by both endpoints. It maps each service to `ServiceTimes` (no `destinationCode` on the wire) and sets `firstBuses` only when `services` is `[]`.
  4. Test the `lta.ts` mapping in `src/lta.arrivals.test.ts`, with environment and `fetch` stubs as in `src/stops.test.ts`.
  5. In `AGENTS.md`, add a `src/service-facts.ts` bullet after the `src/arrivals.ts` one: what it decides, and that `towards` prefers DataMall's own destination over the route index.
- test_cases:
  - "names a loop by where it turns": `loop: true, loopDesc: 'Opp Blk 101'` gives `Loop at Opp Blk 101`; with `loopDesc: ''` gives `Loop service`.
  - "prefers the next bus's own destination": a known `destinationCode` gives `to <its name>` even when the route index says otherwise.
  - "ignores a destination that is this stop or unknown": falls back to the route index.
  - "uses the direction that leaves this stop": a stop that is last in direction 1 and first in direction 2 gives direction 2's last stop.
  - "says nothing when nothing is known": no route and no destination gives null.
  - "keeps the earliest bus before and after four in the morning": times `0010`, `0005`, `0538`, `0530` on weekdays give `0005` then `0530`.
  - "skips times that are not times": `''`, `-` and `2400` are ignored; with no valid time at all the result is null.
  - "reads the next bus's destination code": a stubbed feed with `NextBus.DestinationCode: ' 66001 '` gives `destinationCode: '66001'`; without the field gives null.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/service-facts.test.js dist/lta.arrivals.test.js` → expect: exit 0, `fail 0`, with the eight names above.
  3. `(PORT=18102 node dist/index.js >/dev/null 2>&1 & p=$!; sleep 2; curl -s 'localhost:18102/api/arrivals?stops=10001' | grep -o '"towards":"[^"]*"' | head -1; curl -s 'localhost:18102/api/arrivals?stops=10001' | grep -c destinationCode || true; kill $p)` → expect: prints `"towards":"Loop at Opp Blk 101"`, then `0`.
- out_of_scope: anything under `public/`, and the `/api/stop` and `/api/route` responses.

### T3: Find buses and stops by name in the address search
- depends_on: [T2]
- executor: worker
- spec: outcome
- files: `src/finder-links.ts` (new), `src/finder-links.test.ts` (new), `src/types.ts`, `src/index.ts`, `AGENTS.md`, `README.md`
- read_first: `docs/design-improvements/interfaces.md#finder-links`
- context:
  - Outcome: `/api/places?q=157` also returns a link to bus 157, and `q=toa payoh int` a link to that stop. `places` is unchanged.
  - The endpoint is `src/index.ts:287-300`. `relatedRows` (`src/index.ts:605-619`) shows how to join a service's two ends with `directionEndpoints`; build `summary` the same way, as plain text with no symbol in front of `Loop at`.
  - `stops.all()` returns `readonly BusStop[]`, so pass `[...stops.all()]`. `routes.get(no)` ignores case.
  - Keep `private, max-age=300`, the 400 under 2 characters, the 64-character cut, and never log the query.
- steps:
  1. Add `FinderLink` and `links` to `src/types.ts`.
  2. Write `finderLinks` in `src/finder-links.ts`, pure, with tests.
  3. Call it from `/api/places` in `src/index.ts` with the truncated query.
  4. In `AGENTS.md`, update the "One route, three answers" paragraph (`AGENTS.md:333`) and the `src/stops.ts` bullet (`AGENTS.md:374-380`): stop names and bus numbers are now answered by `src/finder-links.ts`, as links to their pages, never as places to rank the board from. In `README.md`, add one sentence to the `GET /api/places` row.
- test_cases:
  - "finds a bus by number": `157`, `bus 157` and `BUS 157` each give one bus link.
  - "finds a stop by its name": `toa payoh int` and `Toa Payoh Interchange` give the stop described `Toa Payoh Int`.
  - "keeps only exact names when there is one": with `Toa Payoh Int` and `Opp Toa Payoh Int` in the list, `toa payoh int` gives only the first.
  - "matches the start of the last word only": `blk 78` finds `Blk 78A`; `bl 78a` finds nothing.
  - "stays out of the way of a broad search": 4 stops matching and none exact gives no stop links.
  - "leaves codes and postal codes alone": `52021` and `310145` give `[]`.
  - "puts the bus first": a query matching a bus and a stop lists the bus link first.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/finder-links.test.js` → expect: exit 0, `fail 0`, with the seven names above.
  3. `(PORT=18103 node dist/index.js >/dev/null 2>&1 & p=$!; sleep 4; curl -s 'localhost:18103/api/places?q=bus%2074' | grep -o '"links":\[.*'; curl -s 'localhost:18103/api/places?q=310145' | grep -o '"links":.*'; kill $p)` → expect: a `links` list with `"kind":"bus","serviceNo":"74"`, then `"links":[]}`.
- out_of_scope: the finder's client side (T14), and `src/places.ts`.

### T4: Write the shared rules and markup for one bus row
- depends_on: []
- executor: worker
- spec: outcome
- files: `public/origin.js`, `public/arrival-cells.js` (new), `src/origin.test.ts`, `src/arrival-cells.test.ts` (new), `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#client-times`, `docs/design-improvements/interfaces.md#arrival-cells`
- context:
  - Outcome: `public/arrival-cells.js` can draw a bus row, and `public/origin.js` can say whether times are old, a bus is overdue, or a walk is too long. No page uses them yet.
  - Copy the cell markup from `renderEta`, `public/app.js:527-558`, including `LOAD_LABEL` and `LOAD_TITLE` at `public/app.js:502-507`. The output must be identical for a bus that is neither overdue nor too soon.
  - `minutesUntil(iso, now)` is at `public/origin.js:1180`; reuse it. `formatDistance` is at `:52` and `AT_STOP_M` at `:67`.
  - `public/arrival-cells.js` imports only from `./origin.js`. It escapes every value with its own `escapeHtml`, written like `escapeHtml` in `src/stop-page.ts:25-28` but taking any value through `String()`.
  - Add the new `origin.js` code under a heading comment `// --- arrival times ---`, before `minutesUntil`.
- steps:
  1. Add the constants and functions in `interfaces.md#client-times` to `public/origin.js`. `formatDistance` uses `walkMinutes` and prints the distance alone when it returns 0.
  2. Write `public/arrival-cells.js`, with a header comment saying it is the one copy of the arrival row's markup, shared by the three pages.
  3. Add tests to `src/origin.test.ts` and write `src/arrival-cells.test.ts`. The latter also checks that the module's source contains none of `Date.now`, `document`, `localStorage`, `fetch(`, as `src/origin.test.ts:31-42` does.
  4. In `AGENTS.md`, add a `public/arrival-cells.js` bullet next to the `public/stop-logic.js` one.
- test_cases:
  - "drops a bus more than two minutes past its time": times at −121 s, −120 s and +60 s keep the last two; an unreadable time is dropped; `null` gives `[]`.
  - "says nothing while times are fresh": ages 0 and 50,000 ms give `''`; `asOf` null gives `''`.
  - "says how old the times are": 50,001 ms gives `Times are 1 min old. Trying again.`; 600,000 ms gives `Times are 10 min old. Trying again.`.
  - "waits while a refresh is on its way": an old `asOf` with `heldUntil` 1 ms ahead gives `''`, and with `heldUntil` equal to `now` gives the notice.
  - "dates times from their age": `asOfFrom(5000, 100_000)` is 95,000; a null or non-number age gives null.
  - "finds an untracked bus among those shown": true for one in the first three upcoming buses, false when it is overdue or fourth.
  - "gives no walking time beyond five kilometres": `formatDistance(5000)` is `5.0 km · 63 min walk`; `formatDistance(5001)` is `5.0 km`.
  - "judges no walk at the stop you are standing at": `walkFor({ distanceM: 20 }, { mode: 'gps' })` is 0; the same stop with a place origin is 1; with no origin 0.
  - "draws a cell as the board does": a lead bus 4 min 30 s away with `monitored: true` and load `SEA` gives `<div class="eta eta-lead"><span class="eta-value">4<span class="eta-unit">min</span></span><span class="eta-load load-sea" title="Seats available">Seats</span></div>`.
  - "marks a bus that leaves before the walk is over": the same bus with `walkMins` 6 has classes `eta eta-lead too-soon` and the label `Too soon`; with `walkMins` 4 it is unchanged.
  - "moves the next bus up when the first has gone": `etaCells` with an overdue first bus shows the second as the lead, and always returns three cells.
  - "escapes the destination": `serviceTo('to <b>')` contains `to &lt;b&gt;`; `serviceTo(null)` is `''`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/origin.test.js dist/arrival-cells.test.js` → expect: exit 0, `fail 0`, with the twelve names above.
- out_of_scope: `public/app.js`, `public/stop.js` and `public/route.js`; existing tests other than adding to `src/origin.test.ts`.

### T5: Know public holidays and the next first bus
- depends_on: []
- executor: worker
- files: `public/stop-logic.js`, `src/stop-logic.test.ts`, `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#calendar`
- context:
  - `dayTypeFor` is at `public/stop-logic.js:81-86`; its comment says holidays are not known, which stops being true. `serviceStatus` at `:160` calls it for the day before, so holidays apply there with no change.
  - `fmtHHMM(hhmm)` at `:99` turns `'0538'` into `'05:38'`, and the private `toMinutes(hhmm)` at `:128` into minutes.
  - `firstBuses` comes from the server as `{ wd, sat, sun }`, each a list of 0 to 2 `{ serviceNo: string, time: 'HHMM' }`, earliest first.
  - Build the date key from `getFullYear()`, `getMonth() + 1` and `getDate()`, zero-padded. Do not use `toISOString()`, which is in UTC.
  - Tests build dates in the machine's own time zone with `new Date(2027, 0, 1, 12)`, as `at()` in `src/stop-logic.test.ts` does.
- steps:
  1. In `public/stop-logic.js`, add the `HOLIDAYS` table from `interfaces.md#calendar` with a comment giving its source, that it needs a new year's entries once the Ministry of Manpower announces them, and that a year with none falls back to the day of the week.
  2. Add `holidayName(date)`: the table's value, or null for no entry or an invalid date.
  3. Change `dayTypeFor` to return `'sun'` when `holidayName(date)` is not null, and rewrite its comment.
  4. Add `nextStart({ firstBuses, now })`, `noBusesMessage({ firstBuses, now })` and `holidayLine(date)` as `interfaces.md#calendar` defines them. Tomorrow is `new Date(y, m, d + 1, 12)`.
  5. In `AGENTS.md`, add to the `public/stop-logic.js` bullet that the public holiday list is there and must be extended every year.
- test_cases:
  - "treats a public holiday as a Sunday": Friday 1 January 2027 gives `sun`; Monday 8 February 2027 gives `sun`; Monday 4 January 2027 gives `wd`.
  - "names the holiday": 9 August 2027 gives `National Day`; 10 August 2027 and an invalid date give null.
  - "falls back to the day of the week in a year with no list": 1 January 2031, a Wednesday, gives `wd`.
  - "finds today's next first bus": Monday 4 January 2027 at 04:30 with `wd: [{ serviceNo: '157', time: '0538' }]` gives `{ serviceNo: '157', time: '05:38', tomorrow: false }`.
  - "looks to tomorrow once today's have gone": the same day at 23:50 gives the same `wd` entry with `tomorrow: true`.
  - "uses the holiday's times for tomorrow": Thursday 31 December 2026 at 23:50 gives the first `sun` entry.
  - "words the empty stop": `No buses at this hour. First bus: 157 at 05:38.`, the same ending ` at 05:38 tomorrow.`, and `No buses at this hour.` with `firstBuses` null.
  - "explains the holiday timetable": 1 January 2027 gives `Public holiday (New Year's Day): buses follow Sunday times.`; 4 January 2027 gives `''`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/stop-logic.test.js` → expect: exit 0, `fail 0`, with the eight names above.
- out_of_scope: `public/stop.js`, the server's timetable in `src/stop-page.ts`, and existing tests.

### T6: Draw icons from one set on the board and bus list
- depends_on: []
- executor: worker
- files: `public/styles.css`, `public/app.js`, `public/index.html`, `src/buses-page.ts`, `src/buses-page.test.ts`, `src/pin-fold.test.ts`, `src/icons.test.ts` (new), `style-guide.md`
- read_first: `docs/design-improvements/interfaces.md#icons`, `docs/design-improvements/interfaces.md#row-styles`
- spec: outcome
- context:
  - Outcome: the home page and `/buses` show no emoji or font-drawn symbols, and the styles that later tasks use exist.
  - Markup: `<span class="ic ic-star" aria-hidden="true"></span>`. Icons used here: `ic-star` (pinned), `ic-star-line` (not pinned), `ic-pin`, `ic-search`, `ic-loop`.
  - Places to change: `public/app.js:644` (`★` inside `pin-fold-star`), `public/app.js:698-700` (`★`/`☆` in the pin button), `public/app.js:1091` (`↻ Refresh location` becomes `Refresh location`), `public/index.html:429` (`📍`), `public/index.html:437` (`🔎`), `src/buses-page.ts:80` (`⟲ Loop at`).
  - Keep the arrows and marks that are text: `▾ › ← → × · – — ✓`.
  - `pin-fold-star` becomes `<span class="pin-fold-star ic ic-star" aria-hidden="true"></span>`. `src/pin-fold.test.ts:241` pins the old markup; update it.
  - `/buses` rows become `<span class="nb-name"><span class="ic ic-loop" aria-hidden="true"></span> Loop at Opp Blk 101</span>`; `src/buses-page.test.ts:54` and `:56` pin the old text.
  - The comment at `public/styles.css:421` describes emoji glyphs; rewrite it for icons, or remove it if nothing is left to say.
- steps:
  1. In `public/styles.css`, add the `.ic` rules from `interfaces.md#icons` after the `[hidden]` rule, with a short comment: one drawn set, coloured by `currentColor`.
  2. In `public/styles.css`, add the rules from `interfaces.md#row-styles` after the `.eta.scheduled` rules, and make the two `.service` changes that section lists.
  3. Replace the symbols in `public/app.js`, `public/index.html` and `src/buses-page.ts`.
  4. Update the two pinned tests and write `src/icons.test.ts`.
  5. In `style-guide.md`, add a short "Icons" section after "Shape and layout": one set in `public/styles.css`, used as a CSS mask, coloured by the text, hidden from screen readers, never an emoji or a font symbol; arrows inside sentences stay text.
- test_cases:
  - "the board and its page carry no emoji or font symbols": with comments removed, `public/index.html` and `public/app.js` contain none of `📍 🔎 🚍 ★ ☆ ↻ ⟲ ⇄ ↩`.
  - "every icon used is drawn": each `ic-<name>` in `public/index.html`, `public/app.js` and `src/buses-page.ts` has a `.ic-<name>` rule in `public/styles.css`.
  - "every icon sets both mask properties": the `.ic` rule contains `-webkit-mask:` and `mask:`.
  - "the third time is hidden by position on narrow phones": `public/styles.css` contains `.service > .eta:nth-child(4)` and not `.service > .eta:last-child`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/icons.test.js dist/buses-page.test.js dist/pin-fold.test.js dist/board-head.test.js` → expect: exit 0, `fail 0`, with the four names above.
- out_of_scope: the stop page (T8) and route page (T9) symbols, and text sizes (T16).

### T7: Show destinations and old times on the board
- depends_on: [T2, T4, T5, T6]
- executor: worker
- spec: outcome
- files: `public/app.js`, `public/index.html`, `public/styles.css`, `src/board-card.test.ts` (new), `style-guide.md`, `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#client-times`, `docs/design-improvements/interfaces.md#arrival-cells`, `docs/design-improvements/interfaces.md#calendar`
- context:
  - Outcome: every board row says where its next bus is headed, old times say how old they are, overdue buses are gone, buses that come before the walk ends are grey, and an empty stop names its first bus.
  - Each stop in `/api/board` and each entry in `/api/arrivals` now has `services` (each service with `towards: string | null`), `ageMs: number | null` and `firstBuses`.
  - Import, don't redefine. From `./arrival-cells.js`: `etaCells(buses, now, walkMins)`, `serviceTo(towards)`, `timesOld(notice)`. From `./origin.js`: `asOfFrom`, `hasScheduled`, `HOLD_MS`, `REFRESH_ON_VIEW_MS`, `SCHEDULED_KEY`, `timesNotice`, `upcomingBuses`, `walkFor`. From `./stop-logic.js`: `noBusesMessage`.
  - `renderEta`, `LOAD_LABEL` and `LOAD_TITLE` leave `public/app.js:502-558`; `renderTags` (`:561`) stays and is given the first upcoming bus.
  - `renderServices` is `public/app.js:578-608`. The row becomes: `service-id` div, then `etaCells(...)`, then `serviceTo(...)`. With `services` null or `[]` the sentence is a `<p class="card-msg">`; the null one keeps its text.
  - `loadBoard` (`:807-861`) assigns `board = data.stops ?? []`; `refreshArrivals` (`:867-904`) copies services by code. `src/pin-fold.test.ts` pins text in both functions, so keep those lines.
  - `#sched-key` is a new `<p class="sched-key" id="sched-key" hidden></p>` in `public/index.html`, directly after the `#coach` paragraph (`:190-193`).
- steps:
  1. In `public/index.html`, add `#sched-key` and the `modulepreload` links for `/arrival-cells.js` and `/stop-logic.js`, plus any module `stop-logic.js` imports.
  2. In `public/app.js`, give every stop `asOf` from `asOfFrom(ageMs, Date.now())` and `heldUntil = 0` when a board loads. On refresh, copy `services`, `firstBuses` and the new `asOf`.
  3. Draw rows with the shared cells, passing `walkFor(stop, origin)`. Put `timesOld(timesNotice({ asOf, now, heldUntil }))` first in the card body when `services` is not null.
  4. When the tab becomes visible, set `heldUntil = Date.now() + HOLD_MS` on every stop whose times are older than `REFRESH_ON_VIEW_MS`, repaint, then refresh as today. When a card older than that scrolls into view, do the same for that stop alone and ask for a refresh through one shared 250 ms timer, so that a fast scroll makes one request. When a refresh settles, whether it worked or not, set every `heldUntil` to 0 and repaint.
  5. Refresh on `window`'s `online` event.
  6. After each paint, show `#sched-key` with `SCHEDULED_KEY` once any drawn stop has `hasScheduled(stop.services, now)`. Once shown it stays until `resetBoard()`, so that it does not flicker.
  7. In `public/styles.css`, add `#sched-key { margin: 0 0 0.5rem; }` near `.coach`. Write `src/board-card.test.ts`.
  8. In `style-guide.md`, add to "Card anatomy": the row's second line (`.service-to`), the old-times line, and that neither uses a crowding colour. In `AGENTS.md`, add `arrival-cells.js` to the `public/app.js` bullet.
- test_cases:
  - "draws rows from the shared cells": `public/app.js` imports `etaCells` and `serviceTo`, calls `etaCells(` with `walkFor(`, and no longer defines `function renderEta(`.
  - "dates every stop's times": `loadBoard` and `refreshArrivals` both call `asOfFrom(`.
  - "puts the notice above the rows": in `renderServices`, `timesOld(` comes before `services-head`.
  - "asks again when the connection returns": a listener for `'online'` calls `refreshArrivals`.
  - "explains the asterisk above the board": in `public/index.html`, `id="sched-key"` comes before `id="board"`.
  - "names the first bus at an empty stop": `renderServices` calls `noBusesMessage(`, and `public/app.js` no longer contains `No buses at this hour`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/board-card.test.js dist/pin-fold.test.js dist/board-head.test.js dist/modulepreload.test.js` → expect: exit 0, `fail 0`, with the six names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/` with stops 52021 and 52008 pinned at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- acceptance:
  - No refresh path asks for more stops than today, and `/api/board` is not called again by any of these changes.
- out_of_scope: making rows tappable and folding long cards (T12); the boot sequence (T11).

### T8: Show destinations, old times and holidays on stop pages
- depends_on: [T2, T4, T5, T6]
- executor: worker
- spec: outcome
- files: `public/stop.js`, `public/stop.html`, `src/stop-page.ts`, `src/stop-page.test.ts`, `src/stop-view.test.ts` (new), `public/styles.css`
- read_first: `docs/design-improvements/interfaces.md#client-times`, `docs/design-improvements/interfaces.md#arrival-cells`, `docs/design-improvements/interfaces.md#calendar`
- context:
  - Outcome: the stop page shows the same rows and notices as the board, opens on the right timetable on a holiday, says what pinning did, and answers a wrong code in plain words.
  - The `/api/arrivals` entry has `services` (with `towards`), `ageMs` and `firstBuses`.
  - Import, don't redefine. From `./arrival-cells.js`: `etaCells`, `serviceTo`, `timesOld`. From `./origin.js`: `asOfFrom`, `hasScheduled`, `HOLD_MS`, `REFRESH_ON_VIEW_MS`, `SCHEDULED_KEY`, `timesNotice`, `upcomingBuses`. From `./stop-logic.js`: `holidayLine`, `noBusesMessage`.
  - In `public/stop.js`: `refreshArrivals` `:347`, `etaCell` `:364` (goes away, with `LOAD_LABEL`, `LOAD_TITLE` and `minutesUntil`), `serviceRow` `:426`, `arrivalsBody` `:463`, `DAY_LABEL` `:512`, `renderSched` `:535`, `codeEntry` `:574`, submit handler `:670`.
  - Icons, in `public/stop.js` and `src/stop-page.ts` alike: star button `<span class="ic ic-star-line" aria-hidden="true"></span>` (or `ic-star` when pinned); opposite link `<span class="ic ic-swap" aria-hidden="true"></span> Opposite · Opp Blk 84`.
  - Strings, verbatim:
    - After pinning, in `#sp-pin-note`: `Pinned. This stop is now at the top of your <a href="/">ezbus home page</a>.`
    - Wrong code: `A stop code has 5 digits, for example 52021.`
    - Day buttons: `Weekdays`, `Saturday`, `Sun &amp; PH`; the last also has `aria-label="Sundays and public holidays"`.
- steps:
  1. In `public/stop.html`, add `<p id="sp-pin-note" class="sp-pin-note" role="status"></p>` directly after the `#sp-plate` line, and the `modulepreload` link for `/arrival-cells.js`.
  2. Draw live rows with `etaCells(buses, now)` and `serviceTo(towards)`. A service whose buses are all overdue still counts as live and shows dashes.
  3. Keep `asOf` and `heldUntil` for the stop, with the board's rules: hold the notice for `HOLD_MS` when the tab returns with times older than `REFRESH_ON_VIEW_MS`, clear the hold when the refresh settles, and refresh on `online`. The notice is the first line inside the arrivals card.
  4. When the first arrivals request fails, show `Timings unavailable — will retry.` instead of the loading bars.
  5. When `liveServices` is `[]`, show `noBusesMessage(...)` as a `card-msg` line, followed by the usual rows built from `data.services`. With no services at all, show only the line.
  6. Put `<span class="sched-key">` with `SCHEDULED_KEY` after "Next buses" in the heading, when `hasScheduled(liveServices, now)`.
  7. Under "Today at this stop", show `holidayLine(new Date())` as `<p class="sp-holiday">` above the day buttons when it is not empty.
  8. On pin, fill `#sp-pin-note`; on unpin, empty it. Return focus to the star after `renderPlate()` in both cases.
  9. In `codeEntry`, add `novalidate` to the form, remove `pattern` and `required`, and add `<p class="sp-code-error" role="alert"></p>` after the form's controls. A submitted value that is not 5 digits writes the message there, sets `aria-invalid="true"`, and leaves the text and focus in the input.
  10. Style `.sp-pin-note:empty { display: none; }`, `.sp-holiday` and `.sp-code-error` in `public/styles.css` at 0.85rem in `--text`, and let `.sp-code-entry` wrap so that the message takes a full line.
- test_cases:
  - "the plate draws its icons from the set": `buildStopPlate` contains `ic ic-star-line` and `ic ic-swap`, and neither `☆` nor `⇄`. Update the existing plate tests only where they pin those symbols.
  - "the client draws the same icons": `public/stop.js` and `public/stop.html` without comments contain none of `★ ☆ ⇄`, and `renderPlate` contains `ic-swap`.
  - "draws rows from the shared cells": `public/stop.js` imports `etaCells` and no longer defines `function etaCell(`.
  - "says where a pinned stop went": `public/stop.js` contains the pinned sentence, and `public/stop.html` has `id="sp-pin-note"` with `role="status"`.
  - "answers a wrong code in plain words": `public/stop.js` contains the wrong-code sentence and `novalidate`, and no `pattern=`.
  - "explains a holiday": `renderSched` calls `holidayLine(`.
  - "keeps the rows when nothing is running": `arrivalsBody` calls `noBusesMessage(` and `public/stop.js` no longer contains `No buses at this hour`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/stop-view.test.js dist/stop-page.test.js dist/modulepreload.test.js` → expect: exit 0, `fail 0`, with the seven names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/stop/52021`, `/stop/52008` and `/stop/00000` at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: the loading placeholder's size and the tip's position (T15), the back link (T13), and the server's timetable table.

### T9: Show old times and drawn icons on route pages
- depends_on: [T3, T4, T6]
- executor: worker
- spec: outcome
- files: `public/route.js`, `public/route.html`, `public/route-logic.js`, `src/route-logic.test.ts`, `src/route-page.ts`, `src/route-page.test.ts`, `src/index.ts`, `public/styles.css`
- read_first: `docs/design-improvements/interfaces.md#client-times`, `docs/design-improvements/interfaces.md#arrival-cells`
- context:
  - Outcome: the route page says when its times are old, never draws a bus from old times, and uses the drawn icons.
  - Each `/api/arrivals` entry has `ageMs: number | null`. Import, don't redefine. From `./arrival-cells.js`: `etaCells`, `timesOld`. From `./origin.js`: `asOfFrom`, `hasScheduled`, `HOLD_MS`, `REFRESH_ON_VIEW_MS`, `SCHEDULED_KEY`, `timesNotice`, `upcomingBuses`.
  - In `public/route.js`: `refreshArrivals` `:376`, `refreshNext` `:414`, `renderHead` `:453` (`⟲`), `renderNotices` `:497` (`↩` at 509, `📍` at 515), `etaCell` `:562` (goes away, with `LOAD_LABEL` and `LOAD_TITLE`), `panelServices` `:596`, `renderWindow` `:651`, `panelActions` `:828` (`★`/`☆`), `renderPicker` `:849` (`📍`), `nextLine` `:901`, `updateLocDoor` `:1153` (`📍`, set through `textContent`).
  - In `src/route-page.ts`: loop badge `:196`, loop heading `:517`; the comment on `RelatedRow.summary` `:348`. In `src/index.ts:616` the summary starts with `⟲ `; drop the symbol and keep `Loop at X` as plain text. The `⇄` in the facts at `src/route-page.ts:404` is part of a sentence and stays.
  - Loop badge, client and server alike: `<p class="loop-badge"><span class="ic ic-loop" aria-hidden="true"></span> Loop at Opp Blk 101</p>`. The loop heading keeps its element and puts the same span in place of `⟲`. `src/route-page.test.ts:151`, `:160` and `:635` pin the old text.
  - `departureSummary` is at `public/route-logic.js:655`.
- steps:
  1. In `public/route-logic.js`, make `departureSummary` ignore buses that `upcomingBuses` drops. When the service has buses and all are overdue, return `{ state: 'ok', minutes: [] }`. `nextLine` prints `–` for an empty list.
  2. In `public/route.js`, keep `asOf` for the approach window (the oldest of the entries asked for that have times) and for the picker's live line. Hold, clear and refresh on `online` with the board's rules: hold for `HOLD_MS` when the tab returns with times older than `REFRESH_ON_VIEW_MS`, and clear when the refresh settles.
  3. In `renderWindow`, show `timesOld(...)` directly after `<p class="rt-sec">Approaching your stop</p>`, above the first list, so that it is on the first screen. Show it too inside `#rt-next` under the live line.
  4. Take each stop's lead from `upcomingBuses(buses, now)[0]`. While the notice shows, pass no placement to the spine: no bus mark and no dimmed stops.
  5. When the first window request fails, show `Timings unavailable — will retry.` in the panel instead of loading bars, and leave the minutes beside the stops above empty. `etaInline(lead, now)` keeps its signature in this task.
  6. Under the panel's row, show `<p class="sched-key hp-key">` with `SCHEDULED_KEY` when one of its three times is untracked.
  7. Replace the symbols with icons: `ic-loop` in the badge and loop heading, `ic-pin` in the nearest-stop chip and the location door, `ic-star`/`ic-star-line` in the pin button, and none in the return chip. The door's label changes in place without losing its icon.
  8. Add the `modulepreload` link for `/arrival-cells.js` to `public/route.html`. In `public/styles.css`, add `.hp-key { margin: 0; padding: 0 0.8rem 0.5rem; }` and give `.rt-sec + .times-old` and `.rt-next .times-old` no border or side padding, the second on a full line of its own.
- test_cases:
  - "leaves out a departure that has gone": buses at −3 min, +4 min and +12 min give `minutes: [4, 12]`.
  - "keeps an all-overdue service apart from one with no buses": only overdue buses give `{ state: 'ok', minutes: [] }`; no buses give `{ state: 'none' }`.
  - "draws the loop badge from the set": `buildRouteHead` for a loop contains `<span class="ic ic-loop" aria-hidden="true"></span> Loop at Opp Blk 101`.
  - "the client carries no emoji or font symbols": `public/route.js` without comments contains none of `📍 ↩ ★ ☆ ⟲`.
  - "draws the panel from the shared cells": `public/route.js` imports `etaCells` and no longer defines `function etaCell(`.
  - The three tests that read `public/route.js` go in `src/route-page.test.ts`.
  - "draws no bus from old times": in `renderWindow`, the placement depends on the notice being empty.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/route-logic.test.js dist/route-page.test.js dist/modulepreload.test.js` → expect: exit 0, `fail 0`, with the six names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/bus/139` and `/bus/139?stop=50011` at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: direction choice, wording of the chips, road headings and the order of the approach minutes (T10). `inferBusSegment` stays as it is.

### T10: Keep riders on the right side of the road
- depends_on: [T9]
- executor: worker
- spec: outcome
- files: `public/route-logic.js`, `src/route-logic.test.ts`, `public/route.js`, `src/route-view.test.ts` (new), `public/styles.css`, `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#route-rules`
- context:
  - Outcome: "Use my location" keeps the direction or says why it changed, the stop after a switch is named as where to board, the stop list shows roads, approach minutes read in order, and the direction buttons keep keyboard focus.
  - `public/route-logic.js`: `resolveAnchor` `:296-370`, `directionFor` `:382`, private `nearestStop(stops, lat, lon)` returning `{ stop, distanceM }`, `GUARD_DISTANCE_M` 2000, `JUMP_TOLERANCE_MS` `:674`. `formatMetres` and `minutesUntil` come from `./origin.js`.
  - `public/route.js`: `applyLadder` `:286`, `setAnchor(stop, source)` `:329` picks the direction with `directionFor`, `anchorPicked` `:354`, `renderNotices` `:497`, `etaInline(lead, now)` `:549`, `renderWindow` `:651`, `renderPickerList` `:938`, `applyFix` `:1128`, `onDirTap` `:1183`, the `use-anyway` case in `onAction`. Line numbers are from before T9, which edits the same file; find functions by name.
  - Strings, verbatim: chip `` You board at ${stop} · ${distance} from ${anchor stop} `` followed by the existing Change button, where `stop` is the translated stop's description; panel name `You board here` in both cases. The words `return stop` appear in no string the page shows.
  - A road heading is `<li class="road">Orchard Rd</li>`, with no `data-pick`.
- steps:
  1. In `public/route-logic.js`, export `SAME_PLACE_M`, `roadLabels` and `approachMinutes`, and give `resolveAnchor` the `preferDirection` input, as `interfaces.md#route-rules` defines them, with tests.
  2. In `public/route.js`, change `setAnchor` to `setAnchor(stop, source, direction)`, where `direction` is a direction number; fall back to `directionFor` when it is null. `applyLadder` passes the first direction's number to `resolveAnchor` as `preferDirection`, and `resolved.direction` to `setAnchor`. `applyFix` passes the direction on screen to `resolveAnchor` as `preferDirection`, keeps `resolved.notices`, and passes `resolved.direction` to `setAnchor`. `anchorPicked` passes the direction on screen. `use-anyway` passes `guardSuggestion.direction` and keeps only notices whose `reason` is `switched-direction`.
  3. Change the translated chip and the panel name to the strings above.
  4. In `renderPickerList`, put road headings into the full list (not search results). In `renderWindow`, put them only into the list below the panel, from the stops drawn there and not the folded ones, so that the panel does not move down the screen.
  5. In `renderWindow`, take inline minutes for the stops above from `approachMinutes(leads, now)`. `etaInline(minutes)` prints nothing for null and `due` for 0 or less, and still draws its loading bar before the first times land.
  6. In `renderHead`, remember the focused `data-dir` before the rewrite and focus the same button after it with `{ preventScroll: true }`.
  7. In `public/styles.css`, style `.spine li.road` at 0.75rem, 600, `--muted`, with the rail drawn and no node (`li.road::after { display: none }`).
  8. In `AGENTS.md`, update the two passages that describe the toggle's "translated return stop" (`AGENTS.md:128`) and the anchor ladder, in the same words as the code.
- test_cases:
  - "keeps the direction on screen when its stop is about as near": preferred direction's nearest 161 m, the other's 158 m gives the preferred stop, its direction and no notices.
  - "switches and says so when the other side is much nearer": 1900 m against 50 m gives the other stop and one notice, reason `switched-direction`, reading `Showing buses to B. The nearest stop towards A is 1.9 km away.`
  - "changes nothing without a preferred direction": the same input without `preferDirection` gives the nearest stop overall and no notices.
  - "offers the guard from the preferred direction too": preferred direction's nearest 2600 m and the other's 2400 m give `state: 'guard'` suggesting the preferred stop, with its `direction` and no notices.
  - "does not trade a near stop for one past the guard": preferred 2100 m and the other 1900 m give the other stop and the `switched-direction` notice.
  - "names a road only where it changes": roads A, A, B, '', B, A give `['A', '', 'B', '', '', 'A']`.
  - "never falls on the way to the boarding stop": lead minutes 4, 1, 6, 8 and then 2 at the boarding stop give `[null, null, null, null, 2]`.
  - "follows one bus back from the boarding stop": 9, 1, 2, 4 gives `[null, 1, 2, 4]`.
  - "evens out small disagreements": arrivals 130 s, 100 s and 200 s after `now`, furthest first, give `[1, 1, 3]`, because the first is lowered to the second's 100 s.
  - "calls the stop after a switch where you board": `public/route.js` without comments contains `You board at ` and neither `Return stop` nor `return stop`.
  - "keeps focus on the direction buttons": `renderHead` contains `document.activeElement` and `preventScroll: true`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/route-logic.test.js dist/route-view.test.js dist/route-page.test.js` → expect: exit 0, `fail 0`, with the eleven names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/bus/139` and `/bus/139?stop=50011`, before and after changing direction at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: `inferBusSegment` and `busMarkPlacement`, the server's stop lists, and existing tests.

### T11: Show pinned stops without a location
- depends_on: [T7]
- executor: worker
- spec: outcome
- review: opus
- files: `public/origin.js`, `src/origin.test.ts`, `public/app.js`, `src/board-start.test.ts` (new), `AGENTS.md`, `README.md`
- read_first: `docs/design-improvements/interfaces.md#board-start`, `docs/design-improvements/design.md#home-page-start`
- context:
  - Outcome: pinned stops and their times are on the home page when location is refused, ignored, or never asked for; nobody is prompted before choosing to use location; and far from Singapore the board says so.
  - `public/origin.js`: `decideBoot` `:187`, `dismissGate` `:463`, `ADDRESS_DOOR_LABEL` `:493`.
  - `public/app.js`, by name: `gate`, `hideGate`, `busy`, `loadBoard`, `onLocationRefused`, `locate`, `startWithLocation`, `showIntro` (computes `introVariant`), `DOOR`, `boot`. `located` is the board response's own flag.
  - The variant for `pinsGate` comes from calling `introVariant({...})` as `showIntro` does; `introVariantUsed` is set only once the dialog has been shown. Each door's click handler comes from `DOOR`, as in `dismissGate`'s caller.
  - `boardParams({ origin: null, lastLoc: null, pins, limit })` already sends only the pins, and `/api/board` then answers `located: false`.
  - `getPosition()` must be reached in the same task as the tap: nothing awaited above it in `startWithLocation`.
  - `src/pin-fold.test.ts` pins `boardParams({ origin, lastLoc, pins, limit: NEARBY_LIMIT })` and `located = data.located === true` in `loadBoard`; keep both.
  - `src/origin.test.ts:353` ("grandfathers a user who holds pins but no fix") describes the old behaviour; change it to expect journey `pins`, origin null and `persist` false, and rename it "shows pins without asking for a location".
- steps:
  1. Add `pins` to `decideBoot`, and `pinsGate`, `withinReach` and `outOfReachMessage` to `public/origin.js`, with tests.
  2. In `public/app.js`, add `loadPinnedOnly()`: it requests the board with the pins alone, and ignores the answer if a located board has landed since or the origin has changed. Otherwise it sets `located` from the answer and draws it, preparing stops exactly as `loadBoard` does (`asOf`, `heldUntil`). It returns false when the request fails, and never touches the gate.
  3. In `boot`, the `pins` journey shows `pinsGate(variant, pinCount)` above the skeleton, then calls `loadPinnedOnly()`; on failure it shows the existing `Could not load stops. Check your connection.` gate with Try again, which runs the journey again. It asks for no location.
  4. In `locate`, when there is no fresh fix and there are pins, call `loadPinnedOnly()` without awaiting it, before the permission check. After a fix, load the board when the rider has moved, the board is empty, or the board on screen is not `located`.
  5. In `onLocationRefused`, stay quiet only when nobody asked and a `located` board is on screen. Otherwise show the refusal above whatever is drawn; the pins stay.
  6. In `loadBoard`, hide the gate only for a board with a coordinate. Without one, show `pinsGate` for the current pins, so that unpinning the last stop leads to the two doors.
  7. In `loadBoard`, pass the stops through `withinReach({ stops, located, mock: data.mock === true })`, because `flagMock()` runs only after the first paint. When out of reach, show `outOfReachMessage(origin)` with `ADDRESS_DOOR_LABEL` as the only door, wired to `DOOR.code`, and draw the pins if there are any.
  8. In `AGENTS.md`, update the passage on grandfathering (`AGENTS.md:96-100`) and the gate passage near `AGENTS.md:594`. In `README.md`, update journey steps 3 and 4: pins stay on screen without a location.
- test_cases:
  - "shows pins without asking for a location": `pinCount` 1 with no origin and no fix gives `{ journey: 'pins', origin: null, persist: false }`; the same with a `gps` record and no fix.
  - "still uses a fix when there is one": a `gps` record, a fix and pins give `gps`.
  - "invites the rider to add the stops around them": `pinsGate('full', 2)` and `pinsGate('insecure', 2)` match the table in `interfaces.md`; `pinsGate('full', 0)` equals `dismissGate('full')`.
  - "drops stops out of reach": a located board whose nearest unpinned stop is 5001 m away keeps only pins and is out of reach; at 5000 m nothing changes; in mock mode nothing changes.
  - "says what the board covers": `No bus stops within 5 km of you. ezbus covers Singapore only.`, and with a place labelled `Blk 1` `No bus stops within 5 km of Blk 1. ezbus covers Singapore only.`
  - "asks for no location on a pins start": in `boot`, the `pins` branch calls `loadPinnedOnly(` and returns before `locate()`.
  - "reaches the location request before any await": in `startWithLocation`, the first `await` is on the `getPosition()` line.
  - "reloads once a fix replaces a pins-only board": the condition after `getPosition()` in `locate` includes `!located`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/origin.test.js dist/board-start.test.js dist/pin-fold.test.js` → expect: exit 0, `fail 0`, with the eight names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/` with a stop pinned and location refused, and `/` with nothing pinned at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: the welcome dialog, the finder, and any new storage key.

### T12: Make whole rows tappable and fold long stops
- depends_on: [T8, T11]
- executor: worker
- spec: outcome
- files: `public/styles.css`, `public/origin.js`, `src/origin.test.ts`, `public/app.js`, `src/board-rows.test.ts` (new), `style-guide.md`, `AGENTS.md`
- read_first: `docs/design-improvements/interfaces.md#card-folding`, `docs/design-improvements/interfaces.md#return-position`
- context:
  - Outcome: a tap anywhere on a bus row opens that bus, a tap anywhere on a stop's heading except the star opens the stop, a 24-service card shows 6 and a button, and going back to a rebuilt board shows the card the rider left.
  - The overlay is CSS only; the links and their text stay as they are. `z-index: 1` is needed, because `.eta.scheduled` uses `opacity` and would otherwise sit above the link:
    ```css
    .service,
    .sp-sched-row { position: relative; }
    .service > .service-id > a.service-no::after,
    .sp-sched-row > .service-id > a.service-no::after,
    #board a.card-link::after { content: ''; position: absolute; inset: 0; z-index: 1; }
    ```
    `#board .card-head` is already `position: relative` (`public/styles.css:1236-1238`); give `#board .card-head .pin` `z-index: 2`.
  - Keep the focus ring around the number, not the row.
  - The fold button, last in the card body:
    ```html
    <button class="more" type="button" data-more="52008" aria-expanded="false">Show all 24 buses<span class="more-list">141 142 143</span></button>
    ```
    `.more`: full width, at least 2.75rem tall, left-aligned, `--accent`, 600, 0.8rem, no background, `border-top: 1px solid var(--border)`, padding `0.5rem 0.8rem`. `.more-list`: its own line, `--muted`, 400. When open there is no list.
  - In `public/app.js`, by name: `renderServices`, `paintBodies`, `render`, `renderShells`, `resetBoard`, the `el.board` click listener, `boot`. `src/pin-fold.test.ts` forbids `fetch(`, `loadBoard(` and `refreshArrivals(` in that listener.
- steps:
  1. Add the overlay and the `.more` styles to `public/styles.css`.
  2. Add `serviceFold`, `RETURN_KEY` and `returnTarget` to `public/origin.js`, with tests.
  3. In `public/app.js`, keep the open cards in a `Set` of codes, cleared by `resetBoard()`. Draw `serviceFold(...)`'s services and button. A tap on `[data-more]` toggles the code, repaints, and returns focus to the button. The old-times notice, the walk and the asterisk key keep working for the services that are drawn.
  4. When a link inside a card is followed, write `{ code, top, open, pinsOpen, at }` to `sessionStorage` under `RETURN_KEY`, inside a `try`; `top` is the card's `getBoundingClientRect().top`, `open` is an array of every code in the `Set`, `pinsOpen` is `foldOpen`.
  5. In `boot`, read the record with `returnTarget(...)`, where `navigationType` is `performance.getEntriesByType('navigation')[0]?.type`, then remove it. Apply `open` and `pinsOpen` before the first paint. After the first paint that contains the card, scroll by the difference between its `top` and the saved one, once. Drop the target if the rider touches, scrolls or presses a key first.
  6. On `pageshow` with `event.persisted`, remove the record: the browser has already restored the place.
  7. In `style-guide.md`, describe the row as one target and the folded card under "Card anatomy". In `AGENTS.md`, update the sentence that says the bus number "carries nothing at all" (`AGENTS.md:113-116`), and add one line on `bus-board.return.v1`: `sessionStorage`, one card's place, 30 minutes, used once.
- test_cases:
  - "shows six of a long stop and lists the rest": 24 services closed gives 6 shown, 18 hidden numbers in order and `Show all 24 buses`; open gives 24 shown and `Show fewer buses`.
  - "leaves eight services alone": 8 gives all shown, no hidden and an empty label.
  - "returns to the card after going back": a valid record one minute old with `navigationType: 'back_forward'` comes back; so does one with `navigationType: 'navigate'`, referrer `https://ezbus.sg/stop/52021` and `siteOrigin` `https://ezbus.sg`.
  - "forgets an old, broken or unrelated place": 31 minutes old, a malformed string, a 4-digit code, and a fresh visit with no referrer each give null.
  - "the whole row opens the bus": `public/styles.css` has the three overlay selectors with `inset: 0` and `z-index: 1`, and the pin with `z-index: 2`.
  - "the fold button keeps its focus": the board's click listener handles `[data-more]` and calls `.focus()` on the redrawn button.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/origin.test.js dist/board-rows.test.js dist/pin-fold.test.js dist/board-head.test.js` → expect: exit 0, `fail 0`, with the six names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/` with stops 52021 and 52008 pinned, folded and unfolded at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: the back link's words (T13); choosing which buses show first (idea I2).

### T13: Make the top link go back to where the rider came from
- depends_on: [T10, T12]
- executor: worker
- files: `public/origin.js`, `src/origin.test.ts`, `public/stop.html`, `public/stop.js`, `public/route.html`, `public/route.js`, `public/buses.html`, `src/back-link.test.ts` (new)
- read_first: `docs/design-improvements/interfaces.md#back-link`
- spec: outcome
- context:
  - Outcome: on a stop or route page the top link names the ezbus page the rider came from and returns to it, or reads `See buses near you`.
  - The link is `<p class="back"><a href="/">← Back to board</a></p>` in `public/stop.html:73`, `public/route.html:69` and `public/buses.html:58`. The error pages repeat it in `renderGuard` (`public/stop.js`) and `renderMissing` (`public/route.js`).
  - `/buses` has no script and stays that way, so it only gets the new words.
- steps:
  1. Add `backLink` to `public/origin.js`, with tests. Parse the referrer with `new URL()` inside a `try`.
  2. In the three HTML files, change the link's text to `See buses near you`.
  3. In `public/stop.js` and `public/route.js`, when the script starts, call `backLink({ referrer: document.referrer, siteOrigin: location.origin, path: location.pathname })` and set the text and `href` of `.back a`. When `back` is true and `history.length > 1`, a plain click calls `preventDefault()` and `history.back()`; a click with a modifier key or another button is left alone.
  4. In `renderGuard` and `renderMissing`, change the link's text to `See buses near you`.
- test_cases:
  - "names the page the rider came from": with `path` `/stop/10001`, referrers `/`, `/stop/52021`, `/bus/157?stop=52021` and `/buses` on the site give the four labels and hrefs in `interfaces.md`, with `back: true`.
  - "says what the link opens for a first visit": no referrer, `https://www.google.com/`, a malformed referrer and the page's own path give `{ label: 'See buses near you', href: '/', back: false }`.
  - "does not trust odd paths": `/stop/123` and `/bus/1234567` on the site give the default.
  - "no page still says Back to board": none of the three HTML files, `public/stop.js` and `public/route.js` contains `Back to board`.
  - "goes back through the browser's history": `public/stop.js` and `public/route.js` contain `history.back()` after a check of `history.length > 1`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/origin.test.js dist/back-link.test.js dist/route-page.test.js dist/stop-page.test.js dist/buses-page.test.js` → expect: exit 0, `fail 0`, with the five names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/stop/52021`, `/bus/139` and `/buses`, opened directly and from the board at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: the wordmark link, and the "Open the live board" link on route pages.

### T14: Offer buses and stops in the address search
- depends_on: [T3, T13]
- executor: worker
- files: `public/origin.js`, `src/origin.test.ts`, `public/app.js`, `public/index.html`, `README.md`
- read_first: `docs/design-improvements/interfaces.md#finder-links`
- context:
  - `/api/places` returns `{ places, links }`, where a link is `{ kind: 'bus', serviceNo, summary }` or `{ kind: 'stop', code, description, roadName }`. An older cached answer may lack `links`.
  - `public/app.js`, by name: `fetchPlaces` maps rows to `{ place }`; `renderRows` draws them; `commitSearch` applies `commitDecision`; the `el.results` click listener and `choosePlace` commit a row by its `data-index`.
  - `public/origin.js`: `finderState` `:1107` keeps rows with a usable `place`; `commitDecision` `:584`; `SHORT_NOTE` `:937`; `NO_MATCH_NOTE` `:944`. `T4`, `T11`, `T12` and `T13` add code to this file, so find them by name.
  - Strings, verbatim:
    - `SHORT_NOTE`: `Keep typing — 2 letters, a 6-digit postal code, or "bus 8".`
    - `NO_MATCH_NOTE`: `No match. Try a postal code (310145), a road (Toa Payoh) or a bus (157).`
    - `#finder-hint` in `public/index.html`: `Postal code, building, road, bus or stop name`
  - Tests that pin the old strings: `src/origin.test.ts:1041`, `:1409`, `:1459` and `:1573`. Update only the strings.
- steps:
  1. In `public/origin.js`, add `export function linkRow(link)` returning `{ href, primary, secondary }` or null. Bus: `/bus/157`, `Bus 157`, the summary. Stop: `/stop/52008`, `Toa Payoh Int`, `Stop 52008 · Lor 6 Toa Payoh` (without ` · …` when there is no road). Encode the number and code with `encodeURIComponent`. Null for anything malformed.
  2. Let `finderState` keep a row that has either a usable `place` or a `link` that `linkRow` accepts, in the order given.
  3. In `commitDecision`, allow a highlighted link row to be chosen. After the 6-digit, 5-digit and too-short checks, choose index 0 when the first row is a bus link, or when the only row is a stop link. Otherwise keep today's answers.
  4. In `public/app.js`, make `fetchPlaces` return links first, as `{ link }`, then places. `renderRows` draws a link with `linkRow`'s two lines, escaped. Choosing one sets `location.href` to its `href`; choosing a place works as today.
  5. Change the three strings, and the finder sentence in `README.md` journey step 5: a bus number or stop name opens that page.
- test_cases:
  - "words a bus and a stop link": the two examples in step 1 give exactly those three fields, the bus with summary `A → B`; `{ kind: 'bus' }` gives null.
  - "keeps links in the list": one link and one place give two rows in order; a malformed link is dropped.
  - "Enter opens the bus that was typed": value `157` with a bus link first gives `{ action: 'choose', index: 0 }`.
  - "Enter opens the only stop that matches": one stop link alone gives index 0; a stop link with two addresses gives `wait`.
  - "digits still mean codes": value `52021` with a matching place row gives that row's index, whatever links are listed.
  - "says what to try when nothing matches": `finderState` and `commitDecision` both give the `NO_MATCH_NOTE` above.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/origin.test.js dist/pin-fold.test.js` → expect: exit 0, `fail 0`, with the six names above.
  3. `grep -c "location.href" public/app.js` → expect: prints `1`.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser, then open `/` with the address search open and `157`, `toa payoh int` and `zzzz` typed at 320 and 375 px. Nothing overlaps or is cut off, there are no page errors, and the task's outcome shows.
- out_of_scope: the server side, and the Recent list, which keeps only addresses.

### T15: Hold stop and route pages still while they load
- depends_on: [T13]
- executor: worker
- files: `public/stop.html`, `src/stop-page.ts`, `src/stop-page.test.ts`, `src/index.ts`, `public/stop.js`, `public/styles.css`
- spec: outcome
- context:
  - Outcome: nothing already on a stop or route page moves when its data lands, even on a slow connection.
  - Placeholders must be as tall as what replaces them. A stop page knows its number of services on the server, so the server writes one placeholder row per service.
  - `src/stop-page.ts:38-48` holds the `STOP_*_TARGET` strings, each found once in `public/stop.html` and replaced in `src/index.ts:539-582`. `src/stop-page.test.ts` has the test "every swap target appears verbatim, exactly once, in public/stop.html".
  - The new target, one line in both files:
    ```html
    <section id="sp-arrivals" aria-label="Next buses at this stop"><noscript><p class="card-msg">Live arrival times need JavaScript. The first &amp; last bus table below works without it.</p></noscript><p class="rt-sec">Next buses</p><div class="card skeleton" aria-hidden="true"><div class="sk-row"><span class="sk sk-no"></span><span class="sk sk-eta"></span></div></div></section>
    ```
  - What `buildStopArrivals(3)` returns: the same section, with this card, and three `sk-row` lines in it:
    ```html
    <div class="card skeleton" aria-hidden="true"><div class="services-head"><span>Bus</span><span>Next</span><span>Then</span><span>After</span></div><div class="sk-row">…</div></div>
    ```
    `buildStopArrivals(0)` has this card instead: `<div class="card"><p class="card-msg">Checking for buses…</p></div>`.
  - `arrivalsBody` in `public/stop.js` draws the loading bars when no arrivals have landed.
  - The server still sends no live times in HTML.
- steps:
  1. In `public/stop.html`, replace the `#sp-arrivals` section with the one-line target, and move the `#coach` paragraph and its comment to directly after that section. Update the comments: `#sp-arrivals` is now a swapped region holding placeholders only, and the tip sits after it so that its arrival moves no bus row.
  2. In `src/stop-page.ts`, export `STOP_ARRIVALS_TARGET` and `buildStopArrivals(count: number): string`.
  3. In `src/index.ts`, add `.replace(STOP_ARRIVALS_TARGET, buildStopArrivals(routes.servicesAt(stop.code).length))` for a known stop.
  4. In `public/stop.js`, make the loading state of `arrivalsBody` draw the same card, with the same classes and `aria-hidden`, for `data.services.length`, including the sentence for 0.
  5. In `public/styles.css`, add:
     ```css
     #sp-arrivals .service,
     #sp-arrivals .sk-row { min-height: 5.4rem; align-content: center; }
     #rt-body > .sk-spine { min-height: 100vh; min-height: 100svh; }
     .rt-next-times { min-height: 1.6rem; }
     ```
     Put a comment above each: the first two heights match so that rows replace bars in place; the list keeps the text below it off screen until the route lands; the last holds the line's height while its times load.
- test_cases:
  - "every swap target appears verbatim, exactly once, in public/stop.html": now includes `STOP_ARRIVALS_TARGET`.
  - "writes one placeholder row per service": `buildStopArrivals(3)` has three `class="sk-row"` and the four column heads.
  - "holds room for a sentence at a stop with no service": `buildStopArrivals(0)` has `Checking for buses…` and no `sk-row`.
  - "keeps the page readable without scripts": both have the `noscript` sentence.
  - "puts the tip under the arrivals": in `public/stop.html`, `id="coach"` comes after `id="sp-arrivals"`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/stop-page.test.js` → expect: exit 0, `fail 0`, with the five names above.
  3. `(PORT=18115 node dist/index.js >/dev/null 2>&1 & p=$!; sleep 2; curl -s localhost:18115/stop/10001 | grep -o 'class="sk-row"' | wc -l; kill $p)` → expect: prints `3`.
- gate:
  1. Follow `docs/design-improvements/e2e.md` sections Start, Browser and Layout shift, then `node shift.mjs` → expect: 12 lines, every number 0.100 or less.
- out_of_scope: the board's placeholders, and the plate's.

### T16: Use one set of text sizes and tidy links, outlines and cards
- depends_on: [T14, T15]
- executor: worker
- spec: outcome
- files: `public/styles.css`, `src/styles.test.ts` (new), `src/board-head.test.ts`, `public/app.js`, `style-guide.md`
- context:
  - Outcome: every `font-size` in `public/styles.css` is one of six tokens, every link is turquoise, input outlines are easy to see, and cards on wide screens keep their own height.
  - Tokens, in the first `:root`: `--t-1: 0.7rem; --t-2: 0.8rem; --t-3: 1rem; --t-4: 1.2rem; --t-5: 1.65rem; --t-6: 2.1rem;`
  - Mapping from every size in the file today:

    | Now | Token |
    |---|---|
    | `0.7rem`, `0.72rem`, `0.7em` | `var(--t-1)` |
    | `0.75rem` to `0.88rem` | `var(--t-2)` |
    | `0.9rem` to `1.05rem`, `16px` | `var(--t-3)` |
    | `1.15rem` to `1.35rem` | `var(--t-4)` |
    | `1.4rem` to `1.65rem` | `var(--t-5)` |
    | `1.8rem`, `2.1rem` | `var(--t-6)` |

  - Two exceptions: `#intro h2` takes `var(--t-4)`, because `--t-5` wraps to two lines. On `/buses`, `.bus-index` row names and ends take `var(--t-2)`, because `--t-3` cuts off 21 rows.
  - Inputs stay at 1rem or iPhones zoom the page. The lead minutes stay at 1.65rem.
  - `src/board-head.test.ts` pins `font-size: 1.5rem` on `.meta-code` and `0.78rem` on `.card-sub .meta-code`; change them to `var(--t-5)` and `var(--t-2)`, in the patterns (escape the brackets) and the messages.
  - The board grid is `.board` at `public/styles.css:961`, with its wide version inside the `min-width: 40rem` block. `.pin-fold` must keep `grid-column: 1 / -1`.
- steps:
  1. Add the tokens and apply the mapping. Fix comments that quote a size that changes.
  2. After the `[hidden]` rule, add `a { color: var(--accent); }`. Links that set their own colour keep it.
  3. Change the border of `input[type='search']` and `.sp-code-entry input` from `var(--border)` to `var(--muted)`.
  4. In the `min-width: 40rem` block, set `.board` to `grid-auto-flow: dense; grid-auto-rows: 8px; gap: 0 1rem; align-items: start;`, keeping its columns.
  5. In `public/app.js`, add `packCards()`: at `(min-width: 40rem)` set each child of `#board`'s `style.gridRowEnd` to `` `span ${Math.ceil((height + 16) / 8)}` ``, where `height` is its `getBoundingClientRect().height`; below that width clear it. Call it after every paint, including the skeleton's, and when a `ResizeObserver` on `#board` fires or the media query changes. Skip the observer where it does not exist.
  6. Write `src/styles.test.ts`.
  7. In `style-guide.md`, replace quoted text sizes with tokens, add the six sizes and the rule that no other size is allowed, and describe the packed grid beside the 40rem breakpoint.
- test_cases:
  - "every text size is one of the six tokens": every `font-size:` in `public/styles.css` outside comments matches `var(--t-[1-6])`, and the six tokens have the values above.
  - "links take the palette's colour": the sheet has a bare `a` rule with `color: var(--accent)`.
  - "input outlines use the muted text colour": both input rules have `border: 1px solid var(--muted)`.
  - "colours have not moved": the light and dark values of `--accent`, `--bg`, `--surface`, `--border`, `--muted`, `--seats`, `--standing` and `--limited` equal those at `public/styles.css:46-103` today, written out in the test.
  - "cards on wide screens are packed": the 40rem block sets `grid-auto-rows: 8px`, and `public/app.js` has `packCards` called from `render`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/styles.test.js dist/board-head.test.js dist/pin-fold.test.js dist/icons.test.js` → expect: exit 0, `fail 0`, with the five names above.
  3. `grep -cE "font-size: *[0-9.]+(rem|em|px)" public/styles.css` → expect: exit 1, prints `0`.
- gate:
  1. Follow `docs/design-improvements/e2e.md` sections Start, Browser and Text sizes, then `node look.mjs` → expect: 14 lines, each with at most 6 sizes, none below 11.0, `"blue":0` and `"overflow":false`.
  2. Manual: open `/` at 320 px and at 1440 px with stops 52021 and 52008 pinned. Nothing overlaps or is cut off, and no card has more than one row's height of empty space.
- out_of_scope: colour values, spacing, and the share card in `tools/`.

### T17: Show the walk after a location tap, and the buses a card unfolds
- depends_on: [T16]
- executor: worker
- files: `public/route.js`, `src/route-view.test.ts`, `public/app.js`, `src/board-rows.test.ts`
- context:
  - Outcome: a rider who opens a route page first and taps "Use my location" sees how far the boarding stop is, and a rider who taps "Show all 24 buses" sees the next buses, not the end of the list.
  - `userDistanceM` in `public/route.js` reads the board's origin record, and `originCoord(null, fix)` is null. The location tap saves the fix but writes no origin record, because choosing where the board starts belongs to the home page. `decideBoot` in `public/origin.js` already reads a saved fix with no origin record as `gps`.
  - The `[data-more]` branch of the `el.board` click listener in `public/app.js` calls `.focus()` on the redrawn button. Opened, that button is below the new rows, so the browser scrolls past them.
- steps:
  1. In `userDistanceM`, use `readOriginRecord(readRaw(ORIGIN_KEY)) ?? { mode: 'gps' }` as the origin, and say in its doc comment that a fix with no origin record counts as the rider's position, as on the home page. Write nothing new to storage.
  2. In the `[data-more]` branch, focus the redrawn button with `{ preventScroll: true }` when the tap opened the card, and with a plain scroll-into-view focus when it closed it, because closing leaves the rider below the card. Say why in a short comment.
- test_cases:
  - "measures the walk from a saved fix alone": `userDistanceM` in `public/route.js` contains `?? { mode: 'gps' }`.
  - "opening a long stop does not scroll past its buses": the board's click listener passes `preventScroll` to the `[data-more]` button's `.focus(`.
  - "the fold button keeps its focus": still passes. Its pattern `/\.focus\(\)/` may become `/\.focus\(/`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/route-view.test.js dist/board-rows.test.js dist/pin-fold.test.js` → expect: exit 0, `fail 0`, with the three names above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser. In a fresh browser open `/bus/139` and tap `Use my location`: the panel reads `You board here · 161 m`. Then open `/` with stop 52008 pinned and tap `Show all 24 buses`: the page does not scroll. Tap `Show fewer buses`: the button is on screen.
- out_of_scope: writing the board's origin from a route page, and the anchor ladder.

### T18: Mark old times only on cards the page refreshes
- depends_on: [T17]
- executor: worker
- files: `public/app.js`, `src/board-card.test.ts`
- context:
  - Outcome: with the feed healthy, no card on the board ever says its times are old, however long the page is open or however fast the rider scrolls. With the feed down, every card on screen still says so.
  - `refreshArrivals` asks only for cards in `visible` and for the pins, so the times of every other card pass 50 s in normal use. `paintBodies` then draws `Times are 1 min old. Trying again.` on cards nobody is retrying, and a fast scroll shows it.
  - `observer` adds a card to `visible` when it comes within 200 px of the screen. If its times are over `REFRESH_ON_VIEW_MS` old, it sets `heldUntil`, repaints and asks for new times, and the repaint after that request draws the notice if the times are still old. So a card that enters the screen needs no notice before then.
  - `observer` is null where `IntersectionObserver` is missing; then every card is refreshed.
- steps:
  1. In `renderServices` in `public/app.js`, draw the old-times line only when `observer` is null or `visible` has the stop's code; otherwise `notice` is `''`. Say why in a short comment. Change nothing in `refreshArrivals`, `observer` or `timesNotice`.
- test_cases:
  - "marks old times only where the page refreshes them": `renderServices` contains `visible.has(stop.code)` before `timesOld(`.
- verify:
  1. `npm run build` → expect: exit 0, no errors.
  2. `npm run build; node --test dist/board-card.test.js dist/pin-fold.test.js` → expect: exit 0, `fail 0`, with the name above.
- gate:
  1. Manual: follow `docs/design-improvements/e2e.md` sections Start and Browser. Open `/` with stops 52021 and 52008 pinned and the location in use, wait 75 s and scroll to the bottom at once: no card shows the old-times line. Then run `curl 'localhost:9099/_mode?set=500'` and wait 75 s: every card on screen shows it.
- out_of_scope: the stop and route pages, and which stops a refresh asks for.

## End-to-end verification

Run in the integration worktree on `feature/design-improvements` once every task is merged. Every check must pass and every journey be proven before the feature is reported done.

Branch-wide checks, besides Install, Build, Typecheck, Lint and the whole suite from Shared context, which always run:
1. `git diff main --stat -- data public/fonts tools docs/design-improvements/prd.md docs/design-improvements/walkthrough` → expect: no output.
2. `grep -rnE "Back to board|return stop ·|No address matched" public/*.html public/app.js public/stop.js public/route.js public/origin.js` → expect: exit 1, no output.

### J1: A regular rider finds the right 157, and is told when times are old
- proves: every bus says where it is headed, whole rows open a bus, going back keeps the place, long stops fold, and old times are marked on every page.
- start: follow Start and Browser in `docs/design-improvements/e2e.md`. Use `open({ perm: true })` at 375 × 667 and open `http://localhost:8090/`. Pin stops by setting `localStorage['bus-board.pins.v1']` to `[{"code":"52021","description":"Blk 84","roadName":"Lor 2 Toa Payoh"},{"code":"52008","description":"Toa Payoh Int","roadName":"Lor 6 Toa Payoh"}]` and `localStorage['bus-board.origin.v1']` to `{"mode":"gps"}`, and reload, then tap `Use my current location` above the pins, because a browser with pins and no saved location shows only the pins until asked.
- do:
  1. Read bus 157 at Blk 84 (52021) and at Opp Blk 84 (52029).
  2. Look at the Toa Payoh Int card and find where the first unpinned stop starts. Tap `Show all 24 buses`.
  3. Scroll to bus 139 on that card and tap its minutes. On the route page, tap the link at the top.
  4. Run `curl 'localhost:9099/_mode?set=500'`, wait 60 s on the board, then open `/stop/52021` and `/bus/139?stop=50011` in the same browser. Wait 3 minutes and look again.
  5. Run `curl 'localhost:9099/_mode?clear=all'` and wait up to 2 minutes.
  6. On the board, go offline with `context.setOffline(true)` and wait 60 s.
- see:
  1. `to Blk 112` at 52021 and `to Toa Payoh Int` at 52029, without opening anything. Where a time has an asterisk, `* From the timetable, not tracked live` is on the first screen.
  2. The card shows 6 buses and a button naming 18 more; the first unpinned stop starts within 1334 px of the top of the page. After the tap all 24 are there, and the first of the 18 new ones is on screen where the button was.
  3. The address is `/bus/139?stop=52008`. The link reads `← Back to your stops`, and afterwards the Toa Payoh Int card is on screen.
  4. `Times are 1 min old. Trying again.` (or more minutes) is on the first screen of all three pages. Later, no bus that was due more than 2 minutes ago says `Arr`, `due` or a number.
  5. The notices go without a reload.
  6. The notice is on the first screen again within 60 s.
- evidence: a screenshot of each numbered step, and the measured offset in step 2.

### J2: A visitor from Google pins a stop and comes back the next day
- proves: pins show without a location, nobody is prompted before choosing, links and messages make sense to a newcomer, and the search finds buses and stops.
- start: follow Start and Browser in `docs/design-improvements/e2e.md`. Use `open({ perm: false })` at 375 × 667 and open `http://localhost:8090/stop/52021` directly.
- do:
  1. Read the link at the top. Tap the star.
  2. Open `http://localhost:8090/` in the same context. Then tap `Use my current location`.
  3. Open the chip in the header and type `157`, then `toa payoh int`, then `zzzz`. Then type `310145` and press Enter.
  4. Open `/stop/00000`, type `123` and press Go.
  5. In a new context, set the clock to 2027-01-01 10:00 as `e2e.md` shows, and open `/stop/52021`.
  6. Run `curl 'localhost:9099/_mode?set=empty'`, wait 2 s, and open `/` and `/stop/52021` in the first context. Restore with `clear=all`.
  7. In a new context with location 3.139, 101.6869 (Kuala Lumpur), open `/` and tap `Use my current location`.
- see:
  1. `See buses near you`. After the tap: `Pinned. This stop is now at the top of your ezbus home page.`
  2. Blk 84 and its next buses are on the first screen, with `These are your pinned stops. To see the stops around you too, use your location or enter an address.` and no location prompt. After the tap the message is about location being blocked, and Blk 84 is still there.
  3. `Bus 157` opens `/bus/157` and `Toa Payoh Int` opens `/stop/52008`, one tap each. `zzzz` gives `No match. Try a postal code (310145), a road (Toa Payoh) or a bus (157).` After the postal code, at Blk 78A any next bus that comes sooner than the walk shown is grey and says `Too soon`.
  4. `A stop code has 5 digits, for example 52021.`, with `123` still in the box.
  5. `Public holiday (New Year's Day): buses follow Sunday times.`, the `Sun & PH` button pressed, and 157's first bus at `06:16`.
  6. Both pages say `No buses at this hour. First bus: ` followed by a bus number and a time, for example `141 at 05:35 tomorrow`.
  7. `No bus stops within 5 km of you. ezbus covers Singapore only.`, a button `Enter an address`, and no walking time anywhere.
- evidence: a screenshot of each numbered step.

### J3: A visitor from Google checks route 139 before boarding
- proves: the route page keeps its direction, names where to board and the roads, holds still, and looks like the rest of the app.
- start: follow Start and Browser in `docs/design-improvements/e2e.md`. Use `open({ perm: true })` at 375 × 667 and open `http://localhost:8090/bus/139` directly.
- do:
  1. Scroll the stop list and look for Orchard Rd.
  2. Tap `Use my location`.
  3. Tap the other direction.
  4. With the keyboard, tab to a direction button, press Enter, then Tab.
  5. Run `node shift.mjs` and `node look.mjs` from `e2e.md`.
  6. Open `/` at 1440 × 900 with the pins from J1, in light and dark.
- see:
  1. A heading `Orchard Rd` above `Dbs Dhoby Ghaut Stn`, and the next heading, `Jln Bukit Merah`, above `Blk 145`.
  2. The button `to Blk 4575` is still pressed, and the panel reads `You board here · 161 m` at stop 50011.
  3. A chip starting `You board at Opp Blk 93`, and the words `return stop` nowhere on the page.
  4. Focus moves to the next control, not to the top of the page.
  5. Every layout shift is 0.100 or less. Every page has at most 6 text sizes, none below 11.0, no browser-blue link, and input outlines of `rgb(84, 98, 91)` in light or `rgb(147, 162, 154)` in dark.
  6. No emoji on any page, and no card with more than one row's height of empty space.
- evidence: a screenshot of steps 1 to 4 and 6, and the printed output of both scripts.

## Execution notes

- T7 to T18 change pages that no test can load, so each has a gate that looks at them with the made-up feed before it lands.
- The journeys need ports 8090 and 9099 free. Don't run two of them at once, because they share the feed's mode.
- Not provable here, and for the user after merge: icons and the location prompt on a real iPhone and a real Android phone.
