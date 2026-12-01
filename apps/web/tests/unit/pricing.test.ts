import { describe, expect, it } from "vitest";
import { completePrice, effectivePrice, formatEur, priceKey, type PriceRow } from "@/lib/pricing";

const row = (r: Partial<PriceRow> = {}): PriceRow => ({
  id: "invitation:complete", product: "invitation", tier: "complete", list_price_cents: 11900,
  sale_price_cents: null, sale_label: null, sale_starts_at: null, sale_ends_at: null, ...r,
});
const now = Date.parse("2027-03-15T12:00:00Z");

describe("prezzo in vigore", () => {
  it("senza sconto: il listino", () => {
    expect(effectivePrice(row(), now)).toMatchObject({ cents: 11900, listCents: null, percentOff: null });
  });
  it("sconto senza date: sempre attivo, con percentuale arrotondata", () => {
    expect(effectivePrice(row({ sale_price_cents: 8900, sale_label: "Primavera" }), now))
      .toMatchObject({ cents: 8900, listCents: 11900, label: "Primavera", percentOff: 25 });
  });
  it("sconto dentro le date", () => {
    const p = effectivePrice(row({ sale_price_cents: 8900, sale_starts_at: "2027-03-01T00:00:00+01:00", sale_ends_at: "2027-03-31T23:59:00+02:00" }), now);
    expect(p.cents).toBe(8900);
    expect(p.endsAt).toBe("2027-03-31T23:59:00+02:00");
  });
  it("sconto non ancora iniziato o già finito: il listino", () => {
    expect(effectivePrice(row({ sale_price_cents: 8900, sale_starts_at: "2027-04-01T00:00:00+02:00" }), now).cents).toBe(11900);
    expect(effectivePrice(row({ sale_price_cents: 8900, sale_ends_at: "2027-03-01T00:00:00+01:00" }), now).cents).toBe(11900);
  });
  it("uno 'sconto' più alto del listino non vale", () => {
    expect(effectivePrice(row({ sale_price_cents: 12900 }), now).cents).toBe(11900);
  });
});

describe("formato", () => {
  it("euro interi senza decimali, con i centesimi quando servono", () => {
    expect(formatEur(11900, "it").replace(/\s/g, " ")).toBe("119 €");
    expect(formatEur(8990, "it").replace(/\s/g, " ")).toBe("89,90 €");
  });
  it("chiavi dei prodotti", () => {
    expect(priceKey("invitation", "essential")).toBe("invitation:essential");
    expect(priceKey("save_the_date", null)).toBe("save_the_date");
  });
});

describe("Save the Date con l'invito Complete", () => {
  const std = (r: Partial<PriceRow> = {}) => row({ id: "save_the_date", product: "save_the_date", tier: null, list_price_cents: 3900, ...r });
  it("senza prezzo con Complete: niente", () => {
    const r = std();
    expect(completePrice(r, effectivePrice(r, now))).toBeNull();
  });
  it("prezzo riservato, con il listino barrato", () => {
    const r = std({ complete_price_cents: 2900 });
    expect(completePrice(r, effectivePrice(r, now))).toMatchObject({ cents: 2900, listCents: 3900, percentOff: 26 });
  });
  it("uno sconto per tutti più forte resta lo sconto", () => {
    const r = std({ complete_price_cents: 2900, sale_price_cents: 2500 });
    expect(completePrice(r, effectivePrice(r, now))).toBeNull();
  });
});
