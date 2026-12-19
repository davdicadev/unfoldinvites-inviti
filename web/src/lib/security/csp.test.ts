import { describe, expect, it } from "vitest";
import { buildCsp, createNonce } from "./csp";

describe("buildCsp", () => {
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
