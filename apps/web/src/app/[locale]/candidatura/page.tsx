import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUser } from "@/lib/auth/session";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { nowMs } from "@/lib/time";
import { ApplyForm } from "./ApplyForm";
import "@/styles/wizard.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/candidatura">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "apply" });
  return { title: t("title") };
}

export default async function ApplyPage({ params }: PageProps<"/[locale]/candidatura">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("apply");
  const supabase = await createClient();
  const { data } = await supabase.from("templates").select("id, name").eq("is_visible", true).order("sort_order");
  const templates = (data ?? []).filter((r) => getTemplate(r.id));
  const tomorrow = new Date(nowMs() + 86_400_000).toISOString().slice(0, 10);
  return (
    <>
      <SiteHeader signedIn={!!(await getCurrentUser())} />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("title")}</h1>
          <p className="text">{t("intro")}</p>
          <ApplyForm siteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY} templates={templates} minDate={tomorrow} />
          <p className="small">{t("legal")}</p>
        </section>
      </main>
    </>
  );
}
