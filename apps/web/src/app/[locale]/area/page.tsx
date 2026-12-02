import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link, redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function CustomerArea({ params }: PageProps<"/[locale]/area">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Il proxy protegge già /area: questo controllo è la seconda linea di difesa.
  const user = await getCurrentUser();
  if (!user) redirect({ href: { pathname: "/accedi", query: { next: "/area" } }, locale });

  const t = await getTranslations("area");
  const format = await getFormatter();
  const supabase = await createClient();
  // Le regole del database (RLS) restituiscono solo gli inviti di questo utente.
  const { data: invitations } = await supabase
    .from("invitations")
    .select("id, product, tier, status, slug, published_slug, event_date, event_end_date, templates(name)")
    .order("created_at", { ascending: false });

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <div className="page-head">
          <h1 className="title">{t("title")}</h1>
          <p className="lead">{user!.email} · <Link href="/area/account" className="link-serif">{t("account")}</Link></p>
        </div>
        {invitations && invitations.length > 0 ? (
          <ul className="list">
            {invitations.map((inv) => (
              <li key={inv.id} className="card inv">
                <div className="row-between">
                  <span className={`tag${inv.status === "draft" ? " tag-draft" : inv.status === "archived" ? " tag-archived" : ""}`}>
                    {t(`status.${inv.status}`)}
                  </span>
                  {inv.event_date ? (
                    <span className="small">
                      {inv.event_end_date && inv.event_end_date !== inv.event_date
                        ? format.dateTimeRange(new Date(inv.event_date), new Date(inv.event_end_date), { dateStyle: "long" })
                        : format.dateTime(new Date(inv.event_date), { dateStyle: "long" })}
                    </span>
                  ) : null}
                </div>
                <h2>{inv.templates?.name}</h2>
                <p className="small">
                  {t(`product.${inv.product}`)}
                  {inv.tier ? ` · ${t(`tier.${inv.tier}`)}` : ""}
                </p>
                <p className="small">{inv.published_slug ? `unfoldinvites.com/${inv.published_slug}` : inv.slug ? `unfoldinvites.com/${inv.slug}` : t("noLink")}</p>
                <div className="row inv__actions">
                  <Link href={`/area/inviti/${inv.id}/modifica/giorni`} className="pill pill-sm">{t("edit")}</Link>
                  <Link href={`/area/inviti/${inv.id}/anteprima`} className="link-serif">{t("preview")}</Link>
                  <Link href={`/area/inviti/${inv.id}/pubblica`} className="link-serif">{inv.status === "published" ? t("republish") : t("publish")}</Link>
                  {inv.status === "published" ? <Link href={`/area/inviti/${inv.id}/pubblicato`} className="link-serif">{t("online")}</Link> : null}
                  {inv.status === "published" && inv.tier === "complete" ? <Link href={`/area/inviti/${inv.id}/risposte`} className="link-serif">{t("responses")}</Link> : null}
                  {inv.status === "published" ? <Link href={`/area/inviti/${inv.id}/recensione`} className="link-serif">{t("review")}</Link> : null}
                  <a href={`/area/inviti/${inv.id}/offline`} className="link-serif" download>{t("offline")}</a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="panel-sage notice">{t("empty")}</p>
        )}
        <p className="area__new"><Link href="/catalogo" className="link-serif">+ {t("new")}</Link></p>
      </main>
    </>
  );
}
