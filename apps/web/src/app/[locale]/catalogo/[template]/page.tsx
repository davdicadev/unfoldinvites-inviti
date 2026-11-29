import { notFound } from "next/navigation";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { formatEur, PRICES_EUR } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";
import "@/styles/wizard.css";

export default async function TemplatePage({ params }: PageProps<"/[locale]/catalogo/[template]">) {
  const { locale, template: id } = await params;
  setRequestLocale(locale);
  const template = getTemplate(id);
  if (!template) notFound();
  const supabase = await createClient();
  const { data: row } = await supabase.from("templates").select("id").eq("id", id).eq("is_visible", true).maybeSingle();
  if (!row) notFound();
  const t = await getTranslations("catalog");
  const loc = await getLocale();
  return (
    <>
      <SiteHeader signedIn={!!(await getCurrentUser())} />
      <main id="main" className="main template-page">
        <Link href="/catalogo" className="link-serif">‹ {t("back")}</Link>
        <div className="template-page__grid">
          <div className="phone phone--demo">
            <iframe title={template.name} src={`/frame/demo/${template.id}`} />
          </div>
          <div className="template-page__info">
            <p className="caps">Invito di matrimonio</p>
            <h1 className="title-xl">{template.name}</h1>
            <p className="lead">{t("demoHint")}</p>
            <h2 className="serif template-page__h2">{t("tiers")}</h2>
            <ul className="tiers">
              <li className="card tier"><span className="serif tier__name">{t("essential")}</span><span className="serif tier__price">{formatEur(PRICES_EUR.invitation.essential, loc)}</span></li>
              <li className="card tier tier--hl"><span className="serif tier__name">{t("complete")}</span><span className="serif tier__price">{formatEur(PRICES_EUR.invitation.complete, loc)}</span></li>
            </ul>
            <p className="small">{t("freeDraft")}</p>
            <Link href={`/area/nuovo?template=${template.id}`} className="pill">{t("customize")}</Link>
          </div>
        </div>
      </main>
    </>
  );
}
