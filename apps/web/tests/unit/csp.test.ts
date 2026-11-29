import { describe, expect, it } from "vitest";
import { buildCsp, createNonce } from "@/lib/security/csp";

describe("CSP", () => {
  const csp = buildCsp({ nonce: "abc", isDev: false, supabaseUrl: "https://xyz.supabase.co/rest" });

  it("usa il nonce e strict-dynamic, senza unsafe-inline né unsafe-eval", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });
  it("vieta iframe esterni, plugin e base diverse", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });
  it("permette solo l'origine di Supabase, non il percorso", () => {
    expect(csp).toContain("connect-src 'self' https://xyz.supabase.co;");
  });
  it("in produzione forza https", () => {
    expect(csp).toContain("upgrade-insecure-requests");
  });
  it("genera nonce diversi", () => {
    expect(createNonce()).not.toBe(createNonce());
  });
});
