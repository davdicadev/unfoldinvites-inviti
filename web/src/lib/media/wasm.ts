import "server-only";
// I moduli WebAssembly dei codec (jSquash). Il suffisso ?module li fa arrivare già compilati:
// su Cloudflare Workers non si può compilare WebAssembly a runtime. Funziona anche con Node
// (next start / next dev). Nei test questo file si sostituisce con i moduli letti dal disco.
import jpegDec from "@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm?module";
import pngDec from "@jsquash/png/codec/pkg/squoosh_png_bg.wasm?module";
import resize from "@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm?module";
import webpDec from "@jsquash/webp/codec/dec/webp_dec.wasm?module";
import webpEnc from "@jsquash/webp/codec/enc/webp_enc_simd.wasm?module";

export const wasm = { jpegDec, pngDec, webpDec, webpEnc, resize };
