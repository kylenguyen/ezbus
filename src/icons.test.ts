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

describe('favicon and icon links', () => {
  const pngTag = '<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />';

  it('every page links the PNG icon before the drawn one', () => {
    const pages = ['index.html', 'stop.html', 'route.html', 'buses.html'];
    for (const name of pages) {
      const page = readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
      assert.equal(page.split(pngTag).length - 1, 1, `${name} has one PNG icon tag`);
      const svgAt = page.indexOf('href="data:image/svg+xml,');
      assert.ok(svgAt >= 0, `${name} links the drawn SVG icon`);
      assert.ok(page.indexOf(pngTag) < svgAt, `${name} puts the PNG icon before the SVG`);

      const start = page.lastIndexOf('<link', svgAt);
      const end = page.indexOf('"', page.indexOf('</svg>', svgAt));
      const svgTag = page.slice(start, end + 1);
      assert.ok(svgTag.includes('type="image/svg+xml"'), `${name} SVG tag carries its type`);
      assert.ok(svgTag.includes('sizes="any"'), `${name} SVG tag carries sizes="any"`);
    }
  });

  it('the PNG icon is a 192 pixel square', () => {
    const png = readFileSync(new URL('../public/icon-192.png', import.meta.url));
    assert.equal(png.readUInt32BE(16), 192);
    assert.equal(png.readUInt32BE(20), 192);
  });

  it('favicon.ico holds three PNG sizes', () => {
    const ico = readFileSync(new URL('../public/favicon.ico', import.meta.url));
    assert.equal(ico.subarray(0, 6).toString('hex'), '000001000300');
    assert.equal(ico.readUInt16LE(4), 3);
    const sizes = [16, 32, 48];
    sizes.forEach((size, i) => {
      const at = 6 + 16 * i;
      assert.equal(ico.readUInt8(at), size);
      assert.equal(ico.readUInt8(at + 1), size);
      const offset = ico.readUInt32LE(at + 12);
      assert.equal(ico.subarray(offset, offset + 4).toString('hex'), '89504e47');
    });
  });
});
