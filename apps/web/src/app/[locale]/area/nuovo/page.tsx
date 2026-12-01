import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { StartForm } from "./StartForm";
import { SiteHeader } from "@/components/SiteHeader";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

function tomorrowIso(): string {
  return new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
}

export default async function NewInvitation({ params, searchParams }: PageProps<"/[locale]/area/nuovo">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const templateId = typeof sp.template === "string" ? sp.template : "madreperla";
  if (!(await getCurrentUser())) redirect({ href: { pathname: "/accedi", query: { next: `/area/nuovo?template=${templateId}` } }, locale });
  const template = getTemplate(templateId);
  if (!template) redirect({ href: "/catalogo", locale });
  const t = await getTranslations("start");
  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("title")}</h1>
          <p className="text">{t("intro", { template: template!.name })}</p>
          <StartForm template={template!.id} product={template!.product} minDate={tomorrowIso()} />
        </section>
      </main>
    </>
  );
}
