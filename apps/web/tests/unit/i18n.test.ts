import { describe, expect, it } from "vitest";
import it_ from "../../messages/it.json";
import en from "../../messages/en.json";
import { parseSiteLocales, textDirection } from "@/i18n/locales";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("traduzioni", () => {
  it("l'inglese ha esattamente le stesse chiavi dell'italiano", () => {
    expect(keys(en).sort()).toEqual(keys(it_).sort());
  });
  it("nessun testo vuoto", () => {
    for (const messages of [it_, en]) {
      const flat = JSON.stringify(messages);
      expect(flat).not.toMatch(/":\s*""/);
    }
  });
});

describe("lingue attive", () => {
  it("l'italiano c'è sempre", () => {
    expect(parseSiteLocales(undefined)).toEqual(["it"]);
    expect(parseSiteLocales("en")).toEqual(["it", "en"]);
  });
  it("ignora codici sconosciuti e doppioni", () => {
    expect(parseSiteLocales("en, EN, xx, ar")).toEqual(["it", "en", "ar"]);
  });
  it("l'arabo è da destra a sinistra", () => {
    expect(textDirection("ar")).toBe("rtl");
    expect(textDirection("it")).toBe("ltr");
  });
});

import { localizedPath, stripLocale } from "@/i18n/locales";

describe("percorsi con la lingua", () => {
  it("l'italiano non ha prefisso", () => {
    expect(localizedPath("/area", "it")).toBe("/area");
    expect(stripLocale("/area", "it")).toBe("/area");
  });
  it("le altre lingue sì", () => {
    expect(localizedPath("/area", "en")).toBe("/en/area");
    expect(localizedPath("/", "en")).toBe("/en");
    expect(stripLocale("/en/admin/verifica", "en")).toBe("/admin/verifica");
    expect(stripLocale("/en", "en")).toBe("/");
    expect(stripLocale("/english", "en")).toBe("/english");
  });
});
