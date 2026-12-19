import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import it_ from "../../messages/it.json";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("messaggi", () => {
  it("italiano e inglese hanno le stesse chiavi", () => {
    expect(keys(en).sort()).toEqual(keys(it_).sort());
  });
});
