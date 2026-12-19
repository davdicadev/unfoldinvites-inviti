import { describe, expect, it } from "vitest";
import { health } from "./health";

describe("health", () => {
  it("risponde ok", () => {
    expect(health()).toEqual({ status: "ok", service: "unfold-web" });
  });
});
