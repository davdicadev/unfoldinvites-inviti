import "server-only";
import sharp, { type Metadata } from "sharp";

// Ogni foto caricata viene ricodificata qui, sul server, prima di essere salvata:
// - si accettano solo JPEG, PNG e WebP, riconosciuti dal contenuto e non dal nome;
// - si ruota secondo l'EXIF e poi si buttano TUTTI i metadati (EXIF, GPS, profili, XMP);
// - lato lungo al massimo 1600 px, WebP di al massimo 200 KB (come chiede lo schema dei template).

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_OUTPUT_BYTES = 200 * 1024;
const MAX_SIDE = 1600;
const MAX_INPUT_PIXELS = 40_000_000;
const ACCEPTED = new Set(["jpeg", "png", "webp"]);

export type EncodedPhoto = { data: Buffer; width: number; height: number };
export class PhotoError extends Error {
  constructor(public code: "too_big" | "format" | "damaged") {
    super(code);
  }
}

/** Formato dai primi byte del file (il tipo dichiarato dal browser non conta). */
export function sniffFormat(buf: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return "png";
  if (buf.length >= 12 && String.fromCharCode(...buf.subarray(0, 4)) === "RIFF" && String.fromCharCode(...buf.subarray(8, 12)) === "WEBP") return "webp";
  return null;
}

export async function encodePhoto(input: Buffer): Promise<EncodedPhoto> {
  if (input.length > MAX_UPLOAD_BYTES) throw new PhotoError("too_big");
  const sniffed = sniffFormat(input);
  if (!sniffed) throw new PhotoError("format");

  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw new PhotoError("damaged");
  }
  if (!meta.format || !ACCEPTED.has(meta.format) || meta.format !== sniffed) throw new PhotoError("format");
  if ((meta.pages ?? 1) > 1) throw new PhotoError("format"); // niente animazioni

  const attempt = async (side: number, quality: number) => {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" })
      .rotate() // applica l'orientamento EXIF, poi i metadati non vengono copiati
      .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .toColorspace("srgb")
      .webp({ quality, effort: 4, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  };

  try {
    for (const [side, quality] of [[MAX_SIDE, 80], [MAX_SIDE, 70], [1400, 65], [1200, 60], [1000, 55]] as const) {
      const out = await attempt(side, quality);
      if (out.data.length <= MAX_OUTPUT_BYTES) return out;
    }
  } catch {
    throw new PhotoError("damaged");
  }
  throw new PhotoError("too_big");
}
