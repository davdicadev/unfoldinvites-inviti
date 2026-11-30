import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function AdminOverview({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const user = (await getCurrentUser())!;
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;
  const [all, published, freeCodes, applications] = await Promise.all([
    supabase.from("invitations").select("id", count),
    supabase.from("invitations").select("id", count).eq("status", "published"),
    supabase.from("gift_codes").select("code", count).is("used_at", null),
    supabase.from("applications").select("id", count).eq("status", "new"),
  ]);
  const kpis = [
    { label: t("overview.invitations"), value: all.count ?? 0 },
    { label: t("overview.published"), value: published.count ?? 0 },
    { label: t("overview.freeCodes"), value: freeCodes.count ?? 0 },
    { label: t("overview.applications"), value: applications.count ?? 0 },
  ];

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main">
        <p className="caps">{t("eyebrow")}</p>
        <h1 className="title">{t("overview.title")}</h1>
        <p className="small">{t("overview.role", { role: t(`roles.${user.role}`) })}</p>
        <p className="row"><Link href="/admin/codici" className="link-serif">{t("nav.codes")} →</Link>
          {user.role === "admin" ? <Link href="/admin/prezzi" className="link-serif">{t("nav.prices")} →</Link> : null}</p>
        <div className="admin-grid">
          {kpis.map((k) => (
            <div key={k.label} className="card kpi">
              <p className="caps">{k.label}</p>
              <p className="value" data-testid="kpi">{k.value}</p>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
