/**
 * Whether the "join the Workshop" box may start ticked.
 *
 * A pre-ticked box isn't valid consent in the UK, Ireland, the EU (GDPR /
 * PECR) or Canada (CASL), so it starts ticked only where the opt-out model
 * applies: the US (CAN-SPAM). We only pre-tick on a positive US signal, the
 * browser's IANA timezone; anything unknown or ambiguous stays unticked.
 *
 * Call this after mount (in an effect or event handler), never during render:
 * pages are prerendered, and the server has no timezone to read.
 */
const US_TIMEZONE =
  /^(America\/(New_York|Detroit|Chicago|Denver|Phoenix|Los_Angeles|Boise|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Menominee|Indianapolis|Louisville|Indiana\/[A-Za-z_]+|Kentucky\/[A-Za-z_]+|North_Dakota\/[A-Za-z_]+)|Pacific\/Honolulu|US\/[A-Za-z-]+)$/;

export function optInPrechecked(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    return US_TIMEZONE.test(tz);
  } catch {
    return false;
  }
}
