import { cleanGuest, GUEST_NAME_MAX, PEOPLE_MAX, type DayKey, type GuestInput } from "./rules";

const COLUMNS = {
  name: /^(nucleo|nome.*|famiglia|invitat[oi]|ospit[ei]|household|name.*|guests?|family)$/,
  people: /^(persone|numero.*|n\.?|n°|quant[ie]|posti|people|seats|count|number.*)$/,
  table: /^(tavolo|tavoli|table)$/,
};

export type ImportPlan = { guests: GuestInput[]; /** Righe del file (dalla 1) che non si possono leggere. */ bad: number[] };

/**
 * Dalle righe di un foglio ai nuclei da aggiungere. Con le intestazioni si riconoscono Nucleo, Persone e
 * Tavolo in qualunque ordine; senza, le prime tre colonne sono quelle. Tutti invitati a tutti i giorni.
 */
export function planImport(rows: string[][], days: DayKey[]): ImportPlan {
  const head = (rows[0] ?? []).map((c) => c.toLocaleLowerCase("it").trim());
  const find = (re: RegExp) => head.findIndex((c) => re.test(c));
  const named = find(COLUMNS.name) >= 0;
  const at = named ? { name: find(COLUMNS.name), people: find(COLUMNS.people), table: find(COLUMNS.table) } : { name: 0, people: 1, table: 2 };
  const plan: ImportPlan = { guests: [], bad: [] };
  rows.slice(named ? 1 : 0).forEach((r, i) => {
    const cell = (n: number) => (n >= 0 ? (r[n] ?? "") : "");
    const name = cell(at.name);
    if (!name.trim() || /^tot(ale|al)?\b/i.test(name.trim())) return; // righe vuote o di totale
    const raw = cell(at.people).trim();
    const guest = name.length <= GUEST_NAME_MAX && cleanGuest({ name, people: raw ? Number(raw.replace(",", ".")) : 1, days, table: cell(at.table) });
    if (guest && guest.people <= PEOPLE_MAX) plan.guests.push(guest);
    else plan.bad.push(i + (named ? 2 : 1));
  });
  return plan;
}
