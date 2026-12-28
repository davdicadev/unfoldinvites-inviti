import { describe, expect, it } from "vitest";
import { isValidSlug, slugify, suggestSlugs, typingSlug } from "./slug";

describe("slug", () => {
  it("pulisce accenti, spazi e simboli", () => {
    expect(slugify("Niccolò & Zoë")).toBe("niccolo-e-zoe");
    expect(slugify("  Anna   Maria D'Angelo ")).toBe("anna-maria-d-angelo");
    expect(slugify("Jürgen Groß")).toBe("jurgen-gross");
  });

  it("mentre si scrive lascia il trattino finale", () => {
    expect(typingSlug("Giulia ")).toBe("giulia-");
    expect(typingSlug("--giulia--e")).toBe("giulia-e");
    expect(typingSlug("a".repeat(80))).toHaveLength(60);
  });

  it("segue le regole del database", () => {
    expect(isValidSlug("giulia-e-marco")).toBe(true);
    expect(isValidSlug("ab")).toBe(false);
    expect(isValidSlug("giulia--marco")).toBe(false);
    expect(isValidSlug("-giulia")).toBe(false);
    expect(isValidSlug("giulia-")).toBe(false);
    expect(isValidSlug("Giulia")).toBe(false);
    expect(isValidSlug("a".repeat(61))).toBe(false);
  });

  it("propone indirizzi dai nomi e dall'anno", () => {
    expect(suggestSlugs("Giulia", "Marco", "2027-06-12")).toEqual([
      "giulia-e-marco",
      "marco-e-giulia",
      "giuliamarco",
      "giulia-e-marco-2027",
      "marco-e-giulia-2027",
      "sposi-giulia-marco",
      "giulia-e-marco-1206",
      "giulia-e-marco-12-06-2027",
      "giulia-e-marco-2",
      "giulia-e-marco-3",
      "giulia-e-marco-4",
    ]);
    expect(suggestSlugs("Giulia", "", "2027-06-12")).toEqual([]);
    expect(suggestSlugs("Lù", "Bo")).toEqual(["lu-e-bo", "bo-e-lu", "lubo", "sposi-lu-bo", "lu-e-bo-2", "lu-e-bo-3", "lu-e-bo-4"]);
  });
});
