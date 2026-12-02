import { describe, expect, it } from "vitest";
import { emailSchema, otpSchema } from "@/lib/auth/validation";

describe("email", () => {
  it("normalizza spazi e maiuscole", () => {
    expect(emailSchema.parse("  Giulia.Marco@Esempio.IT ")).toBe("giulia.marco@esempio.it");
  });
  it.each(["giulia@", "@esempio.it", "giulia", "a@b", `${"a".repeat(250)}@esempio.it`])("rifiuta %s", (v) => {
    expect(emailSchema.safeParse(v).success).toBe(false);
  });
});

describe("codice OTP", () => {
  it.each([["480257", "480257"], ["480 257", "480257"], ["480-257", "480257"]])("accetta %s", (v, out) => {
    expect(otpSchema.parse(v)).toBe(out);
  });
  it.each(["48025", "4802571", "48025a", ""])("rifiuta %s", (v) => {
    expect(otpSchema.safeParse(v).success).toBe(false);
  });
});

import { ilikeAny } from "@/lib/admin/search";
describe("ricerca nel backoffice", () => {
  it("ripulisce il testo e lo mette tra virgolette", () => {
    expect(ilikeAny(["names", "email"], "  Sara,(x)%\"  ")).toBe('names.ilike."%Sara x%",email.ilike."%Sara x%"');
    expect(ilikeAny(["names"], " ,,% ")).toBeNull();
  });
});
