import { describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "@/lib/auth/turnstile";

const ok = (success: boolean) => vi.fn(async () => new Response(JSON.stringify({ success }))) as unknown as typeof fetch;

describe("Turnstile", () => {
  it("in produzione senza chiave rifiuta sempre", async () => {
    expect(await verifyTurnstile("token", null, { secret: "", production: true })).toBe(false);
  });
  it("in locale senza chiave lascia passare", async () => {
    expect(await verifyTurnstile(null, null, { secret: "", production: false })).toBe(true);
  });
  it("con la chiave serve un token", async () => {
    expect(await verifyTurnstile(null, null, { secret: "s", production: true, fetcher: ok(true) })).toBe(false);
  });
  it("accetta solo se Cloudflare conferma", async () => {
    expect(await verifyTurnstile("t", "1.2.3.4", { secret: "s", production: true, fetcher: ok(true) })).toBe(true);
    expect(await verifyTurnstile("t", "1.2.3.4", { secret: "s", production: true, fetcher: ok(false) })).toBe(false);
  });
  it("se Cloudflare non risponde, rifiuta", async () => {
    const down = vi.fn(async () => { throw new Error("rete"); }) as unknown as typeof fetch;
    expect(await verifyTurnstile("t", null, { secret: "s", production: true, fetcher: down })).toBe(false);
  });
});
