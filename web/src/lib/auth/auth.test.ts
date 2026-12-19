import { describe, expect, it } from "vitest";
import { isPlausibleEmail, loginErrorKey } from "./errors";
import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("accetta percorsi interni dell'area", () => {
    expect(safeNextPath("/app/inviti?tab=2", "/app")).toBe("/app/inviti?tab=2");
    expect(safeNextPath("/app", "/app")).toBe("/app");
  });

  it("rifiuta indirizzi esterni o di altre aree", () => {
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/admin", "/pro/x", "/application", "/app/accesso", null, ""]) {
      expect(safeNextPath(bad, "/app")).toBe("/app");
    }
  });
});

describe("loginErrorKey", () => {
  it("traduce gli errori di Supabase", () => {
    expect(loginErrorKey({ code: "otp_expired", status: 403 })).toBe("codeInvalid");
    expect(loginErrorKey({ code: "over_email_send_rate_limit", status: 429 })).toBe("wait");
    expect(loginErrorKey({ code: "over_request_rate_limit", status: 429 })).toBe("tooMany");
    expect(loginErrorKey({ name: "AuthRetryableFetchError", status: 0 })).toBe("network");
    expect(loginErrorKey({ code: "boh", status: 500 })).toBe("generic");
    expect(loginErrorKey({ name: "AuthRetryableFetchError", status: 503 })).toBe("generic");
    expect(loginErrorKey({ code: "unexpected_failure", status: 500 })).toBe("generic");
  });
});

describe("isPlausibleEmail", () => {
  it("distingue email plausibili", () => {
    expect(isPlausibleEmail("giulia@email.it")).toBe(true);
    expect(isPlausibleEmail("giulia@email")).toBe(false);
    expect(isPlausibleEmail("giulia email.it")).toBe(false);
  });
});
