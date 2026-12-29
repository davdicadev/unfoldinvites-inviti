// @vitest-environment node
import { madreperla, type InvitationContent } from "@unfold/templates";
import { describe, expect, it } from "vitest";
import { pageHref, planPublication } from "./build";

const INV = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const ME = "11111111-1111-1111-1111-111111111111";
const PHOTO = "0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e";

function content(): InvitationContent {
  const c = structuredClone(madreperla.demo) as InvitationContent & { sections: Array<Record<string, unknown>> };
  c.music = { ...(c.music as object), src: "library://valzer-sul-lago.mp3" } as InvitationContent["music"];
  const gallery = c.sections.find((s) => Array.isArray((s as { photos?: unknown }).photos)) as { photos: Array<{ src: string }> } | undefined;
  if (gallery) gallery.photos[0].src = `upload://${ME}/${INV}/${PHOTO}.webp`;
  return c;
}

describe("planPublication", () => {
  const plan = planPublication({ template: madreperla, content: content(), invitationId: INV, slug: "giulia-e-marco", version: "v1", assetDir: "v1-abc", expiresAt: "2028-06-12T00:00:00.000Z" });
  const page = (file: string) => plan.pages.find((p) => p.key.endsWith(`/${file}`))!.html;

  it("una pagina per lingua, le varianti per i link personali e la chiusura", () => {
    expect(plan.pages.map((p) => p.key.replace(`i/${INV}/v1/`, ""))).toEqual(["index.html", "index.d1.html", "index.d2.html", "en.html", "en.d1.html", "en.d2.html", "closing.html"]);
  });

  it("nella variante di un nucleo non c'è traccia degli altri giorni", () => {
    const day1 = page("index.d1.html");
    expect(day1).toContain('data-day="d1"');
    expect(day1).toContain('name="day-d1"');
    expect(day1).not.toMatch(/data-day="d2"|name="day-d2"|data-section="ceremony"|"type":"ceremony"/);
    expect(page("index.html")).toContain('data-section="ceremony"');
  });

  it("niente filigrana, noindex, file del template e foto sotto /_u/", () => {
    const html = plan.pages[0].html;
    expect(html).not.toContain("Anteprima · Unfold");
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(html).toContain("/_u/t/madreperla/v1-abc/");
    expect(html).toContain(`/_u/p/${ME}/${INV}/${PHOTO}.webp`);
    expect(html).not.toContain("upload://");
    expect(html).not.toContain("/frame/");
  });

  it("brano della libreria copiato su /_u/m/", () => {
    expect(plan.tracks).toEqual(["valzer-sul-lago.mp3"]);
    expect(plan.pages[0].html).toContain("/_u/m/valzer-sul-lago.mp3");
    expect(plan.pages[0].html).not.toContain("library://");
  });

  it("foto da copiare e puntatore", () => {
    expect(plan.photos).toEqual([`${ME}/${INV}/${PHOTO}.webp`]);
    expect(plan.pointer).toEqual({ invitation: INV, version: "v1", languages: ["it", "en"], days: ["d1", "d2"], expiresAt: "2028-06-12T00:00:00.000Z" });
    const closing = page("closing.html");
    expect(closing).toContain("farewell");
    expect(closing).not.toMatch(/IBAN|upload:\/\//);
  });

  it("selettore della lingua con gli indirizzi pubblici", () => {
    expect(plan.pages[0].html).toContain('href="/giulia-e-marco/en"');
    expect(page("en.html")).toContain('href="/giulia-e-marco"');
    expect(pageHref("a-b", "it", "it")).toBe("/a-b");
  });

  it("RSVP: endpoint del Worker nella pagina e regole per le risposte", () => {
    expect(plan.rsvp).toMatchObject({ enabled: true, days: (madreperla.demo as { days: Array<{ id: string }> }).days.map((d) => d.id), maxCompanions: 4, timeZone: "Europe/Rome" });
    if (!plan.rsvp.enabled) throw new Error();
    expect((Date.parse(plan.rsvp.deleteAfter) - Date.parse(plan.rsvp.lastDay)) / 86_400_000).toBe(90);
    expect(plan.pages[0].html).toContain(`/_r/${INV}`);
    expect(plan.pages[0].html).not.toContain("cf-turnstile");
  });

  it("RSVP semplice con Essential: grande giorno, fino a 10 persone, qualunque cosa dicano i contenuti", () => {
    const c = { ...content(), tier: "essential", rsvp: { maxCompanions: 3, deadline: "2027-05-01" } } as unknown as InvitationContent;
    const essential = planPublication({ template: madreperla, content: c, invitationId: INV, slug: "a-b", version: "v1", assetDir: "x", expiresAt: null, turnstileSiteKey: null });
    const main = (madreperla.demo as { days: Array<{ id: string; main?: boolean }> }).days.find((d) => d.main)!.id;
    expect(essential.rsvp).toMatchObject({ enabled: true, mode: "simple", days: [main], maxCompanions: 9, deadline: "2027-05-01" });
    expect(essential.pages[0].html).toContain('data-counter="people"');
    expect(essential.pages[0].html).not.toContain('name="allergies"');
    expect(plan.rsvp).toMatchObject({ mode: "full" });
  });

  it("RSVP spento: niente indirizzo, e un endpoint salvato nei contenuti non passa mai", () => {
    const base = content() as unknown as { sections: Array<{ type: string }> };
    const c = { ...content(), sections: base.sections.map((s) => (s.type === "rsvp" ? { ...s, enabled: false } : s)), tier: "essential", rsvp: { endpoint: "https://altro.it/ruba", turnstileSiteKey: "finta" } } as unknown as InvitationContent;
    const off = planPublication({ template: madreperla, content: c, invitationId: INV, slug: "a-b", version: "v1", assetDir: "x", expiresAt: null, turnstileSiteKey: "0x4" });
    expect(off.rsvp).toEqual({ enabled: false });
    expect(off.pages[0].html).not.toMatch(/altro\.it|finta|_r\//);
    const on = planPublication({ template: madreperla, content: { ...c, sections: base.sections, tier: "complete" } as unknown as InvitationContent, invitationId: INV, slug: "a-b", version: "v1", assetDir: "x", expiresAt: null, turnstileSiteKey: "0x4" });
    expect(on.pages[0].html).not.toContain("altro.it");
    expect(on.pages[0].html).toContain('data-sitekey="0x4"');
  });
});
