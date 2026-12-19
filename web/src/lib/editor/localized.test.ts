import { describe, expect, it } from "vitest";
import { createDraft, getTemplate, type InvitationContent } from "@unfold/templates";
import { localizedFields, setTranslation } from "./localized";

const t = getTemplate("madreperla")!;
const draft = (): InvitationContent =>
  createDraft(t, { partner1: "Elena", partner2: "Tommaso", mainDate: "2027-07-10", dayCount: 2, languages: ["it", "en"], tier: "complete" } as never);

describe("localizedFields", () => {
  it("elenca i testi traducibili con etichette e limiti dallo schema", () => {
    const fields = localizedFields(draft(), t.schema);
    expect(fields.length).toBeGreaterThan(5);
    for (const f of fields) {
      expect(f.path.startsWith("/")).toBe(true);
      expect(f.source.trim()).not.toBe("");
      expect(f.label).toBeTruthy();
    }
    expect(fields.some((f) => f.group === "days")).toBe(true);
    expect(fields.some((f) => f.section !== null)).toBe(true);
  });

  it("salta le sezioni spente", () => {
    const c = draft();
    const all = localizedFields(c, t.schema);
    const i = all.find((f) => f.section !== null && f.section > 0)!.section!;
    const off = { ...c, sections: c.sections.map((s, j) => (j === i ? { ...s, enabled: false } : s)) } as InvitationContent;
    expect(localizedFields(off, t.schema).some((f) => f.section === i)).toBe(false);
  });

  it("setTranslation scrive solo la lingua indicata e si rilegge", () => {
    const c = draft();
    const f = localizedFields(c, t.schema)[0];
    const next = setTranslation(c, f.path, "en", "Hello there");
    const again = localizedFields(next, t.schema).find((x) => x.path === f.path)!;
    expect(again.target).toBe("Hello there");
    expect(again.source).toBe(f.source);
    expect(c).not.toBe(next);
    const cleared = setTranslation(next, f.path, "en", "");
    expect(localizedFields(cleared, t.schema).find((x) => x.path === f.path)!.target).toBe("");
  });
});
