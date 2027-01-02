# Design

How the parts fit. Exact signatures, strings and CSS are in [interfaces.md](interfaces.md).

## A page on its way to a reader

```mermaid
flowchart TD
  R[GET address] --> H{which page}
  H -->|/| HOME[index.html + home links]
  H -->|/stop/CODE, /bus/NO| S[pageStatus]
  H -->|file in public/| F[express.static]
  H -->|/api/ with no route| X[Express default 404]
  H -->|anything else| N[404.html, status 404]
  S -->|200| FULL[shell with title, canonical and body filled in]
  S -->|404| MISS[shell with the missing-page title]
  S -->|503| WAIT[shell, Retry-After 60]
```

- The server fills a shell in `public/` by replacing exact strings. A string in the shell and its constant in `src/` change in the same commit.
- Google indexes the page after JavaScript has run. So whatever the server writes for search engines must still be there afterwards: the title, the headings, the destinations and the full stop name.

## Status rules

| Case | Status | Body |
|---|---|---|
| The code or number has the wrong form | 404 | Shell, missing-page title |
| Right form, but the stop list or the route list is empty | 503 with `Retry-After: 60` | The page as far as it can be filled in |
| Right form, both lists loaded, not found | 404 | Shell, missing-page title |
| Found | 200 | Filled page |

- The browser shows our HTML for every one of these, and the page's own script still draws the message, the stop code box and the link back.
- The shells carry no canonical link. Only a found page gets one, so a missing page can never name the homepage.
- The data APIs under `/api/` keep their statuses and bodies, apart from one added field (`towards`).

## Stop page, top to bottom

| Part | Written by the server | After JavaScript |
|---|---|---|
| Plate (`#sp-plate`, marked `data-ssr`) | Code, name, road | Same markup; the server's title is kept |
| Next buses (`#sp-arrivals`) | `h2` and placeholder rows | `h2` and live rows |
| Timetable (`#sp-sched`) | `h2`, then number, destination and three day columns per bus | `h2`, day buttons, and the same destination under each number |
| Full name (`.sp-about`) | One short paragraph | Never touched |
| Nearby stops (`#sp-nearby`) | `h2` and links | Never touched |

Nothing new sits above the next buses, so they start at the same height as before.

## Route page hold

`#rt-body` keeps a minimum height that reaches the bottom of the screen, both while loading and after. The written facts below it therefore start off screen whatever the route's length, and nothing visible moves. Without this, a route of 1 to 7 stops shifts by up to 0.23. When the page ends in a message ("no such service", "could not load"), the hold is released so there is no empty space under it.

## Homepage

- The wordmark becomes a paragraph, as on the stop and route pages. The heading is the first half of the line under it: `Singapore bus timing`. The second half is still set by `taglineFor`, so the line keeps its height.
- The links section sits between the board and the questions. It is built from the loaded lists, kept until either list reloads, and left empty while either list is empty.

## Privacy copy

Cloudflare adds its analytics script on the way out; it is not in this repo. The site names it in the homepage answer and in that answer's structured data, in the same words. No other page makes a claim about tracking visitors. `* scheduled, not tracked` is about buses and stays.
