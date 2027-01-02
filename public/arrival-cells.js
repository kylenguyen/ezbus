// The one copy of the arrival row's markup, shared by the board, stop and route
// pages. Pure: no DOM, no storage, no network and no clock — `now` is a
// parameter — so every page draws the same cells and the rules are testable
// without a browser.

import { minutesUntil, upcomingBuses } from './origin.js';

/**
 * Escapes any value bound for HTML — attribute values included, hence the
 * quotes.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;',
  );
}

const LOAD_LABEL = { SEA: 'Seats', SDA: 'Standing', LSD: 'Crowded' };
const LOAD_TITLE = {
  SEA: 'Seats available',
  SDA: 'Standing room available',
  LSD: 'Limited standing — crowded',
};

/**
 * One arrival cell: minutes, plus the crowding label on the lead cell only. A
 * bus that comes before the walk is over is marked too soon, so a rider can
 * see they cannot catch it before arriving at the stop.
 *
 * @param {object | null | undefined} bus
 * @param {0 | 1 | 2} index
 * @param {number} now epoch milliseconds
 * @param {number} [walkMins]
 * @returns {string}
 */
export function etaCell(bus, index, now, walkMins = 0) {
  const lead = index === 0;
  const classes = ['eta'];
  if (lead) classes.push('eta-lead');

  if (!bus || !bus.estimatedArrival) {
    return `<div class="${classes.join(' ')} eta-empty">
      <span class="eta-value">–</span>${lead ? '<span class="eta-load"></span>' : ''}
    </div>`;
  }

  const mins = minutesUntil(bus.estimatedArrival, now);
  const tooSoon = walkMins > 0 && mins < walkMins;
  if (tooSoon) classes.push('too-soon');
  else if (mins <= 1) classes.push('arriving');
  if (!bus.monitored) classes.push('scheduled');

  const value =
    mins <= 0
      ? '<span class="eta-value">Arr</span>'
      : `<span class="eta-value">${mins}${lead ? '<span class="eta-unit">min</span>' : ''}</span>`;

  const label = lead && bus.load && LOAD_LABEL[bus.load] ? LOAD_LABEL[bus.load] : '';
  const load =
    lead && tooSoon
      ? '<span class="eta-load">Likely miss</span>'
      : label
        ? `<span class="eta-load load-${escapeHtml(bus.load.toLowerCase())}" title="${escapeHtml(
            LOAD_TITLE[bus.load],
          )}">${escapeHtml(label)}</span>`
        : lead
          ? '<span class="eta-load"></span>'
          : '';

  const title = bus.monitored ? '' : ' title="Scheduled timing — bus not currently tracked"';
  return `<div class="${classes.join(' ')}"${title}>${value}${load}</div>`;
}

/**
 * Three cells for a service, overdue buses dropped first so the next bus
 * becomes the lead.
 *
 * @param {object[]} buses
 * @param {number} now epoch milliseconds
 * @param {number} [walkMins]
 * @returns {string}
 */
export function etaCells(buses, now, walkMins) {
  const upcoming = upcomingBuses(buses, now);
  return [0, 1, 2]
    .map((index) => etaCell(upcoming[index], index, now, walkMins))
    .join('');
}

/**
 * The service row's second line — where the bus is headed — or '' when the
 * server had no destination to name.
 *
 * @param {unknown} towards
 * @returns {string}
 */
export function serviceTo(towards) {
  if (!towards) return '';
  return `<span class="service-to">${escapeHtml(towards)}</span>`;
}

/**
 * The old-times line above a card's rows, or '' for an empty notice.
 *
 * @param {string} notice
 * @returns {string}
 */
export function timesOld(notice) {
  if (!notice) return '';
  return `<p class="times-old"><span class="ic ic-clock" aria-hidden="true"></span> ${escapeHtml(notice)}</p>`;
}
