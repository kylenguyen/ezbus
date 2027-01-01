import type { BusStop, FinderLink } from './types.js';

export interface FinderSources {
  /** The service with exactly this number, any case, or null. */
  bus: (serviceNo: string) => { serviceNo: string; summary: string } | null;
  stops: BusStop[];
}

const CODE_ALONE = /^\d{5,6}$/;
const BUS_NUMBER = /^[A-Za-z0-9]{1,5}$/;

const ALIASES: Record<string, string> = {
  INTERCHANGE: 'INT',
  STATION: 'STN',
  MRT: 'STN',
  BLOCK: 'BLK',
  OPPOSITE: 'OPP',
};

const wordsOf = (text: string): string[] =>
  text
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((word) => word.length > 0)
    .map((word) => ALIASES[word] ?? word);

const matchesStop = (queryWords: string[], stopWords: string[]): boolean => {
  if (queryWords.length === 0) return false;
  const last = queryWords[queryWords.length - 1];
  if (last === undefined) return false;
  if (!stopWords.some((word) => word.startsWith(last))) return false;
  return queryWords
    .slice(0, -1)
    .every((word) => stopWords.includes(word));
};

const isExact = (queryWords: string[], stopWords: string[]): boolean =>
  queryWords.length === stopWords.length &&
  queryWords.every((word, index) => stopWords[index] === word);

/**
 * What a finder query names besides addresses: a bus or a stop, as links to
 * their pages. Five and six digit codes are resolved elsewhere, so they are
 * left alone here.
 *
 * @param query - The raw finder query.
 * @param sources - Lookups for a service number and the stop list.
 * @returns Bus link first when one matches, then at most three stop links sorted
 *   by code.
 */
export const finderLinks = (query: string, sources: FinderSources): FinderLink[] => {
  const trimmed = query.trim();
  if (CODE_ALONE.test(trimmed)) return [];

  const links: FinderLink[] = [];
  const busQuery = trimmed.replace(/^bus\s+/i, '');
  if (BUS_NUMBER.test(busQuery)) {
    const found = sources.bus(busQuery);
    if (found) {
      links.push({ kind: 'bus', serviceNo: found.serviceNo, summary: found.summary });
    }
  }

  const queryWords = wordsOf(trimmed);
  if (queryWords.length === 0) return links;

  const matches: Array<{ stop: BusStop; exact: boolean }> = [];
  for (const stop of sources.stops) {
    const stopWords = wordsOf(stop.description);
    if (!matchesStop(queryWords, stopWords)) continue;
    matches.push({ stop, exact: isExact(queryWords, stopWords) });
  }

  const exact = matches.filter((match) => match.exact);
  const chosen = exact.length > 0 ? exact : matches.length > 3 ? [] : matches;
  const stopLinks: FinderLink[] = chosen
    .sort((a, b) => a.stop.code.localeCompare(b.stop.code))
    .slice(0, 3)
    .map(({ stop }) => ({
      kind: 'stop',
      code: stop.code,
      description: stop.description,
      roadName: stop.roadName,
    }));

  return [...links, ...stopLinks];
};
