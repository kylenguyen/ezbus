import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * The icon set is drawn once in the stylesheet and used by name in markup and
 * glue. A missing mask rule or a leftover emoji fails as a healthy page, so
 * these source-level assertions pin the contract the browser cannot report.
 */

const htmlSource = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const busesSource = readFileSync(new URL('../src/buses-page.ts', import.meta.url), 'utf8');

const withoutComments = (source: string): string =>
  source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

describe('icons', () => {
  it('the board and its page carry no emoji or font symbols', () => {
    const symbols = ['📍', '🔎', '🚍', '★', '☆', '↻', '⟲', '⇄', '↩'];
    for (const source of [htmlSource, appSource]) {
      const stripped = withoutComments(source);
      for (const symbol of symbols) {
        assert.ok(!stripped.includes(symbol), `found ${symbol} outside a comment`);
      }
    }
  });

  it('every icon used is drawn', () => {
    const used = new Set<string>();
    for (const match of [htmlSource, appSource, busesSource].join('\n').matchAll(/\bic-([a-z0-9-]+)/g)) {
      if (match[1]) used.add(match[1]);
    }
    assert.ok(used.size > 0, 'expected at least one icon name in the markup or glue');
    for (const name of used) {
      assert.match(cssSource, new RegExp(`\\.ic-${name}\\b`), `missing .ic-${name} rule`);
    }
  });

  it('every icon sets both mask properties', () => {
    const rule = /\.ic \{([^}]*)\}/.exec(cssSource);
    assert.ok(rule, 'the .ic rule must exist');
    const body = rule[1] ?? '';
    assert.ok(body.includes('-webkit-mask:'), 'the .ic rule sets -webkit-mask');
    assert.match(body, /(^|[\s;])mask:/, 'the .ic rule sets mask');
  });

  it('the third time is hidden by position on narrow phones', () => {
    assert.ok(cssSource.includes('.service > .eta:nth-child(4)'));
    assert.ok(!cssSource.includes('.service > .eta:last-child'));
  });
});
