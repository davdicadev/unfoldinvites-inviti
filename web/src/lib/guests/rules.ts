/** Regole della lista invitati e conti delle risposte: funzioni pure, usate da server e browser. */

export type DayKey = "before" | "main" | "after";
export const DAY_KEYS: readonly DayKey[] = ["before", "main", "after"];

/** Giorni della festa attorno al grande giorno (come in workers/inviti/src/guests.js). */
export function dayKeys(count: number): DayKey[] {
  return count <= 1 ? ["main"] : count === 2 ? ["before", "main"] : ["before", "main", "after"];
}

export type Guest = { id: string; name: string; people: number; days: DayKey[]; table: string | null };
export type Reply = {
  id: string;
  guestId: string | null;
  name: string;
  days: Partial<Record<DayKey, boolean>>;
  companions: number;
  children: number;
  vegetarians: number;
  allergies: string | null;
  /** Ha scritto un'esigenza per la cucina (il testo può non esserci: allo studio non si mostra). */
  kitchen: boolean;
  notes: string | null;
  lang: string;
  late: boolean;
  updatedAt: string;
};

export type Entry = { key: string; guest: Guest | null; reply: Reply | null; name: string };
export type DayStatus = "yes" | "no" | "waiting";

/** Una riga per nucleo della lista e una per ogni risposta libera. Prima le risposte più recenti, poi chi manca. */
export function entries(guests: Guest[], replies: Reply[]): Entry[] {
  const byGuest = new Map(replies.filter((r) => r.guestId).map((r) => [r.guestId, r]));
  const ids = new Set(guests.map((g) => g.id));
  const listed = guests.map((g) => ({ key: g.id, guest: g, reply: byGuest.get(g.id) ?? null, name: g.name }));
  // Una risposta di un nucleo tolto dalla lista resta visibile come risposta libera.
  const free = replies.filter((r) => !r.guestId || !ids.has(r.guestId)).map((r) => ({ key: r.id, guest: null, reply: r, name: r.name }));
  return [...listed, ...free].sort((a, b) => (b.reply?.updatedAt ?? "").localeCompare(a.reply?.updatedAt ?? "") || a.name.localeCompare(b.name, "it"));
}

/** Come sta un nucleo in un giorno; null se quel giorno non è invitato. */
export function statusOn(e: Entry, day: DayKey): DayStatus | null {
  if (e.guest && !e.guest.days.includes(day)) return null;
  // Senza risposta per quel giorno (per esempio aggiunto dopo): ancora in attesa.
  const v = e.reply?.days[day];
  if (v === undefined) return "waiting";
  return v ? "yes" : "no";
}

export const peopleOf = (r: Reply) => 1 + r.companions + r.children;

export type DayTotals = { invited: number; yes: number; no: number; waiting: number; waitingEntries: number; vegetarians: number; children: number; kitchenNotes: number };

/** Totali in persone per un giorno. In un nucleo di 4 da cui vengono in 3, uno conta come "No". */
export function totals(list: Entry[], day: DayKey): DayTotals {
  const t: DayTotals = { invited: 0, yes: 0, no: 0, waiting: 0, waitingEntries: 0, vegetarians: 0, children: 0, kitchenNotes: 0 };
  for (const e of list) {
    const status = statusOn(e, day);
    if (!status) continue;
    const people = e.guest?.people ?? 1;
    if (status === "yes") {
      const r = e.reply!;
      const coming = peopleOf(r);
      t.yes += coming;
      t.no += Math.max(0, people - coming);
      t.vegetarians += r.vegetarians;
      t.children += r.children;
      if (r.kitchen) t.kitchenNotes += 1;
    } else if (status === "no") {
      t.no += people;
    } else {
      t.waiting += people;
      t.waitingEntries += 1;
    }
  }
  t.invited = t.yes + t.no + t.waiting;
  return t;
}

export const GUEST_NAME_MAX = 160;
export const TABLE_MAX = 60;
export const PEOPLE_MAX = 30;

export type GuestInput = { name: string; people: number; days: DayKey[]; table: string };

/** Dati di un nucleo ripuliti, o null se non sono validi. */
export function cleanGuest(input: GuestInput): GuestInput | null {
  if (typeof input?.name !== "string" || typeof input.table !== "string" || !Array.isArray(input.days)) return null;
  const name = input.name.replace(/\s+/g, " ").trim();
  const days = DAY_KEYS.filter((d) => input.days.includes(d));
  if (name.length < 2 || name.length > GUEST_NAME_MAX || !days.length) return null;
  if (!Number.isInteger(input.people) || input.people < 1 || input.people > PEOPLE_MAX) return null;
  return { name, people: input.people, days, table: input.table.trim().slice(0, TABLE_MAX) };
}

/** Un valore in un CSV per Excel: niente formule da testi scritti dagli ospiti. */
export function csvCell(v: string | number): string {
  if (typeof v === "number") return String(v);
  const s = /^[\s]*[=+\-@]/.test(v) ? `'${v}` : v;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Tabella CSV: BOM e punto e virgola, così Excel in italiano apre le colonne giuste. */
export const csv = (rows: Array<Array<string | number>>) => `\uFEFF${rows.map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;

/** File per il catering: chi viene quel giorno, con i totali. Senza i messaggi agli sposi. */
export function cateringCsv(list: Entry[], day: DayKey, head: { name: string; adults: string; children: string; vegetarians: string; allergies: string; table: string; total: string }): string {
  const coming = list.filter((e) => statusOn(e, day) === "yes").sort((a, b) => a.name.localeCompare(b.name, "it"));
  const t = totals(list, day);
  const rows: Array<Array<string | number>> = [
    [head.name, head.adults, head.children, head.vegetarians, head.allergies, head.table],
    ...coming.map((e) => [e.name, 1 + e.reply!.companions, e.reply!.children, e.reply!.vegetarians, e.reply!.allergies ?? "", e.guest?.table ?? ""]),
    [head.total, t.yes - t.children, t.children, t.vegetarians, t.kitchenNotes, ""],
  ];
  return csv(rows);
}

/** Una risposta come la vede lo studio: niente esigenze alimentari per persona; il messaggio solo se non lo leggono gli sposi. */
export const forStudio = (r: Reply, shared: boolean): Reply => ({ ...r, vegetarians: 0, allergies: null, kitchen: false, notes: shared ? null : r.notes });

/** File dello studio per catering e tavoli: chi viene e dove siede; per la cucina solo totali ed elenco senza nomi. */
export function cateringStudioCsv(list: Entry[], day: DayKey, head: { name: string; adults: string; children: string; vegetarians: string; table: string; total: string; needs: string }): string {
  const coming = list.filter((e) => statusOn(e, day) === "yes").sort((a, b) => (a.guest?.table ?? "").localeCompare(b.guest?.table ?? "", "it", { numeric: true }) || a.name.localeCompare(b.name, "it"));
  const t = totals(list, day);
  const needs = coming.flatMap((e) => e.reply!.allergies ?? []).sort((a, b) => a.localeCompare(b, "it"));
  return csv([
    [head.table, head.name, head.adults, head.children],
    ...coming.map((e) => [e.guest?.table ?? "", e.name, 1 + e.reply!.companions, e.reply!.children]),
    ["", head.total, t.yes - t.children, t.children],
    [],
    [head.vegetarians, t.vegetarians],
    ...(needs.length ? [[head.needs, needs.length], ...needs.map((n) => ["", n])] : []),
  ]);
}
