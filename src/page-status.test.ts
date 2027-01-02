import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { pageStatus } from './page-status.js';

describe('pageStatus', () => {
  it('is missing when the address has the wrong form', () => {
    assert.equal(pageStatus({ valid: false, loaded: true, found: true }), 404);
    assert.equal(pageStatus({ valid: false, loaded: false, found: false }), 404);
  });

  it('asks to come back while a list is empty', () => {
    assert.equal(pageStatus({ valid: true, loaded: false, found: true }), 503);
    assert.equal(pageStatus({ valid: true, loaded: false, found: false }), 503);
  });

  it('is found or missing once the lists are in', () => {
    assert.equal(pageStatus({ valid: true, loaded: true, found: true }), 200);
    assert.equal(pageStatus({ valid: true, loaded: true, found: false }), 404);
  });
});

describe('missing page shells', () => {
  it('no shell names the homepage as its canonical page', () => {
    const shells = ['../public/stop.html', '../public/route.html', '../public/404.html'];
    for (const shell of shells) {
      const source = readFileSync(new URL(shell, import.meta.url), 'utf8');
      assert.ok(!source.includes('rel="canonical"'), `${shell} must not carry a canonical link`);
    }
    const missing = readFileSync(new URL('../public/404.html', import.meta.url), 'utf8');
    assert.ok(missing.includes('noindex'));
    assert.ok(missing.includes('href="/"'));
    assert.ok(missing.includes('href="/buses"'));
  });
});
