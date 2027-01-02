import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
  HOME_LINKS_TARGET,
  buildHomeLinks,
  pickInterchanges,
  pickServices,
  type HomeService,
  type HomeStop,
} from './home-page.js';

const stop = (code: string, description: string, serviceCount: number): HomeStop => ({
  code,
  description,
  serviceCount,
});

const service = (serviceNo: string, stopCount: number): HomeService => ({
  serviceNo,
  stopCount,
});

const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

describe('pickInterchanges', () => {
  it('picks the interchanges with the most services, in name order', () => {
    const stops = Array.from({ length: 13 }, (_, index) =>
      stop(String(10000 + index), `Place ${String.fromCharCode(65 + index)} Int`, index + 1),
    );
    const picked = pickInterchanges(stops);
    assert.equal(picked.length, 12);
    assert.deepEqual(
      picked.map((row) => row.description),
      [
        'Place B Int',
        'Place C Int',
        'Place D Int',
        'Place E Int',
        'Place F Int',
        'Place G Int',
        'Place H Int',
        'Place I Int',
        'Place J Int',
        'Place K Int',
        'Place L Int',
        'Place M Int',
      ],
    );
  });

  it('takes only interchanges', () => {
    const picked = pickInterchanges([
      stop('10001', 'Opp Hougang Ctrl Int', 20),
      stop('10002', 'Punggol Stn/Int', 19),
      stop('10003', 'Int Sch', 18),
      stop('10004', 'Bedok Stn', 17),
      stop('10005', 'Toa Payoh Int', 0),
      stop('10006', 'Bishan Int', 5),
    ]);
    assert.deepEqual(picked.map((row) => row.description), ['Bishan Int']);
  });

  it('keeps one stop for each interchange', () => {
    const picked = pickInterchanges([
      stop('10002', 'Bedok Int', 4),
      stop('10001', 'Bedok Int', 9),
      stop('10003', 'Bedok Int', 9),
    ]);
    assert.equal(picked.length, 1);
    assert.equal(picked[0]?.code, '10001');
  });
});

describe('pickServices', () => {
  it('picks the services with the most stops, in the order given', () => {
    const services = Array.from({ length: 13 }, (_, index) =>
      service(String(index + 1), index < 11 ? index + 10 : 5),
    );
    const picked = pickServices(services);
    assert.equal(picked.length, 12);
    assert.deepEqual(
      picked.map((row) => row.serviceNo),
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
    );
  });
});

describe('buildHomeLinks', () => {
  it('writes the links', () => {
    assert.equal(
      buildHomeLinks([stop('52008', 'Toa Payoh Int', 10)], [service('88', 50)]),
      '<section id="home-links" class="home-links" aria-label="Bus interchanges and routes"><h2 class="faq-title">Bus interchanges</h2><ul class="home-chips"><li><a href="/stop/52008">Toa Payoh Interchange</a></li></ul><h2 class="faq-title">Long bus routes</h2><ul class="home-chips"><li><a href="/bus/88">Bus 88</a></li></ul></section>',
    );
  });

  it('writes nothing while there is nothing to link', () => {
    assert.equal(buildHomeLinks([], []), HOME_LINKS_TARGET);
    assert.ok(
      !buildHomeLinks([], [service('88', 50)]).includes(
        '<h2 class="faq-title">Bus interchanges</h2>',
      ),
    );
    assert.ok(
      !buildHomeLinks([stop('52008', 'Toa Payoh Int', 10)], []).includes(
        '<h2 class="faq-title">Long bus routes</h2>',
      ),
    );
  });

  it('escapes names', () => {
    const html = buildHomeLinks([stop('52008', 'A&B Int', 10)], []);
    assert.ok(html.includes('>A&amp;B Interchange</a>'));
  });
});

describe('index.html home links target', () => {
  it('the homepage holds the target once, between the board and the questions', () => {
    const matches = indexHtml.split(HOME_LINKS_TARGET).length - 1;
    assert.equal(matches, 1);
    const target = indexHtml.indexOf(HOME_LINKS_TARGET);
    const board = indexHtml.indexOf('id="board"');
    const faq = indexHtml.indexOf('class="faq"');
    assert.ok(board !== -1 && faq !== -1);
    assert.ok(board < target && target < faq);
  });
});
