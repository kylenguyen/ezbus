import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Source-level checks for the route page's client glue. `route.js` reads the
 * DOM at module scope, so it is never imported here; the pure rules it calls
 * are covered by route-logic.test.ts.
 */
const routeSource = readFileSync(new URL('../public/route.js', import.meta.url), 'utf8');
const stylesSource = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

function fn(name: string): string {
  const from = routeSource.indexOf(`function ${name}(`);
  assert.notEqual(from, -1, `${name}() must exist in route.js`);
  const end = routeSource.indexOf('\n}\n', from);
  assert.notEqual(end, -1, `${name}() must be a top-level function`);
  return routeSource.slice(from, end);
}

const withoutComments = (source: string): string =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

describe('route page view', () => {
  it('calls the stop after a switch where you board', () => {
    const code = withoutComments(routeSource);
    assert.ok(code.includes('You board at '));
    assert.ok(!/\bReturn stop\b/.test(code));
    assert.ok(!/\breturn stop\b/.test(code));
  });

  it('folds the picker list but searches every stop', () => {
    const list = withoutComments(fn('renderPickerList'));
    assert.ok(list.includes('pickerPlan(stops, currentIdx, pickerExpanded)'));
    assert.ok(list.includes('searchStops(stops, query)'));
    assert.ok(list.includes('pickRows = stops;'), 'data-pick is the stop’s own index');
  });

  it('starts the picker folded for Change and for the other direction', () => {
    assert.ok(fn('enterChange').includes('pickerExpanded = new Map()'));
    assert.ok(fn('onDirTap').includes('if (idx !== dirIndex) pickerExpanded = new Map()'));
  });

  it('keeps focus on the direction buttons', () => {
    const head = fn('renderHead');
    assert.ok(head.includes('document.activeElement'));
    assert.ok(head.includes('preventScroll: true'));
  });

  it('measures the walk from a saved fix alone', () => {
    assert.ok(
      fn('userDistanceM').includes("?? { mode: 'gps' }"),
      'a fix with no origin record must count as the rider’s position',
    );
  });

  it('holds the live part to the bottom of the screen', () => {
    assert.ok(
      stylesSource.includes(
        '#rt-body { min-height: calc(100vh - 9rem); min-height: calc(100svh - 9rem); }',
      ),
    );
    assert.ok(!stylesSource.includes('#rt-body > .sk-spine'));
  });

  it('lets go of the space when the page ends in a message', () => {
    assert.ok(fn('renderMissing').includes("classList.add('rt-ended')"));
    assert.ok(fn('renderFailed').includes("classList.add('rt-ended')"));
    const all = fn('renderAll');
    const removeAt = all.indexOf("classList.remove('rt-ended')");
    assert.notEqual(removeAt, -1);
    assert.ok(removeAt < all.indexOf('renderHead()'));
  });
});
