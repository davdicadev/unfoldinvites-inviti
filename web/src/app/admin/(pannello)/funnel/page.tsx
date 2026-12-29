import type { Metadata } from "next";
import Link from "next/link";
import { one } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { requireAdmin } from "@/lib/admin/server";
import { STEPS } from "@/lib/editor/steps";

export const metadata: Metadata = { title: "Funnel dell'editor" };
const RANGES = [30, 90, 365];

/** Dove si fermano le coppie, dalla bozza alla pubblicazione. */
export default async function FunnelPage({ searchParams }: PageProps<"/admin/funnel">) {
  const { supabase } = await requireAdmin();
  const raw = Number(one((await searchParams).giorni));
  const range = RANGES.includes(raw) ? raw : 90;
  const { data } = await supabase.rpc("admin_funnel", { p_days: range });
  const by = Object.fromEntries((data ?? []).map((r) => [r.event, r.n]));
  const hours = data?.find((r) => r.event === "published")?.median_hours;
  const name = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const rows: Array<[string, number]> = [
    ["Bozza creata", by["draft.created"] ?? 0],
    ...STEPS.map((s): [string, number] => [`Passo ${name(s)}`, by[`step.${s}`] ?? 0]),
    ["Pagina Pubblica aperta", by["publish.open"] ?? 0],
    ["Sbloccato con un codice", by.unlocked ?? 0],
    ["Pubblicato", by.published ?? 0],
  ];
  const max = Math.max(1, rows[0][1]);
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">Dalla bozza alla busta</p>
          <h1 className="title">Funnel dell&apos;editor</h1>
        </div>
      </div>
      <nav className={styles.filters} aria-label="Periodo">
        {RANGES.map((d) => (
          <Link key={d} href={`/admin/funnel?giorni=${d}`} aria-current={d === range ? "true" : undefined}>
            Ultimi {d} giorni
          </Link>
        ))}
      </nav>
      <section className={styles.card}>
        <h2>Inviti arrivati a ogni passo</h2>
        <ul className={styles.bars}>
          {rows.map(([label, n]) => (
            <li key={label}>
              <p>
                {label}{" "}
                <strong>
                  {n} · {Math.round((n / max) * 100)}%
                </strong>
              </p>
              <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                <rect className={styles.track} width="100" height="8" />
                <rect className={styles.bar} width={Math.min(100, (n / max) * 100)} height="8" />
              </svg>
            </li>
          ))}
        </ul>
      </section>
      <p className={styles.note}>{hours != null ? `Metà delle coppie pubblica entro ${hours < 48 ? `${Math.max(1, Math.round(hours))} ore` : `${Math.round(hours / 24)} giorni`} dalla bozza.` : "Ancora nessuna pubblicazione nel periodo."} I passi si contano dal 29 dicembre 2026.</p>
    </>
  );
}
