import "server-only";
import { init as initJpegDec } from "@jsquash/jpeg/decode.js";
import decodeJpeg from "@jsquash/jpeg/decode.js";
import { init as initPngDec, decode as decodePng } from "@jsquash/png/decode.js";
import resize, { initResize } from "@jsquash/resize";
import { init as initWebpDec } from "@jsquash/webp/decode.js";
import decodeWebp from "@jsquash/webp/decode.js";
import { defaultOptions as webpDefaults } from "@jsquash/webp/meta.js";
import { initEmscriptenModule } from "@jsquash/webp/utils.js";
import webpEncFactory from "@jsquash/webp/codec/enc/webp_enc_simd.js";
import { wasm } from "./wasm";

// Ogni foto caricata viene ricodificata qui, sul server, prima di essere salvata:
// - si accettano solo JPEG, PNG e WebP, riconosciuti dal contenuto e non dal nome;
// - si decodifica in pixel e si ricodifica da zero: EXIF, GPS, profili e XMP non passano;
//   l'orientamento EXIF si applica prima ai pixel;
// - lato lungo al massimo 1600 px, WebP di al massimo 200 KB (come chiede lo schema dei template).
// I codec sono jSquash (WebAssembly), che funziona sia con Node sia su Cloudflare Workers.

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_OUTPUT_BYTES = 200 * 1024;
const MAX_SIDE = 1600;
/**
 * Il browser manda al massimo 1600 px di lato (lib/media/prepare.ts). Margine per chi carica
 * da un browser che non rimpicciolisce; oltre, la memoria di un Worker (128 MB) non basta.
 */
const MAX_INPUT_PIXELS = 6_000_000;

export type EncodedPhoto = { data: Buffer; width: number; height: number };
export class PhotoError extends Error {
  constructor(public code: "too_big" | "format" | "damaged") {
    super(code);
  }
}

type Format = "jpeg" | "png" | "webp";
type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** Formato dai primi byte del file (il tipo dichiarato dal browser non conta). */
export function sniffFormat(buf: Uint8Array): Format | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return "png";
  if (buf.length >= 12 && ascii(buf, 0, 4) === "RIFF" && ascii(buf, 8, 4) === "WEBP") return "webp";
  return null;
}

const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
const u16be = (b: Uint8Array, at: number) => (b[at] << 8) | b[at + 1];
const u32be = (b: Uint8Array, at: number) => ((b[at] << 24) >>> 0) + (b[at + 1] << 16) + (b[at + 2] << 8) + b[at + 3];
const u24le = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);

type Header = { width: number; height: number; animated: boolean; orientation: number };

/** Dimensioni (e animazione, orientamento) lette dall'intestazione, senza decodificare i pixel. */
export function readHeader(buf: Uint8Array, format: Format): Header | null {
  if (format === "png") {
    if (buf.length < 24 || ascii(buf, 12, 4) !== "IHDR") return null;
    let animated = false;
    for (let at = 8; at + 8 <= buf.length; ) {
      const len = u32be(buf, at);
      const type = ascii(buf, at + 4, 4);
      if (type === "acTL") animated = true;
      if (type === "IDAT" || type === "IEND") break;
      at += 12 + len;
    }
    return { width: u32be(buf, 16), height: u32be(buf, 20), animated, orientation: 1 };
  }
  if (format === "webp") {
    if (buf.length < 30) return null;
    const chunk = ascii(buf, 12, 4);
    if (chunk === "VP8X") return { width: u24le(buf, 24) + 1, height: u24le(buf, 27) + 1, animated: (buf[20] & 0x02) !== 0, orientation: 1 };
    if (chunk === "VP8 ") return { width: (buf[26] | (buf[27] << 8)) & 0x3fff, height: (buf[28] | (buf[29] << 8)) & 0x3fff, animated: false, orientation: 1 };
    if (chunk === "VP8L") {
      const b = buf.subarray(21, 25);
      return { width: 1 + (((b[1] & 0x3f) << 8) | b[0]), height: 1 + (((b[3] & 0x0f) << 10) | (b[2] << 2) | ((b[1] & 0xc0) >> 6)), animated: false, orientation: 1 };
    }
    return null;
  }
  // JPEG: si scorrono i segmenti fino al primo SOF; strada facendo si legge l'orientamento EXIF.
  let orientation = 1;
  for (let at = 2; at + 9 < buf.length; ) {
    if (buf[at] !== 0xff) return null;
    const marker = buf[at + 1];
    if (marker === 0xff) {
      at++;
      continue;
    }
    const len = u16be(buf, at + 2);
    if (marker === 0xe1 && ascii(buf, at + 4, 6) === "Exif\0\0") orientation = exifOrientation(buf.subarray(at + 10, at + 2 + len)) ?? orientation;
    const sof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (sof) return { height: u16be(buf, at + 5), width: u16be(buf, at + 7), animated: false, orientation };
    at += 2 + len;
  }
  return null;
}

function exifOrientation(tiff: Uint8Array): number | null {
  if (tiff.length < 8) return null;
  const le = tiff[0] === 0x49 && tiff[1] === 0x49;
  const u16 = (at: number) => (le ? tiff[at] | (tiff[at + 1] << 8) : u16be(tiff, at));
  const u32 = (at: number) => (le ? (tiff[at] | (tiff[at + 1] << 8) | (tiff[at + 2] << 16) | (tiff[at + 3] << 24)) >>> 0 : u32be(tiff, at));
  const ifd = u32(4);
  if (ifd + 2 > tiff.length) return null;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > tiff.length) return null;
    if (u16(e) === 0x0112) {
      const v = u16(e + 8);
      return v >= 1 && v <= 8 ? v : null;
    }
  }
  return null;
}

// ---------- codec ----------

// jSquash crea ImageData, che in Node e nei Worker non esiste.
if (typeof globalThis.ImageData === "undefined") {
  (globalThis as unknown as { ImageData: unknown }).ImageData = class ImageData {
    constructor(
      public data: Uint8ClampedArray,
      public width: number,
      public height: number,
    ) {}
  };
}

type WebpEncoder = { encode(data: Uint8ClampedArray, width: number, height: number, options: typeof webpDefaults): Uint8Array | null };
let ready: Promise<WebpEncoder> | null = null;
function codecs(): Promise<WebpEncoder> {
  ready ??= (async () => {
    await Promise.all([initJpegDec(wasm.jpegDec), initPngDec(wasm.pngDec), initWebpDec(wasm.webpDec), initResize(wasm.resize)]);
    return (await initEmscriptenModule(webpEncFactory, wasm.webpEnc)) as WebpEncoder;
  })();
  ready.catch(() => (ready = null));
  return ready;
}

async function decode(input: Uint8Array, format: Format): Promise<Pixels> {
  const copy = input.slice().buffer;
  if (format === "jpeg") return decodeJpeg(copy);
  if (format === "png") return decodePng(copy);
  return decodeWebp(copy);
}

/** Applica l'orientamento EXIF (1–8) ai pixel. */
export function orient(img: Pixels, o: number): Pixels {
  if (o <= 1 || o > 8) return img;
  const { width: w, height: h, data } = img;
  const swap = o >= 5;
  const W = swap ? h : w;
  const H = swap ? w : h;
  const out = new Uint8ClampedArray(data.length);
  const src = new Uint32Array(data.buffer, data.byteOffset, w * h);
  const dst = new Uint32Array(out.buffer);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let nx: number, ny: number;
      switch (o) {
        case 2: nx = w - 1 - x; ny = y; break;
        case 3: nx = w - 1 - x; ny = h - 1 - y; break;
        case 4: nx = x; ny = h - 1 - y; break;
        case 5: nx = y; ny = x; break;
        case 6: nx = h - 1 - y; ny = x; break;
        case 7: nx = h - 1 - y; ny = w - 1 - x; break;
        default: nx = y; ny = w - 1 - x; break; // 8
      }
      dst[ny * W + nx] = src[y * w + x];
    }
  }
  return { data: out, width: W, height: H };
}

/** Trasparenza su fondo bianco (le foto dell'invito sono opache). */
function flatten(img: Pixels): Pixels {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a === 255) continue;
    const k = a / 255;
    d[i] = d[i] * k + 255 * (1 - k);
    d[i + 1] = d[i + 1] * k + 255 * (1 - k);
    d[i + 2] = d[i + 2] * k + 255 * (1 - k);
    d[i + 3] = 255;
  }
  return img;
}

async function fit(img: Pixels, side: number): Promise<Pixels> {
  const scale = Math.min(1, side / Math.max(img.width, img.height));
  if (scale === 1) return img;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  // Senza linearRGB né premultiply: il ridimensionamento lavora sugli 8 bit, senza copie in
  // virgola mobile (4 volte più memoria). L'immagine è già opaca (flatten).
  return resize(img as ImageData, { width, height, method: "lanczos3", fitMethod: "stretch", premultiply: false, linearRGB: false });
}

export async function encodePhoto(input: Buffer): Promise<EncodedPhoto> {
  if (input.length > MAX_UPLOAD_BYTES) throw new PhotoError("too_big");
  const format = sniffFormat(input);
  if (!format) throw new PhotoError("format");
  const header = readHeader(input, format);
  if (!header || header.width < 1 || header.height < 1) throw new PhotoError("damaged");
  if (header.animated) throw new PhotoError("format"); // niente animazioni
  if (header.width * header.height > MAX_INPUT_PIXELS) throw new PhotoError("too_big");

  const encoder = await codecs();
  let pixels: Pixels;
  try {
    pixels = await decode(input, format);
  } catch {
    throw new PhotoError("damaged");
  }
  if (!pixels || pixels.width !== header.width || pixels.height !== header.height) throw new PhotoError("damaged");
  const upright = orient(flatten(pixels), header.orientation);

  let last: Pixels | null = null;
  for (const [side, quality] of [[MAX_SIDE, 80], [MAX_SIDE, 70], [1400, 65], [1200, 60], [1000, 55]] as const) {
    const img: Pixels = last && Math.max(last.width, last.height) <= side ? last : await fit(upright, side);
    last = img;
    const out = encoder.encode(img.data, img.width, img.height, { ...webpDefaults, quality, method: 4 });
    if (!out) throw new PhotoError("damaged");
    if (out.length <= MAX_OUTPUT_BYTES) return { data: Buffer.from(out), width: img.width, height: img.height };
  }
  throw new PhotoError("too_big");
}
