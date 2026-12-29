import { sendCode } from "@/lib/admin/actions";
import type { Database } from "@/lib/supabase/database.types";
import { ActionButton } from "./ActionButton";
import { day, DRAFT, SOURCE, wedding } from "./labels";
import styles from "./Panel.module.css";

export type QueueRow = Database["public"]["Functions"]["admin_waitlist"]["Returns"][number];
const CODE: Record<string, string> = { sent: "Codice inviato", used: "Codice usato", revoked: "Codice revocato", expired: "Codice scaduto" };

export function Queue({ rows, full }: { rows: QueueRow[]; full?: boolean }) {
  if (!rows.length) return <p className={styles.note}>Nessuna coppia qui.</p>;
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Coppia</th>
            <th>Matrimonio</th>
            <th>Arrivo</th>
            <th>Amici portati</th>
            <th>Bozza</th>
            {full && <th>Iscritti il</th>}
            <th>
              <span className="sr-only">Azioni</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                {r.name ?? "Senza nome"}
                <small>{r.email}</small>
              </td>
              <td>{wedding(r.wedding_month, r.wedding_year)}</td>
              <td>{r.referred_by ? "Referral" : (SOURCE[r.source ?? "altro"] ?? r.source)}</td>
              <td>{r.friends}</td>
              <td>{DRAFT[r.draft]}</td>
              {full && <td>{day(r.subscribed_at)}</td>}
              <td>
                {r.code_state && (
                  <>
                    <span className={`${styles.tag} ${r.code_state === "used" ? styles.good : ""}`}>{CODE[r.code_state]}</span>{" "}
                  </>
                )}
                {r.code_state !== "used" && <ActionButton action={sendCode.bind(null, r.id)}>{r.code_state === "sent" ? "Rimanda" : "Invia codice"}</ActionButton>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
