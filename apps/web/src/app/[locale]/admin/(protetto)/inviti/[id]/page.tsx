import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { invitesBaseUrl } from "@/lib/publish/worker-client";
import { createClient } from "@/lib/supabase/server";
import { SuspendForm } from "./SuspendForm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminInvitation({ params }: PageProps<"/[locale]/admin/inviti/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!UUID.test(id)) notFound();
  const t = await getTranslations("adminInvitations");
  const ta = await getTranslations("admin");
  const format = await getFormatter();
  const user = (await getCurrentUser())!;
  const supabase = await createClient();
  const { data: inv } = await supabase.from("invitations")
    .select("id, owner_id, product, tier, template_id, status, slug, published_slug, slug_changes, languages, event_date, event_end_date, published_at, expires_at, suspended_at, suspended_reason, updated_at, created_at, pin, couple:content->couple")
    .eq("id", id).maybeSingle();
  if (!inv) notFound();
  const { data: owner } = await supabase.from("profiles").select("email").eq("id", inv.owner_id).maybeSingle();
  const couple = inv.couple as { partner1?: string; partner2?: string } | null;
  const when = (iso: string | null) => (iso ? format.dateTime(new Date(iso), { day: "numeric", month: "long", year: "numeric" }) : "—");
  const product = inv.product === "invitation" ? `${ta("products.invitation")} ${inv.tier === "essential" ? "Essential" : "Complete"}` : ta(`products.${inv.product}`);
  const url = inv.published_slug ? `${invitesBaseUrl()}/${inv.published_slug}` : null;

  return (
    <>
      <Link href="/admin/inviti" className="link-serif">‹ {t("back")}</Link>
      <div className="admin-head mt-s">
        <div>
          <p className="caps">{product}</p>
          <h1 className="title">{couple ? `${couple.partner1} e ${couple.partner2}` : t("untitled")}</h1>
        </div>
        <div className="admin-head__actions">
          {url && !inv.suspended_at ? <a className="pill pill-outline" href={url} target="_blank" rel="noopener">{t("openLink")}</a> : null}
        </div>
      </div>
      <div className="admin-cols">
        <section className="admin-card" aria-labelledby="details">
          <h2 id="details" className="admin-card__title">{t("details")}</h2>
          <dl className="detail-list">
            <dt>{t("status")}</dt><dd>{inv.suspended_at ? t("statuses.suspended") : t(`statuses.${inv.status}`)}</dd>
            <dt>{t("owner")}</dt><dd>{owner?.email ?? "—"}</dd>
            <dt>{t("envelope")}</dt><dd>{getTemplate(inv.template_id)?.name ?? inv.template_id}</dd>
            <dt>{t("link")}</dt><dd className="mono">{inv.published_slug ?? inv.slug ?? "—"}</dd>
            <dt>{t("slugChanges")}</dt><dd>{inv.slug_changes} / 5</dd>
            <dt>{t("languages")}</dt><dd>{(inv.languages ?? []).join(" · ").toUpperCase()}</dd>
            <dt>{t("party")}</dt><dd>{inv.event_date ? when(`${inv.event_date}T12:00:00`) : "—"}{inv.event_end_date && inv.event_end_date !== inv.event_date ? ` – ${when(`${inv.event_end_date}T12:00:00`)}` : ""}</dd>
            <dt>{t("publishedAt")}</dt><dd>{when(inv.published_at)}</dd>
            <dt>{t("until")}</dt><dd>{inv.expires_at ? when(new Date(Date.parse(inv.expires_at) - 60_000).toISOString()) : "—"}</dd>
            <dt>{t("pin")}</dt><dd>{inv.pin ? t("pinOn") : t("pinOff")}</dd>
            <dt>{t("createdAt")}</dt><dd>{when(inv.created_at)}</dd>
          </dl>
          {inv.suspended_at ? (
            <p className="detail-quote" data-testid="suspended">{t("suspendedOn", { date: when(inv.suspended_at) })}{inv.suspended_reason ? ` — ${inv.suspended_reason}` : ""}</p>
          ) : null}
          {user.role === "admin" && inv.status === "published" ? (
            <>
              <h3 className="step__h2 mt-m">{inv.suspended_at ? t("restoreTitle") : t("suspendTitle")}</h3>
              <p className="small">{inv.suspended_at ? t("restoreHint") : t("suspendHint")}</p>
              <SuspendForm id={inv.id} suspended={!!inv.suspended_at} />
            </>
          ) : null}
        </section>
        <section className="admin-card" aria-labelledby="preview">
          <h2 id="preview" className="admin-card__title">{t("preview")}</h2>
          <p className="small mb-s">{t("previewHint")}</p>
          <iframe className="admin-frame" title={t("preview")} src={`/frame/invito/${inv.id}?open=1`} />
        </section>
      </div>
    </>
  );
}
