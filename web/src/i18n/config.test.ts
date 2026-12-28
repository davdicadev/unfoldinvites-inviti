import { describe, expect, it } from "vitest";
import { browserLocale } from "./config";

describe("browserLocale", () => {
  it("italiano se il browser preferisce l'italiano", () => {
    expect(browserLocale("it-IT,it;q=0.9,en;q=0.8")).toBe("it");
    expect(browserLocale("it-CH")).toBe("it");
    expect(browserLocale("en;q=0.5, it;q=0.9")).toBe("it");
  });
  it("inglese per ogni altra lingua", () => {
    expect(browserLocale("en-US,en;q=0.9")).toBe("en");
    expect(browserLocale("de-DE,de;q=0.9,it;q=0.8")).toBe("en");
    expect(browserLocale("fr")).toBe("en");
  });
  it("italiano senza preferenza (motori di ricerca) o con valori strani", () => {
    expect(browserLocale(null)).toBe("it");
    expect(browserLocale("")).toBe("it");
    expect(browserLocale("*")).toBe("it");
    expect(browserLocale("de;q=0")).toBe("it");
  });
});
