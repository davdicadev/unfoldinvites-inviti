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

  it("una pagina per lingua, la principale come index, più la chiusura", () => {
    expect(plan.pages.map((p) => p.key)).toEqual([`i/${INV}/v1/index.html`, `i/${INV}/v1/en.html`, `i/${INV}/v1/closing.html`]);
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
    expect(plan.pointer).toEqual({ invitation: INV, version: "v1", languages: ["it", "en"], expiresAt: "2028-06-12T00:00:00.000Z" });
    const closing = plan.pages[2].html;
    expect(closing).toContain("farewell");
    expect(closing).not.toMatch(/IBAN|upload:\/\//);
  });

  it("selettore della lingua con gli indirizzi pubblici", () => {
    expect(plan.pages[0].html).toContain('href="/giulia-e-marco/en"');
    expect(plan.pages[1].html).toContain('href="/giulia-e-marco"');
    expect(pageHref("a-b", "it", "it")).toBe("/a-b");
  });

  it("RSVP: endpoint del Worker nella pagina e regole per le risposte", () => {
    expect(plan.rsvp).toMatchObject({ enabled: true, days: (madreperla.demo as { days: Array<{ id: string }> }).days.map((d) => d.id), maxCompanions: 4, timeZone: "Europe/Rome" });
    if (!plan.rsvp.enabled) throw new Error();
    expect((Date.parse(plan.rsvp.deleteAfter) - Date.parse(plan.rsvp.lastDay)) / 86_400_000).toBe(90);
    expect(plan.pages[0].html).toContain(`/_r/${INV}`);
    expect(plan.pages[0].html).not.toContain("cf-turnstile");
  });

  it("RSVP: spento con Essential, e un endpoint salvato nei contenuti non passa mai", () => {
    const c = { ...content(), tier: "essential", rsvp: { endpoint: "https://altro.it/ruba", turnstileSiteKey: "finta" } } as unknown as InvitationContent;
    const off = planPublication({ template: madreperla, content: c, invitationId: INV, slug: "a-b", version: "v1", assetDir: "x", expiresAt: null, turnstileSiteKey: "0x4" });
    expect(off.rsvp).toEqual({ enabled: false });
    expect(off.pages[0].html).not.toMatch(/altro\.it|finta|_r\//);
    const on = planPublication({ template: madreperla, content: { ...c, tier: "complete" } as unknown as InvitationContent, invitationId: INV, slug: "a-b", version: "v1", assetDir: "x", expiresAt: null, turnstileSiteKey: "0x4" });
    expect(on.pages[0].html).not.toContain("altro.it");
    expect(on.pages[0].html).toContain('data-sitekey="0x4"');
  });
});
