#!/usr/bin/env node
/**
 * End-to-end crawl verification for the SEO surface. Points at a running
 * server and checks the whole discovery story a search engine would follow:
 *
 *   1. /robots.txt names a sitemap and has no Disallow line with a path; the
 *      sitemap parses; its /bus/ URL count equals healthz.routes exactly, and
 *      its /stop/ URL count is > 0 and ≤ healthz.stops — stops served by no
 *      bus are deliberately excluded, so stop coverage is bounded two-sided
 *      by the link-graph checks below instead of by an exact count.
 *   2. Every sitemap URL serves 200, contains the 192×192 PNG icon link, and
 *      carries exactly one canonical tag whose href is its own canonical URL.
 *      Every /stop/ page carries exactly one <h1>, parseable JSON-LD, at
 *      least one /bus/ link (no over-inclusion: a sitemap stop must have
 *      services), a keyword <title> matching
 *      `^bus stop \d{5} · .+ · live timing · ezbus$`, and a meta description
 *      that differs from the generic shell's (fetched once via the static
 *      /stop.html path, so the comparison tracks the copy rather than
 *      hardcoding it). It also carries <h2 class="rt-sec"> headings for
 *      `Next buses` and `First &amp; last bus` (and `Nearby stops` when the
 *      page lists nearby stops), one `class="sp-to" colspan="3"` cell per
 *      `scope="row"` cell with none empty once trimmed, and exactly one
 *      `class="sp-about"` summary. Every /bus/ page carries at least one
 *      <ol>, parseable JSON-LD, a <title> containing `timing & route`
 *      (entity-decoded), exactly one <h1> whose text starts `Bus <N>:` (the
 *      route, not the wordmark), the server-rendered "at a glance" facts
 *      card, a meta description starting `Bus <N> timing & route`, and exactly
 *      one FAQPage block whose every question and answer appears verbatim in
 *      the visible <details> rows (Google requires the two to match); every
 *      /stop/ href it emits must be in the sitemap (no under-inclusion: a
 *      serviced stop must be listed). The homepage `/` (also a sitemap URL)
 *      carries exactly one <h1> whose text contains `bus timing` and
 *      `Singapore`, a <title> containing `bus timing`, exactly one FAQPage
 *      JSON-LD block whose mainEntity holds 5 questions, exactly one WebSite
 *      JSON-LD block with name `ezbus` and URL `https://ezbus.sg/`, no claim
 *      matching `/no analytics|no tracking|tracking scripts/i` outside HTML
 *      comments, and at least 20 links to /stop/ or /bus/ pages when there
 *      are 1,000 or more stops (otherwise at least Math.min(12, routes)),
 *      each of which returns 200.
 *   3. Missing pages /stop/00000, /stop/abc, /bus/ZZZ9 and /nope answer 404
 *      with no canonical link and a link back to `/`.
 *   4. /icon-192.png returns 200 with an image/png content type and
 *      /favicon.ico returns 200 with an image/* content type.
 *   5. A BFS over internal hrefs from `/` reaches every sitemap URL within
 *      depth 3 (home → /buses → /bus/N → /stop/C).
 *
 * No dependencies beyond `node:` builtins, on purpose: it has to run from a
 * clean checkout without touching package.json.
 *
 *   node dist/index.js &                       # mock mode, or the stub pair
 *   node tools/crawl-check.mjs                 # default http://localhost:8080
 *   node tools/crawl-check.mjs http://localhost:8080
 *   BASE_URL=http://localhost:8080 node tools/crawl-check.mjs
 *
 * Waits for /healthz to report stops > 0 && routes > 0 before starting (the
 * route feed loads after the port binds, and /sitemap.xml is deliberately 503
 * until both indexes are in). Exits 0 printing `crawl-check: N pages OK` plus
 * a depth histogram, or non-zero listing every failure.
 */

const BASE = (process.argv[2] ?? process.env.BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '');

/** The public origin every canonical/sitemap URL is written against. */
const CANONICAL_ORIGIN = 'https://ezbus.sg';

const READY_TIMEOUT_MS = 30_000;
const FETCH_CONCURRENCY = 10;

/** @type {string[]} */
const failures = [];
const fail = (message) => failures.push(message);

/** Canonical-origin URL → local pathname ('https://ezbus.sg/stop/1' → '/stop/1'). */
const toPath = (url) => {
  if (url === CANONICAL_ORIGIN || url === `${CANONICAL_ORIGIN}/`) return '/';
  if (!url.startsWith(`${CANONICAL_ORIGIN}/`)) return null;
  return url.slice(CANONICAL_ORIGIN.length);
};

const get = async (path) => {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, type: res.headers.get('content-type') ?? '', body: await res.text() };
};

/** Poll /healthz until both indexes have loaded. Readiness for the *crawl* is
 * stops and routes — /healthz's own `ok` also gates on the address index,
 * which the crawl does not touch. */
const waitReady = async () => {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  for (;;) {
    try {
      const res = await fetch(`${BASE}/healthz`);
      const body = await res.json();
      if (body.stops > 0 && body.routes > 0) return body;
    } catch {
      // Server not up yet; keep polling.
    }
    if (Date.now() > deadline) throw new Error(`healthz never reported stops>0 && routes>0 within ${READY_TIMEOUT_MS}ms`);
    await new Promise((r) => setTimeout(r, 250));
  }
};

/** All parseable JSON-LD payloads in the page; a parse failure records a failure. */
const jsonLdBlocks = (path, html) => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const parsed = [];
  for (const [, raw] of blocks) {
    try {
      parsed.push(JSON.parse(raw));
    } catch (err) {
      fail(`${path}: JSON-LD does not parse (${err.message})`);
    }
  }
  return { count: blocks.length, parsed };
};

/** The page's <title> text, entity-decoded for the few entities our copy uses. */
const pageTitle = (html) => {
  const m = html.match(/<title>([\s\S]*?)<\/title>/);
  return m ? decodeEntities(m[1]) : null;
};

/** The page's <meta name="description"> content, entity-decoded; null if absent. */
const metaDescription = (html) => {
  const m = html.match(/<meta\s+name="description"\s+content="([^"]*)"/);
  return m ? decodeEntities(m[1]) : null;
};

/** Minimal entity decoding — enough for title/description copy (&amp; etc.). */
const decodeEntities = (text) =>
  text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

/** The inverse of decodeEntities, matching the server's escapeHtml. */
const encodeEntities = (text) =>
  text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** Every <h1>'s text content, tags stripped and entity-decoded. Comments are
 *  dropped first so a shell comment mentioning "<h1>" is not counted. */
const headings1 = (html) =>
  [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) =>
    decodeEntities(m[1].replace(/<[^>]+>/g, '')).trim(),
  );

/** Every canonical href on the page, however formatted the tag is. */
const canonicals = (html) =>
  [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"[^>]*>/g)].map((m) => m[1]);

/** Internal page-like hrefs ('/', '/buses', '/bus/N', '/stop/C'), query/hash stripped. */
const internalLinks = (html) => {
  const seen = new Set();
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = href.split(/[?#]/)[0];
    if (path === '/' || path === '/buses' || path.startsWith('/bus/') || path.startsWith('/stop/')) {
      seen.add(path);
    }
  }
  return [...seen];
};

/** Run `worker` over `items` with bounded concurrency, preserving nothing. */
const eachLimit = async (items, limit, worker) => {
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const i = next++;
      await worker(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
};

// --- 0. Readiness ----------------------------------------------------------

const health = await waitReady();
console.log(`ready: stops=${health.stops} routes=${health.routes} (${BASE})`);

// --- 1. robots.txt → sitemap -----------------------------------------------

const robots = await get('/robots.txt');
if (robots.status !== 200) fail(`/robots.txt: expected 200, got ${robots.status}`);
const sitemapLine = robots.body.match(/^Sitemap:\s*(\S+)/m);
if (!sitemapLine) fail('/robots.txt: no Sitemap: line');
if (/^Disallow:\s*\//im.test(robots.body)) fail('/robots.txt: has a Disallow line with a path');

// The robots line names the public origin; rewrite it to the server under test.
const sitemapDeclared = sitemapLine ? sitemapLine[1] : `${CANONICAL_ORIGIN}/sitemap.xml`;
const sitemapPath = toPath(sitemapDeclared);
if (sitemapPath === null) fail(`/robots.txt: sitemap URL ${sitemapDeclared} is not on ${CANONICAL_ORIGIN}`);

const sitemap = await get(sitemapPath ?? '/sitemap.xml');
if (sitemap.status !== 200) fail(`${sitemapPath}: expected 200, got ${sitemap.status}`);

const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
// Two-sided count check without an exact stop total: every route is listed;
// stops may be fewer than healthz.stops (service-less stops are excluded)
// but never more, and never zero. Exact stop coverage is asserted by the
// under/over-inclusion link checks in step 2.
const routeLocs = locs.filter((loc) => loc.startsWith(`${CANONICAL_ORIGIN}/bus/`)).length;
const stopLocs = locs.filter((loc) => loc.startsWith(`${CANONICAL_ORIGIN}/stop/`)).length;
if (routeLocs !== health.routes) {
  fail(`sitemap: ${routeLocs} /bus/ URLs, expected exactly healthz.routes = ${health.routes}`);
}
if (stopLocs === 0) fail('sitemap: no /stop/ URLs at all');
if (stopLocs > health.stops) {
  fail(`sitemap: ${stopLocs} /stop/ URLs, more than healthz.stops = ${health.stops}`);
}

/** @type {Map<string, string>} local pathname → canonical URL, from the sitemap. */
const pages = new Map();
for (const loc of locs) {
  const path = toPath(loc);
  if (path === null) fail(`sitemap: <loc> ${loc} is not on ${CANONICAL_ORIGIN}`);
  else pages.set(path, loc === CANONICAL_ORIGIN ? `${CANONICAL_ORIGIN}/` : loc);
}

// --- 2. Every sitemap URL: 200, canonical, h1/ol, JSON-LD, titles, inclusion

// The stop shell's generic meta description, fetched once via the static path
// (express.static serves public/stop.html verbatim). Every rendered /stop/
// page must carry a description that differs from it — this tracks the copy
// at runtime instead of hardcoding the string here.
const stopShell = await get('/stop.html');
let genericStopDescription = null;
if (stopShell.status !== 200) {
  fail(`/stop.html: expected 200 (needed as the generic-description baseline), got ${stopShell.status}`);
} else {
  genericStopDescription = metaDescription(stopShell.body);
  if (genericStopDescription === null) fail('/stop.html: no meta description to use as the generic baseline');
}

/** @type {Map<string, string>} /stop/ path seen on a /bus/ page → the first /bus/ page that linked it. */
const stopLinksFromRoutes = new Map();

let fetched = 0;
await eachLimit([...pages.entries()], FETCH_CONCURRENCY, async ([path, canonicalUrl]) => {
  const page = await get(path);
  if (page.status !== 200) {
    fail(`${path}: expected 200, got ${page.status}`);
    return;
  }
  fetched += 1;

  if (!page.body.includes('<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />')) {
    fail(`${path}: no 192x192 PNG icon link`);
  }

  const tags = canonicals(page.body);
  if (tags.length !== 1) fail(`${path}: expected exactly 1 canonical tag, found ${tags.length}`);
  else if (tags[0] !== canonicalUrl) fail(`${path}: canonical is ${tags[0]}, expected ${canonicalUrl}`);

  if (path.startsWith('/stop/')) {
    const h1s = headings1(page.body);
    if (h1s.length !== 1) fail(`${path}: expected exactly 1 <h1>, found ${h1s.length}`);
    const { count } = jsonLdBlocks(path, page.body);
    if (count === 0) fail(`${path}: no JSON-LD block`);
    // No over-inclusion: a stop in the sitemap must have at least one service
    // calling there — a service-less stop belongs out of the sitemap.
    if (!page.body.includes('href="/bus/')) fail(`${path}: in sitemap but links no /bus/ page (service-less stop over-included)`);
    // Keyword title: "bus stop <5-digit code> · <name> · live timing · ezbus".
    const title = pageTitle(page.body);
    if (title === null) fail(`${path}: no <title>`);
    else if (!/^bus stop \d{5} · .+ · live timing · ezbus$/.test(title)) {
      fail(`${path}: <title> "${title}" does not match ^bus stop \\d{5} · .+ · live timing · ezbus$`);
    }
    // Per-stop description: must exist and differ from the generic shell's.
    const description = metaDescription(page.body);
    if (description === null) fail(`${path}: no meta description`);
    else if (genericStopDescription !== null && description === genericStopDescription) {
      fail(`${path}: meta description is the generic shell copy, not per-stop`);
    }
    for (const heading of ['Next buses', 'First &amp; last bus']) {
      if (!page.body.includes(`<h2 class="rt-sec">${heading}</h2>`)) fail(`${path}: no "${heading}" <h2 class="rt-sec">`);
    }
    if (page.body.includes('class="sp-nearby"') && !page.body.includes('<h2 class="rt-sec">Nearby stops</h2>')) {
      fail(`${path}: no "Nearby stops" <h2 class="rt-sec">`);
    }
    const toCells = [...page.body.matchAll(/class="sp-to" colspan="3">([\s\S]*?)<\/td>/g)];
    const rowHeaders = page.body.match(/scope="row"/g) ?? [];
    if (toCells.length !== rowHeaders.length) {
      fail(`${path}: ${toCells.length} .sp-to cells vs ${rowHeaders.length} scope="row" cells`);
    }
    for (const [, content] of toCells) {
      if (content.trim() === '') fail(`${path}: empty .sp-to cell`);
    }
    const aboutCount = (page.body.match(/class="sp-about"/g) ?? []).length;
    if (aboutCount !== 1) fail(`${path}: expected exactly 1 class="sp-about", found ${aboutCount}`);
  } else if (path.startsWith('/bus/')) {
    if (!/<ol[\s>]/.test(page.body)) fail(`${path}: no <ol>`);
    const { count, parsed } = jsonLdBlocks(path, page.body);
    if (count === 0) fail(`${path}: no JSON-LD block`);
    const serviceNo = decodeURIComponent(path.slice('/bus/'.length));
    const h1s = headings1(page.body);
    if (h1s.length !== 1) fail(`${path}: expected exactly 1 <h1>, found ${h1s.length}`);
    else if (!h1s[0].startsWith(`Bus ${serviceNo}:`)) fail(`${path}: <h1> "${h1s[0]}" does not start "Bus ${serviceNo}:"`);
    if (!page.body.includes(`Bus ${encodeEntities(serviceNo)} at a glance</h2>`)) fail(`${path}: no "at a glance" facts card`);
    const routeDescription = metaDescription(page.body);
    if (routeDescription === null || !routeDescription.startsWith(`Bus ${serviceNo} timing & route`)) {
      fail(`${path}: meta description "${routeDescription}" is not the per-service copy`);
    }
    const faqBlocks = parsed.filter((block) => block['@type'] === 'FAQPage');
    if (faqBlocks.length !== 1) fail(`${path}: expected exactly 1 FAQPage JSON-LD block, found ${faqBlocks.length}`);
    else {
      const questions = Array.isArray(faqBlocks[0].mainEntity) ? faqBlocks[0].mainEntity : [];
      if (questions.length === 0) fail(`${path}: FAQPage has no questions`);
      for (const question of questions) {
        const visible =
          `<summary>${encodeEntities(question.name)}</summary>` +
          `<p>${encodeEntities(question.acceptedAnswer?.text ?? '')}</p>`;
        if (!page.body.includes(visible)) fail(`${path}: FAQ "${question.name}" is not mirrored verbatim on the page`);
      }
    }
    const title = pageTitle(page.body);
    if (title === null) fail(`${path}: no <title>`);
    else if (!title.includes('timing & route')) fail(`${path}: <title> "${title}" does not contain "timing & route"`);
    for (const link of internalLinks(page.body)) {
      if (link.startsWith('/stop/') && !stopLinksFromRoutes.has(link)) {
        stopLinksFromRoutes.set(link, path);
      }
    }
  } else if (path === '/') {
    const h1s = headings1(page.body);
    if (h1s.length !== 1) fail(`${path}: expected exactly 1 <h1>, found ${h1s.length}`);
    else if (!h1s[0].includes('bus timing') || !h1s[0].includes('Singapore')) {
      fail(`${path}: <h1> "${h1s[0]}" does not contain "bus timing" and "Singapore"`);
    }
    const title = pageTitle(page.body);
    if (title === null) fail(`${path}: no <title>`);
    else if (!title.includes('bus timing')) fail(`${path}: <title> "${title}" does not contain "bus timing"`);
    // Exactly one FAQPage JSON-LD block, parseable, with exactly 5 questions,
    // beside exactly one WebSite block declaring the site's name.
    const { parsed } = jsonLdBlocks(path, page.body);
    const faqBlocks = parsed.filter((block) => block['@type'] === 'FAQPage');
    if (faqBlocks.length !== 1) {
      fail(`${path}: expected exactly 1 FAQPage JSON-LD block, found ${faqBlocks.length}`);
    } else {
      const mainEntity = faqBlocks[0].mainEntity;
      if (!Array.isArray(mainEntity) || mainEntity.length !== 5) {
        fail(`${path}: FAQPage mainEntity has ${Array.isArray(mainEntity) ? mainEntity.length : 'no'} questions, expected exactly 5`);
      }
    }
    const webSites = parsed.filter((block) => block['@type'] === 'WebSite');
    if (webSites.length !== 1) {
      fail(`${path}: expected exactly 1 WebSite JSON-LD block, found ${webSites.length}`);
    } else if (webSites[0].name !== 'ezbus' || webSites[0].url !== 'https://ezbus.sg/') {
      fail(`${path}: WebSite JSON-LD has name "${webSites[0].name}" and url "${webSites[0].url}"`);
    }
    const withoutComments = page.body.replace(/<!--[\s\S]*?-->/g, '');
    if (/no analytics|no tracking|tracking scripts/i.test(withoutComments)) {
      fail(`${path}: claims no analytics or no tracking`);
    }
    const homeLinks = internalLinks(page.body).filter(
      (link) => link.startsWith('/stop/') || link.startsWith('/bus/'),
    );
    const minimumLinks = health.stops >= 1000 ? 20 : Math.min(12, health.routes);
    if (homeLinks.length < minimumLinks) {
      fail(`${path}: ${homeLinks.length} /stop/ or /bus/ links, expected at least ${minimumLinks}`);
    }
    for (const link of homeLinks) {
      const linked = await get(link);
      if (linked.status !== 200) fail(`${path}: link ${link} returned ${linked.status}`);
    }
  }
});

// No under-inclusion: every stop some route page links to has a service (that
// route), so it must be advertised in the sitemap.
for (const [stopPath, viaRoute] of stopLinksFromRoutes) {
  if (!pages.has(stopPath)) fail(`${stopPath}: linked from ${viaRoute} but missing from sitemap (serviced stop under-included)`);
}

// --- 3. Missing pages: 404, no canonical, link back to / -------------------

for (const path of ['/stop/00000', '/stop/abc', '/bus/ZZZ9', '/nope']) {
  const page = await get(path);
  if (page.status !== 404) fail(`${path}: expected 404, got ${page.status}`);
  const tags = canonicals(page.body);
  if (tags.length !== 0) fail(`${path}: missing page has canonical ${tags[0]}`);
  if (!internalLinks(page.body).includes('/')) fail(`${path}: missing page has no link to /`);
}

// --- 4. Icons ---------------------------------------------------------------

const icon192 = await get('/icon-192.png');
if (icon192.status !== 200) fail(`/icon-192.png: expected 200, got ${icon192.status}`);
else if (!icon192.type.startsWith('image/png')) {
  fail(`/icon-192.png: content type "${icon192.type}" does not start image/png`);
}
const favicon = await get('/favicon.ico');
if (favicon.status !== 200) fail(`/favicon.ico: expected 200, got ${favicon.status}`);
else if (!favicon.type.startsWith('image/')) {
  fail(`/favicon.ico: content type "${favicon.type}" does not start image/`);
}

// --- 5. BFS from / — every sitemap URL within depth 3 ----------------------

/** @type {Map<string, number>} pathname → depth first reached. */
const reached = new Map([['/', 0]]);
let frontier = ['/'];
for (let depth = 0; depth < 3 && frontier.length > 0; depth += 1) {
  /** @type {string[]} */
  const nextFrontier = [];
  await eachLimit(frontier, FETCH_CONCURRENCY, async (path) => {
    const page = await get(path);
    if (page.status !== 200) {
      fail(`BFS ${path} (depth ${depth}): expected 200, got ${page.status}`);
      return;
    }
    for (const link of internalLinks(page.body)) {
      if (!reached.has(link)) {
        reached.set(link, depth + 1);
        nextFrontier.push(link);
      }
    }
  });
  frontier = nextFrontier;
}

const histogram = new Map();
for (const path of pages.keys()) {
  const depth = reached.get(path);
  if (depth === undefined) fail(`unreachable within depth 3 of /: ${path}`);
  else histogram.set(depth, (histogram.get(depth) ?? 0) + 1);
}

// --- Report -----------------------------------------------------------------

if (failures.length > 0) {
  console.error(`crawl-check: ${failures.length} failure(s)`);
  for (const message of failures) console.error(`  FAIL ${message}`);
  process.exit(1);
}

console.log(`crawl-check: ${fetched} pages OK`);
for (const depth of [...histogram.keys()].sort()) {
  console.log(`  depth ${depth}: ${histogram.get(depth)} page(s)`);
}
