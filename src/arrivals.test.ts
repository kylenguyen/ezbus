import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

process.env.LTA_ACCOUNT_KEY = 'test-key';
process.env.LTA_BASE_URL = 'http://datamall.test/ltaodataservice';

const { arrivalsForMany } = await import('./arrivals.js');

const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: URL) => {
  const code = new URL(input).searchParams.get('BusStopCode');
  if (code === '10002') return new Response('upstream failure', { status: 500 });
  return new Response(
    JSON.stringify({
      Services: [
        {
          ServiceNo: '61',
          Operator: 'SBST',
          NextBus: {
            EstimatedArrival: '2026-11-11T12:34:56+08:00',
            Load: 'SEA',
            Feature: 'WAB',
            Type: 'SD',
            Monitored: 1,
          },
        },
      ],
    }),
    { status: 200 },
  );
}) as typeof fetch;

after(() => {
  globalThis.fetch = realFetch;
});

describe('arrivalsForMany', () => {
  it('gives each stop its age', async () => {
    const result = await arrivalsForMany(['10001']);
    const stop = result.get('10001');

    assert.ok(stop);
    assert.equal(stop.services.length, 1);
    assert.equal(stop.services[0]?.serviceNo, '61');
    assert.ok(stop.ageMs >= 0 && stop.ageMs <= 1000, `ageMs ${stop.ageMs}`);
  });

  it('maps a stop that never loaded to null', async () => {
    const result = await arrivalsForMany(['10002']);

    assert.equal(result.get('10002'), null);
  });
});
