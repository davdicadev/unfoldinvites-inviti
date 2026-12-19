import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { encodePhoto, sniffFormat, PhotoError } = await import("./encode");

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

  it("rifiuta file troppo grandi", async () => {
    await expect(encodePhoto(Buffer.alloc(4 * 1024 * 1024 + 1, 0xff))).rejects.toMatchObject({ code: "too_big" });
  });

  it("riconosce il formato dai primi byte", () => {
    expect(sniffFormat(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(sniffFormat(Buffer.from("RIFF0000WEBPVP8 "))).toBe("webp");
    expect(sniffFormat(Buffer.from("GIF89a"))).toBeNull();
  });
});
