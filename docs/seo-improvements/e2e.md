# End-to-end setup

Used by the gates and journeys in [plan.md](plan.md). All data is made up. Nothing here goes into the repo.

## Start

From the repo root, after `npm ci && npm run build`:

```sh
node docs/design-improvements/walkthrough/seed.mjs . > /dev/null 2>&1 &
PORT=8090 ARRIVAL_TTL_MS=1000 LTA_ACCOUNT_KEY=stub-key LTA_BASE_URL=http://127.0.0.1:9099 node dist/index.js > /dev/null 2>&1 &
PORT=8091 node dist/index.js > /dev/null 2>&1 &
sleep 6; curl -s localhost:8090/healthz; curl -s localhost:8091/healthz
```

Expect `"stops":376` and `"routes":29` from 8090, which has routes of 14 to 56 stops. Expect `"stops":12` and `"routes":22` from 8091, which has routes of 1 to 3 stops. Stop all three processes at the end.

For a server whose lists never load:

```sh
PORT=8095 LTA_ACCOUNT_KEY=x LTA_BASE_URL=http://127.0.0.1:9 node dist/index.js > /dev/null 2>&1 &
```

## Browser

In a temporary folder outside the repo: `npm init -y && npm i playwright-core`, then save the scripts below there.

`lib.mjs`:

```js
import { chromium } from 'playwright-core';
export const SEED = 'http://localhost:8090';
export const MOCK = 'http://localhost:8091';
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
export async function open({ w = 375, h = 667, js = true, scheme = 'light' } = {}) {
  const context = await browser.newContext({
    viewport: { width: w, height: h }, isMobile: true, hasTouch: true, javaScriptEnabled: js,
    colorScheme: scheme, locale: 'en-SG', timezoneId: 'Asia/Singapore',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log('PAGE ERROR', error.message));
  return { context, page };
}
```

## Layout shift

`shift.mjs` loads each page at normal speed and with every API answer held for 1.5 s, at two screen sizes. It takes about 3 minutes.

```js
import { MOCK, SEED, browser, open, wait } from './lib.mjs';
const watch = () => {
  window.shift = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.shift += entry.value;
  }).observe({ type: 'layout-shift', buffered: true });
};
const pages = [
  [MOCK, '/bus/2'], [MOCK, '/bus/13'], [MOCK, '/bus/52'],
  [SEED, '/bus/139M'], [SEED, '/bus/88'], [SEED, '/bus/235'], [SEED, '/bus/139?stop=65061'],
  [SEED, '/stop/52021'], [SEED, '/stop/52008'],
];
let worst = 0;
for (const [w, h] of [[375, 667], [412, 823]]) {
  for (const [base, path] of pages) {
    for (const delay of [0, 1500]) {
      const { context, page } = await open({ w, h });
      await page.addInitScript(watch);
      if (delay) await page.route('**/api/**', async (route) => { await wait(delay); await route.continue().catch(() => {}); });
      await page.goto(base + path);
      await wait(delay ? 4200 : 1800);
      const shift = await page.evaluate(() => window.shift);
      worst = Math.max(worst, shift);
      console.log(`${w} ${path} ${delay} ${shift.toFixed(3)}`);
      await context.close();
    }
  }
}
console.log('worst', worst.toFixed(3));
await browser.close();
```

Every number must be 0.100 or less. Before this work the worst is 0.225, on `/bus/2` at 412 wide.

## Page checks

`pages.mjs` prints what each page holds before and after JavaScript, and saves a screenshot of each beside it.

```js
import { SEED, browser, open, wait } from './lib.mjs';
const read = () => ({
  title: document.title,
  canonical: [...document.querySelectorAll('link[rel=canonical]')].map((l) => l.href),
  h1: [...document.querySelectorAll('h1')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
  h2: [...document.querySelectorAll('main h2')].map((h) => h.textContent.replace(/\s+/g, ' ').trim()),
  firstRow: document.querySelector('#sp-arrivals .service')?.getBoundingClientRect().top ?? null,
  towards: [...document.querySelectorAll('#sp-sched .sp-to, #sp-sched .service-to')].map((e) => e.textContent),
  about: document.querySelector('.sp-about')?.textContent ?? null,
  guard: document.querySelector('.guard')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
  codeBox: !!document.querySelector('#sp-code-input'),
  wide: document.documentElement.scrollWidth > innerWidth,
});
for (const path of ['/stop/52021', '/stop/52008', '/bus/157', '/stop/00000', '/stop/abc', '/bus/ZZZ9', '/nope']) {
  for (const js of [false, true]) {
    const { context, page } = await open({ js });
    const response = await page.goto(SEED + path);
    await wait(1500);
    console.log(path, js ? 'js' : 'no-js', response.status(), JSON.stringify(await page.evaluate(read), null, 1));
    await page.screenshot({ path: `page${path.replaceAll('/', '-')}-${js ? 'js' : 'nojs'}.png`, fullPage: true });
    await context.close();
  }
}
// The generic stop page, served for a stop the API knows, ends up with the full title.
{
  const { context, page } = await open();
  const shell = await (await fetch(`${SEED}/stop.html`)).text();
  await page.route(`${SEED}/stop/52021`, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: shell }));
  await page.goto(`${SEED}/stop/52021`);
  await wait(1500);
  console.log('generic page title:', await page.title());
  await context.close();
}
for (const [w, scheme] of [[320, 'dark'], [320, 'light'], [375, 'light']]) {
  const { context, page } = await open({ w, scheme });
  await page.goto(`${SEED}/nope`);
  console.log('/nope', w, scheme, await page.evaluate(() => document.documentElement.scrollWidth));
  await page.screenshot({ path: `nope-${w}-${scheme}.png` });
  await context.close();
}
await browser.close();
```

## Homepage check

`home.mjs`:

```js
import { SEED, browser, open, wait } from './lib.mjs';
for (const [w, scheme] of [[375, 'light'], [320, 'dark']]) {
  const { context, page } = await open({ w, scheme });
  await page.addInitScript(() => {
    localStorage['bus-board.pins.v1'] = '[{"code":"52021","description":"Blk 84","roadName":"Lor 2 Toa Payoh"}]';
    localStorage['bus-board.hint.v1'] = '{"shown":3}';
  });
  const before = [];
  page.on('request', (request) => before.push(new URL(request.url()).pathname));
  await page.goto(`${SEED}/`);
  await wait(1500);
  console.log(w, JSON.stringify(await page.evaluate(() => ({
    h1: [...document.querySelectorAll('h1')].map((h) => h.textContent),
    masthead: document.querySelector('.masthead').getBoundingClientRect().height,
    line: document.querySelector('.tagline').textContent,
    links: [...document.querySelectorAll('#home-links a')].map((a) => a.textContent),
    order: ['board', 'home-links', 'faq-title', 'status'].map((id) => Math.round(document.getElementById(id)?.getBoundingClientRect().top ?? -1)),
    wide: document.documentElement.scrollWidth > innerWidth,
  }))));
  console.log('requests', before.join(' '));
  await page.screenshot({ path: `home-${w}-${scheme}.png`, fullPage: true });
  await context.close();
}
await browser.close();
```

Before this work the masthead is 93.7 px tall at both widths. An `order` of -1 means the links section has not landed yet.
