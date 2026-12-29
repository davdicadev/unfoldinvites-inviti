import type { Metadata } from "next";
import styles from "@/components/admin/Panel.module.css";
import { requireAdmin } from "@/lib/admin/server";

export const metadata: Metadata = { title: "Referral" };

export default async function ReferralPage() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.rpc("admin_referrals");
  const rows = data ?? [];
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">Chi ha portato chi</p>
          <h1 className="title">Referral</h1>
        </div>
      </div>
      <section className={styles.card}>
        {rows.length ? (
          <div className={styles.wrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Chi invita</th>
                  <th>Amici confermati</th>
                  <th>Con un codice</th>
                  <th>Chi è arrivato</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code}>
                    <td>
                      {r.referrer ?? "Sconosciuto"}
                      <small>{r.code}</small>
                    </td>
                    <td data-label="Amici confermati">{r.friends}</td>
                    <td data-label="Con un codice">{r.with_code}</td>
                    <td data-label="Chi è arrivato">
                      {r.friend_names.slice(0, 8).join(", ")}
                      {r.friend_names.length > 8 && ` e altri ${r.friend_names.length - 8}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.note}>Ancora nessuna coppia arrivata da un link regalo.</p>
        )}
      </section>
    </>
  );
}
