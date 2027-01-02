const FIRST = new Map([
  ['Opp', 'Opposite'],
  ['Aft', 'After'],
  ['Bef', 'Before'],
  ['Bet', 'Between'],
]);

const WORDS = new Map([
  ['Ave', 'Avenue'],
  ['Blk', 'Block'],
  ['Blks', 'Blocks'],
  ['Bldg', 'Building'],
  ['Blvd', 'Boulevard'],
  ['Bt', 'Bukit'],
  ["C'wealth", 'Commonwealth'],
  ['Cl', 'Close'],
  ['Cplx', 'Complex'],
  ['Cres', 'Crescent'],
  ['Ctr', 'Centre'],
  ['Ctrl', 'Central'],
  ['Gdn', 'Garden'],
  ['Gdns', 'Gardens'],
  ['Hosp', 'Hospital'],
  ['Hse', 'House'],
  ['Hts', 'Heights'],
  ['Ind', 'Industrial'],
  ['Intl', 'International'],
  ['Jln', 'Jalan'],
  ['Kg', 'Kampong'],
  ['Lor', 'Lorong'],
  ['Mkt', 'Market'],
  ['Mt', 'Mount'],
  ['Natl', 'National'],
  ['Nth', 'North'],
  ['Pk', 'Park'],
  ['Pl', 'Place'],
  ['Pt', 'Point'],
  ['Rd', 'Road'],
  ["S'goon", 'Serangoon'],
  ["S'pore", 'Singapore'],
  ['Sch', 'School'],
  ['Sq', 'Square'],
  ['Stn', 'Station'],
  ['Sth', 'South'],
  ['Terr', 'Terrace'],
  ['Tg', 'Tanjong'],
  ['Upp', 'Upper'],
]);

const rewriteWord = (words: string[], index: number): string => {
  const word = words[index];
  if (word === undefined) return '';
  const next = words[index + 1];
  if (index === 0 && next !== undefined) {
    const first = FIRST.get(word);
    if (first !== undefined) return first;
  }
  if (word === 'Int' && index > 0 && next === undefined) return 'Interchange';
  if (word === 'Pr' && next === 'Sch') return 'Primary';
  if (word === 'Sec' && next === 'Sch') return 'Secondary';
  if (word === 'St' || word === 'Dr') {
    const prev = words[index - 1];
    if (
      prev !== undefined &&
      prev !== 'of' &&
      !(index === 1 && prev !== undefined && FIRST.has(prev))
    ) {
      return word === 'St' ? 'Street' : 'Drive';
    }
    return word;
  }
  return WORDS.get(word) ?? word;
};

/**
 * LTA's short name written out in full; a short form with two meanings stays short.
 *
 * A wrong guess is worse than a short form: `Ter` can mean Terminal or Terrace,
 * and `St` is a saint unless the words around it settle it as a street, so a
 * doubtful word keeps LTA's spelling.
 */
export const fullName = (name: string): string =>
  name
    .split('/')
    .map((part) => {
      const words = part.split(' ');
      return words.map((_, index) => rewriteWord(words, index)).join(' ');
    })
    .join('/');
