import Link from "next/link";
import { ActionForm, AssignSeats } from "@/components/admin/ActionButton";
import { shortDay, SOURCE } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { Queue } from "@/components/admin/Queue";
import { assignSeats, saveSettings } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/server";

type Overview = {
  signups: number;
  thisWeek: number;
  referred: number;
  assigned: number;
  used: number;
  published: number;
  weeks: Array<{ start: string; n: number }>;
  sources: Array<{ name: string; n: number }>;
  reviews: number;
  settings: { seats: number; referral_goal: number; code_days: number };
};

/** D4-Admin: panoramica di lancio. */
export default async function OverviewPage() {
  const { supabase } = await requireAdmin();
  const [{ data }, { data: queue }] = await Promise.all([supabase.rpc("admin_overview"), supabase.rpc("admin_waitlist", { p_waiting: true, p_search: "", p_limit: 10, p_offset: 0 })]);
  const o = data as unknown as Overview | null;
  if (!o) return <p className={styles.note}>Numeri non disponibili: ricaricate la pagina.</p>;
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const maxWeek = Math.max(1, ...o.weeks.map((w) => w.n));
  const maxSource = Math.max(1, ...o.sources.map((s) => s.n));
  const waiting = queue?.[0]?.total ?? 0;
  const kpis = [
    ["Iscritti in lista", o.signups, `+${o.thisWeek} questa settimana`],
    ["Codici assegnati", o.assigned, `su ${o.settings.seats} posti di lancio`],
    ["Inviti pubblicati", o.published, `${o.used} codici usati`],
    ["Arrivati da referral", `${pct(o.referred, o.signups)}%`, `obiettivo ${o.settings.referral_goal}%`],
  ] as const;

  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">{Math.max(0, o.settings.seats - o.assigned)} posti ancora liberi</p>
          <h1 className="title">Come va il lancio</h1>
        </div>
        <AssignSeats action={assignSeats} waiting={waiting} />
      </div>
      {o.reviews > 0 && (
        <p className={styles.note}>
          <Link href="/admin/pareri">
            {o.reviews === 1 ? "C'è un parere" : `Ci sono ${o.reviews} pareri`} da leggere
          </Link>
        </p>
      )}

      <div className={styles.kpis}>
        {kpis.map(([label, value, note]) => (
          <div key={label} className={`${styles.card} ${styles.kpi}`}>
            {label}
            <strong>{value}</strong>
            <span>{note}</span>
          </div>
        ))}
      </div>

      <div className={styles.two}>
        <section className={styles.card}>
          <h2>Iscritti in lista, per settimana</h2>
          <ol className={styles.weeks}>
            {o.weeks.map((w) => (
              <li key={w.start}>
                <strong>{w.n}</strong>
                <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">
                  <rect className={w.n ? styles.bar : styles.track} width="10" y={100 - Math.max(3, (w.n / maxWeek) * 100)} height="100" />
                </svg>
                dal {shortDay(w.start)}
              </li>
            ))}
          </ol>
        </section>
        <section className={styles.card}>
          <h2>Da dove arrivano</h2>
          {o.sources.length ? (
            <ul className={styles.bars}>
              {o.sources.map((s) => (
                <li key={s.name}>
                  <p>
                    {SOURCE[s.name] ?? s.name} <strong>{s.n}</strong>
                  </p>
                  <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                    <rect className={styles.track} width="100" height="8" />
                    <rect className={styles.bar} width={(s.n / maxSource) * 100} height="8" />
                  </svg>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.note}>Ancora nessun iscritto.</p>
          )}
        </section>
      </div>

      <section className={styles.card}>
        <h2>In attesa di un posto</h2>
        <Queue rows={queue ?? []} />
        {waiting > 10 && (
          <p className={styles.note}>
            <Link href="/admin/lista?vista=coda">Vedi tutte le {waiting} coppie</Link>
          </p>
        )}
      </section>

      <section className={styles.card}>
        <h2>Impostazioni del lancio</h2>
        <ActionForm action={saveSettings} submit="Salva">
          <label>
            Posti di lancio
            <input type="number" name="seats" min={0} defaultValue={o.settings.seats} required />
          </label>
          <label>
            Obiettivo referral (%)
            <input type="number" name="referral_goal" min={0} max={100} defaultValue={o.settings.referral_goal} required />
          </label>
          <label>
            Durata dei codici (giorni)
            <input type="number" name="code_days" min={1} max={730} defaultValue={o.settings.code_days} required />
          </label>
        </ActionForm>
      </section>
    </>
  );
}
