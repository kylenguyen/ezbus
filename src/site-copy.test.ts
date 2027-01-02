import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { it } from 'node:test';

/**
 * Site-wide copy that must stay true of every page: no page may claim to have
 * no analytics or no tracking, because Cloudflare adds its own script outside
 * this repository, and the homepage FAQ must match its FAQPage structured data
 * word for word.
 */

interface FaqEntry {
  name: string;
  acceptedAnswer: { text: string };
}

interface FaqPage {
  '@type': string;
  mainEntity: FaqEntry[];
}

const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

const faqPage = (): FaqPage => {
  const blocks: unknown[] = [...indexHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1] ?? ''));
  const found = blocks.find(
    (block): block is FaqPage =>
      typeof block === 'object' &&
      block !== null &&
      (block as Record<string, unknown>)['@type'] === 'FAQPage',
  );
  assert.ok(found, 'homepage must carry a FAQPage JSON-LD block');
  return found;
};

const visibleAnswer = (question: string): string => {
  const marker = `<summary>${question}</summary>`;
  const start = indexHtml.indexOf(marker);
  assert.notEqual(start, -1, `missing <summary> for ${question}`);
  const after = indexHtml.slice(start + marker.length);
  const match = /^\s*<p>([\s\S]*?)<\/p>/.exec(after);
  assert.ok(match?.[1] !== undefined, `missing <p> after ${question}`);
  return match[1];
};

const PRIVACY_QUESTION = 'Do you track my location or store my data?';

it('no page claims to have no analytics or tracking', () => {
  const claim = /no analytics|no tracking|no-tracking|tracking scripts/i;
  for (const name of ['index.html', 'stop.html', 'route.html', 'buses.html']) {
    const source = readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8');
    const stripped = source.replace(/<!--[\s\S]*?-->/g, '');
    assert.doesNotMatch(stripped, claim, `${name} claims to have no analytics or no tracking`);
  }
});

it('says what Cloudflare measures, in the same words twice', () => {
  const entry = faqPage().mainEntity.find((item) => item.name === PRIVACY_QUESTION);
  assert.ok(entry, `FAQPage has no entry for "${PRIVACY_QUESTION}"`);
  const visible = visibleAnswer(PRIVACY_QUESTION);
  assert.ok(visible.includes('Cloudflare, which delivers this site, measures visits and page speed.'));
  assert.equal(visible, entry.acceptedAnswer.text);
});

it('every homepage question matches its structured data', () => {
  const entries = faqPage().mainEntity;
  assert.equal(entries.length, 5);
  for (const entry of entries) {
    assert.ok(indexHtml.includes(`<summary>${entry.name}</summary>`), `missing <summary> for ${entry.name}`);
    assert.equal(visibleAnswer(entry.name), entry.acceptedAnswer.text);
  }
});

it('keeps the promises that are true', () => {
  const visible = visibleAnswer(PRIVACY_QUESTION);
  assert.ok(visible.includes('never cached and never logged'));
  assert.ok(visible.includes('There is no account'));
  assert.ok(visible.includes('saved only in your own browser'));
});
