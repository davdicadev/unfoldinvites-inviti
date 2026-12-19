import { describe, expect, it } from "vitest";
import { buildCsp, buildFrameCsp, createNonce } from "./csp";

describe("buildCsp", () => {
  it("audio solo dal sito e dalle origini indicate", () => {
    expect(buildCsp({ nonce: "n", isDev: false })).toContain("media-src 'self';");
    expect(buildCsp({ nonce: "n", isDev: false, mediaSrc: ["https://x.supabase.co"] })).toContain("media-src 'self' https://x.supabase.co");
  });
  it("in produzione non ammette eval né inline senza nonce", () => {
    const csp = buildCsp({ nonce: "abc", isDev: false });
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("in sviluppo ammette eval (serve a React per il debug)", () => {
    expect(buildCsp({ nonce: "abc", isDev: true })).toContain("'unsafe-eval'");
  });

  it("aggiunge origini a connect-src", () => {
    const csp = buildCsp({ nonce: "n", isDev: false, connectSrc: ["https://x.supabase.co"] });
    expect(csp).toContain("connect-src 'self' https://x.supabase.co");
  });
});

describe("createNonce", () => {
  it("è diverso a ogni chiamata", () => {
    expect(createNonce()).not.toBe(createNonce());
  });
});

describe("buildFrameCsp", () => {
  it("permette solo file propri, script esterni esclusi, e incorporamento nel sito stesso", () => {
    const csp = buildFrameCsp({ mediaOrigins: ["http://127.0.0.1:54321/storage"] });
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("img-src 'self' data: blob: http://127.0.0.1:54321");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("form-action 'none'");
  });
});
