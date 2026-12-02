/** Frase leggibile per una voce del registro (attività di oggi nella panoramica). */
type T = (key: never, values?: never) => string;

export function describeAudit(t: T, action: string, details: Record<string, unknown> | null): string {
  const tt = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const has = (t as unknown as { has: (k: string) => boolean }).has;
  const d = details ?? {};
  const values: Record<string, string | number> = {
    names: String(d.names ?? ""),
    code: String(d.code ?? ""),
    slug: String(d.slug ?? ""),
    count: Number(d.count ?? 0),
    title: String(d.title ?? d.name ?? ""),
  };
  const key = `audit.${action.replace(/\./g, "_")}`;
  return has(key) ? tt(key, values) : action;
}
