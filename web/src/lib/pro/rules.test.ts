import { describe, expect, it } from "vitest";
import { cleanWebsite, initials, weddingState } from "./rules";

describe("stato di un matrimonio", () => {
  const w = { date: "2027-05-29", online: false, sentAt: null, approvedAt: null };
  it("segue bozza, sposi, approvato, online, concluso", () => {
    expect(weddingState(w, "2027-01-01")).toBe("draft");
    expect(weddingState({ ...w, sentAt: "x" }, "2027-01-01")).toBe("review");
    expect(weddingState({ ...w, sentAt: "x", approvedAt: "x" }, "2027-01-01")).toBe("approved");
    expect(weddingState({ ...w, online: true, sentAt: "x", approvedAt: "x" }, "2027-05-29")).toBe("online");
    expect(weddingState({ ...w, online: true }, "2027-05-30")).toBe("done");
  });
});

describe("sito dello studio", () => {
  it("accetta solo https", () => {
    expect(cleanWebsite("atelier.it")).toBe("https://atelier.it/");
    expect(cleanWebsite("http://atelier.it/a")).toBe("https://atelier.it/a");
    expect(cleanWebsite("")).toBe("");
    for (const bad of ["javascript:alert(1)", "ftp://a.it", "https://u:p@a.it", "https://localhost", "ciao mondo"]) expect(cleanWebsite(bad)).toBeNull();
  });
  it("iniziali", () => expect(initials("Atelier del Lago & Eventi")).toBe("AL"));
});
