import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CopyLink } from "@/components/pro/CopyLink";
import { GiftCode } from "@/components/pro/GiftCode";
import { PageHead } from "@/components/pro/PageHead";
import styles from "@/components/pro/Pro.module.css";
import { dateLabel, whenLabel } from "@/lib/pro/format";
import { partnerLink } from "@/lib/pro/partner-link";
import { requireStudio } from "@/lib/pro/server";

export async function generateMetadata() {
  return { title: (await getTranslations("pro"))("code.title") };
}

/** Codice partner: il link per le coppie, gli inviti disponibili e i movimenti. */
export default async function CodePage() {
  const { supabase, studio, owner } = await requireStudio();
  if (!studio.partner_code) redirect("/pro");
  const [t, locale] = await Promise.all([getTranslations("pro.code"), getLocale()]);
  const [{ data: moves }, { data: codes }] = await Promise.all([
    supabase.from("studio_credits").select("id, delta, reason, created_at").eq("studio_id", studio.id).order("id", { ascending: false }).limit(50),
    supabase.from("gift_codes").select("id, code, expires_at, used_at").eq("studio_id", studio.id).order("created_at", { ascending: false }).limit(50),
  ]);
  const url = partnerLink(studio.partner_code);
  return (
    <main className={styles.page}>
      <PageHead title={t("title")} intro={t("intro")} back="/pro/studio" />
      <div className={styles.columns}>
        <div className={styles.stack}>
          <section className={styles.greenCard}>
            <p className="eyebrow eyebrow-light">{t("yours")}</p>
            <p className={styles.bigCode}>{studio.partner_code}</p>
            <p className={styles.greenNote}>{url.replace("https://", "")}</p>
            <div className={styles.row}>
              <CopyLink url={url} label={t("copy")} done={t("copied")} variant="light" />
              <a className={styles.ghostLink} href={`https://wa.me/?text=${encodeURIComponent(t("shareText", { url }))}`} target="_blank" rel="noopener">
                {t("share")}
              </a>
            </div>
          </section>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{t("giftTitle")}</h2>
            <p className={styles.note}>{t("giftText")}</p>
            {owner && studio.status === "partner" && <GiftCode disabled={studio.partner_credits < 1} />}
            {!!codes?.length && (
              <ul className={styles.lines}>
                {codes.map((c) => (
                  <li key={c.id}>
                    <strong className={styles.code}>{c.code}</strong>
                    <span>{c.used_at ? t("used") : t("expires", { date: dateLabel(c.expires_at, locale) })}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{t("available")}</h2>
          <p className={styles.number}>{studio.partner_credits}</p>
          <h3 className={styles.label}>{t("history")}</h3>
          <ul className={styles.lines}>
            {(moves ?? []).map((m) => (
              <li key={m.id}>
                <span>
                  {t(`reasons.${m.reason}` as "reasons.admin")} <small>· {whenLabel(m.created_at, locale)}</small>
                </span>
                <strong>{m.delta > 0 ? `+${m.delta}` : `−${-m.delta}`}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
