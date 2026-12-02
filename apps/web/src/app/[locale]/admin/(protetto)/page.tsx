import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { nowMs } from "@/lib/time";
import { describeAudit } from "@/lib/admin/audit";

const STEPS = ["template", "email", "code", "giorni", "pagine", "foto", "musica", "lingue", "link", "anteprima", "pubblicato"] as const;
const RANGES = { "7": 7, "30": 30, tutto: null } as const;
type Range = keyof typeof RANGES;

export default async function AdminOverview({ params, searchParams }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const range: Range = typeof sp.periodo === "string" && sp.periodo in RANGES ? (sp.periodo as Range) : "30";
  const days = RANGES[range];
  const since = days ? new Date(nowMs() - days * 86_400_000).toISOString() : "1970-01-01T00:00:00Z";
  const weekAgo = new Date(nowMs() - 7 * 86_400_000).toISOString();
  const t = await getTranslations("admin");
  const format = await getFormatter();
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;

  const startOfDay = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Rome" }));
  startOfDay.setHours(0, 0, 0, 0);
  const pending = (await supabase.rpc("admin_pending_draft_deletions")).data ?? 0;
  const [published, publishedWeek, drafts, clicks, clicksWeek, codesUsed, codesAll, funnel, clickRows, feed] = await Promise.all([
    supabase.from("invitations").select("id", count).eq("status", "published"),
    supabase.from("invitations").select("id", count).eq("status", "published").gte("published_at", weekAgo),
    supabase.from("invitations").select("id", count).eq("status", "draft").gte("updated_at", since),
    supabase.from("waitlist_events").select("id", count).gte("created_at", since),
    supabase.from("waitlist_events").select("id", count).gte("created_at", weekAgo),
    supabase.from("gift_codes").select("code", count).not("used_at", "is", null),
    supabase.from("gift_codes").select("code", count),
    supabase.rpc("admin_funnel", { p_days: days as number }),
    supabase.from("waitlist_events").select("product, tier, template_id").gte("created_at", since).limit(5000),
    supabase.from("audit_log").select("id, action, target_id, details, created_at").gte("created_at", new Date(nowMs() - 86_400_000).toISOString())
      .order("created_at", { ascending: false }).limit(12),
  ]);

  const byStep = new Map<string, number>();
  for (const r of funnel.data ?? []) byStep.set(r.step, (byStep.get(r.step) ?? 0) + Number(r.total));
  const max = Math.max(1, ...STEPS.map((s) => byStep.get(s) ?? 0));
  const groups = new Map<string, { product: string; tier: string | null; template: string | null; n: number }>();
  for (const r of clickRows.data ?? []) {
    const key = `${r.product}|${r.tier ?? ""}|${r.template_id ?? ""}`;
    const g = groups.get(key) ?? { product: r.product, tier: r.tier, template: r.template_id, n: 0 };
    g.n++;
    groups.set(key, g);
  }
  const clickTable = [...groups.values()].sort((a, b) => b.n - a.n).slice(0, 8);
  const productName = (p: string, tier: string | null) => (p === "invitation" ? (tier === "essential" ? "Essential" : "Complete") : t(`products.${p}`));

  const kpis = [
    { label: t("overview.published"), value: String(published.count ?? 0), note: t("overview.thisWeek", { n: publishedWeek.count ?? 0 }) },
    { label: t("overview.drafts"), value: String(drafts.count ?? 0), note: pending ? t("overview.pendingDeletion", { n: pending }) : t(`overview.range.${range}`) },
    { label: t("overview.clicks"), value: String(clicks.count ?? 0), note: t("overview.thisWeek", { n: clicksWeek.count ?? 0 }) },
    { label: t("overview.codesUsed"), value: `${codesUsed.count ?? 0} / ${codesAll.count ?? 0}`, note: t("overview.codesFree", { n: (codesAll.count ?? 0) - (codesUsed.count ?? 0) }) },
  ];

  return (
    <>
      <div className="admin-head">
        <div>
          <p className="caps">{format.dateTime(new Date(), { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="title">{t("overview.title")}</h1>
        </div>
        <nav className="admin-tabs" aria-label={t("overview.period")}>
          {(Object.keys(RANGES) as Range[]).map((r) => (
            <Link key={r} href={{ pathname: "/admin", query: { periodo: r } }} aria-current={r === range ? "page" : undefined}>{t(`overview.rangeTab.${r}`)}</Link>
          ))}
        </nav>
      </div>
      <div className="admin-kpis">
        {kpis.map((k) => (
          <div key={k.label} className="admin-kpi">
            <p className="caps">{k.label}</p>
            <p className="admin-kpi__value" data-testid="kpi">{k.value}</p>
            <p className="admin-kpi__note">{k.note}</p>
          </div>
        ))}
      </div>
      <div className="admin-cols">
        <section className="admin-card" aria-labelledby="funnel">
          <div className="admin-card__head">
            <h2 id="funnel" className="admin-card__title">{t("overview.funnel")}</h2>
            <span className="small">{t(`overview.range.${range}`)}</span>
          </div>
          <ol className="funnel" data-testid="funnel">
            {STEPS.map((s) => {
              const n = byStep.get(s) ?? 0;
              return (
                <li key={s} data-step={s}>
                  <span>{t(`overview.steps.${s}`)}</span>
                  <svg className="funnel__bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width={(n / max) * 100} height="10" rx="5" /></svg>
                  <span className="funnel__n">{n}</span>
                </li>
              );
            })}
          </ol>
          <p className="small mt-s">{t("overview.funnelNote")}</p>
        </section>
        <div className="admin-stack">
          <section className="admin-card" aria-labelledby="clicks">
            <h2 id="clicks" className="admin-card__title">{t("overview.clicksTitle")}</h2>
            {clickTable.length ? (
              <table className="admin-table" data-testid="clicks">
                <thead><tr><th>{t("overview.product")}</th><th>{t("overview.envelope")}</th><th className="admin-num">{t("overview.clickCol")}</th></tr></thead>
                <tbody>
                  {clickTable.map((g) => (
                    <tr key={`${g.product}${g.tier}${g.template}`}>
                      <td>{productName(g.product, g.tier)}</td>
                      <td>{g.template ? (getTemplate(g.template)?.name ?? g.template) : "—"}</td>
                      <td className="admin-num">{g.n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="admin-empty">{t("overview.noClicks")}</p>}
          </section>
          <section className="admin-card admin-card--sage" aria-labelledby="today">
            <h2 id="today" className="admin-card__title">{t("overview.today")}</h2>
            {feed.data?.length ? (
              <ul className="feed">
                {feed.data.map((e) => (
                  <li key={e.id}>
                    <time dateTime={e.created_at}>{format.dateTime(new Date(e.created_at), { hour: "2-digit", minute: "2-digit" })}</time>
                    <span>{describeAudit(t, e.action, e.details as Record<string, unknown>)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="small">{t("overview.quiet")}</p>}
          </section>
        </div>
      </div>
    </>
  );
}
