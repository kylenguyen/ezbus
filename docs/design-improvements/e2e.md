# End-to-end setup

Used by the journeys in [plan.md](plan.md). All data is made up. Nothing here goes into the repo.

## Start

From the repo root, after `npm ci && npm run build`:

```sh
node docs/design-improvements/walkthrough/seed.mjs . > /dev/null 2>&1 &
PORT=8090 ARRIVAL_TTL_MS=1000 LTA_ACCOUNT_KEY=stub-key LTA_BASE_URL=http://127.0.0.1:9099 node dist/index.js > /dev/null 2>&1 &
sleep 5; curl -s localhost:8090/healthz
```

Expect `"ok":true,"stops":376` and `"routes":29`. Stop both processes at the end.

Switch the feed with `curl 'localhost:9099/_mode?set=500'` (down), `?set=empty` (nothing running) and `?clear=all` (back to normal). After `set=500` the app can take up to 2 minutes to recover, because of its backoff. Restart the app to skip the wait.

## Browser

In a temporary folder outside the repo: `npm init -y && npm i playwright-core`, then save this as `lib.mjs`:

```js
import { chromium } from 'playwright-core';
export const BASE = 'http://localhost:8090';
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  ignoreDefaultArgs: ['--disable-back-forward-cache'],
});
/** perm: true grants location; false refuses it. */
export async function open({ w = 375, h = 667, perm = true, scheme = 'light', geo = { latitude: 1.334, longitude: 103.8492 } } = {}) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: w < 800,
    hasTouch: w < 800,
    colorScheme: scheme,
    locale: 'en-SG',
    timezoneId: 'Asia/Singapore',
    geolocation: perm ? geo : undefined,
    permissions: perm ? ['geolocation'] : [],
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log('PAGE ERROR', error.message));
  return { context, page };
}
```

- Offline: `await context.setOffline(true)`.
- Another date: `await page.clock.setFixedTime(new Date('2027-01-01T10:00:00+08:00'))` before `goto`. Arrival minutes are then wrong, so use it only for the timetable section.
- A fresh `open()` is a fresh browser. Keep the same `context` for "the next day".

## Layout shift

Save as `shift.mjs` and run `node shift.mjs`. It loads each page at normal speed and with every API answer held for 1.5 s.

```js
import { BASE, browser, open, wait } from './lib.mjs';
const watch = () => {
  window.shift = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value;
  }).observe({ type: 'layout-shift', buffered: true });
};
for (const path of ['/stop/52021', '/stop/52008', '/stop/59998', '/bus/139', '/bus/139?stop=50011', '/bus/230']) {
  for (const delay of [0, 1500]) {
    const { context, page } = await open({ perm: false });
    await page.addInitScript(watch);
    if (delay) await page.route('**/api/**', async (route) => { await wait(delay); await route.continue().catch(() => {}); });
    await page.goto(BASE + path);
    await wait(delay ? 4500 : 1800);
    console.log(path, delay, (await page.evaluate(() => window.shift)).toFixed(3));
    await context.close();
  }
}
await browser.close();
```

Every number must be 0.100 or less.

## Text sizes, links and outlines

Save as `look.mjs` and run `node look.mjs`.

```js
import { BASE, browser, open, wait } from './lib.mjs';
const look = () => {
  const sizes = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const box = node.parentElement;
    if (!node.data.trim() || !box.getClientRects().length || box.closest('.visually-hidden, script, style, noscript')) continue;
    sizes.add(parseFloat(getComputedStyle(box).fontSize).toFixed(1));
  }
  const blue = [...document.links].filter((a) => ['rgb(0, 0, 238)', 'rgb(85, 26, 139)', 'rgb(158, 158, 255)', 'rgb(208, 173, 240)'].includes(getComputedStyle(a).color)).length;
  const borders = [...document.querySelectorAll('input')].map((input) => getComputedStyle(input).borderTopColor);
  return { sizes: [...sizes].sort((a, b) => a - b), blue, borders, overflow: document.documentElement.scrollWidth > innerWidth };
};
for (const scheme of ['light', 'dark']) {
  for (const path of ['/', '/stop/52021', '/stop/00000', '/bus/139', '/bus/139?stop=50011', '/bus/ZZZ', '/buses']) {
    const { context, page } = await open({ scheme });
    await page.goto(BASE + path);
    await wait(1500);
    if (path === '/') { await page.click('#intro-gps'); await wait(2500); await page.click('#origin-chip'); await wait(300); }
    console.log(scheme, path, JSON.stringify(await page.evaluate(look)));
    await context.close();
  }
}
await browser.close();
```

Every line must show at most 6 sizes, none below 11.0; `"blue":0`; `"overflow":false`; and input borders of `rgb(84, 98, 91)` in light or `rgb(147, 162, 154)` in dark.
