import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/ActionButton";
import { Filters, Pages } from "@/components/admin/Filters";
import { one } from "@/components/admin/labels";
import styles from "@/components/admin/Panel.module.css";
import { Queue } from "@/components/admin/Queue";
import { syncWaitlist } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/server";

export const metadata: Metadata = { title: "Lista d'attesa" };
const SIZE = 50;

export default async function WaitlistPage({ searchParams }: PageProps<"/admin/lista">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const view = one(params.vista) === "coda" ? "coda" : "";
  const search = one(params.q).slice(0, 80);
  const page = Math.max(1, Number(one(params.p)) || 1);
  const { data } = await supabase.rpc("admin_waitlist", { p_waiting: view === "coda", p_search: search, p_limit: SIZE, p_offset: (page - 1) * SIZE });
  const total = data?.[0]?.total ?? 0;
  return (
    <>
      <div className={styles.head}>
        <div>
          <p className="eyebrow">{total} coppie</p>
          <h1 className="title">Lista d&apos;attesa</h1>
        </div>
        <ActionButton action={syncWaitlist}>Aggiorna da Brevo</ActionButton>
      </div>
      <section className={styles.card}>
        <Filters path="/admin/lista" param="vista" value={view} options={[["", "Tutti"], ["coda", "In attesa di un posto"]]} search={search} placeholder="Cerca nome o email" />
        <Queue rows={data ?? []} full />
        <Pages path="/admin/lista" query={{ ...(view && { vista: view }), ...(search && { q: search }) }} page={page} size={SIZE} total={total} />
      </section>
    </>
  );
}
