import { describe, expect, it } from "vitest";
import { mediaProblems, uploadRefs } from "./media-check";

const INV = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const ME = "11111111-1111-1111-1111-111111111111";
const PHOTO = "0e0e0e0e-0e0e-4e0e-8e0e-0e0e0e0e0e0e";
const own = `upload://${ME}/${INV}/${PHOTO}.webp`;

describe("mediaProblems", () => {
  it("accetta asset del template e foto di questo invito", () => {
    expect(mediaProblems({ sections: [{ photos: [{ src: "assets/photos/foto-01.svg" }, { src: own }] }] }, INV)).toEqual([]);
  });
  it("accetta i brani della libreria solo come musica", () => {
    expect(mediaProblems({ music: { src: "library://promessa.mp3" } }, INV)).toEqual([]);
    expect(mediaProblems({ music: { src: "library://../x.mp3" } }, INV)).toEqual(["/music/src"]);
    expect(mediaProblems({ sections: [{ src: "library://promessa.mp3" }] }, INV)).toEqual(["/sections/0/src"]);
  });
  it("rifiuta indirizzi esterni, percorsi strani e foto di altri inviti", () => {
    const content = {
      a: { src: "https://evil.example/x.jpg" },
      b: { src: "assets/../../etc/passwd" },
      c: { src: `upload://${ME}/cccccccc-cccc-cccc-cccc-cccccccccccc/${PHOTO}.webp` },
      d: { src: `upload://${ME}/${INV}/${PHOTO}.jpg` },
      e: { src: "javascript:alert(1)" },
    };
    expect(mediaProblems(content, INV)).toEqual(["/a/src", "/b/src", "/c/src", "/d/src", "/e/src"]);
  });
});

describe("uploadRefs", () => {
  it("elenca le foto caricate, senza asset né doppioni", () => {
    const refs = uploadRefs({ x: [{ src: own }, { src: own }, { src: "assets/a.svg" }] }, INV);
    expect([...refs]).toEqual([`${ME}/${INV}/${PHOTO}.webp`]);
  });
});
