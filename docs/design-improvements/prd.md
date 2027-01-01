# ezbus: design improvement PRD

- Status: Draft
- Checked: commit `8471fa1` at 320, 375, 768 and 1440 px, light and dark, in Chrome driven by Playwright (phone emulation up to 375 px), with made-up data. To repeat it, see [walkthrough](walkthrough/README.md).

## Problem

ezbus shows minutes fast and plainly, but it leaves out which way each bus is going, and keeps showing old times as live when updates stop. Riders can wait on the wrong side of the road, or for a bus that has gone. People who arrive from Google and save a stop may not find it on the home page the next day.

## Goals and success measures

| Id | Goal | Measure | Today | Target |
|---|---|---|---|---|
| G1 | Nobody acts on an old time believing it is live | Time from updates stopping to a notice on the first screen | No notice after 150 s offline, or after 10 min with the feed down | 60 s or less |
| G2 | Riders know which way a bus goes before they choose a side of the road | Step at which the right 157 is known (T1), and wrong turns | Step 5, 1 wrong turn; "Use my location" adds another in T3 | Step 3, no wrong turns in T1 or T3 |
| G3 | New and regular riders find their own bus again without searching | Pinned stop shown on the next visit when location is refused or unanswered; where the nearest stop starts below two pinned ones (T5) | 0 of 2; 3.4 screens down | 2 of 2; 2 screens or less |
| G4 | Every page feels like one steady, easy-to-tap app | Text sizes on a page; height of a bus's tap area; layout shift on a route page opened from a search | 13 to 15; 23 px; 0.31 | 6 or fewer; 44 px or more; 0.1 or less |

## Non-goals

- Changing the colour palette, in light or dark.
- Accounts, settings screens, notifications, trip planning across several buses, or native apps.
- A wider desktop product: the phone stays the target, and larger screens only need tidying.

## Users and top tasks

- Main user: a commuter in Singapore, on a phone, often one-handed at a stop on mobile data. Some arrive for the first time from a search result; regular riders open the home page daily.

| Id | Top task | What the user wants from it |
|---|---|---|
| T1 | First visit, standing near a stop: when is my bus? | Know whether to wait here or go another way, and be on the right side of the road |
| T2 | At home, from an address: when should I leave? | Leave at the moment that gets me to the stop just before the bus |
| T3 | From Google to a route page: will 139 take me there? | Be sure it goes there, and know where to board and when it comes |
| T4 | From Google to a stop page: what is coming? | Know when my bus leaves now, and get the same answer tomorrow without searching |
| T5 | Regular rider on the home page: has my bus changed? | Know at a glance how long I have for my usual buses |

## Current experience

| Task | Finished? | Objective met? | Steps | Where it goes wrong |
|---|---|---|---|---|
| T1. Find my bus nearby | With difficulty | Yes | 5 | Two stops 21 m apart both list 157, and only the route page says which way each goes |
| T2. Know when to leave home | Yes | Partly | 5 | The largest times are for buses that will leave before I get there |
| T3. Check a route from Google | With difficulty | Partly | 5 | "Use my location" switches to the opposite direction without saying so |
| T4. Check a stop from Google | Yes | Partly | 5 | The saved stop is missing the next day if location is refused |
| T5. Check my usual buses | Yes | Partly | 5 | The second bus is buried under an interchange's 24 services |

## Design direction

- **Density:** keep the compact board. Add a fact only where a rider would otherwise open another page for it, and never push the minutes down in size or place.
- **Type:** the minutes stay the largest thing on a card. Six sizes across the app, none below the current floor of about 11 px. The condensed face stays for bus numbers, stop codes and the name.
- **Motion:** as now, only for a bus on its way and for loading, and off with reduced motion.
- **Borrowed qualities:** from Transit, a destination beside every bus number, for the board and stop pages. From GOV.UK, plain words that say what went wrong and what to do, for old times and failed searches. From Linear, few type sizes and steady spacing, for all pages.

Colours stay as they are, as the user asked: turquoise `#0a6a72` (dark `#47cbdb`) for arriving buses and anything that can be tapped, on concrete `#e7ebe7` and white, with green, amber and red kept for how full a bus is. Nothing new is added. Warnings about old times use words, an icon and the existing text colours, not the red that means "Crowded".

Must not change: arrivals on the first screen; one-tap saved addresses; pins first when near and folded when far; the first usual bus with no taps; the stop code as the headline on stop pages; the two equal first-visit choices; the clear loading, refused-location and "no such stop" messages; the promise not to store locations; the written facts on route and stop pages that search engines read.

## Requirements

| Id | Area | Goal | Impact | Size | Needs first | Status |
|---|---|---|---|---|---|---|
| A1 | Times you can trust | G1 | High | M | - | Proposed |
| A2 | The right side of the road | G2 | High | M | - | Proposed |
| A3 | Arriving from a search, and coming back | G3, G4 | High | M | - | Proposed |
| A4 | Reaching your usual bus faster | G3, G4 | Medium | M | A2 | Proposed |
| A5 | One visual system, same colours | G4 | Low | L | - | Proposed |
| A6 | Small dead ends | G4 | Medium | S | - | Proposed |

### A1. Times you can trust

**Problem:** with the bus feed down for 10 minutes, a freshly opened board showed 63 of 66 next buses as "Arr" under "live bus timing" and a current "Updated" time (Measured: [feed down](walkthrough/home-feed-down-10min-375.png)). Offline for 150 s, the board kept counting down with no notice on screen, and the only clue is the "Updated" time 9 screens below (Seen: [offline](walkthrough/home-offline-375.png); differs from Nielsen 1, visibility of system status). The asterisk for timetable times is explained only down there too. An empty stop says "No buses at this hour." and not when they start again (Seen: [no buses](walkthrough/stop-nobuses-375.png)). On New Year's Day, a public holiday, "Today at this stop" opened on Weekdays (Seen).

| Id | Requirement | Priority |
|---|---|---|
| A1.1 | When times have stopped updating, the rider sees so beside the times, with how old they are, on the board, stop and route pages | Must |
| A1.2 | A bus whose expected time has passed without newer information is no longer shown as arriving | Must |
| A1.3 | The rider can learn what the asterisk means without leaving the first screen | Should |
| A1.4 | A stop with no buses says when the next one is due to start | Should |
| A1.5 | On a public holiday, the day shown as today matches the timetable buses follow that day | Should |

**Acceptance criteria**

- A1.1: with the board open at 375 px, go offline; within 60 s the first screen says the times are old and how old. The same happens on a stop page, on a route page, and on a board opened while the feed is down. It goes away after the next good update.
- A1.2: with the feed down for 10 minutes, no bus whose expected time was over 2 minutes ago says "Arr", "due" or a number of minutes.
- A1.3: on a board where at least one time has an asterisk, its meaning can be read at 375 px without scrolling.
- A1.4: with no buses running, both the board card and the stop page for stop 52021 name the first bus and its time.
- A1.5: with the date set to 1 January 2027, a stop page opens on the Sunday and public holiday times and says why.

### A2. The right side of the road

**Problem:** bus 157 appears at Opp Blk 84 and Blk 84, 21 m apart, in 1 and 4 minutes, and nothing on the board or stop page says which way either goes (Seen: [first 157](walkthrough/T1.3-find157-375.png), [other 157](walkthrough/T1.5-other157-375.png)). On bus 139, headed to Blk 4575, "Use my location" chose a stop 158 m away on the opposite side over one 161 m away, and switched direction without a word (Seen twice from a fresh start: [before](walkthrough/T3.1-route-375.png), [after](walkthrough/T3.3-anchored-375.png)). Switching back labels the way out a ["return stop"](walkthrough/T3.4-flipped-375.png). Stops are listed as block numbers with no road, and the minutes on the way to the rider's stop read 4, 1, 6, 8, then 2 (Seen: [approaching](walkthrough/route-approaching-375.png)).

| Id | Requirement | Priority |
|---|---|---|
| A2.1 | Every bus on the board and on stop pages shows where it is headed | Must |
| A2.2 | "Use my location" never changes the direction the rider is reading without asking or saying so | Must |
| A2.3 | The stop chosen after switching direction is described as where the rider boards | Should |
| A2.4 | The list of stops on a route shows which road each stretch is on | Should |
| A2.5 | Minutes beside the stops before the rider's read in order, as one bus coming closer | Should |

**Acceptance criteria**

- A2.1: at 320 and 375 px, a rider can say which 157 goes to Blk 112 from the board alone, and every next-bus time is still as large as today.
- A2.2: standing at 1.3340, 103.8492 on the route page for 139 to Blk 4575, "Use my location" either keeps that direction or asks the rider to choose between both, showing each stop's distance.
- A2.3: after switching direction on any route page, the words "return stop" do not appear, and the boarding stop is named.
- A2.4: on the route page for 139, a rider can point to the stops on Orchard Rd without typing.
- A2.5: on five route pages with a boarding stop chosen, the minutes beside earlier stops never go up and then down, or a label makes clear they belong to different buses.

### A3. Arriving from a search, and coming back

**Problem:** the stop page is the best landing in the app, with the bus on the [first screen](walkthrough/T4.1-stop-375.png). After that it loses people. A stop pinned there is missing from the home page when location is refused or unanswered; the page says only "Location is blocked for this site." (Seen, both cases: [next day](walkthrough/T4.5-home-denied-375.png)), though the route page promises it will be "waiting on your ezbus board next time". That visit also asks for location with no explanation. "Back to board" takes a visitor who has never seen a board to the [welcome dialog](walkthrough/T4.3-back-375.png). On a phone, a route page opened from a search jumps as it loads, with a layout shift of 0.31, and a stop page 0.15 on a slow connection (Measured; over the 0.1 in Core Web Vitals).

| Id | Requirement | Priority |
|---|---|---|
| A3.1 | Pinned stops show on the home page with their times, whether or not location is available | Must |
| A3.2 | Someone who arrived from a search is told what location is for before the browser asks for it | Should |
| A3.3 | The link at the top of a stop or route page goes back to the page the rider came from in ezbus, or, if there is none, says what it opens | Should |
| A3.4 | Pinning a stop says what it did and where to find it | Should |
| A3.5 | Route and stop pages hold still while they load | Should |

**Acceptance criteria**

- A3.1: in a fresh browser, pin stop 52021 on its page, then open the home page and refuse location: Blk 84 and its next buses are on the first screen. The same if the location question is ignored, and for a pin made on a route page.
- A3.2: in a fresh browser, pin a stop, then open the home page: no browser location prompt appears until the rider chooses to use location.
- A3.3: open stop 52021 directly, tap 157, then use the link at the top: stop 52021 returns. Open a stop page directly, and the link's words make sense to someone who has never seen ezbus.
- A3.4: after tapping the star on a stop page, text on screen says the stop will be on the home page.
- A3.5: a fresh load of the 139 route page and of stop 52021 at 375 px, at normal and slow speed, has a layout shift of 0.1 or less.

### A4. Reaching your usual bus faster

**Problem:** a pinned interchange with 24 services is 2.7 screens tall; the rider's 139 is 1.5 screens down and the nearest stop 3.4 (Measured; see the [first screen](walkthrough/T5.1-open-375.png)). Only the bus number opens a bus, a 58 × 23 px target in a row 70 px tall; tapping the minutes does nothing (Measured; under the app's own 44 px rule). "Back to board" returns to the top, 709 px from where the rider was (Measured). Searching "157" or "toa payoh int" answers only ["No address matched."](walkthrough/T2.3-q-157-375.png) (Seen). From home, a 2 min walk away, the first times were [Arr, 1, 1 and Arr](walkthrough/T2.4-board-375.png), all impossible to catch (Seen).

| Id | Requirement | Priority |
|---|---|---|
| A4.1 | Tapping anywhere on a bus's row opens that bus, and anywhere on a stop's heading apart from the star opens that stop | Must |
| A4.2 | Going back to the board returns the rider to the place they left | Should |
| A4.3 | A stop with many buses does not bury the stops below it | Should |
| A4.4 | A search that matches no address says what to try, and leads to the bus or stop if the words name one | Should |
| A4.5 | The rider can tell buses they can still reach on foot from those they cannot (Suggested, T2.5) | Should |

**Acceptance criteria**

- A4.1: at 375 px, tapping the minutes, the bus picture or the number of bus 157 opens its route page; each target is at least 44 px tall, and scrolling the board with a thumb does not open anything.
- A4.2: open 139 from the interchange card, then use the link at the top: that card is on screen again.
- A4.3: with Blk 84 and Toa Payoh Int pinned, the nearest unpinned stop starts within 2 screens at 375 px, and all 24 services are at most one tap away.
- A4.4: typing "157", "bus 157" and "toa payoh int" each leads to that bus or stop in one more tap; typing "zzzz" gets a message that gives an example of what works.
- A4.5: from postal code 310145, a rider can say which is the first bus they can catch at Blk 78A without doing a sum, in light and dark.

### A5. One visual system, same colours

**Problem:** pages use 13 (home), 14 (stop) and 15 (route) text sizes, many under 1 px apart (Measured). The pin and magnifier are [emoji](walkthrough/intro-light-375.png), drawn differently on each phone and bringing in a red the palette keeps for "Crowded" (Seen). Fallback pages show a link in the browser's default blue, `#0000EE` (Seen: [no such stop](walkthrough/stop404-bad-375.png)). Search box outlines are 1.59:1 in light, and the stop code box 1.34:1 in dark (Measured; WCAG 1.4.11 asks for 3:1). On wide screens a short card stretches beside a long one and leaves an [empty column](walkthrough/home-light-1440.png) (Seen).

| Id | Requirement | Priority |
|---|---|---|
| A5.1 | Text across all pages uses one short set of sizes | Must |
| A5.2 | Every link uses the palette's turquoise | Must |
| A5.3 | Icons come from one drawn set in the palette's colours | Should |
| A5.4 | Boxes to type in have an outline that is easy to see | Should |
| A5.5 | On tablets and desktops, a short card takes only the height it needs and the next stop fills the space | Could |

**Acceptance criteria**

- A5.1: the walkthrough's page inspector counts 6 text sizes or fewer on the home, stop, route and bus list pages, and none below 11 px.
- A5.2: no page, in light or dark, shows a link in browser blue or purple, including the pages for an unknown stop or bus.
- A5.3: the first-visit dialog and route page look the same on an iPhone and an Android phone, with no emoji.
- A5.4: each outline measures 3:1 or more in both modes. The existing secondary text colours would give 6.41:1 in light and 6.08:1 in dark.
- A5.5: at 1440 px with the two pinned stops, no card has more than one row's height of empty space.

### A6. Small dead ends

**Problem:** choosing a direction by keyboard sends the focus back to the top of the page (Seen, twice; WCAG 2.4.3). A stop code that is too short gets the browser's ["Please match the requested format."](walkthrough/stop404-bad-375.png) (Seen). Outside Singapore the board offers stops ["309.4 km · 3868 min walk"](walkthrough/home-overseas-375.png) away (Seen).

| Id | Requirement | Priority |
|---|---|---|
| A6.1 | After choosing a direction by keyboard, the rider stays on that control | Must |
| A6.2 | A wrong stop code is answered in plain words that say what to enter | Should |
| A6.3 | When no stop is within reach, the board says so and offers the address search | Could |

**Acceptance criteria**

- A6.1: on a route page, press Enter on the other direction, then Tab: focus moves to the next control, not to the top of the page.
- A6.2: entering "123" says a stop code has 5 digits and keeps what was typed.
- A6.3: with the location set to Kuala Lumpur, the board shows a message and the address search, and no walking time.

## Ideas to consider

New capabilities that would have helped in the walkthrough. The need was seen at the step named; the remedy is untested.

| Id | Idea | Step | Objective it serves | What the app would need | Status |
|---|---|---|---|---|---|
| I1 | On a route page, choose where you get off: the page turns to the right direction, offers the nearest boarding stop on that side, and says "14 stops, about N min" | T3.5 | Be sure 139 takes me there, and know where to board and when it comes | Stop order, which it has, and a ride time estimate labelled as one | Proposed |
| I2 | Mark the buses you take at a pinned stop: the card opens with just those, and "Show all 24" below | T5.2 | Know at a glance how long I have for my usual buses | The rider's choice, kept on the phone with the pins | Proposed |
| I3 | Type a bus number to see that bus at the nearest stops, one line for each direction | T1.3 | Know whether to wait here or go another way | Services, directions and times at nearby stops, which it has | Proposed |

## Release order

A1 and A2 first, because they stop riders acting on wrong information. Then A3, which keeps the visitors that search brings. A6 is small and can go with any of them. A4 follows A2, because both change the bus row. A5 goes last, so that it covers the new text.

## Assumptions, risks and open questions

- Nobody stated the objectives of T1, T2, T3 and T4. They come from the README, the agent guide, and the plans for search and stop pages. The user named the two arrivals behind T3, T4 and T5.
- Not confident: what riders worry about in each task is a guess from the app's own text. A2, A4.5 and I1 lean on it.
- A2.1 and A4.5 add to a board whose guide says speed beats capability, and an earlier plan rejected marks that compete with the minutes. Check both at 320 px before committing.
- A1.5 reopens a choice recorded earlier, when public holidays were left out of scope. It needs a yearly list of holidays.
- I2 comes close to the "no new settings" rule. Decide whether choosing buses counts as a setting or as another kind of pin.
- Making whole rows tappable can cause accidental opens while scrolling, for people used to a board where only the number responds.
- Open question: after a stop page loads, its tab title drops "bus stop" and "live timing". Is that intended? It could affect how the page is listed in search results, which this walkthrough cannot measure.
- How often the feed fails in production is unknown. A1 is ranked High for what it does to a rider when it happens.

## Not checked

- Real iPhone and Android phones: tried only Chrome's phone emulation on this machine, so A5.3, location prompts on iPhone, and one-handed reach in sunlight are unconfirmed.
- Google's own results pages and real stop data: pages were opened directly with empty storage, on invented stops and times.
