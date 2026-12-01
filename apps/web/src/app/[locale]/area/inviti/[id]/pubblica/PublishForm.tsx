"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { FormError } from "@/components/FormError";
import { Link, useRouter } from "@/i18n/navigation";
import { publishInvitation, recordPurchaseClick, type PublishResult, type Readiness } from "@/lib/publish/actions";

type Props = {
  id: string;
  republish: boolean;
  readiness: Readiness;
  labels: Record<string, string>;
  price: ReactNode;
  productName: string;
  priceNote: string | null;
  noSlugText: string;
  slug: string | null;
  publishedSlug: string | null;
  slugChanges: number;
};

export function PublishForm(p: Props) {
  const t = useTranslations("publish");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [readiness, setReadiness] = useState(p.readiness);
  const [error, setError] = useState<string | null>(null);
  const [askSamples, setAskSamples] = useState(false);
  const [pending, start] = useTransition();
  const base = `/area/inviti/${p.id}/modifica`;

  const run = (acceptSamples: boolean) => start(async () => {
    setError(null);
    const r: PublishResult = await publishInvitation(p.id, p.republish ? null : code, acceptSamples);
    if (r.ok) {
      router.push(`/area/inviti/${p.id}/pubblicato`);
      return;
    }
    if (r.readiness) setReadiness(r.readiness);
    if (r.reason === "samples") { setAskSamples(true); return; }
    if (r.reason !== "incomplete") setError(t(`errors.${r.reason}`));
  });

  // Cosa manca: raggruppato per pagina, con il link al passo giusto del wizard.
  const missingBySection = new Map<string, number>();
  for (const m of readiness.missing) missingBySection.set(m.section ?? "", (missingBySection.get(m.section ?? "") ?? 0) + 1);
  const blocked = readiness.noSlug || readiness.missing.length > 0;

  return (
    <div className="publish">
      {blocked ? (
        <div className="panel publish__block" role="alert">
          <h2 className="step__h2">{t("missingTitle")}</h2>
          <p className="small">{t("missingIntro")}</p>
          <ul className="publish__list">
            {readiness.noSlug ? <li><span>{p.noSlugText}</span><Link href={`${base}/link`} className="link-serif">{t("fix")}</Link></li> : null}
            {[...missingBySection].map(([section, count]) => (
              <li key={section}>
                <span>{t("missingIn", { section: section ? (p.labels[section] ?? section) : t("missingGeneral"), count })}</span>
                <Link href={`${base}/${section ? "pagine" : "giorni"}`} className="link-serif">{t("fix")}</Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {askSamples && readiness.samples.length ? (
        <div className="panel panel--warn" role="alertdialog" aria-labelledby="samples-title">
          <h2 id="samples-title" className="step__h2">{t("samplesTitle")}</h2>
          <p className="small">{t("samplesIntro")}</p>
          <ul className="publish__list">
            {readiness.samples.map((s) => (
              <li key={s.index}>
                <span>
                  <b>{p.labels[s.type] ?? s.type}</b>
                  {" · "}
                  {[s.photos ? t("samplePhotos") : null, s.texts ? t("sampleTexts", { count: s.texts }) : null].filter(Boolean).join(", ")}
                </span>
                <Link href={`${base}/${s.photos && !s.texts ? "foto" : "pagine"}`} className="link-serif">{t("fix")}</Link>
              </li>
            ))}
          </ul>
          <div className="row-wrap">
            <button type="button" className="pill" disabled={pending} onClick={() => run(true)}>{t("publishAnyway")}</button>
            <button type="button" className="pill pill-outline" onClick={() => setAskSamples(false)}>{t("fixFirst")}</button>
          </div>
        </div>
      ) : null}

      {p.republish ? (
        <>
          {p.slug && p.publishedSlug && p.slug !== p.publishedSlug ? (
            <p className="notice">{t("slugChange", { old: p.publishedSlug, new: p.slug, left: 5 - p.slugChanges - 1 })}</p>
          ) : null}
          <FormError id="publish-error" message={error} />
          <button type="button" className="pill pill-block" disabled={pending || blocked} onClick={() => run(false)}>
            {pending ? t("publishing") : t("republish")}
          </button>
        </>
      ) : (
        <form className="form" onSubmit={(e) => { e.preventDefault(); run(false); }}>
          <label className="label">
            {t("code")}
            <input className="input input-gift" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="UNF-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20}
              aria-invalid={!!error || undefined} aria-describedby={error ? "publish-error" : undefined} />
          </label>
          <FormError id="publish-error" message={error} />
          <button type="submit" className="pill pill-block" disabled={pending || blocked || code.trim().length < 8}>
            {pending ? t("publishing") : t("submit")}
          </button>
          <div className="publish__or" aria-hidden="true"><span>{t("or")}</span></div>
          <div className="row-between">
            <span><b>{p.productName}</b><br /><span className="small">{p.priceNote ?? t("onePayment")}</span></span>
            <span className="publish__price">{p.price}</span>
          </div>
          <button type="button" className="pill pill-outline pill-block" disabled={pending}
            onClick={() => start(async () => { await recordPurchaseClick(p.id, false); router.push(`/area/inviti/${p.id}/acquista`); })}>
            {t("buy")}
          </button>
        </form>
      )}
    </div>
  );
}
