import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Unit tests for [public/arrival-cells.js](../public/arrival-cells.js) — the
 * arrival row's shared markup. The specifier is computed on purpose, the same
 * bargain `origin.test.ts` documents: tsc never resolves the module under
 * `rootDir: "src"`, so the public JavaScript types as `any` and the build stays
 * clean.
 */
const cellsUrl = new URL('../public/arrival-cells.js', import.meta.url);
const cells = await import(cellsUrl.href);

describe('arrival-cells.js module contract', () => {
  it('has no DOM, storage, network or clock access', () => {
    const source = readFileSync(cellsUrl, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');

    for (const forbidden of ['Date.now', 'document', 'localStorage', 'fetch(']) {
      assert.equal(source.includes(forbidden), false, `arrival-cells.js must not use ${forbidden}`);
    }
  });
});

const NOW = 1_700_000_000_000;
const at = (offsetS: number) => new Date(NOW + offsetS * 1000).toISOString();
const LEAD = {
  estimatedArrival: at(270),
  monitored: true,
  load: 'SEA',
};

describe('etaCell', () => {
  it('draws a cell as the board does', () => {
    assert.equal(
      cells.etaCell(LEAD, 0, NOW),
      '<div class="eta eta-lead"><span class="eta-value">4<span class="eta-unit">min</span></span><span class="eta-load load-sea" title="Seats available">Seats</span></div>',
    );
  });

  it('marks a bus that leaves before the walk is over', () => {
    const tooSoon = cells.etaCell(LEAD, 0, NOW, 6);
    assert.ok(tooSoon.includes('class="eta eta-lead too-soon"'), tooSoon);
    assert.ok(tooSoon.includes('<span class="eta-load">Likely miss</span>'), tooSoon);
    assert.equal(tooSoon.includes('load-sea'), false, tooSoon);
    assert.equal(cells.etaCell(LEAD, 0, NOW, 4), cells.etaCell(LEAD, 0, NOW));
  });
});

describe('etaCells', () => {
  it('moves the next bus up when the first has gone', () => {
    const overdue = { estimatedArrival: at(-180), monitored: true, load: 'LSD' };
    const next = { estimatedArrival: at(120), monitored: true, load: 'SDA' };
    const later = { estimatedArrival: at(300), monitored: true };
    const html = cells.etaCells([overdue, next, later], NOW);
    assert.equal((html.match(/<div class="/g) ?? []).length, 3);
    assert.ok(
      html.startsWith(
        '<div class="eta eta-lead"><span class="eta-value">2<span class="eta-unit">min</span></span><span class="eta-load load-sda" title="Standing room available">Standing</span></div>',
      ),
      html,
    );
    assert.equal((cells.etaCells([next], NOW).match(/<div class="/g) ?? []).length, 3);
  });
});

describe('serviceTo', () => {
  it('escapes the destination', () => {
    assert.equal(cells.serviceTo('to <b>'), '<span class="service-to">to &lt;b&gt;</span>');
    assert.equal(cells.serviceTo(null), '');
  });
});

describe('timesOld', () => {
  it('draws the old-times line with the clock icon', () => {
    assert.equal(
      cells.timesOld('Times are 3 min old. Trying again.'),
      '<p class="times-old"><span class="ic ic-clock" aria-hidden="true"></span> Times are 3 min old. Trying again.</p>',
    );
    assert.equal(cells.timesOld(''), '');
  });
});
