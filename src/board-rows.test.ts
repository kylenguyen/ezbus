import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Invariant tests for the board's tap targets and folded service lists.
 * `app.js` needs a DOM so it is never imported; these source-level assertions
 * follow [pin-fold.test.ts](./pin-fold.test.ts) and guard the two contracts
 * that a plausible tidy-up would silently delete.
 *
 * The computed URLs are the same bargain the other source-level suites
 * document: a literal `'../public/app.js'` trips TS6059 under `rootDir: "src"`,
 * while a URL built at runtime is never resolved by tsc.
 */
const appSource = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

describe('board rows — whole-row targets', () => {
  it('the whole row opens the bus', () => {
    for (const selector of [
      '.service > .service-id > a.service-no::after',
      '.sp-sched-row > .service-id > a.service-no::after',
      '#board a.card-link::after',
    ]) {
      assert.ok(cssSource.includes(selector), `${selector} must be an overlay target`);
    }

    const from = cssSource.indexOf('.service > .service-id > a.service-no::after');
    const overlay = cssSource.slice(from, cssSource.indexOf('}', from));
    assert.match(overlay, /content: '';/, 'the overlay must be generated content');
    assert.match(overlay, /inset: 0;/, 'the overlay must cover the whole row');
    assert.match(overlay, /z-index: 1;/, 'the overlay must sit above the scheduled ETA');

    const pinStart = cssSource.indexOf('#board .card-head .pin {');
    assert.notEqual(pinStart, -1, '#board .card-head .pin must exist');
    const pin = cssSource.slice(pinStart, cssSource.indexOf('}', pinStart));
    assert.match(pin, /z-index: 2;/, 'the pin must sit above the card-link overlay');
  });

  it('the fold button keeps its focus', () => {
    const from = appSource.indexOf("el.board.addEventListener('click'");
    assert.notEqual(from, -1, 'the board click delegation must exist');
    const handler = appSource.slice(from, appSource.indexOf('\n});\n', from));

    assert.match(handler, /\[data-more\]/, 'the delegation must handle the fold button');
    assert.match(
      handler,
      /data-more="\$\{CSS\.escape\(code\)\}"/,
      'focus must go back to the redrawn button for the same code',
    );
    assert.match(handler, /\.focus\(/, 'the redrawn fold button must keep focus');
  });

  it('opening a long stop does not scroll past its buses', () => {
    const from = appSource.indexOf("el.board.addEventListener('click'");
    assert.notEqual(from, -1, 'the board click delegation must exist');
    const handler = appSource.slice(from, appSource.indexOf('\n});\n', from));

    assert.match(
      handler,
      /\[data-more\][\s\S]*\.focus\(\{ preventScroll: true \}\)/,
      'the opened card must focus its redrawn button without scrolling past the new rows',
    );
  });
});
