import { getTemplate, type TemplateDefinition } from "@unfold/templates";
import { describe, expect, it } from "vitest";
import { buildDraftContent, completeOnlyChoices, draftSchemaErrors, parseStartInput, todayInRome } from "./start";

const NOW = new Date("2026-12-19T10:00:00Z");
const PUBLISHED = ["madreperla", "santorini", "zagara"];
const madreperla = getTemplate("madreperla") as TemplateDefinition;

function form(values: Record<string, string | string[]>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) for (const x of [v].flat()) f.append(k, x);
  return f;
}

const valid = {
  templateId: "madreperla",
  tier: "complete",
  partner1: "  Giulia ",
  partner2: "Marco",
  date: "2027-06-12",
  place: "Bellagio, Lago di Como",
  dayCount: "2",
  languages: ["it", "en"],
};

describe("parseStartInput", () => {
  it("accetta dati completi e ripulisce gli spazi", () => {
    const { input, errors } = parseStartInput(form(valid), PUBLISHED, NOW);
    expect(errors).toEqual({});
    expect(input).toMatchObject({ partner1: "Giulia", dayCount: 2, languages: ["it", "en"], tier: "complete" });
  });

  it("segnala i campi mancanti", () => {
    const { input, errors } = parseStartInput(form({ dayCount: "1" }), PUBLISHED, NOW);
    expect(input).toBeUndefined();
    expect(errors).toMatchObject({ templateId: "required", tier: "required", partner1: "required", partner2: "required", date: "required", place: "required" });
  });

  it("rifiuta un template non pubblicato", () => {
    expect(parseStartInput(form({ ...valid, templateId: "segreto" }), PUBLISHED, NOW).errors.templateId).toBe("required");
  });

  it("controlla la data: vera, non passata, entro 3 anni", () => {
    expect(parseStartInput(form({ ...valid, date: "2027-02-30" }), PUBLISHED, NOW).errors.date).toBe("dateInvalid");
    expect(parseStartInput(form({ ...valid, date: "2026-12-18" }), PUBLISHED, NOW).errors.date).toBe("datePast");
    expect(parseStartInput(form({ ...valid, date: "2026-12-19" }), PUBLISHED, NOW).errors.date).toBeUndefined();
    expect(parseStartInput(form({ ...valid, date: "2030-01-01" }), PUBLISHED, NOW).errors.date).toBe("dateFar");
  });

  it("limita la lunghezza dei nomi (calligrafia) e del luogo", () => {
    expect(parseStartInput(form({ ...valid, partner1: "Mariaelisabetta Anna" }), PUBLISHED, NOW).errors.partner1).toBe("tooLong");
    expect(parseStartInput(form({ ...valid, place: "x".repeat(41) }), PUBLISHED, NOW).errors.place).toBe("tooLong");
  });

  it("Essential: più giorni e inglese richiedono Complete anche se forzati dal browser", () => {
    const { errors } = parseStartInput(form({ ...valid, tier: "essential" }), PUBLISHED, NOW);
    expect(errors).toEqual({ dayCount: "needsComplete", languages: "needsComplete" });
    const ok = parseStartInput(form({ ...valid, tier: "essential", dayCount: "1", languages: ["it"] }), PUBLISHED, NOW);
    expect(ok.errors).toEqual({});
  });

  it("l'italiano resta la lingua principale; lingue sconosciute ignorate", () => {
    const { input } = parseStartInput(form({ ...valid, languages: ["fr", "en"] }), PUBLISHED, NOW);
    expect(input?.languages).toEqual(["it", "en"]);
  });
});

describe("completeOnlyChoices", () => {
  it("elenca le scelte che l'Essential non comprende", () => {
    expect(completeOnlyChoices({ dayCount: 1, languages: ["it"] })).toEqual([]);
    expect(completeOnlyChoices({ dayCount: 3, languages: ["it", "en"] })).toEqual(["days", "languages"]);
  });
});

describe("todayInRome", () => {
  it("usa il fuso italiano", () => {
    expect(todayInRome(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("buildDraftContent", () => {
  const base = parseStartInput(form(valid), PUBLISHED, NOW).input!;

  it("Complete, due giorni, IT/EN: bozza valida per lo schema", () => {
    const c = buildDraftContent(madreperla, base);
    expect(draftSchemaErrors(madreperla, c)).toEqual([]);
    expect(c.tier).toBe("complete");
    expect(c.couple).toMatchObject({ partner1: "Giulia", partner2: "Marco", monogram: "G M" });
    expect(c.days.map((d) => d.date)).toEqual(["2027-06-11", "2027-06-12"]);
    expect(c.days[0].title).toEqual({ it: "Welcome party", en: "Welcome party" });
    expect(c.languages).toEqual(["it", "en"]);
    expect(c.event).toMatchObject({ place: "Bellagio · Lago di Como", city: "Bellagio" });
  });

  it("Essential: un giorno, solo italiano, sezioni Complete spente", () => {
    const c = buildDraftContent(madreperla, { ...base, tier: "essential", dayCount: 1, languages: ["it"] });
    expect(draftSchemaErrors(madreperla, c)).toEqual([]);
    expect(c.tier).toBe("essential");
    expect(c.days).toHaveLength(1);
    const on = c.sections.filter((s) => s.enabled !== false).map((s) => s.type);
    expect(on).toContain("rsvp"); // la risposta semplice parte accesa
    expect(on).not.toContain("gallery");
    expect(on).toContain("cover");
  });

  it("tre giorni: il grande giorno è quello scelto, in mezzo", () => {
    const c = buildDraftContent(madreperla, { ...base, dayCount: 3 });
    expect(c.days.map((d) => [d.date, !!d.main])).toEqual([["2027-06-11", false], ["2027-06-12", true], ["2027-06-13", false]]);
  });

  it("vale per ogni template pubblicato", () => {
    for (const id of PUBLISHED) {
      const t = getTemplate(id) as TemplateDefinition;
      expect(draftSchemaErrors(t, buildDraftContent(t, { ...base, templateId: id }))).toEqual([]);
    }
  });
});
