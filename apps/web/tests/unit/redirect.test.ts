import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/redirect";

describe("safeNextPath", () => {
  it.each([
    ["/area", "/area"],
    ["/en/area?tab=rsvp", "/en/area?tab=rsvp"],
    ["/admin", "/admin"],
  ])("accetta il percorso interno %s", (input, out) => {
    expect(safeNextPath(input)).toBe(out);
  });

  it.each([
    "//esempio.com",
    "https://esempio.com/area",
    "/\\esempio.com",
    "\\\\esempio.com",
    "javascript:alert(1)",
    "/area\r\nSet-Cookie: x=1",
    "area",
    "",
    null,
    undefined,
  ])("rifiuta %s e usa il ripiego", (input) => {
    expect(safeNextPath(input as string | null | undefined, "/area")).toBe("/area");
  });
});
