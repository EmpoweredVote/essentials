import { describe, it, expect } from 'vitest';
import {
  isWaterDistrictOfficial, withoutWaterDistricts,
  isWaterDistrictRace, withoutWaterRaces,
  isAppointedCareerStaff, withoutHiddenOfficials,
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

// ---------------------------------------------------------------------------
// Appointed career-staff municipal officers.
//
// Every row below was measured on 2026-12-09 — the five hidden ones and the
// "must stay" rows from essentials.offices / current_office_holders on prod,
// the LA row from POST /essentials/browse/by-area {"geo_id":"0644000"}.
// No invented officials.
// ---------------------------------------------------------------------------
const staff = (office_title, district_type, is_elected) => ({
  office_title, district_type, is_elected,
});

describe('isAppointedCareerStaff', () => {
  it('matches all five appointed career-staff officers in the corpus', () => {
    const hidden = [
      ['City Clerk', 'LOCAL_EXEC'],          // Patrice Lattimore, Los Angeles CA
      ['City Administrator', 'LOCAL_EXEC'],  // Carmen Chu, San Francisco CA
      ['City Administrator', 'LOCAL_EXEC'],  // Raymond C. Lee III, Portland OR
      ['City Manager', 'LOCAL'],             // Yi-An Huang, Cambridge MA
      ['City Manager', 'LOCAL'],             // Thomas A. Golden, Jr., Lowell MA
    ];
    for (const [title, dt] of hidden) {
      expect(isAppointedCareerStaff(staff(title, dt, false)), title).toBe(true);
    }
  });

  it('keeps every ELECTED city clerk — the /clerk/ trap', () => {
    // ~36 seated City Clerks are elected (offices.is_appointed_position false,
    // so the payload serves is_elected true). A bare /clerk/ would hide them all.
    expect(isAppointedCareerStaff(staff('City Clerk', 'LOCAL_EXEC', true))).toBe(false);
    expect(isAppointedCareerStaff(staff('City Clerk', 'LOCAL', true))).toBe(false);
    expect(isAppointedCareerStaff(staff('Ellettsville Town Clerk/Treasurer', 'LOCAL_EXEC', true))).toBe(false);
  });

  it('keeps elected court clerks, which a bare /clerk/ would eat', () => {
    const courtClerks = [
      ['Circuit Court Clerk', 'JUDICIAL'],
      ['Clerk of the Circuit Court', 'COUNTY'],
      ['Clerk of Superior Court', 'COUNTY'],
      ['County Clerk', 'COUNTY'],
      ['Clerk of the District Court', 'COUNTY'],
    ];
    for (const [title, dt] of courtClerks) {
      expect(isAppointedCareerStaff(staff(title, dt, true)), title).toBe(false);
    }
  });

  it('keeps an officeholder APPOINTED to fill a vacancy in an ELECTIVE office', () => {
    // 16 seated rows carry the appointed flag on a genuinely elective local
    // office. Hiding a sitting Mayor would be the worst possible outcome here:
    // the office is elective, only this holder arrived by appointment.
    const elective = [
      ['Mayor', 'LOCAL_EXEC'],            // Jim Akers
      ['Mayor', 'LOCAL'],                 // Erik R. Gitschier
      ['Councilor', 'LOCAL'],             // Edén López
      ['City Council Member', 'LOCAL'],   // Austin Anderson
      ['Council Member, Ward 2', 'LOCAL'],// Kara Kelley
      ['City Attorney', 'LOCAL_EXEC'],    // Robert L. Taylor
      ['Controller', 'LOCAL_EXEC'],       // Greg Wagner
    ];
    for (const [title, dt] of elective) {
      expect(isAppointedCareerStaff(staff(title, dt, false)), title).toBe(false);
    }
  });

  it('keeps appointed APPELLATE JUSTICES — the tier gate, not the title', () => {
    // 8 of these sit in the LA County browse payload with is_elected false.
    expect(isAppointedCareerStaff(
      staff('Associate Justice, 2nd District Court of Appeal, Division 3', 'JUDICIAL', false),
    )).toBe(false);
  });

  it('keeps the federal Cabinet, every one of which is an appointed office', () => {
    for (const title of ['Secretary of Labor', 'Secretary of Homeland Security',
      'Administrator of the Small Business Administration', 'EPA Administrator']) {
      expect(isAppointedCareerStaff(staff(title, 'NATIONAL_EXEC', false)), title).toBe(false);
    }
  });

  it('does not read the unreliable politician-level is_appointed flag', () => {
    // The payload serves BOTH. `is_elected` is !offices.is_appointed_position;
    // `is_appointed` is politicians.is_appointed, and Carmen Chu carries
    // is_appointed FALSE on an appointed office. Reading it would miss her.
    const chu = { ...staff('City Administrator', 'LOCAL_EXEC', false), is_appointed: false };
    expect(isAppointedCareerStaff(chu)).toBe(true);
  });

  it('needs the role word, not just the civic unit word', () => {
    expect(isAppointedCareerStaff(staff('City Treasurer', 'LOCAL_EXEC', false))).toBe(false);
  });

  it('handles a missing row', () => {
    expect(isAppointedCareerStaff(null)).toBe(false);
    expect(isAppointedCareerStaff({})).toBe(false);
  });
});

describe('withoutHiddenOfficials', () => {
  const clerk = staff('City Clerk', 'LOCAL_EXEC', false);
  const mayor = staff('Mayor', 'LOCAL_EXEC', false);
  const waterRow = { district_type: 'LOCAL', government_name: 'Pico Water District, California, US' };

  it('removes BOTH hidden classes in one pass', () => {
    const out = withoutHiddenOfficials([mayor, clerk, waterRow]);
    expect(out).toEqual([mayor]);
  });

  it('returns the SAME array when nothing matched', () => {
    const list = [mayor];
    expect(withoutHiddenOfficials(list)).toBe(list);
  });

  it('passes a non-array straight through', () => {
    expect(withoutHiddenOfficials(null)).toBe(null);
  });

  it('does not mutate the list it filters', () => {
    const list = [mayor, clerk];
    withoutHiddenOfficials(list);
    expect(list).toHaveLength(2);
  });
});
