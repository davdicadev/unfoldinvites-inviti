import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import { UUID } from "@/lib/editor/steps";
import type { Locale } from "@/i18n/config";
import { myGiftLink } from "@/lib/launch/gift-link";
import { homeOf, invitationContext } from "@/lib/invitations/context";
import { invitationPin } from "@/lib/invitations/pin";
import { inviteLabel, inviteUrl } from "@/lib/publish/url";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { cn } from "@/lib/cn";
import { AreaFrame } from "../../../AreaFrame";
import { GiftBlock } from "./GiftBlock";
import { ShareCard } from "./ShareCard";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("published");
  return { title: t("metaTitle") };
}

/**
 * D4-Pubblicato: link, WhatsApp, email, QR, PIN e "Regalate un invito".
 */
export default async function PublishedPage({ params }: PageProps<"/app/inviti/[id]/pubblicato">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/pubblicato`);
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.from("invitations").select("id, product, published_slug, tier, pin_version, parent_invitation_id").eq("id", id).maybeSingle();
  if (!data) notFound();
  const ctx = await invitationContext(id);
  if (ctx?.studio) redirect(homeOf(ctx, id));
  if (!data.published_slug) redirect(`/app/inviti/${id}/pubblica`);
  const t = await getTranslations("published");
  const invitation = data.product === "invitation";
  const product = t(`products.${data.product}`);
  const gift = invitation ? await myGiftLink(supabase, (await getLocale()) as Locale) : null;
  return (
    <AreaFrame task guestsOf={data.tier === "complete" ? (data.parent_invitation_id ?? id) : null}>
    <div className={styles.page}>
      <header className={styles.band}>
        <span className={styles.seal}>
          <Icon name="check" size={26} />
        </span>
        <h1 className={`title ${styles.title}`}>
          {t("titleStart")} <em>{t("titleEmphasis")}</em>
        </h1>
        <p className={styles.intro}>{invitation ? t("intro") : t("extraIntro", { product })}</p>
      </header>
      <main className={cn(styles.column, !invitation && styles.single)}>
        <ShareCard id={id} product={invitation ? null : product} pin={await invitationPin(id, data.pin_version)} url={inviteUrl(data.published_slug)} label={inviteLabel(data.published_slug)} />
        {gift && <GiftBlock url={gift.url} friends={gift.friends} />}
        {/* Proposta Save the Date e Pop-Up (D4-Pubblicato): inclusi nel Complete, a parte con Essential. */}
        {invitation && <section className={styles.extra} aria-labelledby="pubblicato-extra">
          <h2 id="pubblicato-extra" className={styles.extraTitle}>
            {data.tier === "complete" ? t("includedTitle") : t("extraTitle")}
          </h2>
          <p className={styles.extraText}>{data.tier === "complete" ? t("includedText") : t("extraText")}</p>
          {data.tier === "complete" && (
            <Link href="/app/inviti" className={styles.extraLink}>
              {t("includedLink")} <Icon name="arrowRight" size={16} />
            </Link>
          )}
        </section>}
        <nav className={styles.after} aria-label={t("afterLabel")}>
        {invitation && data.tier === "complete" && (
          <Link href={`/app/inviti/${id}/ospiti`} className={styles.home}>
            {t("guests")} <Icon name="arrowRight" size={16} />
          </Link>
        )}
        <Link href="/app" className={styles.home}>
          {t("home")} <Icon name="arrowRight" size={16} />
        </Link>
        </nav>
      </main>
    </div>
    </AreaFrame>
  );
}
