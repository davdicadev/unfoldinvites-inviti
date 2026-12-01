import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { productText } from "@/lib/product-text";
import QRCode from "qrcode";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ShareLinks } from "./ShareLinks";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { invitesBaseUrl } from "@/lib/publish/worker-client";
import { createClient } from "@/lib/supabase/server";
import { loadInvitation } from "@/lib/wizard/server";
import "@/styles/wizard.css";

/** La scadenza è la mezzanotte dopo l'ultimo giorno online: si mostra quel giorno. */
function lastOnlineDay(expiresAt: string): Date {
  return new Date(Date.parse(expiresAt) - 60_000);
}

export const metadata: Metadata = { robots: { index: false } };

export default async function PublishedPage({ params }: PageProps<"/[locale]/area/inviti/[id]/pubblicato">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const inv = await loadInvitation(id);
  if (!inv || inv.status !== "published") notFound();
  const supabase = await createClient();
  const { data: row } = await supabase.from("invitations").select("published_slug, pin, expires_at").eq("id", id).single();
  if (!row?.published_slug) notFound();
  const url = `${invitesBaseUrl()}/${row.published_slug}`;
  const display = url.replace(/^https?:\/\//, "");
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#1F2A22", light: "#FFFFFF" } });
  const t = await getTranslations("published");
  const format = await getFormatter();
  const tt = productText(t, inv.template.product);

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <p className="caps">{t("eyebrow")}</p>
          <p className="published__names">{inv.content.couple.partner1} &amp; {inv.content.couple.partner2}</p>
          <h1 id="title" className="title">{tt("title")}</h1>
          <ShareLinks url={url} display={display} shareText={tt("shareText", { url })} emailSubject={tt("emailSubject")} />
          {row.pin ? <p className="small">{t("pin", { pin: row.pin })}</p> : null}
        </section>
        <section className="card published__qr" aria-labelledby="qr-title">
          <div className="published__qr-img" role="img" aria-label={t("qrAlt")} dangerouslySetInnerHTML={{ __html: qr }} />
          <div>
            <h2 id="qr-title" className="serif published__h2">{t("qr")}</h2>
            <p className="small">{t("qrText")}</p>
          </div>
        </section>
        <ul className="panel panel--sage published__facts">
          {row.expires_at ? <li>{tt("until", { date: format.dateTime(lastOnlineDay(row.expires_at), { day: "numeric", month: "long", year: "numeric" }) })}</li> : null}
          <li>{t("edits")}</li>
          <li><a href={`/area/inviti/${id}/offline`} className="link-serif" download>{t("offline")}</a></li>
        </ul>
        <p className="published__actions">
          <a href={url} className="pill pill-dark" target="_blank" rel="noopener">{tt("open")}</a>
          <Link href="/area" className="link-serif">{t("manage")}</Link>
        </p>
      </main>
    </>
  );
}
