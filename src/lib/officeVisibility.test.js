import { describe, it, expect } from 'vitest';
import {
  isWaterDistrictOfficial, withoutWaterDistricts,
  isWaterDistrictRace, withoutWaterRaces,
} from './officeVisibility';

// Government names below are the real strings the live API returns for
// Los Angeles County (GET/POST /essentials/browse/by-area, geo_id 06037),
// read on 2026-12-07. No invented rows.
const row = (government_name, district_type = 'LOCAL') => ({ district_type, government_name });

describe('isWaterDistrictOfficial', () => {
  it('matches every naming form the live LA County list uses', () => {
    const boards = [
      'Water Replenishment District of Southern California, California, US',
      'West Basin Municipal Water District, California, US',
      'Las Virgenes Municipal Water District, California, US',
      'Santa Clarita Valley Water Agency, California, US',
      'Antelope Valley-East Kern Water Agency, California, US',
      'La Habra Heights County Water District, California, US',
      'Pico Water District, California, US',
      'Kinneloa Irrigation District, California, US',
      'South Montebello Irrigation District, California, US',
    ];
    for (const name of boards) {
      expect(isWaterDistrictOfficial(row(name)), name).toBe(true);
    }
  });

  it('does not swallow the city of Waterford — a real CA browse area', () => {
    // A bare /water/ would hide an entire city's officials.
    expect(isWaterDistrictOfficial(row('Waterford, California, US'))).toBe(false);
  });

  it('leaves other special districts alone', () => {
    const kept = [
      'Altadena Library District, California, US',
      'Beach Cities Health District, California, US',
      'Westfield Recreation and Park District, California, US',
      'Wrightwood Community Services District, California, US',
      'Los Angeles Community College District, California, US',
      'Los Angeles, California, US',
    ];
    for (const name of kept) {
      expect(isWaterDistrictOfficial(row(name)), name).toBe(false);
    }
  });

  it('needs the body word, not just the water word', () => {
    expect(isWaterDistrictOfficial(row('Water Valley, Mississippi, US'))).toBe(false);
  });

  it('keeps a school board even when its place is named Water Valley', () => {
    // The name alone matches; district_type SCHOOL is what saves it.
    expect(isWaterDistrictOfficial(row('Water Valley School District, Mississippi, US', 'SCHOOL'))).toBe(false);
  });

  it('does not pair the water word with a body word from a LATER name segment', () => {
    // [^,]* holds the match inside one segment of "<name>, <state>, <country>".
    // Without it, a place called Water Valley sitting inside any district-named
    // segment would match.
    expect(isWaterDistrictOfficial(row('Water Valley, Shasta Utility District, US'))).toBe(false);
  });

  it('is false for a missing or empty row', () => {
    expect(isWaterDistrictOfficial(null)).toBe(false);
    expect(isWaterDistrictOfficial({})).toBe(false);
  });
});

describe('withoutWaterDistricts', () => {
  it('drops the water rows and keeps the rest in order', () => {
    const list = [
      row('Los Angeles, California, US'),
      row('Pico Water District, California, US'),
      row('Los Angeles County, California, US'),
      row('Kinneloa Irrigation District, California, US'),
    ];
    const kept = withoutWaterDistricts(list);
    expect(kept.map((p) => p.government_name)).toEqual([
      'Los Angeles, California, US',
      'Los Angeles County, California, US',
    ]);
  });

  it('returns the SAME array when nothing matched, so downstream memos do not churn', () => {
    const list = [row('Los Angeles, California, US')];
    expect(withoutWaterDistricts(list)).toBe(list);
  });

  it('passes a null list straight through — a browse in flight is not an empty result', () => {
    expect(withoutWaterDistricts(null)).toBe(null);
  });
});

// Position names below are the real strings the live API returns for the
// 2026 LA County General (POST /essentials/browse/elections-by-area, 06037),
// read on 2026-12-07.
const race = (position_name, district_type = 'LOCAL') => ({ position_name, district_type });

describe('isWaterDistrictRace', () => {
  it('matches the water and irrigation races on the LA County ballot', () => {
    const races = [
      'Antelope Valley-East Kern Water Agency Board - Division 1',
      'Crescenta Valley Water District Board',
      'Foothill Municipal Water District Board - Division 2',
      'La Puente Valley County Water District Board',
      'Palmdale Water District Board - Division 2',
      'Walnut Valley Water District Board - Division 5 (Unexpired Term)',
      'Water Replenishment District of Southern California Board - Division 3',
      'La Cañada Irrigation District Board - Division 4',
    ];
    for (const n of races) expect(isWaterDistrictRace(race(n)), n).toBe(true);
  });

  it('leaves school and city races on the ballot', () => {
    const kept = [
      ['ABC Unified School Board - Trustee Area 2', 'SCHOOL'],
      ['Acton-Agua Dulce Unified School Board - Trustee Area 1', 'SCHOOL'],
      ['Alhambra City Council District 1', 'LOCAL'],
      ['Los Angeles Community College District Board - Seat 2', 'SCHOOL'],
    ];
    for (const [n, dt] of kept) expect(isWaterDistrictRace(race(n, dt)), n).toBe(false);
  });

  it('does not hide a council race in a city called Waterford', () => {
    expect(isWaterDistrictRace(race('Waterford City Council District 1'))).toBe(false);
  });
});

describe('withoutWaterRaces', () => {
  it('drops the water races and keeps the election', () => {
    const elections = [{
      election_name: '2026 LA County General',
      races: [
        race('Alhambra City Council District 1'),
        race('Crescenta Valley Water District Board'),
        race('ABC Unified School Board - Trustee Area 2', 'SCHOOL'),
      ],
    }];
    const out = withoutWaterRaces(elections);
    expect(out[0].races.map((r) => r.position_name)).toEqual([
      'Alhambra City Council District 1',
      'ABC Unified School Board - Trustee Area 2',
    ]);
  });

  it('drops an election left with no races at all', () => {
    const out = withoutWaterRaces([{ election_name: 'X', races: [race('Pico Water District Board')] }]);
    expect(out).toEqual([]);
  });

  it('does not mutate the election it filters', () => {
    const elections = [{ races: [race('A City Council'), race('Pico Water District Board')] }];
    withoutWaterRaces(elections);
    expect(elections[0].races).toHaveLength(2);
  });

  it('returns the SAME array when no race matched', () => {
    const elections = [{ races: [race('Alhambra City Council District 1')] }];
    expect(withoutWaterRaces(elections)).toBe(elections);
  });

  it('passes a null list straight through', () => {
    expect(withoutWaterRaces(null)).toBe(null);
  });
});
