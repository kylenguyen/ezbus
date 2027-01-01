import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Source-level invariants for the top back link. The rule itself is pure and
 * unit tested in [origin.test.ts](./origin.test.ts); what is left here is the
 * static shells and the glue that `stop.js` and `route.js` cannot import.
 */
const pages = [
  '../public/stop.html',
  '../public/route.html',
  '../public/buses.html',
  '../public/stop.js',
  '../public/route.js',
];

describe('back link across the pages', () => {
  it('no page still says Back to board', () => {
    for (const page of pages) {
      const source = readFileSync(new URL(page, import.meta.url), 'utf8');
      assert.equal(source.includes('Back to board'), false, `${page} still says Back to board`);
    }
  });

  it('goes back through the browser\'s history', () => {
    for (const page of ['../public/stop.js', '../public/route.js']) {
      const source = readFileSync(new URL(page, import.meta.url), 'utf8');
      const guard = source.indexOf('history.length > 1');
      const back = source.indexOf('history.back()');
      assert.notEqual(guard, -1, `${page} must check history.length > 1`);
      assert.notEqual(back, -1, `${page} must call history.back()`);
      assert.ok(back > guard, `${page} must call history.back() after the history.length check`);
    }
  });
});
