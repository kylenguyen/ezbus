import type { RouteService } from './routes.js';
import type { ArrivalService, FirstBus, FirstBuses, StopService } from './types.js';

/**
 * Where the next bus of a service is headed, or null when nothing is known.
 * A loop names where it turns; otherwise DataMall's own next-bus destination
 * wins, and the route index fills in from the direction that leaves this stop.
 */
export const towardsFor = (
  code: string,
  service: Pick<ArrivalService, 'destinationCode'>,
  route: RouteService | null,
  nameOf: (code: string) => string | null,
): string | null => {
  if (route?.loop) {
    return route.loopDesc === '' ? 'Loop service' : `Loop at ${route.loopDesc}`;
  }

  const destinationCode = service.destinationCode;
  if (destinationCode && destinationCode !== code) {
    const name = nameOf(destinationCode);
    if (name !== null) return `to ${name}`;
  }

  if (route) {
    for (const direction of [1, 2] as const) {
      const stops = route.directions.get(direction)?.stops;
      if (!stops) continue;
      const index = stops.indexOf(code);
      if (index < 0 || index === stops.length - 1) continue;
      const lastStop = stops[stops.length - 1];
      const name = lastStop === undefined ? null : nameOf(lastStop);
      return name === null ? null : `to ${name}`;
    }
  }

  return null;
};

/**
 * Where a service goes from this stop by the route list alone: `to Blk 112`,
 * `Loop at Lor 2 Toa Payoh`, `Ends here`, or null when unknown.
 */
export const scheduledTowards = (
  code: string,
  route: RouteService | null,
  nameOf: (code: string) => string | null,
): string | null => {
  const towards = towardsFor(code, { destinationCode: null }, route, nameOf);
  if (towards !== null) return towards;
  if (!route) return null;

  let found = false;
  for (const direction of [1, 2] as const) {
    const stops = route.directions.get(direction)?.stops;
    if (!stops) continue;
    const index = stops.indexOf(code);
    if (index < 0) continue;
    if (index !== stops.length - 1) return null;
    found = true;
  }
  return found ? 'Ends here' : null;
};

const VALID_TIME = /^([01]\d|2[0-3])[0-5]\d$/;

/**
 * The first bus per day type at a stop with nothing running: the earliest
 * before 0400 (a night service still on the road), then the earliest from
 * 0400. Null when no service has a valid time.
 */
export const firstBusesFor = (services: StopService[]): FirstBuses | null => {
  const lists: FirstBuses = { wd: [], sat: [], sun: [] };

  for (const day of ['wd', 'sat', 'sun'] as const) {
    let early: FirstBus | null = null;
    let regular: FirstBus | null = null;
    for (const service of services) {
      const time = service.firstBus[day];
      if (!VALID_TIME.test(time)) continue;
      if (time < '0400') {
        if (early === null || time < early.time) early = { serviceNo: service.serviceNo, time };
      } else if (regular === null || time < regular.time) {
        regular = { serviceNo: service.serviceNo, time };
      }
    }
    if (early !== null) lists[day].push(early);
    if (regular !== null) lists[day].push(regular);
  }

  if (lists.wd.length === 0 && lists.sat.length === 0 && lists.sun.length === 0) return null;
  return lists;
};
