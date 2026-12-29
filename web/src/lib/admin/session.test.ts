import { describe, expect, it } from "vitest";
import { secondFactorValid } from "./session";

const now = Date.parse("2027-01-10T12:00:00Z");
const claims = (hoursAgo: number, method = "totp", aal = "aal2") => ({ aal, amr: [{ method: "otp", timestamp: now / 1000 }, { method, timestamp: now / 1000 - hoursAgo * 3600 }] });

describe("seconda verifica del backoffice", () => {
  it("vale 8 ore e solo con una sessione aal2", () => {
    expect(secondFactorValid(claims(7), now)).toBe(true);
    expect(secondFactorValid(claims(9), now)).toBe(false);
    expect(secondFactorValid(claims(1, "otp"), now)).toBe(false);
    expect(secondFactorValid(claims(1, "totp", "aal1"), now)).toBe(false);
    expect(secondFactorValid({ aal: "aal2" }, now)).toBe(false);
  });
});
