import { describe, expect, it } from "vitest";
import { cateringCsv, cateringStudioCsv, cleanGuest, csvCell, entries, forStudio, statusOn, totals, type Guest, type Reply } from "./rules";

const guest = (id: string, people: number, days: Guest["days"] = ["main"]): Guest => ({ id, name: `Nucleo ${id}`, people, days, table: null });
const reply = (id: string, over: Partial<Reply> = {}): Reply => ({ id, guestId: null, name: `Ospite ${id}`, days: { main: true }, companions: 0, children: 0, vegetarians: 0, allergies: null, notes: null, lang: "it", late: false, updatedAt: "2027-01-01", ...over, kitchen: !!over.allergies });

describe("conti delle risposte", () => {
  const list = entries(
    [guest("a", 4, ["before", "main"]), guest("b", 2), guest("c", 3)],
    [reply("1", { guestId: "a", days: { before: false, main: true }, companions: 1, children: 1, vegetarians: 1, allergies: "noci" }), reply("2", { guestId: "b", days: { main: false } }), reply("3", { companions: 1 })],
  );
  it("conta le persone, non le risposte", () => {
    expect(totals(list, "main")).toEqual({ invited: 11, yes: 5, no: 3, waiting: 3, waitingEntries: 1, vegetarians: 1, children: 1, kitchenNotes: 1 });
  });
  it("chi non è invitato a un giorno non compare in quel giorno", () => {
    const b = list.find((e) => e.key === "b")!;
    expect(statusOn(b, "before")).toBeNull();
    expect(totals(list, "before")).toMatchObject({ no: 4, yes: 0 });
  });
  it("la risposta di un nucleo tolto dalla lista non si perde", () => {
    expect(entries([], [reply("1", { guestId: "sparito" })])).toHaveLength(1);
  });
  it("file per il catering: solo chi viene, senza formule", () => {
    const head = { name: "Nome", adults: "Adulti", children: "Bambini", vegetarians: "Veg", allergies: "Allergie", table: "Tavolo", total: "Totale" };
    const rows = cateringCsv(list, "main", head).split("\r\n");
    expect(rows).toHaveLength(5);
    expect(rows[1]).toBe("Nucleo a;2;1;1;noci;");
    expect(rows[3]).toBe("Totale;4;1;1;1;");
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell('a;"b"')).toBe('"a;""b"""');
  });
});

describe("dati di un nucleo", () => {
  it("ripulisce e rifiuta", () => {
    expect(cleanGuest({ name: "  Famiglia   Ferri ", people: 4, days: ["after", "main"], table: " 3 " })).toEqual({ name: "Famiglia Ferri", people: 4, days: ["main", "after"], table: "3" });
    for (const bad of [{ name: "a" }, { people: 0 }, { people: 31 }, { people: 1.5 }, { days: [] }]) expect(cleanGuest({ name: "Ferri", people: 1, days: ["main"], table: "", ...bad })).toBeNull();
  });
});

describe("cosa vede lo studio", () => {
  const list = entries([{ ...guest("a", 2), table: "Tavolo 2" }, { ...guest("b", 1), table: "Tavolo 1" }], [reply("1", { guestId: "a", companions: 1, vegetarians: 1, allergies: "noci" }), reply("2", { guestId: "b", allergies: "celiaca" })]);
  it("nel file le esigenze sono in fondo, senza nomi", () => {
    const lines = cateringStudioCsv(list, "main", { name: "Nome", adults: "Adulti", children: "Bambini", vegetarians: "Vegetariani", table: "Tavolo", total: "Totale", needs: "Esigenze" }).split("\r\n");
    expect(lines.slice(1, 4)).toEqual(["Tavolo 1;Nucleo b;1;0", "Tavolo 2;Nucleo a;2;0", ";Totale;3;0"]);
    expect(lines.slice(5, 9)).toEqual(["Vegetariani;1", "Esigenze;2", ";celiaca", ";noci"]);
  });
  it("nelle righe non c'è niente di sanitario", () => {
    expect(forStudio(reply("1", { vegetarians: 2, allergies: "noci", notes: "ciao" }), true)).toMatchObject({ vegetarians: 0, allergies: null, kitchen: false, notes: null });
    expect(forStudio(reply("1", { notes: "ciao" }), false).notes).toBe("ciao");
  });
});
