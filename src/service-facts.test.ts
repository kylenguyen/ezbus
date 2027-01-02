import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { RouteDirection, RouteService } from './routes.js';
import { firstBusesFor, scheduledTowards, towardsFor } from './service-facts.js';
import type { StopService } from './types.js';

const makeRoute = (
  stopsByDirection: { 1?: string[]; 2?: string[] },
  options: { loop?: boolean; loopDesc?: string } = {},
): RouteService => {
  const directions = new Map<1 | 2, RouteDirection>();
  for (const direction of [1, 2] as const) {
    const stops = stopsByDirection[direction];
    if (stops) {
      directions.set(direction, {
        stops,
        firstBus: null,
        lastBus: null,
        lengthKm: null,
      });
    }
  }
  return {
    serviceNo: '52',
    operator: 'SBST',
    loop: options.loop ?? false,
    loopDesc: options.loopDesc ?? '',
    category: 'TRUNK',
    freq: { peak: null, offpeak: null },
    directions,
  };
};

const makeService = (serviceNo: string, wd: string, sat = '', sun = ''): StopService => ({
  serviceNo,
  operator: 'SBST',
  firstBus: { wd, sat, sun },
  lastBus: { wd: '', sat: '', sun: '' },
  freq: { peak: null, offpeak: null },
});

describe('towardsFor', () => {
  it('names a loop by where it turns', () => {
    const names = () => null;
    const loop = makeRoute({ 1: ['10001', '10009', '10001'] }, { loop: true, loopDesc: 'Opp Blk 101' });
    assert.equal(towardsFor('10001', { destinationCode: null }, loop, names), 'Loop at Opp Blk 101');

    const bareLoop = makeRoute({ 1: ['10001', '10001'] }, { loop: true, loopDesc: '' });
    assert.equal(towardsFor('10001', { destinationCode: null }, bareLoop, names), 'Loop service');
  });

  it("prefers the next bus's own destination", () => {
    const names = (code: string) =>
      code === '66001' ? 'Blk 112' : code === '99999' ? 'Other End' : null;
    const route = makeRoute({ 1: ['10001', '99999'] });
    assert.equal(
      towardsFor('10001', { destinationCode: '66001' }, route, names),
      'to Blk 112',
    );
  });

  it('ignores a destination that is this stop or unknown', () => {
    const names = (code: string) =>
      code === '66001' ? 'Blk 112' : code === '99999' ? 'Other End' : null;
    const route = makeRoute({ 1: ['10001', '99999'] });

    assert.equal(towardsFor('10001', { destinationCode: '10001' }, route, names), 'to Other End');
    assert.equal(towardsFor('10001', { destinationCode: '77777' }, route, names), 'to Other End');
  });

  it('uses the direction that leaves this stop', () => {
    const names = (code: string) =>
      code === '30003' ? 'Third Stop' : code === '10001' ? 'First Stop' : null;
    const route = makeRoute({
      1: ['10001', '20002'],
      2: ['20002', '30003'],
    });
    assert.equal(towardsFor('20002', { destinationCode: null }, route, names), 'to Third Stop');
  });

  it('says nothing when nothing is known', () => {
    assert.equal(towardsFor('10001', { destinationCode: null }, null, () => null), null);
  });
});

describe('scheduledTowards', () => {
  it('names the last stop of the direction that leaves here', () => {
    const names = (code: string) => (code === '99999' ? 'Blk 112' : null);
    const route = makeRoute({ 1: ['10001', '99999'] });
    assert.equal(scheduledTowards('10001', route, names), 'to Blk 112');
  });

  it('names where a loop turns', () => {
    const loop = makeRoute(
      { 1: ['10001', '10009', '10001'] },
      { loop: true, loopDesc: 'Lor 2 Toa Payoh' },
    );
    assert.equal(scheduledTowards('10001', loop, () => null), 'Loop at Lor 2 Toa Payoh');
  });

  it('says Ends here at the last stop of every direction', () => {
    const names = (code: string) => (code === '99999' ? 'Last Stop' : null);
    const route = makeRoute({
      1: ['10001', '99999'],
      2: ['20002', '99999'],
    });
    assert.equal(scheduledTowards('99999', route, names), 'Ends here');
  });

  it('is null for an unknown route or an unnamed last stop', () => {
    assert.equal(scheduledTowards('10001', null, () => null), null);

    const route = makeRoute({ 1: ['10001', '99999'] });
    assert.equal(scheduledTowards('10001', route, () => null), null);
  });
});

describe('firstBusesFor', () => {
  it('keeps the earliest bus before and after four in the morning', () => {
    const services = [
      makeService('52', '0010'),
      makeService('985', '0005'),
      makeService('167', '0538'),
      makeService('74', '0530'),
    ];

    assert.deepEqual(firstBusesFor(services), {
      wd: [
        { serviceNo: '985', time: '0005' },
        { serviceNo: '74', time: '0530' },
      ],
      sat: [],
      sun: [],
    });
  });

  it('skips times that are not times', () => {
    const invalid = [makeService('52', ''), makeService('985', '-'), makeService('167', '2400')];
    assert.equal(firstBusesFor(invalid), null);

    const mixed = [...invalid, makeService('74', '0615')];
    assert.deepEqual(firstBusesFor(mixed), {
      wd: [{ serviceNo: '74', time: '0615' }],
      sat: [],
      sun: [],
    });
  });
});
