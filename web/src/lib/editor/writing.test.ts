import { describe, expect, it } from "vitest";
import { createDraft, getTemplate, resolveLanguage, templates, validatorFor, type InvitationContent } from "@unfold/templates";
import { exampleTexts } from "./examples";
import { clearableFields, clearTexts, setPrimaryText, writableFields } from "./writing";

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

describe("Cancella testi segnaposto", () => {
  const examples = new Set(exampleTexts(t));

  it("svuota i testi della sezione in tutte le lingue, non quelli della copertina", () => {
    const c = draft(["it", "en"]);
    const i = indexOf(c, "story");
    const fields = clearableFields(c, t.schema, i, examples);
    expect(fields.length).toBeGreaterThan(0);
    const cleared = clearTexts(c, fields.map((f) => f.path));
    expect(clearableFields(cleared, t.schema, i, examples)).toEqual([]);
    expect(JSON.stringify((cleared.sections as unknown[])[i])).not.toContain('"en"');
    // Le foto restano
    expect(((cleared.sections as Record<string, unknown>[])[i].photos as unknown[]).length).toBe(((c.sections as Record<string, unknown>[])[i].photos as unknown[]).length);
    const cover = indexOf(c, "cover");
    expect(clearableFields(c, t.schema, cover, examples).every((f) => f.section === cover)).toBe(true);
  });

  it("il risultato si salva (mancano solo dati per la pubblicazione) e si mostra senza errori", () => {
    for (const tpl of Object.values(templates)) {
      const c = createDraft(tpl, { partner1: "Elena", partner2: "Tommaso", mainDate: "2027-07-10", dayCount: 1, languages: ["it"], tier: "complete" } as never);
      let all = c;
      (c.sections as unknown[]).forEach((_, i) => {
        all = clearTexts(all, clearableFields(all, tpl.schema, i, new Set(exampleTexts(tpl))).map((f) => f.path));
      });
      const { errors } = validatorFor(tpl)(all);
      expect(errors, tpl.id).toEqual([]);
      const html = tpl.renderSections(tpl.createContext(resolveLanguage(all, "it"), tpl.strings.it)).map((x: { markup: string }) => x.markup).join("");
      expect(html, tpl.id).not.toMatch(/undefined|\[object Object\]|NaN/);
    }
  });
});
