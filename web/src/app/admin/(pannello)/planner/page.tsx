import type { Metadata } from "next";
import { ActionButton, ActionForm } from "@/components/admin/ActionButton";
import { day } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { addStudioCredits, approveStudio, suspendStudio } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/server";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Wedding planner" };

const STATE = { pending: "Da approvare", partner: "Partner", suspended: "Sospeso" } as const;
/** Proposta di codice dal nome: "Atelier Lago Eventi" → ATELIERLAGO. */
const suggest = (name: string) => {
  const words = name.normalize("NFD").replace(/[^a-zA-Z0-9 ]/g, "").toUpperCase().split(/\s+/).filter(Boolean);
  return words.reduce((c, w) => (c && (c + w).length > 14 ? c : c + w), "").slice(0, 20);
};

/** Richieste dei planner, inviti partner e sospensioni. */
export default async function PlannersPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.rpc("admin_studios");
  const studios = data ?? [];
  const pending = studios.filter((s) => s.status === "pending");
  const others = studios.filter((s) => s.status !== "pending");
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">Unfold Pro</p>
          <h1 className="title">Wedding planner</h1>
        </div>
      </div>
      <section className={styles.card} aria-labelledby="richieste">
        <h2 id="richieste">Richieste · {pending.length}</h2>
        {!pending.length && <p className={styles.note}>Nessuna richiesta da leggere.</p>}
        {pending.map((s) => (
          <article key={s.id} className={styles.request}>
            <p>
              <strong>{s.name}</strong>
              <br />
              <span className={styles.note}>
                {[s.owner, s.contact_email, s.zone, s.weddings_per_year && `${s.weddings_per_year} matrimoni l'anno`, `arrivata il ${day(s.created_at)}`].filter(Boolean).join(" · ")}
              </span>
              {s.website && (
                <>
                  <br />
                  <a href={s.website} target="_blank" rel="noopener noreferrer nofollow">
                    {s.website}
                  </a>
                </>
              )}
            </p>
            <ActionForm action={approveStudio.bind(null, s.id)} submit="Approva come partner">
              <label>
                Codice partner
                <input name="code" defaultValue={suggest(s.name)} minLength={4} maxLength={20} pattern="[A-Za-z0-9]+" required />
              </label>
              <label>
                Inviti partner compresi nell&apos;accordo
                <input name="credits" type="number" min={0} max={100} defaultValue={0} required />
              </label>
            </ActionForm>
          </article>
        ))}
      </section>
      {others.length > 0 && (
        <section className={styles.card} aria-labelledby="studi">
          <h2 id="studi">Studi · {others.length}</h2>
          <div className={styles.wrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {["Studio", "Stato", "Codice", "Inviti partner", "Matrimoni", "Aggiungi inviti", ""].map((h) => (
                    <th key={h} scope="col">
                      {h || <span className="sr-only">Azioni</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {others.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.name}
                      <small>
                        {s.contact_email}
                        {s.zone && ` · ${s.zone}`}
                      </small>
                    </td>
                    <td data-label="Stato">
                      <span className={cn(styles.tag, s.status === "partner" && styles.good)}>{STATE[s.status]}</span>
                    </td>
                    <td data-label="Codice">
                      <span>{s.partner_code}</span>
                    </td>
                    <td data-label="Inviti partner">
                      <span>
                        {s.credits} di {s.granted}
                      </span>
                    </td>
                    <td data-label="Matrimoni">
                      <span>
                        {s.invitations}, {s.online} online
                      </span>
                    </td>
                    <td data-label="Aggiungi inviti">
                      <ActionForm action={addStudioCredits.bind(null, s.id)} submit="Aggiungi" className={styles.inline}>
                        <label className={styles.count}>
                          <span className="sr-only">Inviti da aggiungere a {s.name}</span>
                          <input name="credits" type="number" min={-100} max={100} defaultValue={1} required />
                        </label>
                      </ActionForm>
                    </td>
                    <td>
                      {s.status === "partner" ? (
                        <ActionButton action={suspendStudio.bind(null, s.id)} confirm="Conferma">
                          Sospendi
                        </ActionButton>
                      ) : (
                        <ActionForm action={approveStudio.bind(null, s.id)} submit="Riattiva" className={styles.inline}>
                          <input type="hidden" name="code" value={s.partner_code ?? suggest(s.name)} />
                          <input type="hidden" name="credits" value={0} />
                        </ActionForm>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
