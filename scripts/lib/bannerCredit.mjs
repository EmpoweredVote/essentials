/**
 * Parses the licence end of a registry credit line:
 *
 *     // <key> - <title> | <author> | <licence> [<modification>] (<note>)
 *
 * into the three things it says, each with a field of its own (#300):
 *
 *   license       the complete licence identifier, from a closed vocabulary. A jurisdiction
 *                 port ("CC BY-SA 3.0 US") is a different licence with its own deed, so it is
 *                 a vocabulary entry and never a leftover in the note.
 *   modification  an edit WE made to the licensor's picture beyond cropping and resizing:
 *                 "brightened", "horizon leveled". CC BY and CC BY-SA ask that it be
 *                 indicated, so consumers show it beside the credit.
 *   note          ours: crop geometry, provenance, prose. Safe to ignore.
 */

export const LICENSES = [
  'CC BY-SA 1.0', 'CC BY-SA 2.0', 'CC BY-SA 2.5', 'CC BY-SA 3.0', 'CC BY-SA 4.0',
  'CC BY 1.0', 'CC BY 2.0', 'CC BY 2.5', 'CC BY 3.0', 'CC BY 4.0',
  'CC BY-SA 3.0 US',
  'CC BY-SA 3.0/GFDL', 'CC BY-SA 4.0/GFDL',
  'CC0 / Public Domain', 'CC0', 'Public Domain',
];
// Longest first, so "CC BY-SA 3.0 US" is never read as "CC BY-SA 3.0" plus a note "US".
const BY_LENGTH = [...LICENSES].sort((a, b) => b.length - a.length);

/**
 * @param {string} field everything after the second `|`
 * @returns {{license: string, modification: string|null, note: string|null}|null}
 *   null when the licence is not in the vocabulary
 */
export function parseLicenseField(field) {
  const f = field.trim();
  // Case-insensitive: the registry writes both "Public Domain" and "Public domain".
  // Normalising case is not guessing -- the vocabulary is still closed.
  const lower = f.toLowerCase();
  const license = BY_LENGTH.find((lic) => {
    const l = lic.toLowerCase();
    return lower === l || (lower.startsWith(l) && ' .,['.includes(lower[l.length]));
  });
  if (!license) return null;

  const rest = f.slice(license.length).replace(/^[.,]\s*/, '').trim();
  const mod = rest.match(/^\[([^\]]*)\]\s*/);
  const note = mod ? rest.slice(mod[0].length).trim() : rest;
  return { license, modification: mod?.[1].trim() || null, note: note || null };
}

// Past tense only: "S 400 E level crossing" is a place.
const EDIT = /\b(brightened|darkened|levell?ed|rotated|straightened|retouched|colou?r.corrected)\b/i;

/**
 * The problem with a parsed credit, or null. Each of these once published a wrong or
 * incomplete credit downstream without any error, so the generator fails on them.
 */
export function creditProblem({ title, note }) {
  // "CC BY-SA 3.0 DE" would otherwise publish as plain "CC BY-SA 3.0" with a note "DE".
  if (/^[A-Z]{2,3}\b/.test(note ?? '')) {
    return `"${note}" after the licence looks like part of its name — add the full licence to LICENSES`;
  }
  if ((note ?? '').includes('[')) {
    return `the [modification] must come straight after the licence, before any note: "${note}"`;
  }
  // An edit recorded in prose reaches nobody. "(cropped)" is deliberately not listed: where
  // it appears in a title it is part of the Commons file's own name, and every banner is cropped.
  if (EDIT.test(title) || EDIT.test(note ?? '')) {
    return 'an edit is recorded in the title or note — write it as [modification] straight after the licence';
  }
  return null;
}
