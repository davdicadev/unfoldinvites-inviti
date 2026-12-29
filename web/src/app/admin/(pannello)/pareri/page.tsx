import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/ActionButton";
import { day, one } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { setReview } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/server";

export const metadata: Metadata = { title: "Pareri" };
const STATE = { pending: "Da leggere", approved: "Approvati", rejected: "Non usati" } as const;

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/pareri">) {
  const { supabase } = await requireAdmin();
  const raw = one((await searchParams).stato);
  const status = (raw in STATE ? raw : "pending") as keyof typeof STATE;
  const { data } = await supabase.from("reviews").select("id, body, consent_publish, consent_at, gifted_disclosure, created_at, invitations(content)").eq("status", status).eq("kind", "text").order("created_at", { ascending: false }).limit(200);
  const rows = data ?? [];
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">Cosa dicono le coppie</p>
          <h1 className="title">Pareri</h1>
        </div>
      </div>
      <nav className={styles.filters} aria-label="Stato">
        <Tabs current={status} />
      </nav>
      {rows.map((r) => {
        const couple = (r.invitations?.content as { couple?: { partner1?: string; partner2?: string } } | null)?.couple;
        return (
          <article key={r.id} className={styles.card}>
            <strong>{couple ? `${couple.partner1} & ${couple.partner2}` : "Invito cancellato"}</strong>
            <p className={styles.review}>{r.body}</p>
            <p className={styles.note}>
              {r.consent_publish ? `Consenso alla pubblicazione dato il ${day(r.consent_at)}` : "Senza consenso: non si può usare"}
              {r.gifted_disclosure && " · da indicare: invito ricevuto in regalo"}
            </p>
            <span className={styles.action}>
              {status !== "approved" && r.consent_publish && (
                <ActionButton action={setReview.bind(null, r.id, "approved")} variant="primary">
                  Approva
                </ActionButton>
              )}
              {status !== "rejected" && <ActionButton action={setReview.bind(null, r.id, "rejected")}>Non usare</ActionButton>}
            </span>
          </article>
        );
      })}
      {!rows.length && <p className={styles.note}>Nessun parere qui.</p>}
    </>
  );
}

function Tabs({ current }: { current: string }) {
  return Object.entries(STATE).map(([v, label]) => (
    <Link key={v} href={`/admin/pareri?stato=${v}`} aria-current={v === current ? "true" : undefined}>
      {label}
    </Link>
  ));
}
