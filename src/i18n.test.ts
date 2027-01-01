import { describe, expect, it } from "vitest";
import { MESSAGES, formatMessage, formatReleaseDate } from "./i18n";

describe("i18n", () => {
  it("keeps identical keys between English and Italian", () => {
    const enKeys = Object.keys(MESSAGES.en).sort();
    const itKeys = Object.keys(MESSAGES.it).sort();
    expect(itKeys).toEqual(enKeys);
  });

  it("interpolates template variables", () => {
    expect(formatMessage("en", "versionsTitle", { name: "Blueprint" })).toBe(
      "Versions of Blueprint",
    );
    expect(formatMessage("it", "autorunDesc", { minutes: 30 })).toContain(
      "30 minuti",
    );
  });

  it("formats ISO release dates for EN and IT", () => {
    expect(formatReleaseDate("2027-01-01", "it")).toContain("2027");
    expect(formatReleaseDate("2027-01-01", "en")).toContain("January");
    expect(formatReleaseDate(null, "en")).toBeNull();
    expect(formatReleaseDate("not-a-date", "it")).toBeNull();
  });

  it("formats current-year copyright", () => {
    expect(formatMessage("it", "aboutCopyright", { year: 2027 })).toBe(
      "Copyright © 2027 KekkoTech Software",
    );
    expect(formatMessage("en", "aboutCopyright", { year: 2027 })).toBe(
      "Copyright © 2027 KekkoTech Software",
    );
  });
});
