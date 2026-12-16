import { describe, expect, it } from "vitest";
import { looksLikeStreetAddress, publicCity } from "@/lib/cityField";

describe("city field", () => {
  it.each([
    "5500 country valley road", "12 Oak St, Dallas, TX", "12 Oak St. Dallas", "Country Valley Road", "Maple Ave., Boston",
    "Dallas, 44 Elm", "221b Baker Street, London", "Apt 4, Chicago", "PO Box 12, Nashua NH", "P.O. Box 9", "me@example.com",
    "1600 Pennsylvania Avenue NW", "9 Main Street North",
  ])("blocks %s", (v) => {
    expect(looksLikeStreetAddress(v)).toBe(true);
    expect(publicCity(v)).toBeNull();
  });

  it.each([
    "Dedham, MA", "London, England", "St. Louis, MO", "St Paul, MN", "Fort Worth, TX", "Port St. Lucie, FL", "Road Town, BVI",
    "100 Mile House, BC", "Dedham, MA 02026", "London SW1A 1AA", "Court, Switzerland", "Lane Cove, Australia", "Federal Way, WA",
    "Hartford, CT", "New Haven CT", "Santo Domingo DR", "Bury St Edmunds, England", "São Paulo, Brazil", "Washington, DC", "Street, England",
  ])("allows %s", (v) => {
    expect(looksLikeStreetAddress(v)).toBe(false);
    expect(publicCity(v)).toBe(v);
  });

  it("treats blank as nothing to show", () => {
    expect(publicCity("  ")).toBeNull();
    expect(publicCity(null)).toBeNull();
  });
});
