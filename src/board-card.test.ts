import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Invariant tests for the board card's arrival rows — the shared cells, the
 * old-times notice, the scheduled key and the empty-stop sentence. `app.js`
 * needs a DOM so it is never imported; these are source-level assertions in
 * the manner of [pin-fold.test.ts](./pin-fold.test.ts).
 *
 * The computed URLs are the same bargain the other source-level suites
 * document: a literal `'../public/app.js'` trips TS6059 under `rootDir: "src"`,
 * while a URL built at runtime is never resolved by tsc.
 */
const appSource = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const htmlSource = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

/** One function's source, by name, so an assertion can be scoped to it. */
function fn(name: string): string {
  const from = appSource.indexOf(`function ${name}(`);
  assert.notEqual(from, -1, `${name}() must exist in app.js`);
  const end = appSource.indexOf('\n}\n', from);
  assert.notEqual(end, -1, `${name}() must be a top-level function`);
  return appSource.slice(from, end);
}

describe('board card rows', () => {
  it('draws rows from the shared cells', () => {
    assert.match(
      appSource,
      /import\s*\{[^}]*\betaCells\b[^}]*\}\s*from '\.\/arrival-cells\.js'/,
      'etaCells must be imported from arrival-cells.js',
    );
    assert.match(
      appSource,
      /import\s*\{[^}]*\bserviceTo\b[^}]*\}\s*from '\.\/arrival-cells\.js'/,
      'serviceTo must be imported from arrival-cells.js',
    );
    assert.match(
      fn('renderServices'),
      /etaCells\([^)]*walkFor\(/,
      'rows must draw etaCells with the walk from walkFor',
    );
    assert.ok(
      !appSource.includes('function renderEta('),
      'app.js must not keep its own renderEta beside the shared cells',
    );
  });

  it('dates every stop\'s times', () => {
    assert.match(fn('loadBoard'), /asOfFrom\(/, 'a loaded board must date its stops');
    assert.match(fn('refreshArrivals'), /asOfFrom\(/, 'a refresh must re-date the stops it copies');
  });

  it('puts the notice above the rows', () => {
    const body = fn('renderServices');
    const notice = body.indexOf('timesOld(');
    const head = body.indexOf('services-head');
    assert.notEqual(notice, -1, 'renderServices must draw the old-times notice');
    assert.notEqual(head, -1, 'renderServices must still draw the column heading');
    assert.ok(notice < head, 'the old-times line must sit above the rows');
  });

  it('marks old times only where the page refreshes them', () => {
    const body = fn('renderServices');
    const visibleCheck = body.indexOf('visible.has(stop.code)');
    const notice = body.indexOf('timesOld(');
    assert.notEqual(visibleCheck, -1, 'renderServices must check whether the stop is visible');
    assert.notEqual(notice, -1, 'renderServices must draw the old-times notice');
    assert.ok(
      visibleCheck < notice,
      'the old-times notice must come after the visibility check',
    );
  });

  it('asks again when the connection returns', () => {
    const from = appSource.indexOf("addEventListener('online'");
    assert.notEqual(from, -1, 'app.js must listen for the online event');
    const line = appSource.slice(from, appSource.indexOf('\n', from));
    assert.match(line, /refreshArrivals\b/, 'coming back online must refresh arrivals');
  });

  it('explains the asterisk above the board', () => {
    const key = htmlSource.indexOf('id="sched-key"');
    const board = htmlSource.indexOf('id="board"');
    assert.notEqual(key, -1, 'index.html must carry #sched-key');
    assert.notEqual(board, -1, 'index.html must carry #board');
    assert.ok(key < board, '#sched-key must sit above the board');
  });

  it('names the first bus at an empty stop', () => {
    assert.match(
      fn('renderServices'),
      /noBusesMessage\(/,
      'an empty stop must name its first bus through noBusesMessage',
    );
    assert.ok(
      !appSource.includes('No buses at this hour'),
      'app.js must not hand-write the empty-stop sentence',
    );
  });
});
