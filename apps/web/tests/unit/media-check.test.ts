import { describe, expect, it } from "vitest";
import { mediaProblems } from "@/lib/wizard/media-check";

const user = "11111111-1111-4111-8111-111111111111";
const inv = "aaaaaaaa-0000-4000-8000-000000000001";
const own = `${user}/${inv}/`;
const photo = (src: string) => ({ sections: [{ type: "story", photos: [{ src, alt: "x" }] }] });

describe("foto nei contenuti", () => {
  it("accetta gli asset del template e le foto caricate in questo invito", () => {
    expect(mediaProblems(photo("assets/photos/foto-01.svg"), own)).toEqual([]);
    expect(mediaProblems(photo(`upload://${own}bbbbbbbb-0000-4000-8000-000000000009.webp`), own)).toEqual([]);
  });
  it.each([
    "https://esempio.com/pixel.gif",
    "//esempio.com/x.webp",
    "data:image/svg+xml,<svg onload=alert(1)>",
    "javascript:alert(1)",
    "assets/../../.env",
    `upload://22222222-2222-4222-8222-222222222222/${inv}/bbbbbbbb-0000-4000-8000-000000000009.webp`,
    `upload://${own}../altro.webp`,
  ])("rifiuta %s", (src) => {
    expect(mediaProblems(photo(src), own)).toEqual(["/sections/0/photos/0/src"]);
  });
  it("la musica si controlla a parte", () => {
    expect(mediaProblems({ music: { src: "https://127.0.0.1:54321/storage/v1/object/public/music/x.mp3" } }, own)).toEqual([]);
  });
});
