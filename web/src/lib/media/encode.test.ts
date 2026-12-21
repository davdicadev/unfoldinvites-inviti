// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// Nei test i moduli WebAssembly si leggono dal disco (nell'app arrivano già compilati, con ?module).
vi.mock("./wasm", async () => {
  const { readFile } = await import("node:fs/promises");
  const { createRequire } = await import("node:module");
  const req = createRequire(import.meta.url);
  const load = async (spec: string) => WebAssembly.compile(await readFile(req.resolve(spec)));
  return {
    wasm: {
      jpegDec: await load("@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm"),
      pngDec: await load("@jsquash/png/codec/pkg/squoosh_png_bg.wasm"),
      webpDec: await load("@jsquash/webp/codec/dec/webp_dec.wasm"),
      webpEnc: await load("@jsquash/webp/codec/enc/webp_enc_simd.wasm"),
      resize: await load("@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm"),
    },
  };
});
const { encodePhoto, sniffFormat, PhotoError, orient } = await import("./encode");

/** Foto finta piena di dettaglio (rumore), con EXIF e coordinate GPS. */
async function noisyJpeg(width: number, height: number, withExif = true) {
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i++) raw[i] = (i * 7919 + ((i / 3) | 0) * 104729) % 256;
  let img = sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 92 });
  if (withExif) img = img.withExif({ IFD0: { Make: "Telefono", Model: "Prova", Copyright: "Sposi" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "45/1 59/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "9/1 15/1 0/1" } });
  return img.toBuffer();
}

describe("encodePhoto", () => {
  it("ricodifica in WebP, ridimensiona e toglie EXIF e GPS", async () => {
    const input = await noisyJpeg(2400, 1600);
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const out = await encodePhoto(input);
    const meta = await sharp(out.data).metadata();
    expect(meta.format).toBe("webp");
    expect(Math.max(out.width, out.height)).toBeLessThanOrEqual(1600);
    expect(out.width / out.height).toBeCloseTo(1.5, 1);
    expect(out.data.length).toBeLessThanOrEqual(200 * 1024);
    expect(meta.exif).toBeUndefined();
    expect(meta.xmp).toBeUndefined();
    expect(meta.icc).toBeUndefined();
    expect(out.data.includes(Buffer.from("Telefono"))).toBe(false);
  });

  it("non ingrandisce le foto piccole e accetta PNG con trasparenza", async () => {
    const png = await sharp({ create: { width: 300, height: 200, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 0.5 } } }).png().toBuffer();
    const out = await encodePhoto(png);
    expect([out.width, out.height]).toEqual([300, 200]);
    expect((await sharp(out.data).metadata()).hasAlpha).toBe(false);
  });

  it("applica l'orientamento EXIF prima di toglierlo", async () => {
    const rotated = await sharp({ create: { width: 400, height: 200, channels: 3, background: "#888" } }).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const out = await encodePhoto(rotated);
    expect([out.width, out.height]).toEqual([200, 400]);
  });

  it("rifiuta formati non ammessi anche se travestiti", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).gif().toBuffer();
    await expect(encodePhoto(gif)).rejects.toThrow(PhotoError);
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    await expect(encodePhoto(svg)).rejects.toMatchObject({ code: "format" });
    const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from("non è una foto")]);
    await expect(encodePhoto(fake)).rejects.toMatchObject({ code: "damaged" });
  });

  it("rifiuta le immagini animate e quelle con troppi pixel", async () => {
    const frame = { create: { width: 20, height: 20, channels: 4 as const, background: "#f00" } };
    const anim = await sharp([await sharp(frame).png().toBuffer(), await sharp({ create: { ...frame.create, background: "#00f" } }).png().toBuffer()], { join: { animated: true } }).webp().toBuffer();
    await expect(encodePhoto(anim)).rejects.toMatchObject({ code: "format" });
    const huge = await sharp({ create: { width: 5000, height: 3000, channels: 3, background: "#777" } }).jpeg({ quality: 10 }).toBuffer();
    await expect(encodePhoto(huge)).rejects.toMatchObject({ code: "too_big" });
  });

  it("ruota i pixel secondo l'orientamento EXIF", () => {
    // 2×1: pixel A, B. Orientamento 6 (90° orario) → 1×2: A sopra, B sotto.
    const px = (n: number) => [n, n, n, 255];
    const img = { data: new Uint8ClampedArray([...px(1), ...px(2)]), width: 2, height: 1 };
    const r6 = orient(img, 6);
    expect([r6.width, r6.height, r6.data[0], r6.data[4]]).toEqual([1, 2, 1, 2]);
    const r8 = orient(img, 8);
    expect([r8.width, r8.height, r8.data[0], r8.data[4]]).toEqual([1, 2, 2, 1]);
    const r3 = orient(img, 3);
    expect([r3.width, r3.height, r3.data[0], r3.data[4]]).toEqual([2, 1, 2, 1]);
  });

  it("rifiuta file troppo grandi", async () => {
    await expect(encodePhoto(Buffer.alloc(4 * 1024 * 1024 + 1, 0xff))).rejects.toMatchObject({ code: "too_big" });
  });

  it("riconosce il formato dai primi byte", () => {
    expect(sniffFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(sniffFormat(Buffer.from("RIFF0000WEBPVP8 "))).toBe("webp");
    expect(sniffFormat(Buffer.from("GIF89a"))).toBeNull();
  });
});
