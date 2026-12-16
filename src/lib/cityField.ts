/**
 * The optional "City & state/country" answer is shown on the public Wall, and
 * a parent once typed their street address into it. This spots answers that
 * look like an address so they never get stored or shown.
 *
 * Used by the form, the Wall and the submit-letter Netlify Function, so keep
 * it free of imports and "@/" paths.
 */

// A street word ending a part of the answer, after at least one other word:
// "Country Valley Road", "12 Oak St., Dallas". Not "Road Town" or "St. Louis".
// "ct" and "dr" are left out: "New Haven CT", "Santo Domingo DR".
const STREET_WORD =
  /[\p{L}\d]\s+(?:road|rd|street|st|avenue|ave|lane|ln|drive|boulevard|blvd|highway|hwy|parkway|pkwy|terrace|court)\.?(?:\s+(?:n|s|e|w|north|south|east|west))?\s*(?:,|#|\d|$)/iu;
const UNIT_OR_BOX = /\b(?:apt|apartment|suite|unit|flat|p\.?\s?o\.?\s+box)\b/i;
// A house number at the start of the answer or after a comma: "5500 Country...".
const HOUSE_NUMBER = /(?:^|,)\s*\d+[a-z]?\s+\p{L}/iu;
// Real places that start with a number.
const NUMBERED_PLACE = /^\s*(?:100 mile house|29 palms|70 mile house|150 mile house)\b/i;

export function looksLikeStreetAddress(value: string | null | undefined): boolean {
  const s = (value ?? "").trim();
  if (!s || NUMBERED_PLACE.test(s)) return false;
  return HOUSE_NUMBER.test(s) || STREET_WORD.test(s) || UNIT_OR_BOX.test(s) || s.includes("@");
}

/** The city if it's safe to show, otherwise null. */
export const publicCity = (value: string | null | undefined): string | null => {
  const s = (value ?? "").trim();
  return s && !looksLikeStreetAddress(s) ? s : null;
};
