import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Invariant tests for how the home page starts when there are pins and no
 * location, and how a fix replaces a pins-only board. `app.js` needs a DOM, so
 * it is read as text in the manner of [pin-fold.test.ts](./pin-fold.test.ts):
 * these assertions stand for behaviour a plausible tidy-up would silently
 * delete and no `curl` would notice.
 *
 * The computed URL is the same bargain the other source-level suites document:
 * a literal `'../public/app.js'` trips TS6059 under `rootDir: "src"`, while a
 * URL built at runtime is never resolved by tsc.
 */
const appSource = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

/** One function's source, by name, so an assertion can be scoped to it. */
function fn(name: string): string {
  const from = appSource.indexOf(`function ${name}(`);
  assert.notEqual(from, -1, `${name}() must exist in app.js`);
  // Top-level functions only: the next line that starts in column zero with `}`
  // closes it, which is what the file's formatting guarantees.
  const end = appSource.indexOf('\n}\n', from);
  assert.notEqual(end, -1, `${name}() must be a top-level function`);
  return appSource.slice(from, end);
}

describe('board start', () => {
  // A pins-only start asks for nothing: no permission prompt before the rider
  // has chosen to use location. The pins branch loads the board with the pins
  // alone and returns before the gps journey's locate() can run.
  it('asks for no location on a pins start', () => {
    const boot = fn('boot');
    const pinsAt = boot.indexOf("decision.journey === 'pins'");
    assert.notEqual(pinsAt, -1, 'boot must handle the pins journey');
    const locateAt = boot.indexOf('locate()', pinsAt);
    assert.notEqual(locateAt, -1, 'boot must still reach locate() for the gps journey');
    const branch = boot.slice(pinsAt, locateAt);
    assert.match(branch, /loadPinnedOnly\(/, 'the pins journey must load the pins on their own');
    assert.match(branch, /return;/, 'the pins journey must return before locate()');
  });

  // iOS Safari spends the click's transient activation on the first await, so
  // getCurrentPosition after that point silently never prompts. The first await
  // in startWithLocation must be getPosition() itself.
  it('reaches the location request before any await', () => {
    const start = fn('startWithLocation')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');
    const firstAwait = start.indexOf('await');
    assert.notEqual(firstAwait, -1, 'startWithLocation must await a position');
    const lineStart = start.lastIndexOf('\n', firstAwait) + 1;
    const lineEnd = start.indexOf('\n', firstAwait);
    const line = start.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
    assert.match(line, /getPosition\(\)/, 'the first await must be on the getPosition() line');
  });

  // A pins-only board is not located. Once the fix arrives, the condition after
  // getPosition() has to reload when the board on screen is not located, even
  // if the rider has not moved and the pins filled the board.
  it('reloads once a fix replaces a pins-only board', () => {
    const locate = fn('locate');
    const getPositionAt = locate.indexOf('getPosition()');
    assert.notEqual(getPositionAt, -1, 'locate() must ask for a position');
    const afterFix = locate.slice(getPositionAt);
    assert.match(
      afterFix,
      /if \([^)]*!located[^)]*\)\s*await loadBoard\(/,
      'a fix must reload the board when the board on screen is not located',
    );
  });
});
