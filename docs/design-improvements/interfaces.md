# Interfaces

Shared contracts. Names, signatures and strings are exact. `public/*.js` files are plain JavaScript with JSDoc types; the TypeScript notation here only describes them.

## Server arrivals

`src/cache.ts`:

```ts
interface Entry<T> { value: T; expiresAt: number; /** When the loader last returned this value. */ loadedAt: number }

class TtlCache<T> {
  fetch(key: string, loader: () => Promise<T>): Promise<T>;
  /** Clock time the cached value was loaded, or null with nothing cached. A failed refresh does not move it. */
  loadedAt(key: string): number | null;
}
```

`src/arrivals.ts`:

```ts
export interface StopArrivals { services: ArrivalService[]; ageMs: number }
export const arrivalsForMany: (codes: string[]) => Promise<Map<string, StopArrivals | null>>;
```

`ageMs` is `Math.max(0, Date.now() - loadedAt)`, read after the fetch settles. `null` still means the stop failed with nothing cached.

## Wire types

`src/types.ts`:

```ts
/** What lta.ts and mock.ts produce. */
export interface ArrivalService {
  serviceNo: string;
  operator: string;
  buses: ArrivalBus[];
  /** DataMall `NextBus.DestinationCode`: where the next bus ends. Null when absent. */
  destinationCode: string | null;
}

/** What the client receives. */
export interface ServiceTimes {
  serviceNo: string;
  operator: string;
  buses: ArrivalBus[];
  /** "to Blk 112" or "Loop at Opp Blk 101"; null when unknown. Plain text: escape it. */
  towards: string | null;
}

export interface FirstBus { serviceNo: string; /** HHMM */ time: string }
export interface FirstBuses { wd: FirstBus[]; sat: FirstBus[]; sun: FirstBus[] }

/** Shared by BoardStop and each /api/arrivals entry. */
export interface StopTimes {
  /** [] means nothing is running; null means the call failed. */
  services: ServiceTimes[] | null;
  /** How old the times were when the server answered. Null only when services is null. */
  ageMs: number | null;
  /** Sent only when services is []; null otherwise, and when the stop has no first buses. */
  firstBuses: FirstBuses | null;
}

export interface BoardStop extends BusStop, StopTimes { distanceM: number | null; pinned: boolean }
export interface ArrivalsResponse {
  arrivals: Array<{ code: string } & StopTimes>;
  fetchedAt: string;
  mock: boolean;
}
```

## Service facts

`src/service-facts.ts`, pure:

```ts
export const towardsFor = (
  code: string,
  service: Pick<ArrivalService, 'destinationCode'>,
  route: RouteService | null,
  nameOf: (code: string) => string | null,
): string | null;

export const firstBusesFor = (services: StopService[]): FirstBuses | null;
```

`towardsFor`, first match wins:

1. `route?.loop`: `` `Loop at ${route.loopDesc}` ``, or `Loop service` when `loopDesc` is `''`.
2. `destinationCode` set, not equal to `code`, and `nameOf(destinationCode)` not null: `` `to ${name}` ``.
3. `route` not null: for directions 1 then 2, the first whose `stops.indexOf(code)` is ≥ 0 and is not the last index; `` `to ${nameOf(lastStop)}` `` when the name is known.
4. `null`.

`firstBusesFor`: per day type, collect `{ serviceNo, time }` for times matching `/^([01]\d|2[0-3])[0-5]\d$/`. Keep the earliest below `'0400'` and the earliest from `'0400'`, in that order; on a tie the service listed first wins. So each list has 0 to 2 entries. Return null when all three lists are empty.

## Finder links

`src/types.ts`:

```ts
export type FinderLink =
  | { kind: 'bus'; serviceNo: string; summary: string }
  | { kind: 'stop'; code: string; description: string; roadName: string };
export interface PlacesResponse { places: Place[]; links: FinderLink[] }
```

`src/finder-links.ts`, pure:

```ts
export interface FinderSources {
  /** The service with exactly this number, any case, or null. */
  bus: (serviceNo: string) => { serviceNo: string; summary: string } | null;
  stops: BusStop[];
}
export const finderLinks = (query: string, sources: FinderSources): FinderLink[];
```

- Five or six digits alone: `[]`.
- Bus: trim, drop a leading `bus ` (any case), and if the rest matches `/^[A-Za-z0-9]{1,5}$/` and `bus()` finds it, that is the first link.
- Stop: uppercase, split on anything but letters and digits, and replace `INTERCHANGE`→`INT`, `STATION`→`STN`, `MRT`→`STN`, `BLOCK`→`BLK`, `OPPOSITE`→`OPP`, in the query and the description alike. A stop matches when every query word is a word of its description, or, for the last query word only, the start of one. Matches whose whole word list equals the query's are exact.
- If any match is exact, keep only the exact ones. Otherwise, if more than 3 match, keep none, so that a broad address search is not pushed down by stops.
- At most 3 stop links, sorted by code, after the bus link.
- `summary` is `A → B`, or `Loop at X` for a loop, built in `index.ts` from the same joined endpoints as `relatedRows`.

## Client times

`public/origin.js`:

```ts
/** A bus this long past its time is no longer shown. */
export const OVERDUE_MS = 120_000;
/** Times older than this get the notice. */
export const OLD_TIMES_MS = 50_000;
/** How long the notice waits for a refresh the page has just asked for. */
export const HOLD_MS = 4_000;
/** A card whose times are older than this is refreshed when it scrolls into view. */
export const REFRESH_ON_VIEW_MS = 30_000;
export const SCHEDULED_KEY = '* From the timetable, not tracked live';

/** Buses with a readable time no more than OVERDUE_MS past, in order. [] for anything else. */
export function upcomingBuses(buses: unknown, now: number): object[];
/** receivedAt - ageMs, or null when ageMs is not a finite number. */
export function asOfFrom(ageMs: unknown, receivedAt: number): number | null;
/** The notice, or ''. */
export function timesNotice(input: { asOf: number | null; now: number; heldUntil?: number }): string;
/** True when one of the first 3 upcoming buses of any service is untracked. */
export function hasScheduled(services: Array<{ buses: object[] }> | null, now: number): boolean;
/** Minutes on foot as the cards print them, or 0 with no usable walk. */
export function walkMinutes(metres: unknown): number;
/** Walk to use when judging whether a bus can be caught, or 0 for "do not judge". */
export function walkFor(stop: { distanceM?: unknown }, origin: object | null): number;
```

- `timesNotice`: `''` when `asOf` is null, when `now < heldUntil`, or when `now - asOf <= 50_000`. Otherwise `` `Times are ${n} min old. Trying again.` `` with `n = Math.max(1, Math.round((now - asOf) / 60_000))`.
- `walkMinutes`: `Math.max(1, Math.round(metres / 80))`; 0 for a non-number and for more than 5000 m.
- `formatDistance(metres)` uses it, and prints the distance alone beyond 5000 m.
- `walkFor`: 0 without an origin, 0 in `gps` mode under 30 m (the `Here` card), otherwise `walkMinutes(stop.distanceM)`.

## Arrival cells

`public/arrival-cells.js`, pure, returns HTML strings:

```ts
export function escapeHtml(value: unknown): string;
/** One cell. walkMins > 0 greys a bus that comes before the walk ends. */
export function etaCell(bus: object | null | undefined, index: 0 | 1 | 2, now: number, walkMins?: number): string;
/** Three cells for a service, overdue buses dropped first. */
export function etaCells(buses: object[], now: number, walkMins?: number): string;
/** Second line of a row, or ''. */
export function serviceTo(towards: unknown): string;
/** The old-times line, or '' for an empty notice. */
export function timesOld(notice: string): string;
```

Markup, exact:

```html
<span class="service-to">to Blk 112</span>
<p class="times-old"><span class="ic ic-clock" aria-hidden="true"></span> Times are 3 min old. Trying again.</p>
```

`etaCell` returns the markup `renderEta` in `app.js` returns today, with one addition. When `walkMins > 0` and the bus's minutes are fewer than `walkMins`:

- the cell's classes are `eta`, `eta-lead` for index 0, `too-soon`, and `scheduled` when untracked; never `arriving`;
- for index 0 the label span is `<span class="eta-load">Too soon</span>` in place of crowding.

## Calendar

`public/stop-logic.js`:

```ts
/** The public holiday on this date in the phone's own calendar, or null. */
export function holidayName(date: unknown): string | null;
/** 'sun' on a Sunday or a public holiday, 'sat' on a Saturday, otherwise 'wd'. */
export function dayTypeFor(date: unknown): 'wd' | 'sat' | 'sun';
/** The next first bus after now, today or tomorrow. */
export function nextStart(input: { firstBuses: FirstBuses | null | undefined; now: Date }):
  { serviceNo: string; time: string; tomorrow: boolean } | null;
/** The card's sentence with no buses running. */
export function noBusesMessage(input: { firstBuses: FirstBuses | null | undefined; now: Date }): string;
/** "Public holiday (New Year's Day): buses follow Sunday times." or ''. */
export function holidayLine(date: unknown): string;
```

- `nextStart` takes today's list (`dayTypeFor(now)`) and returns the first entry later than the current minute. If there is none it returns tomorrow's first entry with `tomorrow: true`. `time` is `HH:MM`. Null when neither day has one.
- `noBusesMessage`: `No buses at this hour.`, then ` First bus: 157 at 05:38.` or ` First bus: 157 at 05:38 tomorrow.` when `nextStart` finds one.

Holidays, keyed `YYYY-MM-DD`:

```js
const HOLIDAYS = {
  '2027-01-01': "New Year's Day",
  '2027-02-06': 'Chinese New Year',
  '2027-02-07': 'Chinese New Year',
  '2027-02-08': 'Chinese New Year holiday',
  '2027-03-10': 'Hari Raya Puasa',
  '2027-03-26': 'Good Friday',
  '2027-05-01': 'Labour Day',
  '2027-05-17': 'Hari Raya Haji',
  '2027-05-20': 'Vesak Day',
  '2027-08-09': 'National Day',
  '2027-10-28': 'Deepavali',
  '2027-12-25': 'Christmas Day',
};
```

Source: https://mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027

## Icons

`public/styles.css`. Use in markup as `<span class="ic ic-pin" aria-hidden="true"></span>`, followed by a space when words come after it.

```css
.ic {
  display: inline-block;
  flex: none;
  width: 1.1em;
  height: 1.1em;
  vertical-align: -0.18em;
  background: currentColor;
  -webkit-mask: var(--ic) center / contain no-repeat;
  mask: var(--ic) center / contain no-repeat;
}
.ic-star { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z'/%3E%3C/svg%3E"); }
.ic-star-line { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z'/%3E%3C/svg%3E"); }
.ic-pin { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z'/%3E%3Ccircle cx='12' cy='10' r='2.3'/%3E%3C/svg%3E"); }
.ic-search { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='6.5'/%3E%3Cpath d='M16 16l4.5 4.5'/%3E%3C/svg%3E"); }
.ic-clock { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='8.5'/%3E%3Cpath d='M12 7v5.2l3.2 2'/%3E%3C/svg%3E"); }
.ic-swap { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 8.5h15M15.5 5L19 8.5 15.5 12M20 15.5H5M8.5 12L5 15.5 8.5 19'/%3E%3C/svg%3E"); }
.ic-loop { --ic: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12a7 7 0 1 0 2.2-5.1M4.5 4v4h4'/%3E%3C/svg%3E"); }
```

## Row styles

`public/styles.css`, used by all three pages:

```css
.service-to {
  grid-column: 1 / -1;
  overflow: hidden;
  color: var(--muted);
  font-size: 0.8rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.times-old {
  margin: 0;
  padding: 0.5rem 0.8rem;
  border-bottom: 1px solid var(--border);
  font-size: 0.8rem;
  font-weight: 600;
}
.sched-key {
  color: var(--muted);
  font-size: 0.7rem;
  font-weight: 400;
  letter-spacing: normal;
  text-transform: none;
}
.eta.too-soon .eta-value,
.eta.too-soon .eta-load {
  color: var(--muted);
  font-weight: 400;
}
```

`.service` also gets `row-gap: 0` after its `gap`, and inside `@media (max-width: 21.5rem)` the selector `.service > .eta:last-child` becomes `.service > .eta:nth-child(4)`.

## Board start

`public/origin.js`:

```ts
export function decideBoot(input): { journey: 'intro' | 'gps' | 'place' | 'pins'; origin: object | null; persist: boolean };
/** The message and doors above a board that has no location. Same shape as dismissGate. */
export function pinsGate(variant: 'full' | 'insecure' | 'unsupported', pinCount: number):
  { message: string; primary: { label: string; door: 'gps' | 'code' }; secondary: { label: string; door: 'gps' | 'code' } | null };
/** Drops unpinned stops when the nearest of them is out of reach. */
export function withinReach(input: { stops: object[]; located: boolean; mock: boolean }): { stops: object[]; outOfReach: boolean };
/** "No bus stops within 5 km of you. ezbus covers Singapore only." */
export function outOfReachMessage(origin: object | null): string;
```

`decideBoot`, in order:

1. A usable `place` record: as today.
2. A `gps` record with a stored fix: as today.
3. A `gps` record without a fix: `pins` when `pinCount > 0`, otherwise `gps` as today.
4. No record, with a stored fix: `gps`, `persist: true`, as today.
5. No record, no fix, `pinCount > 0`: `pins`.
6. Otherwise `intro`.

`pins` returns `origin: null, persist: false`.

`pinsGate`:

| Case | Message | Primary | Secondary |
|---|---|---|---|
| `pinCount` 0 | whatever `dismissGate(variant)` returns | | |
| `full` | `These are your pinned stops. To see the stops around you too, use your location or enter an address.` | `Use my current location` (`gps`) | `ADDRESS_DOOR_LABEL` (`code`) |
| other | `These are your pinned stops. To see the stops around a place too, enter an address.` | `ADDRESS_DOOR_LABEL` (`code`) | null |

`withinReach`: unchanged stops and `false` when not `located`, when `mock`, or when no unpinned stop has a finite `distanceM`. When the smallest unpinned `distanceM` is over 5000, the pinned stops only and `true`.

`outOfReachMessage`: with a `place` origin, `you` is replaced by the origin's `label`.

## Card folding

`public/origin.js`:

```ts
export const SERVICES_MAX = 8;
export const SERVICES_SHOWN = 6;
/** label is '' when nothing is folded and no button is drawn. */
export function serviceFold(services: object[], open: boolean): { shown: object[]; hidden: string[]; label: string };
```

- 8 services or fewer: all shown, `hidden: []`, `label: ''`.
- Closed: the first 6, `hidden` the other numbers in order, label `` `Show all ${n} buses` ``.
- Open: all shown, `hidden: []`, label `Show fewer buses`.

## Return position

`public/origin.js`:

```ts
export const RETURN_KEY = 'bus-board.return.v1'; // sessionStorage
/** { code, top, open, pinsOpen, at } */
export function returnTarget(input: {
  raw: string | null; now: number; navigationType: string | undefined; referrer: string; siteOrigin: string;
}): { code: string; top: number; open: string[]; pinsOpen: boolean } | null;
```

Null unless the record parses, `code` is 5 digits, `top` is finite, `0 <= now - at <= 1_800_000`, and either `navigationType === 'back_forward'` or `referrer` is a page on `siteOrigin`. `open` keeps only 5-digit strings.

## Back link

`public/origin.js`:

```ts
export function backLink(input: { referrer: string; siteOrigin: string; path: string }):
  { label: string; href: string; back: boolean };
```

| Referrer, on `siteOrigin` | `label` | `href` | `back` |
|---|---|---|---|
| `/` | `← Back to your stops` | `/` | true |
| `/stop/52021` | `← Back to stop 52021` | its path and query | true |
| `/bus/157` | `← Back to bus 157` | its path and query | true |
| `/buses` | `← All bus services` | `/buses` | true |
| The same path as `path`, anything else, another site, or nothing | `See buses near you` | `/` | false |

The stop code must be 5 digits and the bus number match `/^[A-Za-z0-9]{1,5}$/`. A trailing slash is ignored. A malformed referrer gives the last row and never throws.

## Route rules

`public/route-logic.js`:

```ts
/** A preferred direction may cost the rider this much extra walking. */
export const SAME_PLACE_M = 400;
export function resolveAnchor(input: { /* as today */ preferDirection?: 1 | 2 }): /* as today, and */
  { state: 'guard'; suggestion: { code: string; stop: object; distanceM: number; direction: number | null } /* ... */ };
/** Road name to print above each listed stop, '' where the road has not changed. */
export function roadLabels(stops: object[], indices: number[]): string[];
/** Minutes for one bus approaching the last entry; null where it is a different bus or unknown. */
export function approachMinutes(leads: Array<object | null>, now: number): Array<number | null>;
```

`resolveAnchor`, rung 3 with `preferDirection`:

1. `near` is the nearest stop over every direction, as today.
2. `own` is the nearest stop in the preferred direction. Use `own` when its distance is ≤ `near` + 400 m, except when `own` is past 2000 m and `near` is not.
3. Otherwise use `near`, with the direction it was found in. When that direction is not the preferred one, push the notice `{ reason: 'switched-direction', code: near.code, message }` where `message` is `` `Showing buses to ${destination}. The nearest stop towards ${preferred destination} is ${formatMetres(own distance)} away.` ``. A destination is the description of the direction's last stop.
4. The result's `direction` is the direction the chosen stop was found in. The 2000 m guard then applies as today.

Without `preferDirection` the result is exactly today's.

`roadLabels`: for each index in order, the stop's `roadName` when it is non-empty and differs from the last non-empty one seen, otherwise `''`.

`approachMinutes`: `leads` is furthest upstream first, the boarding stop last, as for `inferBusSegment`.

1. All null when the last lead has no readable time.
2. Walk from the last entry to the first, keeping `cur`, the time of the stop after it.
3. Stop at an unreadable time, or one more than `JUMP_TOLERANCE_MS` later than `cur`; that entry and all before it stay null.
4. Otherwise the entry's time is the earlier of its own and `cur`, and becomes `cur`. Minutes are floored, as `minutesUntil` does.

So the numbers never fall from one stop to the next on the way to the rider.
