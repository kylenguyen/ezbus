import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// `config` reads the environment once, at import time, and `request()` refuses
// to call out without an AccountKey, so both have to be in place before `lta.js`
// is evaluated. This is the same setup as `stops.test.ts`.
process.env.LTA_ACCOUNT_KEY = 'test-key';
process.env.LTA_BASE_URL = 'http://datamall.test/ltaodataservice';

const { fetchArrivals } = await import('./lta.js');

const rawBus = (destinationCode?: string) => ({
  EstimatedArrival: '2026-11-11T12:34:56+08:00',
  Load: 'SEA',
  Feature: 'WAB',
  Type: 'SD',
  Monitored: 1,
  ...(destinationCode === undefined ? {} : { DestinationCode: destinationCode }),
});

describe('fetchArrivals', () => {
  const realFetch = globalThis.fetch;
  const restore = () => {
    globalThis.fetch = realFetch;
  };

  it("reads the next bus's destination code", async () => {
    globalThis.fetch = (async (input: URL) => {
      const code = new URL(input).searchParams.get('BusStopCode');
      const service =
        code === '10001'
          ? { ServiceNo: '61', Operator: 'SBST', NextBus: rawBus(' 66001 '), NextBus2: rawBus('99999') }
          : { ServiceNo: '61', Operator: 'SBST', NextBus: rawBus() };
      return new Response(JSON.stringify({ Services: [service] }), { status: 200 });
    }) as typeof fetch;

    try {
      const withCode = await fetchArrivals('10001');
      assert.equal(withCode[0]?.destinationCode, '66001');

      const withoutCode = await fetchArrivals('10002');
      assert.equal(withoutCode[0]?.destinationCode, null);
    } finally {
      restore();
    }
  });
});
