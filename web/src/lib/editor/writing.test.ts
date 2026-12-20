import { describe, expect, it } from "vitest";
import { createDraft, getTemplate, type InvitationContent } from "@unfold/templates";
import { setPrimaryText, writableFields } from "./writing";

const t = getTemplate("madreperla")!;
const draft = (languages: ("it" | "en")[] = ["it"]): InvitationContent =>
  createDraft(t, { partner1: "Elena", partner2: "Tommaso", mainDate: "2027-07-10", dayCount: 1, languages, tier: "complete" } as never);
const indexOf = (c: InvitationContent, type: string) => (c.sections as { type: string }[]).findIndex((s) => s.type === type);

describe("writableFields", () => {
  it("dà i testi della sezione, senza le descrizioni delle foto", () => {
    const c = draft();
    const story = writableFields(c, t.schema, indexOf(c, "story"));
    expect(story.map((f) => f.label)).toEqual(expect.arrayContaining(["Titolo", "Testo"]));
    expect(story.every((f) => f.path.startsWith(`/sections/${indexOf(c, "story")}/`))).toBe(true);
    expect(story.some((f) => f.path.includes("/photos/"))).toBe(false);
  });

  it("la copertina porta con sé busta ed evento", () => {
    const c = draft();
    const paths = writableFields(c, t.schema, indexOf(c, "cover")).map((f) => f.path);
    expect(paths).toEqual(expect.arrayContaining(["/envelope/eyebrow", "/event/calendarTitle"]));
  });

  it("comprende i testi vuoti, salta sezioni spente e indici inesistenti", () => {
    const c = draft();
    const i = indexOf(c, "dresscode");
    const emptied = setPrimaryText(c, `/sections/${i}/text`, "");
    expect(writableFields(emptied, t.schema, i).some((f) => f.path === `/sections/${i}/text` && f.source === "")).toBe(true);
    const off = { ...c, sections: c.sections.map((s, j) => (j === i ? { ...s, enabled: false } : s)) } as InvitationContent;
    expect(writableFields(off, t.schema, i)).toEqual([]);
    expect(writableFields(c, t.schema, 999)).toEqual([]);
  });
});

describe("setPrimaryText", () => {
  it("con una lingua scrive una stringa semplice", () => {
    const c = draft();
    const i = indexOf(c, "dresscode");
    const next = setPrimaryText(c, `/sections/${i}/text`, "Eleganti, ma comodi.");
    expect((next.sections[i] as Record<string, unknown>).text).toBe("Eleganti, ma comodi.");
    expect(next.sections[0]).toBe(c.sections[0]);
  });

  it("con l'inglese cambia solo l'italiano", () => {
    const c = draft(["it", "en"]);
    const i = indexOf(c, "dresscode");
    const withEn = { ...c, sections: c.sections.map((s, j) => (j === i ? { ...s, text: { it: "Vecchio", en: "Old" } } : s)) } as InvitationContent;
    const next = setPrimaryText(withEn, `/sections/${i}/text`, "Nuovo");
    expect((next.sections[i] as Record<string, unknown>).text).toEqual({ it: "Nuovo", en: "Old" });
  });
});
