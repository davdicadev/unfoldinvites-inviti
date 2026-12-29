import { describe, expect, it, vi } from "vitest";
import { expiryDays, writeCleanup, writeReminder } from "./expiry";
import type { PublishStore } from "./store";

const store = () => ({ has: vi.fn(), list: vi.fn(), put: vi.fn(), remove: vi.fn() }) as unknown as PublishStore & Record<"put" | "remove", ReturnType<typeof vi.fn>>;
const END = "2028-06-12T00:00:00.000Z";
const to = [{ email: "a@unfold.test", lang: "it" as const, url: "https://unfoldinvites.com/app/inviti/x/scarica" }];

describe("scadenza dell'invito", () => {
  it("promemoria un mese prima, file cancellati un mese dopo", async () => {
    expect(expiryDays(END)).toEqual({ remind: "2028-05-13", purge: "2028-07-12" });
    const s = store();
    await writeCleanup(s, "x", ["io/x/f.webp"], END);
    expect(s.put).toHaveBeenCalledWith("x/x.json", '{"photos":["p/io/x/f.webp"]}', "application/json", false, "2028-07-12");
  });
  it("niente promemoria se manca meno di un mese o non c'è a chi scrivere", async () => {
    const s = store();
    await writeReminder(s, "x", to, END, Date.parse("2028-05-20"));
    await writeReminder(s, "x", [], END, Date.parse("2027-05-20"));
    expect(s.put).not.toHaveBeenCalled();
    expect(s.remove).toHaveBeenCalledTimes(2);
    await writeReminder(s, "x", to, END, Date.parse("2027-05-20"));
    expect(s.put.mock.calls[0][4]).toBe("2028-05-13");
  });
});
