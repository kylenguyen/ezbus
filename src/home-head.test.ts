import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

/**
 * Source-level contracts for the homepage head: one visible heading saying what
 * the page is, the tagline's second half matching what the script writes, and a
 * single WebSite block declaring the site's name.
 *
 * The computed URL is the same bargain [origin.test.ts](./origin.test.ts)
 * documents: a literal `'../public/origin.js'` trips TS6059 under `rootDir: "src"`,
 * while a URL built at runtime is never resolved by tsc.
 */
const originUrl = new URL('../public/origin.js', import.meta.url);
const origin = await import(originUrl.href);
const htmlSource = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const htmlWithoutComments = htmlSource.replace(/<!--[\s\S]*?-->/g, '');

describe('homepage head', () => {
  it('the homepage has one heading, in words a visitor can see', () => {
    const headings = [...htmlWithoutComments.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1>/g)];
    assert.equal(headings.length, 1, 'the homepage must have exactly one h1');
    const attributes = headings[0]?.[1] ?? '';
    const text = (headings[0]?.[2] ?? '')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    assert.equal(text, 'Singapore bus timing');
    assert.equal(/\bvisually-hidden\b/.test(attributes), false);
  });

  it('the line under the wordmark matches the script', () => {
    const tagline = /<span\b[^>]*\bid=["']tagline["'][^>]*>([\s\S]*?)<\/span>/.exec(
      htmlWithoutComments,
    );
    assert.ok(tagline, 'the homepage must carry #tagline');
    const text = (tagline[1] ?? '').replace(/<[^>]*>/g, '').trim();
    assert.equal(text, origin.taglineFor({ mode: 'gps' }));
  });

  it('declares the site name once', () => {
    const blocks = [
      ...htmlWithoutComments.matchAll(
        /<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
      ),
    ].map((match) => JSON.parse(match[1] ?? '') as Record<string, unknown>);
    const websites = blocks.filter((block) => block['@type'] === 'WebSite');
    assert.equal(websites.length, 1, 'exactly one JSON-LD block must be WebSite');
    assert.equal(websites[0]?.name, 'ezbus');
    assert.equal(websites[0]?.url, 'https://ezbus.sg/');
  });
});
