/**
 * Building image mapping for Essentials tier sections.
 * Federal: always the real US Capitol photo (Supabase Storage).
 * State: curated wide panoramic banner per state (Supabase Storage); all 50 states
 *   covered. States without a panorama return null — SectionBanner.jsx renders the
 *   graceful tier-gradient fallback.
 * Local: curated banner art for select cities (Supabase Storage); uncurated cities
 *   return null and fall back to the same tier gradient.
 */

import { unincorporatedLabel } from './localityLabel';

/** Map of state abbreviation → kebab-case file stem for state capitol images */
const STATE_CAPITOLS = {
  AL: 'alabama',
  AK: 'alaska',
  AZ: 'arizona',
  AR: 'arkansas',
  CA: 'california',
  CO: 'colorado',
  CT: 'connecticut',
  DE: 'delaware',
  FL: 'florida',
  GA: 'georgia',
  HI: 'hawaii',
  ID: 'idaho',
  IL: 'illinois',
  IN: 'indiana',
  IA: 'iowa',
  KS: 'kansas',
  KY: 'kentucky',
  LA: 'louisiana',
  ME: 'maine',
  MD: 'maryland',
  MA: 'massachusetts',
  MI: 'michigan',
  MN: 'minnesota',
  MS: 'mississippi',
  MO: 'missouri',
  MT: 'montana',
  NE: 'nebraska',
  NV: 'nevada',
  NH: 'new-hampshire',
  NJ: 'new-jersey',
  NM: 'new-mexico',
  NY: 'new-york',
  NC: 'north-carolina',
  ND: 'north-dakota',
  OH: 'ohio',
  OK: 'oklahoma',
  OR: 'oregon',
  PA: 'pennsylvania',
  RI: 'rhode-island',
  SC: 'south-carolina',
  SD: 'south-dakota',
  TN: 'tennessee',
  TX: 'texas',
  UT: 'utah',
  VT: 'vermont',
  VA: 'virginia',
  WA: 'washington',
  WV: 'west-virginia',
  WI: 'wisconsin',
  WY: 'wyoming',
};

/** US Census FIPS state code (the 2-digit prefix of a geo_id) → 2-letter abbreviation. */
export const STATE_FIPS_TO_ABBREV = {
  '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA', '08': 'CO', '09': 'CT',
  '10': 'DE', '11': 'DC', '12': 'FL', '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL',
  '18': 'IN', '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME', '24': 'MD',
  '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS', '29': 'MO', '30': 'MT', '31': 'NE',
  '32': 'NV', '33': 'NH', '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND',
  '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI', '45': 'SC', '46': 'SD',
  '47': 'TN', '48': 'TX', '49': 'UT', '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV',
  '55': 'WI', '56': 'WY',
};

/**
 * Derive a 2-letter state abbreviation from a Census geo_id's FIPS prefix.
 * Census place/county/SLD geo_ids are FIPS-prefixed (first 2 digits = state FIPS),
 * so the geo_id is authoritative for the state regardless of any URL param — this
 * prevents a stale/contradictory `browse_state` from mislabeling real officials.
 * @param {string} geoId e.g. "0644000" (Los Angeles, CA) → "CA", "06037" → "CA"
 * @returns {string|null} 2-letter abbreviation, or null if not derivable
 */
export function stateAbbrevFromGeoId(geoId) {
  const s = String(geoId || '').trim();
  if (!/^\d{2}/.test(s)) return null;
  return STATE_FIPS_TO_ABBREV[s.slice(0, 2)] || null;
}

/** Reverse map: lowercase full state name → abbreviation (derived from STATE_CAPITOLS) */
const STATE_NAME_TO_ABBREV = Object.fromEntries(
  Object.entries(STATE_CAPITOLS).map(([abbrev, stem]) => [
    stem.replace(/-/g, ' '),  // "new-york" → "new york"
    abbrev,
  ])
);

// US Capitol from the Capitol Reflecting Pool (Wikimedia Commons) —
//   federal - Panorama at the Capitol Reflecting Pool (September 2023) 02 | DiscoA340 | CC BY-SA 4.0 [leveled]
// Leveled 0.6° and cropped to 1700x540 with a thin water strip anchoring the bottom
// (operator-selected 2026-07-03). v2 filename busts the CDN cache on the old path.
const FEDERAL_IMAGE = 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/national/us-capitol-banner-v2.jpg';

// Curated standalone-city banner art (cities/<slug>.jpg in Storage, D-05) +
// LA-county skylines (la_county/building_photos/<geoid>.jpg). Attribution
// (Wikimedia Commons) - title | author | license:
//
// ⚠ PUBLISHING SURFACE: Treasury Tracker transcribes these attribution comments
// into user-visible per-image credit lines on its site (see TT's
// ESSENTIALS-TEAM-NOTE-banner-attribution-2026-07-29). Treat every
// "title | author | license" line as public copy: a wrong author here is a
// wrong author displayed publicly, and swapping a banner's SOURCE IMAGE
// without updating this block (and telling TT) leaves the old photographer
// credited. Verify the author on the Commons File: page, not by filename —
// near-identical filenames can belong to different photographers (the RI
// comma-twin, fixed in bb2b05ba, is the canonical example).
//
// HOW THE LICENCE FIELD IS READ (scripts/lib/bannerCredit.mjs):
//   <licence> [<modification>] (<note>)
// <licence> is the complete identifier, "CC BY-SA 3.0 US" included. [<modification>] is an
// edit WE made beyond cropping and resizing -- "brightened", "leveled" -- and is published
// beside the credit, because CC BY and CC BY-SA ask for it. Never write an edit in the title
// or in the ( ) note: nobody downstream reads it there, and `npm run banners:json` refuses it.
// A title ending "(cropped)" is the Commons file's own name, not an edit of ours.
//   bloomington - Kirkwood Ave. in Bloomington, IN | Yahala | CC BY-SA 3.0
//   beaverton - Beaverton Central and The Round, Beaverton, Oregon | M.O. Stevens | CC BY 3.0
//   hillsboro - East end of Orenco Station Plaza with MAX train arriving (2016) | Steve Morgan | CC BY-SA 4.0
//   tigard - Downtown Tigard Oregon | M.O. Stevens (Aboutmovies) | Public Domain
//   tualatin - Tualatin Commons daytime | M.O. Stevens (Aboutmovies) | CC BY-SA 3.0
//   forest grove - Christmas Tree Recycling (Pacific Avenue street view, lower band) | Visitor7 | CC BY-SA 3.0
//   sherwood - Railroad St, Sherwood, Oregon | dreid1987 | CC BY 3.0
//   cornelius - Cornelius Civic Center - Oregon.JPG (city hall / public library) | M.O. Stevens | CC BY-SA 3.0
//   [2026-07-05 CA banner audit: 7 LA-county cities moved OFF la_county/building_photos
//    onto cities/<slug>.jpg with fresh licensed Wikimedia sources (operator-certified).
//    Los Angeles + Torrance kept their prior la_county/building_photos shots; Pomona +
//    Carson certified as-is.]
//   long-beach - Long Beach from Queensway Bay | Christophe.Finot | CC BY-SA 2.5
//   glendale - Glendale panorama (from a Griffith Park trail, city + Verdugo Mtns) | KeeganProbably | CC BY 4.0
//   pasadena - Pasadena City Hall (Day) | RBerteig | CC BY 2.0
//   west-covina - West Covina Civic Center | Wikimedia user ASDFGH | CC BY-SA 4.0
//   downey - Oldest operating McDonald's, Downey (Googie arches) | Northwalker | CC0 / Public Domain
//   burbank - Hollywood Burbank Airport & the Verdugo Mountains | Natecation | CC BY-SA 4.0
//   norwalk - Norwalk City Hall | Northwalker | CC0 / Public Domain
//   [2026-07-06 CA batch wave 2: 14 new CA cities added (operator-certified). Banner
//    renders in browse mode off the coverage.js browse_label, so no representing_city
//    dependency. San Diego + the "lower-crop" cities are a second review pass.]
//   san francisco - Downtown skyline from Twin Peaks | Dead.rabbit | CC BY-SA 4.0
//   san jose - Downtown San Jose skyline panorama | XAtsukex | CC BY 3.0
//   sacramento - Tower Bridge & downtown from Old Sacramento | Sydchrismom | CC BY-SA 4.0
//   berkeley - UC Berkeley campus & the Campanile from the hills | 4300streetcar | CC BY 4.0
//   santa monica - Santa Monica Pier & Pacific Wheel after sunset | Erwin Kreijne | CC BY 3.0
//   beverly hills - Rodeo Drive | Jess Hawsor | CC BY-SA 4.0
//   inglewood - SoFi Stadium | Troutfarm27 | CC BY-SA 4.0
//   west hollywood - Pacific Design Center (the 'Blue Whale') | Tony Mariotti | CC BY 2.0
//   lancaster - Antelope Valley California Poppy Reserve | Rennett Stowe | CC BY 2.0
//   hawthorne - SpaceX HQ & Falcon 9 booster | Juan Kulichevsky | CC BY-SA 2.0
//   bellflower - Bellflower City Hall | YonderStone | CC BY-SA 4.0
//   alhambra - San Gabriel Valley streetscape | Sony 1992 | CC0 / Public Domain
//   el monte - El Monte bus station | Oran Viriyincy | CC BY-SA 2.0
//   south gate - Leland R. Weaver Library | ShticktatorTal | CC BY-SA 4.0
//   [2026-07-06 CA batch wave 2b: 6 more certified after a second review pass.]
//   san diego - Downtown skyline across the bay | Mds08011 | CC BY 4.0 [leveled, brightened] (+1.05 deg)
//   fremont - Mission Peak over Lake Elizabeth | Oleg Alexandrov | CC BY-SA 3.0
//   culver city - Historic Culver Theater neon 'Culver' marquee | John Margolies / Library of Congress | Public Domain
//   palmdale - Palmdale vista: Lake Palmdale & the Antelope Valley | G-BDXH | CC0 / Public Domain
//   santa clarita - Six Flags Magic Mountain in the valley hills | Konrad Summers | CC BY-SA 2.0
//   whittier - Uptown Whittier, Greenleaf Avenue | Northwalker | CC0 / Public Domain
//   [2026-07-06 CA batch wave 2c: final 3 (thin-coverage suburbs, best licensed real photo).]
//   gardena - Arthur Lee Johnson Memorial Park 'City of Gardena' monument sign | Jengod | CC BY-SA 4.0
//   compton - Martin Luther King Jr. Memorial (city-seal sculpture), Civic Center | Eric Polk | CC BY 3.0
//   el segundo - Old Town Music Hall, Richmond St | Caterpillar84 | CC BY-SA 4.0
//
// WR-03 FIX (181-REVIEW): each entry now carries a `state` alongside `src` so
// getBuildingImages() can require a state match in addition to the substring
// match on `representingCity`. This prevents same-named-city collisions
// across states (e.g. Sherwood, OR vs. Sherwood, AR; Glendale, CA vs.
// Glendale, AZ) from incorrectly rendering the wrong city's banner.
const CURATED_LOCAL = {
  bloomington: { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bloomington.jpg' },
  beaverton: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/beaverton.jpg' },
  hillsboro: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/hillsboro.jpg' },
  tigard: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/tigard.jpg' },
  tualatin: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/tualatin.jpg' },
  'forest grove': { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/forest-grove.jpg' },
  sherwood: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/sherwood.jpg' },
  cornelius: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/cornelius.jpg' },
  // Oregon Wave 2 city banners (2026-07-06, operator-certified). Licensed
  // Wikimedia Commons; state-scoped 'OR'. Keys are lowercase browse_label form;
  // storage files hyphenated. Hillsboro was re-cropped LOWER (same Steve Morgan
  // Orenco Station photo) to show the plaza ground -- storage overwrite only.
  //   gresham      - Historic civic building & veterans-memorial plaza | SkateOregon | CC BY 4.0
  //   wood village - Wood Village City Hall & Civic Center | Another Believer | CC BY-SA 4.0
  //   maywood park - leafy residential street (Tudor cottage & firs) | Tedder | CC BY 3.0
  //   portland     - Portland Japanese Garden, Heavenly Falls | Daderot | CC0 / Public Domain
  //                  (the majestic Mt. Hood / Mirror Lake shot became the OR STATE banner instead)
  //   troutdale    - 'Troutdale / Gateway to the Gorge' Centennial Arch | Another Believer | CC BY-SA 4.0
  //   fairview(OR) - Fairview Lake, autumn | Finetooth | CC BY-SA 3.0 (in the Fairview array below;
  //                  file is cities/fairview-or.jpg so it does not collide with TX Fairview)
  gresham: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/gresham.jpg' },
  'wood village': { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/wood-village.jpg' },
  'maywood park': { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/maywood-park.jpg' },
  // Portland exists in OR (Japanese Garden) and ME. The ME variant is the
  // Portland skyline that WAS the Maine state banner, moved here when the ME
  // state banner became the Androscoggin riverfront. ME file is portland-me.jpg
  // so it does not collide with OR's cities/portland.jpg.
  portland: [
    { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/portland.jpg' },
    { state: 'ME', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/portland-me.jpg' },
  ],
  troutdale: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/troutdale.jpg' },
  // Bend, OR — RE-CROPPED 2026-07-27. Same photograph, re-cut lower.
  //   bend - Mirror Pond from The Emblem Club (Deschutes at Drake Park) | Spencer Dahl
  //          | CC BY-SA 3.0. Full-width 4510x1433 window of the 4510x2995 original,
  //          band-centred on original row 1950, downscaled 2.65x. Shows the Drake Park
  //          footbridge, the white-columned house, and the pond.
  //
  // ⚠ WHY IT CHANGED — READ BEFORE RE-CROPPING ANY BANNER. The previous crop centred the
  // Three Sisters in the upper third. That was framed against the 1700x540 FILE, but the
  // file is not what renders: SectionBanner used a fixed-height box (h-<120px>,
  // md:h-<180px>) at full width, so object-fit:cover kept only the middle ~44% of the
  // height on desktop — source rows 152-388 of 540. The peaks sat in rows 0-110 and were
  // cut entirely, leaving a wall of trees. The old comment's claim that the peaks land
  // "clear of the render-time gradient" was measuring the wrong frame.
  //
  // The original is 1.506:1, so a 3.148:1 crop keeps 1433 of its 2995 rows. Under the old
  // fixed-height box the visible band covered only 626 of those rows, and the peaks
  // (~699-1060) and pond (~1669-2263) sit ~1300px apart — they could not both be shown, so
  // this crop chose the pond.
  //
  // ⚠ THAT CONSTRAINT IS GONE. SectionBanner became an aspect-ratio box later the same day
  // (see BANNER_ASPECT), so the full 3.148:1 frame is visible and a centre crop would now
  // show the Three Sisters AND the pond together. bend-v2 is a workaround for a bug that no
  // longer exists; re-cropping centred on the original is now a live option, and the
  // pre-existing centre crop is archived at
  // cities/_archive/bend-mirrorpond-centrecrop-pre20260727.jpg. Kept as-is because the pond
  // framing was the operator's explicit choice — revisit, don't assume.
  //
  // Filename is versioned (-v2) deliberately: overwriting cities/bend.jpg in place left a
  // stale copy on the edge cache — the plain URL still served the old 346KB file while a
  // cache-busted request returned the new one. docs/shared-banner-assets.md claims the CDN
  // purges on overwrite; it did not here. Version the filename rather than trusting that.
  // Previous file archived at cities/_archive/bend-mirrorpond-centrecrop-pre20260727.jpg.
  bend: { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bend-v2.jpg' },
  // Madison, WI (2026-07-27). First Wisconsin city banner — WI's only local coverage had
  // been Racine County, and Madison was falling through to the tier-gradient placeholder.
  // State-scoped 'WI' because Madison is a city name in several states.
  //   madison - Downtown skyline across Lake Monona, State Capitol dome centred | John
  //             Benson | CC BY 2.5. Full-width window of the 2408x932 original at vertical
  //             anchor .45, downscaled 1.42x. Chosen over a sharper CC0 aerial of the
  //             isthmus because the aerial's subject is the isthmus SHAPE, which the
  //             middle-44% desktop crop removes; this skyline sits inside the band.
  madison: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/madison.jpg' },
  // Racine County WI cluster (2026-07-28), sourced when the 17 Racine-cluster
  // municipalities joined the landing page. All state-scoped 'WI'. The 'town of X'
  // keys ride the longest-key-first match so the civil towns beat their
  // city/village namesakes ("town of burlington" > "burlington"). No licensed
  // Commons photo exists for North Bay, Elmwood Park, or Raymond (checked
  // 2026-07-28) — those three intentionally fall through to the tier gradient.
  //   racine             - Monument Square, downtown Racine | Jeremy Atherton | CC BY-SA 2.5 (anchor .85)
  //   burlington-wi      - Downtown Historic District, WIS 36 | Royalbroil | CC BY-SA 3.0 (anchor 1.0)
  //   caledonia          - John Collins House (Greek Revival, NRHP) | Jim Roberts (Boscophotos) | CC BY-SA 4.0
  //   mount-pleasant     - Mount Pleasant Village Hall | Alinghi3 | CC BY-SA 3.0/GFDL (anchor .35)
  //   rochester-wi       - Village of Rochester Village Hall | Librerink8 | CC BY-SA 4.0 (anchor .15)
  //   sturtevant         - Western Union Junction Railroad Museum caboose | Znns | CC0
  //   union-grove        - Downtown Union Grove, US 45 | TheCatalyst31 | CC BY-SA 4.0 [brightened] (anchor .7, g.65/b1.12)
  //   waterford-wi       - Downtown Waterford Main St | TCP04 | CC BY 4.0 (anchor .7)
  //   wind-point         - Wind Point Lighthouse at Sunrise panorama | Tunads (Daniel J Simanek) | CC BY 3.0
  //   yorkville          - Yorkville #4 School (NRHP) | Porterhse | CC BY-SA 3.0
  //   town-of-burlington - Burlington Town Hall complex | Wikideas1 | CC0 (anchor 1.0)
  //   town-of-dover      - Dover Town Hall | Wikideas1 | CC0 (anchor .25)
  //   town-of-norway     - Town of Norway Municipal Building | Wikideas1 | CC0
  //   town-of-waterford  - Town of Waterford Municipal Building | Wikideas1 | CC0
  racine: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/racine.jpg' },
  // Racine COUNTY (2026-11-17, operator-certified). Same collision as 'los angeles county'
  // above and found in the same sweep: browsing "Racine County" matched 'racine' by
  // substring and served the CITY's Monument Square. Key length is the fix — 'racine
  // county' (13) is tested before 'racine' (6).
  //
  // Subject: the La Follette inscription carved into the Racine County Courthouse plinth,
  // GREATER THAN ALL IS THE SOVEREIGN POWER OF THE PEOPLE, with downtown behind it. The
  // seat of COUNTY government, which is the Marin precedent (the FLW Civic Center).
  // Carved lettering in frame is established here — Gardena ships a monument sign.
  //
  // 🔴🔴 THE THREE REFUSALS ARE ARITHMETIC, NOT TASTE, AND THE REASON TRANSFERS TO EVERY
  // COURTHOUSE. The desktop band shows SOURCE WIDTH / 6 rows of the original, so Barera's
  // 6000x4000 frame gives the band 1000 of 4000 rows and a twelve-storey Art Deco tower
  // does not fit in 1000: lantern and cornice cut off, no ground, decapitated and floating
  // at once. Kiser's south-east elevation fails worse (1.33:1 source, 58% of its height
  // discarded before the band takes its slice), and his grounds frame puts lawn, clipped
  // shrubs and the staff car park in the band with no courthouse in it at all. The plinth
  // works precisely because it is HORIZONTAL — a 6:1 band wants a subject no taller than
  // about a sixth of the frame's width.
  //
  // ⚠ COMMONS HOLDS NOTHING ELSE FOR THIS COUNTY, checked 2026-11-17 so the next person
  // does not repeat the sweep: Cliffside and Quarry Lake county parks, the Root River,
  // Tichigan, Wind Lake and the county's farmland return no licensed file over 1700px
  // wide. Category:Racine County, Wisconsin holds TWELVE files, and its three usable ones
  // are already the Dover, Norway and Yorkville town banners. If this frame is ever
  // replaced the next pool is Unsplash, not another Commons sweep.
  // ⚠ Two things to know about the frame: a shadow crosses the inscription at centre-right,
  // accepted at review; and the storefronts behind are the same downtown as cities/racine.jpg
  // a block away — the Kitsap call, where the county's own seat is what the county looks like.
  //   racine county - "Greater than all is the sovereign power of the people" (Robert M. La
  //                   Follette), inscription at the Racine County Courthouse | Tim Kiser | CC BY-SA 4.0
  'racine county': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/racine-county.jpg' },
  burlington: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/burlington-wi.jpg' },
  caledonia: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/caledonia.jpg' },
  'mount pleasant': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/mount-pleasant.jpg' },
  rochester: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/rochester-wi.jpg' },
  sturtevant: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/sturtevant.jpg' },
  'union grove': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/union-grove.jpg' },
  waterford: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/waterford-wi.jpg' },
  'wind point': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/wind-point.jpg' },
  yorkville: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/yorkville.jpg' },
  'town of burlington': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/town-of-burlington.jpg' },
  // Dover/Norway chips read plain (no namesake conflict) so their banner keys
  // are plain too; storage paths keep the town-of- filenames.
  dover: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/town-of-dover.jpg' },
  norway: { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/town-of-norway.jpg' },
  'town of waterford': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/town-of-waterford.jpg' },
  // Wisconsin COUNTY banner (2026-07-29 Dane County seed; third county-tier
  // CURATED_LOCAL key after Pima + Riverside). Reads as Dane County the place —
  // the Driftless Area along the Ice Age National Scenic Trail near Berry
  // (western Dane County), deliberately NOT the Capitol/Lake Monona skyline that
  // is Madison the city's banner. Key is 'dane county' to match coverage.js
  // browse_label 'Dane County'; storage file is hyphenated.
  //   dane county - Driftless Area banner, Ice Age Trail near Berry | Corey Coyle | CC BY 3.0
  'dane county': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/dane-county.jpg' },
  // Colorado Springs + El Paso County (2026-08-21, operator-certified). Licensed
  // Wikimedia Commons; state-scoped 'CO'. Both certified in the 6:1 DESKTOP band
  // (rows 128-411 of 540), not on the full frame.
  //
  // Neither is a skyline, deliberately. The Colorado STATE banner is the Denver
  // skyline backed by snowcapped Front Range peaks, and a Colorado Springs
  // downtown shot renders as that same composition one tier down the same page.
  // The strongest such candidate (Downtown Colorado Springs by David Shankbone,
  // CC BY-SA 3.0) was rejected on that adjacency alone, not on quality.
  //
  // El Paso County reads as the COUNTY the place — the Calhan Paint Mines, a
  // county-owned park on unincorporated ground out east — deliberately not the
  // red rock that is Colorado Springs the city's banner. Same split as Dane
  // County vs Madison above. Key matches the backend browse_label 'El Paso
  // County'; the storage file carries a -co suffix because El Paso County also
  // exists in Texas and would otherwise collide on the shared cities/ path.
  //   colorado springs - Garden of the Gods partial pano (Cheyenne Mountain at right) | WolfmanSF | CC BY-SA 4.0
  //   el paso county   - Calhan Paint Mines Archeological District, Pillars on the Rim | MElizabethTill | CC BY-SA 4.0
  'colorado springs': { state: 'CO', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/colorado-springs.jpg' },
  'el paso county': { state: 'CO', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/el-paso-county-co.jpg' },
  // Asheville, NC (2026-08-23, operator-certified). NC deep-seed wave 3 seated
  // Asheville's 7 city and Buncombe County's 10 elected officials, so the city
  // needed a banner.
  //
  // Certified in the 6:1 DESKTOP band (rows 128-411 of 540), never on the full
  // frame. Native 2400x1350 (1.78:1) -> crop 2400x762 -> 1700x540, a DOWNSCALE,
  // so nothing is upscaled.
  //
  // ADJACENCY: North Carolina's STATE banner is the Charlotte uptown skyline,
  // and the rule of thumb "so avoid a skyline for the city" gives the WRONG
  // answer here. Read the composition, not the label. Charlotte's frame is a
  // CLOSE, GROUND-LEVEL view with buildings filling it. The two candidates that
  // actually repeated that composition were the Pack Square pair -- Asheville
  // City Hall and the Buncombe County Courthouse shot from the square
  // (DiscoA340, CC BY-SA 4.0, two panoramas) -- which are close ground-level
  // civic buildings, and which additionally shipped bare February trees across
  // half the band and a blown-flat sky. This frame is an ELEVATED view where the
  // Blue Ridge dominates and downtown sits mid-distance, so it does not echo
  // Charlotte at all. City Hall's tiled ziggurat roof is visible left of centre.
  //
  // Also rejected: a downtown aerial panorama at sunset (WillThomas, CC BY 4.0,
  // 8192x2716) -- the best-looking frame and by far the best source, refused
  // only because the pipeline asks for daytime, consistent with the 50 live
  // state panoramas.
  //
  // Licence note: this is a Flickr photo mirrored to Commons, CC BY 2.0, author
  // verified on the Commons File: page rather than from the filename.
  //   asheville - Asheville Skyline from Beaucatcher Mountain, August 2023 - 1 | Bill McMannis | CC BY 2.0
  asheville: { state: 'NC', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/asheville.jpg' },
  // Durham, NC (2026-08-23, operator-certified). NC deep-seed wave 2 seated
  // Durham's 15 elected officials; this is wave 2b's banner for them.
  //
  // Certified in the 6:1 DESKTOP band (rows 128-411 of 540). Native 13300x2800
  // (4.75:1) is WIDER than the 3.148:1 target, so the crop is horizontal only and
  // no sky or foreground is lost.
  //
  // 🔴 DURHAM IS THE FIRST CITY THAT HAD TO CLEAR TWO BANNERS, and both of its
  // obvious framings were already spent. Compare COMPOSITIONS, not subject nouns:
  //   NC state    = Charlotte uptown -> close, ground-level, buildings fill frame
  //   Asheville   = Beaucatcher Mtn  -> elevated, mountains dominate
  // So a Durham downtown close-up repeats Charlotte, and an elevated-over-hills
  // view repeats Asheville. This frame is a WIDE LOW-RISE cityscape with sky and
  // foliage, which is neither, and it carries four Durham landmarks at once: DPAC,
  // the Lucky Strike water tower, the smokestack, and the Durham Bull.
  //
  // 🔴 REJECTED, and worth recording because it was the FIRST-CHOICE SUBJECT: the
  // American Tobacco Campus courtyard (DiscoA340, CC BY-SA 4.0, 9152x2800) is the
  // best-looking frame of the nine sourced. It fails the people test on a
  // MEASUREMENT, not on taste -- its pedestrians are ~67 px tall in the 1700x540
  // asset, ~51 px as rendered, against an accepted precedent of 10-20 px
  // silhouettes (Travis County). At that scale they are identifiable individuals
  // on a government banner. If that test is ever read as "presence is fine at any
  // scale", that frame is the strongest candidate for Durham by a clear margin.
  //
  // Also rejected: a DPAC panorama (cleanest frame, but an anonymous white modern
  // building, a lamppost through the left third, and a flat lawn in the lower
  // band) and six others on clutter, band fit, or overcast light.
  //   durham - Panorama on Corcoran Street, Durham (April 2023) | DiscoA340 | CC BY-SA 4.0
  durham: { state: 'NC', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/durham.jpg' },
  // Charlotte, NC (2026-09-17, operator-certified). Knight NC-3 seated Charlotte's
  // 12 city and Mecklenburg County's 16 elected officials, so the city needed a
  // banner.
  //
  // 🔴🔴 CHARLOTTE IS THE FIRST CITY THAT IS ALREADY ITS OWN STATE'S SUBJECT.
  // `states/NC.jpg` IS the Charlotte uptown skyline (Bruce Emmerling, CC BY-SA
  // 4.0), so the state/capital collision that Austin resolved by moving the
  // skyline down to cities/austin.jpg was live here before this key existed.
  // Resolved the OTHER way, as Nevada did with the Strip and the Welcome sign:
  // the state panorama is untouched and the city takes a different composition.
  //
  // The measurement that makes that honest: read in the 6:1 DESKTOP BAND (rows
  // 128-411 of 540), the state asset CUTS THE TOWER CROWNS OFF. What a desktop
  // visitor sees there is a parking deck, mid-rise offices and trees at close,
  // ground-level range -- not a recognisable Charlotte skyline. This frame is
  // distant and elevated with the Bank of America crown and the Duke Energy
  // wedge both whole, so the two do not repeat each other.
  //
  // 🔴 CHARLOTTE NEEDED THE FOURTH DISTINCT NC COMPOSITION, and Durham had
  // already spent the third. Compare compositions, never subject nouns:
  //   NC state  = Charlotte uptown  -> close, ground-level, buildings fill frame
  //   Asheville = Beaucatcher Mtn   -> elevated, mountains dominate
  //   Durham    = Corcoran Street   -> wide low-rise with sky and foliage
  //   Charlotte = this frame        -> distant elevated skyline, crowns whole
  //
  // 🔴 THE ANCHOR COULD NOT FIX THIS FRAME; A NARROWER CROP COULD -- the same
  // correction states/CA.jpg needed. The source is 2.90:1, NARROWER than the
  // 3.148:1 target, so a full-width crop leaves only 105 rows of vertical slack:
  // sliding the anchor from 0.55 to 1.0 moved the band about 19 rendered pixels
  // and the skyline stayed marooned under two-thirds of empty sky. Cropping to
  // 3000 px wide raises the slack to 385 rows. Crop = centre 3000x953 at the
  // BOTTOM edge, then LANCZOS to 1700x540 -- a 0.57x DOWNSCALE, nothing enlarged.
  //
  // People test: passes because there are no people. At 2x zoom the lower band
  // holds buildings and one tree.
  //
  // ⚠ ITS ONE WEAKNESS IS AGE: April 2014, so a construction crane stands in the
  // right third and towers finished since are absent. The most CURRENT frame
  // found (Wesley Heights connector, February 2024, City Dweller 2, CC BY-SA
  // 4.0) was the closest runner-up and was refused on clutter -- parked cars,
  // utility poles, bare winter trees and a crane across the lower band. If this
  // key is ever revisited for currency, start there.
  //
  // Also refused, of 27 candidates rendered in the band: the CC0 "Skyline of
  // Charlotte 2016" (best licence found -- a highway overpass and a lamp
  // standard cross the band and the crowns are cut at every anchor); "2010
  // Charlotte Skyline", which MEASURES GREYSCALE at channel spread 4.7 of 255
  // against this frame's 56.4; "Panorama bank of america", which is the STADIUM
  // full of a crowd, not the bank; the Crowders Mountain view, which is the
  // Asheville composition with Charlotte unreadable on the horizon; and Bruce
  // Emmerling's own 2021 uptown frame, which repeats his state-banner
  // composition at close ground level with people in it.
  //
  // 🔴 match:'exact' is LOAD-BEARING. Substring matching would hand this banner
  // to CHARLOTTESVILLE, VA -- 'charlottesville'.includes('charlotte') is true.
  // The NC state scope blocks it today, but getBuildingImages() treats a
  // missing/unknown caller state as match-allowed, so the flag is the real guard.
  //
  // Surfacing: Charlotte's 12 city offices carry representing_city = 'Charlotte',
  // so this resolves from an ordinary address search. Mecklenburg County's 16
  // offices leave it NULL -- the same shape as Buncombe and Durham -- so a county
  // banner would need a browse_label entry, and there is deliberately none.
  //
  // A NEW key needs no -v2: the stale-CDN rule applies to OVERWRITES.
  // cities/charlotte.jpg had never been written. sha256 verified identical on
  // BOTH the plain and a cache-busted URL rather than trusting HTTP 200.
  //   charlotte - Charlotte Skyline (Panoramio), 10 April 2014 | James Willamor | CC BY-SA 3.0
  charlotte: { state: 'NC', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/charlotte.jpg' },

  // South Carolina city banners (Knight slice 7, stage 5b; operator-certified
  // 2026-09-21). THE FIRST TWO BANNERS TO CARRY A `focus` -- see below.
  //
  // Adjacency: states/SC.jpg is the Arthur Ravenel Bridge, and unlike states/CA
  // and states/NC its credit is accurate in the band -- the bridge really is what
  // a desktop visitor sees. Read there it is a DISTANT, EYE-LEVEL view ACROSS
  // OPEN WATER of one engineered structure, low horizon, big sky. Both cities
  // were chosen against that composition, not against the words "bridge" or
  // "water": Columbia is a building filling the frame at ground level, and
  // Myrtle Beach is a ground-level wall of high-rises. The beachfront panoramas
  // were the obvious Myrtle Beach pick and were REFUSED for exactly this reason
  // -- a low horizon across open water is the state banner's own composition one
  // tier down.
  //
  // 🟢 WHY THESE CARRY A `focus`, AND WHAT IT BOUGHT
  // Both subjects are TALL, and the centre band cut the identifying feature off:
  // Columbia lost its dome, Myrtle Beach its SkyWheel. Anchoring the asset lower
  // fixed desktop and threw the feature out of the ASSET, which mobile shows 96.9%
  // of. The focus separates the two decisions -- the asset is now the best full
  // frame (dome whole, SkyWheel whole) and the desktop band is aimed at the part
  // that reads at 6:1 (the colonnade; the hotels and the pier). Operator direction,
  // 2026-09-21: "build from the bottom of the picture ... we will see the columns
  // more than the dome."
  // ⚠ The focus values are not guesses. Each was solved from the approved
  // vertical_anchor 0.70 band and then VERIFIED by rendering the retargeted band
  // and comparing it against the approved one.
  //
  // Refusals worth keeping, because the reasons transfer:
  //   * Columbia's only ready-made 7:1 Wikivoyage banner is the STATUE OF STROM
  //     THURMOND, not the building -- a contested political monument is the wrong
  //     subject for a civic banner, and it measures colour spread 10.5 of 255
  //     against this frame's 109.7, close to greyscale.
  //   * Myrtle Beach's Ocean Boulevard street scene is the strongest "this is
  //     Myrtle Beach" frame after the winner and fails the PEOPLE TEST outright --
  //     pedestrians fill the near foreground as identifiable individuals.
  //   * "Panorama of the Myrtle Beach Beachfront 2" is 16382x2936; cropped to
  //     3.148:1 and banded it is ENTIRELY SKY. A very wide source is not
  //     automatically a good banner -- it can lose its own subject.
  //
  // People test on the shipped Myrtle Beach frame: figures on the pier and beach
  // measure ~7-10px in the 1700x540 asset, inside Durham's 10-20px bound; at
  // vertical_anchor 0.80 a full beach crowd with umbrellas enters and it fails.
  // Columbia has no people in frame at all.
  //
  // match:'exact' on both. "Columbia" is a city name in KY, MS, SD and TN as well
  // as SC, and West Columbia SC sits across the river; "Myrtle Beach" is a
  // substring of NORTH Myrtle Beach, a separate municipality up the coast.
  //
  // Surfacing: both cities' offices carry representing_city, so these resolve from
  // an ordinary address search. Richland and Horry county offices leave it NULL,
  // so neither county has a banner and none is implied.
  //
  // A NEW key needs no -v2: the stale-CDN rule applies to OVERWRITES. Neither key
  // had been written. sha256 verified identical on BOTH the plain and a
  // cache-busted URL rather than trusting HTTP 200, with a nonexistent-key control
  // that failed as required.
  //   columbia - 2018 South Carolina State House (cropped) | Farragutful | CC BY-SA 4.0
  columbia: { state: 'SC', match: 'exact', focus: '50% 82%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/columbia.jpg' },
  //   myrtle beach - Myrtle Beach, SC, USA (Panoramio), 12 October 2012 | James Willamor | CC BY-SA 3.0
  'myrtle beach': { state: 'SC', match: 'exact', focus: '50% 84%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/myrtle-beach.jpg' },

  // Lexington (Knight slice 13, stage KY-5b; operator-certified 2026-09-26).
  //
  // ADJACENCY: states/KY.jpg is the LOUISVILLE skyline across the Ohio, and like
  // states/SC -- and unlike states/CA and states/NC -- its credit is ACCURATE IN
  // THE BAND: the skyline really is what a desktop visitor sees, checked before
  // anything was chosen. Read there it is a DISTANT, EYE-LEVEL view ACROSS OPEN
  // WATER, buildings filling the middle at mid-distance. That refused the three
  // widest Lexington candidates, including an 11503x2665 downtown panorama, on
  // COMPOSITION rather than on the word "skyline". Lexington is the first KY city
  // banner, so this is the only adjacency it had to clear.
  //
  // The chosen frame is the opposite composition: rolling Bluegrass pasture, no
  // water, no buildings at mid-distance, subject spread as a HORIZONTAL BAND so
  // it survives the crop.
  //
  // 🔴 THE `focus` IS LOAD BEARING, NOT COSMETIC. At the centred cut the barn and
  // the sky fall outside the desktop window and a heavy dark fence rail dominates
  // the bottom third -- the Bend defect. At '50% 30%' the band measures luminance
  // 116.0 and channel spread 27.3, against 89.6 and 20.6 centred: it reads better
  // AND measures better.
  //
  // ⚠ The Commons "original", File:Spendthrift Farm (28380511168).jpg, is 3456x4608
  // PORTRAIT and useless for a banner. The "(cropped)" derivative is the usable
  // file. Preferring the original would have been wrong here.
  //
  // match:'exact' because Lexington is a city name in MA, NC, SC, VA and NE as
  // well, and Lexington County SC is a live browse label. Verified by running the
  // matcher, not by reasoning about it.
  //
  // A NEW key needs no -v2. sha256 verified identical on BOTH the plain and a
  // cache-busted URL, with a nonexistent-key control that failed as required.
  //   lexington - Spendthrift Farm | Erin Aiken (atthepaddock.com) | CC BY 2.0
  lexington: { state: 'KY', match: 'exact', focus: '50% 30%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lexington.jpg' },

  // Aberdeen (Knight slice 15, stage SD-5; operator-certified 2026-09-28).
  //
  // ADJACENCY: states/SD.jpg is MOUNT RUSHMORE, and its credit is ACCURATE IN THE
  // BAND -- checked before anything was chosen, the fifth time this has had to be
  // verified rather than assumed (states/CA and states/NC fail it; SC, KY and now
  // SD pass). Read in the 6:1 band it is a CLOSE, UPWARD view of ONE pale
  // monumental mass filling the frame against flat blue sky. That refused the
  // Milwaukee Road depot and the ready-made Wikivoyage banner on COMPOSITION --
  // both are close low-angle views of a single mass against sky -- not on the
  // subject noun. Aberdeen is the first SD city banner, so this was the only
  // adjacency to clear.
  //
  // The chosen frame is the opposite composition: an EYE-LEVEL street view with
  // receding perspective, Main Street looking north to the Brown County
  // Courthouse, its clock tower centred among the downtown brick blocks. It is
  // also the building whose commission SD-4 seated.
  //
  // THE CROP WAS REVISED AFTER THE FIRST APPROVAL, and the reason generalises.
  // The first version used the whole 2016px width, centred, no focus. Its DESKTOP
  // band was clean -- but the asset below the band still held roadworks, a "ROAD
  // CLOSED" sign and a row of cars, and MOBILE RENDERS 96.9% OF THE ASSET while
  // desktop renders 52.4%. Certifying on the band alone hides what a phone shows:
  // the Bend defect standing on its head. Operator caught it.
  //   crop-width 1700 is the DEEPEST ZOOM THIS SOURCE ALLOWS WITHOUT UPSCALING --
  //     the file is 2016px wide, so 1700 lands at exactly 1.000x, no resampling at
  //     all, and sharper than the 0.843x first version;
  //   vertical-anchor 0.38 is the LOWEST anchor that keeps the asset clean. 0.40
  //     lets a vehicle roof back into the bottom-right corner; measured, not
  //     guessed;
  //   focus 50% 100% recovers the desktop cut that the lower asset would otherwise
  //     lose. "Same desktop cut, different full asset" is impossible -- the band IS
  //     a fixed slice of the asset -- and the focus is the documented answer to it.
  //
  // PEOPLE: one figure stands in the courthouse doorway at ~19px in the 1700x540
  // asset, an indistinct blur with no face or clothing detail. Inside the 10-20px
  // silhouette band Travis County set, far under the ~67px that refused Durham.
  // The deeper zoom enlarged it from ~17px, so it was RE-MEASURED, not carried.
  //
  // A NEW key needs no -v2: the stale-CDN rule applies to OVERWRITES, and this key
  // had never been written -- confirmed with a positive control (states/SD.jpg and
  // cities/columbia.jpg return 200, cities/aberdeen.jpg and a bogus key 400).
  // sha256 verified identical on BOTH the plain and a cache-busted URL, and the
  // shipped file is PIXEL-IDENTICAL to the certified one, max abs difference 0.
  // That assertion earned its keep: it first read 20, because the source had been
  // re-encoded at q95 before processing while the certifier used the original
  // bytes. A generation loss invisible to the eye, caught by the check.
  //
  // Surfacing: Aberdeen's 9 city offices carry representing_city, so this resolves
  // from an ordinary address search. Brown County's 10 offices leave it NULL, so
  // the county has no banner and none is implied.
  //   aberdeen - Aberdeen, South Dakota | H2O2 at English Wikipedia | Public domain
  aberdeen: { state: 'SD', match: 'exact', focus: '50% 100%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/aberdeen.jpg' },

  // Anchorage (operator-certified 2026-10-28). Alaska's first city banner, and the
  // first banner for any Alaska jurisdiction below the state panorama.
  //
  // SOURCING took the pipeline's own route rather than the website search: find one
  // good file, ask THAT file which categories it belongs to, sweep those. The real
  // category is `Category:Anchorage skylines` -- 55 files, 38 of them wide enough
  // and reusable. Guessing category names is the documented time sink.
  //
  // ADJACENCY: states/AK.jpg is a MOUNTAIN WALL over tundra with no built structure
  // in it at all. Read in the 6:1 band it is a horizontal mass of snow peaks above
  // a flat brown plain. That is what refused Paxson Woelber's otherwise lovely
  // golden-hour frame (CC BY-SA 3.0): dark mountain mass over a thin bright
  // foreground is the SAME COMPOSITION as the state band, and the two would read as
  // one picture. Refused on composition, not on the subject noun, and not on
  // quality -- it is the better photograph.
  //
  // 🔴 THE BIGGEST AND NEWEST FILE IN THE CATEGORY IS AN AERIAL AND WAS REFUSED.
  // File:Anchorage skyline.jpg (Quintin Soloviev, CC BY 4.0) is 7267x4845, shot May
  // 2026, and sits in `Category:Aerial photographs of Anchorage, Alaska`. In the
  // band it is rooftops and parking lots with no horizon. Resolution and recency
  // are not the ranking.
  //
  // THE ANCHOR CHOICE IS ABOUT INFORMATION, NOT SKY. Anchors 0.50 through 0.92 were
  // compared in the desktop band. The standing note is that my crops carry too much
  // sky -- but here, above ~0.86 the Chugach ridge drops out of frame and the top
  // band becomes PLAIN BLUE SKY. That trades information for filler, which is the
  // opposite of what the rule is for. 0.76 keeps the ridge, the cloud bank and the
  // frosted treeline, with the full skyline across the middle.
  //
  // match:'exact' because Anchorage is ALSO a city in Kentucky (place 2101504), and
  // a substring key would hand a Kentucky browse label the Alaska skyline.
  //
  // A NEW key needs no -v2 -- the stale-CDN rule applies to OVERWRITES and this key
  // had never been written. sha256 of the served bytes verified identical to the
  // certified file, on a cache-busted URL.
  //
  // Surfacing: all 20 Anchorage offices carry representing_city = 'Anchorage'
  // (ev-accounts CC_0303), so this resolves from an ordinary address search rather
  // than falling back to the state panorama.
  //   anchorage - Anchorage Downtown | Luke Jones | CC BY 2.0
  anchorage: { state: 'AK', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/anchorage.jpg' },

  // Reno (northern Nevada's first local tier; ev-accounts CC_0385/CC_0386/CC_0387).
  //
  // 🔴 match:'exact' AND state:'NV' ARE BOTH LOAD-BEARING. CURATED_LOCAL matches by
  // substring, and 'Reno' is not a unique place name: TEXAS has TWO Reno cities
  // (4861592 in Parker County, 4861604 in Lamar County), Ohio has a Reno CDP and
  // Kansas a Reno County. Unscoped, this banner would also render over them.
  //
  // ADJACENCY: states/NV.jpg is the LAS VEGAS STRIP under flat blue sky -- Bellagio,
  // Caesars and the Paris Eiffel replica over a wide empty sky band. Reno is also a
  // casino skyline, so a clear-day downtown shot would have read as the same picture
  // one tier up. This frame is chosen for the opposite weather: storm cloud, the snow
  // line across the Carson Range, and an autumn canopy the Strip shot has no analogue
  // for.
  //
  // CERTIFIED IN THE 6:1 BAND, not as the asset. Desktop renders rows 128-411 of the
  // 1700x540 file and mobile ~97%, so the asset alone proves nothing. The first two
  // zoomed crops were anchored by height and put the roofline BELOW the desktop window
  // -- the band came back as cloud and mountain with one rooftop at the bottom edge.
  // Re-anchored on the roofline, then lowered again at the operator's request so the
  // band drops the cloud and picks up canopy beneath the buildings. No focus override:
  // the asset is composed so the default centred band is the intended one.
  //   reno - City of Reno in Autumn | Trevor Bexon | CC BY 2.0 (13548x4478)
  reno: { state: 'NV', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/reno.jpg' },

  // Corte Madera (ev-accounts CC_0392/CC_0393, applied). Marin County's first town here
  // and the first California entry outside LA County, the Bay Area big four and the
  // desert pair.
  //
  // Subject: a rowing eight on Corte Madera Creek — the waterway the town is named for —
  // with the waterfront houses and docks of the far bank and the Marin hills behind. A
  // ground-level scene of the community doing something, which is the subject class that
  // has worked, rather than a building.
  //
  // CERTIFIED IN THE 6:1 BAND, not as the asset: desktop renders rows 128-411 of the
  // 1700x540 file and mobile ~97%, so the asset alone proves nothing.
  // 🔴 ANCHORED LOW (0.00), AGAINST the standing "too much sky, bias to ~0.68" rule. In
  // this frame the hills, houses and the shell all sit HIGH; at 0.68 the band came back
  // as nothing but mud and marsh. The rule is about where the sky is, not a constant.
  // No focus override — the asset is composed so the default centred band is the one meant.
  // ⚖ Tilt: the shore/water boundary fits a line at 0.276°, but MAD is 11px — this is an
  // irregular tidal shoreline, not a true horizon, so that is not evidence of camera tilt
  // and it ships unrotated. 8px of rise across 1700px is sub-perceptual.
  // Surfacing: all 5 council offices carry representing_city = 'Corte Madera' (set in
  // CC_0392), so this resolves from an ordinary address search — the Beaverton trap.
  //   corte madera - Rowers on Corte Madera Creek | Mx. Granger | CC0 (2592x1416)
  'corte madera': { state: 'CA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/corte-madera.jpg' },

  // Santa Cruz (ev-accounts CC_0404/CC_0405, applied).
  //
  // Subject: the whole Beach Boardwalk frontage read across the bay — the Giant Dipper at
  // the right, the arcade and casino buildings through the middle, the beach along the
  // bottom and the Santa Cruz Mountains closing the back. The "wide multi-roofline" class
  // adapted to a beach town, and the one view of the city almost anyone would recognise.
  //
  // CERTIFIED IN THE 6:1 BAND, not as the asset: desktop renders rows 128-411 of the
  // 1700x540 file and mobile ~97%, so the asset alone proves nothing.
  // 🔑 NO VERTICAL ANCHOR DECISION EXISTED HERE, which is unusual. The source is 3.51:1 —
  // ALREADY WIDER than the 3.148:1 asset — so the crop takes WIDTH (2509 of 2794, centred)
  // and keeps the full height. The centred band then lands exactly on the mountains, the
  // boardwalk and the beach, dropping the empty sky above and the open water below. No
  // focus override: the default band is the one meant.
  // Surfacing: all 7 offices carry representing_city = 'Santa Cruz' (set in CC_0404), so
  // this resolves from an ordinary address search — the Beaverton trap, checked not assumed.
  // ⚠ `match: 'exact'` matters more than usual here: a substring key would also fire on
  //   'Santa Cruz County', and the county has its own banner in CURATED_COUNTY below.
  //   santa cruz - Santa Cruz Beach Boardwalk | Josta Photo | CC BY 2.0 (2794x797)
  'santa cruz': { state: 'CA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/santa-cruz.jpg' },

  // Marin County and Santa Cruz County, the BROWSE-BY-LABEL half. Both already have a geoid
  // entry in CURATED_COUNTY ('06041' / '06087') and both were DEAD on the browse path until
  // now: measured 2026-11-14, getBuildingImages('Marin County','CA',null) and
  // ('Santa Cruz County','CA',null) each returned null, so browsing either county by name
  // showed the California state shot while an address inside it showed the county banner.
  // The cause is that the two maps serve different paths and these counties only had one —
  // see the 'broward county' block below for the full mechanism. Found while wiring Broward
  // (#250), fixed here on the operator's instruction.
  // ⚠ Same asset as the CURATED_COUNTY entries, and NO credit line on these two keys:
  //   banners.json is keyed by BUCKET PATH, the credits live with the geoid entries, and a
  //   second credit comment for one path is how a photographer gets published against the
  //   wrong photograph.
  // ⚠ `state: 'CA'` is load-bearing on 'santa cruz county' — SANTA CRUZ COUNTY, ARIZONA is a
  //   real county (Nogales). The state scope is what keeps this off it if AZ is ever seeded.
  // 🔑 No `match: 'exact'` on either, matching the travis/king/dane county keys. Resolution
  //   is longest-key-first, so 'santa cruz county' (17 chars) is tested before 'santa cruz'
  //   (10) and the city key keeps its exact match — verified both ways, neither shadows the
  //   other.
  'marin county': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/marin-county.jpg' },
  // 🔴 THE `focus` MUST BE COPIED, NOT JUST THE `src`. `getBuildingImages` reads focus from
  //   whichever entry matched, so a CURATED_LOCAL twin without it would render the browse
  //   path at the centred default while an address rendered at 30% — the same asset, two
  //   different pictures, and the 30% was set deliberately because the centre clipped the
  //   cliff-top terrace. Marin carries no focus, so its twin has none either.
  'santa cruz county': { state: 'CA', focus: '50% 30%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/santa-cruz-county.jpg' },

  // Fort Lauderdale (ev-accounts CC_0420 structure + roster #1450, boundaries #1455).
  //
  // Subject: downtown's whole multi-roofline skyline read across the Intracoastal, with the
  // marina, a superyacht and the low-rise frontage grounding it. The "wide multi-roofline"
  // class, and it carries the waterfront the city is equally known for in the same frame.
  // No conflict with the Florida state banner, which is a Rookery Bay aerial of mangrove
  // and water — nothing built in it at all.
  //
  // CERTIFIED IN THE 6:1 BAND, not as the asset: desktop renders rows 128-411 of the
  // 1700x540 file and mobile ~97%, so the asset alone proves nothing.
  // ⚖ Anchored 0.48, checked against 0.42, 0.55, 0.60 and 0.80 as rendered bands. This is
  //   LOWER than the ~0.68 the standing "too much sky" note calls for, and deliberately:
  //   the skyline is the subject and it sits in the upper middle, so 0.55 pushed the tower
  //   tops against the band's top edge and filled the bottom third with one tan apartment
  //   block, and 0.68 and 0.80 cut the skyline off entirely. No focus override — the
  //   centred default band is the one meant.
  // 🔴 A SECOND PHOTOGRAPH WAS REJECTED ON THE BAND, NOT ON THE PHOTO, and it is the better
  //   picture: File:New River (Fort Lauderdale, Florida).jpg, the Andrews Avenue bascule
  //   leaf raised with towers either side. The raised leaf is a tall subject and the river
  //   that grounds it is at the very bottom; at every anchor the 6:1 band holds neither the
  //   bridge tip nor the water, only mid-tower walls. Same failure as the Duarte statue.
  //   Do not "restore" it without rendering the band first.
  // ⚠ NO HORIZON LEVELLING, and that is a decision rather than an omission. The frame
  //   contains water, which normally triggers the routine tilt check, but it looks inland
  //   and shows no sea-sky horizon. Fitting the long built edges instead returned slopes
  //   that disagree in SIGN between features in the same frame (-2.72 deg on the white roof
  //   at the bottom left, +0.40 deg on the apartment roofline above it), which is
  //   perspective, not camera roll. There is no valid level reference here, so rotating
  //   from any one feature would have introduced a tilt instead of removing one.
  // Surfacing: all 4 city offices carry representing_city = 'Fort Lauderdale' (verified on
  // the live browse, not assumed — the Beaverton trap).
  // ⚠ `match: 'exact'` is belt and braces here. FIVE Florida places are named "Lauderdale"
  //   and ALL FIVE are in Broward — Lauderdale Lakes, Lauderdale-by-the-Sea, Lauderhill and
  //   North Lauderdale alongside this one. None of them CONTAINS the string "fort
  //   lauderdale", so a substring key would in fact be safe today; the flag is here so that
  //   stays true if one of the other four is ever seeded under a longer label.
  //   fort lauderdale - Skyline of Fort Lauderdale, Nov-15 | KeanoManu | CC BY-SA 4.0 (6000x4000)
  //                     source: File:Skyline of Fort Lauderdale, Nov-15.jpg, own work, 2015-11-29
  'fort lauderdale': { state: 'FL', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fort-lauderdale.jpg' },

  // Broward County, the BROWSE-BY-LABEL half. Same asset as the '12011' entry in
  // CURATED_COUNTY below, and both are needed because they serve different paths — this is
  // the Travis/King/Dane pattern, that one is the Palm Beach/Marin pattern.
  //   Results.jsx:1210 calls getBuildingImages(representingCity, userState, countyGeoId).
  //   - BROWSE a county: representingCity is the browse_label ("Broward County"), countyGeoId
  //     is undefined, so ONLY a CURATED_LOCAL key can fire. That label comes from the backend
  //     (/api/essentials/location-search), NOT from COVERAGE_COUNTIES — that array has no
  //     importers and Rollup drops it, so grepping a bundle for "Broward County" returns 0.
  //   - ADDRESS inside the county: representingCity is the city, countyGeoId is '12011', and
  //     CURATED_COUNTY fires only when no city key matched.
  // 🔴 MEASURED, NOT ASSUMED, and the measurement is why this entry exists: with only the
  //   CURATED_COUNTY entry, getBuildingImages('Broward County','FL',null) returned null and
  //   the county browse fell through to the Florida state shot. ⚠ Marin County and Santa
  //   Cruz County have exactly that gap today — both resolve null on the browse path — which
  //   is how it was found. Deliberately NOT fixed here; it is their line to add, not this
  //   PR's, and it would change what two other places show.
  // ⚠ No credit line on this key: banners.json is keyed by BUCKET PATH, and the credit for
  //   cities/broward-county.jpg lives with the CURATED_COUNTY entry. A second credit comment
  //   for one path is how a photographer ends up published against the wrong photograph.
  'broward county': { state: 'FL', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/broward-county.jpg' },

  // Biloxi (Knight slice 16, stage MS-5; operator-certified 2026-09-28). The last
  // city banner of the programme, and the last of the 26 Knight cities to get one.
  //
  // ADJACENCY: states/MS.jpg is the Jackson downtown panorama, and its credit is
  // ACCURATE IN THE BAND -- read before anything was chosen, the sixth time this
  // has been verified rather than assumed (states/CA and states/NC fail it; SC, KY,
  // SD and now MS pass). In the 6:1 band it is an ELEVATED, DISTANT inland view:
  // the Capitol dome and downtown towers as a thin horizontal bar in mid-distance,
  // wide sky above, tree canopy below. Biloxi is the only MS Knight city, so this
  // was the only adjacency to clear -- unlike Durham and Charlotte, which had to
  // clear three and four.
  //
  // The chosen frame is the opposite composition: WATER-LEVEL and NEAR, looking
  // across the Mississippi Sound from the beach. Different camera height, different
  // subject scale, different thing filling the frame. It carries the Beau Rivage
  // tower, the Biloxi Schooner Pier pavilion, the pier itself and the Biloxi
  // Lighthouse small at the right edge.
  //
  // 🔴 THE LIGHTHOUSE CANNOT BE THE SUBJECT, AND THAT IS WHY IT IS AT THE EDGE.
  // It is the city's emblem and the obvious choice, but its subject is VERTICAL:
  // certified close up it becomes a featureless white column against sky at 6:1 --
  // the Bend failure mode exactly. A second lighthouse candidate died differently
  // and just as instructively: shot from the highway, its band is a blank billboard
  // frame, traffic signals, a pickup and an END ROAD WORK sign.
  //
  // 🔴 TWO READY-MADE ANSWERS WERE BOTH WRONG, and both are lessons already paid
  // for elsewhere:
  //   - Category:Wikivoyage banners of Mississippi exists and HAS a Biloxi entry,
  //     7:1 by construction. It is a close crop of the Mississippi Blues Trail
  //     marker, so the band is illegible sign lettering. Correct ratio is not
  //     composition -- the Columbia/Strom Thurmond finding, repeated.
  //   - The file literally titled "Biloxi, Mississippi Skyline.jpg" measures
  //     channel spread 2.1 of 255 -- effectively GREYSCALE -- and blown out at
  //     luminance 209.6. Picked by name it would have shipped. Sample the pixels.
  //
  // FRAMING: the source is 3264x1671 (1.95:1), NARROWER than the 3.148:1 asset, but
  // a full-width crop still leaves 634 rows of slack, so here the anchor IS the
  // lever -- unlike states/CA.jpg and cities/charlotte.jpg, where it was not and the
  // crop width had to be. Centred and unfocused, the desktop band CUTS THE BEAU
  // RIVAGE TOWER CROWN OFF: the Charlotte defect, in the asset's own subject.
  //   vertical-anchor 0.35 lifts the asset so the crown clears with sky above it;
  //   focus 50% 30% puts the desktop band on rows 77-360 rather than 128-411.
  // Both the centred cut and a 50% 15% variant were rendered beside it, because the
  // reason for a focus has to be visible to whoever approves it.
  //
  // PEOPLE: two figures sit on the beach at the lower left, measuring ~14px in the
  // 1700x540 asset -- faces and clothing unresolvable at 4x magnification. Inside
  // the 10-20px silhouette band Travis County set, far under the ~67px that refused
  // Durham. They also fall BELOW the desktop band, so only mobile renders them.
  //
  // A NEW key needs no -v2: the stale-CDN rule applies to OVERWRITES, and this key
  // had never been written -- confirmed with a positive control (cities/aberdeen.jpg
  // returns 200, cities/biloxi.jpg and a bogus key 400). sha256 verified identical
  // on BOTH the plain and a cache-busted URL, and the shipped file is
  // PIXEL-IDENTICAL to the certified one, max abs difference 0.
  //
  // Surfacing: Biloxi's 8 city offices carry representing_city, so this resolves
  // from an ordinary address search. Harrison County's 27 offices leave it NULL, so
  // the county has no banner and none is implied.
  //   biloxi - Biloxi, Mississippi (2012) | Jared | CC BY 2.0
  biloxi: { state: 'MS', match: 'exact', focus: '50% 30%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/biloxi.jpg' },

  // Jackson (operator-certified 2026-10-31). Mississippi's SECOND city banner, and the
  // hardest adjacency in the programme so far.
  //
  // 🔴🔴 states/MS.jpg IS A PHOTOGRAPH OF JACKSON. Every other city banner had to be
  // composed AWAY from its state banner; this one shares its subject outright. Read in
  // the 6:1 band BEFORE anything was chosen, states/MS.jpg is an ELEVATED, DISTANT
  // inland panorama: the Capitol dome centre-right, downtown towers as a thin bar in
  // mid-distance, wide sky above, tree canopy below.
  //   ▶ So the dome, the downtown skyline and the elevated wide view are ALL SPENT.
  //
  // The chosen frame is the opposite: GROUND LEVEL and NEAR, looking along East Capitol
  // Street — a street canyon with storefronts either side. Different camera height,
  // different subject scale, different thing filling the frame.
  //
  // 🔴 THE SKYLINE CANDIDATE WAS PUT ON THE SHEET DELIBERATELY, AS A REJECT, so the
  // collision was visible rather than argued: in the band it is a car park foreground
  // under the same hazy downtown the state banner already owns.
  // 🔴 AND THE RIGHT RATIO IS NOT COMPOSITION, AGAIN. Duling.jpg is 2709x861 — 3.15:1,
  // the asset ratio EXACTLY, so a full-width crop loses nothing. Its bottom third is
  // parked pickups. The Blues Trail marker made the same point on the Biloxi wave.
  // 🔴 And the Russell C. Davis Planetarium frame is the Bend failure mode: at 6:1 the
  // band is a building sign and three traffic signals.
  //
  // Surfacing: Jackson's 8 city offices carry representing_city = 'Jackson' (ev-accounts
  // CC_0320), so this resolves from an ordinary address search. Hinds County's 28 offices
  // leave it NULL, so the county has no banner and none is implied — the same split as
  // Biloxi and Harrison above.
  //   jackson - East Capitol Street, Jackson (2018) | Michael Barera | CC BY-SA 4.0
  jackson: { state: 'MS', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/jackson.jpg' },

  // St. Louis (operator-certified 2026-09-29). Missouri's SECOND city banner after
  // springfield-mo, which lives in the `springfield` array above (shared with MA).
  //
  // 🔴 THIS CITY TOOK ITS OWN STATE'S PHOTOGRAPH, on operator ruling. states/MO.jpg WAS
  // this picture -- "STL Skyline (Gateway Arch) | Buphoff | CC BY-SA 3.0" -- and the
  // operator's call was "I like the arches for St. Louis and think we should find
  // something else for the State of Missouri." So the Arch moved here and Missouri moved
  // to the Ozarks at states/MO-v2.jpg. That is the AUSTIN/TEXAS swap run a second time;
  // see STATE_PANORAMA_FILES.MO below for why the state was VERSIONED and not overwritten.
  // The bytes here are NOT copied from states/MO.jpg: they are re-derived from the
  // ORIGINAL 5000x1139 Commons file, because states/MO.jpg is a 1700x387 downscale and
  // re-encoding it would have been a generational copy for no reason.
  //
  // 🔑🔑 THIS ASSET IS DELIBERATELY OFF THE 1700x540 SPEC -- IT IS 1700x387 -- AND THAT IS
  // THE WHOLE POINT. The operator asked whether the desktop band could SHRINK rather than
  // CROP so the top and bottom of the Arch both survive. objectFit is `cover`, so there is
  // no shrink-to-fit: `contain` would scale to the box HEIGHT and pillarbox, because the
  // 6:1 desktop box is WIDER than a 3.148:1 asset, leaving the image filling only ~52% of
  // the band width with dead space either side. But the goal is reachable a different way,
  // and the arithmetic is the argument:
  //     a 3.148:1 asset -> the 6:1 band keeps 52.5% of its height
  //     a 4.390:1 asset -> the 6:1 band keeps 73.2% of its height
  // Shipping at the source's NATIVE 4.39:1 is a PURE DOWNSCALE WITH NO CROP AT ALL, and at
  // 73.2% the whole Arch survives -- crown and both legs to the ground, plus the skyline
  // and the riverfront. Cropping to the 3.148:1 spec first would have thrown away exactly
  // the rows the Arch needs. 🔴 Do NOT "fix" this file to 1700x540: that silently
  // re-introduces the crop the operator asked to remove. states/MI.jpg (1700x422) and
  // states/FL.jpg (1700x419) are off-spec for their own reasons and render fine.
  //   ⚠ The trade is real and worth knowing: a 4.39:1 asset is WIDER than the 13:4 mobile
  //   box, so mobile now crops ~26% of the WIDTH instead of nothing. The Arch keeps its
  //   full height on mobile; the outer edges of the skyline are what go. For a subject
  //   this tall that is the right way round, but it is the opposite of the usual trade.
  //
  // Refused, from the first pass when the Arch was still off the table (the state banner
  // had not yet moved), and the reasons transfer:
  //   - Grand Basin in Forest Park (Bohao Zhao, CC BY 3.0) -- the Saint Louis Art Museum
  //     with the Apotheosis of St. Louis, at vertical_anchor 0.12. It was CERTIFIED AND
  //     SHIPPED to this key earlier the same day and then superseded when the operator
  //     chose to free the Arch. It is the STANDING ALTERNATIVE and it is a good banner:
  //     daytime, people at ~10-15px, and the anchor is the whole picture (at the default
  //     0.5 it is a field of grass with the museum cut off).
  //   - Art Hill down to the Grand Basin (Fredlyfish4, CC BY-SA 3.0) -- refused TWICE:
  //     dusk-pink at every anchor tested (0.15/0.45/0.75), and figures at ~70-100px
  //     against the ~67px that refused Durham's tobacco-campus courtyard.
  //   - StLouisArtMuseum.jpg (Kitz000/Matt Kitces, CC BY-SA 3.0) -- dusk, and at 2.96:1
  //     the anchor cannot reframe, so the light cannot be cropped away.
  //   - Cathedral Basilica (Antony-22, CC BY-SA 4.0) -- bare winter trees across the left
  //     half and a utility pole at the edge: Charlotte's Wesley Heights refusal.
  //   - City Hall (Kbh3rd, CC BY-SA 4.0) -- a lamp standard crosses the left third.
  //   - Forest Park Panorama (Teeks99, CC BY-SA 4.0) -- generic parkland with car parks.
  //   - Mississippi River Overlook (Panini!, CC0, 5864x3909) -- found while testing whether
  //     a frame with more headroom could fit the whole Arch at 3.148:1. It cannot, and it
  //     fails three ways anyway: sunset silhouette, POWER LINES across the band, a crane.
  //
  // sha256 verified identical on BOTH the plain and a cache-busted URL after upload
  // (131,308 bytes), with a bogus key returning 400 as the control proving a 200 means
  // something.
  //
  // ⚠ match:'exact' IS LOAD-BEARING, against a collision that does not exist yet but is
  // seeded. The city's 23 offices carry representing_city='St. Louis', so this resolves
  // from an ordinary address search. St. Louis COUNTY, Missouri (29189) is in the database,
  // and under substring matching a browse label of 'St. Louis County' CONTAINS 'st. louis'
  // and would hijack this banner INSIDE THE SAME STATE. exact matching blocks it.
  // ⚠ That county would not want it anyway: its 10 offices carry representing_city =
  // 'CLAYTON', the county seat, not 'St. Louis'. A future county banner must key on the
  // browse label, and a naive representing_city key would resolve 'clayton'. St. Louis
  // County MINNESOTA (27137) is a third entity again, with representing_city NULL; the MO
  // state scope is what keeps all three apart.
  //   st. louis - STL Skyline 2007 edit (the Gateway Arch, downtown and the riverfront from
  //               the Illinois bank) | Buphoff | CC BY-SA 3.0
  //               (File:STL Skyline 2007 edit.jpg) -- the same photograph that served as
  //               states/MO.jpg until 2026-09-29, re-derived from the original at 1700x387
  'st. louis': { state: 'MO', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/st-louis.jpg' },

  // Akron (Knight slice 8, stage OH-5; operator-certified 2026-09-24).
  //
  // 🔴 ADJACENCY: states/OH.jpg IS A CITY SKYLINE -- Cincinnati from Devou Park.
  // This is a NEW SHAPE of the adjacency problem and the rule survives it. Miami,
  // Wichita, Detroit and Charlotte collide because the state banner is THAT city's
  // skyline; here the city differs, so a name check passes and the frame still
  // collides. Read in the 6:1 band, states/OH.jpg is a downtown skyline across a
  // valley: a horizontal bar of towers, mid-distance, big sky. ANY Akron skyline
  // repeats that composition regardless of which city it is of.
  // ▶ The test is COMPOSITION, and it has to be run against the BAND, not the
  //   subject line. Eight candidates were refused on it.
  //
  // The winner is the opposite composition: South Main Street at golden hour, read
  // at EYE LEVEL, with the Akron Civic Theatre's blade sign running the full height
  // of the band and its marquee legible below.
  //
  // 🟢 WHY THIS CARRIES A `focus`, AND WHAT IT BOUGHT
  // Same lesson as Columbia and Myrtle Beach, reached from the other direction.
  // The approved centre-band crop (vertical_anchor 0.75) was a good DESKTOP frame
  // and a poor ASSET -- it threw away the tower tops that mobile shows 96.9% of.
  // Operator direction, 2026-09-24: "keep the full asset and crop from the top
  // (keeping the bottom) for the desktop band." So the asset is built at
  // vertical_anchor 0.44, which holds the towers AND reaches down to the marquee,
  // and the desktop band is aimed at the bottom.
  // ⚠ The focus is not a guess: `50% 100%` was solved from the approved 0.75 band
  // (asset row 257..540 of 540 lands on the same source rows) and then VERIFIED by
  // rendering the retargeted band beside the approved one.
  //
  // Refusals worth keeping, because the reasons transfer:
  //   * Lock 15 on the Ohio & Erie Canal is the right IDEA for Akron -- the canal
  //     is what the city was built on -- and at 6:1 it is white water and rock with
  //     no built context. A correct subject is not a correct frame.
  //   * Canal Park reads as a baseball game, not as a city.
  //   * The Mustill Store's GROCERIES AND PROVISIONS sign is handsome and legible
  //     and reads as a heritage museum.
  //   * Loew's Theatre facade puts a blank concrete wall across 60% of the band.
  //   * Downtown from Cascade Plaza looks UP at glass towers: foreshortened, and
  //     still a downtown-tower frame, which is the adjacency being avoided.
  //   * Stan Hywet Hall keeps a fragment of brick wall behind trees, and the estate
  //     is away from the civic centre.
  //
  // People test: no pedestrians in frame. The only human figures are a promotional
  // LED board and a printed historical mural -- published graphics on a wall, not
  // identifiable bystanders.
  //
  // match:'exact'. Akron is also a place name in CO, IA, IN, MI, NY and PA, and
  // Akron OH is the one this banner is of.
  //
  // A NEW key needs no -v2: the stale-CDN rule applies to OVERWRITES. cities/akron.jpg
  // had never been written -- both it and cities/akron-v2.jpg returned HTTP 400
  // NoSuchKey before the upload.
  //   akron - Main Street Akron, 24 September 2024 | Dillguy9 | CC0
  akron: { state: 'OH', match: 'exact', focus: '50% 100%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/akron.jpg' },

  // Pennsylvania city banners (Knight slice 6, stage 5b; operator-certified
  // 2026-09-19 against a sheet of 6 proposals and 7 refusals, every frame cut to
  // the 6:1 desktop band).
  //
  // The state banner was read in the band FIRST, which is the Charlotte rule:
  // states/PA.jpg is PITTSBURGH, elevated and distant, full tower crowns over
  // pale sky with hills behind -- and unlike states/NC.jpg it really does show
  // the subject its credit names. So Philadelphia raises no state/city subject
  // collision at all, and the only question left was composition. The chosen
  // frame is a CLOSE skyline with towers filling the width under a thin sky,
  // which is not the elevated-distant frame sitting above it on the page.
  //
  // Refused, with the reasons, because they transfer: Chestnut Street at
  // Independence Hall, whose foreground figures measure ~200px in the 1700x540
  // asset against Durham's 67px bound, and which was otherwise the strongest
  // civic frame found; the Schuylkill River skyline, which IS the state
  // banner's composition one city over; Independence Hall with the Liberty Bell
  // Center, where the band keeps the LAWN and the Hall is a few hundred pixels
  // at the left edge; and Boathouse Row at night, band luminance 28.8/255.
  //
  // ⚠ A NARROWER CROP MADE CITY HALL WORSE. The runner-up (Anntom4's City Hall
  // from Broad Street) is 1.76:1 with 1,372 rows of slack, so the ANCHOR is the
  // lever there; crop widths of 3400/4000/4600 each pushed the building into the
  // centre under more sky. The states/CA.jpg "crop narrower" rule is for sources
  // NARROWER than 3.148:1 -- do not reach for it when the slack is already large.
  //
  // State College is a borough of 40,000 with a university inside it, and the
  // corpus reflects that: nearly every wide, well-lit, freely licensed frame of
  // the place is a campus frame. The chosen one is ground level with Mount
  // Nittany closing the view -- the one landform that says this borough and
  // nowhere else -- and its pedestrians measure ~10px, inside the 10-20px band
  // Travis County set. Refused: Allen Street (one pedestrian well over the 67px
  // bound), the State Theatre marquee (night, luminance 62.9), and a downtown
  // rooftop frame at channel spread 13.5, which is the Milledgeville test --
  // no licence check and no aspect check catches a frame with no colour in it.
  //
  // ⚠ A keyword search for "Old Main Penn State" returned MINNESOTA STATE
  // MANKATO's Old Main at the top of the list. --categories-of caught it.
  //
  // 🔴 match:'exact' on both. 'state college' is a common phrase and the state
  // scope is not the guard -- getBuildingImages() treats a missing caller state
  // as match-allowed. Verified by running the matcher, not by reasoning about it.
  //
  // Both keys are NEW, so neither needs a -v2; the stale-CDN rule is about
  // overwrites. sha256 verified identical on BOTH the plain and a cache-busted
  // URL, with a missing-key control that failed as required.
  //   philadelphia  - Philadelphia skyline from the southwest, 5 October 2015 | Mefman00, modifications by Maps and stuff (Brian W. Schaller) | CC0
  //   state college - Penn State Campus, 20 April 2019 | Goonsnick | CC BY-SA 4.0
  philadelphia: { state: 'PA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/philadelphia.jpg' },
  'state college': { state: 'PA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/state-college.jpg' },
  // Maine city banners (2026-07-06, operator-certified). Licensed Wikimedia
  // Commons; state-scoped 'ME'. Portland ME = the ex-state Portland skyline
  // (see the portland array above). The Maine STATE banner is now the
  // Androscoggin riverfront (Auburn), NOT the Portland skyline.
  //   south portland - Bug Light (Portland Breakwater Light), Bug Light Park | Giorgio Galeotti | CC BY-SA 4.0
  //   bangor         - West Market Square Historic District | Warren LeMay | CC BY-SA 2.0
  //   biddeford      - Biddeford Pool harbor | Dcrjsr | CC BY 3.0
  //   lewiston       - Basilica of Saints Peter and Paul (entrance & rose window) | Carol Boldt | CC BY-SA 4.0
  //   auburn         - Androscoggin County Courthouse | Kenneth C. Zirkel | CC BY-SA 4.0
  'south portland': { state: 'ME', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-portland.jpg' },
  bangor: { state: 'ME', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bangor.jpg' },
  biddeford: { state: 'ME', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/biddeford.jpg' },
  lewiston: { state: 'ME', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lewiston.jpg' },
  auburn: { state: 'ME', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/auburn.jpg' },
  // The four la_county/building_photos assets -- credits RECOVERED 2026-09-10. Line 106 says
  // this attribution block covers the LA-county skylines, but no title|author|license line
  // ever existed for any of these four: the 2026-07-05 CA audit at line 126 certified them
  // ('Los Angeles + Torrance kept their prior la_county/building_photos shots; Pomona +
  // Carson certified as-is') without crediting them. Treasury Tracker called this the one
  // gap costing a consumer today -- all four are live TT entities, and they are why their
  // refresh covered 95 of 99 cities, with Los Angeles falling back to a Wikipedia lookup.
  //
  // All four are Wikimedia Commons files and ALL FOUR ARE AttributionRequired=true, so they
  // have been displaying in breach of their licences. Recovered by the same matcher used for
  // the UT Wave 2 batch, then confirmed by eye. These are not composed to a box like the UT
  // banners, and the dimensions corroborate each match independently:
  //   pomona   800x402  == the (cropped) derivative exactly -- used verbatim
  //   carson   1039x779 == the Commons file exactly -- used verbatim, scored MAD 1.17
  //   torrance 1600x909 is 3700x2103 rescaled (1.7602 vs 1.7594) -- whole-frame MAD 2.92
  //   los angeles 1600x520 is a crop -- MAD 2.29 against the located rectangle
  //
  //   los angeles - downtown skyline at sunset above Echo Park Lake
  //            (File:Echo Park Lake with Downtown Los Angeles Skyline.jpg) | Adoramassey | CC BY-SA 4.0
  //   pomona - Pomona City Hall, the Welton Becket civic centre block
  //            (File:Pomona city hall (cropped).jpg) | Cliffo | CC BY 2.5
  //   torrance - Torrance City Hall behind the eucalyptus on Torrance Blvd
  //            (File:Torrance CA City Hall.jpg) | Thurifer | CC BY-SA 4.0
  //   carson - Carson City Hall across the lawn
  //            (File:Carson city hall.jpg) | The Front Page Online | CC BY-SA 4.0
  //
  // ⚠ Two wrinkles worth keeping, because both would mislead someone re-deriving these:
  // 1. LOS ANGELES: two Commons pages hold this photograph. The shipped crop matches the
  //    file's PRE-2019-06-16 revision (MAD 2.29), which someone re-uploaded as a separate
  //    page named 'File:20190616154621!Echo Park Lake with Downtown Los Angeles Skyline.jpg';
  //    the current revision of the canonical page scores 10.38. Same author and licence
  //    either way, so the credit above is right, but a pixel check against the canonical
  //    page today will NOT reproduce 2.29 and that is expected, not a mismatch.
  // 2. POMONA: the source is the (cropped) DERIVATIVE, which is 800x402 -- exactly the
  //    shipped file. The 800x600 original (File:Pomona..cityhall.jpg) actually scored
  //    slightly better on the matcher (5.41 vs 7.85); the dimensions, not the metric, settle
  //    which was used. Cliffo / CC BY 2.5 covers both, so attribution is unaffected.
  // 🔑 And note the licences differ per file -- CC BY-SA 4.0 twice, CC BY 2.5 once. There is
  //    no batch-level licence here any more than there was in UT Wave 2.
  'los angeles': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/la_county/building_photos/0644000-skyline.jpg' },
  // Los Angeles COUNTY (2026-11-17, operator-certified). 🔴 THIS KEY EXISTS TO END A
  // COLLISION, NOT TO FILL A GAP. Until today, browsing "Los Angeles County" matched the
  // 'los angeles' key by SUBSTRING and served the CITY skyline above — the county wearing
  // its principal city's photograph, which is the thing match:'exact' exists to prevent and
  // exactly what 'dane county' (Driftless, not the Capitol), 'travis county' (Hamilton
  // Pool, not the skyline) and 'king county' (Snoqualmie Falls, not Seattle) were curated
  // to avoid. Found by sweeping every COVERAGE_COUNTIES label through getBuildingImages
  // after #254; Racine County below was the other one.
  //
  // ⚠ The fix is the KEY LENGTH, and it is load-bearing: resolution sorts CURATED_LOCAL by
  // key length descending, so 'los angeles county' (18) is tested before 'los angeles' (11)
  // and wins the county label. Shortening this key to 'la county' would silently restore
  // the collision. No match:'exact' is needed or wanted — substring is what catches
  // "Los Angeles County, CA" and any label the resolver hands us.
  //
  // Subject: Vasquez Rocks Natural Area at sunset — a LOS ANGELES COUNTY park, the whole
  // basin with the tilted slabs at right and the Sierra Pelona behind. The county-park
  // class is the established one for a county with a city half: Travis ships Hamilton Pool
  // and El Paso CO ships the Calhan Paint Mines, both county-owned ground.
  // ⚠ Certified in the 6:1 band, and the sky is ~45% of it. That is accepted rather than
  // fixed: the source is 3.36:1, WIDER than the 3.148:1 asset, so the ratio crop takes
  // WIDTH (15416 of 16447 px) and the vertical anchor has nothing to move. Only --crop-width
  // could trim that sky, and narrowing a 16447px source to chase it would shrink the band's
  // own window (width/6) for no gain. 16447x4897 source at 0.11x: every pixel is real.
  // ⚠ Adjacency checked against the three LA-area frames that could have clashed: Lancaster
  // ships the Antelope Valley poppy reserve, Palmdale a lake vista, Santa Clarita the Magic
  // Mountain hills. A sandstone formation at sunset is none of those.
  // 🔴 REFUSED, and the reason is the point of this entry: 'Los Angeles with Mount Baldy'
  // (Alek Leckszas, CC BY-SA 4.0) — the city skyline with the range behind it, which is the
  // picture this key exists to stop serving.
  //   los angeles county - Sunset at Vasquez Rocks Natural Area | Jeff Turner | CC BY 2.0
  'los angeles county': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/los-angeles-county.jpg' },
  'long beach': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/long-beach.jpg' },
  glendale: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/glendale.jpg' },
  pomona: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/la_county/building_photos/0658072.jpg' },
  torrance: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/la_county/building_photos/0680000.jpg' },
  pasadena: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/pasadena.jpg' },
  'west covina': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/west-covina.jpg' },
  downey: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/downey.jpg' },
  burbank: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/burbank.jpg' },
  carson: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/la_county/building_photos/0611530.jpg' },
  norwalk: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/norwalk.jpg' },
  'san francisco': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/san-francisco.jpg' },
  'san jose': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/san-jose.jpg' },
  sacramento: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/sacramento.jpg' },
  berkeley: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/berkeley.jpg' },
  'santa monica': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/santa-monica.jpg' },
  'beverly hills': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/beverly-hills.jpg' },
  inglewood: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/inglewood.jpg' },
  'west hollywood': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/west-hollywood.jpg' },
  lancaster: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lancaster.jpg' },
  hawthorne: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/hawthorne.jpg' },
  bellflower: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bellflower.jpg' },
  alhambra: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/alhambra.jpg' },
  // 🔴 match:'exact' ADDED 2026-10-06 AND IT IS LOAD-BEARING. CURATED_LOCAL matches by substring,
  // so the moment South El Monte got a coverage chip the label "South El Monte" began resolving
  // here — publishing Oran Viriyincy's photograph of EL MONTE under a different city's name. Same
  // class as the Portland ME and Fairview TX mis-credits in banners.test.js, and licence
  // attribution is what it breaks. South El Monte is one of the 46 with no banner of its own, so
  // exactness is the whole fix: it falls through to the California state shot like its neighbours.
  // Verified by running the matcher over every coverage label before and after.
  'el monte': { state: 'CA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/el-monte.jpg' },
  'south gate': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-gate.jpg' },
  'san diego': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/san-diego.jpg' },
  fremont: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fremont.jpg' },
  'culver city': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/culver-city.jpg' },
  palmdale: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/palmdale.jpg' },
  'santa clarita': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/santa-clarita.jpg' },
  whittier: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/whittier.jpg' },
  gardena: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/gardena.jpg' },
  compton: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/compton.jpg' },
  'el segundo': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/el-segundo.jpg' },
  // [2026-10-06 LA by-district seven: the cities CA_0173/CA_0176 re-modelled by
  //  district on 2026-09-23. They were reachable six days before the 2026-09-29 chip
  //  pass and it missed them, so this is a catch-up, not new ground.]
  //
  // 🔴 EVERY ONE OF THESE CARRIES A `focus`, AND SIX OF THE SEVEN NEEDED ONE.
  // Desktop renders BANNER_ASPECT_CLASS md:aspect-[6/1], which shows only 52.5% of
  // the 1700x540 asset — rows 128-411 — and the default centre band destroyed the
  // subject in six of these frames: it sliced the hat off Duarte's rider, cut the
  // painted "Welcome to the city of South Pasadena" clean out of the one shot whose
  // whole merit is that the building names the city, clipped Arcadia's cupola while
  // ALSO dropping the ground (the floating-building reject), took the roofline off
  // Claremont and La Verne, and erased the San Gabriel Mountains behind Glendora,
  // leaving a generic tree-line. Composing the 1700x540 asset is NOT composing the
  // banner. Certify the 6:1 band, which is the only thing a desktop reader sees.
  // Mobile is aspect-[13/4] and shows ~97% of the asset, so it hid all of this.
  //
  // ⚠ 'south pasadena' is LOAD-BEARING against the existing 'pasadena' key above.
  // Matching is substring, longest-key-first, so before this entry existed the label
  // "South Pasadena" resolved to cities/pasadena.jpg — it would have published
  // RBerteig's Pasadena photograph under another city's name. Verified by running the
  // matcher before and after, not by reasoning about it. Do not shorten this key.
  //
  //   duarte         - Statue of Andrés Avelino Duarte at sunset | Living in Monrovia | CC BY-SA 2.0
  //   south-pasadena - South Pasadena Historic District, Mission and Meridian | Cbl62 | CC BY-SA 3.0
  //   arcadia        - Queen Anne Cottage, L.A. County Arboretum | Rporch | CC BY-SA 3.0
  //   claremont      - Claremont City Hall panorama from northeast | Sdkb | CC BY-SA 4.0
  //   la-verne       - La Verne United Methodist Church | Christopher Eugene Lee | Public domain
  //   diamond-bar    - Diamond Bar City Hills | Thebluewriter | CC BY-SA 4.0
  //   glendora       - Glendora from the South Hills | jaymanuel | CC BY-SA 4.0
  //
  // ⚠ duarte is upscaled from a 1600px source — the only frame in Duarte's whole
  // Commons category that is neither an aerial nor shot in another city.
  // ⚠ glendora's source carries EXIF orientation=3 and process_banner.py does not
  // apply EXIF rotation, so the first crop shipped upside down. It was transposed by
  // hand before processing. Any future source with a rotation tag will hit this.
  duarte: { state: 'CA', focus: '50% 40%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/duarte.jpg' },
  'south pasadena': { state: 'CA', focus: '50% 8%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-pasadena.jpg' },
  arcadia: { state: 'CA', focus: '50% 65%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/arcadia.jpg' },
  claremont: { state: 'CA', focus: '50% 38%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/claremont.jpg' },
  'la verne': { state: 'CA', focus: '50% 25%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/la-verne.jpg' },
  'diamond bar': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/diamond-bar.jpg' },
  glendora: { state: 'CA', focus: '50% 0%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/glendora.jpg' },
  // [2026-10-06 LA County 55: EV-Accounts CA_0299 gave 55 city governments the geo_id that makes
  //  them nameable by a browse URL. All 55 get a chip; these SEVEN — the ones at 50k+ — get a
  //  banner. The other 48 take states/CA.jpg deliberately, which is already what an address-routed
  //  reader of those cities sees today.]
  //
  // 🔴 Only ONE of these nine candidates was right at the default centre band. Six lost their
  // subject there and two had no usable photograph at all. Certify the 6:1 band, never the asset.
  //   huntington-beach - an AERIAL was rejected first (standing rule); this is the pier at ground level
  //   montebello       - the Armenian Genocide Memorial was rejected: mostly sky at 6:1, and a
  //                      sombre subject for a civic-pride banner
  //   monterey-park    - a blank stucco wall was rejected: unidentifiable, the named failure mode
  //   redondo-beach    - centred, the band sliced "REDONDO BEACH" off and left only "THE PIER"
  //   lakewood         - centred, the band was tree canopy; the building sits at the asset's base
  //   lynwood          - centred, the band was flat grey sky
  //
  // ⚠ NO ENTRY for Baldwin Park (68,806) or Paramount (51,072), and that is a finding, not an
  // omission. Baldwin Park's Commons file titled "City Hall Complex" frames a retail strip at every
  // focus and its station photo is 640x400; Paramount has two files in category, neither usable,
  // and the only wider hit shows identifiable faces of private individuals. Both take the state
  // shot. Do not add a key for either without a new source.
  //
  //   huntington-beach - Ruby's diner at the end of Huntington Beach Pier, sunset | Mike Peel | CC BY-SA 4.0
  //   montebello       - City of Montebello civic building and a Montebello Bus Lines coach | City of Montebello | Public domain
  //   monterey-park    - Monterey Park Civic Center | Nandaro | CC BY-SA 3.0
  //   pico-rivera      - Pico Rivera City Hall | Trackinfo | CC BY-SA 3.0
  //   redondo-beach    - The REDONDO BEACH / THE PIER gateway sign | Ken Lund | CC BY-SA 2.0
  //   lakewood         - Lakewood City Hall | Proarte | CC BY-SA 4.0
  //   lynwood          - Lynwood City Hall | Андрей Романенко | CC BY-SA 4.0
  'huntington beach': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/huntington-beach.jpg' },
  montebello: { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/montebello.jpg' },
  'monterey park': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/monterey-park.jpg' },
  'pico rivera': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/pico-rivera.jpg' },
  'redondo beach': { state: 'CA', focus: '50% 12%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/redondo-beach.jpg' },
  lakewood: { state: 'CA', focus: '50% 100%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lakewood.jpg' },
  lynwood: { state: 'CA', focus: '50% 92%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lynwood.jpg' },
  // Massachusetts city banners (Wikimedia Commons; state-scoped so 'springfield'
  // does not collide with Springfield, MO). Batch 1 shipped 2026-07-06:
  //   quincy      - Marina Bay waterfront & clock tower | Sswonk | CC BY 3.0
  //   somerville  - Union Square, Boston skyline beyond | 4300streetcar | CC BY 4.0
  //   springfield - Downtown skyline across the Connecticut River | Steven Polom | CC BY 2.0
  //   waltham     - Moody Street downtown | Traveler100 | CC BY-SA 3.0
  //   worcester   - Downtown skyline from Union Station | 4300streetcar | CC BY 4.0
  quincy: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/quincy.jpg' },
  somerville: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/somerville.jpg' },
  // Springfield exists in MA (downtown skyline) and MO (Gillioz Theatre streetscape,
  // added with the VA/MD/MO batch). Array of state-scoped variants, resolved by
  // getBuildingImages's multi-variant loop. MA file = cities/springfield.jpg;
  // MO file = cities/springfield-mo.jpg (suffix avoids collision).
  springfield: [
    { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/springfield.jpg' },
    { state: 'MO', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/springfield-mo.jpg' },
  ],
  waltham: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/waltham.jpg' },
  worcester: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/worcester.jpg' },
  // Massachusetts batch 2 shipped 2026-07-06 (operator round-2 review):
  //   boston      - Financial District skyline from Boston Harbor (distinct from the
  //                 MA state banner's Charles-River skyline) | Beyond My Ken | CC BY-SA 4.0
  //   brockton    - Downtown Main St, Enterprise Bldg + City Hall dome | Tyoung0543 | CC BY-SA 4.0
  //   cambridge   - MIT Great Dome & Killian Court | Yishen Miao | CC BY-SA 3.0
  //   fall-river  - St. Anne's Church & Shrine over Kennedy Park | Leonardo DaSilva | CC BY 3.0
  //   lowell      - Boott Cotton Mills & Eastern Canal | National Park Service | Public Domain
  //   lynn        - Downtown Lynn with Nahant Bay | Terageorge | CC BY-SA 4.0 [horizon leveled]
  //   medford     - Medford Square | John Phelan | CC BY 3.0
  //   new-bedford - Whaling District cobblestone street | Infrogmation | CC BY 2.5
  //   newton      - Newton City Hall & War Memorial | Kenneth C. Zirkel | CC BY-SA 4.0 [leveled]
  boston: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/boston.jpg' },
  brockton: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/brockton.jpg' },
  cambridge: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/cambridge.jpg' },
  'fall river': { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fall-river.jpg' },
  lowell: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lowell.jpg' },
  lynn: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lynn.jpg' },
  medford: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/medford.jpg' },
  'new bedford': { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/new-bedford.jpg' },
  newton: { state: 'MA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/newton.jpg' },
  // Utah city banners (Wikimedia Commons; state-scoped UT). Wave 1 batch shipped 2026-07-06:
  //   provo       - Downtown Provo with Y Mountain | Farragutful | CC BY-SA 4.0
  //   orem        - Mount Timpanogos over Orem | An Errant Knight | CC BY-SA 4.0
  //   ogden       - Historic 25th Street & Union Station | sirrobot (Flickr) | CC BY 2.0
  //   sandy       - Wasatch Range above Sandy | Scott Catron | CC BY-SA 3.0
  //   west jordan - Gardner Mill, Gardner Village | Tricia Simpson | CC BY-SA 3.0
  //   st. george  - St. George below the red sandstone cliffs | Stan Shebs | CC BY-SA 3.0
  //   lehi        - Lehi valley: Utah Lake + Wasatch | Don Ramey Logan | CC BY 4.0
  provo: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/provo.jpg' },
  orem: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/orem.jpg' },
  ogden: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/ogden.jpg' },
  sandy: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/sandy.jpg' },
  'west jordan': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/west-jordan.jpg' },
  'st. george': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/st-george.jpg' },
  lehi: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lehi.jpg' },
  // UT Wave 1 redos shipped 2026-07-06 (operator round-2):
  //   salt lake city  - Utah State Capitol (distinct from UT state banner's SLC skyline) | Pocksuppet1999 | CC BY-SA 3.0
  //   layton          - suburban neighborhood + Wasatch | D. Sharon Pruitt | CC BY 2.0
  //   west valley city- West Valley City Hall | Ben P L | CC BY-SA 2.0
  //   murray          - historic downtown State Street | CountyLemonade | CC BY 3.0
  //   draper          - Draper Temple + Wasatch foothills | Leon7 | CC BY-SA 3.0
  'salt lake city': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/salt-lake-city.jpg' },
  layton: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/layton.jpg' },
  'west valley city': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/west-valley-city.jpg' },
  murray: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/murray.jpg' },
  draper: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/draper.jpg' },
  // UT Wave 2 batch (19 smaller cities, operator-certified 2026-07-06). Wikimedia Commons;
  // thin-coverage towns lean on landmarks/mountain-backdrops.
  //
  // ⚠ The authors below were RECOVERED on 2026-09-10/11, not transcribed. This batch shipped
  // reading 'Attribution in review notes' and named nobody -- those notes were a session
  // artifact and are in neither the repo nor commit df538f07, which lists the 19 cities and
  // stops at 'Licensed Wikimedia Commons'. Treasury Tracker raised it as a licence-compliance
  // gap (TT note 2026-09-10): a CC BY / CC BY-SA image shown without its author is a breach,
  // and 'Wikimedia Commons' names nobody, so they could not ship these behind a placeholder
  // either -- all 19 were omitted from their catalog.
  //
  // Method, since these are recovered rather than certified: every banner in this batch was
  // composed to 1700x540 FIRST, so each is a CROP of its source and a whole-image comparison
  // cannot see the match (this is what defeated the columbus recovery in GA-4). Each banner
  // was located inside candidate frames by multi-scale template matching, scored by mean
  // absolute difference per channel over the located rectangle, and then LOOKED AT beside its
  // candidate. Calibrated on the one pair whose answer was already known, macon: true source
  // 10.85, nearest non-match 29.49. Every line below scored <= 13.5 with correlation >= 0.925
  // against a runner-up of 18 or worse (usually 30-50), and every one was confirmed by eye.
  // Author and licence were read from each File: page via the Commons API, never inferred
  // from the ranking. Weakest margins, so re-check these two first if anything looks wrong:
  // mapleton (4.31 against a 18.19 runner-up) and cottonwood-heights (13.52, corr 0.925).
  // All 19 are now attributed; south salt lake was the last and took a third pass -- see the
  // note under the list for why a category sweep could never have found it.
  //
  // 🔑 THE LICENCES ARE NOT UNIFORM -- CC BY-SA 4.0, 3.0 and 2.0, CC BY 2.0, and one public
  //    domain file. The old header was wrong about the licence, not merely silent on it.
  //
  // title | author | license (source File: page in parentheses):
  //   alpine - snow-covered ridge above tile rooftops (File:Alpine 01.png)
  //            | TungstenKing | CC BY-SA 4.0
  //   bluffdale - aerial over the Traverse Mountain ridges toward the valley
  //            (File:Traverse Mountains (South Mountain), Draper and Alpine, Utah (67181504).jpg)
  //            | Ken Lund | CC BY-SA 2.0
  //   cedar hills - N Canyon Road dropping toward Utah Lake
  //            (File:South on N Canyon Rd, Cedar Hills, Utah, Jun 16.jpg) | An Errant Knight | CC BY-SA 4.0
  //   cottonwood heights - hillside homes in autumn colour below the Wasatch
  //            (File:Homes in the Mountains - Cottonwood Heights - Utah (52838760022).jpg)
  //            | Tony Webster | CC BY 2.0
  //   eagle mountain - the planted median of Pony Express Parkway
  //            (File:Pony Express Parkway in Eagle Mountain, Utah.jpg) | Helen854 (en.wikipedia) | Public domain
  //   herriman - Butterfield Canyon overlook, the mine terrace at left and the valley beyond
  //            (File:Butterfield Canyon (Utah).jpg) | Terry Ott | CC BY 2.0
  //   lindon - the US-89 signal run looking south-east
  //            (File:Southeast on US-89 in Lindon, Utah, Jun 16.jpg) | An Errant Knight | CC BY-SA 4.0
  //   mapleton - the derelict timber barn below the Wasatch
  //            (File:Old, often photographed, barn in Mapleton, Utah.JPG) | An Errant Knight | CC BY-SA 4.0
  //   midvale - the brick 'Midvale City Old Town' sign
  //            (File:Midvale CIty Old Town sign.JPG) | An Errant Knight | CC BY-SA 4.0
  //   millcreek - the west face of Mount Olympus
  //            (File:June 2008 - Mount Olympus Utah.jpg) | Jeff McGrath (Climbjm) | CC BY-SA 3.0
  //   payson - Payson Utah Temple with the valley and hills behind
  //            (File:Paysonutah.jpg) | Whatsupchadjames | CC BY-SA 4.0
  //   pleasant grove - historic-district storefronts under the Rexall Drugs sign
  //            (File:Pleasant Grove Historic District commercial buildings.jpg) | Ken Lund | CC BY-SA 2.0
  //   salem - east across Salem Pond to the mountain
  //            (File:East across Salem Lake, Salem, Utah, Jul 17.jpg) | An Errant Knight | CC BY-SA 4.0
  //   santaquin - Main Street looking east into the mountainside
  //            (File:East on Main Street, Santaquin, Utah, May 16.jpg) | An Errant Knight | CC BY-SA 4.0
  //   saratoga springs - reeds along the Utah Lake shore, range beyond
  //            (File:Utah Lake from Saratoga Springs dyeclan.com - panoramio.jpg) | The Dye Clan | CC BY-SA 3.0
  //   south jordan - Oquirrh Lake at Daybreak, houses and the Wasatch beyond
  //            (File:Daybreak Community Utah 2011-06-20.JPG) | Dean Derhak | CC BY-SA 3.0
  //   south salt lake - looking south at the S-Line level crossing at S 400 East, townhouses
  //            under construction behind (File:S-Line S 400 E level crossing, South Salt Lake,
  //            Utah, Oct 16.jpg) | An Errant Knight | CC BY-SA 4.0
  //   taylorsville - the front elevation of Taylorsville library
  //            (File:Taylorsville Library front view.jpg) | Bobjgalindo | CC BY-SA 4.0
  //   vineyard - railroad track curving toward Cascade Mountain, shot from a FrontRunner train
  //            (File:East at Cascade Mountain on FrontRunner, Jul 16.jpg) | An Errant Knight | CC BY-SA 4.0
  //
  // 🔑 SOUTH SALT LAKE RESISTED TWO SWEEPS BEFORE A TITLE SEARCH FOUND IT, AND THE REASON IS
  //    WORTH KEEPING. It was marked AUTHOR/LICENCE UNRESOLVED on 2026-09-10 after two passes
  //    failed: Category:South Salt Lake, Utah at depth 2 plus S-Line / Sugar House streetcar /
  //    TRAX / UTA / Central Pointe / 300 West full-text searches -- 296 files, 280 comparable,
  //    best score 41.88 where a true match lands under 13.5. Resolved 2026-09-11 by
  //    `intitle:"South Salt Lake"` in the File namespace: 61 titles, and the banner's source
  //    is the second one a human eye would pick from that list, at MAD 5.83 / corr 0.989
  //    against 44.96 for the next best.
  //    THE FILE IS NOT IN ANY SOUTH SALT LAKE CATEGORY. Its categories are 'Level crossings in
  //    Utah', 'S Line (Utah Transit Authority)', 'Photographs by An Errant Knight', 'Stop signs
  //    in Utah' and so on -- no city category at all, which is why a category walk could not
  //    reach it however deep it went. Torrance in the LA-county block failed the same way and
  //    was found through the en.wikipedia article's image list. So when a category sweep comes
  //    up empty, the subject is often filed by WHAT IT IS rather than WHERE IT IS: try an
  //    intitle: search on the place name, the photographer's own category, and article image
  //    lists before concluding the source is unrecoverable.
  //    With this line the batch is complete: all 19 UT Wave 2 banners carry an author.
  alpine: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/alpine.jpg' },
  bluffdale: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bluffdale.jpg' },
  'cedar hills': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/cedar-hills.jpg' },
  'cottonwood heights': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/cottonwood-heights.jpg' },
  'eagle mountain': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/eagle-mountain.jpg' },
  herriman: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/herriman.jpg' },
  lindon: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lindon.jpg' },
  mapleton: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/mapleton.jpg' },
  midvale: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/midvale.jpg' },
  millcreek: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/millcreek.jpg' },
  payson: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/payson.jpg' },
  'pleasant grove': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/pleasant-grove.jpg' },
  salem: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/salem.jpg' },
  santaquin: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/santaquin.jpg' },
  'saratoga springs': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/saratoga-springs.jpg' },
  'south jordan': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-jordan.jpg' },
  'south salt lake': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-salt-lake.jpg' },
  taylorsville: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/taylorsville.jpg' },
  vineyard: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/vineyard.jpg' },
  // UT Wave 2 redos shipped 2026-07-06 (operator round-2): completes all 36 UT coverage cities.
  //   american fork - Mount Timpanogos Utah Temple (facade) | Rick Willoughby | CC BY 2.0
  //   holladay      - Holladay Village center + Mount Olympus | Derrellwilliams | CC BY-SA 4.0
  //   riverton      - strip with Wasatch behind | An Errant Knight | CC BY-SA 4.0
  //   spanish fork  - street with Wasatch behind | Ken Lund | CC BY-SA 2.0
  //   springville   - Main St below snowy Wasatch | Sbharris | CC BY-SA 3.0
  'american fork': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/american-fork.jpg' },
  holladay: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/holladay.jpg' },
  riverton: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/riverton.jpg' },
  'spanish fork': { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/spanish-fork.jpg' },
  springville: { state: 'UT', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/springville.jpg' },
  // Texas city banners (Wikimedia Commons; state-scoped 'TX' so 'nevada'/'anna'
  // etc. do not collide with same-named cities elsewhere). Collin County + East
  // TX (Longview). Operator-certified 2026-07-06. Keys are space-form to match
  // coverage.js browse_label; storage files are hyphenated.
  //   allen        - steam locomotive at the Allen Heritage Center | CityofAllen | CC BY-SA 4.0
  //   anna         - 1894 Sherley & Bros Hardware Store ("Beech-Nut" ghost mural) | Ebmrreditor | CC BY-SA 4.0
  //   blue ridge   - Tilton Street downtown storefronts | Michael Barera | CC BY-SA 4.0
  //   celina       - historic downtown square | Nicolas Henderson | CC BY 2.0
  //   fairview     - rural ranch scene, Hart Road ("Keeping it Country") | Fairsaka | Public Domain
  //   farmersville - historic brick Main Street | Michael Barera | CC BY-SA 4.0
  //   frisco       - George A. Purefoy Municipal Center & clock tower | Michael Barera | CC BY-SA 4.0
  //   josephine    - Josephine City Park gazebo | Michael Barera | CC BY-SA 4.0
  //   lavon        - U.S. Post Office | Michael Barera | CC BY-SA 4.0
  //   longview     - Fredonia Street historic downtown | Michael Barera | CC BY-SA 4.0
  //   mckinney     - historic downtown square | Rick Ray | CC BY 2.0
  //   murphy       - Municipal Court & Police building | Flimbone08 | CC BY-SA 4.0
  //   nevada       - Cottonwood Creek Baptist Church | Michael Barera | CC BY-SA 4.0
  //   parker       - Southfork Ranch (the "Dallas" Ewing mansion) | Carol M. Highsmith | Public Domain
  //   plano        - Legacy West / Shops at Legacy plaza | Mohidshahab | CC BY-SA 4.0
  //   princeton    - "PRINCETON" municipal water tower | Pinecar | CC0
  //   prosper      - historic grain-elevator townscape | Colby Nate | CC BY 2.0
  //   richardson   - UT Dallas Engineering & Computer Science Complex | Stan9999 | Public Domain
  //   van alstyne  - historic Main Street & water tower | Renelibrary | CC BY-SA 3.0
  //   weston       - Weston City Hall (oldest town in Collin County) | City0fWeston | CC BY-SA 4.0
  // Coverage gaps (no licensed Commons photo -> tier-gradient fallback, operator-accepted):
  // Melissa, Saint Paul, Lowry Crossing, Lucas.
  allen: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/allen-v2.jpg' },
  anna: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/anna.jpg' },
  'blue ridge': { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/blue-ridge.jpg' },
  celina: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/celina.jpg' },
  // Fairview exists in both TX (Collin County) and OR (Multnomah County); this
  // entry is an ARRAY of state-scoped variants resolved by getBuildingImages's
  // multi-variant loop. TX file = cities/fairview.jpg; OR file = cities/fairview-or.jpg.
  fairview: [
    { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fairview.jpg' },
    { state: 'OR', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fairview-or.jpg' },
  ],
  farmersville: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/farmersville.jpg' },
  frisco: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/frisco.jpg' },
  josephine: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/josephine.jpg' },
  lavon: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/lavon.jpg' },
  longview: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/longview.jpg' },
  mckinney: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/mckinney.jpg' },
  murphy: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/murphy.jpg' },
  nevada: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/nevada.jpg' },
  parker: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/parker.jpg' },
  plano: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/plano.jpg' },
  princeton: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/princeton.jpg' },
  prosper: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/prosper.jpg' },
  richardson: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/richardson.jpg' },
  'van alstyne': { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/van-alstyne.jpg' },
  weston: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/weston.jpg' },
  // Tarrant County city banners (2026-08-08 Tarrant seed). Wikimedia Commons,
  // ground-level daytime views per the standing no-aerial/no-AI banner rule.
  // State-scoped 'TX' matters more than usual here: Arlington, VA is a covered
  // jurisdiction (see the VA block above), so an unscoped 'arlington' key would
  // serve the Texas photo there the moment VA gets a banner.
  // Keys are space-form to match coverage.js browse_label; storage files are hyphenated.
  //   arlington    - City Center plaza (operator pick over the Globe Life Park frame) | Michael Barera | CC BY-SA 4.0
  //   fort worth   - Downtown Fort Worth Skyline, Trinity Park across the river | DerekAyala27 | CC BY 4.0
  //   grapevine    - historic Main Street, "Great Taste of Grapevine" banner | diego_bf109 | CC BY-SA 2.0
  //   mansfield    - historic Main Street storefronts (Flowers Etc./Casa del Sol) | Renelibrary | CC BY-SA 4.0
  //   north richland hills - TEXRail Trinity Metro station platform | DerekAyala27 | CC BY 4.0
  // Coverage gap (operator-accepted 2026-08-08): Euless. Commons has only a
  // 1046x683 welcome sign, a high school and a Michaels storefront -- nothing
  // on-subject clears the 1700px minimum, so Euless takes the tier gradient.
  arlington: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/arlington.jpg' },
  'fort worth': { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fort-worth.jpg' },
  grapevine: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/grapevine.jpg' },
  mansfield: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/mansfield.jpg' },
  'north richland hills': { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/north-richland-hills.jpg' },
  // Austin (2026-08-18 Austin/Travis deep seed, migrations 1827-1831).
  //
  // ⚠ THE STATE BANNER MOVED FOR THIS. states/TX.jpg WAS this exact skyline photograph, so
  // Austin-the-capital and Texas-the-state were one subject. Rather than give Austin a
  // substitute view of itself, the state banner became the Chisos Mountains and this frame came
  // DOWN a tier — the same resolution WA used for Seattle, ME for Portland, OR for Mount Hood.
  // cities/austin.jpg is therefore BYTE-IDENTICAL to the pre-2026-08-18 states/TX.jpg
  // (sha256 62cba3d5..., 1700x540); this entry IS the archive, so no _archive copy was needed.
  //   austin - Austin, Texas Skyline 2018, downtown from Lady Bird Lake | Sk5893 | CC BY-SA 4.0
  //
  // The other way to resolve this collision is Nevada's: keep the state banner and give the
  // city a deliberately different vantage (NV state is the Las Vegas Strip, so the Las Vegas
  // city banner is the Welcome sign). That was offered and declined here — Austin's skyline
  // over Lady Bird Lake is the certified frame, and the alternatives that did NOT collide were
  // materially weaker in the 6:1 band.
  //
  // Migration 1831 backfilled representing_city='Austin'/representing_state='TX' onto the 11
  // city offices so this key resolves on its PRIMARY path. Before that it would still have
  // resolved for a typed address via the parse-the-address fallback in Results.jsx, but not
  // from the data — and never in ZIP mode, which returns null by design.
  // 🔴 Travis County's 12 offices deliberately keep representing_city = NULL (as Tarrant, King,
  // Collin and Dane do): a county-level representing_city would hijack the CITY banner for
  // every address in the county.
  austin: { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/austin.jpg' },
  // Travis County reads as the COUNTY, not as Austin: Hamilton Pool Preserve, the collapsed
  // grotto on the west side of the county. Deliberately not the skyline, which now sits one
  // tier down at cities/austin.jpg — the same separation King County keeps from Seattle
  // (Snoqualmie Falls) and Dane from Madison (the Driftless).
  //   travis county - Hamilton Pool Preserve | Fredlyfish4 | CC BY-SA 4.0
  // 7986x2502 source, centred crop (wider than 3.148:1), 7877px retained against a 1700 target.
  //
  // ⚠ The frame contains beachgoers. Operator-reviewed and accepted 2026-08-18: at the shipped
  // 1700x540 they are 10-20px silhouettes with no facial detail — a distant crowd at a public
  // swimming hole, not identifiable individuals. This is NOT the same call as the Barton Springs
  // and Barton Creek frames rejected the same day, where subjects filled the FOREGROUND at close
  // range. The distinction is distance and scale, not the presence of people.
  //
  // ⚠ HOW THIS KEY REACHES THE SCREEN, because it is not obvious. County offices carry
  // representing_city = NULL by design (a county-level value would hijack the CITY banner for
  // every address in the county), so this resolves ONLY via browse_label. That label comes from
  // the BACKEND: /api/essentials/location-search?q=Travis returns
  // "Travis County, TX · County" with has_local_data true. Verified against production.
  // 🔴 It does NOT come from COVERAGE_COUNTIES in coverage.js — that array has no importers, so
  // Rollup drops it entirely. Entries there are source documentation only.
  //   Test it by LABEL, not by geo_id: grepping a built bundle for "Travis County",
  //   "King County" and "Kitsap County" returns 0 each. The geo_id proxy quoted elsewhere in
  //   these files is unreliable — 48453 appears 4 times in a built bundle from unrelated
  //   population/FIPS data, which would read as "the entry shipped" when it did not.
  'travis county': { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/travis-county.jpg' },
  // Nevada city banners (Wikimedia Commons; state-scoped 'NV'). Operator-certified
  // 2026-07-06. Keys are space-form to match coverage.js browse_label; storage
  // files are hyphenated. Note: the NV STATE banner is the Las Vegas Strip, so the
  // Las Vegas CITY banner is deliberately the Welcome sign instead (distinct vantage).
  //   las vegas       - 'Welcome to Fabulous Las Vegas' sign (Betty Willis), Las Vegas Blvd | Christian David | CC BY-SA 4.0
  //   henderson       - Lake Las Vegas South Shore (villas, lake, desert mountains) | Coolcaesar | CC BY-SA 4.0
  //   north las vegas - Aliante Nature Discovery Park (pond, pavilion, geese) | Kim Dung Ho | CC BY 2.0
  //   boulder city    - Hoover Dam from the overlook (the public-works landmark that defines the town) | Karlis Dambrans | CC BY 2.0
  'las vegas': { state: 'NV', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/las-vegas.jpg' },
  henderson: { state: 'NV', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/henderson.jpg' },
  'north las vegas': { state: 'NV', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/north-las-vegas.jpg' },
  'boulder city': { state: 'NV', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/boulder-city.jpg' },
  // Virginia + Maryland + Missouri city banners (FINAL batch, operator-certified
  // 2026-07-06). Licensed Wikimedia Commons; state-scoped. Keys are space-form to
  // match coverage.js browse_label; storage files hyphenated. Springfield MO is in
  // the springfield array above (state 'MO'), NOT here, to share that key with MA.
  //   alexandria    - Old Town King St historic storefronts | DiscoA340 | CC BY-SA 4.0
  //   falls church  - 'The Falls Church' (the 1769 namesake Episcopal church) | Southerngs | CC BY-SA 3.0
  //   leonardtown   - St. Mary's County Courthouse (county seat) + Maryland flag | Dougtone | CC BY-SA 2.0
  alexandria: { state: 'VA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/alexandria.jpg' },
  'falls church': { state: 'VA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/falls-church.jpg' },
  leonardtown: { state: 'MD', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/leonardtown.jpg' },
  // Arizona COUNTY banner (first county-tier CURATED_LOCAL key). Reads as Pima
  // County the place (Santa Catalina Mountains + Sonoran-desert saguaro foreground),
  // deliberately distinct from the future Tucson CITY banner (Phase 194, a downtown
  // streetscape) and the AZ STATE banner (the Phoenix skyline). Key is space-form to
  // match coverage.js browse_label 'Pima County'; storage file is hyphenated.
  //   pima county   - Santa Catalina Mountains from West Saguaro National Park near Tucson | WClarke | CC BY-SA 4.0
  'pima county': { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/pima-county.jpg' },
  // California COUNTY banner (Phase 201, second county-tier CURATED_LOCAL key). Reads
  // as Riverside County the place — the historic Mission Inn facade in downtown
  // Riverside (the county seat civic landmark), deliberately distinct from the future
  // Palm Springs (Phase 202) and Indio (Phase 203) CITY banners in the same Coachella
  // Valley track. Key is space-form to match coverage.js browse_label 'Riverside
  // County'; storage file is hyphenated.
  //   riverside county - Mission Inn Hotel in Riverside, California | Maliagould | CC BY-SA 4.0
  'riverside county': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/riverside-county.jpg' },
  // Coachella Valley / Riverside County CITY banners (surface on address search via
  // representingCity; no coverage chip). Longest-key-first matching keeps 'riverside county'
  // (county browse) distinct from 'riverside' (city address). All CA, state-scoped.
  //   riverside     - Fox Theater, Riverside, California | John Margolies | Public domain
  'riverside': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/riverside.jpg' },
  //   temecula      - Old Town Temecula | John Ward (jdubphoto.com) | CC BY-SA 3.0
  'temecula': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/temecula.jpg' },
  //   palm springs  - Palm Springs Palm Canyon Dr | R. Haupt (Renhau) | CC BY-SA 3.0
  'palm springs': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/palm-springs.jpg' },
  // Coachella Valley, second pass (2026-11-28): Indio re-cut, plus Coachella, La Quinta,
  // Palm Desert and Indian Wells. Each was cropped by the operator in the banner-picker
  // artifact with the 6:1 desktop band and the 13:4 phone cut shown live, and saved there
  // as a crop (fractions of the source) plus a band position. The band position IS the
  // `focus` below -- copy it with the src or the band re-centres.
  //   Pure crop to 1700x540 from the Commons file (3840px rendition; Indio from the 2894px
  //   original), downscaled only -- no crop was enlarged. No colour or contrast changes.
  //   Each asset verified byte-identical (sha256) off the plain and a cache-busted URL.
  //   Crop record: ev-accounts backend/data/_banners/coachella-valley-2026-11-28.json.
  //
  // Indio: SAME photograph as before, re-cut. The old cities/indio.jpg was a tight cut that
  // was mostly sky and cropped off the lower row of club emblems; this one takes the full
  // width, keeps the whole sign, and holds the band at the top ('50% 0%') so desktop keeps
  // the "Indio" lettering. NEW FILENAME (-v2) on purpose: overwriting in place leaves the
  // CDN serving the old bytes (see bend-v2). cities/indio.jpg is left in the bucket.
  //   indio         - "Welcome to Indio" sign on the palm-lined city boulevard | Northwalker | CC0
  'indio': { state: 'CA', focus: '50% 0%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/indio-v2.jpg' },
  //   coachella     - Coachella City Hall | Visitor7 | CC BY-SA 3.0
  'coachella': { state: 'CA', focus: '50% 17%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/coachella.jpg' },
  //   la quinta     - Andalusia Country Club, La Quinta | John D. from Pasadena, USA | CC BY 2.0
  'la quinta': { state: 'CA', focus: '50% 58%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/la-quinta.jpg' },
  //   palm desert   - El Paseo, Palm Desert | Visitor7 | CC BY-SA 3.0
  'palm desert': { state: 'CA', focus: '50% 74%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/palm-desert.jpg' },
  //   indian wells  - Indian Wells Tennis Garden grounds in the evening | IvanAndreevich | CC BY 3.0
  'indian wells': { state: 'CA', focus: '50% 49%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/indian-wells.jpg' },
  // Arizona CITY banner (Phase 194; banner image refreshed post-UAT). The historic
  // Hotel Congress corner on Congress Street in downtown Tucson (rooftop "HOTEL
  // CONGRESS 100" sign, Mission-Revival brick facade, streetcar wires) — a real,
  // level, ground-level street scene of the downtown historic district, reads as
  // Tucson the CITY, deliberately distinct from the Pima COUNTY landscape banner
  // (Catalinas + saguaro) and the AZ STATE banner (the Phoenix skyline). Single-variant
  // key (no same-named-city collision in the covered set); storage file cities/tucson.jpg.
  //   tucson        - Tucson May 2019 28 (Hotel Congress) | Michael Barera | CC BY-SA 4.0
  tucson: { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/tucson.jpg' },
  // Oro Valley community banner (Phase 195). The Cañada del Oro (CDO) Riverfront Park
  // pedestrian trail bridge — a distinctive rust-colored arched truss over the wash,
  // deliberately distinct from the Pima COUNTY Catalina/Pusch-Ridge landscape banner,
  // the Tucson CITY downtown streetscape, and the AZ STATE Phoenix skyline (its
  // mountains sit small in the far background; the bridge is the subject). Single-variant
  // key (no same-named-city collision); storage file cities/oro-valley.jpg (hyphenated),
  // coverage.js label is space-form 'Oro Valley'.
  //   oro valley    - Oro Valley CDO Trail Bridge | Djmaschek | CC BY-SA 3.0
  'oro valley': { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/oro-valley.jpg' },
  // Marana community banner (Phase 196). Hole #3 at The Golf Club at Dove Mountain
  // (Saguaro) — a real, ground-level Sonoran-desert golf scene (green fairway, water
  // hazard, saguaros) with the LOW distant Tortolita/Tucson ranges on the horizon.
  // Deliberately by the Tortolita range, NOT the Catalinas — so it does not collide
  // with the Pima COUNTY Catalina/Pusch-Ridge landscape banner, the Oro Valley CDO
  // Trail Bridge, the Tucson CITY downtown streetscape, or the AZ STATE Phoenix skyline.
  // Single-variant single-word key (no same-named-city collision); storage cities/marana.jpg.
  //   marana        - The Golf Club at Dove Mountain (Saguaro) no 3 | Bernard Gagnon | CC BY-SA 3.0
  marana: { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/marana.jpg' },
  // Sahuarita community banner (Phase 197). Sahuarita Lake (Rancho Sahuarita) in the
  // foreground with the Santa Rita Mountains (Mount Wrightson, due south) on the horizon —
  // a real, ground-level Santa-Cruz-Valley lakeshore scene. Deliberately the Santa Ritas
  // (SOUTH), NOT the Catalinas — so it does not collide with the Pima COUNTY Catalina/
  // Pusch-Ridge landscape banner or the Oro Valley CDO Trail Bridge; also distinct from the
  // Marana Tortolita/Dove-Mountain shot, the Tucson CITY downtown streetscape, and the AZ
  // STATE Phoenix skyline. Southern/Santa-Cruz-Valley identity (D-03 — no Catalinas, no
  // Tortolita). Single-variant single-word key (no same-named-city collision); storage
  // cities/sahuarita.jpg.
  //   sahuarita     - View from the northern edge of Sahuarita Lake (winter 2007) | Brian Basgen | CC BY-SA 3.0
  sahuarita: { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/sahuarita.jpg' },
  // South Tucson community banner (Phase 198). The South Tucson Municipal Complex / City Hall
  // — the arched "Administration" civic building with the blue "SOUTH TUCSON MUNICIPAL COMPLEX
  // 1601" monument sign and city seal — a real, ground-level CIVIC/URBAN streetscape (the sign
  // + seal make the jurisdiction unambiguous). This is the milestone's ONE non-landscape banner
  // (D-04): deliberately people/street/civic, NOT landscape. It avoids the Pima COUNTY
  // Catalinas, the Oro Valley CDO Trail Bridge, the Marana Tortolita/Dove-Mountain shot, the
  // Tucson CITY downtown/Hotel-Congress streetscape, the Sahuarita Lake/Santa-Ritas, and the
  // AZ STATE Phoenix skyline. (Operator-selected 2026-07-17 over a Star Motel roadside-signage
  // alt, for unambiguous civic identity.) QUOTED key (contains a space — mirrors the
  // 'oro valley' style, NOT the unquoted single-word marana:/sahuarita: style); single-variant
  // (no same-named-city collision); storage cities/south-tucson.jpg.
  //   south tucson  - South Tucson City Hall / Municipal Complex (Southtucson1.JPG) | Rgper22008 (Wikimedia Commons) | Public Domain
  'south tucson': { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-tucson.jpg' },
  // Washington: Seattle + King County (2026-08-14 Seattle deep seed, Task 9).
  // Operator-certified from a side-by-side artifact review at both shipped crop
  // ratios. State-scoped 'WA'; keys are space-form; storage files hyphenated.
  //
  // ⚠ THE STATE BANNER MOVED FOR THIS. states/WA.jpg WAS this exact Kerry Park
  // photograph, so Seattle-the-city and Washington-the-state were one subject.
  // Rather than give the state's largest city a side street, the state banner
  // became Hurricane Ridge and the Seattle shot came DOWN a tier — the same
  // resolution Maine used for its Portland skyline and Oregon for Mount Hood.
  // cities/seattle.jpg is therefore BYTE-IDENTICAL to the pre-2026-08-14
  // states/WA.jpg (sha256 8170493..., 1700x462, already brightened), which is
  // also why no _archive copy was needed: this entry IS the archive.
  //   seattle     - Seattle skyline from Kerry Park, Space Needle and Mt. Rainier | Daniel Schwen | CC BY-SA 4.0 [brightened]
  //
  // King County reads as the county, not as Seattle: Snoqualmie Falls from the
  // public overlook, anchor 0.45, then brightened (gamma 0.82, brightness 1.14,
  // contrast 1.06, color 1.08) because the whole Commons category is overcast.
  // The falls are a VERTICAL subject and crop badly to 3.15:1 — tighter windows
  // read as generic whitewater, so this frame keeps Salish Lodge for scale.
  // ⚠ Rejected on its own caption: 'Snoqualmie Falls August 18' is the prettiest
  // file in the category and its photographer describes it as "Wildfire Season
  // 2021. After three days on intense smoke" — that pink alpenglow is smoke.
  //   king county - Snoqualmie Falls from the public overlook | Kpsudeep | CC BY-SA 4.0 [brightened]
  //
  // ⚠ King County's 14 offices all carry representing_city = NULL (same as Dane,
  // Pima and Riverside), so this key resolves ONLY through browse_label in browse
  // mode — it needs the coverage.js 'King County' entry to have a path to screen.
  // Seattle's 11 offices DO carry representing_city = 'Seattle', so the city key
  // also resolves in address mode without the Beaverton-style backfill.
  seattle: { state: 'WA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/seattle.jpg' },
  'king county': { state: 'WA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/king-county.jpg' },

  // Washington, second pass: Bainbridge Island + Kitsap County (2026-08-17, the
  // Bainbridge finish-up — EV-Accounts mig 1820). Operator-certified from a
  // side-by-side artifact that rendered every candidate in the REAL SectionBanner
  // at BOTH shipped ratios, so each was judged on its rendered slice rather than
  // its full frame. State-scoped 'WA'; keys space-form, storage files hyphenated.
  //
  // Both frames were chosen because their subject is a HORIZONTAL BAND and so
  // survives the 6/1 desktop crop, which keeps only the middle 52.5%. That is the
  // exact property Bend lacked when it shipped broken.
  //   bainbridge island - Eagle Harbor and the Seattle ferry at the Bainbridge terminal | Ecoscapes | CC BY-SA 4.0
  //   kitsap county     - The Manette Bridge from the Bremerton waterfront | Joe Mabel | CC BY-SA 4.0
  //
  // ⚠ Rejected, and worth recording because it is the cheapest lesson here: the
  // best-composed frame of the eight reviewed was Poulsbo at night across Liberty
  // Bay (Jonathan Miske, CC BY-SA 2.0) — a flawless horizontal band of town lights
  // and reflections. It lost twice over: no other banner in this registry is a
  // night shot, and one small waterfront town cannot stand in for a county that is
  // mostly Bremerton, Silverdale and Port Orchard.
  //
  // ⚠ These two keys reach the screen by DIFFERENT routes, and only one of them
  // works from an address. Bainbridge Island's 7 council offices carry
  // representing_city = 'Bainbridge Island', so that key resolves in address mode.
  // Kitsap County's 9 offices carry representing_city = NULL (same as King, Dane,
  // Pima and Riverside), so 'kitsap county' resolves ONLY through browse_label —
  // it depends on the coverage.js 'Kitsap County' entry, which already exists.
  // A Bainbridge address therefore shows the ferry, never the bridge.
  //
  // ⚠ Key is the full phrase 'bainbridge island', not 'bainbridge'. The lookup is
  // a substring test over the caller's city, and Bainbridge is also a town in GA,
  // OH, NY and PA; the state scope catches those, but the longer key is the guard
  // that does not depend on the caller passing a state at all.
  'bainbridge island': { state: 'WA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bainbridge-island.jpg' },
  'kitsap county': { state: 'WA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/kitsap-county.jpg' },

  // Washington, third pass: Duvall + Redmond (2026-10-06 deep seed, EV-Accounts
  // CC_0190/CC_0191/CC_0192). Both are King County cities. Operator-certified
  // 2026-10-06 from an artifact that rendered every candidate in the REAL 6/1
  // desktop band WITH the mandatory dark overlay composited on — a band judged
  // without that overlay is not the production render.
  //   duvall  - Duvall Public Library, King County Library System | Joe Mabel | CC BY-SA 3.0
  //   redmond - Drone view of downtown Redmond | Spicypepper999 | CC0
  //
  // 🔴 BOTH CARRY focus '50% 25%', AND FOR DUVALL IT IS LOAD BEARING. The library's
  // "DUVALL LIBRARY" signboard is the only thing in the frame that names the town,
  // and it sits ABOVE the centre band: at the default 50% the sign is clipped by the
  // top edge, and at 75% or 100% it is gone entirely and the banner is anonymous
  // windows and a book drop. 25% puts the sign in the upper third with the façade
  // beneath it. Redmond was solved the same way — past 50% the aerial fills with a
  // car park and a flat roof, while 25% holds the densest run of downtown blocks
  // and the light-rail guideway.
  //
  // ⚠ ADJACENCY DECIDED DUVALL, not just availability. King County is already
  // Snoqualmie Falls, and Duvall sits in that same river valley, so any valley or
  // farmland frame would have read as a second cut of the county's banner. The
  // library is the one candidate that is unmistakably the TOWN.
  //
  // ⚠ Commons has almost nothing for Duvall: a six-kilometre geosearch returned nine
  // files wide enough to use and most of them are photographs of Earth taken from the
  // ISS. The rejected alternative was a Cherry Valley dairy barn — characteristic, but
  // with power lines across the sky and a road shoulder in the band. If a better frame
  // ever exists, this is the entry to replace.
  //
  // ⚠ 'redmond' is state-scoped because Redmond, OREGON is a real city (Deschutes
  // County) and is not seeded today. If it is later, it keys separately the way the two
  // Saint Pauls already do. Do not widen this key.
  //
  // Both cities' 8 offices carry representing_city ('Duvall' / 'Redmond'), so unlike
  // King and Kitsap these two keys resolve in ADDRESS mode as well as browse.
  duvall: { state: 'WA', focus: '50% 25%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/duvall.jpg' },
  redmond: { state: 'WA', focus: '50% 25%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/redmond.jpg' },
  // Florida — Knight program wave FL-7 (2026-08-30, operator-certified).
  // 🔴 match:'exact' is LOAD-BEARING. Substring matching would hand Miami's banner to
  // Miami Beach, Miami Gardens, Miami Lakes, Miami Shores, Miami Springs, North Miami and
  // West Miami, and Bradenton's to Bradenton Beach — all separate cities we do not seat.
  miami: { state: 'FL', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/miami.jpg' },
  bradenton: { state: 'FL', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/bradenton.jpg' },
  tallahassee: { state: 'FL', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/tallahassee.jpg' },
  // Tennessee — the first 'TN'-scoped key (2026-09-11, operator-approved). Nashville was the
  // largest coverage gap on the landing page: 42 officials, a complete Metro Council roster,
  // and no chip, purely because cities/nashville.jpg did not exist.
  //   nashville - Ryman Auditorium and the Lower Broadway honky-tonks, downtown towers behind
  //            (File:Nashville pano Opry Broadway.jpg) | Daniel Schwen | CC BY-SA 4.0
  //
  // ⚠ SOURCED AND CROPPED 2026-09-11; vertical anchor 0.94, which is unusually high and was
  // the operator's explicit call. At the default 0.5 (and even at 0.68) the desktop band is
  // half overcast sky with the Ryman roofline across it; the honky-tonk signage that actually
  // identifies Nashville sits in the bottom third of the frame and was being clipped away.
  // 0.94 puts the storefront row, the Tootsie's facade and the traffic signals INSIDE the
  // 6:1 band and leaves pavement as a thin strip at the lower edge. Cropped from the
  // 4600x2500 ORIGINAL, not a thumbnail (see the columbus note for why that matters).
  // Verified after upload: served bytes hash-match the local file, sha256 af6de2705d0284b7,
  // 263,238 bytes.
  //
  // 🔑 WHY THE ANCHOR AND NOT object-position: SectionBanner.jsx renders every banner with
  //    object-fit:cover and NO object-position, so the visible band is always the file's
  //    vertical middle, identically for all ~180 banners, with no per-banner override. Moving
  //    a single banner's visible band therefore has to happen in the FILE, by choosing which
  //    part of the scene lands in the middle. Do not add object-position to that component to
  //    fix one image: it would re-crop every banner in the registry at once.
  //
  // Rejected candidates, recorded so they are not re-proposed: a Fort Negley skyline (Jschnake,
  // CC BY-SA 4.0) and Kaldari's Cumberland panorama (public domain, and it carries the State
  // Capitol) both read as 'a city' rather than as Nashville; Lower Broadway at dusk
  // (Cpl. Vincent Needham, public domain) fails the daytime rule with half the frame empty
  // pavement; Shelby Park's river view has an unreadable distant skyline.
  // 🔴 AND ONE THAT PASSED EVERY AUTOMATED FILTER: 'File:City of Nashville skyline from Gulch -
  //    Oct 2019.jpg' (Marlamorrismusic, CC BY-SA 4.0) is a PORTRAIT OF A MAN against open sky.
  //    Correct licence, ample resolution, landscape aspect, and the word 'skyline' in the
  //    filename. Only looking at it caught that. Read the picture, never the title.
  nashville: { state: 'TN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/nashville.jpg' },
  // Georgia — Knight program wave GA-3 (2026-09-01, operator-certified). The program's
  // FIRST 'GA'-scoped key. Certified in BOTH production boxes, not on the full frame:
  // mobile 13/4 shows 96.9% (rows 8-531 of 540), desktop 6/1 shows 52.5% (rows 128-411).
  //   milledgeville - Old State Capitol / Georgia Military College, seen across State
  //                   House Square | Clifflandis | CC0 / Public Domain
  //
  // 🔴 THE OBVIOUS SUBJECT WAS REJECTED, AND THE REASON GENERALISES. Milledgeville's
  // signature building is the 1839 Old Governor's Mansion, and it FAILS this box. Both
  // available photographs are ~1.42:1 frontal portraits, so the 3.148:1 asset crop drops
  // 55% of the rows and the desktop band then keeps 52.5% of the rest — about a quarter of
  // the original. Swept at anchors 0.30/0.45/0.60 on two different photographs, every
  // result is a wall of windows with the pediment cropped off the top and the ground off
  // the bottom. That is the Bend, OR failure and the FL-7 failure in a third dress:
  // A FRONTAL BUILDING PORTRAIT IS NOT A BANNER SUBJECT. Prefer a horizontally arranged
  // subject, and prefer a source already near 3:1.
  //
  // 🔴 AND TEST COLOUR, NOT ONLY LICENCE AND RATIO. The two widest, most permissively
  // licensed sources found — Historic American Buildings Survey, federal work, public
  // domain, 1.62:1, which would have survived the desktop band better than anything else —
  // measured 100% GREYSCALE. Archival black and white beside a shelf of colour banners
  // reads as a fault, not a choice. No licence or aspect check catches that.
  //
  // ⚠ Georgia's STATE banner is the Atlanta skyline, so §8.1 needed no state-banner move
  // here — unlike Miami, where states/FL.jpg WAS the city's own skyline. Columbus and
  // Macon are clear for the same reason.
  milledgeville: { state: 'GA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/milledgeville.jpg' },
  // Georgia -- Knight program wave GA-4 (2026-09-01, operator-certified). Composed to
  // 1700x540 FIRST and then certified in BOTH production boxes, not on the full frame:
  //   columbus - the Eagle & Phenix mill row above the Chattahoochee whitewater course,
  //              seen from the west bank (File:Downtown Columbus, Georgia skyline.jpg)
  //              | PghPhxNfk | CC BY-SA 4.0
  //
  // ⚠ This line read '| CC BY-SA 4.0 | Wikimedia Commons' until 2026-09-10 -- a licence
  // sitting in the author slot with no author anywhere on the line, so a consumer reading
  // positionally (the documented contract, see line 106) published 'CC BY-SA 4.0' as the
  // photographer. Treasury Tracker's extractor refused it rather than guessing, which is how
  // it was caught. It was then marked AUTHOR UNRESOLVED for a day before TT recovered it.
  //
  // The author was NOT established by resemblance -- it was established by REPRODUCTION. TT
  // found the source in the GA-4 build's own working record (the upload step reads
  // asset_E_0.42.jpg at 363,180 bytes, and E resolves to the file above from that session's
  // A-E shortlist), then re-ran the compose step to check it. Verified here independently on
  // 2026-09-11 rather than taken on trust:
  //   - the live object is 363,180 bytes, sha256 32e8b5c91cd04892 (TT's stated hash is right)
  //   - re-running their recipe -- full-width 3.148:1 crop, vertical window centred at 42% of
  //     source height, LANCZOS to 1700x540 -- reproduces the live frame at pixel MAD 2.74
  //   - the two other anchors that build tried, 0.55 and 0.68, land at 60.66 and 60.79, which
  //     are the same figures TT reports, from a separate implementation
  //   - the matcher calibrated on the macon pair scores this source ncc 0.997 / MAD 8.26
  // ✅ AND IT REPRODUCES BYTE-FOR-BYTE. Stock Pillow 12.1.1, JPEG quality 90, cropping the
  // FULL-RESOLUTION original (4032x3021): 363,180 bytes, sha256 32e8b5c91cd04892 -- the live
  // object exactly. Verified 2026-09-11.
  //
  // 🔴 CORRECTION, AND THE TRAP IS THE REUSABLE PART. This block previously said byte-identity
  // was "NOT reproducible and should not be expected... because JPEG bytes depend on the
  // encoder", citing a 364,294-byte re-encode. That was wrong, and the cause was not the
  // encoder: that attempt re-encoded a 3840px-wide THUMBNAIL served by the Commons API, not
  // the 4032px original. Resizing 3840->1700 and 4032->1700 are different operations, so the
  // output differed and the difference was then blamed on the encoder. REPRODUCE FROM THE
  // ORIGINAL, NEVER FROM A `thumburl`. A thumbnail silently changes the answer while looking
  // like the same file, and it turns the strongest confirmation available -- an exact hash --
  // into a false negative that reads as evidence against a correct identification.
  // A different encoder or quality setting could still differ, so treat a byte mismatch as
  // "check your inputs first", not as a refutation. But do attempt the hash: it is decisive.
  //
  // 🔑 WHY THE SWEEP MISSED IT, WHICH IS THE REUSABLE PART. This exact file was the
  //    TOP-SCORING candidate in the sweep that gave up, at 29.92 -- and it was written off for
  //    failing the threshold. The 41 anchor steps tried over the vertical span all landed
  //    14-18px from the true crop, about 4px in the rendered banner, and on a detailed
  //    cityscape that reads as a different photograph. The same failure shows up in the UT
  //    Wave 2 recovery from the other direction: even the KNOWN-GOOD macon pair sat at MAD 15
  //    until a local search over scale and offset was added, after which it fell to 10.85 and
  //    the true Utah sources to 3.73-13.52. So: WHEN A SWEEP PRODUCES A CLEAR LEADER THAT
  //    STILL FAILS THE THRESHOLD, REFINE AROUND IT BEFORE RULING IT OUT. A near-miss on
  //    alignment is indistinguishable from a different photograph until you fix the alignment.
  // 🔴 And the leader was nearly discarded for a second reason -- see the homonym trap below.
  //    'Downtown Columbus, Georgia skyline' is the right city; the PUBLIC DOMAIN featured
  //    picture named 'Downtown Columbus View from Main St Bridge' is Columbus, OHIO.
  //
  // The desktop 6/1 band keeps only rows 128-411 of 540, so the crop was chosen to put the
  // mill row, the river and the rapids all inside that band -- the whitewater course is the
  // thing Columbus is known for, and it is a genuinely horizontal subject rather than a
  // frontal building portrait. Chroma measured 30.9 in the desktop band, so this is not
  // Milledgeville's greyscale trap.
  //
  // 🔴 THE BEST-LOOKING CANDIDATE WAS THE WRONG CITY, AND IT NEARLY SHIPPED. The largest,
  // best-licensed, most banner-shaped image the search returned was 'Downtown Columbus View
  // from Main St Bridge' -- 6188x4227, PUBLIC DOMAIN, a Wikimedia FEATURED PICTURE -- and it
  // is COLUMBUS, OHIO. Its own Commons categories say 'Columbus, Ohio skylines'. This wave
  // already met that homonym once, when a search for council-district geometry surfaced
  // gis.columbus.gov. Ohio is the bigger Columbus, so it ranks first on every generic search:
  // CHECK THE CITY, NOT THE NAME.
  //
  // ⚠ match:'exact' is load-bearing here for the usual reason -- substring matching would
  // hand this banner to any other Georgia place whose label contains 'columbus'.
  columbus: { state: 'GA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/columbus.jpg' },
  // Georgia -- Knight program wave GA-5 (2026-09-02, operator-certified). Composed to
  // 1700x540 FIRST and then certified in BOTH production boxes, not on the full frame:
  //   macon - the downtown Macon skyline seen across the tree line, with the domed
  //           building and the brick tower's white cupola reading as landmarks
  //           | Bubba73 | CC BY-SA 3.0 (own work)
  //   source: File:MaconSkyline.JPG (3008x920, the native 3.27:1 recorded below)
  //
  // ⚠ These two fields were REVERSED here until 2026-09-10, reading '| CC BY-SA 3.0 |
  // Bubba73, Wikimedia Commons, own work'. The author survived in the licence slot, so no
  // credit was lost, but a positional consumer published the licence as the photographer.
  // Corrected against the Commons File: page rather than by trusting the position: Treasury
  // Tracker pixel-matched cities/macon.jpg to File:MaconSkyline.JPG at 2.11 mean abs
  // difference per channel, against 62.69 for the other wide Macon skyline in the same
  // category (File:Macon night skyline2.JPG) (TT note 2026-09-10).
  //
  // The desktop 6/1 band keeps only rows 128-411 of 540, and this was the ONLY one of three
  // candidates whose subject sits inside that band. Its native 3.27:1 is almost exactly the
  // mobile 13/4 box, so that crop is close to lossless. Saturation measured 59.7 with a
  // channel spread of 30.7 in the desktop band -- the highest of the three, so this is not
  // Milledgeville's greyscale trap.
  //
  // 🔴 A COLOUR METRIC CANNOT SEE COMPOSITION, AND IT FLAGGED THE RIGHT FILE FOR THE WRONG
  // REASON. The rejected candidate ('Panoramic Macon Skyline', 8000x1615) tripped a low-
  // saturation test at 29.7 -- true, and not the actual disqualifier. It is a badly stitched
  // panorama with visible seams and mismatched exposure between panels, AND its skyline sits
  // at the very bottom of the frame, so the 6/1 box shows almost nothing but sky. Rendering
  // it in the real box is what caught that; no metric would have.
  //
  // ⚠ MACON HAS MORE HOMONYMS THAN COLUMBUS DID, so every candidate was verified against its
  // own Commons categories ('2009 in Macon, Georgia', 'Downtown Macon, Georgia') rather than
  // its title. Macon COUNTY, Georgia is a different, rural county some 60 miles from the city
  // of Macon -- whose parent county is BIBB -- and there are Macons in Missouri, Mississippi
  // and Illinois, plus Mâcon in France. CHECK THE CITY, NOT THE NAME.
  //
  // ⚠ match:'exact' is load-bearing for the usual reason, and more so here: substring
  // matching would hand this banner to Macon County GA as well as to the city.
  macon: { state: 'GA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/macon.jpg' },
  // Atlanta -- Knight program ATL-4, stage 5 (2026-10-17, operator-certified).
  //
  // 🔴🔴 THE STATE BANNER WAS THIS CITY. states/GA.jpg is "Midtown Atlanta skyline"
  // (Marc Merlin, CC BY-SA 4.0). Read in the 6/1 band it actually ships -- rows 128-411 --
  // the towers, the treeline and the whole downtown front all survive, so the Charlotte
  // escape hatch was not available: the state really does show the city. Resolved the
  // FL/Miami way, which is now also the MI and IN way: the skyline came DOWN a tier to
  // this key and the state moved to a whole-state subject at states/GA-v2.jpg.
  // Atlanta joins Miami, Detroit, Indianapolis, St. Louis, Charlotte, Wichita and Saint
  // Paul as a city whose state banner was already its own picture.
  //
  // 🟢 THIS IS A BYTE COPY, AND THAT IS THE POINT. states/GA.jpg is already exactly
  // 1700x540, on spec, so cities/atlanta.jpg is the same file under a new key -- sha256
  // verified identical after upload. Michigan had to re-render because states/MI.jpg was
  // off-spec at 1700x422, and that re-render is what cost eleven candidate frames. When
  // the state asset IS on spec, copying it is both cheaper and strictly more faithful:
  // the composition the operator already approved is the composition that ships.
  //
  // A NEW key needs no -v2: the stale-CDN rule is about OVERWRITES, and
  // cities/atlanta.jpg had never been written.
  //
  // ⚠ match:'exact' is load-bearing. Georgia has no second Atlanta, but substring matching
  // would also catch East Atlanta and any "Atlanta" annexation label. Verified: East
  // Atlanta resolves to a null local banner, not to this one.
  //
  //   atlanta - Midtown Atlanta skyline | Marc Merlin | CC BY-SA 4.0
  atlanta: { state: 'GA', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/atlanta.jpg' },
  // Indiana -- Knight program slice 4, stage 5 (2026-09-11, operator-certified). Both composed
  // to 1700x540 FIRST and certified in the 6/1 DESKTOP BAND (rows 128-411), not on the full frame.
  //
  // Indiana already had two compositions to differentiate against, and the test is CAMERA HEIGHT
  // AND WHAT FILLS THE FRAME, never the subject noun (the Asheville ruling):
  //   states/IN.jpg        - ELEVATED, looking down on a ballpark, skyline a distant right-hand band
  //   cities/bloomington   - STREET CORRIDOR down the axis of Kirkwood Ave, trees framing both edges
  // ⚠ THAT states/IN.jpg LINE IS THE STATE OF PLAY IN 2026-09-11 AND IS KEPT AS HISTORY. The state
  //   banner was retargeted to states/IN-v2.jpg (Indiana Dunes) on 2026-09-30; the adjacency these
  //   two banners were actually certified against was the ballpark aerial, and saying otherwise
  //   would rewrite the reasoning. The CURRENT list is in the Indianapolis block below.
  //
  //   fort wayne - the confluence of the St Marys and St Joseph rivers, with the stone revetment
  //                and the three arches of the Columbia Street Bridge | Momoneymoproblemz
  //                | CC BY-SA 3.0 (own work, 2014-05-10)
  //                source: File:Confluence of Three Rivers, Fort Wayne, Indiana.JPG (4896x1992)
  //                anchor_y 0.25 -- at 0.55 the band is almost pure water.
  //   gary       - Gary City Hall's colonnade with the domed Lake County Superior Courthouse to
  //                its right, east along Fourth Avenue | Nyttend | Public domain (own work,
  //                2012-04-12) | source: File:City Hall and Superior Courthouse in Gary.jpg
  //                (2816x1584), anchor_y 0.35 -- the road and parked cars fall below the band.
  //
  // 🔴 A CATEGORY NAME IS NOT A JURISDICTION. Sweeping Commons for these two returned the wrong
  // state repeatedly: 'Category:Maumee River' gave Defiance, OHIO (Fort Amanda, Pontiac Park, the
  // Auglaize confluence) and the Indiana Dunes categories gave Porter County rather than Gary.
  // Every candidate coordinate was tested against the city's own TIGER place polygon -- 21
  // rejected for Fort Wayne, 38 for Gary. Gary's file lands 60 m from the City Hall point the
  // IN-4 acceptance probe uses. Fort Wayne's carries no coordinates and was cleared instead by
  // its uploader's description naming the Three Rivers Water Filtration Plant.
  //
  // 🔴 GARY'S COMMONS COVERAGE IS DOMINATED BY RUIN PHOTOGRAPHY. Five of the six best candidates
  // by size and aspect are the derelict City Methodist Church and abandoned buildings -- all wide,
  // sharp, in-city and correctly licensed. Ranking on measurements alone puts a collapsed church
  // on the banner of a city whose mayor and council we seated. Sorting Fort Wayne the same way
  // puts three derelict parking garages on top. ASPECT IS NOT MERIT.
  //
  // ⚠ The Allen County Courthouse is Fort Wayne's strongest civic subject and was REFUSED: it is a
  // frontal building portrait whose dome sits too near the top edge to be centred in the band
  // without discarding the building's width -- the Milledgeville failure exactly.
  //
  // ⚠ match:'exact' is load-bearing for the usual reason.
  'fort wayne': { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/fort-wayne.jpg' },
  gary: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/gary.jpg' },

  // --- Indiana, seven cities -- added 2026-12-03. Each crop was set by the operator in the
  // adjustable-crop tool and certified IN THE 6/1 DESKTOP BAND, never on the full frame.
  // Proof sheet: https://claude.ai/artifact/7Kxbyd7u8SPoCes9SW11iF
  //
  // 🔴 THREE CITIES WERE REFUSED and are recorded so nobody re-finds them:
  //   ⚠ Hammond: its best Commons candidate is captioned East Chicago, Indiana. Wrong city.
  //   ⚠ Greenwood: only a 2800x400 strip exists; upscales 1.35x to blurred shopfronts.
  //   ⚠ Lafayette: the usable candidates are a photograph of an Amtrak locomotive.
  // Those three need a city-published photo with a licence read by hand, not a Commons sweep.
  //
  // ⚠ match:'exact' means these do NOT resolve in BROWSE mode, where the label carries its
  // state ("Evansville, IN"). That affects all 39 exact keys, not just these; it is a known
  // defect with its own fix, not something these entries introduced.
  //   evansville - Evansville skyline across the Ohio | Vasiliymeshko | CC BY-SA 4.0
  //   ⚠ 2200x1020, anchor 0.52. A c.1910 Library of Congress panorama was rejected: sepia, beside modern photos.
  evansville: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/evansville.jpg', focus: '50% 40%' },
  //   south bend - Seitz Park and the St. Joseph River | Prof AWC | CC BY-SA 4.0
  //   ⚠ 4000x1800, anchor 0.03. The river across the full width, downtown behind it. Strongest of the seven.
  'south bend': { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/south-bend.jpg', focus: '50% 50%' },
  //   kokomo - Kokomo skyline | JJIndiana | CC0
  //   ⚠ 2556x1179, anchor 0.79. Downtown rooftops and storefronts.
  kokomo: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/kokomo.jpg', focus: '50% 74%' },
  //   terre haute - Vigo County Courthouse and the Soldiers and Sailors Monument, downtown | Judson McCranie (bubba73) | CC BY-SA 3.0
  //            (File:Vigo County Courthouse, Terre Haute, IN, US (15).jpg)
  //   ⚠ 6000x4000, anchor 0.0. REPLACED 2026-12-30 (#305): the first banner was Twelve Points, a district two
  //   miles from downtown, with two Coca-Cola signs in frame. It stays in the bucket at cities/terre-haute.jpg;
  //   this one is -v2 because an overwritten object can keep serving old bytes. The credit name is the one the
  //   file's licence template asks for. The other bubba73 courthouse frames are close-ups or lose the dome.
  'terre haute': { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/terre-haute-v2.jpg', focus: '50% 42%' },
  //   noblesville - Downtown Noblesville | Derek Jensen (Tysto) | Public Domain
  //            (File:Noblesville-indiana-downtown.jpg). Read "Unknown" until 2026-12-30 (#303): that page has no
  //            author FIELD, but its description says "Photo shot by Derek Jensen (Tysto)". Source settled on
  //            pixels: mean difference 1.2 of 255, against 81.7 for File:Downtown Noblesville.jpg.
  //   ⚠ 2500x1206, anchor 0.30. Main street storefronts, awnings, traffic signal.
  noblesville: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/noblesville.jpg', focus: '50% 89%' },
  //   muncie - Downtown Muncie | David Wilson | CC BY 2.0
  //   ⚠ 2918x417, anchor inert. UPSCALED 1.29x from a 417px-tall strip, so softer than the rest. Shipped knowingly.
  muncie: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/muncie.jpg', focus: '50% 92%' },
  //   carmel - Carmel Plaza | Serge Melki | CC BY 2.0
  //   ⚠ 2806x1863, anchor 0.78. The band is an out-of-focus crowd and a flowerbed, with no landmark. KEPT ON THE OPERATOR’S OWN JUDGMENT, made while looking at the rendered band.
  carmel: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/carmel.jpg', focus: '50% 77%' },
  // Indianapolis -- added 2026-09-29 (operator-certified), alongside the CC_0185 consolidation that
  // put the city on geo_id 18097. Composed to 1700x540 FIRST and certified in the 6/1 DESKTOP BAND.
  // Certification sheet: https://claude.ai/artifact/52MfcTDAxwpay4yecQUQHu
  //
  // 🔴 THIS IS THE AUSTIN MOVE: THE SKYLINE CAME DOWN A TIER. states/IN.jpg was itself a photograph
  // of Indianapolis -- its published credit reads "Downtown Indianapolis skyline" -- so a city
  // banner could not simply be added beside it. Charlotte kept both because NC's band CUT THE TOWER
  // CROWNS OFF and so was not really showing the city; Indiana's band shows Indianapolis whole, so
  // that reasoning does not carry. Operator chose Austin over Nevada, 2026-09-29.
  // 🟢 THE DEBT IS PAID, 2026-09-30. That note used to read "INDIANA THEREFORE STILL OWES A NEW
  // STATE SUBJECT", and for one day both tiers showed the same city, deliberately. The state now
  // carries states/IN-v2.jpg, Indiana Dunes National Park -- see STATE_PANORAMA_FILES below.
  //
  // ⚠ THE OLD states/IN.jpg IS OFF-SPEC: 1700x409 (4.156:1), so it rendered 69.2% of itself on
  // desktop, not 52.4%. It was a full-width downscale of a 5707x1372 panorama with no crop at all.
  // It is superseded, not deleted -- the object stays in the bucket serving its old bytes, exactly
  // as states/FL.jpg, states/CA.jpg and states/MI.jpg do. Compute a band from the FILE's height,
  // never from 540.
  //
  // Indiana now has FOUR compositions to differentiate against, and the test is CAMERA HEIGHT AND
  // WHAT FILLS THE FRAME, never the subject noun (the Asheville ruling):
  //   states/IN-v2.jpg   - GROUND LEVEL along a beach, near-field sand filling the lower two thirds,
  //                        an autumn dune bluff left and open lake right
  //   ⚠ that one and cities/fort-wayne are BOTH ground level across water, and they were checked
  //     against each other rather than waved through: Fort Wayne's frame is FILLED BY the water of
  //     a narrow river, with a stone revetment and bridge arches; the dunes frame is filled by SAND,
  //     with the water confined to the right third and no built structure in it at all.
  //   cities/bloomington - STREET CORRIDOR down the axis of Kirkwood Ave, trees framing both edges
  //   cities/fort-wayne  - GROUND LEVEL across water, revetment and bridge arches, no buildings of scale
  //   cities/gary        - FRONTAL civic colonnade, domed courthouse to its right
  //   cities/indianapolis - GROUND LEVEL across the White River, the skyline filling the frame at
  //                        golden hour, riverbank and reflection along the base
  // ⚠ THE LINE ABOVE USES THE PATH FORM ON PURPOSE. A comment shaped `//   <key> - <text>` is what
  // gen-banners-json.mjs parses as a CREDIT, and a BARE key here matches a real registry entry --
  // so writing `indianapolis - ...` in this adjacency list registered a SECOND credit for it and
  // banners.test.js failed with credited 249 against 250. `banners:check` cannot catch that: it
  // compares generated against committed, and both were equally wrong. Keep the path form, as the
  // states/IN.jpg and cities/bloomington lines above already do.
  //
  //   indianapolis - the downtown skyline at golden hour from across the White River | Prabhakar
  //                  Koduri | CC BY 2.0
  // ⚠ The credit deliberately does NOT name the bridge at the right edge. A bridge is visible
  // there; which one it is was never verified, and this line is INPUT to the public credits file,
  // not documentation. An unverified landmark name in a published credit is the composed-citation
  // defect wearing a different hat.
  //                  source: File:Panoram Indy.jpg (10200x1800), horizontal anchor 0.30, no
  //                  vertical anchor -- at 5.67:1 the source is WIDER than 3.148:1, so the crop is
  //                  horizontal and --vertical-anchor does nothing. 0.30 is the only position
  //                  holding the riverbank AND the bridge; 0.50 and 0.70 slide both out of frame.
  //
  // 🔴 --crop-width 4000 WAS TRIED FIRST AND REFUSED. It took only 39% of a 10200px panorama and
  // discarded the river entirely -- the one feature that made this frame worth choosing -- while
  // clipping the tallest crown in the band. On a source this wide the lever is the HORIZONTAL
  // anchor at full height, not the crop width.
  //
  // ⚠ DISCLOSED AND ACCEPTED: the photograph is from 2009-05-21 and carries FOUR CONSTRUCTION
  // CRANES at the right, on buildings long since finished. Nothing in the pipeline bars an older
  // frame, but a crane dates a picture visibly. The 2016 alternate (Momoneymoproblemz, the state
  // banner's own shoot) is newer and far flatter -- colour spread 28 against 77 -- and was kept as
  // the runner-up rather than shipped.
  //
  // ⚠ match:'exact' is load-bearing and NOT for the usual reason. Substring matching runs both
  // ways, and there is a borough called Indiana, Pennsylvania: 'indianapolis'.includes('indiana')
  // is true. Proved by running getBuildingImages, not by reading it.
  indianapolis: { state: 'IN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/indianapolis.jpg' },
  // Colorado -- Knight program slice 9, stage 5 (2026-09-16, operator-certified). Composed to
  // 1700x540 FIRST and certified in the 6/1 DESKTOP BAND (rows 128-411), not the full frame.
  //
  // 🔴 COLORADO IS THE FIRST STATE WITH **TWO** COMPOSITIONS ALREADY SPOKEN FOR, and the second one
  // exists BECAUSE of the first:
  //   states/CO.jpg              - the DENVER SKYLINE at eye level, mountains as a back wall
  //   cities/colorado-springs    - GARDEN OF THE GODS, near-field red rock filling the frame, which
  //                                that wave chose precisely to avoid repeating the skyline
  // Boulder's signature view is also rock, so this was a real test rather than a formality. The
  // Asheville ruling decides it: the test is CAMERA HEIGHT AND WHAT FILLS THE FRAME. Against Garden
  // of the Gods this frame differs on all three axes -- grey-tan tilted slab rather than red fin, a
  // camera looking UP a mountain flank rather than across a park at eye level, and a near field of
  // pine forest rather than rock.
  //
  //   boulder    - the Flatirons rising behind a pine screen from Bluebell Road
  //                | joiseyshowaa | CC BY-SA 2.0
  //                source: File:The Flatirons and Bluebell Road (52529745372).jpg (5824x2942)
  //                anchor_y 0.50 -- slabs in the upper band, pines in the lower, nothing cut.
  //
  // ⚠ TWO CANDIDATES WERE REFUSED AND BOTH ARE WORTH REMEMBERING. Pearl Street Mall is the most
  // compositionally distinctive frame Boulder has -- a street corridor, like Bloomington's -- and it
  // fails the PEOPLE TEST outright: figures hundreds of pixels tall and plainly identifiable, far
  // past the ~67px Durham refused and the 10-20px silhouettes Travis County accepted. A sunset
  // panorama was refused on SUBJECT: the dramatic band across its sky is wildfire smoke.
  //
  // 🔴 match:'exact' AND the state scope are BOTH load-bearing. Boulder City, NEVADA is a separate
  // city of 15,000 outside Las Vegas, and it is ALREADY SEATED in production with five council
  // offices -- it is the row a name-based lookup finds first.
  boulder: { state: 'CO', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/boulder.jpg' },
  // Minnesota -- Knight program slice 5, stage 5 (2026-09-16, operator-certified). Both composed
  // to 1700x540 FIRST and certified in the 6/1 DESKTOP BAND (rows 128-411), never the full frame.
  //
  // The composition to differentiate against is states/MN.jpg, the Minneapolis skyline from the
  // Stone Arch Bridge: a daytime downtown skyline panorama. That is what rejected Saint Paul's own
  // skyline, which is otherwise its best-known view -- a reader moving from the state section to
  // the city section would have met the same picture twice.
  //
  //   duluth     - the shipping canal, the Aerial Lift Bridge and Canal Park, from the air
  //                | Bspor.88 | CC0 (own work, August 2024)
  //                source: File:Duluth, MN - Aerial Lift Bridge and harbor, aerial, August 2024.jpg
  //                (4000x1660), anchor_y 0.10 -- at 0.25 the bridge rides the top edge of the band.
  //   saint paul - the Union Depot colonnade, its column bases and the lawn
  //                | August Schwerdfeger | CC BY 4.0 (own work, 2015-07-26)
  //                source: File:Saint Paul Union Depot - headhouse panorama - 2015-07-26.jpg
  //                (12285x3974, native 3.09:1) -- the source is only 0.06 off the asset ratio, so
  //                anchor_y moves the frame by ~10px and CANNOT choose what the band shows. The
  //                roofline was trimmed from the source instead (top 690px), which is what puts the
  //                bases and the planting strip inside the desktop band. Certified for the ground,
  //                on the operator's reading that the earlier crop read better on mobile than on
  //                desktop -- which is the Bend failure's signature.
  //
  // 🔴 match:'exact' AND the state scope are BOTH load-bearing here. Duluth, GEORGIA is a city of
  // 33,000 in Gwinnett County, and Georgia is slice 2 of this same program, so a substring or
  // state-blind match would hand Lake Superior to a suburb of Atlanta. Saint Paul's neighbours are
  // South Saint Paul and West Saint Paul, separate cities we do not seat.
  duluth: { state: 'MN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/duluth.jpg' },
  'saint paul': { state: 'MN', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/saint-paul.jpg' },
  // North Dakota's FIRST city banner (Knight slice 12, Grand Forks stage 5).
  //
  // 🔴🔴 THE SUBJECT IS IN GRAND FORKS, AND THAT WAS THE DECIDING TEST -- not composition.
  // Every candidate's coordinate was checked against the TIGER place polygon, and this is
  // the ONLY one that falls inside Grand Forks city (FIPS 38). Four of the five were
  // titled AND categorised "Grand Forks, North Dakota" on Commons while sitting inside
  // East Grand Forks city, MINNESOTA (FIPS 27) -- a separate municipality one bridge away
  // across the Red River. A CATEGORY NAME IS NOT A JURISDICTION, and here the file TITLE
  // named the wrong state's city too.
  //   An earlier revision of this entry shipped the Sorlie Memorial Bridge, photographed
  //   from the Minnesota bank looking across at North Dakota. It had the better band. It
  //   was rejected on operator ruling (Cantrell, 2026-09-25): a banner is a claim about
  //   WHERE A PLACE IS, on a site whose whole value is getting jurisdiction right, so a
  //   Minnesota photograph standing in for a North Dakota city is not merely weaker -- it
  //   is the kind of error this product exists to avoid. PREFER THE FRAME THAT IS
  //   ACTUALLY IN THE JURISDICTION, even when a prettier one sits across the line.
  //
  // The subject earns it on its own: the North Dakota Mill and Elevator is STATE-OWNED,
  // the only state-owned mill in the United States, and it has stood in Grand Forks since
  // 1922. ⚠ Overhead wires and a road cross the frame; that is inherent to the source and
  // was accepted knowingly.
  //
  // 🔴 match:'exact' IS LOAD-BEARING, for two separate reasons that both end with the
  // wrong place being served this banner:
  //   - 'east grand forks'.includes('grand forks') is TRUE. The state scope catches that
  //     only while the caller's state parses -- getBuildingImages treats an unknown caller
  //     state as match-allowed, so a substring key would hand a Minnesota city North
  //     Dakota's banner on any address whose state does not parse. ND-3's own address
  //     probe had to separate these two: Grand Forks City Hall returns six answers and
  //     East Grand Forks, a mile away, returns nothing.
  //   - 'grand forks county'.includes('grand forks') is TRUE and the county IS in ND, so
  //     the state scope cannot separate them at all. Only the exact flag can.
  //
  // Surfacing: the nine CITY offices carry representing_city 'Grand Forks', so this
  // resolves from an ordinary address search. The seven COUNTY offices carry NULL, so no
  // county banner is implied -- the Richland/Horry shape above.
  //
  // Adjacency, measured rather than assumed: states/ND.jpg is the Painted Canyon overlook
  // in Theodore Roosevelt NP. Read in the 6:1 DESKTOP BAND (rows 128-411), it is badlands
  // strata and sky with no built structure, 350 miles west of Grand Forks -- so there is
  // no collision, and a built subject is available here in a way it is not for Miami,
  // Wichita, Detroit or Charlotte, whose state banners ARE those cities' skylines.
  //
  // Certified in the band, not the full frame: channel spread 56.5, saturation 0.341,
  // luminance 128.6 -- the most colourful of the five candidates. 7047x4677 down to
  // 1700x540 is a 0.24x DOWNSCALE, so every pixel is real.
  //
  // No `focus` key: the vertical anchor (0.50) is baked into the 1700x540 asset, so the
  // CENTRED desktop band is exactly the frame that was certified.
  //   grand forks - North Dakota Mill 2022-07-20 01 | Schwerdf | CC BY 4.0
  'grand forks': { state: 'ND', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/grand-forks.jpg' },
  // Kansas's FIRST city banner (Knight slice 14, Wichita stage 5).
  //
  // 🔴🔴 THE STATE BANNER IS THIS CITY. states/KS.jpg is "Wichita, Kansas skyline" by Quintin
  // Soloviev, and read in the 6:1 DESKTOP BAND (rows 128-411) it is an aerial of the whole
  // downtown: the Epic Center, the Garvey Center, the New York Life tower and INTRUST Bank
  // Arena. So a Wichita skyline here would put the SAME SUBJECT twice on one page -- and the
  // strongest Commons candidate, "Wichita, Kansas skyline.jpg", is by THE SAME PHOTOGRAPHER.
  // It was certified and REFUSED on adjacency. This is the Saint Paul case again (its state
  // banner is the Minneapolis skyline), and Wichita is one of four such cities in the
  // programme with Miami, Detroit and Charlotte.
  //
  // ⚠ THE ANCHOR IS 0.31 AND NEITHER EDGE WORKS, WHICH IS NOT OBVIOUS. The band is the MIDDLE
  // 52.4% of the asset, so "anchor to the top" does not keep the top of the SUBJECT -- it puts
  // the band over whatever sits in the middle of a top-aligned crop. Measured on this source:
  //   anchor 0.0  -> band = source rows 246..788   : empty sky and rooflines, road cropped OUT
  //   anchor 1.0  -> band = source rows 1162..1704 : water and dead grass, lum 62.9 [dark]
  //   anchor 0.5  -> centred                       : canopy and a wall, no ground, no context
  //   anchor 0.31 -> band = source rows 528..1071  : the street with parked cars, the apartment
  //                  block, the houses on the far bank and the river. lum 110.5, spread 52.4.
  // ▶ Solve for where the SUBJECT must land in the band, then derive the anchor. Do not tune
  //   by eye from an edge; both edges look plausible and both lose the subject.
  //
  // ⚠ Wichita Falls, TEXAS is a live name-collision on Commons -- the category sweep surfaced
  // its railroad museum. This file's Kansas provenance is its DESCRIPTION plus
  // "Category:July 2026 in Kansas", NOT its filename.
  //
  //   wichita - Riverside street view (the lagoon, the street and the Riverside houses)
  //             | FUBAR007 | CC BY-SA 3.0
  //             source: File:Riverside street view.jpg, vertical anchor 0.31
  'wichita': { state: 'KS', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/wichita.jpg' },
  // Michigan's FIRST city banner, and the fifth state/city subject collision resolved.
  //
  // 🔴🔴 THE STATE BANNER WAS THIS CITY. states/MI.jpg is "Detroit Skyline from Windsor"
  // (TheWxResearcher, CC0). Read in the band it actually ships, the Renaissance Center,
  // One Detroit Center and the whole downtown front all survive -- so the Charlotte escape
  // hatch was not available and the skyline could not simply be repeated here. Resolved the
  // FL/Miami way: the state moved to a new subject (states/MI-v2.jpg, Pictured Rocks) and
  // the city took the skyline. Detroit joins Miami, Charlotte, Wichita and Saint Paul as a
  // city whose state banner was already its own picture.
  //
  // 🔴🔴 states/MI.jpg IS OFF-SPEC AND THE CERTIFYING TOOL CANNOT SHOW WHAT IT SHIPS.
  // It is 1700x422 (4.03:1), not 1700x540 (3.148:1), so object-fit:cover in the 6:1 box
  // keeps 1700/6 = 283 of its 422 rows -- 67.1% of the file, rows 69-352, NOT the documented
  // 52.4%. certify_banner.py crops every --baseline to 3.148:1 first, which for this file
  // means cutting the WIDTH to 1328 and upscaling 1.28x. The adjacency call above was made
  // on a band cut by hand at the true ratio. states/FL.jpg is the same shape (1700x419);
  // ten other live assets measured exactly 1700x540.
  //
  // ⚠ SO THE STATE'S OWN PHOTOGRAPH IS NOT THE BEST CITY BANNER, WHICH IS NOT OBVIOUS.
  // The intuitive move -- take the file that is already live and re-render it to spec --
  // was certified and refused. Both forms of it were tested:
  //   the (cropped) 4773x1185 source behind states/MI.jpg -> at 3.148:1 it must lose 22%
  //     of its width, so the frame tightens and the building bases still sit BELOW the band
  //   the uncropped 4773x2787 original                    -> the band floats the towers:
  //     no bases, no riverbank, and the left third is empty sky
  // Nine other frames were measured. Two more lost the Renaissance Center crown to the top
  // edge, which is the exact defect states/NC.jpg is refused for; one was a park with a
  // distant skyline; one ran spread 25.2, hazy and near-colourless.
  //
  // The frame that ships is the only one of eleven holding the whole downtown front AND
  // every building base inside the band, with the riverbank along the bottom and open sky
  // above. 4624x2084 down to 1700x540 is a 0.37x DOWNSCALE, so every pixel is real; band
  // luminance 130.4, channel spread 39.3. Vertical slack 615 source rows.
  //
  // 🔴 match:'exact' IS LOAD BEARING HERE. Detroit Lakes MN, Detroit OR, Detroit TX and
  // Detroit ME all contain 'detroit', and getBuildingImages() treats a MISSING caller state
  // as match-allowed, so the state scope alone is not the guard. Proved by running the
  // matcher, not by reading it.
  //
  // No `focus` key: the vertical anchor (0.50) is baked into the 1700x540 asset, so the
  // CENTRED desktop band is exactly the frame that was certified. The shipping asset is
  // pixel-identical to the certified one, max absolute difference 0.
  //   detroit - Detroit from the river: the downtown front, the Renaissance Center and the
  //             riverbank | CyberDetroit | CC BY-SA 4.0
  //             source: File:CityofDetroit.jpg, vertical anchor 0.50
  'detroit': { state: 'MI', match: 'exact', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/detroit.jpg' },

  // Honolulu, HI (2026-10-28). Seeded with the City and County of Honolulu government
  // (ev-accounts CC_0304).
  //
  // 🔴 THIS KEY COVERS THE WHOLE ISLAND, AND THAT IS CORRECT, NOT A BUG. Hawaii has NO
  // incorporated places at all — TIGERweb returns zero for state 15 against 483 for
  // California — so there is no city on Oahu except this one consolidated city-county.
  // Kapolei, Kāne'ohe, Waipahū and Mililani have no municipal government of their own;
  // their city hall IS Honolulu Hale. Every Oahu address resolves `representing_city` to
  // 'Honolulu' through a LOCAL council-district office, so every Oahu address gets this
  // banner, and every one of them is genuinely in this city.
  //
  // No `match: 'exact'`: no other US place name contains 'honolulu', and the substring
  // form also catches a 'Honolulu County' label without needing a second key.
  //
  // 🔴 THE SUBJECT IS DELIBERATELY NOT THE SKYLINE. The HI STATE banner is already the
  // Waikiki/Diamond Head panorama, and the two render adjacent — adjacency is composition.
  // A second distant skyline would have read as the same picture twice. Honolulu Hale is
  // the actual seat of this government, it is architecturally unmistakable, and it is a
  // close subject against the state banner's far one.
  //
  // Certified in the 6:1 desktop band AND looked at whole: three vertical crops of the
  // source were rendered as bands beside the HI state banner before this one was chosen.
  // The 'top' crop was mostly sky, 'mid' cut the bell tower and filled the lower right with
  // foliage. The shipping frame holds the bell tower, the tiled roofline and the façade,
  // with open sky above. A night shot of the same building lit red/white/blue was refused:
  // the band was almost entirely black, and the lighting was a one-off event.
  // 2048x650 down to 1700x540 — a downscale, so every pixel is real.
  //   honolulu - Honolulu Hale (city hall), front corner view with the bell tower
  //              | Joel Bradshaw | CC0 / Public Domain
  //              source: File:Honolulu-Hale-frontcornerview.JPG, own work, 2009-04-25
  'honolulu': { state: 'HI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/honolulu.jpg' },
  // Boise, ID (2026-10-30). The Idaho wave seated Boise's 7 city and Ada County's 9 elected
  // officials, plus all 105 legislators, so the city needed a banner.
  //
  // 🔴🔴 IDAHO IS THE CHARLOTTE CASE, AND HARDER: THE STATE PANORAMA IS ALREADY THIS CITY.
  // `states/ID.jpg` IS "Downtown Boise from Camel's Back Park" (Tamanoeconomico, CC BY-SA
  // 4.0) — the capital and the state's own subject are the same place, and the two banners
  // render adjacent. Read in the 6:1 DESKTOP BAND (rows 128-412 of 540), that asset is a
  // DISTANT, ELEVATED skyline: mid-rise towers small against hazy foothills with a tree
  // canopy across the bottom and the Capitol dome tiny at far left. A second wide Boise
  // skyline would have read as the same picture twice.
  //
  // Resolved the Honolulu way rather than the Austin way: the state panorama is untouched
  // and the city takes the seat of its own government. Compare COMPOSITIONS, never subject
  // nouns:
  //   ID state = Boise from Camel's Back -> distant, elevated, trees dominate, towers small
  //   boise    = Boise City Hall         -> close, ground level, architecture fills the frame
  //
  // Certified in the 6:1 desktop band, not on the full frame. Three vertical crops of the
  // source were rendered as bands: the 0.25 crop pushed the entrance below the band, the
  // 0.65 crop pushed the "CITY HALL" lettering ABOVE it and left a band of railings and
  // parked bicycles that identifies nothing. The shipping frame holds the city seal, the
  // "CITY HALL" lettering, the teal lamp standards and the entrance inside the band.
  // 3628x2710 source, cropped to 3628x1152 and downscaled to 1700x540 — every pixel real.
  //
  // ⚠ NO `match: 'exact'`, DELIBERATELY. TIGER's BASENAME for this place is "Boise City"
  //   (the city's legal name is *City of Boise City*), so an exact match on 'boise' would
  //   MISS its own city under any label carrying that form. The substring catches both.
  //   `state: 'ID'` is what keeps it off Boise City, OKLAHOMA, which is a real municipality.
  //   boise - Boise City Hall, 6th & Idaho entrance with the city seal and bell plaza
  //           | Roman Eugeniusz | CC BY-SA 3.0
  //           source: File:Downtown, Boise, ID 83702, USA - panoramio (6).jpg
  'boise': { state: 'ID', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/boise.jpg' },
};

/**
 * Curated COUNTY banners, keyed by county GEOID.
 *
 * 🔴 WHY A SEPARATE MAP, AND WHY GEOID. CURATED_LOCAL is keyed by the city label and
 * matched by substring, and a county cannot be expressed that way. A 'palm beach' key
 * would match West Palm Beach, Palm Beach Gardens and Royal Palm Beach — and match
 * NOTHING for Boca Raton, Delray Beach or Jupiter, which are equally in the county.
 * The GEOID is exact, complete and already on the address response.
 *
 * Only jurisdictions with NO city half belong here. Miami-Dade deliberately has no entry:
 * Miami has a city banner, and adding one would change what Hialeah and Miami Beach see.
 */
const CURATED_COUNTY = {
  // Palm Beach County, FL. Spec §8.3, decided 2026-08-28 (Cantrell): its own county key
  // rather than falling back to the Florida state banner. At the time that fallback was
  // also a Miami skyline, so it would have collided with Miami's own banner; the state
  // banner has since been replaced, but the ruling stands on its own — a county with no
  // city half deserves a banner of its own place, not its state's.
  '12099': { state: 'FL', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/palm-beach-fl.jpg' },

  // Marin County, CA (ev-accounts CC_0392/CC_0393, applied). Frank Lloyd Wright's Civic
  // Center — the seat of county government and the building Marin is known for — its blue
  // roof and arcade running out into the county's own hills. Deliberately not a city
  // skyline, the same reasoning as the Dane County pick.
  //
  // ⚠ DEPARTS FROM THE RULE ABOVE, DELIBERATELY AND VISIBLY. The doc says only counties
  // with NO city half belong here, and Marin now has one (Corte Madera). The reason that
  // rule exists is Miami-Dade: a county entry would change what Hialeah and Miami Beach
  // see, and those cities have banners' worth of identity of their own. Marin's other
  // municipalities — San Rafael, Novato, Mill Valley, Sausalito, Tiburon — have NO banner
  // and no seeded roster, so without this entry they fall through to the California state
  // shot. Corte Madera is unaffected either way: resolution tries CURATED_LOCAL first and
  // "a city banner always wins". Revert this one line if a reviewer prefers the rule as
  // written; nothing else depends on it.
  //
  // CERTIFIED IN THE 6:1 BAND. 🔴 ANCHORED LOW (0.40) against the "bias to ~0.68" rule:
  // the blue roof is the identifying element and sits high, so 0.68 and 0.80 both cut it
  // off and left a band of blank wall and trees. No focus override.
  //   marin county - Marin County Civic Center building | Kiddo27 | CC BY-SA 4.0 (4608x3440)
  '06041': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/marin-county.jpg' },

  // Santa Cruz County, CA (ev-accounts CC_0404/CC_0405, applied). The unincorporated north
  // coast: the marine terraces and bluffs above Davenport, the pocket beach and surf, with
  // the county's own hills behind. Deliberately NOT a city skyline — the city half already
  // has the Boardwalk — the same reasoning as the Dane County and Marin County picks.
  //
  // ⚠ DEPARTS FROM THE RULE ABOVE, the same way Marin does and for the same reason. The doc
  // says only counties with NO city half belong here, and Santa Cruz now has one. That rule
  // exists because of Miami-Dade, where a county entry would change what Hialeah and Miami
  // Beach see. Santa Cruz County's other municipalities — Capitola, Scotts Valley,
  // Watsonville — have NO banner and no seeded roster, so without this entry they fall
  // through to the California state shot. The city is unaffected: resolution tries
  // CURATED_LOCAL first and a city banner always wins. Revert this one line if a reviewer
  // prefers the rule as written; nothing else depends on it.
  //
  // CERTIFIED IN THE 6:1 BAND. 🔴 FOCUS 30%, SET BY THE OPERATOR ON THE DESKTOP BAND, NOT ON
  // THE ASSET — the centred default clipped the green cliff-top terrace, and lifting the band
  // 52px brings the whole cliff top and the distant headlands in while still keeping the
  // breaking surf at the bottom and admitting no dead sky. Checked against 0% and 15%, which
  // both opened a band of sky. Y=0% is the TOP of the asset, 100% the BOTTOM.
  // ⚖ Asset anchored at 0.60 of the source's vertical slack, checked against 0.45 (a strip of
  //   dead sky) and 0.75 (gave up cliff for a flat green band of meadow).
  //
  // 🔑 HORIZON LEVELLED, AND THE FIRST MEASUREMENT WAS WRONG IN A WAY WORTH RECORDING. At
  // sunset the sky and the sea are near-identical in LUMINANCE, so the usual brightness-step
  // detector had nothing to lock onto: it returned +5.5°, -2.9° and -6.3° depending on the
  // window, all with high scatter. That instability was the measurement failing, not the
  // photograph tilting. Measuring the RED-MINUS-BLUE step instead fit cleanly across 255
  // columns — -1.044°, mean deviation 0.4px, a real horizon rising 31px across the banner.
  // Rotated +1.044° on the ORIGINAL before cropping; re-measured after at -0.205° (6px of
  // rise across 1700px, sub-perceptual). All four corners still carry image, so no wedge.
  //   santa cruz county - Davenport Beach, California Coast Panorama | the_tahoe_guy | CC BY 2.0 [horizon leveled] (3888x1912)
  '06087': { state: 'CA', focus: '50% 30%', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/santa-cruz-county.jpg' },

  // Broward County, FL (ev-accounts CC_0420 #1450, boundaries #1455). The Hillsboro Inlet
  // Light seen from the Pompano Beach shore: the whole tower from finial to base, the
  // keeper's houses and palms at its foot, the jetty with the Hillsboro pilot boats, a
  // sportfisher running out through the cut, and the sea horizon behind. Deliberately NOT a
  // skyline — the city half already has downtown — the same reasoning as Dane, Marin and
  // Santa Cruz County.
  //
  // ⚠ DEPARTS FROM THE RULE AT THE TOP OF THIS MAP, and of the three departures this is the
  // one closest to the case the rule was written for. The doc says only counties with NO
  // city half belong here. Broward has one, and it also has THIRTY-ONE municipalities, some
  // of them large and distinct — Hollywood, Pembroke Pines, Coral Springs, Miramar, Pompano
  // Beach — which is structurally the Miami-Dade shape that the rule exists to protect.
  // It is still right here, for a reason that does not apply to Miami-Dade: none of those
  // thirty-one has a seeded roster or a banner, so for a resident of any of them the COUNTY
  // is the local government this app shows, and without this entry their Local band falls
  // through to the Florida state shot. Fort Lauderdale is unaffected either way —
  // resolution tries CURATED_LOCAL first and a city banner always wins. 🔴 The day Hollywood
  // or Coral Springs is seeded with its own roster, revisit this line; nothing else depends
  // on it, and reverting it is a one-line change.
  //
  // CERTIFIED IN THE 6:1 BAND. Anchored 0.12, no focus override.
  // 🔴🔴 THE ANCHOR IS THE WHOLE DECISION HERE AND IT IS ARITHMETIC, NOT TASTE. The desktop
  // band shows exactly SOURCE WIDTH / 6 rows of the original, whatever the anchor —
  // 5472/6 = 912 rows here — because the asset is width/3.148 tall and desktop renders
  // 52.47% of it. A lighthouse is a tall subject, so the only question is whether its tower
  // fits inside those rows. Anchors 0.15, 0.18, 0.21, 0.24 and 0.26 all CLIP THE LANTERN
  // (measured on the finished asset: the finial's topmost dark pixel lands at rows 112, 94,
  // 76, 58 and 46 against a band that starts at row 128). 0.12 puts it at row 130 — finial,
  // dome, Fresnel glazing and gallery rail all inside, with 2px of sky above.
  // 🔴 VERIFY THAT NUMERICALLY, NEVER BY EYE. Reviewing the rendered band, I read the 0.18
  // crop as having the lantern clear; it was 34px outside the band. A dark lantern against a
  // pale sky is easy to misjudge at review size, and the band image looks plausible either
  // way.
  // 🔑 A DIFFERENT PHOTOGRAPH OF THIS SUBJECT WAS REFUSED FOR THE SAME ARITHMETIC, after the
  // operator had chosen it: File:Hillsboro Lighthouse New.jpg (Jimmy DeMar, CC BY-SA 4.0), a
  // sunset drone frame. Its tower spans 1,893 source rows against an 897-row window, so no
  // anchor and no focus can hold the lantern and the setting at once — every crop either
  // decapitates the light or shows an anonymous white shaft. The operator chose the SUBJECT;
  // the frame had to change to deliver it. The rule of thumb that falls out, worth keeping:
  // for a 6:1 band a vertical landmark has to be roughly a sixth of the frame's WIDTH or
  // less, which means a distant, wide vantage.
  // ⚠ Left unenhanced although it is a sunlit haze rather than a crisp sky, so the asset
  //   stays exactly reproducible from `process_banner.py -i <source> -o <out>
  //   --vertical-anchor 0.12` and nothing else. That script applies no contrast, colour or
  //   brightness of its own — it is a pure crop, resize and q90 encode.
  // ⚠ Surfacing depends on the coverage.js entry: all 14 county offices carry
  //   representing_city = '' (verified on the live browse), so this resolves only through
  //   browse_label. No coverage entry, no banner.
  //   broward county - Hillsboro Inlet Light from the Pompano Beach shore | Russ | CC BY 2.0 (5472x3648)
  //                    source: File:Hillsborough lighthouse (14423196275).jpg, Flickr, 2014-06-14
  '12011': { state: 'FL', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/broward-county.jpg' },

  // Honolulu County, HI = the City and County of Honolulu. 2026-10-28.
  //
  // ⚠ THIS IS NOT A DUPLICATE OF THE 'honolulu' CITY KEY, AND IT IS NOT DEAD CODE. The two
  // fire in different modes. In ADDRESS mode resolveRepresentingCity() returns 'Honolulu'
  // from a LOCAL council-district office and CURATED_LOCAL wins. In ZIP mode it returns
  // null by design (a ZIP has no single place of record), and in coordinate mode a raw
  // point has no place name — in both, the city key cannot match and without this entry an
  // Oahu lookup would fall through to the HI state banner. Same image on purpose: it is
  // one government, so the two tiers cannot disagree about what it looks like.
  //
  // The "only jurisdictions with NO city half" rule above is satisfied in the strongest
  // possible way: Hawaii has no incorporated places, so there is no city half anywhere in
  // the state to collide with. Miami-Dade's reason for having no entry — that adding one
  // would change what Hialeah and Miami Beach see — has no analogue here, because there is
  // no Hialeah on Oahu.
  '15003': { state: 'HI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/honolulu.jpg' },

  // ─── The seven address-path twins (2026-11-17) ──────────────────────────────────────
  // Each entry below is the ADDRESS half of a county banner whose BROWSE half has sat in
  // CURATED_LOCAL for months. Browsing "Travis County" showed Hamilton Pool; an address in
  // Pflugerville showed the Texas state panorama. One place, two pictures, depending how you
  // arrived — the same defect #250 closed for Marin and Santa Cruz from the other direction.
  // El Paso County turned it up again on 2026-11-17 (#253), and these are the rest of them.
  //
  // ⚠ ALL SEVEN DEPART FROM THE RULE AT THE TOP OF THIS MAP, exactly as Marin, Santa Cruz
  // and Broward do: every one has a city half. They pass Broward's test more cleanly than
  // Broward itself did, and it was MEASURED rather than assumed — live browse API,
  // 2026-11-17, every municipality with a seeded roster inside each county, then each of
  // those resolved through getBuildingImages:
  //
  //   Travis TX     Austin                                             -> austin.jpg
  //   Riverside CA  Palm Springs, Indio                                -> palm-springs, indio
  //   El Paso CO    Colorado Springs                                   -> colorado-springs.jpg
  //   King WA       Seattle, Redmond, Duvall                           -> seattle, redmond, duvall
  //   Kitsap WA     Bainbridge Island                                  -> bainbridge-island.jpg
  //   Dane WI       Madison                                            -> madison.jpg
  //   Pima AZ       Tucson, South Tucson, Oro Valley, Marana, Sahuarita -> all five
  //
  // 🔑🔑 EVERY seeded municipality in all seven ALREADY HAS ITS OWN CITY BANNER, and
  // resolution tries CURATED_LOCAL first, so NOT ONE of the fourteen changes. The
  // Miami-Dade failure this rule guards against — a county photograph standing over a
  // city's own officials — cannot occur in any of these seven. What changes is only the
  // reader for whom the COUNTY is the local government this app shows them: Pflugerville,
  // Federal Way, Middleton, Green Valley, Bremerton, Cathedral City, Fountain. Today they
  // get the state panorama.
  // 🔴 The day one of those municipalities gets a seeded roster and NO banner of its own,
  // revisit the county it sits in. Reverting is one line, the same as Broward.
  //
  // 🔑 THE KEY FORM WAS VERIFIED LIVE, NOT INFERRED. `countyGeoId` reaches
  // getBuildingImages as `county?.geoid ?? zipInfo?.county?.geoid`, so the test is the
  // address/ZIP response itself: GET /api/essentials/candidates/<zip> for one UNBANNERED
  // town per county returned county.geoid exactly as keyed below — 48453 Pflugerville,
  // 53033 Federal Way, 55025 Middleton, 04019 Green Valley, 53035 Bremerton, 06065
  // Cathedral City, 08041 Fountain. Leading zeros included, which is why these stay strings.
  //
  // ⚠ NO `focus` ON ANY OF THE SEVEN — checked, not assumed. getBuildingImages returns the
  // focus of WHICHEVER entry matched, so a twin that drops one renders the two paths at
  // different crops; that was the #250 trap and Santa Cruz County's '50% 30%' is the reason
  // it exists. None of these seven CURATED_LOCAL entries carries a focus override, so none
  // is copied here. Re-check this if one ever gains one.
  // 🔑 No credit comments on these keys: banners.json joins on BUCKET PATH and the credits
  // live with the CURATED_LOCAL entries, so the export regenerates byte-identical.
  '04019': { state: 'AZ', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/pima-county.jpg' },
  // Los Angeles County and Racine County (2026-11-17). These two were NOT part of the seven
  // above, because until today neither had a county asset to twin — each resolved on browse
  // by substring collision with its city key. Now that both have their own photograph, they
  // take the address half on the same terms as the seven, and for once the browse half is
  // the new thing and the twin is the routine one.
  // ⚠ LA County is the Miami-Dade shape the rule at the top of this map was written for —
  // 88 municipalities, many large and distinct. It is still right, for Broward's reason: a
  // city with its own banner keeps it (CURATED_LOCAL is tried first, and the LA basin is
  // the best-bannered county in the registry), so this changes only the reader in an
  // unbannered one, for whom the county IS the local government this app shows.
  '06037': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/los-angeles-county.jpg' },
  // ⚠ Riverside city and Temecula each keep their OWN banner from an address (fox theater /
  // old town), which is what they were curated for — they are not coverage areas and were
  // refused as such in #253. This entry is for the rest of the county, Cathedral City and
  // the other Coachella Valley municipalities among them.
  '06065': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/riverside-county.jpg' },
  '08041': { state: 'CO', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/el-paso-county-co.jpg' },
  '48453': { state: 'TX', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/travis-county.jpg' },
  '53033': { state: 'WA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/king-county.jpg' },
  // ⚠ The asset is the Manette Bridge from the BREMERTON waterfront, chosen because "one
  // small waterfront town cannot stand in for a county that is mostly Bremerton, Silverdale
  // and Port Orchard" — so this twin puts that picture in front of exactly the readers it
  // was composed for. A Bainbridge Island address still shows the ferry; its key wins first.
  '53035': { state: 'WA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/kitsap-county.jpg' },
  '55025': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/dane-county.jpg' },
  '55101': { state: 'WI', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/cities/racine-county.jpg' },


  // ══ INDIANA — ALL 92 COUNTIES ══════════════════════════════════════════════════════════
  // ev-accounts CC_0572 + CC_0573, applied 2026-12-01. Sourced from Wikimedia Commons by the
  // county-banner pipeline (backend/scripts/county-banners), located by COORDINATE inside our
  // own county polygon — not by Commons category, which nests and misleads — and reviewed one
  // county at a time by the operator, who chose the photograph and set BOTH crop levers.
  //
  // Indiana is the first state to ship its whole county tier. All 92 found a photograph worth
  // using; none ships blank. Four Indiana cities already have banners — Bloomington, Fort
  // Wayne, Gary and Indianapolis — and a city key always wins, so none of them changes.
  //
  // 🟢 CIVIC SPACES READS `focus`, AND READS IT WHATEVER ORDER THE FIELDS ARE IN.
  // Its PR #185 (merged 2026-11-28) parses each entry's whole object and applies the value as
  // `object-position` in HeroBanner.tsx, so an operator's desktop crop survives into that
  // product. Verified end to end 2026-12-02 by running its generator against this registry:
  // all 92 Indiana counties come through with their focus, and Bloomington, Fort Wayne, Gary
  // and Indianapolis keep their own city banners.
  //
  // ⚠ THAT WAS NOT TRUE UNTIL FOUR DAYS BEFORE THIS WAVE SHIPPED, and the earlier shape is
  // worth knowing because it failed SILENTLY. The old parser matched
  //     /'(\d{5})':\s*\{\s*state:\s*'([A-Z]{2})',\s*src:\s*'([^']+)'/g
  // which required `src` to follow `state` immediately, so a county entry carrying a focus
  // simply fell out of the map with nothing red on either side. Santa Cruz (06087) was the
  // only such entry and it survived only because it also has a coverage.json row. The 92
  // below are written state/src/focus, which that older pattern also reads — it costs nothing
  // here, this file reads the object rather than its text, and any consumer still carrying a
  // copy of the old expression keeps working.
  //
  // Each anchor below cut the 1700x540 asset out of the full source; each focus slides the 6:1
  // desktop band inside that asset. Both were set by the operator on the rendered frames.

  //   adams-county-in - Muensterberg Plaza and Clock Tower - June 2015 02 | Amy Huser | Public domain (3941x2954, anchor 0.35)
  '18001': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/adams-county-in.jpg', focus: '50% 56%' },
  //   allen-county-in - A walk though town in 2020 | Lofi Gurl | CC0 (4032x1478, anchor 0.38)
  '18003': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/allen-county-in.jpg', focus: '50% 83%' },
  //   bartholomew-county-in - Post office in Elizabethtown, Indiana | Nyttend | Public domain (2816x1584, anchor 0.63)
  '18005': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/bartholomew-county-in.jpg', focus: '50% 27%' },
  //   benton-county-in - Benton Central High School | Huw Williams ( Huwmanbeing ) | Public domain (3000x1060, anchor 0.04)
  '18007': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/benton-county-in.jpg', focus: '50% 54%' },
  //   blackford-county-in - Harrison Township power lines and field | Nyttend | Public domain (6016x4000, anchor 0.62)
  '18009': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/blackford-county-in.jpg', focus: '50% 65%' },
  //   boone-county-in - Downtown Jamestown Indiana | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0.38)
  '18011': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/boone-county-in.jpg', focus: '50% 71%' },
  //   brown-county-in - Rural Brown County, Indiana - panoramio | VoyagerMU | CC BY-SA 3.0 (4000x2248, anchor 0.8)
  '18013': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/brown-county-in.jpg', focus: '50% 16%' },
  //   carroll-county-in - Prince William, Indiana | Huw Williams ( Huwmanbeing ) | Public domain (3600x800, anchor 0)
  '18015': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/carroll-county-in.jpg', focus: '50% 40%' },
  //   cass-county-in - CR 50 N 5625 | Chris Light | CC BY-SA 4.0 (4608x3072, anchor 0.44)
  '18017': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/cass-county-in.jpg', focus: '50% 71%' },
  //   clark-county-in - 88c128 Abandoned quarry near Utica, indiana (27293548004) | William Alden from Louisville, Kentucky, USA | CC BY-SA 2.0 (3034x2000, anchor 0.19)
  '18019': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/clark-county-in.jpg', focus: '50% 40%' },
  //   clay-county-in - Indiana State Road 46 Bridge over Eel River, southern side and western portal | Nyttend | Public domain (2816x1584, anchor 0.51)
  '18021': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/clay-county-in.jpg', focus: '50% 79%' },
  //   clinton-county-in - Mattix Corner, Indiana | Huw Williams ( Huwmanbeing ) | Public domain (2000x1600, anchor 0.36)
  '18023': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/clinton-county-in.jpg', focus: '50% 23%' },
  //   crawford-county-in - Potts Creek surroundings in Crawford County | Nyttend | Public domain (2816x1584, anchor 0.44)
  '18025': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/crawford-county-in.jpg', focus: '50% 78%' },
  //   daviess-county-in - Glendale Ridge Archaeological Site | Nyttend | Public domain (2816x1584, anchor 0.2)
  '18027': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/daviess-county-in.jpg', focus: '50% 27%' },
  //   dearborn-county-in - High and Vine in Lawrenceburg | Nyttend | Public domain (2816x1584, anchor 0.52)
  '18029': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dearborn-county-in.jpg', focus: '50% 79%' },
  //   decatur-county-in - Crafts & Occassions, Greensburg, IN (48477426142) | Warren LeMay from Cullowhee, NC, United States | CC0 (4032x3024, anchor 0.85)
  '18031': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/decatur-county-in.jpg', focus: '50% 70%' },
  //   dekalb-county-in - Elsie Manufacturing (50862033737) | Ben Schumin from Montgomery Village, Maryland, USA | CC BY-SA 2.0 (3264x1836, anchor 0.18)
  '18033': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dekalb-county-in.jpg', focus: '50% 62%' },
  //   delaware-county-in - F.D. Rose Building | Nyttend | Public domain (2816x1584, anchor 0.74)
  '18035': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/delaware-county-in.jpg', focus: '50% 100%' },
  //   dubois-county-in - Gramelspacher-Gutzweiler House | Nyttend | Public domain (2816x2112, anchor 0.74)
  '18037': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dubois-county-in.jpg', focus: '50% 81%' },
  //   elkhart-county-in - Wellfield Botanic Gardens, Elkhart | IndyTaylor | CC BY-SA 4.0 (4032x3024, anchor 0.43)
  '18039': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/elkhart-county-in.jpg', focus: '50% 70%' },
  //   fayette-county-in - Roberts Park grounds, Connersville | Nyttend | Public domain (2816x1584, anchor 0.2)
  '18041': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/fayette-county-in.jpg', focus: '50% 85%' },
  //   floyd-county-in - Limestone with Brush - panoramio | Mavision PC | CC BY 3.0 (1936x2592, anchor 0.58)
  '18043': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/floyd-county-in.jpg', focus: '50% 0%' },
  //   fountain-county-in - Fountain County Clerk's Building | Nyttend | Public domain (2816x1584, anchor 0.62)
  '18045': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/fountain-county-in.jpg', focus: '50% 59%' },
  //   franklin-county-in - Brookville Carnegie Library from southwest | Nyttend | Public domain (6016x4000, anchor 0.65)
  '18047': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/franklin-county-in.jpg', focus: '50% 76%' },
  //   fulton-county-in - Michigan Road north of Rochester | Nyttend | Public domain (2816x1584, anchor 0.26)
  '18049': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/fulton-county-in.jpg', focus: '50% 75%' },
  //   gibson-county-in - Mussel Knoll | Nyttend | Public domain (2816x1584, anchor 0.73)
  '18051': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/gibson-county-in.jpg', focus: '50% 76%' },
  //   grant-county-in - J.W. Patterson House in Fairmount | Nyttend | Public domain (2816x1584, anchor 0.8)
  '18053': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/grant-county-in.jpg', focus: '50% 100%' },
  //   greene-county-in - Worthington, Indiana fountain | Stickman42 | CC BY-SA 4.0 (4032x1960, anchor 0.5)
  '18055': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/greene-county-in.jpg', focus: '50% 84%' },
  //   hamilton-county-in - Downtown Atlanta Indiana | Stickman42 | CC BY-SA 4.0 (4032x1960, anchor 0.3)
  '18057': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hamilton-county-in.jpg', focus: '50% 95%' },
  //   hancock-county-in - Intersection of Main Street and Depot | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0.49)
  '18059': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hancock-county-in.jpg', focus: '50% 85%' },
  //   harrison-county-in - Laconia post office | Nyttend | Public domain (2816x1584, anchor 0.79)
  '18061': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/harrison-county-in.jpg', focus: '50% 76%' },
  //   hendricks-county-in - Coatesville Town Hall | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0.93)
  '18063': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hendricks-county-in.jpg', focus: '50% 67%' },
  //   henry-county-in - Downtown Knightstown, Indiana | Nyttend | Public domain (2816x1584, anchor 0.62)
  '18065': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/henry-county-in.jpg', focus: '50% 93%' },
  //   howard-county-in - Lake Erie and Western Depot in Kokomo | Nyttend | Public domain (2816x1584, anchor 0.58)
  '18067': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/howard-county-in.jpg', focus: '50% 71%' },
  //   huntington-county-in - Cherry Street in Hawley Heights | Nyttend | Public domain (2816x1584, anchor 0.39)
  '18069': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/huntington-county-in.jpg', focus: '50% 94%' },
  //   jackson-county-in - Myers farmstead at Muscatatuck NWR | Nyttend | Public domain (2816x1584, anchor 0.26)
  '18071': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/jackson-county-in.jpg', focus: '50% 100%' },
  //   jasper-county-in - Charles Halleck Student Center | Nyttend | Public domain (6016x4000, anchor 0.49)
  '18073': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/jasper-county-in.jpg', focus: '50% 85%' },
  //   jay-county-in - Penn Township soybean field on IN 18 | Nyttend | Public domain (6016x4000, anchor 0.37)
  '18075': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/jay-county-in.jpg', focus: '50% 72%' },
  //   jefferson-county-in - Hanover Township fire department | Nyttend | Public domain (2816x1584, anchor 0.59)
  '18077': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/jefferson-county-in.jpg', focus: '50% 73%' },
  //   jennings-county-in - Walnut at Jackson in North Vernon | Nyttend | Public domain (2816x1584, anchor 0.84)
  '18079': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/jennings-county-in.jpg', focus: '50% 96%' },
  //   johnson-county-in - Town of Whiteland Town Hall | Stickman42 | CC BY-SA 4.0 (4032x1960, anchor 0.19)
  '18081': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/johnson-county-in.jpg', focus: '50% 85%' },
  //   knox-county-in - Grain fields in Steen Township | Nyttend | Public domain (2816x1584, anchor 0.58)
  '18083': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/knox-county-in.jpg', focus: '50% 98%' },
  //   kosciusko-county-in - Huntington from Main in Syracuse | Nyttend | Public domain (2816x1584, anchor 0.71)
  '18085': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/kosciusko-county-in.jpg', focus: '50% 87%' },
  //   lagrange-county-in - John O'Ferrell Store | Nyttend | Public domain (2816x1584, anchor 0.73)
  '18087': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lagrange-county-in.jpg', focus: '50% 93%' },
  //   lake-county-in - Center near Third in Hobart | Nyttend | Public domain (2816x1584, anchor 0.72)
  '18089': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lake-county-in.jpg', focus: '50% 88%' },
  //   laporte-county-in - Rolling Prairie, United States (Unsplash) | Bill Anderson-Blough artyoda21 | CC0 (4000x2250, anchor 0.64)
  '18091': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/laporte-county-in.jpg', focus: '50% 72%' },
  //   lawrence-county-in - Helton-Mayo Farm | Nyttend | Public domain (2816x1584, anchor 0.43)
  '18093': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lawrence-county-in.jpg', focus: '50% 86%' },
  //   madison-county-in - Tenth Street in the Anderson West Central HD | Nyttend | Public domain (2816x1584, anchor 0.76)
  '18095': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/madison-county-in.jpg', focus: '50% 67%' },
  //   marion-county-in - Indiana Central Canal in Rocky Ripple | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0)
  '18097': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/marion-county-in.jpg', focus: '50% 85%' },
  //   marshall-county-in - Lake Maxinkuckee beach at Culver | Nyttend | Public domain (2816x1584, anchor 0.34)
  '18099': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/marshall-county-in.jpg', focus: '50% 81%' },
  //   martin-county-in - Main Street in downtown Shoals | Nyttend | Public domain (2816x1584, anchor 0.59)
  '18101': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/martin-county-in.jpg', focus: '50% 98%' },
  //   miami-county-in - Old Peru High School | Nyttend | Public domain (2816x1584, anchor 0.39)
  '18103': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/miami-county-in.jpg', focus: '50% 87%' },
  //   monroe-county-in - Benton Township Fire Department in Unionville | Nyttend | Public domain (2816x1584, anchor 0.46)
  '18105': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/monroe-county-in.jpg', focus: '50% 85%' },
  //   montgomery-county-in - Cross Street in downtown Waveland | Nyttend | Public domain (2816x1584, anchor 0.41)
  '18107': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/montgomery-county-in.jpg', focus: '50% 87%' },
  //   morgan-county-in - Lake Hart through trees | Stickman42 | CC BY-SA 4.0 (4032x1960, anchor 0)
  '18109': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/morgan-county-in.jpg', focus: '50% 84%' },
  //   newton-county-in - Streetside on Newton in Goodland | Nyttend | Public domain (2816x1584, anchor 0.62)
  '18111': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/newton-county-in.jpg', focus: '50% 85%' },
  //   noble-county-in - Jefferson north of Orange, Cromwell | Nyttend | Public domain (6016x4000, anchor 0.74)
  '18113': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/noble-county-in.jpg', focus: '50% 95%' },
  //   ohio-county-in - Main Street in downtown Rising Sun | Nyttend | Public domain (2816x2112, anchor 0.6)
  '18115': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/ohio-county-in.jpg', focus: '50% 93%' },
  //   orange-county-in - Freeman's Corner | Nyttend | Public domain (2816x1584, anchor 0.38)
  '18117': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/orange-county-in.jpg', focus: '50% 86%' },
  //   owen-county-in - Main east of Fourth in Gosport | Nyttend | Public domain (2816x1584, anchor 0.63)
  '18119': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/owen-county-in.jpg', focus: '50% 80%' },
  //   parke-county-in - Joseph Finney House from a distance | Nyttend | Public domain (2816x1584, anchor 0.04)
  '18121': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/parke-county-in.jpg', focus: '50% 86%' },
  //   perry-county-in - Tobin Township near mile 694 | Nyttend | Public domain (6016x4000, anchor 0.24)
  '18123': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/perry-county-in.jpg', focus: '50% 76%' },
  //   pike-county-in - Pike County Courthouse in Petersburg from north | Nyttend | Public domain (2816x1584, anchor 0.75)
  '18125': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/pike-county-in.jpg', focus: '50% 100%' },
  //   porter-county-in - Boone Grove Post Office | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0.8)
  '18127': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/porter-county-in.jpg', focus: '50% 8%' },
  //   posey-county-in - Mount Vernon Carnegie Library, 520 Main | Nyttend | Public domain (6016x4000, anchor 0.47)
  '18129': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/posey-county-in.jpg', focus: '50% 0%' },
  //   pulaski-county-in - Jasper-Pulaski platform | Huw Williams ( Huwmanbeing ) | Public domain (1800x900, anchor 0.03)
  '18131': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/pulaski-county-in.jpg', focus: '50% 83%' },
  //   putnam-county-in - James Edington Montgomery O'Hair House | Nyttend | Public domain (2816x1584, anchor 0.83)
  '18133': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/putnam-county-in.jpg', focus: '50% 89%' },
  //   randolph-county-in - Kerr Block in Union City | Nyttend | Public domain (2816x1584, anchor 0.49)
  '18135': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/randolph-county-in.jpg', focus: '50% 95%' },
  //   ripley-county-in - Friendship Stone Arch Bridge | Dopey4949 | CC BY-SA 4.0 (5184x3456, anchor 0.42)
  '18137': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/ripley-county-in.jpg', focus: '50% 92%' },
  //   rush-county-in - Dr. John Arnold Farmhouse and outbuildings | Nyttend | Public domain (2816x1584, anchor 0.3)
  '18139': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/rush-county-in.jpg', focus: '50% 93%' },
  //   st-joseph-county-in - Central High School & Boys Vocational School | Nyttend | Public domain (2816x1584, anchor 0.27)
  '18141': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/st-joseph-county-in.jpg', focus: '50% 0%' },
  //   scott-county-in - Hardy Lake picnic area with boats on lake | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0.37)
  '18143': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/scott-county-in.jpg', focus: '50% 85%' },
  //   shelby-county-in - Mt. Auburn Indiana | ONUnicorn | CC BY-SA 4.0 (4032x1960, anchor 0.27)
  '18145': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/shelby-county-in.jpg', focus: '50% 92%' },
  //   spencer-county-in - Carnegie library in Rockport, Indiana | Nyttend | Public domain (2816x1584, anchor 0.61)
  '18147': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/spencer-county-in.jpg', focus: '50% 26%' },
  //   starke-county-in - Courthouse Square in Knox | Nyttend | Public domain (2816x1584, anchor 0.27)
  '18149': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/starke-county-in.jpg', focus: '50% 45%' },
  //   steuben-county-in - Downtown Fremont, Indiana | Nyttend | Public domain (2816x1584, anchor 0.75)
  '18151': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/steuben-county-in.jpg', focus: '50% 72%' },
  //   sullivan-county-in - Court Street in downtown Sullivan | Nyttend | Public domain (2816x1584, anchor 0.62)
  '18153': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sullivan-county-in.jpg', focus: '50% 0%' },
  //   switzerland-county-in - Egypt Bottom wheat field | Nyttend | Public domain (6016x4000, anchor 0.25)
  '18155': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/switzerland-county-in.jpg', focus: '50% 86%' },
  //   tippecanoe-county-in - Battle Ground, Indiana | Huw Williams ( Huwmanbeing ) | Public domain (1800x700, anchor 0.23)
  '18157': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/tippecanoe-county-in.jpg', focus: '50% 95%' },
  //   tipton-county-in - Jefferson Township, IN, USA - panoramio (4) | Evan Nichols (Virtua… | CC BY 3.0 (2592x1944, anchor 0.55)
  '18159': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/tipton-county-in.jpg', focus: '50% 79%' },
  //   union-county-in - Courthouse Square Gazebo, Liberty, IN (48490989701) | Warren LeMay from Cullowhee, NC, United States | CC0 (4032x3024, anchor 0.47)
  '18161': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/union-county-in.jpg', focus: '50% 50%' },
  //   vanderburgh-county-in - Evansville Municipal Market | Nyttend | Public domain (2816x1584, anchor 0.31)
  '18163': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/vanderburgh-county-in.jpg', focus: '50% 95%' },
  //   vermillion-county-in - Main Street in downtown Clinton | Nyttend | Public domain (2816x1584, anchor 0.82)
  '18165': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/vermillion-county-in.jpg', focus: '50% 76%' },
  //   vigo-county-in - Citizens' Trust Company Building | Nyttend | Public domain (2816x1584, anchor 0.68)
  '18167': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/vigo-county-in.jpg', focus: '50% 100%' },
  //   wabash-county-in - La Fontaine Indiana Town Hall | DuckWrangler97 | CC BY 4.0 (3264x1836, anchor 0.64)
  '18169': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/wabash-county-in.jpg', focus: '50% 93%' },
  //   warren-county-in - Hedrick, Indiana | Huw Williams ( Huwmanbeing ) | Public domain (3000x1500, anchor 0.33)
  '18171': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/warren-county-in.jpg', focus: '50% 85%' },
  //   warrick-county-in - Ellerbusch Site near Newburgh | Nyttend | Public domain (2816x1584, anchor 0.54)
  '18173': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/warrick-county-in.jpg', focus: '50% 35%' },
  //   washington-county-in - Little York, Indiana | Stickman42 | CC BY-SA 4.0 (4032x1960, anchor 0.28)
  '18175': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/washington-county-in.jpg', focus: '50% 87%' },
  //   wayne-county-in - East Main Street Historic District in Richmond | Nyttend | Public domain (2816x1584, anchor 0.65)
  '18177': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/wayne-county-in.jpg', focus: '50% 65%' },
  //   wells-county-in - Indiana State Road 1 | Nyttend | Public domain (2272x1704, anchor 0.26)
  '18179': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/wells-county-in.jpg', focus: '50% 100%' },
  //   white-county-in - Meadow Lake Wind Farm - Wolcott, Indiana, USA - October 7, 2023 | Giorgio Galeotti | CC BY-SA 4.0 (4642x2092, anchor 0.79)
  '18181': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/white-county-in.jpg', focus: '50% 89%' },
  //   whitley-county-in - Columbia City, IN 46725, USA - panoramio (6) | Evan Nichols (Virtua… | CC BY 3.0 (2439x1739, anchor 0.56)
  '18183': { state: 'IN', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/whitley-county-in.jpg', focus: '50% 31%' },

  // ══ NEBRASKA — 80 OF ITS 93 COUNTIES ═══════════════════════════════════════════════════
  // ev-accounts #1945 (assets) and the review decisions recorded on the admin page
  // 2026-12-06/07. Same pipeline as Indiana above: sourced from Wikimedia Commons, located by
  // COORDINATE inside our own county polygon, reviewed one county at a time by the operator,
  // who chose the photograph and set both crop levers. Every asset was re-downloaded from its
  // public URL after upload and compared byte for byte; all 80 are distinct.
  //
  // 🔴 80, NOT 93, AND THE SHORTFALL IS HONEST. Thirteen Nebraska counties have nothing worth
  // showing and are recorded as `exhausted` in ev-accounts (CC_0602, CC_0603): five where the
  // sweep found no candidate or only orbital frames, and eight whose whole shortlist is
  // aerials, licence plates, anaglyph 3D, or portraits of identifiable private people. They
  // ship blank rather than badly, and nobody needs to look at them again.
  //
  // ⚠ PAWNEE COUNTY (31133) IS THE ONE WORTH KNOWING ABOUT. Its chosen photograph,
  // `File:Pawnee Butte Nebraska.jpg`, is the Pawnee Buttes in WELD COUNTY, COLORADO. It was
  // the only one of the 81 placed by its caption instead of by coordinate — the file carries
  // no coordinates at all — and the "independent confirming source" that cleared it is the
  // Flickr original, whose own title reads "northeastern colorado, closer to nebraska". The
  // check asked whether a second source MENTIONS Nebraska, not whether it PLACES the
  // photograph there. Caught at the crop step by looking at the picture; never uploaded.
  //
  // 🔴🔴 NO COVERAGE ROWS ACCOMPANY THIS WAVE, AND THAT IS DELIBERATE. Indiana shipped 92
  // banners AND 89 coverage.js rows because Indiana has county governments to browse.
  // NEBRASKA HAS NONE. Measured on prod 2026-12-07, with Indiana as the control:
  //
  //     essentials.governments   NE -> 1 row, type STATE      IN -> 91 County, 29 City
  //     essentials.offices       NE -> 0 local offices of 33  IN -> 310 local of 2,520
  //     browse by-government-list 31109 (Lancaster) -> 49 rows, NOT ONE of them the county's
  //
  // A coverage row claims that browsing this geoid returns the county's OWN officials. For
  // every Nebraska county that claim would be false — the Elkhart case from #284, at the scale
  // of a whole state. ▶ So these 80 entries publish the photographs and their credits, and
  // nothing more, until Nebraska's county governments are seeded upstream.
  //
  // ⚠ THE PRACTICAL CONSEQUENCE, SAID PLAINLY: this wave changes nothing a reader sees in
  // Essentials today. With no local officials there is no Local tier on a Nebraska results
  // page, so SectionBanner is never asked for a Local image. Treasury Tracker is the
  // exception, and the reason this lands now: its entities come from treasury.municipalities,
  // which holds all 93 Nebraska counties with their FIPS geoids, so it can join straight to
  // the geoid keys below.
  //
  // 🔴 CORRECTION, 2026-12-08 — THE SENTENCE THAT STOOD HERE WAS WRONG. It read: "It also
  // means Civic Spaces cannot show these yet — its generator walks coverage.json's counties[]
  // for the geoid, and there is no row to walk." Civic Spaces CAN show them, and now does
  // (civic-spaces #199). Its generator runs a THIRD loop after the two coverage loops, over
  // "counties Essentials curates but does NOT publish in coverage.json" — it walks
  // CURATED_COUNTY's own geoid map, the path added for Palm Beach. All 80 geoids below arrive
  // through it. ▶ A COVERAGE ROW IS NOT A PRECONDITION FOR A COUNTY BANNER THERE.
  //
  // The claim was written from this file's own reasoning rather than from that generator, and
  // nothing could contradict it: the wave was correct, the coverage rows really are absent,
  // and the only thing wrong was a prediction about another repository. It was caught by
  // regenerating Civic Spaces and counting — PLACE_BANNERS 325 -> 405, every added key 31xxx.
  // ⚠ The merged commit message of #295 repeats the same wrong sentence and cannot be edited.
  //
  // ⚠ THE CITY TIER IS NOT THE SAME. That loop has no registry fallback, so a city with a
  // published banner and no coverage row does get the generic fallback in Civic Spaces. Seven
  // Indiana cities are in exactly that state today.
  //
  // Each anchor cut the 1700x540 asset out of the full source; each focus slides the 6:1
  // desktop band inside that asset. Both were set by the operator on the rendered frames.

  //   adams-county-ne - Showboat Blvd N of Hackberry St, Pauline, Nebraska | Ammodramus | CC0 (2558x999, anchor 0.50)
  '31001': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/adams-county-ne.jpg', focus: '50% 50%' },
  //   antelope-county-ne - Elgin, Nebraska 2nd from Cedar 1 | Ammodramus | CC0 (2373x883, anchor 0.13)
  '31003': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/antelope-county-ne.jpg', focus: '50% 82%' },
  //   banner-county-ne - Banner County N buttes 3 | Ammodramus | Public domain (2560x1305, anchor 0.42)
  '31007': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/banner-county-ne.jpg', focus: '50% 44%' },
  //   boone-county-ne - Cedar River at Nebraska Hwy 56 crossing US | Ammodramus | CC0 (2434x1561, anchor 0.24)
  '31011': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/boone-county-ne.jpg', focus: '50% 0%' },
  //   boyd-county-ne - Ponca Creek bridge, 505 Ave, Boyd Co, Nebraska, from NW 1 | Ammodramus | CC0 (2392x1155, anchor 0.07)
  '31015': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/boyd-county-ne.jpg', focus: '50% 50%' },
  //   brown-county-ne - Niobrara River under Norden Bridge | Ammodramus | Public domain (2560x1920, anchor 0.28)
  '31017': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/brown-county-ne.jpg', focus: '50% 36%' },
  //   buffalo-county-ne - Elm Creek, Nebraska down US30 1 | Ammodramus | Public domain (2560x1041, anchor 0.41)
  '31019': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/buffalo-county-ne.jpg', focus: '50% 50%' },
  //   burt-county-ne - Logan Creek site historical marker (Burt County, Nebraska) 1 | Ammodramus | CC0 (2476x1278, anchor 0.32)
  '31021': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/burt-county-ne.jpg', focus: '50% 17%' },
  //   butler-county-ne - Butler County, NE Oak Creek descent ruts overview 1 | Ammodramus | CC0 (2560x1401, anchor 0.10)
  '31023': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/butler-county-ne.jpg', focus: '50% 25%' },
  //   cass-county-ne - Nehawka Public Library from W 1 | Ammodramus | CC0 (1956x1073, anchor 0.48)
  '31025': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/cass-county-ne.jpg', focus: '50% 1%' },
  //   cedar-county-ne - Magnet, Nebraska Main from Park 1 | Ammodramus | Public domain (2307x871, anchor 1.00)
  '31027': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/cedar-county-ne.jpg', focus: '50% 18%' },
  //   chase-county-ne - 2022 06 07 Lamar NE-8533 | NOAA NSSL | CC BY 2.0 (6000x4000, anchor 0.71)
  '31029': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/chase-county-ne.jpg', focus: '50% 65%' },
  //   cherry-county-ne - County Line Bridge Cherry Co NE looking west wide view | SharonPapierdreams | CC BY-SA 4.0 (4388x2925, anchor 0.50)
  '31031': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/cherry-county-ne.jpg', focus: '50% 50%' },
  //   cheyenne-county-ne - Brownson, Nebraska from SW | Ammodramus | Public domain (2371x980, anchor 0.50)
  '31033': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/cheyenne-county-ne.jpg', focus: '50% 50%' },
  //   clay-county-ne - Harvard Carnegie Library Clay Co NE east facade | SharonPapierdreams | CC BY-SA 4.0 (5075x3383, anchor 0.53)
  '31035': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/clay-county-ne.jpg', focus: '50% 86%' },
  //   colfax-county-ne - Schuyler Downtown Historic District Colfax Co NE 1123 A St | SharonPapierdreams | CC BY-SA 4.0 (2201x1467, anchor 0.99)
  '31037': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/colfax-county-ne.jpg', focus: '50% 60%' },
  //   cuming-county-ne - Elkhorn River bridge at Beemer 1 | Ammodramus | Public domain (2420x1258, anchor 0.03)
  '31039': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/cuming-county-ne.jpg', focus: '50% 58.0%' },
  //   custer-county-ne - Middle Loup River below Arcadia Dam | Ammodramus | Public domain (2466x1048, anchor 0.00)
  '31041': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/custer-county-ne.jpg', focus: '50% 50%' },
  //   dakota-county-ne - Dakota County Courthouse (Nebraska) 3 center | Ammodramus | Public domain (2473x1102, anchor 0.36)
  '31043': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dakota-county-ne.jpg', focus: '50% 20%' },
  //   dawes-county-ne - Crawford, Nebraska 2nd St from Main | Ammodramus | Public domain (2494x1256, anchor 0.87)
  '31045': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dawes-county-ne.jpg', focus: '50% 50%' },
  //   dawson-county-ne - Gothenburg Sod House Museum plow | Ammodramus | CC0 (2340x1372, anchor 0.26)
  '31047': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dawson-county-ne.jpg', focus: '50% 50%' },
  //   deuel-county-ne - Sudman Neuman Hs NE | Smallbones | CC0 (2395x1596, anchor 0.82)
  '31049': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/deuel-county-ne.jpg', focus: '50% 50%' },
  //   dodge-county-ne - North Bend, Nebraska Main Street 1 | Ammodramus | Public domain (2368x1255, anchor 1.00)
  '31053': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dodge-county-ne.jpg', focus: '50% 50%' },
  //   douglas-county-ne - Millard Airport entrance | Declan M Martin | Public domain (3669x1410, anchor 0.50)
  '31055': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/douglas-county-ne.jpg', focus: '50% 50%' },
  //   dundy-county-ne - ArikareeBreaks | SamuelNelsonGISP | CC0 (4032x3024, anchor 0.50)
  '31057': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/dundy-county-ne.jpg', focus: '50% 82%' },
  //   fillmore-county-ne - Fillmore County, NE T8N R1W S8 NW quarter pan from W b | Ammodramus | CC0 (2465x1147, anchor 0.50)
  '31059': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/fillmore-county-ne.jpg', focus: '50% 50%' },
  //   franklin-county-ne - NebraskaHWY44 | SamuelNelsonGISP | CC0 (4032x3024, anchor 0.42)
  '31061': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/franklin-county-ne.jpg', focus: '50% 50%' },
  //   furnas-county-ne - Arapahoe, Nebraska downtown 3.1 | Ammodramus | Public domain (2450x1030, anchor 0.98)
  '31065': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/furnas-county-ne.jpg', focus: '50% 72%' },
  //   gage-county-ne - Big Indian Creek Bridge 2 | SharonPapierdreams | CC BY-SA 4.0 (1800x1197, anchor 0.18)
  '31067': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/gage-county-ne.jpg', focus: '50% 50%' },
  //   garden-county-ne - Windlass Hill ravine DS 1 | Ammodramus | CC0 (2560x1788, anchor 0.00)
  '31069': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/garden-county-ne.jpg', focus: '50% 25%' },
  //   garfield-county-ne - Calamus River at NE96 DS | Ammodramus | Public domain (2484x1704, anchor 0.23)
  '31071': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/garfield-county-ne.jpg', focus: '50% 50%' },
  //   grant-county-ne - Wolfenberger Lakes, Nebraska 01 | Z3lvs | CC0 (8064x4536, anchor 0.09)
  '31075': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/grant-county-ne.jpg', focus: '50% 50%' },
  //   hall-county-ne - Lake 2 Mormon Island SRA Nebraska 2024 | Larry D. Moore | CC BY 4.0 (3556x2000, anchor 0.05)
  '31079': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hall-county-ne.jpg', focus: '50% 50%' },
  //   hamilton-county-ne - Aurora, Nebraska | Quintin Soloviev | CC BY 4.0 (7488x5349, anchor 0.35)
  '31081': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hamilton-county-ne.jpg', focus: '50% 52%' },
  //   harlan-county-ne - Prairie Dog Creek Bridge 6 | Ammodramus | Public domain (2354x1520, anchor 0.41)
  '31083': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/harlan-county-ne.jpg', focus: '50% 34%' },
  //   hayes-county-ne - Hayes Center, Nebraska Tate Street 2 | Ammodramus | Public domain (2089x960, anchor 0.52)
  '31085': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hayes-county-ne.jpg', focus: '50% 70%' },
  //   hitchcock-county-ne - Massacre Canyon monument from SW 1 | Ammodramus | Public domain (2378x1271, anchor 0.00)
  '31087': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hitchcock-county-ne.jpg', focus: '50% 42%' },
  //   holt-county-ne - Spencer Dam (Nebraska) 2 | Ammodramus | Public domain (2468x1193, anchor 0.10)
  '31089': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/holt-county-ne.jpg', focus: '50% 50%' },
  //   hooker-county-ne - Chiappa 60622-3 TryonNE | NOAA NSSL | CC BY 2.0 (4032x3024, anchor 0.85)
  '31091': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/hooker-county-ne.jpg', focus: '50% 50%' },
  //   jefferson-county-ne - FOLLOW THE LEADER - panoramio | TEDBARTH | CC BY-SA 3.0 (5959x3946, anchor 0.56)
  '31095': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/jefferson-county-ne.jpg', focus: '50% 50%' },
  //   johnson-county-ne - Tecumseh Historic District Johnson Co NE Johnson County Courthouse 351 Broadway St looking southeast | SharonPapierdreams | CC BY-SA 4.0 (5393x3595, anchor 0.97)
  '31097': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/johnson-county-ne.jpg', focus: '50% 88%' },
  //   kearney-county-ne - Minden, Nebraska Thorne bldg block | Ammodramus | Public domain (2133x959, anchor 0.99)
  '31099': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/kearney-county-ne.jpg', focus: '50% 73%' },
  //   keith-county-ne - "Main Street" Roscoe, Nebraska 7-24-13l (10784219684) | inkknife_2000 (7.5 million views +) | CC BY-SA 2.0 (1836x1090, anchor 0.53)
  '31101': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/keith-county-ne.jpg', focus: '50% 50%' },
  //   keya-paha-county-ne - Keya Paha River from above Lewis Bridge 2 | Ammodramus | CC0 (2482x1677, anchor 0.00)
  '31103': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/keya-paha-county-ne.jpg', focus: '50% 50%' },
  //   kimball-county-ne - Kimball, Nebraska Chestnut from RR overpass | Ammodramus | Public domain (2560x1117, anchor 0.70)
  '31105': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/kimball-county-ne.jpg', focus: '50% 50%' },
  //   knox-county-ne - Standing Bear Bridge 3 | Ammodramus | Public domain (2560x1604, anchor 0.00)
  '31107': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/knox-county-ne.jpg', focus: '50% 50%' },
  //   lancaster-county-ne - Lincoln, Nebraska Haymarket 8th and P NW corner 1 | Ammodramus | CC0 (2560x1262, anchor 1.00)
  '31109': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lancaster-county-ne.jpg', focus: '50% 79%' },
  //   lincoln-county-ne - Fort Site 2016-07-12 183 | Chris Light | CC BY-SA 4.0 (3264x1832, anchor 0.50)
  '31111': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lincoln-county-ne.jpg', focus: '50% 50%' },
  //   mcpherson-county-ne - 2022 June06 TORUS McPherson County Nebraska-8335 | NOAA NSSL | CC BY 2.0 (6000x4000, anchor 0.50)
  '31117': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/mcpherson-county-ne.jpg', focus: '50% 50%' },
  //   madison-county-ne - Cowboy Trail E of Broken Bridge Rd | Ammodramus | Public domain (2560x1160, anchor 0.50)
  '31119': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/madison-county-ne.jpg', focus: '50% 50%' },
  //   merrick-county-ne - Businesses-Central City, NE | Myotus | CC0 (3783x1882, anchor 1.00)
  '31121': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/merrick-county-ne.jpg', focus: '50% 87%' },
  //   morrill-county-ne - Camp Clarke bridge site view from N | Ammodramus | CC0 (2560x1190, anchor 0.00)
  '31123': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/morrill-county-ne.jpg', focus: '50% 50%' },
  //   nance-county-ne - Cedar River S of Belgrade, Nebraska US | Ammodramus | CC0 (2433x1774, anchor 0.12)
  '31125': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/nance-county-ne.jpg', focus: '50% 50%' },
  //   nemaha-county-ne - Indian Cave State Park DSC 0435 (5585918789) | Dick Clark | CC BY 2.0 (2896x1944, anchor 0.59)
  '31127': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/nemaha-county-ne.jpg', focus: '50% 50%' },
  //   nuckolls-county-ne - NebraskaHWY14 | SamuelNelsonGISP | CC0 (3742x2808, anchor 0.52)
  '31129': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/nuckolls-county-ne.jpg', focus: '50% 50%' },
  //   otoe-county-ne - Nebraska City, N side 1st Corso, E from 9th Street | Ammodramus | CC0 (2552x1001, anchor 1.00)
  '31131': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/otoe-county-ne.jpg', focus: '50% 69%' },
  //   perkins-county-ne - Venango Public School Perkins Co Nebraska north and west facade | SharonPapierdreams | CC BY-SA 4.0 (2036x1357, anchor 0.75)
  '31135': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/perkins-county-ne.jpg', focus: '50% 71%' },
  //   phelps-county-ne - Hist Platte Valley (US 183) nr I-80 exit 257 2016-07-12 1343 Pony Express Monument | Chris Light | CC BY-SA 4.0 (4394x2792, anchor 0.50)
  '31137': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/phelps-county-ne.jpg', focus: '50% 50%' },
  //   platte-county-ne - Duncan, Nebraska 02-Business area | Myotus | CC0 (4023x2313, anchor 1.00)
  '31141': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/platte-county-ne.jpg', focus: '50% 65%' },
  //   polk-county-ne - Clarks site (Polk Co NE) pan 3 of 9 | Ammodramus | CC0 (2560x1920, anchor 0.23)
  '31143': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/polk-county-ne.jpg', focus: '50% 50%' },
  //   red-willow-county-ne - McCook AFB S buildings 1 | Ammodramus | Public domain (2560x1071, anchor 0.50)
  '31145': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/red-willow-county-ne.jpg', focus: '50% 50%' },
  //   richardson-county-ne - Flooding in Rulo, Neb. (5846530366) | Kansas City District U.S. Army Corps of Engineers | Public domain (3657x2370, anchor 0.50)
  '31147': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/richardson-county-ne.jpg', focus: '50% 50%' },
  //   rock-county-ne - Niobrara River at NE7 US | Ammodramus | Public domain (2560x1399, anchor 0.18)
  '31149': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/rock-county-ne.jpg', focus: '50% 50%' },
  //   saline-county-ne - Downtown Wilber, Nebraska | Ammodramus | Public domain (2560x1154, anchor 0.80)
  '31151': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/saline-county-ne.jpg', focus: '50% 87%' },
  //   sarpy-county-ne - Bellevue Medical center 2014 (cropped) | midnightcomm | CC BY 2.0 (2560x1264, anchor 0.44)
  '31153': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sarpy-county-ne.jpg', focus: '50% 50%' },
  //   saunders-county-ne - Colon, Nebraska Spruce Street | Ammodramus | Public domain (2594x958, anchor 1.00)
  '31155': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/saunders-county-ne.jpg', focus: '50% 80%' },
  //   scotts-bluff-county-ne - Marquis Opera House (Scottsbluff) from SW 1 | Ammodramus | Public domain (2536x1325, anchor 0.86)
  '31157': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/scotts-bluff-county-ne.jpg', focus: '50% 81%' },
  //   seward-county-ne - Tamora, Nebraska from NE | Ammodramus | Public domain (2156x823, anchor 0.50)
  '31159': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/seward-county-ne.jpg', focus: '50% 50%' },
  //   sheridan-county-ne - Cowboy Trail near Rushville, NE | Xsramo | CC BY-SA 4.0 (4032x1960, anchor 0.00)
  '31161': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sheridan-county-ne.jpg', focus: '50% 50%' },
  //   sherman-county-ne - Sweetwater archaeological site (Nebraska) (6) | Ammodramus | CC0 (2560x1362, anchor 0.04)
  '31163': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sherman-county-ne.jpg', focus: '50% 50%' },
  //   sioux-county-ne - Orella, Nebraska, USA | Hanyou23 | CC BY-SA 4.0 (4320x2880, anchor 0.57)
  '31165': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sioux-county-ne.jpg', focus: '50% 50%' },
  //   thayer-county-ne - USHWY81inNebraska | SamuelNelsonGISP | CC0 (3816x2817, anchor 0.50)
  '31169': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/thayer-county-ne.jpg', focus: '50% 50%' },
  //   thomas-county-ne - Sand Hills Grassland Near Seneca, Nebraska 06 | Z3lvs | CC0 (4032x2268, anchor 0.00)
  '31171': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/thomas-county-ne.jpg', focus: '50% 50%' },
  //   thurston-county-ne - Pender, Nebraska Logan Creek bridge 2 | Ammodramus | Public domain (2464x1265, anchor 0.94)
  '31173': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/thurston-county-ne.jpg', focus: '50% 50%' },
  //   valley-county-ne - North Loup River near Elyria DS | Ammodramus | Public domain (2519x1470, anchor 0.00)
  '31175': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/valley-county-ne.jpg', focus: '50% 50%' },
  //   washington-county-ne - George A Marshall House Arlington NE front | SharonPapierdreams | CC BY-SA 4.0 (2823x1882, anchor 0.90)
  '31177': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/washington-county-ne.jpg', focus: '50% 50%' },
  //   wayne-county-ne - Hoskins, Nebraska downtown 1 | Ammodramus | Public domain (2560x1031, anchor 1.00)
  '31179': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/wayne-county-ne.jpg', focus: '50% 50%' },
  //   webster-county-ne - Guide Rock, Nebraska downtown 4 | Ammodramus | Public domain (2560x1222, anchor 0.91)
  '31181': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/webster-county-ne.jpg', focus: '50% 50%' },
  //   wheeler-county-ne - Ericson, Nebraska downtown 2 | Ammodramus | Public domain (2386x1036, anchor 0.97)
  '31183': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/wheeler-county-ne.jpg', focus: '50% 50%' },
  //   york-county-ne - Crossing the Plains York Co NE looking north northeast | SharonPapierdreams | CC BY-SA 4.0 (5282x3521, anchor 0.57)
  '31185': { state: 'NE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/york-county-ne.jpg', focus: '50% 50%' },
  // ══ CALIFORNIA — 52 OF ITS 58 COUNTIES ═════════════════════════════════════════════════
  // Reviewed one county at a time by the operator on 2026-12-06/07 and recorded in
  // essentials.county_banner_review; cropped and uploaded 2026-12-09. Same pipeline as
  // Indiana and Nebraska: sourced from Wikimedia Commons, located by COORDINATE inside our
  // own county polygon, the photograph and both crop levers chosen by a person. Every asset
  // was re-downloaded from its public URL and compared byte for byte; all 55 are distinct.
  //
  // 🔴 54, NOT 58, AND THE FOUR ABSENCES ARE EACH FOR THE SAME REASON.
  //   06037 Los Angeles · 06041 Marin · 06065 Riverside · 06087 Santa Cruz — already here,
  //     above, on cities/ paths from earlier one-off work. They were never re-reviewed and
  //     are deliberately left alone.
  //
  // ✅ THE TWO COUNTIES HELD ON 2026-12-09 ARE RESOLVED, and the two resolutions are
  // different in kind — worth reading before the next wave.
  //   06071 San Bernardino — the SAME PHOTOGRAPH the operator chose. The bright yellow
  //     border was never part of the picture: it is a flat chartreuse frame, measured at
  //     RGB (207, 219, 21), 10px on three edges and 18px on the bottom of the Commons file,
  //     with the centre clean. Cropping 2070x778 → 2046x746 removes it entirely (0 pixels
  //     of that colour survive anywhere, against 7,284 before) and costs nothing of the
  //     view. The operator's own `anchor 1.0` stood; focus moved 100% → 90% to keep a
  //     guardrail out of the bottom edge.
  //     🔑 A BORDER IS NOT A COMPOSITION DEFECT. Check whether the flaw is in the
  //     photograph or in the file before re-opening a decision someone already made.
  //   06031 Kings — a NEW photograph, because the aerial was not the only bad candidate:
  //     ALL FIVE of its geometry candidates fail. Two more are aerials (the HSR Old Kings
  //     River and Dutch John Cut bridges), one is a cotton pile under a canopy, one is a
  //     Chevron forecourt with the brand sign across it, and the Kettleman City frame is
  //     nine-tenths empty sky. The coordinate sweep found 424 files in the whole county
  //     and that was all of them.
  //     🔴 SO THE COORDINATE SWEEP CAN EXHAUST A COUNTY WITHOUT SAYING SO. What fixed it
  //     was a CATEGORY sweep of Hanford, the county seat, by commons_sweep.mjs's own
  //     documented route (search → categories-of → category). That channel is not the one
  //     county_banner_candidates was filled from, and it found twelve files the geometry
  //     pass never saw.
  //     ⚠ Commons still has no usable photograph of the 1896 Kings County Courthouse —
  //     three hits, none ≥1700px. The obvious right image for this county does not exist
  //     under a licence we can use.

  //   alameda-county-ca - Missionpeak (cropped) | Jeffrey Kam | CC0 (3264x1204, anchor 0.00)
  '06001': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/alameda-county-ca.jpg', focus: '50% 50%' },
  //   alpine-county-ca - Round Top | Jonathan Fox | CC BY-SA 2.0 (2434x1014, anchor 0.27)
  '06003': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/alpine-county-ca.jpg', focus: '50% 50%' },
  //   amador-county-ca - Lower Bear River Reservoir (cropped) | Spencerdrennan | CC BY-SA 4.0 (2592x1204, anchor 0.00)
  '06005': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/amador-county-ca.jpg', focus: '50% 50%' },
  //   butte-county-ca - Feather Falls 2013 (8665912245) | Ray Bouknight from Sacramento, CA, USA | CC BY 2.0 (5632x2484, anchor 0.19)
  '06007': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/butte-county-ca.jpg', focus: '50% 50%' },
  //   calaveras-county-ca - Valley Springs, California | Jeffrey Beall | CC BY 3.0 (5184x2514, anchor 0.81)
  '06009': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/calaveras-county-ca.jpg', focus: '50% 50%' },
  //   colusa-county-ca - Sites Graveyard (2026)-DJI 20260724120417 0025 | Frank Schulenburg | CC BY-SA 4.0 (7310x4112, anchor 0.00)
  '06011': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/colusa-county-ca.jpg', focus: '50% 10%' },
  //   contra-costa-county-ca - Mount Diablo - panoramio | Alexander Gude | CC BY-SA 3.0 (2048x782, anchor 0.91)
  '06013': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/contra-costa-county-ca.jpg', focus: '50% 50%' },
  //   del-norte-county-ca - Hiouchi, California May 2023 (cropped) | Ckoerner | CC BY-SA 4.0 (15349x5801, anchor 0.00)
  '06015': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/del-norte-county-ca.jpg', focus: '50% 31%' },
  //   el-dorado-county-ca - Golden Hour at Emerald Bay | Frank Schulenburg | CC BY-SA 3.0 (7414x2794, anchor 0.00)
  '06017': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/el-dorado-county-ca.jpg', focus: '50% 0%' },
  //   fresno-county-ca - Glacier Divide, Desolation Lake | Jesse Wagstaff | CC BY 2.0 (3433x1397, anchor 0.27)
  '06019': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/fresno-county-ca.jpg', focus: '50% 50%' },
  //   glenn-county-ca - Orland City Hall and Police-L1001531 | Frank Schulenburg | CC BY-SA 4.0 (8836x4970, anchor 0.69)
  '06021': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/glenn-county-ca.jpg', focus: '50% 54%' },
  //   humboldt-county-ca - Butte Creek (29209897373) | blmcalifornia | Public domain (8138x3098, anchor 0.00)
  '06023': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/humboldt-county-ca.jpg', focus: '50% 50%' },
  //   imperial-county-ca - Each yer agua - panoramio | Scott Thompson | CC BY 3.0 (4098x1682, anchor 0.00)
  '06025': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/imperial-county-ca.jpg', focus: '50% 17%' },
  //   inyo-county-ca - Sunrise over Owens Valley Mammoth Lakes Ski Tour 2022 | mjhbower | CC BY-SA 2.0 (1920x709, anchor 1.00)
  '06027': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/inyo-county-ca.jpg', focus: '50% 66%' },
  //   kern-county-ca - CONTEST WINNER- Owens Peak Wilderness (29722880792) | blmcalifornia | Public domain (8250x2980, anchor 0.00)
  '06029': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/kern-county-ca.jpg', focus: '50% 35%' },
  //   kings-county-ca - Sunny Morning in Downtown Hanford (15541298548) | David Prasad from Fresno, CA., United States | CC BY-SA 2.0 (4928x3264, anchor 0.75)
  '06031': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/kings-county-ca.jpg', focus: '50% 50%' },
  //   lake-county-ca - South Cow Mountain Snow (51751088751) | blmcalifornia | Public domain (4032x2268, anchor 0.56)
  '06033': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lake-county-ca.jpg', focus: '50% 50%' },
  //   lassen-county-ca - Old Barn - panoramio (6) | Annette Teng | CC BY 3.0 (2596x1160, anchor 0.85)
  '06035': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/lassen-county-ca.jpg', focus: '50% 50%' },
  //   madera-county-ca - Mammoth Mtn down San Joaquin valley pm | DavetheMage | CC BY-SA 3.0 (3504x1500, anchor 0.00)
  '06039': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/madera-county-ca.jpg', focus: '50% 0%' },
  //   mariposa-county-ca - Tenaya Lake from Olmsted Point, Yosemite NP 10-9-18 (44641345374) | Don Graham from Redlands, CA, USA - God bless it! | CC BY-SA 2.0 (3480x1263, anchor 0.00)
  '06043': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/mariposa-county-ca.jpg', focus: '50% 5%' },
  //   mendocino-county-ca - 2021 Mendocino | tbo47 | CC BY-SA 4.0 (3653x1404, anchor 0.50)
  '06045': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/mendocino-county-ca.jpg', focus: '50% 50%' },
  //   merced-county-ca - UC Merced Scholars Lane 2 | Qymekkam | CC BY-SA 3.0 (3264x1386, anchor 0.00)
  '06047': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/merced-county-ca.jpg', focus: '50% 54%' },
  //   modoc-county-ca - Goose Lake (6024169313) (cropped) | Miguel Vieira from Redwood City, CA, USA | CC BY 2.0 (2272x1238, anchor 0.29)
  '06049': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/modoc-county-ca.jpg', focus: '50% 50%' },
  //   mono-county-ca - Abandoned House, June Lake Junction | mjhbower | CC BY-SA 2.0 (1920x709, anchor 0.00)
  '06051': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/mono-county-ca.jpg', focus: '50% 41%' },
  //   monterey-county-ca - Along California State Route 1 in Monterey County - panoramio | Todd Dwyer | CC BY-SA 3.0 (4912x1920, anchor 0.00)
  '06053': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/monterey-county-ca.jpg', focus: '50% 32%' },
  //   napa-county-ca - Napa flood risk reduction efforts (6189503645) | U.S. Army Corps of Engineers Sacramento District | Public domain (4928x1789, anchor 0.11)
  '06055': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/napa-county-ca.jpg', focus: '50% 50%' },
  //   nevada-county-ca - Donner Creek entering Donner Lake | Dicklyon | CC BY-SA 4.0 (4076x1638, anchor 0.00)
  '06057': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/nevada-county-ca.jpg', focus: '50% 50%' },
  //   orange-county-ca - Orange County (25676189384) | Sergei Gussev | CC BY 2.0 (6846x2506, anchor 0.50)
  '06059': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/orange-county-ca.jpg', focus: '50% 50%' },
  //   placer-county-ca - Donner Pass Panorama - panoramio | Michael Gordon | CC BY 3.0 (2588x936, anchor 0.00)
  '06061': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/placer-county-ca.jpg', focus: '50% 11%' },
  //   plumas-county-ca - General, Eagle Lake Field Office (50166878466) | blmcalifornia | Public domain (7756x3908, anchor 0.09)
  '06063': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/plumas-county-ca.jpg', focus: '50% 50%' },
  //   sacramento-county-ca - RanchoSecoDockShore2010 | Gabe Guss | CC BY-SA 3.0 (8312x3590, anchor 0.50)
  '06067': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sacramento-county-ca.jpg', focus: '50% 50%' },
  //   san-benito-county-ca - Rock formations at Pinnacles National Park | Brocken Inaglory | CC BY-SA 3.0 (7000x2783, anchor 0.00)
  '06069': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-benito-county-ca.jpg', focus: '50% 14.0%' },
  //   san-bernardino-county-ca - Redlands from Panorama Point 3-30-14a (13673085373) | inkknife_2000 (7.5 million views +) | CC BY-SA 2.0 (2046x746, anchor 1.00)
  '06071': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-bernardino-county-ca.jpg', focus: '50% 90%' },
  //   san-diego-county-ca - San Diego (30920860470) | Sergei Gussev | CC BY 2.0 (6864x2490, anchor 0.50)
  '06073': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-diego-county-ca.jpg', focus: '50% 50%' },
  //   san-francisco-county-ca - Lloyd Lake (27260p) | Rhododendrites | CC BY-SA 4.0 (7885x3098, anchor 0.00)
  '06075': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-francisco-county-ca.jpg', focus: '50% 50%' },
  //   san-joaquin-county-ca - El Dorado Elementary School - Stockton, CA | Michael Aivaliotis | CC BY-SA 3.0 (4465x1697, anchor 0.91)
  '06077': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-joaquin-county-ca.jpg', focus: '50% 75%' },
  //   san-luis-obispo-county-ca - Avila Beach, CA, USA - panoramio - Sergei Gussev (55) | Sergei Gussev | CC BY 3.0 (6606x2422, anchor 0.14)
  '06079': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-luis-obispo-county-ca.jpg', focus: '50% 50%' },
  //   san-mateo-county-ca - Half Moon Bay, CA USA (San Matteo Coast) - panoramio (3) | MARELBU | CC BY 3.0 (4302x1594, anchor 0.45)
  '06081': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/san-mateo-county-ca.jpg', focus: '50% 33%' },
  //   santa-barbara-county-ca - Scherpa Fire (27196730313) | Glenn Beltz from Goleta, CA, USA | CC BY 2.0 (10466x3810, anchor 0.50)
  '06083': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/santa-barbara-county-ca.jpg', focus: '50% 50%' },
  //   santa-clara-county-ca - Foothills Park 35 | Leijurv | CC BY-SA 4.0 (4624x1673, anchor 0.09)
  '06085': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/santa-clara-county-ca.jpg', focus: '50% 50%' },
  //   shasta-county-ca - The Lassen Volcanic National Park Highway Historic District or California State Route 89, winds its way through Lassen Volcanic National Park in northern California, U.S.A. (2025) | Stch2022 | CC BY-SA 4.0 (9770x3780, anchor 0.05)
  '06089': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/shasta-county-ca.jpg', focus: '50% 50%' },
  //   sierra-county-ca - Dog Valley (cropped) | Dziban303 | CC BY-SA 3.0 (2896x1176, anchor 0.00)
  '06091': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sierra-county-ca.jpg', focus: '50% 16%' },
  //   siskiyou-county-ca - Mt. Shasta 3 - panoramio | On^ste82 | CC BY 3.0 (2462x896, anchor 1.00)
  '06093': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/siskiyou-county-ca.jpg', focus: '50% 50%' },
  //   solano-county-ca - Benicia, CA USA - panoramio (13) (cropped) | MARELBU | CC BY 3.0 (2504x986, anchor 0.37)
  '06095': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/solano-county-ca.jpg', focus: '50% 50%' },
  //   sonoma-county-ca - Bodega bay | Grandmaster Huon | CC0 (10510x3884, anchor 0.91)
  '06097': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sonoma-county-ca.jpg', focus: '50% 50%' },
  //   stanislaus-county-ca - Riverbank Carnegie Library | NewmanHouse2004 | CC BY-SA 3.0 (2769x1434, anchor 0.56)
  '06099': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/stanislaus-county-ca.jpg', focus: '50% 61%' },
  //   sutter-county-ca - Butte Creek - panoramio | Jjgross | CC BY-SA 3.0 (3264x1836, anchor 0.31)
  '06101': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sutter-county-ca.jpg', focus: '50% 50%' },
  //   tehama-county-ca - Lassen Volcanic National Park - 52920270535 | SlapTheWorld | CC0 (9276x3882, anchor 0.00)
  '06103': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/tehama-county-ca.jpg', focus: '50% 50%' },
  //   trinity-county-ca - The Temple among the Forest beneath the Clouds, Weaverville (2025)-L1007085 | Frank Schulenburg | CC BY-SA 4.0 (8384x5568, anchor 0.55)
  '06105': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/trinity-county-ca.jpg', focus: '50% 80%' },
  //   tulare-county-ca - 2013-09-20 11 49 10 Panorama from Generals Highway in Sequoia National Park north of Amphitheater Point | Famartin | CC BY-SA 3.0 (6320x2510, anchor 0.00)
  '06107': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/tulare-county-ca.jpg', focus: '50% 33%' },
  //   tuolumne-county-ca - Lower Young Lake Panorama, Yosemite National Park | au_ears | CC BY-SA 2.0 (5349x2048, anchor 0.00)
  '06109': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/tuolumne-county-ca.jpg', focus: '50% 50%' },
  //   ventura-county-ca - Ventura County (29088702381) | Sergei Gussev | CC BY 2.0 (6866x2536, anchor 0.50)
  '06111': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/ventura-county-ca.jpg', focus: '50% 50%' },
  //   yolo-county-ca - Downtown Sacramento from Interstate 80, West Sacramento, California (26034571082) | Ken Lund from Reno, Nevada, USA | CC BY-SA 2.0 (4000x1601, anchor 0.00)
  '06113': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/yolo-county-ca.jpg', focus: '50% 50%' },
  //   yuba-county-ca - River Oaks Blvd | CommanderCold | CC BY-SA 4.0 (4032x2047, anchor 0.69)
  '06115': { state: 'CA', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/yuba-county-ca.jpg', focus: '50% 50%' },

  // ══ DELAWARE — ALL 3 COUNTIES ══════════════════════════════════════════════════════════
  // The first state finished completely in one pass. Reviewed 2026-12-06, shipped 2026-12-09.
  // ⚠ Delaware had NO local sweep records on the machine that shipped it — no DE folder at
  // all — so the licence, author and dimensions below were read LIVE from Commons rather
  // than copied from a saved sweep. For California the two were diffed and agreed exactly.

  //   kent-county-de - Bombay Hook Nwr Delaware (29839847) | Charles Skip Martin | CC BY 3.0 (2000x847, anchor 0.82)
  '10001': { state: 'DE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/kent-county-de.jpg', focus: '50% 30%' },
  //   new-castle-county-de - Wilmington DE IMG 2347 Brandywine Creek | Bjoertvedt | CC BY-SA 4.0 (4032x1981, anchor 0.05)
  '10003': { state: 'DE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/new-castle-county-de.jpg', focus: '50% 50%' },
  //   sussex-county-de - Prime Hook boardwalk (36028p) | Rhododendrites | CC BY-SA 4.0 (6664x3693, anchor 0.50)
  '10005': { state: 'DE', src: 'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/counties/sussex-county-de.jpg', focus: '50% 50%' },

};

// Curated wide panoramic state banners (skyline where iconic, natural landscape
// otherwise), hosted in production storage. All 50 states covered; any state not
// in the set returns null (graceful tier-gradient fallback in SectionBanner.jsx).
// Attribution (all Wikimedia Commons) - title | author | license:
// [2026-07-05 refresh: 15 banners updated per operator review. 10 new sources
//  (CO/HI/ID/LA/NC/ND/NH/NV/OH/WV) + 5 same-photo brightness lifts
//  (CT/IL/KY/VA/WA, marked [brightened]). Storage serves Cache-Control:no-cache,
//  so overwriting states/<ABBR>.jpg refreshes for all visitors on next load.]
//   AK - Mt. Hayes and the eastern Alaska Range | Paxson Woelber | CC BY 2.0
//   AL - Birmingham, Alabama (2023) | WeaponizingArchitecture | CC BY-SA 4.0
//   AR - Little Rock pano | Daniel Schwen | CC BY-SA 4.0
//   AZ - Downtown Phoenix (skyline + mountains) | DPPed | CC BY-SA 3.0
//   CA - Golden Gate Bridge and San Francisco | Brocken Inaglory | CC BY-SA 4.0
//        [2026-09-09: RE-CROPPED from the same photograph after the shipped frame was measured
//         FAILING the 6:1 desktop band. The old crop was near full-width of the 10000x3245
//         source, which is 3.082:1 — narrower than 3.148:1 — so it had ~68px of vertical slack
//         and the bridge sat at 15% height. The desktop window keeps rows 128-411 of 540
//         (23.75%-76.25%), so the Golden Gate towers, Marin headlands and the bay were ALL
//         above it: desktop visitors saw an anonymous field of rooftops, on an asset whose own
//         credit names the bridge as the subject. This is the Bend failure mode, and it was
//         never a regression from the 2026-07-27 crop fix — the old 43.7% window cut it too.
//         🔴 A wider crop cannot fix it. Moving the bridge into the band requires cropping
//         NARROWER, which is only lossless because the source is 10000px wide.
//         New frame: x 0-5900, y 0-1874 of the original, downscaled 3.47x to 1700x540.
//         Bridge lands at 32% height — inside the band in BOTH boxes, verified by rendering
//         rows 128-411 and rows 8-531 side by side against the live baseline.
//         🟢 It also excludes downtown, which REDUCES the §8.1 adjacency risk: san francisco is
//         a live CURATED_LOCAL key and its banner is the downtown skyline from the same hilltop
//         (measured NOT byte-identical to the state banner, mean abs difference 78/255, so this
//         was never Miami's identical-file case — but one city on one page twice is still one
//         city twice). Rejected: a tight Golden Gate portrait (fog dominates, reads as a bridge
//         photo not a state) and a 7000px-wide frame (bridge shrinks to haze at 216px tall).
//         🔴 SERVED FROM states/CA-v2.jpg VIA STATE_PANORAMA_FILES, not states/CA.jpg. The old
//         object is deliberately left in place, untouched and still serving its old bytes.]
//   CO - Denver skyline with Rocky Mountains (clear daytime) | Quintin Soloviev | CC BY 4.0
//   CT - Hartford Skyline from Great River Park | KyleConstable | CC BY-SA 4.0 [brightened]
//   DE - Wilmington Delaware skyline | Tim Kiser | CC BY-SA 2.5
//   FL - Aerial view of an island in Rookery Bay | RW at RookeryBay | CC BY-SA 4.0
//        (was "Miami Late Afternoon Skyline" | Euthman | CC BY 4.0 until 2026-08-30 —
//         that photograph is now cities/miami.jpg, where it belongs)
//   Florida city + county banners, FL-7, operator-certified 2026-08-30:
//     miami         - Miami Late Afternoon Skyline | Euthman | CC BY 4.0
//     tallahassee   - Old Florida State Capitol, east view | Daniel Vorndran (DXR) | CC BY-SA 4.0
//     bradenton     - De Soto National Memorial entrance | Ebyabe | CC BY-SA 3.0
//     palm-beach-fl - Whitehall, the Flagler Museum | Ebyabe | CC BY-SA 3.0 [leveled] (-1.0 deg)
//   GA - Providence Canyon, Stewart County | anonymouse1 | CC BY-SA 3.0
//        🔴 SERVED FROM states/GA-v2.jpg VIA STATE_PANORAMA_FILES, not states/GA.jpg.
//        (was "Midtown Atlanta skyline" | Marc Merlin | CC BY-SA 4.0 until 2026-10-17 —
//         Georgia's banner was a photograph of Atlanta, so the state and its largest city
//         had one subject between them. Read in the band, Atlanta survives whole, which
//         makes this the MICHIGAN case and not the Charlotte one. That photograph is now
//         cities/atlanta.jpg, byte-identical, where it belongs — credited at its registry
//         entry, the way Columbus, Macon and Milledgeville are. ⚠ Do NOT also list it here:
//         two credit lines under one key leave one of them unmatched, and
//         gen-banners-json.mjs reports that.)
//   HI - Waikiki view from Diamond Head | Cristo Vlahos | CC BY-SA 3.0
//   IA - Morning Skyline, Des Moines, Iowa | Tony Webster | CC BY 2.0
//   ID - Downtown Boise from Camel's Back Park | Tamanoeconomico | CC BY-SA 4.0
//   IL - Chicago from North Avenue Beach | King of Hearts | CC BY-SA 3.0 [brightened]
//   IN - Indiana Dunes National Park, the beach at Michigan City | Diego Delso | CC BY-SA 3.0
//        (was "Downtown Indianapolis skyline" | Momoneymoproblemz | CC BY-SA 4.0 until
//         2026-09-30 — Indiana's banner was a photograph of Indianapolis, so the state and
//         its largest city had one subject between them. This is the MICHIGAN case, not the
//         Charlotte one, and the difference was measured rather than assumed: states/NC.jpg
//         cuts Charlotte's tower crowns off in the band and so does not really show the
//         city, but Indiana's band showed Indianapolis whole. Operator chose the Austin move
//         on 2026-09-29 — the skyline came DOWN a tier to cities/indianapolis.jpg — which
//         left the state tier owing a subject until this one landed.
//         The replacement stands for the whole state: Indiana Dunes, the state's only
//         national park, on the Lake Michigan shore.
//         ⚠ DISCLOSED AND ACCEPTED: the frame carries two walkers, seen from behind, who
//         measure 23px and 27px on the 540-row asset — ABOVE the 10-20px Travis County
//         band. No face is visible. All four other frames from the same shoot were
//         certified as people-free alternatives and every one is worse: open water with no
//         land form, a Mount Baldy view crossed by two transmission pylon lines and a water
//         tower, a boardwalk with an interpretive sign, and one portrait-format file.
//         🔴 The old photograph is off-spec at 1700x409 (4.156:1) and renders 69.2% of
//         itself on desktop, not 52.4%. It was a full-width downscale of a 5707x1372
//         panorama with no crop at all. The new asset is at the 1700x540 spec.)
//   KS - Wichita, Kansas skyline | Quintin Soloviev | CC BY 4.0
//   KY - Panorama de Louisville | Anindya Chakraborty | CC BY-SA 3.0 [brightened]
//   LA - New Orleans CBD from across the Mississippi | Michael Maples (USACE) | Public domain
//   MA - Boston skyline from Longfellow Bridge | King of Hearts | CC BY-SA 4.0
//   MD - Baltimore, Maryland skyline | Quintin Soloviev | CC BY 4.0
//   ME - Great Falls / Androscoggin River at Festival Plaza Park, Auburn | Kristen Wheatley | CC BY 2.0
//        [2026-07-06: replaced the Portland skyline per operator; that skyline moved to the Portland CITY banner (cities/portland-me.jpg)]
//   MI - Pictured Rocks National Lakeshore | Victoria Stauffenberg | Public domain
//        (was "Detroit Skyline from Windsor" | TheWxResearcher | CC0 until 2026-09-28 —
//         Michigan's banner was a photograph of Detroit, so the state and its largest city
//         had one subject between them. Detroit now carries its own banner and the state
//         gets a subject that stands for the whole of it: the Pictured Rocks cliffs on the
//         Lake Superior shore, the first National Lakeshore designated in the United States.
//         🔴 The old photograph did NOT move down a tier, unlike FL/Miami and WA/Seattle.
//         states/MI.jpg is 1700x422, 4.03:1, NOT the 1700x540 spec, so it renders 67.1% of
//         itself on desktop rather than 52.4%. Re-cut to 3.148:1 it must lose 22% of its
//         width and the building bases fall below the band. A different frame measured
//         better; see the Michigan block in CURATED_LOCAL.)
//   MN - Minneapolis Skyline from Stone Arch Bridge | w_lemay | CC BY-SA 2.0
//   MO - Ha Ha Tonka, Golden Trail (Ozarks) | Heath Cajandig | CC BY 2.0
//        (File:Ha Ha Tonka - Golden Trail (15619898825).jpg), vertical_anchor 0.60.
//        ⚠ SERVED FROM states/MO-v2.jpg, NOT states/MO.jpg -- see STATE_PANORAMA_FILES.
//        states/MO.jpg still holds the PREVIOUS Missouri banner and still serves it:
//        STL Skyline (Gateway Arch) | Buphoff | CC BY-SA 3.0. That object was left in
//        place on purpose so nothing downstream re-credits itself silently; the same
//        photograph is now the CITY banner at cities/st-louis.jpg. Anything still
//        reading the plain states/MO.jpg path is getting Buphoff's Arch under
//        Buphoff's name, which is correct, just no longer what this app shows.
//   MS - Jackson MS Downtown Panorama | chmeredith | CC BY 2.0
//   MT - Glacier National Park, Montana | TerryDOtt | CC BY 2.0
//   NC - Charlotte uptown skyline (daytime) | Bruce Emmerling | CC BY-SA 4.0
//   ND - Painted Canyon overlook, Theodore Roosevelt NP | Acroterion | CC BY-SA 4.0
//   NE - Omaha skyline from Lincoln Monument | SounderBruce | CC BY-SA 4.0
//   NH - Mount Washington (summer) | YubYub41 | CC BY-SA 3.0
//   NJ - Newport, Jersey City panorama | King of Hearts | CC BY-SA 4.0
//   NM - Albuquerque & Sandia Mountains | Daniel Schwen | CC BY-SA 4.0
//   NV - Las Vegas Strip, Bellagio to Paris (daytime) | Paul Harrison | CC BY-SA 4.0
//   NY - Midtown Manhattan from Weehawken | King of Hearts | CC BY-SA 4.0
//   OH - Cincinnati skyline from Devou Park | Ynsalh | CC BY-SA 4.0
//   OK - Oklahoma City Skyline from Bricktown | Soonerfever | Public domain
//   OR - Mount Hood over the forest (Mirror Lake), majestic Mt. Hood | Oregon's Mt. Hood Territory | Public Domain
//        [2026-07-06: replaced the prior Portland-from-Pittock-Mansion skyline per operator -- state banner is now the mountain, Portland CITY banner is the Japanese Garden]
//   PA - Pittsburgh skyline panorama | Cbaile19 | CC0
//   RI - Providence, RI skyline | boliyou | CC BY-SA 2.0
//        [2026-07-29: author corrected — this line recorded the Commons FILENAME
//         where the author belongs. Beware the comma: "Providence, RI skyline.jpg"
//         (boliyou, CC BY-SA 2.0, river level, summer) is ours;
//         "Providence RI skyline.jpg" (Quintin Soloviev, CC BY 4.0, aerial, winter)
//         is a different photo -- and Soloviev shot our CO/KS/MD banners, so the
//         wrong answer looks like the obvious one. Confirmed by matching states/RI.jpg
//         against both: mean abs diff/channel 6.63 vs boliyou, 45.38 vs Soloviev.]
//   SC - Arthur Ravenel Bridge (from water) | bbatsell | CC BY-SA 2.5
//   SD - Mount Rushmore National Memorial | Nick Amoscato | CC BY 2.0
//   TN - Nashville panorama | Kaldari | Public domain
//   TX - Chisos Mountains, Big Bend National Park | Tlshands | CC BY-SA 3.0
//        [2026-08-18: replaced the prior Austin, Texas Skyline 2018 (Sk5893, CC BY-SA 4.0) per
//         operator — the state banner was a photograph of Austin, so Texas and its capital
//         shared one subject. That skyline moved DOWN to cities/austin.jpg byte-for-byte
//         (see the Austin block in CURATED_LOCAL), the same resolution WA used for Seattle,
//         ME for Portland and OR for Mount Hood. Anchor n/a: the 16618x3456 source is wider
//         than 3.148:1, so the crop is horizontal and centred. Chosen from an artifact
//         rendering all eight candidates at BOTH shipped ratios; the deciding test was the
//         6:1 desktop band, where Guadalupe empties into pale sky exactly where the title and
//         stat row sit, and both Enchanted Rock frames read as undifferentiated granite.
//         Palo Duro was the runner-up and was passed over on subject collision, not quality:
//         ND already carries Painted Canyon at Theodore Roosevelt NP, the same visual family
//         of layered eroded badlands.
//         🔴 SERVED FROM states/TX-v2.jpg VIA STATE_PANORAMA_FILES, not states/TX.jpg — the
//         in-place overwrite was measured serving stale bytes on the plain URL. See the map.]
//   UT - SLC Skyline 2024 | Invictus323 | CC BY 4.0
//   VA - Richmond Skyline from East Grace Street | Don.s.okeefe | CC BY-SA 3.0 [brightened]
//   VT - Vermont fall foliage panorama | chensiyuan | CC BY-SA 4.0
//   WA - Hurricane Ridge, Olympic National Park | Iamsridhar | CC BY-SA 3.0
//        [2026-08-14: replaced the prior Kerry Park Seattle skyline per operator — the state
//         banner was a photograph of Seattle, so Washington and its largest city shared one
//         subject. That Kerry Park frame moved DOWN to cities/seattle.jpg byte-for-byte
//         (see the Washington block in CURATED_LOCAL), mirroring what ME did with Portland
//         and OR with Mount Hood. Anchor 0.68 from a 9195x2326 source; verified in the 6:1
//         desktop band, where all three Mount Rainier alternatives failed — Reflection Lake
//         cannot hold both the peak and its reflection at 6:1, and Rainier-filling-the-frame
//         clips the summit with no ground beneath it.]
//   WI - Milwaukee panorama (west, day) | Dori | CC BY-SA 3.0 US
//   WV - New River Gorge Bridge from overlook | Gabor Eszes (UED77) | CC BY-SA 3.0
//   WY - Teton Range Panorama Spring | GrandTetonNPS | Public domain
const STATE_PANORAMA_BASE =
  'https://kxsdzaojfaibhuzmclfq.storage.supabase.co/storage/v1/object/public/politician_photos/states/';
const STATE_PANORAMAS = new Set([
  'AK', 'AL', 'AR', 'AZ', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'IA', 'ID', 'IL', 'IN',
  'KS', 'KY', 'LA', 'MA', 'MD', 'ME', 'MI', 'MN', 'MO', 'MS', 'MT', 'NC', 'ND', 'NE', 'NH',
  'NJ', 'NM', 'NV', 'NY', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VA',
  'VT', 'WA', 'WI', 'WV', 'WY',
]);

/**
 * States whose panorama file is VERSIONED instead of the default `<ABBREV>.jpg`.
 *
 * 🔴 WHY THIS MAP HAS TO EXIST. Replacing a state banner means overwriting the same object
 * path, and overwriting in place does NOT reliably invalidate the Supabase CDN. Measured on
 * 2026-08-18 while swapping Texas: seconds after the upload, the sha256 of
 * `states/TX.jpg` fetched WITHOUT a cache-buster was still the OLD Austin skyline, while the
 * same URL with `?v=` returned the new Chisos frame. SectionBanner requests the plain URL, so
 * users would have kept seeing the old picture for an unknown period.
 *
 * The rest of the file already versions filenames for exactly this reason — `FEDERAL_IMAGE`
 * is `us-capitol-banner-v2.jpg` and Bend is `bend-v2.jpg` — but the state path had no way to
 * express it, because the URL was built as `${abbrev}.jpg`. This map is that way.
 *
 * ⚠ Washington was swapped on 2026-08-14 by overwriting `states/WA.jpg`, and it serves the
 * new Hurricane Ridge frame today. That is not evidence overwriting works — only that the
 * cache eventually expires. Any future state replacement should get a versioned entry here
 * rather than repeat the overwrite and hope.
 */
/**
 * Optional per-state DESKTOP crop target (`object-position`), same mechanism as a
 * city entry's `focus`. See SectionBanner.jsx's BANNER_FOCUS_DEFAULT.
 *
 * 🟢 THIS IS THE CHEAP FIX FOR A STATE PANORAMA THAT LOSES ITS SUBJECT AT 6:1.
 * states/CA.jpg needed a re-crop and a -v2 upload because the Golden Gate sat above
 * the centre band; states/NC.jpg still cuts the Charlotte tower crowns off. Both are
 * now solvable WITHOUT re-uploading anything — point the band at the subject instead.
 * Left empty on purpose: retargeting a live state banner changes what millions of
 * addresses see, so each one wants its own before/after review, not a bulk sweep.
 */
const STATE_PANORAMA_FOCUS = {};

const STATE_PANORAMA_FILES = {
  TX: 'TX-v2.jpg',
  // FL versioned 2026-08-30. Florida's banner WAS a Miami downtown skyline — which is
  // also what Miami's own city banner had to be, and the adjacency rule forbids a city
  // repeating its state's composition. Rather than work around that, the skyline moved
  // DOWN a tier: it is now cities/miami.jpg, and the state gets a frame that stands for
  // the whole state — an aerial of the barrier spit and mangrove channels at Rookery Bay,
  // in the Ten Thousand Islands.
  //
  // 🔴 Versioned, NOT overwritten, for the reason this map exists: overwriting states/FL.jpg
  // would not reliably purge the CDN, and every Florida address reads this one.
  FL: 'FL-v2.jpg',
  // CA versioned 2026-09-09. Not an adjacency swap like FL — the photograph is unchanged.
  // The shipped frame simply lost its own subject at 6:1: the Golden Gate towers, Marin and
  // the bay all sat above the desktop window (rows 128-411 of 540), leaving rooftops. The
  // re-crop moves the bridge to 32% height. See the CA note in the credit block above.
  //
  // 🔴 Versioned, NOT overwritten, for the reason this map exists. states/CA.jpg is still in
  // the bucket serving its old bytes and must stay there — every California address reads
  // this one, and an overwrite would not reliably purge.
  CA: 'CA-v2.jpg',
  // MI versioned 2026-09-28. The FL case exactly: Michigan's banner WAS the Detroit
  // skyline from Windsor, which is also the subject Detroit's own banner had to take, and
  // the adjacency rule forbids a city repeating its state's composition. Measured first
  // rather than assumed -- states/NC.jpg cuts Charlotte's tower crowns off in the band and
  // so does NOT collide, but states/MI.jpg keeps the whole downtown front and does.
  //
  // 🔴 Versioned, NOT overwritten, for the reason this map exists: overwriting states/MI.jpg
  // would not reliably purge the CDN, and every Michigan address reads this one. The old
  // object stays in the bucket serving its old bytes.
  MI: 'MI-v2.jpg',
  // IN versioned 2026-09-30. The MI case exactly, one step behind it: Indiana's banner WAS a
  // photograph of Indianapolis, and Indianapolis needed that subject for its own city banner.
  // Operator took the AUSTIN move on 2026-09-29 — the skyline went DOWN a tier to
  // cities/indianapolis.jpg — which left the state tier showing the same city as the city tier
  // until this landed. The state now takes Indiana Dunes, the only national park in Indiana.
  //
  // 🔴 Versioned, NOT overwritten, for the reason this map exists: overwriting states/IN.jpg
  // would not reliably purge the CDN, and every Indiana address reads this one. The old object
  // stays in the bucket serving its old bytes — and those bytes are off-spec at 1700x409, which
  // is a second reason not to leave anything pointing at them.
  IN: 'IN-v2.jpg',
  // GA versioned 2026-10-17. The MI/IN case a third time: Georgia's banner WAS the Midtown
  // Atlanta skyline, and Atlanta needed that subject for its own city banner. Measured, not
  // assumed -- the band keeps the towers, the treeline and the whole downtown front, so this
  // is Michigan and not Charlotte. The skyline went DOWN a tier to cities/atlanta.jpg as a
  // byte copy (states/GA.jpg was already on spec at 1700x540), and the state takes Providence
  // Canyon in Stewart County, the state's own "Little Grand Canyon".
  //
  // Chosen from five certified candidates, and the four refusals are worth keeping because
  // the reason transfers:
  //   Cloudland Canyon  - band luminance 56.5, flagged [dark]; the right third falls to
  //                       near-black. It had the BEST source ratio of the five (3.39:1) and
  //                       still failed -- ratio is not the test.
  //   Tallulah Gorge    - the band is the concrete dam and its piers, not the gorge, and the
  //                       source has almost no vertical slack, so no anchor reframes it.
  //   Sapelo Island     - channel spread 7.0 against 24-61 for the rest. Grey water, grey mud,
  //                       grey birds: a colour photograph of a colourless scene. This is the
  //                       Milledgeville greyscale defect again, and no licence or aspect
  //                       check catches it.
  //   Chesser Prairie   - not refused, held as the alternate. Brightest band (134.2) and the
  //     (Okefenokee)      highest spread (61.2), marked down only on adjacency: water under a
  //                       low treeline is compositionally close to the Columbus mill row.
  // Providence Canyon carries no architecture at all, which is what separates it from every
  // Georgia city banner -- Columbus, Macon and Milledgeville are all BUILT subjects.
  //
  // 🔴 Versioned, NOT overwritten, for the reason this map exists: overwriting states/GA.jpg
  // would not reliably purge the CDN, and every Georgia address reads this one. The old object
  // stays in the bucket serving its old bytes -- which is also exactly what cities/atlanta.jpg
  // now serves, so those bytes must not change.
  GA: 'GA-v2.jpg',

  // Missouri (operator-certified 2026-09-29). THE AUSTIN/TEXAS SWAP, run a second time:
  // states/MO.jpg WAS the St. Louis skyline with the Gateway Arch, the city took that
  // photograph for cities/st-louis.jpg, and the state moved to a landscape -- Ha Ha Tonka,
  // Golden Trail, in the Ozarks. Operator's call: "I like the arches for St. Louis and
  // think we should find something else for the State of Missouri."
  //
  // 🔴🔴 VERSIONED, NOT OVERWRITTEN, AND THIS IS THE WHOLE REASON THE MAP EXISTS. When the
  // Austin swap overwrote states/TX.jpg in place on 2026-08-18 the bytes DID propagate --
  // that was the problem, not staleness. Every consumer reading the plain path silently
  // switched from the Austin skyline to the Chisos Mountains with no deploy and no signal,
  // and Treasury Tracker published the new photograph under the OLD photographer's name for
  // three weeks. A stale image is visible; a stale CREDIT under a fresh image is not, and no
  // test, typecheck or 404 can see it because the swap changes no URL. states/MO.jpg is
  // therefore left in the bucket UNTOUCHED, serving Buphoff's Arch under Buphoff's name --
  // verified byte-identical after this change (sha256 6e2a48c6b3050481).
  MO: 'MO-v2.jpg',
};

/**
 * Get building images for each tier.
 * @param {string} representingCity - City name from politician data
 * @param {string} stateAbbrev - Two-letter state abbreviation (e.g., "IN", "CA")
 * @param {string} [countyGeoId] - 5-digit county GEOID from the address response
 *   (`county.geoid`). Optional: callers that omit it get city-only resolution, which
 *   is the pre-FL-7 behaviour.
 * @returns {{ Local: string, State: string, Federal: string }}
 */
export function getBuildingImages(representingCity, stateAbbrev, countyGeoId) {
  const abbrev = (stateAbbrev || '').toUpperCase();
  // 🔴 BROWSE HANDS US "Evansville, IN"; ADDRESS HANDS US "Evansville"; match:'exact' COMPARES
  // THE WHOLE STRING. browseAreaRoute() builds browse_label as the clean place name plus ", ST"
  // and strips only the " · {area_type}" display suffix, so EVERY exact-match key — 39 of them,
  // Atlanta, Philadelphia, Miami, Nashville, St. Louis, Anchorage, Indianapolis, Gary,
  // Fort Wayne — lost its banner the moment a reader BROWSED to a city instead of searching an
  // address. Measured 2026-12-03:
  //
  //   address "Indianapolis"      -> cities/indianapolis.jpg
  //   browse  "Indianapolis, IN"  -> counties/marion-county-in.jpg   the county, not the city
  //
  // A loose key hid it — a substring test ignores the suffix — which is why Bloomington worked
  // and Gary did not, and why the pattern read as random.
  //
  // ⚠ STRIPPED HERE, NOT IN browse_label, which is the heading a voter reads on the results
  // page. Changing that would rewrite page copy to fix a picture.
  //
  // ⚠ ONLY THE CALLER'S OWN STATE IS REMOVED, never any two letters. An absent or unknown
  // abbrev strips nothing at all, so a caller that passes no state behaves exactly as before.
  const rawCity = (representingCity || '').toLowerCase();
  const city = abbrev
    ? rawCity.replace(new RegExp(',' + '\\s*' + abbrev.toLowerCase() + '$'), '').trim()
    : rawCity;

  // Local: check curated cities, scoped by state to avoid same-named-city
  // collisions across states (WR-03 FIX, 181-REVIEW — e.g. Sherwood, OR vs.
  // Sherwood, AR; Glendale, CA vs. Glendale, AZ). A missing/unknown caller
  // state is treated as match-allowed so existing callers that don't pass
  // stateAbbrev keep working unchanged.
  let localImage = null;
  // Optional per-banner `object-position` for the DESKTOP 6:1 band. See
  // SectionBanner.jsx's BANNER_FOCUS_DEFAULT for why this exists: without it the
  // asset's composition and desktop's crop are the same decision, and a subject
  // that frames well as a whole picture can still be cut in half on desktop.
  let localFocus = null;
  // Match the LONGEST key first so a more specific city name wins over one that
  // is a substring of it (e.g. "south portland" must beat "portland"). Otherwise
  // resolution order follows key length descending; ties keep insertion order.
  const curatedEntries = Object.entries(CURATED_LOCAL).sort(
    (a, b) => b[0].length - a[0].length
  );
  for (const [key, entry] of curatedEntries) {
    // An entry is either a single {state, src} or an ARRAY of state-scoped
    // variants for a city name that recurs across states (e.g. Fairview OR vs
    // Fairview TX). Pick the variant whose state matches the caller's; a
    // missing/unknown caller state or entry state is treated as match-allowed.
    //
    // 🔴 THE KEY TEST IS PER-VARIANT, because match:'exact' lives on the variant.
    // Entries without the flag keep the historical substring behaviour exactly.
    const variants = Array.isArray(entry) ? entry : [entry];
    const hit = variants.find((v) => {
      if (abbrev && v.state && v.state !== abbrev) return false;
      return v.match === 'exact' ? city === key : city.includes(key);
    });
    if (hit) {
      localImage = hit.src;
      localFocus = hit.focus || null;
      break;
    }
  }

  // County tier: only when no city key matched. A city banner always wins — a Miami
  // address gets Miami, not Miami-Dade. Counties with a seated city half have no entry.
  if (!localImage && countyGeoId) {
    const countyEntry = CURATED_COUNTY[String(countyGeoId)];
    if (countyEntry && (!abbrev || !countyEntry.state || countyEntry.state === abbrev)) {
      localImage = countyEntry.src;
      localFocus = countyEntry.focus || null;
    }
  }

  // State: curated panoramic banner if available; else null (graceful gradient fallback)
  let stateImage = null;
  if (STATE_PANORAMAS.has(abbrev)) {
    stateImage = `${STATE_PANORAMA_BASE}${STATE_PANORAMA_FILES[abbrev] || `${abbrev}.jpg`}`;
  }

  return {
    Local: localImage,
    State: stateImage,
    Federal: FEDERAL_IMAGE,
    // ADDITIVE, NEVER A SHAPE CHANGE. Other apps consume this registry as an API
    // (ESSENTIALS-TEAM-NOTE-registry-as-an-api), so the three tier keys keep their
    // exact meaning and type. `focus` is a sibling map of optional CSS
    // object-position strings; a consumer that ignores it behaves as before, and a
    // tier with no focus is null, which SectionBanner reads as the historical centre.
    focus: {
      Local: localFocus,
      State: STATE_PANORAMA_FOCUS[abbrev] || null,
      Federal: null,
    },
  };
}

/**
 * Parse a two-letter state abbreviation from an address string.
 * Matches "ST 84057" (abbreviation before ZIP) or "South Dakota, USA" (state name suffix).
 * @param {string} address
 * @returns {string|null} Two-letter abbreviation or null
 */
// Valid 2-letter codes (50 states + DC) — used to validate abbreviation matches
// so we don't pick up street/unit abbreviations that happen to precede digits.
const VALID_STATE_ABBREVS = new Set([...Object.keys(STATE_CAPITOLS), 'DC']);

/**
 * Parse the city name from an address string. The city is the comma-separated
 * segment immediately before the state token (2-letter abbreviation, optionally
 * followed by a ZIP and/or "USA"). Used as a fallback for tier-banner labels and
 * curated-image lookup when politician data has no `representing_city`.
 *
 * "100 W Kirkwood Ave, Bloomington, IN, 47404"      → "Bloomington"
 * "100 W Kirkwood Ave, Bloomington, IN 47404, USA"  → "Bloomington"
 * "Los Angeles, CA"                                 → "Los Angeles"
 * @param {string} address
 * @returns {string|null}
 */
export function parseCityFromAddress(address) {
  const addr = (address || '').trim();
  if (!addr) return null;

  const parts = addr.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;

  for (let i = 1; i < parts.length; i++) {
    const abbrev = parts[i].match(/^([A-Za-z]{2})\b/);
    if (abbrev && VALID_STATE_ABBREVS.has(abbrev[1].toUpperCase())) {
      const city = parts[i - 1];
      // Guard against returning a street-number segment (cities don't start with a digit).
      if (city && !/^\d/.test(city)) return city;
      return null;
    }
  }

  // "City, Full State Name, USA" form.
  const suffixMatch = addr.match(/(?:^|,)\s*([^,]+?)\s*,\s*([^,]+?)\s*,\s*USA\s*$/i);
  if (suffixMatch && STATE_NAME_TO_ABBREV[suffixMatch[2].toLowerCase().trim()]) {
    return suffixMatch[1].trim();
  }

  return null;
}

export function parseStateFromAddress(address) {
  const addr = (address || '').trim();

  // Pattern 1: two-letter abbreviation before a ZIP, with a comma OR space
  // separator. Handles "Orem, UT 84057", the Census-normalized "Denver, CO,
  // 80202", and Google's "…, CO 80202, USA".
  const zipMatch = addr.match(/\b([A-Z]{2})\b,?\s+\d{5}(?:-\d{4})?\b/);
  if (zipMatch && VALID_STATE_ABBREVS.has(zipMatch[1])) return zipMatch[1];

  // Pattern 2: trailing two-letter abbreviation with no ZIP (e.g. "Denver, CO"
  // or "Denver, CO, USA").
  const trailMatch = addr.match(/,\s*([A-Za-z]{2})\s*(?:,\s*USA)?\s*$/i);
  if (trailMatch && VALID_STATE_ABBREVS.has(trailMatch[1].toUpperCase())) {
    return trailMatch[1].toUpperCase();
  }

  // Pattern 3: full state name before ", USA" at the end
  // Handles both "South Dakota, USA" and "Pierre, South Dakota, USA"
  const suffixMatch = addr.match(/(?:^|,)\s*([^,]+?)\s*,\s*USA\s*$/i);
  if (suffixMatch) {
    const abbrev = STATE_NAME_TO_ABBREV[suffixMatch[1].toLowerCase().trim()];
    if (abbrev) return abbrev;
  }

  return null;
}

/**
 * Derive the "representing city" label for the Local-tier banner (SBAN-03) and
 * curated-image lookup. In browse/coordinate mode the caller's own label/probe is
 * authoritative; in address mode it prefers a local official's `representing_city`,
 * then a chamber_name parse, then the backend's unincorporated-locality probe, then a
 * parse of the typed address string.
 *
 * Only LOCAL/LOCAL_EXEC (actual municipal government) officials may set the banner
 * from `representing_city`. COUNTY and SCHOOL records also carry a `representing_city`
 * — set to their OWN jurisdiction's name (e.g. a SCHOOL record for Alpine School
 * District carries representing_city="Alpine School District"), not a city — so this
 * needs an allowlist of district types, not a denylist. A denylist of just
 * NATIONAL_* / STATE_* (the original guard, meant to stop a stray representing_city on a
 * statewide office from hijacking the banner) missed COUNTY and SCHOOL, which carry the
 * same kind of self-referential value and hijack the banner identically whenever they
 * sort before the real municipal official (reported: an Orem, UT address banner-titled
 * "Alpine School District" because the SCHOOL record for Alpine School District sorted
 * first in the politicians list).
 *
 * @param {object} ctx
 * @param {object|null} [ctx.zipInfo] - ZIP has no single place of record; forces null.
 * @param {'address'|'browse'|'coordinate'|string|null} [ctx.searchMode]
 * @param {string|null} [ctx.browseLabel] - browse-mode area label (`browse_label` param)
 * @param {object|null} [ctx.coordLocality] - locality probe for a raw lat/lng point
 * @param {object|null} [ctx.incorporationInfo] - locality probe for an address-mode point
 * @param {Array<object>} [ctx.list] - politician/official records for the resolved point
 * @param {string} [ctx.addressInput] - the typed/geocoded address string
 * @returns {string|null}
 */
export function resolveRepresentingCity(ctx = {}) {
  const {
    zipInfo = null,
    searchMode = null,
    browseLabel = null,
    coordLocality = null,
    incorporationInfo = null,
    list = [],
    addressInput = '',
  } = ctx;

  // In browse mode the browsed area label is authoritative for the city banner.
  // Deriving the city from politician records can surface a neighboring city
  // when districts overlap (e.g. a Culver City browse showing "Inglewood"
  // because an overlapping district's official has representing_city set).
  // ZIP mode has NO single place of record: a ZIP routinely spans several
  // cities. Deriving one from politician records would let a stray
  // representing_city on an overlapping district's official hijack the banner —
  // the same hijack the browse and coordinate branches guard against. Return
  // null and let the state-level banner lead.
  if (zipInfo) return null;
  if (searchMode === 'browse') {
    if (browseLabel && browseLabel.trim()) return browseLabel.trim();
  }
  // Coordinate-mode guard (T-214-06 / RESEARCH Pitfall 3): a raw lat/lng has no
  // resolved place name — the server never echoes an address (D-05) — so there is
  // no trustworthy label-of-record to derive here. Return null explicitly rather
  // than falling through to the "derive from politician records" branches below,
  // which can surface a neighboring jurisdiction's stray representing_city for a
  // boundary-straddling point (the same hijack the 'browse' branch above guards
  // against).
  if (searchMode === 'coordinate') {
    // LOC-04 (Phase 216-03): an unincorporated coordinate point still has an
    // authoritative backend-derived label ("Unincorporated {County}") even
    // though no address/place name can be derived — check it before falling
    // through to the "no trustworthy label" null below.
    const lbl = unincorporatedLabel(coordLocality);
    if (lbl) return lbl;
    return null;
  }
  const src = Array.isArray(list) ? list : [];
  // Only LOCAL/LOCAL_EXEC (actual municipal government) may set the local city
  // banner from representing_city — see function doc above. A statewide or federal
  // office (NATIONAL_* / STATE_*), a COUNTY office, or a SCHOOL office can all carry
  // a stray/self-referential representing_city — e.g. a U.S. Senator whose office
  // was tagged with a city from an old city-council record — and, because it sorts
  // ahead of or instead of the real local official, would otherwise hijack the
  // banner (a Riverside County address rendering under an "Inglewood" banner via
  // Sen. Padilla's office; an Orem, UT address rendering under "Alpine School
  // District" via the local school board).
  for (const p of src) {
    const dt = p?.district_type || '';
    if (!dt.startsWith('LOCAL')) continue;
    if (p.representing_city) return p.representing_city;
  }
  // Fallback 1: extract city name from local politicians' chamber_name.
  // Handles "Bloomington City Council" and "City of Bloomington".
  for (const p of src) {
    const dt = p?.district_type || '';
    if (dt === 'LOCAL' && p.chamber_name) {
      const beforeCity = p.chamber_name.match(/^(\w[\w\s]+?)\s+City\b/);
      if (beforeCity) return beforeCity[1];
      const cityOf = p.chamber_name.match(/^City of\s+(.+)$/i);
      if (cityOf) return cityOf[1].trim();
    }
  }
  // LOC-04 (Phase 216-03): an unincorporated point is authoritatively backend-flagged
  // — check it BEFORE the postal-city guess below, which would otherwise mislabel an
  // unincorporated parcel with its nearest postal city (e.g. "Tucson").
  const lbl = unincorporatedLabel(incorporationInfo);
  if (lbl) return lbl;
  // Fallback 2: parse the city out of the typed address ("…, Bloomington, IN 47404").
  // Reliable for address searches where politician data lacks representing_city.
  const fromAddress = parseCityFromAddress(addressInput);
  if (fromAddress) return fromAddress;
  return null;
}
