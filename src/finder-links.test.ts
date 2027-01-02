import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { finderLinks } from './finder-links.js';
import type { BusStop } from './types.js';

const makeStop = (code: string, description: string): BusStop => ({
  code,
  description,
  roadName: 'TEST ROAD',
  lat: 1.35,
  lon: 103.82,
});

const noBus = () => null;

describe('finderLinks', () => {
  it('finds a bus by number', () => {
    const sources = {
      bus: (serviceNo: string) =>
        serviceNo === '157' ? { serviceNo: '157', summary: 'Hougang → Toa Payoh' } : null,
      stops: [],
    };
    for (const query of ['157', 'bus 157', 'BUS 157']) {
      assert.deepEqual(finderLinks(query, sources), [
        { kind: 'bus', serviceNo: '157', summary: 'Hougang → Toa Payoh' },
      ]);
    }
  });

  it('finds a stop by its name', () => {
    const sources = { bus: noBus, stops: [makeStop('52001', 'Toa Payoh Int')] };
    for (const query of ['toa payoh int', 'Toa Payoh Interchange']) {
      assert.deepEqual(finderLinks(query, sources), [
        { kind: 'stop', code: '52001', description: 'Toa Payoh Int', roadName: 'TEST ROAD' },
      ]);
    }
  });

  it('keeps only exact names when there is one', () => {
    const sources = {
      bus: noBus,
      stops: [makeStop('52002', 'Opp Toa Payoh Int'), makeStop('52001', 'Toa Payoh Int')],
    };
    assert.deepEqual(finderLinks('toa payoh int', sources), [
      { kind: 'stop', code: '52001', description: 'Toa Payoh Int', roadName: 'TEST ROAD' },
    ]);
  });

  it('matches the start of the last word only', () => {
    const sources = { bus: noBus, stops: [makeStop('10001', 'Blk 78A')] };
    assert.deepEqual(finderLinks('blk 78', sources), [
      { kind: 'stop', code: '10001', description: 'Blk 78A', roadName: 'TEST ROAD' },
    ]);
    assert.deepEqual(finderLinks('bl 78a', sources), []);
  });

  it('stays out of the way of a broad search', () => {
    const sources = {
      bus: noBus,
      stops: [
        makeStop('10001', 'Blk 1'),
        makeStop('10002', 'Blk 2'),
        makeStop('10003', 'Blk 3'),
        makeStop('10004', 'Blk 4'),
      ],
    };
    assert.deepEqual(finderLinks('blk', sources), []);
  });

  it('leaves codes and postal codes alone', () => {
    const sources = {
      bus: () => ({ serviceNo: '52021', summary: 'A → B' }),
      stops: [makeStop('52021', '52021')],
    };
    assert.deepEqual(finderLinks('52021', sources), []);
    assert.deepEqual(finderLinks('310145', sources), []);
  });

  it('puts the bus first', () => {
    const sources = {
      bus: (serviceNo: string) =>
        serviceNo === '157' ? { serviceNo: '157', summary: 'A → B' } : null,
      stops: [makeStop('10001', 'Blk 157')],
    };
    const links = finderLinks('157', sources);
    assert.deepEqual(
      links.map((link) => link.kind),
      ['bus', 'stop'],
    );
    assert.deepEqual(links[0], { kind: 'bus', serviceNo: '157', summary: 'A → B' });
  });
});
