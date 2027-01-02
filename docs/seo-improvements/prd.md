# ezbus: SEO improvement PRD

- Status: Draft
- Checked: live site `https://ezbus.sg` on 2 January 2027, in Chrome 159 on sovrin with phone emulation, with Lighthouse 13.9.1 (mobile), and by fetching 150 stop pages and 60 bus pages. Commit `8b31ce7`, 25 commits ahead of `origin/main`, was checked separately in mock mode.
- Scope: only work an agent can finish and test in this repo. What needs the owner is under [Needs the owner](#needs-the-owner).

## Problem

Search engines can find and read every ezbus page, but the pages undersell themselves once they arrive. JavaScript strips the search words from every stop page's title, the site icon is in a format Google does not support, route pages jump while loading, and pages for stops that do not exist claim to be real.

## Goals and success measures

| Id | Goal | Measure | Today | Target |
|---|---|---|---|---|
| G1 | Search results describe the page in the words people search for | Stop pages whose title still has "bus stop" and "live timing" after JavaScript runs | 0 of 5,212 (one cause, seen on every stop page opened) | All |
| G2 | Google can show the ezbus icon and name | Icon in a supported format at its own URL; site name declared on the homepage | Neither | Both |
| G3 | Pages hold still while they load | Lighthouse mobile layout shift | Live: routes 0.19 to 0.45, stops 0.07 to 0.50. Unpushed: routes 0.18 to 0.22, stops 0.06 to 0.07 | 0.1 or less |
| G4 | Only real pages look real | Status for an unknown stop or bus | 200 | 404 |
| G5 | Every page gives a searcher and a crawler somewhere to go | Internal links on the homepage, apart from the homepage itself; words in a stop page's HTML (median) | 1; 164 | 20 or more; 220 or more |

Rankings and clicks are not targets here: they depend on more than this work, and only Search Console can show them.

## Non-goals

- Anything that slows or pushes down the arrival times. AGENTS.md's first rule wins over every item here.
- New page types, blog content, or repeated keywords.
- Changing the address of any page, or which pages are in the sitemap.
- More FAQ markup. Google stopped showing FAQ results in May 2026. What exists can stay.

## Requirements

| Id | Area | Goal | Impact | Size | Needs first | Status |
|---|---|---|---|---|---|---|
| A1 | Stop page titles | G1 | High | S | - | Proposed |
| A2 | Site icon | G2 | High | S | - | Proposed |
| A3 | Missing pages | G4 | Medium | S | - | Proposed |
| A4 | Steady route pages | G3 | Medium | M | - | Proposed |
| A5 | Homepage | G2, G5 | Medium | M | - | Proposed |
| A6 | Fuller stop pages | G5 | Medium | M | A1 | Proposed |
| A7 | True privacy wording | - | Medium | S | - | Proposed |

### A1. Stop page titles

**Problem:** the server sends `bus stop 83139 · Aft Joo Chiat Pl, Telok Kurau Rd · live timing · ezbus`, then `public/stop.js:178` replaces it with `83139 · Aft Joo Chiat Pl, Telok Kurau Rd · ezbus`. Google indexes the page after JavaScript runs. AGENTS.md already forbids this on route pages; stop pages never got the same rule.

| Id | Requirement | Priority |
|---|---|---|
| A1.1 | A stop page keeps the title the server sent | Must |
| A1.2 | A stop page served without a real title still gets a proper one, in the same wording | Must |
| A1.3 | A test fails if a stop page's title is overwritten again, and AGENTS.md states the rule | Should |

**Acceptance criteria**

- A1.1: in Chrome, the title of `/stop/<code>` after loading equals the title in the served HTML, for three stops.
- A1.2: when the generic page is served for a stop the API knows, the title ends up as `bus stop <code> · <name>, <road> · live timing · ezbus`.
- A1.3: putting the overwrite back makes `npm test` fail.

### A2. Site icon

**Problem:** the icon is an SVG written into the page, and `/favicon.ico` returns 404. Google's supported formats are BMP, GIF, ICO, PNG, JPEG, PPM and TIFF, and it must be able to crawl the icon file.

| Id | Requirement | Priority |
|---|---|---|
| A2.1 | All four page shells link a square PNG icon larger than 48 px at a fixed address | Must |
| A2.2 | `/favicon.ico` returns the icon | Should |
| A2.3 | Browsers that prefer the SVG still show it | Should |

**Acceptance criteria**

- A2.1: `/`, `/stop/<code>`, `/bus/<service>` and `/buses` each link the PNG; it returns 200 with an image type, and robots.txt does not block it.
- A2.2: `/favicon.ico` returns 200 with an image type.
- A2.3: the tab icon in Chrome looks as it does today. `style-guide.md`'s favicon row matches the result.

### A3. Missing pages

**Problem:** `/stop/00000` and `/bus/ZZZ9` say "No such stop" and "No such service", but return 200 and name the homepage as the page to index. Google calls this a soft 404 and keeps crawling such pages. Any other bad address shows only `Cannot GET /nope`, with no way back.

This reverses a choice written in `src/index.ts`, which avoided a 404 so the browser's own error page would not appear. A 404 sent with our page still shows our page.

| Id | Requirement | Priority |
|---|---|---|
| A3.1 | An unknown or badly formed stop or bus returns 404 and shows the same helpful page as today | Must |
| A3.2 | While stop or route data has not loaded, those pages return 503 rather than 404, so real pages are not dropped | Must |
| A3.3 | Any other unknown address shows an ezbus page with links to the board and the bus list, and returns 404 | Should |
| A3.4 | No missing page names the homepage as its canonical address | Should |

**Acceptance criteria**

- A3.1: `/stop/00000`, `/stop/abc` and `/bus/ZZZ9` return 404. In Chrome, the message, the stop code box and the link back still work. Every sitemap address still returns 200.
- A3.2: with the stop or route index empty, `/stop/<code>` and `/bus/<service>` return 503. The data APIs behave as before.
- A3.3: `/nope` returns 404 with working links to `/` and `/buses`, readable at 320 px in light and dark.
- A3.4: none of the addresses above has a canonical link to `/`.

### A4. Steady route pages

**Problem:** on the live site, `/bus/15` shifts by 0.45, `/bus/2` by 0.43 and `/bus/194` by 0.19 in three runs each. When the live route replaces its placeholder, the written facts below it jump. T15 of the design plan, not yet pushed, fixed stop pages but left route pages at 0.18 and 0.22 in mock mode. A3.5 of the [design PRD](../design-improvements/prd.md) set the same target.

| Id | Requirement | Priority |
|---|---|---|
| A4.1 | A route page shifts by 0.1 or less while loading, whatever the route's length | Must |
| A4.2 | Stop pages stay at 0.1 or less | Must |
| A4.3 | The written facts stay on the page after loading, and live times appear no later than today | Must |

**Acceptance criteria**

- A4.1: three Lighthouse mobile runs each on a short, a long, a loop and a two-way route all report 0.1 or less, with real route data.
- A4.2: the same for a stop with 3 services and one with more than 15.
- A4.3: `#rt-static` is still in the page after loading. First and largest paint are within 0.1 s of today.

### A5. Homepage

**Problem:** the homepage's only heading above the questions is "ezbus", and its only link onward is `/buses`. So every stop is three steps from the strongest page on the site. Nothing declares the site's name to Google, which recommends `WebSite` structured data for it.

| Id | Requirement | Priority |
|---|---|---|
| A5.1 | The main heading says what ezbus does, including "bus timing" and "Singapore", in words a visitor can see | Must |
| A5.2 | The homepage declares its site name as ezbus in structured data | Must |
| A5.3 | Below the board, a short section links to the main bus interchanges and a set of bus services | Should |
| A5.4 | The board, the first-visit choice and the time to first arrival are unchanged | Must |

**Acceptance criteria**

- A5.1: the page has one `h1`, which reads as a sensible phrase to a screen reader and fits at 320 px. The wordmark looks the same.
- A5.2: the served HTML has one valid `WebSite` block with the name `ezbus` and the address `https://ezbus.sg/`.
- A5.3: the served HTML has 20 or more links to stop and bus pages, all returning 200, built from the loaded data. The section is below the board and above the footer.
- A5.4: at 375 px the board starts at the same height as before, with no extra request before it.

### A6. Fuller stop pages

**Problem:** a stop page's HTML has about 164 words, against 731 on a bus page. It lists bus numbers and times but not where each bus goes, its section titles are not headings, and it only uses LTA's short forms, such as "Aft Joo Chiat Pl".

| Id | Requirement | Priority |
|---|---|---|
| A6.1 | The served page names where each bus is headed, beside its number | Must |
| A6.2 | Section titles are real headings and keep their current look | Should |
| A6.3 | The stop's name and road appear once in full, such as "After Joo Chiat Place, Telok Kurau Road" | Should |
| A6.4 | What the served page says about buses and headings is still there after JavaScript runs | Must |

**Acceptance criteria**

- A6.1: with JavaScript off, every bus listed on `/stop/83139` shows a destination or loop point that matches its route page.
- A6.2: the page has one `h1` and an `h2` for each of its three sections. Text sizes do not change.
- A6.3: a short form with two meanings, such as "St" for Street or Saint, is left short unless its place in the name settles it. A test covers each short form used.
- A6.4: in Chrome, destinations, headings and the full name are present after loading, and next buses start at the same height as before at 375 px.

### A7. True privacy wording

**Problem:** the homepage says there are "no analytics or tracking scripts on the page", and bus pages say "no tracking". In Chrome, every live page type loads Cloudflare's analytics script (`static.cloudflareinsights.com/beacon.min.js`) and reports back to `/cdn-cgi/rum`. The script is not in this repo; Cloudflare adds it. The claim is untrue today, and it is also in the text given to search engines.

**Decision (owner, 2 January 2027):** reword the claim. Cloudflare analytics stays on.

| Id | Requirement | Priority |
|---|---|---|
| A7.1 | The site says that Cloudflare measures visits and page speed, and no longer claims to have no analytics or tracking | Must |
| A7.2 | The promises that are still true stay: no account, location not logged, and pinned stops kept in the rider's own browser | Must |

**Acceptance criteria**

- A7.1: the homepage answer and its structured data copy name Cloudflare's measurement in the same words. "No analytics" and "no tracking" appear nowhere on the site, including the bus page line.
- A7.2: each remaining promise is checked against the code and the requests Chrome shows.

## Release order

1. **Quick fixes:** A1, A2, A3 and A7. Small, independent and low risk.
2. **Steady pages:** A4. The first release also puts the 25 unpushed design commits live, so measure the live site again before starting.
3. **Fuller pages:** A5, then A6.

Each area is one or more tested commits. The owner agreed on 2 January 2027 that the 25 unpushed commits can go live with this work. Every release passes `npm test` and `node tools/crawl-check.mjs`, extended to cover A1, A2, A3, A5 and A6.

## Needs the owner

| Item | Why an agent cannot finish it |
|---|---|
| Say when to push and deploy each release | It changes the live site |
| Create `www.ezbus.sg` and redirect it to `ezbus.sg` | It does not exist in DNS today; this needs Cloudflare access |
| Check Search Console: indexed pages, Core Web Vitals, and queries with many impressions but few clicks | It needs the owner's Google account |
| Ask Google to re-index the homepage after release | Same account |
| An About and privacy page | An agent can draft it, but the facts about who runs ezbus must come from the owner |
| Links from Singapore forums and directories | Posting in the owner's name is the owner's decision |

## Assumptions, risks and open questions

- **Assumption:** Google uses the title left after JavaScript runs. It supports titles set that way, but Search Console is needed to confirm which one it shows.
- **Risk:** returning 404 while data is loading could drop real pages from Google. A3.2 exists to prevent this.
- **Risk:** full names made from short forms can be wrong. A6.3 leaves doubtful ones short.
- **Watch, do not fix:** links ending in `?stop=` create about 26,000 extra addresses for bus pages. Each one correctly names the main bus page, so act only if Search Console shows crawling wasted on them.
- **Risk:** the first release carries the unpushed design work too, so a fault after it could come from either. Run the design plan's end-to-end checks before releasing.
- **Open questions:** none.

## Not checked

- How many pages are indexed and how they rank. Google and DuckDuckGo blocked the automated browser, and Bing's results were unrelated.
- Layout shift for real visitors. Every figure here is from a lab test.
- The unpushed version with real LTA data. It was only run with made-up data.
