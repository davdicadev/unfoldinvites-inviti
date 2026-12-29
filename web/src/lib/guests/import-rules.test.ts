import { describe, expect, it } from "vitest";
import { parseCsv } from "../client/spreadsheet";
import { planImport } from "./import-rules";

describe("import degli ospiti", () => {
  it("riconosce le colonne dalle intestazioni", () => {
    const { guests, bad } = planImport([["Tavolo", "Nucleo", "Persone"], ["3", "Famiglia Ferri", "4"], ["", "Marta", ""], ["2", "Troppi", "80"], ["", "", ""]], ["main"]);
    expect(guests).toEqual([
      { name: "Famiglia Ferri", people: 4, days: ["main"], table: "3" },
      { name: "Marta", people: 1, days: ["main"], table: "" },
    ]);
    expect(bad).toEqual([4]);
  });
  it("senza intestazioni usa le prime tre colonne", () => {
    expect(planImport([["Zia Paola", "2", "Tavolo 1"]], ["main"]).guests[0]).toMatchObject({ name: "Zia Paola", people: 2, table: "Tavolo 1" });
  });
  it("legge un CSV italiano con virgolette", () => {
    expect(parseCsv('\uFEFFNome;Persone\r\n"Rossi; Bianchi";2\r\n"detto ""Nino""";1')).toEqual([["\uFEFFNome", "Persone"], ["Rossi; Bianchi", "2"], ['detto "Nino"', "1"]]);
  });
});
