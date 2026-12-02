import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { TemplateControls, TrackControls } from "./CatalogControls";
import { UploadTrack } from "./UploadTrack";

export default async function AdminCatalog({ params }: PageProps<"/[locale]/admin/catalogo">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("adminCatalog");
  const ta = await getTranslations("admin");
  const user = (await getCurrentUser())!;
  const isAdmin = user.role === "admin";
  const supabase = await createClient();
  const [{ data: templates }, { data: tracks }] = await Promise.all([
    supabase.from("templates").select("id, product, name, is_visible, sort_order").order("sort_order").order("id"),
    supabase.from("music_tracks").select("id, title, mood, duration_seconds, min_tier, is_active").order("sort_order"),
  ]);
  const products = ["invitation", "save_the_date", "save_the_date_popup"] as const;
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <>
      <div className="admin-head">
        <div><p className="caps">{t("eyebrow")}</p><h1 className="title">{t("title")}</h1></div>
      </div>
      {!isAdmin ? <p className="panel-sage notice mb-m">{t("readOnly")}</p> : null}
      <div className="admin-cols admin-cols--even">
        <section className="admin-card" aria-labelledby="tpl">
          <div className="admin-card__head"><h2 id="tpl" className="admin-card__title">{t("templates")}</h2><span className="small">{t("orderHint")}</span></div>
          {products.map((p) => {
            const list = (templates ?? []).filter((r) => r.product === p);
            if (!list.length) return null;
            return (
              <div key={p}>
                <p className="caps mt-s">{ta(`products.${p}`)}</p>
                <ul className="cat-list">
                  {list.map((r, i) => {
                    const code = getTemplate(r.id);
                    return (
                      <li key={r.id} data-testid={`tpl-${r.id}`}>
                        <span>
                          <span className="cat-list__name">{r.name}</span><br />
                          <span className="small">{code ? t("schema", { v: code.version }) : t("notInCode")}</span>
                        </span>
                        {isAdmin ? (
                          <TemplateControls id={r.id} name={r.name} visible={r.is_visible} canUp={i > 0} canDown={i < list.length - 1} available={!!code} />
                        ) : <span className="small">{r.is_visible ? t("visible") : t("hidden")}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          <p className="small mt-s">{t("templatesNote")}</p>
        </section>
        <section className="admin-card" aria-labelledby="music">
          <h2 id="music" className="admin-card__title">{t("music")}</h2>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>{t("trackTitle")}</th><th>{t("mood")}</th><th>{t("duration")}</th><th>{isAdmin ? t("versionActive") : t("version")}</th></tr></thead>
              <tbody>
                {(tracks ?? []).map((r) => (
                  <tr key={r.id} data-testid="track">
                    <td>{r.title}{r.is_active ? "" : ` · ${t("inactive")}`}</td>
                    <td>{r.mood}</td>
                    <td className="mono">{mmss(r.duration_seconds)}</td>
                    <td>{isAdmin ? <TrackControls id={r.id} title={r.title} active={r.is_active} minTier={r.min_tier} /> : (r.min_tier === "essential" ? "Essential" : "Complete")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small my-s">{t("musicNote")}</p>
          {isAdmin ? <UploadTrack /> : null}
        </section>
      </div>
    </>
  );
}
