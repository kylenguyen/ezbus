# Walkthrough of ezbus

## Repeat it

1. In a copy of the repo (`git archive HEAD | tar x -C <temp dir>`): `npm ci && npm run build`, then run the made-up feed and the app against it:

   ```sh
   node docs/design-improvements/walkthrough/seed.mjs . &
   PORT=8090 ARRIVAL_TTL_MS=1000 LTA_ACCOUNT_KEY=stub-key LTA_BASE_URL=http://127.0.0.1:9099 node dist/index.js
   ```

2. Open `http://localhost:8090` with a fresh browser profile. There is no sign-in. Set the device location to 1.3340, 103.8492 (Toa Payoh), and clear the `bus-board.*` and `bus-route.*` storage keys for a first visit. Coming from Google means opening `/bus/139` or `/stop/52021` directly with empty storage.
3. The feed has 376 invented stops and 29 invented services whose buses move with the clock. Positions come from the repo's public address file; no stop, service or timing is LTA's.

   | Set | Where |
   |---|---|
   | Empty | Fresh profile; stop 59998 has no service; `curl 'localhost:9099/_mode?set=empty'` for the end of the night |
   | Typical | Stops 52021 and 52029 (bus 157, one in each direction) |
   | Heavy | Toa Payoh Int, 52008: 24 services; bus 139: 38 stops |
   | Awkward | Stop 53011 (55-letter name), 966B and 142 (one bus left), a Serangoon Rd stop with Chinese in its name |
   | Failing feed | `curl 'localhost:9099/_mode?set=500'`, `clear=all` to restore |

   Returning visitor: pin 52021 and 52008, press "Got it", and search 238859 then 310145 so both are remembered.

## Top tasks

Each source is `Stated`, `Inferred` or `Not confident`, followed by where the answer came from, or `Asked`. T3, T4 and T5 cover the two arrivals the user asked for: from a search engine to a bus or stop page, and repeat visits to the home page.

### T1: First visit, standing near a stop: when is my bus?

| Question | Answer | Source |
|---|---|---|
| Journey objective | Know whether to wait here for my bus or go another way, and be on the right side of the road for it | Inferred: AGENTS.md "The one thing that matters", README journey |
| How they know it is met | They see the minutes for bus 157 going their way, and which stop that is | Inferred: AGENTS.md, style-guide.md card anatomy |
| What triggered it | They reached the road and no bus is in sight | Inferred: AGENTS.md target device, README journey |
| What they know and have to hand | Bus 157, towards Blk 112; a phone in one hand on mobile data. Not the stop code, unless they walk to the pole | Inferred: AGENTS.md, style-guide.md "The name leads" |
| What worries them | Getting on 157 in the wrong direction; watching it leave from across the road | Not confident: the "Opposite" link on stop pages |
| What they do next, outside the app | Wait, cross the road, or walk to the MRT | Inferred: AGENTS.md "is it worth waiting", README journey |

| Step | Objective | Did, and what happened | Needed, and where I got it | Closer? |
|---|---|---|---|---|
| T1.1 | Find out if this site can tell me about my bus | The dialog showed an example card and two doors; tapped "Use my current location" | Whether to trust it with my location: the line under the doors says it isn't saved | Yes |
| T1.2 | See when 157 comes | Board of 8 stops. The first screen shows one stop, Opp Blk 93, with no 157 on it | Which of 8 stops has 157: nothing on the first screen says | Partly |
| T1.3 | Find 157 | Scrolled 3.2 screens to the first 157, at Opp Blk 84 (1 min), then 4.6 screens to another 157, at Blk 84 (4 min). Same number, stops 21 m apart | Which one goes my way: not on screen. Guessed the nearer | Partly |
| T1.4 | Make sure that one goes my way | Tapped the number 157. The route page says "Opp Blk 112 → Toa Payoh Int": the wrong way | The direction, which only the route page gives; that the number is a link, which only the one-off tip says | No |
| T1.5 | Get the time for the other side | Went back, scrolled to Blk 84, tapped 157: "Toa Payoh Int → Blk 112". Right way, and its minutes show | Had to remember which card I had already ruled out | Yes |

- Task finished? With difficulty. The minutes were on the board at once, but for two buses numbered 157, and it took a wrong turn to learn which was mine.
- Objective met? Yes. Knew the right stop and its minutes at step 5.

### T2: At home, from an address: when should I leave?

| Question | Answer | Source |
|---|---|---|
| Journey objective | Leave home at the moment that gets me to the stop just before the bus | Inferred: README "metres and a walking time from that address", AGENTS.md two doors |
| How they know it is met | They know how many minutes they have before they must go, and for which stop | Inferred: README walking time, AGENTS.md "what is coming, when" |
| What triggered it | Getting ready to go out | Inferred: README "a place checked every morning", AGENTS.md recent addresses |
| What they know and have to hand | Their address, postal code 310145 and the bus numbers that serve the estate. They won't share their location | Inferred: README, docs/postal-code-finder.md |
| What worries them | Reaching the stop as the bus pulls away, then a long wait | Not confident: the "Then" and "After" columns |
| What they do next, outside the app | Put on their shoes, or sit for another 10 minutes | Not confident: guessed from the objective |

| Step | Objective | Did, and what happened | Needed, and where I got it | Closer? |
|---|---|---|---|---|
| T2.1 | Start without giving my location | Tapped "Enter an address" in the dialog | Nothing: both doors are clear | Yes |
| T2.2 | Say where I am | The search box opened with the cursor in it | What it accepts: "Postal code, building or road name" under the box | Yes |
| T2.3 | Pick my block | Typed 310145; one match, Toa Payoh Towers. "blk 145 lor 2 toa payoh" finds it too. Trying the stop or bus instead ("toa payoh int", "157", "bus 157") gives only "No address matched." | My postal code, from memory | Yes |
| T2.4 | See what I can catch | The board shows distance, walking time and minutes for each stop | Which of the stops my bus uses: scanned four cards | Yes |
| T2.5 | Decide when to leave | The nearest stop with buses is a 2 min walk and its first rows read Arr, 1 min, 1 min, Arr. Those can't be caught, and nothing separates them from the ones that can | Took the walk from the minutes in my head, for each row | Partly |

- Task finished? Yes. The board for the address came up in 3 actions and was still there after a reload.
- Objective met? Partly. Every number needed is on the card, but the sum "can I still catch it, and when must I go" is left to the rider, and the biggest type on the card is for buses they will miss.

### T3: From Google to a bus route page: will 139 take me there?

| Question | Answer | Source |
|---|---|---|
| Journey objective | Be sure bus 139 takes me from here to Dhoby Ghaut, and know where to board and when it comes | Inferred: docs/seo-keywords-plan.md route page titles, src route page facts and FAQ headings |
| How they know it is met | They see both stops in order on one direction, and the minutes at the boarding stop | Inferred: route page "Where will you board?", docs/seo-keywords-plan.md |
| What triggered it | Searched the web for "bus 139 route" | Stated: the user, "visitors coming from Google or other search sites to bus route or stop page" |
| What they know and have to hand | The bus number, the destination's name, and that they are in Toa Payoh. They have never seen ezbus | Inferred: docs/seo-keywords-plan.md, route page "What the rest of ezbus does" |
| What worries them | Taking 139 the wrong way; an app that wants installing | Not confident: FAQ "Do I need to install an app" |
| What they do next, outside the app | Walk to the boarding stop | Inferred: route page boarding picker, stop distances |

| Step | Objective | Did, and what happened | Needed, and where I got it | Closer? |
|---|---|---|---|---|
| T3.1 | Check this is the right bus | Landed on 139, "Toa Payoh Int → Blk 4575", next bus and "Where will you board?" above 38 stop names. The page jumped as the picker loaded | Whether it reaches Dhoby Ghaut: not on the first screen | Partly |
| T3.2 | See if it goes to Dhoby Ghaut | Typed "dhoby" in the only box, which asks where I board. It found Dbs Dhoby Ghaut Stn, Orchard Rd. Tapping it would make it my boarding stop, so cleared it. Without typing, the list gives block numbers with no road: Blk 68, Blk 100, Blk 180 | That the boarding box could answer a question about getting off: a guess | Partly |
| T3.3 | Get my boarding stop | Tapped "Use my location". It chose Opp Blk 93, 158 m, and switched the page to "Opp Blk 4575 → Toa Payoh Int" without a word: the wrong way, two stops from the end. Blk 93, which goes my way, is 161 m | That the direction had changed: noticed only by comparing the heading with the one I had read | No |
| T3.4 | Go back to my direction | Tapped "to Blk 4575". It moved me to Blk 93, labelled "Return stop" and "Nearest return stop", though this is my way out | What "return" meant here: a guess | Yes |
| T3.5 | Confirm the destination is ahead, and how long it takes | Opened "32 stops — show" and scrolled to Dbs Dhoby Ghaut Stn. No time or stop count to it | Counted 14 stops by eye; the ride time is nowhere | Partly |

- Task finished? With difficulty. Found the boarding stop and its minutes after the page had first put me on the wrong side of the road.
- Objective met? Partly. Knew that 139 goes there, where to board and when it comes, but not how long it takes or how many stops to count.

### T4: From Google to a bus stop page: what is coming, and can I keep this?

| Question | Answer | Source |
|---|---|---|
| Journey objective | Know when my bus leaves this stop now, and get the same answer tomorrow without searching for it again | Inferred: docs/seo-keywords-plan.md stop page titles, docs/stop-page-plan.md pin and share |
| How they know it is met | They see the minutes now, and the stop is on screen when they next open ezbus | Inferred: docs/stop-page-plan.md, route page text "waiting on your ezbus board next time" |
| What triggered it | Searched the web for the code on the pole, "bus stop 52021" | Stated: the user, "visitors coming from Google or other search sites to bus route or stop page" |
| What they know and have to hand | The stop code and the bus number. They have never seen ezbus and don't share their location with sites | Inferred: docs/seo-keywords-plan.md, style-guide.md stop code "on the pole" |
| What worries them | Being on the wrong side of the road; old times | Not confident: the "Opposite" link and the FAQ on accuracy |
| What they do next, outside the app | Wait, and come back to the page tomorrow | Inferred: docs/stop-page-plan.md "Bookmark = pin", README pins |

| Step | Objective | Did, and what happened | Needed, and where I got it | Closer? |
|---|---|---|---|---|
| T4.1 | Check it is my stop, and see my bus | The code is the headline, as on the pole, with 157 in 1 min below it on the first screen | Nothing | Yes |
| T4.2 | Check this side of the road goes my way | No service says where it is headed. Tapped 157 and read "Toa Payoh Int → Blk 112" | The direction, from a second page | Yes |
| T4.3 | Go back to my stop | The only link says "Back to board", a page I have never seen. It opened the home page's welcome dialog, with my stop gone | What "board" is; used the browser's own Back to return | No |
| T4.4 | Keep this stop | Tapped the star; it filled. Nothing says what that did or where the stop went | What the star does: a guess | Partly |
| T4.5 | See my stop the next day | Opened ezbus.sg. It asked for my location straight away, without the welcome, and when refused showed only "Location is blocked for this site." My pinned stop is not on the page | Where my stop went: not on screen. Would search Google again | No |

- Task finished? Yes. The minutes were on the first screen at step 1, the best landing in the app.
- Objective met? Partly. Today's answer came at once, but the saved stop did not come back the next day.

### T5: Regular rider opens the home page: has my bus changed?

| Question | Answer | Source |
|---|---|---|
| Journey objective | Know at a glance how long I have for the buses I always take, wherever I am in the day | Stated: the user, "repeated users visit home page navigate from there"; AGENTS.md "Speed and convenience beat capability" |
| How they know it is met | The minutes for their usual bus are on screen without touching anything | Inferred: AGENTS.md "first screenful is the product", README later visits |
| What triggered it | Leaving home or the office, as on every other day | Inferred: README "a place checked every morning", docs/pinned-fold-plan.md |
| What they know and have to hand | Their two stops, pinned, and their usual buses, 157 and 139; home and office saved by earlier searches | Inferred: README pins and last five addresses, docs/pinned-fold-plan.md |
| What worries them | Losing seconds; acting on a time that has gone stale | Not confident: "Updated" time in the footer and FAQ on accuracy |
| What they do next, outside the app | Walk to the stop, or finish what they are doing | Inferred: AGENTS.md, README journey |

| Step | Objective | Did, and what happened | Needed, and where I got it | Closer? |
|---|---|---|---|---|
| T5.1 | See 157 | Opened the home page: pinned Blk 84 comes first, with 157 on screen and nothing to tap | Nothing | Yes |
| T5.2 | See 139 at the interchange | Scrolled 1.5 screens through the pinned interchange's 24 services to 139. That one card is 2.7 screens tall and pushes the nearest stop to 3.4 screens down | Where 139 sits in the list: from memory | Yes |
| T5.3 | Check how far off the bus is | Tapped the number 139. The route page shows 6 min and the stops before mine. A tap on the 6 itself, or anywhere else in the row, does nothing | That only the number is a link: from memory | Yes |
| T5.4 | Go back to where I was | Tapped "Back to board". It went to the top of the board, and I scrolled the 1.5 screens again. The browser's own Back keeps the place | Where I was: from memory | No |
| T5.5 | See buses near the office | Opened the page 3.6 km away. The pins fold into "2 pinned stops · 3.6 km away" and the stops here lead. Home and office are each one tap in the "Near you" menu | Nothing | Yes |

- Task finished? Yes. The first usual bus took no taps; the second took 1.5 screens of scrolling.
- Objective met? Partly. Right away for 157, not for 139. When the connection or the feed failed, the same screen kept showing old times as live ones (see "Slow loading" and "Server error or offline").

## Coverage

| Check | Result | What happened, in one line |
|---|---|---|
| Task 1: first visit, standing near a stop, start to finish | Done | 5 steps, one wrong turn: two cards carry bus 157 and neither says which way it goes |
| Task 2: at home, from an address, start to finish | Done | 5 steps, no wrong turns; the rider works out when to leave alone |
| Task 3: from Google to a route page, start to finish | Done | 5 steps; "Use my location" switched the direction without saying so, repeated from a fresh profile |
| Task 4: from Google to a stop page, start to finish | Done | 5 steps; the stop saved on the page is missing from the home page the next day when location is refused |
| Task 5: regular rider from the home page, start to finish | Done | 5 steps; second usual bus is 1.5 screens down, and "Back to board" loses the place |
| Objective met, checked apart from task finished | Done | Met for T1; partly met for T2, T3, T4 and T5 |
| Fresh review of what would have helped | Done | A separate agent that saw only the cards, logs and screenshots gave 8 ideas; 4 matched findings, 4 are in the PRD as ideas or a suggested requirement |
| The four questions, answered for each task | Done | See "The four questions" below |
| Mistakes: empty form, bad value, Back, reload, double press | Done | Empty search explains what to type; a typing slip ("toa payho") gets "No address matched."; a double tap on the star pins and unpins; reload keeps the chosen address |
| Wording of every error seen | Done | Clear: no such stop, no such service, location refused, connection lost. Unclear: "Please match the requested format." for a short stop code, "No address matched." for a bus number |
| Undo, or check and correct, before paying, deleting or sending | Not applicable | Nothing is paid, deleted or sent; unpinning is undone with one tap |
| Sign-in: paste a password or code | Not applicable | The app has no sign-in |
| Dragging: same job by clicks alone | Not applicable | Nothing can be dragged |
| Empty account | Done | Dialog, then a page with the same two choices if it is dismissed |
| Heavy data | Done | 24 services at the interchange make one card 1,833 px tall; the 8-stop board is 9.3 screens |
| Awkward data | Done | The 55-letter stop name wraps on the board and is cut with "…" in the nearby list; Chinese text, 966B and single-bus rows display correctly |
| Slow loading | Done | Grey placeholder cards hold the shape on all three pages; an unanswered location prompt gets an "Enter an address" way out after 3 s |
| Server error or offline | Done | First load fails clearly with "Try again". After a good load, 150 s offline showed no notice, and 10 min with the feed down showed 63 of 66 next buses as "Arr" under a current "Updated" time |
| Each size: 375, 768, 1440 px | Done | No sideways scrolling. At 768 and 1440 px a short card stretches to match a long one, leaving an empty column |
| Key screens at 320 px | Done | No sideways scrolling; the third time column drops, and bus directory destinations are cut to "Toa Payoh Int →…" |
| Dark mode, if the app has it | Done | All five pages hold up; no low-contrast text. With reduced motion on, nothing animates |
| One task by keyboard alone | Done | Task 2 from dialog to board to route page, 16 Tabs to bus 157; choosing a direction on the route page drops the focus to the top of the page |
| Shift+Tab back up a scrolled page: focus never covered | Done | Nothing sticky on the page; no focused control was covered |
| A dialog, a menu and a set of tabs by keyboard | Done | The dialog keeps Tab inside and closes on Escape; the "Near you" menu returns focus to its button; the day and direction switches work with Tab and Enter |
| Inspector on each key screen and every form | Done | No text below AA in either mode. Field outlines 1.59:1 light and 1.34:1 dark; bus numbers are 58 × 23 px to tap; 13 to 15 text sizes on a page |
| Layout shift after a fresh load, normal and slow | Done | At 375 px: route page from a search 0.31, slow 0.30; stop page 0.06, slow 0.15; returning home page 0.10. At 1440 px the returning home page is 0.59 |
| Text at 200% on one key screen | Done | Home and route pages at 1440 px: nothing cut off or overlapping |
| Every screenshot opened and looked at | Done | Singly or side by side in contact sheets |

## The four questions

| Question | T1 | T2 | T3 | T4 | T5 |
|---|---|---|---|---|---|
| Could I step back partway without losing work? | Yes, with the browser's Back | Yes | Yes | No: the page's own link goes to a page I had not seen | No: "Back to board" returns to the top |
| Did I have to remember something? | Which 157 I had ruled out | My postal code; the walk, to take off each time | The direction I had been reading | Where my stop went | Where 139 sits in the list |
| Is there a faster way for daily use? | Pinning | Saved addresses, one tap | Remembers the boarding stop | Pinning, if location is allowed | First pinned stop, no taps |
| Was there help where I was unsure? | Only the one-off tip about tapping | No | No | No: the star says nothing | Not needed |
