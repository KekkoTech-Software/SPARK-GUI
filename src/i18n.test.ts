import { describe, expect, it } from "vitest";
import { MESSAGES, formatMessage } from "./i18n";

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
});
