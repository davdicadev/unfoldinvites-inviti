import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { CodesForm } from "./CodesForm";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ilikeAny } from "@/lib/admin/search";
import { createClient } from "@/lib/supabase/server";
import { nowMs } from "@/lib/time";

const FILTERS = ["all", "free", "used"] as const;
type Filter = (typeof FILTERS)[number];

export default async function GiftCodesPage({ params, searchParams }: PageProps<"/[locale]/admin/codici">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  // I collaboratori vedono i codici (RLS) ma solo l'admin li crea.
  if (!user) notFound();
  const sp = await searchParams;
  const filter: Filter = typeof sp.stato === "string" && (FILTERS as readonly string[]).includes(sp.stato) ? (sp.stato as Filter) : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const t = await getTranslations("giftCodes");
  const format = await getFormatter();
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;

  let query = supabase.from("gift_codes")
    .select("code, product, note, expires_at, used_at, created_at, invitation:invitations!gift_codes_used_for_fkey(published_slug, slug)")
    .order("created_at", { ascending: false }).limit(300);
  if (filter === "free") query = query.is("used_at", null);
  if (filter === "used") query = query.not("used_at", "is", null);
  const search = ilikeAny(["code", "note"], q);
  if (search) query = query.or(search);
  const [{ data: codes }, all, free, used] = await Promise.all([
    query,
    supabase.from("gift_codes").select("code", count),
    supabase.from("gift_codes").select("code", count).is("used_at", null),
    supabase.from("gift_codes").select("code", count).not("used_at", "is", null),
  ]);
  const n = { all: all.count ?? 0, free: free.count ?? 0, used: used.count ?? 0 };
  const expired = (iso: string | null) => !!iso && Date.parse(iso) <= nowMs();
  const status = (c: { used_at: string | null; expires_at: string | null }) =>
    c.used_at ? ["tag tag-archived", t("usedOn")] : expired(c.expires_at) ? ["tag tag-danger", t("expiredS")] : ["tag tag-ok", t("free")];

  return (
    <>
      <div className="admin-head">
        <div><p className="caps">{t("eyebrow")}</p><h1 className="title">{t("title")}</h1></div>
        <div className="admin-head__actions">
          <a className="pill pill-outline pill-sm" href={`/admin/codici/export?stato=${filter}`} download>{t("export")}</a>
        </div>
      </div>
      <div className="admin-codes">
        {user.role === "admin" ? <CodesForm /> : null}
        <section className="admin-card" aria-labelledby="list">
          <h2 id="list" className="visually-hidden">{t("list")}</h2>
          <div className="admin-tools">
            <form role="search" action="" method="get">
              <input type="hidden" name="stato" value={filter} />
              <input className="admin-search" type="search" name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} />
            </form>
            <nav className="admin-tabs" aria-label={t("filter")}>
              {FILTERS.map((f) => (
                <Link key={f} href={{ pathname: "/admin/codici", query: { stato: f } }} aria-current={f === filter ? "page" : undefined}>{t(`filters.${f}`)} {n[f]}</Link>
              ))}
            </nav>
          </div>
          <div className="table-wrap">
            <table className="admin-table codes-table">
              <thead><tr><th>{t("code")}</th><th>{t("product")}</th><th>{t("status")}</th><th>{t("invitation")}</th><th>{t("usedAt")}</th><th>{t("noteCol")}</th></tr></thead>
              <tbody>
                {(codes ?? []).map((c) => {
                  const [cls, label] = status(c);
                  const inv = c.invitation as { published_slug: string | null; slug: string | null } | null;
                  return (
                    <tr key={c.code} data-testid="code-row">
                      <td className="mono">{c.code}</td>
                      <td>{t(`products.${c.product}`)}</td>
                      <td><span className={cls}>{label}</span></td>
                      <td className="mono">{inv ? (inv.published_slug ?? inv.slug ?? "—") : "—"}</td>
                      <td>{c.used_at ? format.dateTime(new Date(c.used_at), { day: "numeric", month: "short" }) : "—"}</td>
                      <td>{c.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!codes?.length ? <p className="admin-empty">{t("empty")}</p> : null}
          </div>
        </section>
      </div>
    </>
  );
}
