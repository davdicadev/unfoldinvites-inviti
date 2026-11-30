// D1 finto per i test in Node: un vero SQLite in memoria (node:sqlite) con le stesse migrazioni.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

type Val = string | number | null;

class Stmt {
  constructor(private db: DatabaseSync, private sql: string, private args: Val[] = []) {}
  bind(...args: Val[]) {
    return new Stmt(this.db, this.sql, args.map((a) => (a === undefined ? null : a)));
  }
  async first<T>(): Promise<T | null> {
    return (this.db.prepare(this.sql).get(...this.args) as T) ?? null;
  }
  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.db.prepare(this.sql).all(...this.args) as T[] };
  }
  async run() {
    const r = this.db.prepare(this.sql).run(...this.args);
    return { meta: { changes: Number(r.changes) } };
  }
}

export class MemoryD1 {
  db = new DatabaseSync(":memory:");
  constructor() {
    const dir = path.join(__dirname, "..", "migrations");
    for (const f of readdirSync(dir).sort()) this.db.exec(readFileSync(path.join(dir, f), "utf8"));
  }
  prepare(sql: string) {
    return new Stmt(this.db, sql);
  }
}
