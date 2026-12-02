import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { ReviewActions } from "./ReviewActions";

const TABS = ["pending", "approved", "hidden"] as const;
type Tab = (typeof TABS)[number];

export default async function AdminReviews({ params, searchParams }: PageProps<"/[locale]/admin/recensioni">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const tab: Tab = typeof sp.stato === "string" && (TABS as readonly string[]).includes(sp.stato) ? (sp.stato as Tab) : "pending";
  const t = await getTranslations("adminReviews");
  const format = await getFormatter();
  const supabase = await createClient();
  const count = { count: "exact", head: true } as const;
  const [{ data: rows }, ...counts] = await Promise.all([
    supabase.from("reviews").select("id, kind, body, video_path, rating, display_name, status, featured_at, created_at").eq("status", tab).order("created_at", { ascending: false }).limit(60),
    ...TABS.map((s) => supabase.from("reviews").select("id", count).eq("status", s)),
  ]);
  // Video: link firmati validi un'ora (il bucket è privato).
  const paths = (rows ?? []).map((r) => r.video_path).filter((p): p is string => !!p);
  const signed = paths.length ? (await supabase.storage.from("review-videos").createSignedUrls(paths, 3600)).data ?? [] : [];
  const videoUrl = new Map(signed.filter((s) => s.signedUrl && s.path).map((s) => [s.path!, s.signedUrl]));

  return (
    <>
      <div className="admin-head">
        <div><p className="caps">{t("eyebrow")}</p><h1 className="title">{t("title")}</h1></div>
      </div>
      <nav className="admin-tabs mb-m" aria-label={t("filter")}>
        {TABS.map((s, i) => (
          <Link key={s} href={{ pathname: "/admin/recensioni", query: { stato: s } }} aria-current={s === tab ? "page" : undefined}>{t(`tabs.${s}`)} {counts[i].count ?? 0}</Link>
        ))}
      </nav>
      {rows?.length ? (
        <div className="review-grid">
          {rows.map((r) => (
            <article key={r.id} className="admin-card review-card" data-testid="review">
              <div className="review-card__head">
                <span className={`tag ${r.status === "pending" ? "tag-new" : r.status === "approved" ? "tag-ok" : "tag-archived"}`}>{t(`statuses.${r.status}`)}</span>
                <time dateTime={r.created_at}>{format.dateTime(new Date(r.created_at), { day: "numeric", month: "short" })}</time>
              </div>
              {r.video_path && videoUrl.get(r.video_path) ? (
                <video src={videoUrl.get(r.video_path) ?? undefined} controls preload="metadata" playsInline aria-label={t("videoOf", { name: r.display_name ?? "" })} />
              ) : null}
              {r.rating ? <p className="stars" aria-label={t("rating", { n: r.rating })}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p> : null}
              {r.body ? <p className="review-card__text">{r.body}</p> : null}
              <p className="small"><b>{r.display_name}</b></p>
              {r.featured_at ? <p className="tag tag-ok">{t("inHomeSince", { date: format.dateTime(new Date(r.featured_at), { day: "numeric", month: "long" }) })}</p> : null}
              <ReviewActions id={r.id} status={r.status} featured={!!r.featured_at} />
            </article>
          ))}
        </div>
      ) : <p className="admin-empty">{t("empty")}</p>}
    </>
  );
}
