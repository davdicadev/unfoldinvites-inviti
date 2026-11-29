import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { VerifyForm } from "./VerifyForm";
import { Icon } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, isStaff } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminVerify({ params }: PageProps<"/[locale]/admin/verifica">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect({ href: { pathname: "/accedi", query: { next: "/admin" } }, locale });
  if (!isStaff(user!.role)) notFound();
  if (user!.aal === "aal2") redirect({ href: "/admin", locale });

  const t = await getTranslations("admin");
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  let factorId = factors?.totp.find((f) => f.status === "verified")?.id;
  let enrollment: { qr: string; secret: string } | null = null;

  if (!factorId) {
    // Primo accesso allo staff: si configura l'app di autenticazione.
    // I fattori lasciati a metà da tentativi precedenti si tolgono prima di crearne uno nuovo.
    for (const f of factors?.all ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Unfold" });
    if (error || !data) throw new Error("Configurazione della verifica in due passaggi non riuscita");
    factorId = data.id;
    enrollment = { qr: data.totp.qr_code, secret: data.totp.secret };
  }

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <section className="scallop-card" aria-labelledby="title">
          <span className="icon-badge"><Icon name="shield" size={30} /></span>
          <p className="caps">{t("eyebrow")}</p>
          <h1 id="title" className="title">{t("verify.title")}</h1>
          <p className="text">{enrollment ? t("verify.introEnroll") : t("verify.introChallenge")}</p>
          {enrollment ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- QR in data URL generato da Supabase */}
              <img className="qr" src={enrollment.qr} alt={t("verify.qrAlt")} width={200} height={200} />
              <p className="small">{t("verify.secret")}</p>
              <p className="secret" data-testid="totp-secret">{enrollment.secret}</p>
            </>
          ) : null}
          <VerifyForm factorId={factorId} />
          <p className="small">{t("verify.notice")}</p>
        </section>
      </main>
    </>
  );
}
