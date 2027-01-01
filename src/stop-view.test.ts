import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Source-level checks for the stop page's client glue and shell. `stop.js` reads
 * the DOM at module scope, so it is never imported here; the pure rules it calls
 * are covered by stop-logic.test.ts and arrival-cells.test.ts.
 */
const stopSource = readFileSync(new URL('../public/stop.js', import.meta.url), 'utf8');
const stopHtml = readFileSync(new URL('../public/stop.html', import.meta.url), 'utf8');

function fn(name: string): string {
  const from = stopSource.indexOf(`function ${name}(`);
  assert.notEqual(from, -1, `${name}() must exist in stop.js`);
  const end = stopSource.indexOf('\n}\n', from);
  assert.notEqual(end, -1, `${name}() must be a top-level function`);
  return stopSource.slice(from, end);
}

const withoutComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

describe('stop page view', () => {
  it('the client draws the same icons', () => {
    for (const source of [stopSource, stopHtml]) {
      const stripped = withoutComments(source);
      for (const symbol of ['★', '☆', '⇄']) {
        assert.ok(!stripped.includes(symbol), `found ${symbol} outside a comment`);
      }
    }
    assert.ok(fn('renderPlate').includes('ic-swap'));
  });

  it('draws rows from the shared cells', () => {
    assert.match(
      stopSource,
      /import\s*\{[^}]*\betaCells\b[^}]*\}\s*from '\.\/arrival-cells\.js'/,
      'stop.js must import etaCells from arrival-cells.js',
    );
    assert.ok(!stopSource.includes('function etaCell('), 'stop.js must not define its own etaCell');
  });

  it('says where a pinned stop went', () => {
    assert.ok(
      stopSource.includes('Pinned. This stop is now at the top of your <a href="/">ezbus home page</a>.'),
    );
    const tag = /<p[^>]*\bid="sp-pin-note"[^>]*>/.exec(stopHtml)?.[0];
    assert.ok(tag, 'stop.html must carry the pin note');
    assert.match(tag, /\brole="status"/);
  });

  it('answers a wrong code in plain words', () => {
    assert.ok(stopSource.includes('A stop code has 5 digits, for example 52021.'));
    assert.ok(stopSource.includes('novalidate'));
    assert.ok(!stopSource.includes('pattern='));
  });

  it('explains a holiday', () => {
    assert.ok(fn('renderSched').includes('holidayLine('));
  });

  it('keeps the rows when nothing is running', () => {
    assert.ok(fn('arrivalsBody').includes('noBusesMessage('));
    assert.ok(!stopSource.includes('No buses at this hour'));
  });
});
