#!/usr/bin/env node
/**
 * Made-up DataMall feed for the design walkthrough: believable stops around Toa
 * Payoh, 29 services with full routes, and buses that move along them with the
 * clock. Nothing here is LTA data. Stop names and positions are derived from the
 * repo's own public address file; codes, services, routes and timings are invented.
 *
 *   node docs/design-improvements/walkthrough/seed.mjs .   # port 9099, or STUB_PORT
 *   GET /_mode?set=ok|empty|429|500|slow[&code=<stop>]   GET /_mode?clear=all
 */
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';

const PORT = Number(process.env.STUB_PORT ?? 9099);
const root = process.argv[2] ?? '.';
const { places } = JSON.parse(gunzipSync(readFileSync(join(root, 'data/sg-places.json.gz'))));

const metres = (a, b) => {
  const k = Math.PI / 180;
  const x = (b.lon - a.lon) * k * Math.cos(((a.lat + b.lat) / 2) * k);
  return Math.hypot(x, (b.lat - a.lat) * k) * 6371000;
};
const ABBR = [[/LORONG/g, 'Lor'], [/AVENUE/g, 'Ave'], [/STREET/g, 'St'], [/ROAD/g, 'Rd'], [/CENTRAL/g, 'Ctrl'], [/JALAN/g, 'Jln'], [/UPPER/g, 'Upp']];
const roadName = (r) => ABBR.reduce((s, [a, b]) => s.replace(a, b), r).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

const ROADS = ['TOA PAYOH CENTRAL', 'LORONG 1 TOA PAYOH', 'LORONG 2 TOA PAYOH', 'LORONG 4 TOA PAYOH', 'LORONG 6 TOA PAYOH', 'LORONG 8 TOA PAYOH',
  'BRADDELL ROAD', 'BISHAN STREET 11', 'BISHAN STREET 13', 'ANG MO KIO AVENUE 3', 'ANG MO KIO AVENUE 10', 'THOMSON ROAD', 'BALESTIER ROAD',
  'SERANGOON ROAD', 'BENDEMEER ROAD', 'ORCHARD ROAD', 'JALAN BUKIT MERAH', 'UPPER SERANGOON ROAD', 'MACPHERSON ROAD', 'VICTORIA STREET', 'HOUGANG AVENUE 8'];

/** road -> [[kerbA, kerbB], ...] in order along the road. */
const byRoad = new Map();
const STOPS = [];
const add = (code, road, description, lat, lon) => {
  const s = { code, road, description, lat, lon };
  STOPS.push(s);
  return s;
};
ROADS.forEach((road, r) => {
  const on = places.filter((p) => p.road === road && /\d/.test(p.block));
  const mid = { lat: on.reduce((s, p) => s + p.lat, 0) / on.length, lon: on.reduce((s, p) => s + p.lon, 0) / on.length };
  // Principal axis, so the stops run along the road.
  let xx = 0, yy = 0, xy = 0;
  for (const p of on) { const x = p.lon - mid.lon, y = p.lat - mid.lat; xx += x * x; yy += y * y; xy += x * y; }
  const t = Math.atan2(2 * xy, xx - yy) / 2;
  const along = (p) => (p.lon - mid.lon) * Math.cos(t) + (p.lat - mid.lat) * Math.sin(t);
  const sorted = [...on].sort((a, b) => along(a) - along(b));
  const pairs = [];
  const taken = [];
  for (const p of sorted) {
    if (taken.some((t) => metres(t, p) < 260)) continue;
    taken.push(p);
    const i = pairs.length;
    const mrt = /MRT STATION/.test(p.building);
    const name = mrt ? p.building.replace(/ MRT STATION.*/, ' Stn').toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : `Blk ${p.block}`;
    const code = (n) => String(50000 + r * 1000 + i * 10 + n);
    pairs.push([
      add(code(1), roadName(road), name, p.lat + 0.00009, p.lon),
      add(code(9), roadName(road), `Opp ${name}`, p.lat - 0.00009, p.lon + 0.00006),
    ]);
  }
  byRoad.set(road, pairs);
});
const INT = add('52008', 'Lor 6 Toa Payoh', 'Toa Payoh Int', 1.33195, 103.84775);
// Awkward names: one far longer than the feed's usual, one with another script.
byRoad.get('LORONG 4 TOA PAYOH')[1][0].description = 'Bef Church Of The Risen Christ / Toa Payoh Vista Market';
byRoad.get('SERANGOON ROAD')[1][0].description = 'Tekka Ctr 竹脚中心';
const QUIET = add('59998', 'Lor 2 Toa Payoh', 'Aft Blk 145', 1.33545, 103.8466); // listed, no service

const S = (no, op, cat, freq, roads, extra = {}) => ({ no, op, cat, freq, roads, ...extra });
const T = { c: 'TOA PAYOH CENTRAL', l1: 'LORONG 1 TOA PAYOH', l2: 'LORONG 2 TOA PAYOH', l4: 'LORONG 4 TOA PAYOH', l6: 'LORONG 6 TOA PAYOH', l8: 'LORONG 8 TOA PAYOH',
  br: 'BRADDELL ROAD', b11: 'BISHAN STREET 11', b13: 'BISHAN STREET 13', a3: 'ANG MO KIO AVENUE 3', a10: 'ANG MO KIO AVENUE 10', th: 'THOMSON ROAD', ba: 'BALESTIER ROAD',
  se: 'SERANGOON ROAD', be: 'BENDEMEER ROAD', or: 'ORCHARD ROAD', bm: 'JALAN BUKIT MERAH', us: 'UPPER SERANGOON ROAD', mc: 'MACPHERSON ROAD', vi: 'VICTORIA STREET', ho: 'HOUGANG AVENUE 8' };
const SERVICES = [
  S('8', 'SBST', 'TRUNK', 9, [T.l6, T.l8, T.mc]), S('26', 'SBST', 'TRUNK', 11, [T.l4, T.l6, T.us]), S('28', 'SBST', 'TRUNK', 10, [T.l6, T.l8, T.br, T.us]),
  S('31', 'SBST', 'TRUNK', 12, [T.l6, T.l8, T.mc]), S('73', 'SBST', 'TRUNK', 12, [T.c, T.l1, T.br, T.b13, T.a3]), S('88', 'SBST', 'TRUNK', 8, [T.c, T.l1, T.br, T.b13, T.a3, T.ho]),
  S('90', 'SBST', 'TRUNK', 13, [T.l6, T.us]), S('139', 'SBST', 'TRUNK', 10, [T.c, T.l4, T.ba, T.or, T.bm]), S('139M', 'SBST', 'TRUNK', 20, [T.l4, T.ba]),
  S('141', 'SBST', 'TRUNK', 14, [T.l2, T.th, T.ba, T.se]), S('142', 'SBST', 'TRUNK', 18, [T.l4, T.l6], { oneBus: true }), S('143', 'SBST', 'TRUNK', 9, [T.l4, T.th, T.or, T.bm]),
  S('145', 'SBST', 'TRUNK', 11, [T.c, T.l4, T.ba, T.se, T.vi, T.bm]), S('153', 'SBST', 'TRUNK', 12, [T.l6, T.us, T.ho]), S('155', 'SBST', 'TRUNK', 13, [T.c, T.l1, T.b13, T.a10]),
  S('157', 'SBST', 'TRUNK', 8, [T.l1, T.l2, T.br, T.th]), S('159', 'SBST', 'TRUNK', 12, [T.l6, T.br, T.a10]), S('163', 'SBST', 'TRUNK', 15, [T.c, T.l1, T.b11, T.a3]),
  S('230', 'SBST', 'FEEDER', 9, [T.l8], { loop: 'Lor 8 Toa Payoh' }), S('231', 'SBST', 'FEEDER', 7, [T.c, T.l4], { loop: 'Lor 4 Toa Payoh' }), S('232', 'SBST', 'FEEDER', 8, [T.l6, T.l8], { loop: 'Lor 8 Toa Payoh' }),
  S('235', 'SBST', 'FEEDER', 7, [T.l4, T.l1], { loop: 'Lor 1 Toa Payoh' }), S('238', 'SBST', 'FEEDER', 6, [T.l1, T.l2], { loop: 'Lor 2 Toa Payoh' }),
  S('13', 'GAS', 'TRUNK', 10, [T.be, T.se, T.or]), S('56', 'SBST', 'TRUNK', 12, [T.b11, T.a3]), S('67', 'TTS', 'TRUNK', 11, [T.se, T.vi]), S('851', 'SMRT', 'TRUNK', 9, [T.vi, T.th, T.a3]),
  S('NR7', 'SMRT', 'NIGHT RIDER', 30, [T.or, T.se, T.ho]), S('966B', 'SMRT', 'TRUNK', 45, [T.l1, T.th], { oneBus: true }),
];
/** Lays a service over its roads, entering each from the nearer end. */
const build = (svc) => {
  const fromInt = svc.roads[0].includes('TOA PAYOH');
  const legs = [];
  let at = fromInt ? INT : byRoad.get(svc.roads[0])[0][0];
  for (const road of svc.roads) {
    let p = byRoad.get(road);
    if (metres(at, p.at(-1)[0]) < metres(at, p[0][0])) p = [...p].reverse();
    legs.push(...p);
    at = p.at(-1)[0];
  }
  const out = legs.map((p) => p[0]), back = legs.map((p) => p[1]).reverse();
  if (svc.loop) return [[INT, ...out, ...back, INT]];
  return fromInt ? [[INT, ...out], [...back, INT]] : [out, back];
};
const hhmm = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`;
const SCHED = new Map(); // code -> [{svc, minutes from origin, phase}]
const ROUTES = [], INFO = [];
SERVICES.forEach((svc, n) => {
  const dirs = build(svc);
  const two = (a) => String(a).padStart(2, '0');
  dirs.forEach((stops, d) => {
    let km = 0;
    stops.forEach((s, i) => {
      if (i) km += (metres(stops[i - 1], s) * 1.15) / 1000;
      const min = Math.round(km * 3.6 + i * 0.3);
      const night = svc.cat === 'NIGHT RIDER';
      const first = night ? 0 : 330 + min, last = night ? 120 : 1425 + min;
      ROUTES.push({ ServiceNo: svc.no, Operator: svc.op, Direction: d + 1, StopSequence: i + 1, BusStopCode: s.code, Distance: Math.round(km * 10) / 10,
        WD_FirstBus: hhmm(first), WD_LastBus: hhmm(last), SAT_FirstBus: hhmm(first + 5), SAT_LastBus: hhmm(last), SUN_FirstBus: hhmm(first + 20), SUN_LastBus: hhmm(last) });
      if (night) return;
      if (!SCHED.has(s.code)) SCHED.set(s.code, []);
      // A loop's last call at the interchange is where riders get off.
      if (i === stops.length - 1) return;
      SCHED.get(s.code).push({ svc, min, phase: (n * 5 + d * 3) % svc.freq });
    });
    INFO.push({ ServiceNo: svc.no, Operator: svc.op, Direction: d + 1, Category: svc.cat, OriginCode: stops[0].code, DestinationCode: stops.at(-1).code,
      AM_Peak_Freq: `${two(svc.freq - 1)}-${two(svc.freq + 2)}`, AM_Offpeak_Freq: `${two(svc.freq + 1)}-${two(svc.freq + 5)}`, LoopDesc: svc.loop ?? '' });
  });
});
const LOADS = ['SEA', 'SEA', 'SDA', 'SEA', 'LSD', 'SDA'], TYPES = ['DD', 'SD', 'DD', 'SD', 'BD'];
const arrivals = (code) => {
  const now = Date.now() / 60000;
  const seen = new Set();
  return (SCHED.get(code) ?? []).filter(({ svc }) => !seen.has(svc.no) && seen.add(svc.no)).map(({ svc, min, phase }) => {
    // Trip k leaves the origin at k * freq + phase, so a bus keeps its place along the route.
    const k0 = Math.ceil((now - 0.4 - min - phase) / svc.freq);
    const bus = (j) => {
      const k = k0 + j, jitter = ((k * 7) % 5) * 0.35;
      const at = k * svc.freq + phase + min + jitter;
      return { EstimatedArrival: new Date(at * 60000).toISOString(), Load: LOADS[(k + svc.freq) % 6], Feature: k % 7 ? 'WAB' : '', Type: svc.cat === 'FEEDER' ? 'SD' : TYPES[k % 5],
        Monitored: at - min > now ? 0 : 1, Latitude: '0', Longitude: '0', VisitNumber: '1' };
    };
    return { ServiceNo: svc.no, Operator: svc.op, NextBus: bus(0), NextBus2: svc.oneBus ? {} : bus(1), NextBus3: svc.oneBus ? {} : bus(2) };
  });
};

let mode = 'ok';
const overrides = new Map();
const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(body === null ? '' : JSON.stringify(body)); };
createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const q = url.searchParams, skip = Number(q.get('$skip') ?? 0);
  const page = (all) => send(res, 200, { value: all.slice(skip, skip + 500) });
  if (url.pathname === '/_mode') {
    if (q.has('clear')) { overrides.clear(); mode = 'ok'; }
    if (q.has('set')) q.has('code') ? overrides.set(q.get('code'), q.get('set')) : (mode = q.get('set'));
    return send(res, 200, { mode, overrides: Object.fromEntries(overrides) });
  }
  if (url.pathname.includes('BusRoutes')) return page(ROUTES);
  if (url.pathname.includes('BusServices')) return page(INFO);
  if (url.pathname.includes('BusStops')) return page(STOPS.map((s) => ({ BusStopCode: s.code, RoadName: s.road, Description: s.description, Latitude: s.lat, Longitude: s.lon })));
  const code = q.get('BusStopCode');
  const m = overrides.get(code) ?? mode;
  if (m === 'empty') return send(res, 200, null);
  if (m === '429') return send(res, 429, {}, { 'retry-after': '5' });
  if (m === '500') return send(res, 500, {});
  setTimeout(() => send(res, 200, { BusStopCode: code, Services: arrivals(code) }), m === 'slow' ? 6000 : 0);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`seed feed on ${PORT}: ${STOPS.length} stops, ${SERVICES.length} services, ${ROUTES.length} route records; quiet stop ${QUIET.code}`);
});
