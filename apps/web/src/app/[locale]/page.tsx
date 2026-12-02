import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Home({ params, searchParams }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const deleted = (await searchParams).account === "eliminato";
  setRequestLocale(locale);
  const t = await getTranslations("home");
  // Recensioni scelte dallo staff per la home (approvate e "in home").
  const supabase = await createClient();
  const { data: reviews } = await supabase.from("reviews")
    .select("id, body, video_path, rating, display_name")
    .eq("status", "approved").not("featured_at", "is", null)
    .order("featured_at", { ascending: false }).limit(6);
  const paths = (reviews ?? []).map((r) => r.video_path).filter((p): p is string => !!p);
  const signed = paths.length ? (await supabase.storage.from("review-videos").createSignedUrls(paths, 3600)).data ?? [] : [];
  const videoUrl = new Map(signed.filter((s) => s.signedUrl && s.path).map((s) => [s.path!, s.signedUrl]));

  return (
    <>
      <SiteHeader />
      <main id="main" className="main">
        {deleted ? <p className="panel-sage notice" role="status" data-testid="account-deleted">{t("accountDeleted")}</p> : null}
        <section className="hero">
          <p className="caps">{t("eyebrow")}</p>
          <h1 className="title-xl">{t("title")}</h1>
          <p className="lead">{t("subtitle")}</p>
          <div className="hero-actions">
            <Link href="/catalogo" className="pill">{t("start")}</Link>
            <Link href="/area" className="link-serif">{t("login")}</Link>
          </div>
        </section>
        <section className="home-apply" aria-labelledby="apply">
          <h2 id="apply" className="home-apply__title">{t("applyTitle")}</h2>
          <p className="text">{t("applyText")}</p>
          <Link href="/candidatura" className="pill pill-outline">{t("applyCta")}</Link>
        </section>
        {reviews?.length ? (
          <section className="home-reviews" aria-labelledby="reviews">
            <p className="caps">{t("reviewsEyebrow")}</p>
            <h2 id="reviews" className="title">{t("reviewsTitle")}</h2>
            <ul className="home-reviews__list">
              {reviews.map((r) => (
                <li key={r.id} className="card home-review" data-testid="home-review">
                  {r.video_path && videoUrl.get(r.video_path) ? (
                    <video src={videoUrl.get(r.video_path) ?? undefined} controls preload="metadata" playsInline aria-label={t("reviewVideo", { name: r.display_name ?? "" })} />
                  ) : null}
                  {r.rating ? <p className="stars" aria-label={t("rating", { n: r.rating })}>{"★".repeat(r.rating)}</p> : null}
                  {r.body ? <blockquote className="home-review__text">{r.body}</blockquote> : null}
                  <p className="small">{r.display_name}</p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </>
  );
}
