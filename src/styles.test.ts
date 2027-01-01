import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Source-level contracts for the stylesheet's type scale, link colour, input
 * outlines and the wide board grid. `public/app.js` needs a DOM so it is never
 * imported here; the packed-grid test reads it as text in the manner of
 * [pin-fold.test.ts](./pin-fold.test.ts).
 */
const cssSource = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const cssWithoutComments = cssSource.replace(/\/\*[\s\S]*?\*\//g, '');

const firstRoot = /:root\s*\{([^}]*)\}/.exec(cssWithoutComments)?.[1] ?? '';
const darkRoot =
  /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(cssWithoutComments)?.[1] ??
  '';

function ruleBody(source: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|\\n)[ \\t]*${escaped}[ \\t]*\\{([^}]*)\\}`).exec(source);
  assert.ok(match, `the ${selector} rule must exist`);
  return match[1] ?? '';
}

describe('type scale, links and layout', () => {
  it('every text size is one of the six tokens', () => {
    const sizes = [...cssWithoutComments.matchAll(/font-size\s*:\s*([^;]+);/g)];
    assert.ok(sizes.length > 0, 'the stylesheet must set font sizes');
    for (const match of sizes) {
      const value = (match[1] ?? '').trim();
      assert.match(
        value,
        /^var\(--t-[1-6]\)$/,
        `font-size ${value} is outside the six-token scale`,
      );
    }

    const expected: Record<string, string> = {
      '--t-1': '0.7rem',
      '--t-2': '0.8rem',
      '--t-3': '1rem',
      '--t-4': '1.2rem',
      '--t-5': '1.65rem',
      '--t-6': '2.1rem',
    };
    for (const [token, value] of Object.entries(expected)) {
      assert.match(
        firstRoot,
        new RegExp(`${token}\\s*:\\s*${value.replace('.', '\\.')}\\s*;`),
        `${token} must be ${value} in the first :root`,
      );
    }
  });

  it("links take the palette's colour", () => {
    const body = ruleBody(cssWithoutComments, 'a');
    assert.match(body, /(^|;)\s*color\s*:\s*var\(--accent\)\s*;/, 'a bare a rule must use --accent');
  });

  it('input outlines use the muted text colour', () => {
    for (const selector of ["input[type='search']", '.sp-code-entry input']) {
      const body = ruleBody(cssWithoutComments, selector);
      assert.ok(
        body.includes('border: 1px solid var(--muted);'),
        `${selector} must carry a 1px solid var(--muted) border`,
      );
    }
  });

  it('colours have not moved', () => {
    const light: Record<string, string> = {
      '--accent': '#0a6a72',
      '--bg': '#e7ebe7',
      '--surface': '#ffffff',
      '--border': '#c4d0c8',
      '--muted': '#54625b',
      '--seats': '#0d6c37',
      '--standing': '#8a5300',
      '--limited': '#b3211b',
    };
    const dark: Record<string, string> = {
      '--accent': '#47cbdb',
      '--bg': '#121715',
      '--surface': '#1b2220',
      '--border': '#2e3835',
      '--muted': '#93a29a',
      '--seats': '#45cf8b',
      '--standing': '#e2a53a',
      '--limited': '#ff7a72',
    };
    for (const [token, value] of Object.entries(light)) {
      assert.match(firstRoot, new RegExp(`${token}\\s*:\\s*${value}\\s*;`), `${token} light`);
    }
    for (const [token, value] of Object.entries(dark)) {
      assert.match(darkRoot, new RegExp(`${token}\\s*:\\s*${value}\\s*;`), `${token} dark`);
    }
  });

  it('cards on wide screens are packed', () => {
    const wideFrom = cssSource.indexOf('@media (min-width: 40rem)');
    assert.notEqual(wideFrom, -1, 'the 40rem block must exist');
    const wideTo = cssSource.indexOf('/* --- route page', wideFrom);
    assert.notEqual(wideTo, -1, 'the 40rem block must end before the route page section');
    const wide = cssSource.slice(wideFrom, wideTo);
    assert.match(wide, /\.board\s*\{[^}]*grid-auto-rows:\s*8px;/, 'the wide board uses 8px tracks');

    assert.notEqual(
      appSource.indexOf('function packCards('),
      -1,
      'packCards() must exist in app.js',
    );
    const renderFrom = appSource.indexOf('function render(');
    assert.notEqual(renderFrom, -1, 'render() must exist in app.js');
    const render = appSource.slice(renderFrom, appSource.indexOf('\n}\n', renderFrom));
    assert.match(render, /packCards\(\)/, 'render() must call packCards()');
  });
});
