import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { Link } from "@/i18n/navigation";
import { ilikeAny } from "@/lib/admin/search";
import { createClient } from "@/lib/supabase/server";
import { nowMs } from "@/lib/time";

const FILTERS = ["all", "published", "draft", "suspended", "archived"] as const;
type Filter = (typeof FILTERS)[number];

export default async function AdminInvitations({ params, searchParams }: PageProps<"/[locale]/admin/inviti">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const filter: Filter = typeof sp.stato === "string" && (FILTERS as readonly string[]).includes(sp.stato) ? (sp.stato as Filter) : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const t = await getTranslations("adminInvitations");
  const ta = await getTranslations("admin");
  const format = await getFormatter();
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;
  const monthAgo = new Date(nowMs() - 30 * 86_400_000).toISOString();
  const inMonth = new Date(nowMs() + 30 * 86_400_000).toISOString();

  let query = supabase.from("invitations")
    .select("id, product, tier, template_id, status, slug, published_slug, event_date, event_end_date, expires_at, suspended_at, couple:content->couple")
    .order("updated_at", { ascending: false }).limit(200);
  if (filter === "suspended") query = query.not("suspended_at", "is", null);
  else if (filter !== "all") query = query.eq("status", filter);
  const search = ilikeAny(["slug", "published_slug", "content->couple->>partner1", "content->couple->>partner2"], q);
  if (search) query = query.or(search);

  const [{ data: rows }, all, published, publishedMonth, drafts, expiring, reserved] = await Promise.all([
    query,
    supabase.from("invitations").select("id", count),
    supabase.from("invitations").select("id", count).eq("status", "published"),
    supabase.from("invitations").select("id", count).eq("status", "published").gte("published_at", monthAgo),
    supabase.from("invitations").select("id", count).eq("status", "draft"),
    supabase.from("invitations").select("id", count).eq("status", "published").lte("expires_at", inMonth),
    supabase.from("reserved_slugs").select("slug", count),
  ]);
  const kpis = [
    { label: t("kpi.published"), value: published.count ?? 0, note: t("kpi.lastMonth", { n: publishedMonth.count ?? 0 }) },
    { label: t("kpi.drafts"), value: drafts.count ?? 0, note: t("kpi.total", { n: all.count ?? 0 }) },
    { label: t("kpi.expiring"), value: expiring.count ?? 0, note: t("kpi.expiringNote") },
    { label: t("kpi.reserved"), value: reserved.count ?? 0, note: t("kpi.reservedNote") },
  ];
  const day = (d: string | null) => (d ? format.dateTime(new Date(`${d}T12:00:00`), { day: "numeric", month: "short", year: "numeric" }) : "—");
  const tag = (r: { status: string; suspended_at: string | null }) =>
    r.suspended_at ? ["tag tag-danger", t("statuses.suspended")] : [r.status === "published" ? "tag tag-ok" : r.status === "draft" ? "tag tag-new" : "tag tag-archived", t(`statuses.${r.status}`)];

  return (
    <>
      <div className="admin-head">
        <div>
          <p className="caps">{t("eyebrow", { n: all.count ?? 0 })}</p>
          <h1 className="title">{t("title")}</h1>
        </div>
      </div>
      <div className="admin-kpis">
        {kpis.map((k) => (
          <div key={k.label} className="admin-kpi"><p className="caps">{k.label}</p><p className="admin-kpi__value">{k.value}</p><p className="admin-kpi__note">{k.note}</p></div>
        ))}
      </div>
      <section className="admin-card" aria-label={t("title")}>
        <div className="admin-tools">
          <form role="search" action="" method="get">
            <input type="hidden" name="stato" value={filter} />
            <input className="admin-search" type="search" name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} />
          </form>
          <nav className="admin-tabs" aria-label={t("filter")}>
            {FILTERS.map((f) => (
              <Link key={f} href={{ pathname: "/admin/inviti", query: { stato: f } }} aria-current={f === filter ? "page" : undefined}>{t(`filters.${f}`)}</Link>
            ))}
          </nav>
        </div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th>{t("couple")}</th><th>{t("envelope")}</th><th>{t("product")}</th><th>{t("link")}</th><th>{t("status")}</th><th>{t("party")}</th><th>{t("until")}</th></tr></thead>
            <tbody>
              {(rows ?? []).map((r) => {
                const couple = r.couple as { partner1?: string; partner2?: string } | null;
                const [cls, label] = tag(r);
                const product = r.product === "invitation" ? (r.tier === "essential" ? "Essential" : "Complete") : ta(`products.${r.product}`);
                return (
                  <tr key={r.id} data-testid="admin-invitation">
                    <td><Link href={`/admin/inviti/${r.id}`}>{couple ? `${couple.partner1} e ${couple.partner2}` : "—"}</Link></td>
                    <td>{getTemplate(r.template_id)?.name ?? r.template_id}</td>
                    <td>{product}</td>
                    <td className="mono">{r.published_slug ?? r.slug ? `/${r.published_slug ?? r.slug}` : "—"}</td>
                    <td><span className={cls}>{label}</span></td>
                    <td>{r.event_end_date && r.event_end_date !== r.event_date ? `${day(r.event_date)} – ${day(r.event_end_date)}` : day(r.event_date)}</td>
                    <td>{r.expires_at ? format.dateTime(new Date(Date.parse(r.expires_at) - 60_000), { day: "numeric", month: "short", year: "numeric" }) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows?.length ? <p className="admin-empty">{t("empty")}</p> : null}
        </div>
      </section>
    </>
  );
}
