import type { Metadata } from "next";
import { ActionButton, ActionForm } from "@/components/admin/ActionButton";
import { Filters, Pages } from "@/components/admin/Filters";
import { day, one, SOURCE, TIER } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { createCodes, revokeCode } from "@/lib/admin/actions";
import { CODE_FILTERS, codeState, listCodes, type CodeFilter } from "@/lib/admin/codes";
import { requireAdmin } from "@/lib/admin/server";
import { addDays } from "@unfold/templates";
import { todayInRome } from "@/lib/invitations/start-rules";

export const metadata: Metadata = { title: "Codici regalo" };
const SIZE = 50;
const STATE = { liberi: "Libero", usati: "Usato", scaduti: "Scaduto", revocati: "Revocato" };

export default async function CodesPage({ searchParams }: PageProps<"/admin/codici">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const filter = (CODE_FILTERS.includes(one(params.stato) as CodeFilter) ? one(params.stato) : "") as CodeFilter;
  const search = one(params.q).slice(0, 80);
  const page = Math.max(1, Number(one(params.p)) || 1);
  const [{ rows, total }, { data: settings }] = await Promise.all([listCodes(supabase, filter, search, (page - 1) * SIZE, SIZE), supabase.from("launch_settings").select("code_days").maybeSingle()]);
  const query = { ...(filter && { stato: filter }), ...(search && { q: search }) };
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">Pubblicazione senza pagamento</p>
          <h1 className="title">Codici regalo</h1>
        </div>
        <a href={`/api/admin/codici?${new URLSearchParams(query)}`} download>
          Esporta CSV
        </a>
      </div>
      <section className={styles.card}>
        <h2>Nuovi codici</h2>
        <ActionForm action={createCodes} submit="Genera codici">
          <label>
            Versione dell&apos;invito
            <select name="tier" defaultValue="complete">
              <option value="complete">Complete</option>
              <option value="essential">Essential</option>
            </select>
          </label>
          <label>
            Origine
            <select name="source" defaultValue="waitlist">
              <option value="waitlist">Lista d&apos;attesa</option>
              <option value="referral">Referral</option>
              <option value="partner">Partner</option>
            </select>
          </label>
          <label>
            Quanti
            <input type="number" name="count" min={1} max={200} defaultValue={1} required />
          </label>
          <label>
            Validi fino al
            <input type="date" name="expires" min={addDays(todayInRome(), 1)} defaultValue={addDays(todayInRome(), settings?.code_days ?? 90)} required />
          </label>
          <label>
            Nota interna
            <input name="note" maxLength={300} placeholder="Coppie di prova" />
          </label>
        </ActionForm>
        <p className={styles.note}>Ogni codice vale una sola volta. Ogni azione finisce nel registro.</p>
      </section>
      <section className={styles.card}>
        <Filters path="/admin/codici" param="stato" value={filter} options={[["", "Tutti"], ["liberi", "Liberi"], ["usati", "Usati"], ["scaduti", "Scaduti"], ["revocati", "Revocati"]]} search={search} placeholder="Cerca codice o nota" />
        {rows.length ? (
          <div className={styles.wrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Codice</th>
                  <th>Versione</th>
                  <th>Origine</th>
                  <th>Stato</th>
                  <th>Invito</th>
                  <th>Scadenza</th>
                  <th>
                    <span className="sr-only">Azioni</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const state = codeState(c);
                  return (
                    <tr key={c.id}>
                      <td>
                        {c.code}
                        {c.note && <small>{c.note}</small>}
                      </td>
                      <td data-label="Versione">{TIER[c.tier]}</td>
                      <td data-label="Origine">{SOURCE[c.source]}</td>
                      <td data-label="Stato">
                        <span className={`${styles.tag} ${state === "usati" ? styles.good : ""}`}>{STATE[state]}</span>
                        {c.used_at && <small>{day(c.used_at)}</small>}
                      </td>
                      <td data-label="Invito">{c.invitations?.published_slug ?? c.invitations?.slug ?? "–"}</td>
                      <td data-label="Scadenza">{day(new Date(Date.parse(c.expires_at) - 1000).toISOString())}</td>
                      <td>
                        {state === "liberi" && (
                          <ActionButton action={revokeCode.bind(null, c.id)} confirm="Conferma la revoca">
                            Revoca
                          </ActionButton>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.note}>Nessun codice qui.</p>
        )}
        <Pages path="/admin/codici" query={query} page={page} size={SIZE} total={total} />
      </section>
    </>
  );
}
