import Link from "next/link";
import styles from "./Panel.module.css";

/** Filtri e ricerca nell'indirizzo della pagina: si possono salvare e funzionano senza JavaScript. */
export function Filters({ path, param, value, options, search, placeholder }: { path: string; param: string; value: string; options: Array<[string, string]>; search: string; placeholder: string }) {
  const href = (v: string) => `${path}?${new URLSearchParams({ ...(v && { [param]: v }), ...(search && { q: search }) })}`;
  return (
    <div className={styles.filters}>
      {options.map(([v, label]) => (
        <Link key={v} href={href(v)} aria-current={v === value ? "true" : undefined}>
          {label}
        </Link>
      ))}
      <form action={path} role="search">
        {value && <input type="hidden" name={param} value={value} />}
        <input type="search" name="q" defaultValue={search} placeholder={placeholder} aria-label={placeholder} />
      </form>
    </div>
  );
}

export function Pages({ path, query, page, size, total }: { path: string; query: Record<string, string>; page: number; size: number; total: number }) {
  if (total <= size) return null;
  const href = (p: number) => `${path}?${new URLSearchParams({ ...query, p: String(p) })}`;
  return (
    <nav className={styles.filters} aria-label="Pagine">
      {page > 1 && <Link href={href(page - 1)}>Precedente</Link>}
      <span className={styles.note}>
        Pagina {page} di {Math.ceil(total / size)}
      </span>
      {page * size < total && <Link href={href(page + 1)}>Successiva</Link>}
    </nav>
  );
}
