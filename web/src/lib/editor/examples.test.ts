import { getTemplate, type InvitationContent } from "@unfold/templates";
import { expect, test } from "vitest";
import { exampleTexts, sectionsWithExamples } from "./examples";

const t = getTemplate("madreperla")!;
const demo = () => structuredClone(t.demo) as unknown as InvitationContent & { sections: Array<Record<string, unknown> & { type: string }> };

test("i testi d'esempio comprendono sezioni e luoghi, non le foto", () => {
  const all = exampleTexts(t);
  expect(all).toContain("Dove dormire");
  expect(all.some((s) => s.startsWith("assets/"))).toBe(false);
});

test("avvisa solo per i fatti rimasti all'esempio, non per titoli e frasi buone per tutti", () => {
  const c = demo();
  const found = sectionsWithExamples(c, t);
  expect(found).toEqual(expect.arrayContaining(["story", "gallery", "travel", "gifts", "faq", "ceremony"]));
  expect(found).not.toContain("countdown");
  expect(found).not.toContain("rsvp");
  const story = c.sections.find((s) => s.type === "story")!;
  story.text = "Ci siamo visti in biblioteca.";
  story.photos = [];
  expect(sectionsWithExamples(c, t)).not.toContain("story");
  c.sections.find((s) => s.type === "gifts")!.enabled = false;
  expect(sectionsWithExamples(c, t)).not.toContain("gifts");
});
