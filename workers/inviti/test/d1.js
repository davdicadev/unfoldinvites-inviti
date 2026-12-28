// D1 finto per i test: stesse chiamate del binding, su SQLite in memoria (node:sqlite).
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";

const DIR = new URL("../migrations/", import.meta.url);

export function fakeD1() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync(DIR).sort()) db.exec(readFileSync(new URL(f, DIR), "utf8"));
  const statement = (sql, args = []) => ({
    bind: (...a) => statement(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  });
  return { prepare: (sql) => statement(sql), rows: (sql, ...a) => db.prepare(sql).all(...a) };
}
