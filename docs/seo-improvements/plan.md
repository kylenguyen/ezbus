# ezbus SEO improvements plan

- Plan: `seo-improvements`
- Source: `docs/seo-improvements/prd.md`
- Base branch: `main`
- Feature branch: `feature/seo-improvements`
- Worker model: `opencode-go/deepseek-v4.1-flash`
- Max parallel: `3`

## Goal

- A stop page keeps the title people search for ("bus stop … live timing") after JavaScript has run.
- Google can fetch the ezbus icon and read the site's name, and the homepage heading says what ezbus does.
- Unknown stops, buses and addresses return 404 with a helpful page, and 503 while data is still loading.
- Route pages hold still while they load, whatever the route's length.
- The homepage links to interchanges and bus routes, stop pages say where each bus goes and give the stop's full name, and the site tells the truth about Cloudflare's measurement.

## Value

- Users: people who search for a stop or a bus see a result that says what it is. Riders who mistype an address get a way back. Riders on a stop page can see where each bus goes even when none is due.
- Business: search engines stop crawling pages that do not exist, and the search result can carry the ezbus name and icon.
- Maintainers: tests and the crawl checker catch a lost title, a wrong status or an untrue privacy line before release.

Added complexity:

| Item | Who benefits | What changes for them | Without it |
|---|---|---|---|
| `src/page-status.ts`: one rule for 200, 404 and 503 | Searchers, and search engines | Unknown pages are dropped; real pages survive a restart | The rule is written twice in handlers no test can load |
| `public/404.html` | People who follow a broken link | A page with two ways on | `Cannot GET /nope` |
| `src/full-names.ts`: LTA short forms written out | People who search for "Joo Chiat Place" or "Bedok Interchange" | The page holds the words they typed | Only `Aft Joo Chiat Pl` is on the page |
| `src/home-page.ts` and a server-filled homepage | Search engines, and visitors who share no location | 24 stops and routes are one tap from the homepage | Every stop stays three steps away |
| `towards` on each service in `/api/stop/:code` | Riders on a stop page | The timetable keeps its destinations after JavaScript runs | The server's destinations vanish when the timetable is redrawn |
| `public/favicon.ico` | Search engines and older browsers | The icon loads from its usual address | `/favicon.ico` returns 404 |

## Scope

In scope:
- Every requirement in areas A1 to A7 of the PRD.
- The lines in `AGENTS.md` and `style-guide.md` that these changes make untrue.

Out of scope:
- Everything under "Needs the owner" in the PRD: `www.ezbus.sg`, Search Console, an About page and outside links.
- Changing any page's address, or which pages are in the sitemap.
- New FAQ markup, and the heading of `/buses`.
- Links ending in `?stop=`.
- `docs/native-apps-plan.md`, which makes its own privacy statement about future apps.

## Requirements

| Requirement | Tasks | Proven by |
|---|---|---|
| A1.1 Keep the server's title | T1 | J1 |
| A1.2 A proper title without one | T1 | J1 |
| A1.3 A test and a rule in AGENTS.md | T1, T11 | "stop.js only names the tab when the server did not" |
| A2.1 PNG icon linked on all four pages | T2, T11 | "every page links the PNG icon before the drawn one", J3 |
| A2.2 `/favicon.ico` | T2, T11 | "favicon.ico holds three PNG sizes", J3 |
| A2.3 The drawn icon is still offered | T2 | "every page links the PNG icon before the drawn one" |
| A3.1 404 for unknown stops and buses | T3, T11 | J2 |
| A3.2 503 while loading | T3 | "asks to come back while a list is empty", J2 |
| A3.3 A helpful page for any other address | T3, T11 | J2 |
| A3.4 No canonical to the homepage | T3, T11 | J2 |
| A4.1 Route pages shift 0.1 or less | T5 | J3 |
| A4.2 Stop pages stay at 0.1 or less | T5, T9, T10 | J3 |
| A4.3 Written facts stay, times no later | T5 | J3 |
| A5.1 A heading that says what ezbus does | T7 | J3 |
| A5.2 `WebSite` structured data | T7, T11 | "declares the site name once", J3 |
| A5.3 Links to interchanges and routes | T6, T8, T11 | J3 |
| A5.4 Board unchanged | T7, T8 | J3 |
| A6.1 Where each bus is headed | T9, T11 | J1 |
| A6.2 Real headings | T10, T11 | J1 |
| A6.3 The full name once | T6, T10 | "writes out every short form", J1 |
| A6.4 Still there after JavaScript | T9, T10 | J1 |
| A7.1 Cloudflare's measurement named | T4, T11 | "says what Cloudflare measures, in the same words twice" |
| A7.2 True promises stay | T4 | "keeps the promises that are true" |

## Constraints and assumptions

- All areas land on one branch. The PRD's release order is not enforced by dependencies; the user may release everything together or stop after any commit.
- A4 does not wait for a new measurement of the live site. On the unpushed build only routes of about 7 stops or fewer still shift, and the cause is known.
- A stop page or bus page returns 503 when either the stop list or the route list is empty.
- "Main interchanges" means the 12 with the most services. The bus routes are the 12 that make the most stops, headed `Long bus routes`, because nothing in the data says which buses are popular.
- The homepage line under the wordmark becomes `Singapore bus timing · live at stops near you`. "From LTA" leaves that line and stays in the footer and the questions.
- The link to the SVG icon stays a data address; only the PNG and `/favicon.ico` are files.
- `Ter`, `Ch`, `St.` and other doubtful short forms stay short.
- Arrival times never appear in server-written HTML.
- No colour token changes value, and no text size outside the six tokens is used.
- On a stop page at 375 px, the first bus row stays 307 px from the top.

## Shared context

- Stack: Node 22 or later, TypeScript 5.7 (strict, `noUncheckedIndexedAccess`), ESM with `.js` import extensions, Express 4. Hand-written HTML, CSS and JavaScript in `public/`, with no bundler.
- Install: `npm ci`
- Build: `npm run build`
- Typecheck: `npm run build`
- Lint: none
- Test, whole suite: `npm test`
- Test, one file: `npm run build && node --test dist/<name>.test.js` for `src/<name>.test.ts`
- Conventions:
  - Pages are shells in `public/`. `src/index.ts` fills them by replacing exact strings, each held as a constant in `src/`. Change a string in the shell and its constant together, or the replacement silently stops.
  - Builders in `src/stop-page.ts`, `src/route-page.ts` and `src/buses-page.ts` are pure functions: records in, HTML string out. Copy the style of `src/stop-page.ts:185-202`.
  - `src/index.ts` starts a server when loaded, so no test may import it. Put rules in a pure module and test that.
  - Tests are `src/*.test.ts` with `node:test` and `node:assert/strict`. Files in `public/` that need a browser are read as text: `readFileSync(new URL('../public/stop.js', import.meta.url), 'utf8')`, as in `src/stop-logic.test.ts:42`.
  - Every value put into HTML goes through `escapeHtml` (`src/stop-page.ts:24`) on the server and `escape()` in `public/stop.js` and `public/route.js`.
  - Comments say why, in plain English and the present tense. They never mention plans, tasks, requirement ids or what the code used to do. Edit any comment your change makes untrue.
  - Text sizes come from `--t-1` to `--t-6` and colours from the tokens in `public/styles.css:46-75`. Anything tappable is at least 2.75rem tall. Everything fits at 320 px wide.
- Gotchas:
  - Never run `node --test dist/`: it hangs. Name the file.
  - Several tests match source text exactly. When a step changes text a test pins, the step says so; update that test and keep what it checks. Change no other existing test.
  - `docs/seo-improvements/` and `docs/design-improvements/` are read-only for every task.
  - Stop any server you start before you finish.
- Supporting docs:
  - [design.md](design.md): how the parts fit and the rules behind them.
  - [interfaces.md](interfaces.md): exact signatures, strings, HTML and CSS. Read the sections a task lists.
  - [e2e.md](e2e.md): made-up data and browser scripts for the gates and journeys. Workers don't need it.

## Task overview

| Task | Title | Depends on | Wave | Executor |
|---|---|---|---|---|
| T1 | Keep the server's title on stop pages | - | 1 | worker |
| T2 | Give the site an icon Google can read | - | 1 | worker |
| T3 | Return 404 for pages that do not exist | - | 1 | worker |
| T4 | Say what Cloudflare measures | - | 1 | worker |
| T5 | Hold route pages still while they load | - | 1 | worker |
| T6 | Write LTA's short names out in full | - | 1 | worker |
| T7 | Say what ezbus is in the homepage heading | - | 1 | worker |
| T8 | Link interchanges and bus routes from the homepage | T6 | 2 | worker |
| T9 | Show where each bus goes on stop pages | T1 | 2 | worker |
| T10 | Give stop pages headings and their full name | T6, T9 | 3 | worker |
| T11 | Check all of this in the crawl checker | T1, T2, T3, T4, T7, T8, T9, T10 | 4 | worker |

## Tasks

### T1: Keep the server's title on stop pages
- depends_on: []
- executor: worker
- files: `src/stop-page.ts`, `src/stop-page.test.ts`, `src/index.ts`, `public/stop.js`, `AGENTS.md`
- read_first: `docs/seo-improvements/interfaces.md#stop-title`
- context:
  - Google indexes the page after JavaScript has run. `public/stop.js:178` replaces the server's title with a shorter one, so the words "bus stop" and "live timing" are lost.
  - The route page already does this correctly: `public/route.js:86` reads `data-ssr` once at boot, and `:283` writes the title only when it is absent.
  - `src/index.ts:611-613` builds the title inline. `plateTitle()` is at `public/stop.js:213-217`.
  - Add to `src/stop-page.ts`, after `hasUsableCoord`:
    ```ts
    export const stopTitle = (stop: Pick<BusStop, 'code' | 'description' | 'roadName'>): string => {
      const name = [stop.description, stop.roadName].filter(Boolean).join(', ');
      return [`bus stop ${stop.code}`, name, 'live timing', 'ezbus'].filter(Boolean).join(' · ');
    };
    ```
- steps:
  1. In `src/stop-page.ts`, add `stopTitle` as above with a one-line doc comment.
  2. In `src/stop-page.ts`, make `buildStopPlate` start with `<div id="sp-plate" data-ssr="1">`. Leave `STOP_PLATE_TARGET` unchanged.
  3. In `src/index.ts`, import `stopTitle` and set `const title = escapeHtml(stopTitle(stop));`.
  4. In `public/stop.js`, after the `el` object, add `const serverPlate = el.plate.hasAttribute('data-ssr');` with a comment saying the server's title is the one search engines index, so this page must not replace it.
  5. In `public/stop.js`, in `loadStop`, make the line `if (!serverPlate) document.title = plateTitle();` and correct the comment above it.
  6. In `public/stop.js`, make `plateTitle()` return the same text as `stopTitle` for `data.stop`, and correct its comment.
  7. In `src/stop-page.test.ts:68`, expect `<div id="sp-plate" data-ssr="1">`.
  8. In `AGENTS.md`, extend the `public/stop.js` bullet (`AGENTS.md:365-367`) with: it must never overwrite a server-rendered `<title>`, because Google indexes the rendered DOM; `src/stop-page.test.ts` pins it.
- test_cases:
  - "stopTitle names the stop, its road and the live timing": code `83139`, description `Aft Joo Chiat Pl`, road `Telok Kurau Rd` gives `bus stop 83139 · Aft Joo Chiat Pl, Telok Kurau Rd · live timing · ezbus`.
  - "stopTitle leaves out a missing road": the same with road `''` gives `bus stop 83139 · Aft Joo Chiat Pl · live timing · ezbus`.
  - "stop.js only names the tab when the server did not": in `public/stop.js` as text, the only line containing `document.title = plateTitle()` is `if (!serverPlate) document.title = plateTitle();`, and `plateTitle` contains `live timing`.
- verify:
  1. `npm run build && node --test dist/stop-page.test.js` → expect: exit 0, `fail 0`, with the three test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
- out_of_scope: the title of the "no such stop" message at `public/stop.js:592`, and the page's status code.

### T2: Give the site an icon Google can read
- depends_on: []
- executor: worker
- spec: outcome
- files: `tools/make-icons.mjs`, `public/favicon.ico` (new), `public/index.html`, `public/stop.html`, `public/route.html`, `public/buses.html`, `src/icons.test.ts`, `style-guide.md`
- read_first: `docs/seo-improvements/interfaces.md#icon-tags`
- context:
  - Outcome: every page links `/icon-192.png` as its icon, still offers the drawn SVG, and `/favicon.ico` returns an icon.
  - `public/icon-192.png` already exists, drawn by `tools/make-icons.mjs` from the same shapes as the SVG. `express.static` serves `.ico` as `image/x-icon` with no code.
  - Each page has one `<link rel="icon" href="data:image/svg+xml,…">` tag, spread over several lines, for example `public/index.html:55-58`. Put the PNG tag before it, and add `type="image/svg+xml"` and `sizes="any"` to it. Leave the data address itself byte for byte as it is.
  - Use this function in `tools/make-icons.mjs`; `png` and `render` are at `tools/make-icons.mjs:121` and `:59`:
    ```js
    function ico(sizes) {
      const images = sizes.map((size) => png(render(size), size, size));
      const head = Buffer.alloc(6 + 16 * sizes.length);
      head.writeUInt16LE(1, 2);
      head.writeUInt16LE(sizes.length, 4);
      let offset = head.length;
      images.forEach((image, i) => {
        const at = 6 + 16 * i;
        head[at] = sizes[i];
        head[at + 1] = sizes[i];
        head.writeUInt16LE(1, at + 4);
        head.writeUInt16LE(32, at + 6);
        head.writeUInt32LE(image.length, at + 8);
        head.writeUInt32LE(offset, at + 12);
        offset += image.length;
      });
      return Buffer.concat([head, ...images]);
    }
    ```
- steps:
  1. Extend `tools/make-icons.mjs` to write `public/favicon.ico` from `ico([16, 32, 48])` and print `public/favicon.ico`; update its header comment. Run `node tools/make-icons.mjs` and commit the new file. The three existing PNGs must come out unchanged.
  2. Add the PNG tag and the two attributes in the four pages. In `public/index.html`, extend the comment above the tag to say that Google reads only the PNG, because it supports no SVG icon.
  3. Add the tests below to `src/icons.test.ts`.
  4. In `style-guide.md:239`, update the Favicon row: the drawn SVG in `<head>`, plus `/icon-192.png` and `/favicon.ico` for search engines and browsers that don't take SVG. In `style-guide.md:240`, say the script also writes `public/favicon.ico`.
- test_cases:
  - "every page links the PNG icon before the drawn one": in each of the four pages, `<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />` appears once, before `href="data:image/svg+xml,`, and the SVG tag has `type="image/svg+xml"` and `sizes="any"`.
  - "the PNG icon is a 192 pixel square": bytes 16 to 23 of `public/icon-192.png` read as two big-endian 32-bit numbers, both 192.
  - "favicon.ico holds three PNG sizes": the file starts `00 00 01 00 03 00`, the three entries give sizes 16, 32 and 48, and the data at each entry's offset starts with the PNG signature `89 50 4e 47`.
- verify:
  1. `node tools/make-icons.mjs && git status --short public/icon-180.png public/icon-192.png public/icon-512.png` → expect: four file names printed by the script, and no output from git.
  2. `npm run build && node --test dist/icons.test.js` → expect: exit 0, `fail 0`, with the three test names above.
  3. `npm test` → expect: exit 0, `fail 0`.
- out_of_scope: `public/manifest.webmanifest`, the `apple-touch-icon` tags, and the shape or colour of the icon.

### T3: Return 404 for pages that do not exist
- depends_on: []
- executor: worker
- spec: outcome
- files: `src/page-status.ts` (new), `src/page-status.test.ts` (new), `src/index.ts`, `public/404.html` (new), `public/stop.html`, `public/route.html`, `AGENTS.md`
- read_first: `docs/seo-improvements/design.md#status-rules`, `docs/seo-improvements/interfaces.md#page-status`
- context:
  - Outcome: an unknown or badly formed stop or bus returns 404 with the page riders see today; while a list is empty it returns 503; any other unknown address returns 404 with a page that links to `/` and `/buses`; and no missing page has a canonical link.
  - The handlers are `/stop/:code` at `src/index.ts:605-649` and `/bus/:service` at `:688-728`. Static files are served at `:761-771`, and nothing follows them.
  - Write `src/page-status.ts` exactly as `interfaces.md` gives it:
    ```ts
    export const pageStatus = (page: { valid: boolean; loaded: boolean; found: boolean }): 200 | 404 | 503
    ```
    For both pages `loaded` is `stops.size > 0 && routes.size > 0`. For a stop, `valid` is `STOP_CODE.test(raw)` and `found` is whether `stops.get(raw)` gave a stop. For a bus, `valid` is `SERVICE_NO.test(raw)` and `found` is whether both `service` and `lead` exist.
  - Fill the page whenever the stop or bus is found, whatever the status. A 503 also sends `Retry-After: 60`. `Cache-Control` stays `STATIC_CACHE_CONTROL` on every answer.
  - On 404 only, replace the generic title: `<title>no such stop · ezbus</title>` for a stop, `<title>no such service · ezbus</title>` for a bus. These are the titles `public/stop.js` and `public/route.js` set themselves.
  - Canonical: delete the line `<link rel="canonical" href="https://ezbus.sg/" />` from `public/stop.html:27` and `public/route.html:26`, and delete `STOP_CANONICAL_TAG` and `ROUTE_CANONICAL_TAG`. For a found page, the replacement of the `og:url` tag writes that tag, then a newline and four spaces, then the page's canonical link.
  - The comments at `src/index.ts:540-554`, `:565-572`, `:592-604` and `:651-665`, `public/stop.html:12-21` and `public/route.html:12-20` explain the generic canonical and why these pages avoid a 404. Rewrite the parts that are no longer true: a 404 sent with our own page still shows our page.
  - `public/404.html` copies the `<head>` of `public/buses.html` without its description, Open Graph, Twitter and canonical tags, and adds `<meta name="robots" content="noindex" />`. Its icon tags are `<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />` followed by the page's SVG icon tag with `type="image/svg+xml" sizes="any"` added. Its title is `page not found · ezbus`. Its body:
    ```html
    <header class="masthead"><div class="masthead-row"><p class="wordmark"><a href="/" aria-label="ezbus — back to the arrivals board"><span class="mark-ez">ez</span><span>bus</span></a></p></div></header>
    <main class="buses-main">
      <h1 class="card-title"><span class="card-name">Page not found</span></h1>
      <div class="guard">This address doesn't match a bus stop, a bus service or any other ezbus page.
        <div class="g-actions"><a href="/">See buses near you</a><a href="/buses">All bus services</a></div>
      </div>
    </main>
    ```
    followed by the footer of `public/buses.html`. It has no script.
- steps:
  1. Write `src/page-status.ts` and its tests.
  2. Write `public/404.html`.
  3. Change both handlers in `src/index.ts`, the two shells, and the comments.
  4. In `src/index.ts`, read `public/404.html` once at startup like the other shells. After the static files, add a final `app.use` that answers GET and HEAD requests whose path does not start with `/api/` with that page, status 404 and `Cache-Control: no-cache`, and calls `next()` for everything else.
  5. In `AGENTS.md`, extend the `src/index.ts` bullet (`AGENTS.md:396`): unknown stops, buses and addresses answer 404 with an ezbus page, and 503 while either list is empty.
- test_cases:
  - "is missing when the address has the wrong form": `valid` false gives 404, whether or not the lists are loaded.
  - "asks to come back while a list is empty": `valid` true, `loaded` false gives 503, with `found` true and with `found` false.
  - "is found or missing once the lists are in": `loaded` true gives 200 for `found` true and 404 for `found` false.
  - "no shell names the homepage as its canonical page": `public/stop.html`, `public/route.html` and `public/404.html` contain no `rel="canonical"`, and `public/404.html` contains `noindex`, `href="/"` and `href="/buses"`.
- verify:
  1. `npm run build && node --test dist/page-status.test.js` → expect: exit 0, `fail 0`, with the four test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
  3. `PORT=18083 node dist/index.js > /dev/null 2>&1 & P=$!; sleep 4; for u in /stop/10001 /bus/2 /stop/00000 /stop/abc /bus/ZZZ9 /nope /api/nope /; do printf '%s %s canonical=%s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' localhost:18083$u)" "$(curl -s localhost:18083$u | grep -c 'rel="canonical"')"; done; node tools/crawl-check.mjs http://localhost:18083 | sed -n 2p; kill $P` → expect: `/stop/10001 200 canonical=1`, `/bus/2 200 canonical=1`, `/stop/00000 404 canonical=0`, `/stop/abc 404 canonical=0`, `/bus/ZZZ9 404 canonical=0`, `/nope 404 canonical=0`, `/api/nope 404 canonical=0`, `/ 200 canonical=1`, then `crawl-check: 36 pages OK`.
  4. `PORT=18084 LTA_ACCOUNT_KEY=x LTA_BASE_URL=http://127.0.0.1:9 node dist/index.js > /dev/null 2>&1 & P=$!; sleep 4; for u in /stop/10001 /bus/2 /stop/abc /api/stop/10001; do printf '%s %s\n' "$u" "$(curl -s -o /dev/null -w '%{http_code}' localhost:18084$u)"; done; curl -si localhost:18084/bus/2 | grep -i retry-after; kill $P` → expect: `/stop/10001 503`, `/bus/2 503`, `/stop/abc 404`, `/api/stop/10001 404`, `Retry-After: 60`.
- out_of_scope: the data APIs, `public/stop.js`, `public/route.js`, and the `og:url` value of the generic shells.

### T4: Say what Cloudflare measures
- depends_on: []
- executor: worker
- files: `public/index.html`, `public/route.html`, `src/site-copy.test.ts` (new), `AGENTS.md`
- read_first: `docs/seo-improvements/interfaces.md#privacy-answer`
- context:
  - Cloudflare delivers ezbus.sg and adds its own analytics script to every page. The script is not in this repo. So the site may not say it has no analytics or no tracking.
  - The homepage answer is at `public/index.html:231` and its structured data copy at `:272`. Google requires the two to match.
  - The bus page line is at `public/route.html:127`, with a comment about it at `:116-121`. The first-visit dialog's line is at `public/index.html:448`.
  - New answer, used in both places, verbatim:
    ```
    Your location is never stored on our side. Your coordinates are used for one thing — working out which stops are nearest you — in a request that is never cached and never logged. There is no account and no database of users. Cloudflare, which delivers this site, measures visits and page speed. Your pinned stops, last known position and recent addresses are saved only in your own browser; clear your browser data and they are gone.
    ```
- steps:
  1. In `public/index.html`, replace both copies of the answer to "Do you track my location or store my data?" with the text above.
  2. In `public/index.html:448`, replace `It is not logged or saved.` with `We never log or store it.`
  3. In `public/route.html:127`, make the line `<li><strong>Nothing to install.</strong> No app, no account. Stops you pin stay in your own browser.</li>`.
  4. In `public/route.html`, change the comment at `:116-121` so it no longer mentions a no-tracking line: every claim there must stay true of the board and agree with the homepage's questions.
  5. In `AGENTS.md`, add a bullet at the end of the list under "Data handling and privacy": Cloudflare adds its analytics script to every live page, outside this repo, so no page may claim to have no analytics or no tracking; the homepage answer names it, and `src/site-copy.test.ts` pins both.
  6. Create `src/site-copy.test.ts` with the tests below.
- test_cases:
  - "no page claims to have no analytics or tracking": for `index.html`, `stop.html`, `route.html` and `buses.html` in `public/`, with HTML comments removed, nothing matches `/no analytics|no tracking|no-tracking|tracking scripts/i`.
  - "says what Cloudflare measures, in the same words twice": the visible answer contains `Cloudflare, which delivers this site, measures visits and page speed.` and equals the structured data `text` for the same question.
  - "every homepage question matches its structured data": for each of the 5 entries in the FAQPage block, `<summary>{name}</summary>` is in the page and the `<p>` after it equals the entry's `text`.
  - "keeps the promises that are true": the answer contains `never cached and never logged`, `There is no account`, and `saved only in your own browser`.
- verify:
  1. `npm run build && node --test dist/site-copy.test.js` → expect: exit 0, `fail 0`, with the four test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
- out_of_scope: `* scheduled, not tracked` in the footers, which is about buses; `docs/native-apps-plan.md`; any change to what the site stores or sends.

### T5: Hold route pages still while they load
- depends_on: []
- executor: worker
- files: `public/styles.css`, `public/route.js`, `src/route-view.test.ts`
- context:
  - The loading placeholder fills the screen, then the live route replaces it. On a route of 7 stops or fewer the new content ends above the bottom of the screen, so the written facts in `#rt-static` jump into view. `#rt-body` must therefore keep reaching the bottom of the screen after loading too.
  - The current rule is at `public/styles.css:2754-2755`:
    ```css
    /* The list keeps the text below it off screen until the route lands. */
    #rt-body > .sk-spine { min-height: 100vh; min-height: 100svh; }
    ```
  - `renderMissing` is at `public/route.js:1093-1107`, `renderFailed` at `:1109-1119` and `renderAll` at `:489-493`. Both messages are short, and after a failure the written route below is what the reader wants, so the hold is released there.
  - `src/route-view.test.ts` already has `routeSource` and a helper `fn(name)` that returns a function's source.
- steps:
  1. In `public/styles.css`, replace the rule and comment above with:
     ```css
     /* The live part always reaches the bottom of the screen, so the written facts
        below it start off screen and nothing in view moves when the route lands,
        however short the route. 9rem is less than the masthead, the back link and
        the header above it. A page that ends in a message lets go of the space. */
     #rt-body { min-height: calc(100vh - 9rem); min-height: calc(100svh - 9rem); }
     #rt-body.rt-ended { min-height: 0; }
     ```
  2. In `public/route.js`, add `el.body.classList.add('rt-ended');` to `renderMissing` and to `renderFailed`.
  3. In `public/route.js`, make `el.body.classList.remove('rt-ended');` the first line of `renderAll`, so a retry that works holds the space again.
- test_cases:
  - "holds the live part to the bottom of the screen": `public/styles.css` contains `#rt-body { min-height: calc(100vh - 9rem); min-height: calc(100svh - 9rem); }` and no `#rt-body > .sk-spine` rule.
  - "lets go of the space when the page ends in a message": `renderMissing` and `renderFailed` contain `classList.add('rt-ended')`, and `renderAll` contains `classList.remove('rt-ended')` before `renderHead()`.
- verify:
  1. `npm run build && node --test dist/route-view.test.js` → expect: exit 0, `fail 0`, with the two test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
- gate:
  1. Follow Start, Browser and Layout shift in `docs/seo-improvements/e2e.md`, then `node shift.mjs` → expect: every number 0.100 or less, `worst` included.
  2. Manual: on `http://localhost:8091/bus/2` at 375 × 667, the facts start just below the first screen with no empty screen between, and `http://localhost:8091/bus/ZZZ9` shows its message with the next section close under it.
- out_of_scope: the order of requests, `#rt-static`, and the stop page.

### T6: Write LTA's short names out in full
- depends_on: []
- executor: worker
- files: `src/full-names.ts` (new), `src/full-names.test.ts` (new)
- read_first: `docs/seo-improvements/interfaces.md#full-names`
- context:
  - LTA writes `Aft Joo Chiat Pl`; people search for "Joo Chiat Place". A wrong guess is worse than a short form, so a word with two meanings stays short unless its place in the name settles it.
  - The export is `export const fullName = (name: string): string`. The six numbered rules in `interfaces.md` are the whole specification, and rule 5 is the word table.
  - `src/places.ts:252-275` has a similar table for searching. It is for other data and maps `ST` and `TER` differently. Don't import or change it.
- steps:
  1. Create `src/full-names.ts` with two `Map`s, one for rule 1 and one for rule 5, a private function that rewrites the word at one position, and `fullName`, which splits on `/` and then on single spaces, and joins back the same way.
  2. Add a doc comment to `fullName` that says why doubtful words stay short.
  3. Create `src/full-names.test.ts` with the tests below.
- test_cases:
  - "writes out every short form": a table with one row for every word in rules 1, 3 and 5, and `Int`, `St` and `Dr`, each inside a name, for example `Blk 84` gives `Block 84`, `Lor 2 Toa Payoh` gives `Lorong 2 Toa Payoh`, `Fernvale Pr Sch` gives `Fernvale Primary School`.
  - "writes out whole names": `Aft Joo Chiat Pl` gives `After Joo Chiat Place`; `Opp Upp S'goon Shop Ctr` gives `Opposite Upper Serangoon Shop Centre`; `Hougang Ctrl Int` gives `Hougang Central Interchange`; `Bet Blks 430D/433A` gives `Between Blocks 430D/433A`; `Aperia/Bef Kallang Rd` gives `Aperia/Before Kallang Road`.
  - "knows a street from a saint": `Bef Changi Sth St 2` gives `Before Changi South Street 2`; `Old Hill St Police Stn` gives `Old Hill Street Police Station`; `St. Michael's Pl` gives `St. Michael's Place`; `Opp St Andrew's` gives `Opposite St Andrew's`; `Ch of St Teresa` stays as it is.
  - "leaves doubtful words short": `St. Michael's Ter`, `Punggol Stn/Int` gives `Punggol Station/Int`, `Int Sch` gives `Int School`, `Sec 4` and `Opp` stay as they are.
  - "changes nothing else": `Raffles Hotel`, `Blk` inside `Blkmore`, and the empty string come back unchanged.
- verify:
  1. `npm run build && node --test dist/full-names.test.js` → expect: exit 0, `fail 0`, with the five test names above.
- out_of_scope: using `fullName` anywhere.

### T7: Say what ezbus is in the homepage heading
- depends_on: []
- executor: worker
- spec: outcome
- files: `public/index.html`, `public/origin.js`, `src/origin.test.ts`, `public/styles.css`, `src/home-head.test.ts` (new), `style-guide.md`
- read_first: `docs/seo-improvements/interfaces.md#homepage-heading-and-tagline`, `docs/seo-improvements/interfaces.md#site-name`
- context:
  - Outcome: the homepage's one `h1` is the visible text `Singapore bus timing`, at the start of the line under the wordmark; the wordmark looks the same; that line is no taller than before; and the page declares its site name as structured data.
  - The masthead is at `public/index.html:61-92`. Replace the `h1` at `:73` and the line at `:91` with:
    ```html
    <p class="wordmark"><a href="/" aria-label="ezbus — back to the arrivals board"><span class="mark-ez">ez</span><span>bus</span></a></p>
    <div class="tagline"><h1>Singapore bus timing</h1> · <span id="tagline">live at stops near you</span></div>
    ```
    The CSS for `.wordmark` is already shared with `h1` (`public/styles.css:231-271`).
  - `taglineFor(origin, mock)` is at `public/origin.js:295-317`. It now returns `live at {where}`, or `demo timings, not live, at {where}` when `mock` is truthy, where `{where}` is `stops near {origin.name}` for `mode: 'place'`, `stops near you` for `mode: 'gps'`, and `every stop` otherwise. Keep its comments true: it composes the second half of the line, and the two claims still cannot contradict each other.
  - `public/app.js:408-409` writes the text and toggles the class `mock` on `#tagline`. It needs no change, but `#tagline` no longer has the class `tagline`, so the rule `.tagline.mock` at `public/styles.css:281-283` becomes `.tagline .mock`.
  - Add this rule after `.tagline`:
    ```css
    /* The page's heading is the first words of this line, in the line's own type:
       it says what the page is without taking height from the board. */
    .tagline h1 { display: inline; margin: 0; color: inherit; font: inherit; letter-spacing: normal; }
    ```
  - Structured data, in `<head>` straight after the canonical link at `public/index.html:24`:
    ```html
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"ezbus","alternateName":"ezbus.sg","url":"https://ezbus.sg/"}</script>
    ```
- steps:
  1. Change `public/index.html`, and make the comment at `:63-72` true: the wordmark is a paragraph, and the heading is on the line below.
  2. Change `taglineFor` and its comment, and the two CSS rules.
  3. Update the expected strings in the `taglineFor` tests at `src/origin.test.ts:555-619` to the new wording, keeping what each test checks. The check that the live line ends with `live bus timing from LTA` becomes a check that it starts with `live at `. In "never mentions the deployment in either mode" and "drops the LTA claim when the timings are synthetic" change nothing.
  4. Create `src/home-head.test.ts` with the tests below.
  5. In `style-guide.md:238`, say the wordmark is a `<p class="wordmark">` in `public/index.html`, and that the page's `h1` is the start of the line under it. Keep the rest of the row, the intro band included.
- test_cases:
  - "the homepage has one heading, in words a visitor can see": with comments removed, `public/index.html` has one `<h1`, its text is `Singapore bus timing`, and it carries no `visually-hidden` class.
  - "the line under the wordmark matches the script": the text of `#tagline` in `public/index.html` equals `taglineFor({ mode: 'gps' })`.
  - "declares the site name once": exactly one JSON-LD block has `@type` `WebSite`; its `name` is `ezbus` and its `url` is `https://ezbus.sg/`.
- verify:
  1. `npm run build && node --test dist/home-head.test.js dist/origin.test.js dist/styles.test.js` → expect: exit 0, `fail 0`, with the three test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
- gate:
  1. Follow Start, Browser and Homepage check in `docs/seo-improvements/e2e.md`, then `node home.mjs` → expect: at 375 and at 320, `"h1":["Singapore bus timing"]`, `"masthead":93.7` (to one decimal) and `"wide":false`.
  2. Manual: the wordmark looks as it does on `/stop/52021`, in light and dark.
- out_of_scope: the heading of `public/buses.html`, the first-visit dialog, the page title, and `public/app.js`.

### T8: Link interchanges and bus routes from the homepage
- depends_on: [T6]
- executor: worker
- spec: outcome
- files: `src/home-page.ts` (new), `src/home-page.test.ts` (new), `src/index.ts`, `public/index.html`, `public/styles.css`, `AGENTS.md`
- read_first: `docs/seo-improvements/interfaces.md#home-links`, `docs/seo-improvements/interfaces.md#styles`
- context:
  - Outcome: `/` is filled by the server with up to 12 interchange links and 12 bus route links, below the board and above the questions.
  - T6 adds `export const fullName = (name: string): string` in `src/full-names.ts`; import it, don't rewrite it. `escapeHtml` comes from `./stop-page.js`.
  - Exports of `src/home-page.ts`; the picking rules, ties and exact HTML are in `interfaces.md` under Home links:
    ```ts
    export const HOME_LINKS_TARGET = '<section id="home-links"></section>';
    export interface HomeStop { code: string; description: string; serviceCount: number }
    export interface HomeService { serviceNo: string; stopCount: number }
    export const pickInterchanges = (stops: HomeStop[]): HomeStop[]
    export const pickServices = (services: HomeService[]): HomeService[]
    export const buildHomeLinks = (interchanges: HomeStop[], services: HomeService[]): string
    ```
  - `public/index.html` is served by `express.static` today. Add a handler for `/` before the static files at `src/index.ts:761`, reading the file once at startup like `BUSES_SHELL` at `:590`. Send it with `Cache-Control` `STATIC_CACHE_CONTROL` and type `html`.
  - Keep the filled page between requests and rebuild it only when `stops.loadedAt` or `routes.loadedAt` changes, as the sitemap does at `src/index.ts:498-538`. While either list is empty, send the file as it is.
  - Counts: `serviceCount` is `routes.servicesAt(stop.code).length`; `stopCount` is the sum of `stops.length` over a service's `directions`. `stops.all()` and `routes.all()` give the lists; `routes.all()` is already in bus-number order.
  - Replace with a function, `html.replace(HOME_LINKS_TARGET, () => …)`, because a string would expand `$&`.
  - CSS: copy the `.home-links`, `.home-chips`, `.home-chips a` and `.home-chips a:active` rules from `interfaces.md`, under "Home links", into `public/styles.css` straight before the `/* --- FAQ ---` comment at `:1783`, with a one-line comment of their own.
- steps:
  1. Write `src/home-page.ts` and its tests.
  2. In `public/index.html`, add `<section id="home-links"></section>` on a line of its own between `#board` (`public/index.html:209`) and the comment above the questions, with a comment that says the server fills it and that it changes together with its constant in `src/home-page.ts`.
  3. Add the handler to `src/index.ts` and the rules to `public/styles.css`.
  4. In `AGENTS.md`, add a `src/home-page.ts` bullet to the architecture list after the `src/index.ts` bullet (`AGENTS.md:396`): it picks the homepage's links by number of services and number of stops, because the data says nothing about popularity.
- test_cases:
  - "picks the interchanges with the most services, in name order": 13 interchanges with different counts give the top 12, sorted by description.
  - "takes only interchanges": `Opp Hougang Ctrl Int`, `Punggol Stn/Int`, `Int Sch`, `Bedok Stn` and an interchange with no services are left out.
  - "keeps one stop for each interchange": two stops named `Bedok Int` give the one with more services.
  - "picks the services with the most stops, in the order given": 13 services give 12, in input order, and of two tied for the last place the earlier one stays.
  - "writes the links": one interchange and one service give exactly the HTML in `interfaces.md`.
  - "writes nothing while there is nothing to link": two empty lists give `HOME_LINKS_TARGET`; an empty interchange list gives no `Bus interchanges` heading.
  - "escapes names": a description `A&B Int` gives `A&amp;B Interchange`.
  - "the homepage holds the target once, between the board and the questions": in `public/index.html`, `HOME_LINKS_TARGET` appears once, after `id="board"` and before `class="faq"`.
- verify:
  1. `npm run build && node --test dist/home-page.test.js` → expect: exit 0, `fail 0`, with the eight test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
  3. `PORT=18088 node dist/index.js > /dev/null 2>&1 & P=$!; sleep 4; curl -s localhost:18088/ | grep -o 'id="home-links" class="home-links".*</section>' | grep -o 'href="/bus/' | wc -l; curl -sI localhost:18088/ | grep -iE '^(HTTP|cache-control|content-type)'; kill $P` → expect: `12`, `HTTP/1.1 200 OK`, `Cache-Control: no-cache`, `Content-Type: text/html; charset=utf-8`.
- gate:
  1. Follow Start, Browser and Homepage check in `docs/seo-improvements/e2e.md`, then `node home.mjs` → expect: `links` is `Toa Payoh Interchange` and then `Bus 26`, `Bus 28`, `Bus 73`, `Bus 88`, `Bus 139`, `Bus 141`, `Bus 143`, `Bus 145`, `Bus 153`, `Bus 155`, `Bus 157`, `Bus NR7`; the four numbers in `order` rise; `"wide":false`.
  2. Manual: the section looks tidy at 320 px in dark and 375 px in light.
- out_of_scope: the masthead, the questions, `public/app.js`, and the sitemap.

### T9: Show where each bus goes on stop pages
- depends_on: [T1]
- executor: worker
- spec: outcome
- files: `src/types.ts`, `src/service-facts.ts`, `src/service-facts.test.ts`, `src/stop-page.ts`, `src/stop-page.test.ts`, `src/index.ts`, `public/stop.js`, `public/styles.css`
- read_first: `docs/seo-improvements/interfaces.md#destinations-on-stop-pages`
- context:
  - Outcome: the timetable on a stop page names each bus's destination or loop point, in the HTML the server sends and in the timetable `public/stop.js` draws over it.
  - Contracts, in full in `interfaces.md`:
    ```ts
    // src/types.ts, after StopService
    export interface StopServiceTowards extends StopService { towards: string | null }
    // src/service-facts.ts
    export const scheduledTowards = (code: string, route: RouteService | null, nameOf: (code: string) => string | null): string | null
    // src/stop-page.ts
    export const buildStopSched = (services: StopServiceTowards[]): string
    ```
    `StopResponse.services` in `src/types.ts` becomes `StopServiceTowards[]`.
  - `towardsFor` is at `src/service-facts.ts:9-38`. `scheduledTowards` calls it with `{ destinationCode: null }`. When that gives null, it returns `Ends here` if the route has at least one direction containing `code` and `code` is the last stop of every such direction; otherwise null.
  - In `src/index.ts`, add one helper beside `stopTimes` (`src/index.ts:104`): it maps `routes.servicesAt(code)` to `{ ...service, towards: scheduledTowards(code, routes.get(service.serviceNo), (c) => stops.get(c)?.description ?? null) }`. Use it for `services` in `/api/stop/:code` (`:490`) and for `buildStopSched` (`:644`). `/api/arrivals` and `/api/board` keep using `towardsFor`.
  - Each service in `buildStopSched` (`src/stop-page.ts:152-174`) becomes two table rows, exactly:
    ```html
    <tr><th scope="row"><a class="service-no" href="/bus/157">157</a></th><td class="sp-to" colspan="3">to Blk 112</td></tr><tr class="sp-times"><td></td><td>05:56 – 00:11</td><td>06:01 – 00:11</td><td>06:16 – 00:11</td></tr>
    ```
    `towards` goes through `escapeHtml`; null gives an empty cell.
  - In `public/stop.js`, `schedRows()` (`public/stop.js:516-535`) adds `${serviceTo(svc.towards)}` as the last thing inside each `<li>`. `serviceTo` is already imported and escapes its value, and its class `service-to` already spans the grid.
  - CSS, after the `.sp-week tbody td` rule at `public/styles.css:3030-3033`:
    ```css
    /* Each bus is two rows: its number and where it goes, then its times. */
    .sp-week .sp-to { text-align: left; color: var(--muted); }
    .sp-week .sp-times td { border-top: 0; padding-top: 0; }
    ```
- steps:
  1. Add the type, `scheduledTowards` and its tests.
  2. Change `buildStopSched` and its tests. In `src/stop-page.test.ts`, the `service` helper at `:43-49` returns a `StopServiceTowards` with `towards: 'to Blk 112'`; the existing tests keep their checks.
  3. Wire `src/index.ts`, `public/stop.js` and `public/styles.css`.
- test_cases:
  - "names the last stop of the direction that leaves here", "names where a loop turns" (`Loop at Lor 2 Toa Payoh`), "says Ends here at the last stop of every direction", "is null for an unknown route or an unnamed last stop", all for `scheduledTowards`.
  - "writes where each bus goes beside its number": `buildStopSched` with `towards: 'to Blk 112'` contains the first row above, character for character, for service 157.
  - "leaves the cell empty when the destination is unknown": `towards: null` gives `<td class="sp-to" colspan="3"></td>`.
  - "escapes the destination": `towards: 'to A&B'` gives `to A&amp;B`.
  - "the drawn timetable names destinations too": in `public/stop.js` as text, `schedRows` contains `serviceTo(svc.towards)`.
- verify:
  1. `npm run build && node --test dist/service-facts.test.js dist/stop-page.test.js` → expect: exit 0, `fail 0`, with the test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
  3. `PORT=18089 node dist/index.js > /dev/null 2>&1 & P=$!; sleep 4; curl -s localhost:18089/stop/10001 | grep -o 'class="sp-to" colspan="3">[^<]*' | head -3; curl -s localhost:18089/api/stop/10001 | grep -o '"towards":"[^"]*"' | head -3; kill $P` → expect: the same destinations, in the same order, from both commands, after the matched markup; each destination starts `to `, `Loop at ` or `Ends here`.
- gate:
  1. Follow Start, Browser and Layout shift in `docs/seo-improvements/e2e.md`, then `node shift.mjs` → expect: both `/stop/` pages at 0.100 or less in every line.
  2. Manual: the timetable of `/stop/52021` at 320 px, with and without JavaScript, shows `to Blk 2`, `to Blk 112` and `Loop at Lor 2 Toa Payoh` without clipped times.
- out_of_scope: the live rows in "Next buses", `/api/arrivals`, and the section titles.

### T10: Give stop pages headings and their full name
- depends_on: [T6, T9]
- executor: worker
- spec: outcome
- files: `src/stop-page.ts`, `src/stop-page.test.ts`, `src/index.ts`, `public/stop.html`, `public/stop.js`, `public/styles.css`
- read_first: `docs/seo-improvements/interfaces.md#stop-summary`
- context:
  - Outcome: the three section titles of a stop page are `h2`s that look as they do now, and one short paragraph gives the stop's full name and its first and last bus. Both are there before and after JavaScript runs.
  - The titles are `<p class="rt-sec">…</p>`. Change `<p` to `<h2` and `</p>` to `</h2>` in these places only: `Next buses` in `STOP_ARRIVALS_TARGET` (`src/stop-page.ts:45`), in `public/stop.html:99` and in `buildStopArrivals`; `First &amp; last bus` in `buildStopSched`; `Nearby stops` in `buildStopNearby`; and in `public/stop.js`, `Next buses${schedKey}` (`public/stop.js:507`) and `Today at this stop` (`:553`). The `No such stop` title at `:596` stays a paragraph. `STOP_ARRIVALS_TARGET` and `public/stop.html` must stay identical.
  - T6 adds `export const fullName = (name: string): string` in `src/full-names.ts`; import it.
  - T9 makes `buildStopSched` take `StopServiceTowards[]` (`StopService` plus `towards: string | null`, from `src/types.ts`), and the `service` helper in `src/stop-page.test.ts` already returns one.
  - Add to `src/stop-page.ts`:
    ```ts
    export const buildStopAbout = (stop: BusStop, services: StopService[]): string
    ```
    The sentences, their singular and missing forms, and the rule for the first and last bus are in `interfaces.md` under Stop summary. Example: `<p class="sp-about">Bus stop 52021: Block 84, Lorong 2 Toa Payoh. 3 bus services stop here. On weekdays the first bus is 141 at 05:35 and the last is 157 at 00:11.</p>`.
  - In `src/index.ts:645`, the replacement for `STOP_NEARBY_TARGET` becomes `buildStopAbout(stop, routes.servicesAt(stop.code)) + buildStopNearby(nearby) + buildStopJsonLd(stop)`. `public/stop.js` never touches that part of the page.
  - CSS. The first rule keeps the headings' spacing as it is today, because `h2.rt-sec` on route pages is spaced wider:
    ```css
    .stop-main h2.rt-sec { margin: 0.75rem 0 0.3rem; }
    .sp-about { margin: 1rem 0 0; color: var(--muted); font-size: var(--t-2); line-height: 1.5; }
    ```
    Put the first straight after the `h2.rt-sec` rule at `public/styles.css:3116-3118` and the second after the `.sp-week` rules.
- steps:
  1. Change the titles in the three files, and the heading rule in `public/styles.css`.
  2. Write `buildStopAbout` and its tests, its CSS, and use it in `src/index.ts`.
- test_cases:
  - "the three section titles are headings": `buildStopArrivals(3)`, `buildStopSched` with one service and `buildStopNearby` with one stop each contain exactly one `<h2 class="rt-sec">`, and none contains `<p class="rt-sec">`.
  - "stop.js draws the same headings": in `public/stop.js` as text, `<h2 class="rt-sec">Next buses` and `<h2 class="rt-sec">Today at this stop</h2>` are present.
  - "gives the full name, the services and the first and last bus": stop 52021 `Blk 84`, `Lor 2 Toa Payoh`, with services 141 (weekday 0535 to 2350), 157 and 238 (both 0556 to 0011) gives the example above.
  - "counts a time after midnight as the end of the day": last buses 2350 and 0011 give `00:11` as the last.
  - "says one service in the singular", "leaves out the times when none is valid", "leaves out a missing road", and "gives only the name at a stop with no services".
  - "escapes the name": description `A&B` gives `A&amp;B`.
- verify:
  1. `npm run build && node --test dist/stop-page.test.js dist/styles.test.js` → expect: exit 0, `fail 0`, with the test names above.
  2. `npm test` → expect: exit 0, `fail 0`.
  3. `PORT=18090 node dist/index.js > /dev/null 2>&1 & P=$!; sleep 4; curl -s localhost:18090/stop/10001 | grep -o '<h2 class="rt-sec">[^<]*\|<p class="sp-about">[^<]*'; kill $P` → expect four lines, each after its opening tag: `Next buses`, `First &amp; last bus`, one `sp-about` line starting `Bus stop 10001: `, and `Nearby stops`.
- gate:
  1. Follow Start, Browser, Layout shift and Page checks in `docs/seo-improvements/e2e.md`, then `node pages.mjs` → expect: for `/stop/52021` with JavaScript, `firstRow` between 306 and 308, `h1` with one entry, `h2` with three entries starting `Next buses`, `Today at this stop` and `Nearby stops`, and `about` equal to the example sentence; no `PAGE ERROR`.
  2. `node shift.mjs` → expect: every number 0.100 or less.
- out_of_scope: the plate, the page title, the structured data, and `h2` spacing on route pages.

### T11: Check all of this in the crawl checker
- depends_on: [T1, T2, T3, T4, T7, T8, T9, T10]
- executor: worker
- spec: outcome
- files: `tools/crawl-check.mjs`
- context:
  - Outcome: `node tools/crawl-check.mjs <base address>` fails when any of the checks below does, and its header comment lists them.
  - The script is a run of plain steps that call `fail(message)`. Helpers to reuse: `get` (`tools/crawl-check.mjs:67`), which returns `{ status, body }` and needs a `type` field added from the `content-type` header, `pageTitle` (`:105`), `jsonLdBlocks` (`:91`), `headings1` (`:131`), `canonicals` (`:137`), `internalLinks` (`:141`). Stop pages are checked at `:239-255`, the homepage at `:289-304`. `health` holds `stops` and `routes`.
  - Every page in the sitemap: contains `<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />`.
  - Every stop page:
    - the title matches `/^bus stop \d{5} · .+ · live timing · ezbus$/`, in place of the current pattern;
    - exactly one `<h1>`;
    - `<h2 class="rt-sec">` appears for `Next buses`, `First &amp; last bus`, and, when the page has `class="sp-nearby"`, `Nearby stops`;
    - as many `class="sp-to" colspan="3">` cells as `scope="row"` cells, and none of them empty once trimmed;
    - exactly one `class="sp-about"`.
  - Homepage: exactly one `<h1>`, whose text contains `bus timing` and `Singapore`; exactly one of its JSON-LD blocks has `@type` `WebSite`, with `name` `ezbus` and `url` `https://ezbus.sg/` (the FAQPage block stays beside it); no match for `/no analytics|no tracking|tracking scripts/i` after HTML comments are removed; and, among `internalLinks`, the links starting `/stop/` or `/bus/` number at least 20 when `health.stops` is 1000 or more, and at least `Math.min(12, health.routes)` otherwise. Each of those links returns 200.
  - Missing pages `/stop/00000`, `/stop/abc`, `/bus/ZZZ9` and `/nope`: status 404, no canonical link, and a link to `/` in the page.
  - Icons: `/icon-192.png` returns 200 with a content type starting `image/png`, `/favicon.ico` returns 200 with a content type starting `image/`, and `robots.txt` has no `Disallow` line with a path.
- steps:
  1. Add the checks, in the script's own style, with no new dependency.
  2. Update the header comment so it describes every check, and correct the part that says the homepage has 4 questions: it has 5.
- test_cases:
  - none: the script is itself the check; `verify` runs it against a good server and against one with a fault.
- verify:
  1. `npm run build && (PORT=18091 node dist/index.js > /dev/null 2>&1 & P=$!; sleep 4; node tools/crawl-check.mjs http://localhost:18091; R=$?; kill $P; exit $R)` → expect: exit 0, `crawl-check: 36 pages OK`.
  2. `D=$(mktemp -d); cp -r dist public data package.json "$D"; ln -s "$PWD/node_modules" "$D/node_modules"; mv "$D/public/favicon.ico" "$D/moved.ico"; (PORT=18092 node "$D/dist/index.js" > /dev/null 2>&1 & P=$!; sleep 4; node tools/crawl-check.mjs http://localhost:18092; echo "exit $?"; kill $P)` → expect: one failure, a `FAIL` line naming `/favicon.ico`, then `exit 1`.
- gate:
  1. Follow Start in `docs/seo-improvements/e2e.md`, then `node tools/crawl-check.mjs http://localhost:8090` → expect: exit 0, `crawl-check: 406 pages OK`.
- out_of_scope: the depth check, and changing any page to make a check pass. If a page fails a check, report it.

## End-to-end verification

Run in the integration worktree on `feature/seo-improvements` once every task is merged. Every check must pass and every journey be proven before the feature is reported done.

Branch-wide checks, besides Install, Build, Typecheck, Lint and the whole suite from Shared context, which always run:
1. `git diff main --stat -- data public/fonts public/icon-180.png public/icon-192.png public/icon-512.png public/robots.txt src/sitemap.ts docs/seo-improvements/prd.md docs/design-improvements` → expect: no output.
2. With the servers from Start in `docs/seo-improvements/e2e.md`: `node tools/crawl-check.mjs http://localhost:8090 && node tools/crawl-check.mjs http://localhost:8091` → expect: exit 0, `406 pages OK` and `36 pages OK`.

### J1: Someone finds their bus stop on Google
- proves: a stop page keeps its search title, names where each bus goes, has real headings and the full name, and still opens on the next buses.
- start: follow Start and Browser in `docs/seo-improvements/e2e.md`. Use 375 × 667 and `http://localhost:8090/stop/52021`.
- do:
  1. Run `node pages.mjs` from Page checks.
  2. Open the page with JavaScript off and read the timetable. Open `/bus/157` and compare where it goes.
  3. Open the page with JavaScript on. Tap `Weekdays`, then `Sun & PH`.
  4. Open `/stop/52008` and `/stop/50011` the same way and compare each title with the `<title>` in `curl -s`.
- see:
  1. `/stop/52021` has the title `bus stop 52021 · Blk 84, Lor 2 Toa Payoh · live timing · ezbus` with and without JavaScript, one `h1`, and three `h2`. `generic page title:` is followed by the same title.
  2. `to Blk 2` beside 141, `to Blk 112` beside 157 and `Loop at Lor 2 Toa Payoh` beside 238. The page for 157 has a direction `To Blk 112`.
  3. The destinations stay under each number on every day. The first bus row is 306 to 308 px from the top, and the page says `Bus stop 52021: Block 84, Lorong 2 Toa Payoh. 3 bus services stop here. On weekdays the first bus is 141 at 05:35 and the last is 157 at 00:11.`
  4. Each title is the same after loading as in the served HTML.
- evidence: the printed output, and screenshots of steps 2 and 3.

### J2: Someone follows a link that leads nowhere
- proves: missing pages say so to search engines and still help the visitor, and a restart does not make real pages look missing.
- start: follow Start and Browser in `docs/seo-improvements/e2e.md`, including the server on port 8095 whose lists never load.
- do:
  1. Open `/stop/00000`, `/stop/abc` and `/bus/ZZZ9` on port 8090 and read the status and the page. On `/stop/00000`, type `52021` in the box and press Go.
  2. Open `/nope` at 320 px in light and dark. Tap each of the two links in the message.
  3. Run `curl -s -o /dev/null -w '%{http_code}\n'` on `localhost:8095/stop/52021`, `localhost:8095/bus/157` and `localhost:8095/stop/abc`.
  4. Run `curl -s localhost:8090/stop/00000 | grep -c 'rel="canonical"'`, and the same for `/bus/ZZZ9` and `/nope`.
- see:
  1. Status 404 each time, with `No stop with code 00000.`, `That's not a stop code.` and `There's no bus service ZZZ9.`, and the link `See buses near you`. After Go, the page for stop 52021 opens.
  2. Status 404, `Page not found`, nothing cut off, and links that open the board and the bus list.
  3. `503`, `503` and `404`.
  4. `0` each time.
- evidence: a screenshot of each page in steps 1 and 2, and the output of steps 3 and 4.

### J3: A newcomer opens ezbus and a short bus route
- proves: the homepage says what it is and leads onward without moving the board, Google can read the icon and the name, pages hold still, and the privacy answer is true.
- start: follow Start and Browser in `docs/seo-improvements/e2e.md`. Use 375 × 667 and `http://localhost:8090/`.
- do:
  1. Run `node home.mjs` from Homepage check.
  2. Tap `Toa Payoh Interchange`, go back, and tap `Bus 88`.
  3. Open `Do you track my location or store my data?` and read the answer. Read the last point of the list at the foot of `/bus/88`.
  4. Run `curl -sI localhost:8090/favicon.ico` and `curl -sI localhost:8090/icon-192.png`, and `curl -s localhost:8090/ | grep -o '"@type":"WebSite","name":"[^"]*"'`.
  5. Run `node shift.mjs` from Layout shift. On `/bus/139M`, check after loading that `document.getElementById('rt-static')` is there.
- see:
  1. One `h1`, `Singapore bus timing`; the masthead 93.7 px tall at both widths; 13 links, the board above them and the questions below; nothing wider than the screen. The requests before `/api/board` or `/api/arrivals` are only `/`, the stylesheet, the scripts, the font and icons.
  2. `/stop/52008` and `/bus/88` open.
  3. The answer names Cloudflare and says it measures visits and page speed. The list says `No app, no account.` and nothing about tracking.
  4. Status 200 with `image/x-icon` and `image/png`; `"@type":"WebSite","name":"ezbus"`.
  5. Every number is 0.100 or less, and the written facts are still on the page.
- evidence: the printed output, and screenshots of steps 1 to 3.

## After merge

1. Run the design plan's journeys in `docs/design-improvements/plan.md` first, because pushing also publishes the 25 design commits that are not live yet.
2. `git push origin main`, wait for the "bus-arrival image" workflow to pass, then `kubectl rollout restart deployment/bus-arrival` → check `curl -s https://ezbus.sg/healthz` shows `"ok":true`, `"mock":false` and more than 5,000 stops.
3. `node tools/crawl-check.mjs https://ezbus.sg` → expect: exit 0. It reads about 5,800 pages twice, so run it at a quiet hour.
4. Measure the live site with Lighthouse (mobile), three runs each: `/bus/902` (2 stops), `/bus/15`, `/bus/2`, a loop, `/stop/01012` and a stop with 3 services → expect: layout shift 0.1 or less, and first and largest paint within 0.1 s of a run taken just before the release.
5. In Chrome on the live site, check that the privacy answer still matches the requests the page makes.
6. In Search Console, ask Google to index the homepage again, and watch indexed pages and Core Web Vitals over the next month.

## Execution notes

- The gates of T5, T7, T8, T9, T10 and T11 and all journeys share ports 8090, 8091 and 9099. Run one at a time.
- T1, T3, T8, T9 and T10 all change `src/index.ts`, and T2, T4, T7 and T8 all change `public/index.html`, in different places. Expect an occasional rerun after a rebase.
- `shift.mjs` takes about 3 minutes.
- Not provable here: real LTA data, real visitors' layout shift, and which title and icon Google shows.
