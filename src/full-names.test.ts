import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fullName } from './full-names.js';

describe('fullName', () => {
  it('writes out every short form', () => {
    const rows: [string, string][] = [
      ['Opp Old Hill', 'Opposite Old Hill'],
      ['Aft Joo Chiat', 'After Joo Chiat'],
      ['Bef Kallang', 'Before Kallang'],
      ['Bet Aljunied', 'Between Aljunied'],
      ['Toa Payoh Int', 'Toa Payoh Interchange'],
      ['Fernvale Pr Sch', 'Fernvale Primary School'],
      ['Fernvale Sec Sch', 'Fernvale Secondary School'],
      ['Old Hill St Police', 'Old Hill Street Police'],
      ['Ang Mo Kio Dr', 'Ang Mo Kio Drive'],
      ['Woodlands Ave 5', 'Woodlands Avenue 5'],
      ['Blk 84', 'Block 84'],
      ['Blks 430D', 'Blocks 430D'],
      ['Sun Plaza Bldg', 'Sun Plaza Building'],
      ['Marina Blvd', 'Marina Boulevard'],
      ['Bt Batok', 'Bukit Batok'],
      ["C'wealth Towers", 'Commonwealth Towers'],
      ['Fernvale Cl', 'Fernvale Close'],
      ['Toa Payoh Cplx', 'Toa Payoh Complex'],
      ['Golden Cres', 'Golden Crescent'],
      ['Ang Mo Kio Ctr', 'Ang Mo Kio Centre'],
      ['Hougang Ctrl', 'Hougang Central'],
      ['Botanic Gdn', 'Botanic Garden'],
      ['Botanic Gdns', 'Botanic Gardens'],
      ['General Hosp', 'General Hospital'],
      ['Penang Hse', 'Penang House'],
      ['Farrer Hts', 'Farrer Heights'],
      ['Jurong Ind', 'Jurong Industrial'],
      ['Changi Intl', 'Changi International'],
      ['Jln Toa Payoh', 'Jalan Toa Payoh'],
      ['Kg Bugis', 'Kampong Bugis'],
      ['Lor 2 Toa Payoh', 'Lorong 2 Toa Payoh'],
      ['Tekka Mkt', 'Tekka Market'],
      ['Mt Faber', 'Mount Faber'],
      ['Natl Library', 'National Library'],
      ['Nth Buona Vista', 'North Buona Vista'],
      ['Hong Lim Pk', 'Hong Lim Park'],
      ['Joo Chiat Pl', 'Joo Chiat Place'],
      ['Clementi Pt', 'Clementi Point'],
      ['Kallang Rd', 'Kallang Road'],
      ["S'goon Central", 'Serangoon Central'],
      ["S'pore Expo", 'Singapore Expo'],
      ['Nanyang Sch', 'Nanyang School'],
      ["People's Sq", "People's Square"],
      ['Punggol Stn', 'Punggol Station'],
      ['Sth Buona Vista', 'South Buona Vista'],
      ['Maryland Terr', 'Maryland Terrace'],
      ['Tg Pagar', 'Tanjong Pagar'],
      ['Upp Thomson', 'Upper Thomson'],
    ];
    for (const [input, expected] of rows) {
      assert.equal(fullName(input), expected, input);
    }
  });

  it('writes out whole names', () => {
    assert.equal(fullName('Aft Joo Chiat Pl'), 'After Joo Chiat Place');
    assert.equal(fullName("Opp Upp S'goon Shop Ctr"), 'Opposite Upper Serangoon Shop Centre');
    assert.equal(fullName('Hougang Ctrl Int'), 'Hougang Central Interchange');
    assert.equal(fullName('Bet Blks 430D/433A'), 'Between Blocks 430D/433A');
    assert.equal(fullName('Aperia/Bef Kallang Rd'), 'Aperia/Before Kallang Road');
  });

  it('knows a street from a saint', () => {
    assert.equal(fullName('Bef Changi Sth St 2'), 'Before Changi South Street 2');
    assert.equal(fullName('Old Hill St Police Stn'), 'Old Hill Street Police Station');
    assert.equal(fullName("St. Michael's Pl"), "St. Michael's Place");
    assert.equal(fullName("Opp St Andrew's"), "Opposite St Andrew's");
    assert.equal(fullName('Ch of St Teresa'), 'Ch of St Teresa');
  });

  it('leaves doubtful words short', () => {
    assert.equal(fullName("St. Michael's Ter"), "St. Michael's Ter");
    assert.equal(fullName('Punggol Stn/Int'), 'Punggol Station/Int');
    assert.equal(fullName('Int Sch'), 'Int School');
    assert.equal(fullName('Sec 4'), 'Sec 4');
    assert.equal(fullName('Opp'), 'Opp');
  });

  it('changes nothing else', () => {
    assert.equal(fullName('Raffles Hotel'), 'Raffles Hotel');
    assert.equal(fullName('Blkmore'), 'Blkmore');
    assert.equal(fullName(''), '');
  });
});
