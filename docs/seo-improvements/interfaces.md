# Interfaces

Exact contracts. If a task and this file disagree, stop and report it.

## Page status

`src/page-status.ts`:

```ts
/** The status for a stop or bus page. */
export const pageStatus = (page: { valid: boolean; loaded: boolean; found: boolean }): 200 | 404 | 503 => {
  if (!page.valid) return 404;
  if (!page.loaded) return 503;
  return page.found ? 200 : 404;
};
```

`loaded` is `stops.size > 0 && routes.size > 0` for both pages.

## Stop title

`src/stop-page.ts`, used by `src/index.ts`. `public/stop.js` writes the same text when the server did not:

```ts
export const stopTitle = (stop: Pick<BusStop, 'code' | 'description' | 'roadName'>): string => {
  const name = [stop.description, stop.roadName].filter(Boolean).join(', ');
  return [`bus stop ${stop.code}`, name, 'live timing', 'ezbus'].filter(Boolean).join(' · ');
};
```

Example: `bus stop 83139 · Aft Joo Chiat Pl, Telok Kurau Rd · live timing · ezbus`.

## Icon tags

The same two tags in every page's `<head>`, PNG first:

```html
<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
<link rel="icon" type="image/svg+xml" sizes="any" href="data:image/svg+xml,…unchanged…" />
```

## Full names

`src/full-names.ts` exports one function:

```ts
/** LTA's short name written out in full; a short form with two meanings stays short. */
export const fullName = (name: string): string
```

Split the name on `/`, each part on single spaces, and rewrite word by word. Matching is exact, including capitals.

1. First word of a part, when another word follows: `Opp` Opposite, `Aft` After, `Bef` Before, `Bet` Between. Anywhere else these stay.
2. `Int`: Interchange when it is the last word of its part and not the first. Otherwise it stays.
3. `Pr` Primary and `Sec` Secondary, only when the next word is `Sch`.
4. `St` Street and `Dr` Drive, only when there is a word before it in the part, that word is not `of`, and that word is not a rule 1 word in first place. `St.` with a full stop always stays.
5. Always: `Ave` Avenue, `Blk` Block, `Blks` Blocks, `Bldg` Building, `Blvd` Boulevard, `Bt` Bukit, `C'wealth` Commonwealth, `Cl` Close, `Cplx` Complex, `Cres` Crescent, `Ctr` Centre, `Ctrl` Central, `Gdn` Garden, `Gdns` Gardens, `Hosp` Hospital, `Hse` House, `Hts` Heights, `Ind` Industrial, `Intl` International, `Jln` Jalan, `Kg` Kampong, `Lor` Lorong, `Mkt` Market, `Mt` Mount, `Natl` National, `Nth` North, `Pk` Park, `Pl` Place, `Pt` Point, `Rd` Road, `S'goon` Serangoon, `S'pore` Singapore, `Sch` School, `Sq` Square, `Stn` Station, `Sth` South, `Terr` Terrace, `Tg` Tanjong, `Upp` Upper.
6. Every other word stays, `Ter` among them: it can mean Terminal or Terrace.

## Homepage heading and tagline

`public/index.html`, in the masthead:

```html
<p class="wordmark"><a href="/" aria-label="ezbus — back to the arrivals board"><span class="mark-ez">ez</span><span>bus</span></a></p>
<div class="tagline"><h1>Singapore bus timing</h1> · <span id="tagline">live at stops near you</span></div>
```

`taglineFor(origin, mock)` in `public/origin.js` returns:

| Origin | Live | `mock` truthy |
|---|---|---|
| `mode: 'gps'` | `live at stops near you` | `demo timings, not live, at stops near you` |
| `mode: 'place'` | `live at stops near {origin.name}` | `demo timings, not live, at stops near {origin.name}` |
| null or anything else | `live at every stop` | `demo timings, not live, at every stop` |

## Site name

`public/index.html`, in `<head>` straight after the canonical link:

```html
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"ezbus","alternateName":"ezbus.sg","url":"https://ezbus.sg/"}</script>
```

## Home links

`src/home-page.ts`:

```ts
/** Empty in the shell; filled once both lists are loaded. */
export const HOME_LINKS_TARGET = '<section id="home-links"></section>';

export interface HomeStop { code: string; description: string; serviceCount: number }
export interface HomeService { serviceNo: string; stopCount: number }

/** The 12 interchanges with the most services, in name order. */
export const pickInterchanges = (stops: HomeStop[]): HomeStop[]
/** The 12 services that make the most stops, in the order given. */
export const pickServices = (services: HomeService[]): HomeService[]
/** The section's HTML, or HOME_LINKS_TARGET when both lists are empty. */
export const buildHomeLinks = (interchanges: HomeStop[], services: HomeService[]): string
```

- An interchange's description ends in ` Int`, has no `/`, and does not start with `Opp `, `Aft `, `Bef ` or `Bet `. Stops with `serviceCount` 0 are left out. When two stops share a description, keep the one with more services, then the lower code.
- Ties for the last places: interchanges by description, services by the order given.
- HTML, with either heading and list left out when its list is empty:

```html
<section id="home-links" class="home-links" aria-label="Bus interchanges and routes"><h2 class="faq-title">Bus interchanges</h2><ul class="home-chips"><li><a href="/stop/52008">Toa Payoh Interchange</a></li></ul><h2 class="faq-title">Long bus routes</h2><ul class="home-chips"><li><a href="/bus/88">Bus 88</a></li></ul></section>
```

The interchange text is `fullName(description)`. Every value goes through `escapeHtml`.

## Destinations on stop pages

`src/types.ts`:

```ts
/** A service at a stop, with where it is headed from there. */
export interface StopServiceTowards extends StopService {
  towards: string | null;
}
```

`StopResponse.services` becomes `StopServiceTowards[]`.

`src/service-facts.ts`:

```ts
/** Where a service goes from this stop by the route list alone: `to Blk 112`, `Loop at Lor 2 Toa Payoh`, `Ends here`, or null when unknown. */
export const scheduledTowards = (
  code: string,
  route: RouteService | null,
  nameOf: (code: string) => string | null,
): string | null
```

It returns `towardsFor(code, { destinationCode: null }, route, nameOf)` when that is not null. Otherwise it returns `Ends here` when the route has at least one direction containing `code` and `code` is the last stop of every such direction, and null in every other case.

Timetable rows from `buildStopSched(services: StopServiceTowards[])`, two per service:

```html
<tr><th scope="row"><a class="service-no" href="/bus/157">157</a></th><td class="sp-to" colspan="3">to Blk 112</td></tr><tr class="sp-times"><td></td><td>05:56 – 00:11</td><td>06:01 – 00:11</td><td>06:16 – 00:11</td></tr>
```

## Stop summary

`src/stop-page.ts`:

```ts
/** The stop's full name and its first and last bus, as one paragraph. */
export const buildStopAbout = (stop: BusStop, services: StopService[]): string
```

It returns `<p class="sp-about">…</p>`, holding these sentences joined with one space, each value escaped:

1. `Bus stop {code}: {fullName(description)}, {fullName(roadName)}.` With no road, leave out the comma and the road.
2. `{n} bus services stop here.` For one service: `1 bus service stops here.` For none: leave it out.
3. `On weekdays the first bus is {no} at {HH:MM} and the last is {no} at {HH:MM}.` Left out unless at least one `firstBus.wd` and one `lastBus.wd` are valid times.

To find the first and last, a time before 04:00 counts as 24 hours later. On a tie, the service that comes first in the list wins. Times use the file's `fmtHHMM`.

## Styles

All in `public/styles.css`. Text sizes come from the six `--t-` tokens and colours from the tokens, or `src/styles.test.ts` fails.

```css
/* A4 */
#rt-body { min-height: calc(100vh - 9rem); min-height: calc(100svh - 9rem); }
#rt-body.rt-ended { min-height: 0; }

/* Homepage heading */
.tagline h1 { display: inline; margin: 0; color: inherit; font: inherit; letter-spacing: normal; }

/* Home links */
.home-links { max-width: 46rem; margin: 2rem auto 0; width: 100%; }
.home-chips { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0 0 1rem; padding: 0; list-style: none; }
.home-chips a { display: inline-flex; align-items: center; min-height: 2.75rem; padding: 0 0.7rem; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--accent); font-size: var(--t-2); font-weight: 600; text-decoration: none; }
.home-chips a:active { background: var(--surface-2); }

/* Stop page */
.stop-main h2.rt-sec { margin: 0.75rem 0 0.3rem; }
.sp-week .sp-to { text-align: left; color: var(--muted); }
.sp-week .sp-times td { border-top: 0; padding-top: 0; }
.sp-about { margin: 1rem 0 0; color: var(--muted); font-size: var(--t-2); line-height: 1.5; }
```

## Privacy answer

The same text in the homepage `<p>` and in the structured data `text`:

```
Your location is never stored on our side. Your coordinates are used for one thing — working out which stops are nearest you — in a request that is never cached and never logged. There is no account and no database of users. Cloudflare, which delivers this site, measures visits and page speed. Your pinned stops, last known position and recent addresses are saved only in your own browser; clear your browser data and they are gone.
```
