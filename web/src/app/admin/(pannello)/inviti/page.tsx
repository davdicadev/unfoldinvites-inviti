import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/ActionButton";
import { Filters, Pages } from "@/components/admin/Filters";
import { day, one, TIER } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { republish } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/server";
import { inviteUrl } from "@/lib/publish/url";

export const metadata: Metadata = { title: "Inviti pubblicati" };
const SIZE = 50;
const STATE: Record<string, string> = { online: "Online", unlocked: "Sbloccato", draft: "Bozza", expired: "Concluso" };

/** Mai le risposte degli ospiti: qui non ci sono, e il database non le dà all'admin. */
export default async function InvitationsPage({ searchParams }: PageProps<"/admin/inviti">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const filter = one(params.stato) in STATE || one(params.stato) === "all" ? one(params.stato) : "online";
  const search = one(params.q).slice(0, 80);
  const page = Math.max(1, Number(one(params.p)) || 1);
  const { data } = await supabase.rpc("admin_invitations", { p_filter: filter, p_search: search, p_limit: SIZE, p_offset: (page - 1) * SIZE });
  const { data: gone, count: goneCount } = await supabase.from("deleted_accounts").select("id, deleted_at, registered_at, invitations, published", { count: "exact" }).order("deleted_at", { ascending: false }).limit(20);
  const rows = data ?? [];
  const total = rows[0]?.total ?? 0;
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">{total === 1 ? "1 invito" : `${total} inviti`}</p>
          <h1 className="title">Inviti pubblicati</h1>
        </div>
      </div>
      <section className={styles.card}>
        <Filters path="/admin/inviti" param="stato" value={filter} options={[["online", "Online"], ["unlocked", "Sbloccati"], ["draft", "Bozze"], ["expired", "Conclusi"], ["all", "Tutti"]]} search={search} placeholder="Cerca coppia o link" />
        {rows.length ? (
          <div className={styles.wrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Coppia</th>
                  <th>Busta</th>
                  <th>Link</th>
                  <th>Stato</th>
                  <th>Festa</th>
                  <th>Online fino al</th>
                  <th>
                    <span className="sr-only">Azioni</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.couple || "Senza nomi"}</td>
                    <td data-label="Busta">
                      {r.template}
                      <small>{TIER[r.tier]}</small>
                    </td>
                    <td data-label="Link">
                      {r.slug && r.state === "online" ? (
                        <a href={inviteUrl(r.slug)} target="_blank" rel="noopener">
                          {r.slug}
                        </a>
                      ) : (
                        (r.slug ?? "–")
                      )}
                    </td>
                    <td data-label="Stato">
                      <span className={`${styles.tag} ${r.state === "online" ? styles.good : ""}`}>{STATE[r.state]}</span>
                    </td>
                    <td data-label="Festa">
                      {day(r.event_date)}
                      <small>{r.days === 1 ? "1 giorno" : `${r.days} giorni`}</small>
                    </td>
                    <td data-label="Online fino al">{day(r.expires_at)}</td>
                    <td>
                      <span className={styles.action}>
                        <a href={`/app/inviti/${r.id}/anteprima`} target="_blank" rel="noopener">
                          Anteprima
                        </a>
                        {r.can_republish && (
                          <ActionButton action={republish.bind(null, r.id)} confirm="Conferma">
                            Ripubblica
                          </ActionButton>
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.note}>Nessun invito qui.</p>
        )}
        <Pages path="/admin/inviti" query={{ stato: filter, ...(search && { q: search }) }} page={page} size={SIZE} total={total} />
      </section>
      <p className={styles.note}>&ldquo;Ripubblica&rdquo; rigenera la pagina con gli ultimi contenuti che gli sposi hanno pubblicato, senza toccare la loro bozza. Le foto private e le risposte degli ospiti non si vedono da qui.</p>
      <section className={styles.card} aria-labelledby="account-eliminati">
        <h2 id="account-eliminati">Account eliminati{goneCount ? `: ${goneCount}` : ""}</h2>
        {gone?.length ? (
          <div className={styles.wrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Eliminato il</th>
                  <th>Iscritto dal</th>
                  <th>Inviti cancellati</th>
                  <th>Di cui pubblicati</th>
                </tr>
              </thead>
              <tbody>
                {gone.map((g) => (
                  <tr key={g.id}>
                    <td>{day(g.deleted_at)}</td>
                    <td data-label="Iscritto dal">{day(g.registered_at)}</td>
                    <td data-label="Inviti cancellati">{g.invitations}</td>
                    <td data-label="Di cui pubblicati">{g.published}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.note}>Nessun account eliminato.</p>
        )}
        <p className={styles.note}>Senza email né nomi: chi elimina l&apos;account ha diritto a non lasciare dati personali.</p>
      </section>
    </>
  );
}
