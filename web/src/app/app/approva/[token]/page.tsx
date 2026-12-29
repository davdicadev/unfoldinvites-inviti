import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Logo, ToastProvider } from "@/components/ui";
import { coupleNames } from "@/lib/invitations/notice";
import { openReview } from "@/lib/pro/review";
import { initials } from "@/lib/pro/rules";
import { shownSections } from "@/lib/pro/sections";
import { inviteUrl } from "@/lib/publish/url";
import { ReviewScreen } from "./ReviewScreen";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("approve");
  // Il link è un segreto: non deve uscire con le richieste verso altri siti.
  return { title: t("metaTitle"), referrer: "no-referrer", robots: { index: false, follow: false } };
}

/** WP-Approva: gli sposi vedono l'invito, commentano o approvano. Senza account, con il link del planner. */
export default async function ReviewPage({ params }: PageProps<"/app/approva/[token]">) {
  const { token } = await params;
  // Un commento mandato ridisegna la pagina: non è un'altra apertura.
  const review = await openReview(token, !(await headers()).has("next-action"));
  const [t, locale] = await Promise.all([getTranslations("approve"), getLocale()]);
  if (!review)
    return (
      <main className={styles.expired}>
        <Logo />
        <h1 className="title">{t.rich("expiredTitle", { em: (c) => <em>{c}</em> })}</h1>
        <p className="text">{t("expiredText")}</p>
      </main>
    );
  const who = review.planner ? `${review.planner} · ${review.studio.name}` : review.studio.name;
  const names = coupleNames(review.content);
  const done = !!review.approvedAt || !!review.publishedSlug;
  return (
    <ToastProvider>
      <ReviewScreen
        token={token}
        languages={review.content.languages}
        partners={[review.content.couple.partner1, review.content.couple.partner2]}
        sections={shownSections(review.template, review.content, locale)}
        comments={review.comments}
        closed={done}
        note={t("approveNote", { who: review.planner || review.studio.name })}
        head={
          <header className={styles.band}>
            <p className={styles.by}>
              <span className={styles.avatar} aria-hidden="true">
                {initials(review.studio.name)}
              </span>
              <span>{t.rich("by", { who: () => <strong>{who}</strong> })}</span>
            </p>
            <h1 className="title">{t.rich(done ? "approvedTitle" : "title", { names, em: (c) => <em>{c}</em> })}</h1>
            <p>{review.publishedSlug ? t("onlineText") : done ? t("approvedText", { who: review.planner || review.studio.name }) : t("intro")}</p>
            {review.publishedSlug && (
              <a className={styles.bandLink} href={inviteUrl(review.publishedSlug)}>
                {t("openInvite")}
              </a>
            )}
            {review.mode === "edit" && !done && <p className={styles.small}>{t.rich("editToo", { link: (c) => <Link href="/app/accesso?next=/app/inviti">{c}</Link> })}</p>}
          </header>
        }
      />
    </ToastProvider>
  );
}
