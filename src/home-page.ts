import { fullName } from './full-names.js';
import { escapeHtml } from './stop-page.js';

/**
 * The homepage's static links to bus interchanges and long routes. The lists
 * are chosen by size — number of services, number of stops — because the feed
 * carries nothing about popularity. Everything here is a pure function:
 * hand-written records in, HTML string out, so tests can feed fixtures without
 * the server.
 *
 * HOME_LINKS_TARGET is the swap anchor, verbatim from public/index.html, so the
 * shell served unreplaced (a cold start, or /index.html via express.static) is
 * already valid HTML. Edit a target in the shell and its constant here in the
 * same commit; home-page.test.ts pins the pairing.
 */

/** Empty in the shell; filled once both lists are loaded. */
export const HOME_LINKS_TARGET = '<section id="home-links"></section>';

export interface HomeStop {
  code: string;
  description: string;
  serviceCount: number;
}

export interface HomeService {
  serviceNo: string;
  stopCount: number;
}

const INTERCHANGE_SUFFIX = ' Int';
const NOT_INTERCHANGE_PREFIX = /^(?:Opp|Aft|Bef|Bet) /;

const compareNames = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** The 12 interchanges with the most services, in name order. */
export const pickInterchanges = (stops: HomeStop[]): HomeStop[] => {
  const byDescription = new Map<string, HomeStop>();
  for (const stop of stops) {
    if (stop.serviceCount === 0) continue;
    if (!stop.description.endsWith(INTERCHANGE_SUFFIX)) continue;
    if (stop.description.includes('/')) continue;
    if (NOT_INTERCHANGE_PREFIX.test(stop.description)) continue;
    const current = byDescription.get(stop.description);
    if (
      current === undefined ||
      stop.serviceCount > current.serviceCount ||
      (stop.serviceCount === current.serviceCount && stop.code < current.code)
    ) {
      byDescription.set(stop.description, stop);
    }
  }
  return [...byDescription.values()]
    .sort(
      (a, b) =>
        b.serviceCount - a.serviceCount || compareNames(a.description, b.description),
    )
    .slice(0, 12)
    .sort((a, b) => compareNames(a.description, b.description));
};

/** The 12 services that make the most stops, in the order given. */
export const pickServices = (services: HomeService[]): HomeService[] =>
  services
    .map((service, index) => ({ service, index }))
    .sort((a, b) => b.service.stopCount - a.service.stopCount || a.index - b.index)
    .slice(0, 12)
    .sort((a, b) => a.index - b.index)
    .map((entry) => entry.service);

/** The section's HTML, or HOME_LINKS_TARGET when both lists are empty. */
export const buildHomeLinks = (interchanges: HomeStop[], services: HomeService[]): string => {
  if (interchanges.length === 0 && services.length === 0) return HOME_LINKS_TARGET;
  let html =
    '<section id="home-links" class="home-links" aria-label="Bus interchanges and routes">';
  if (interchanges.length > 0) {
    html += '<h2 class="faq-title">Bus interchanges</h2><ul class="home-chips">';
    for (const stop of interchanges) {
      html += `<li><a href="/stop/${escapeHtml(stop.code)}">${escapeHtml(fullName(stop.description))}</a></li>`;
    }
    html += '</ul>';
  }
  if (services.length > 0) {
    html += '<h2 class="faq-title">Long bus routes</h2><ul class="home-chips">';
    for (const service of services) {
      html += `<li><a href="/bus/${escapeHtml(service.serviceNo)}">Bus ${escapeHtml(service.serviceNo)}</a></li>`;
    }
    html += '</ul>';
  }
  return html + '</section>';
};
