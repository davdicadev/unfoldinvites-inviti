import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { CodesForm } from "./CodesForm";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

function isPast(iso: string): boolean {
  return Date.parse(iso) <= Date.now();
}

export default async function GiftCodesPage({ params }: PageProps<"/[locale]/admin/codici">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  // I collaboratori vedono i codici (RLS) ma solo l'admin li crea.
  if (!user) notFound();
  const t = await getTranslations("giftCodes");
  const ta = await getTranslations("admin");
  const format = await getFormatter();
  const supabase = await createClient();
  const { data: codes } = await supabase.from("gift_codes")
    .select("code, product, note, expires_at, used_at, created_at")
    .order("created_at", { ascending: false }).limit(100);
  const status = (c: { used_at: string | null; expires_at: string | null }) =>
    c.used_at ? t("usedOn") : c.expires_at && isPast(c.expires_at) ? t("expiredS") : t("free");

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main">
        <nav className="row" aria-label={ta("eyebrow")}>
          <Link href="/admin" className="link-serif">{ta("nav.overview")}</Link>
          <span aria-current="page" className="tag">{ta("nav.codes")}</span>
          {user.role === "admin" ? <Link href="/admin/prezzi" className="link-serif">{ta("nav.prices")}</Link> : null}
        </nav>
        <p className="caps">{t("eyebrow")}</p>
        <h1 className="title">{t("title")}</h1>
        <div className="admin-codes">
          {user.role === "admin" ? <CodesForm /> : null}
          <section className="card" aria-labelledby="list">
            <h2 id="list" className="step__h2 admin-codes__h2">{t("list")}</h2>
            <div className="table-wrap">
              <table className="codes-table">
                <thead><tr><th>{t("code")}</th><th>{t("product")}</th><th>{t("status")}</th><th>{t("noteCol")}</th><th>{t("created")}</th></tr></thead>
                <tbody>
                  {(codes ?? []).map((c) => (
                    <tr key={c.code}>
                      <td className="mono">{c.code}</td>
                      <td>{t(`products.${c.product}`)}</td>
                      <td><span className={`tag${c.used_at ? " tag-archived" : ""}`}>{status(c)}</span></td>
                      <td>{c.note}</td>
                      <td>{format.dateTime(new Date(c.created_at), { day: "numeric", month: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
