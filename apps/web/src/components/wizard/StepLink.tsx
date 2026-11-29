"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { checkSlug, saveSlug, type SlugCheck } from "@/lib/wizard/actions";
import { useWizard } from "./WizardContext";

function suggest(p1: string, p2: string): string {
  const clean = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [clean(p1), "e", clean(p2)].filter(Boolean).join("-").slice(0, 50);
}

export function StepLink({ initialSlug }: { initialSlug: string | null }) {
  const t = useTranslations("wizard");
  const tl = useTranslations("languages");
  const format = useFormatter();
  const { id, content, templateName } = useWizard();
  const [slug, setSlug] = useState(initialSlug ?? suggest(content.couple.partner1, content.couple.partner2));
  const [saved, setSaved] = useState(initialSlug);
  const [check, setCheck] = useState<{ slug: string; result: SlugCheck } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Lo stato si ricava: salvato, risultato del controllo per questo testo, oppure "controllo in corso".
  const state: SlugCheck | "checking" | "saved" = slug === saved ? "saved" : check?.slug === slug ? check.result : "checking";

  useEffect(() => {
    if (slug === saved) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => setCheck({ slug, result: await checkSlug(id, slug) }), 400);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [slug, saved, id]);

  const onSave = async () => {
    const r = await saveSlug(id, slug);
    if (r === "saved") setSaved(slug);
    else setCheck({ slug, result: r });
  };

  const message = {
    checking: t("link.checking"), free: t("link.free"), taken: t("link.taken"), invalid: t("link.invalid"), saved: t("link.saved"),
  } as const;
  const on = content.sections.filter((s) => s.enabled !== false).length;

  return (
    <div className="step">
      <section className="panel">
        <label className="field__label" htmlFor="slug">{t("link.label")}</label>
        <div className={`slug${state === "taken" || state === "invalid" ? " is-invalid" : ""}`}>
          <span className="slug__prefix">unfoldinvites.com/</span>
          <input id="slug" className="slug__input" value={slug} maxLength={50} autoCapitalize="none" autoCorrect="off" spellCheck={false}
            aria-describedby="slug-state" aria-invalid={state === "taken" || state === "invalid" || undefined}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))} />
        </div>
        <p id="slug-state" className={`small slug__state slug__state--${state}`} role="status">{message[state]}</p>
        {state === "free" ? <button type="button" className="pill" onClick={onSave}>{t("link.save")}</button> : null}
        <p className="small">{t("link.noindex")}</p>
      </section>
      <section className="panel panel--sage" aria-labelledby="riepilogo">
        <h2 id="riepilogo" className="caps">{t("link.summary")}</h2>
        <dl className="summary">
          <div><dt>{t("link.template")}</dt><dd>{templateName} · {content.tier === "essential" ? "Essential" : "Complete"}</dd></div>
          <div><dt>{t("link.days")}</dt><dd>{content.days.map((d) => format.dateTime(new Date(`${d.date}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })).join(" · ")}</dd></div>
          <div><dt>{t("link.languages")}</dt><dd>{content.languages.map((l) => tl(l)).join(", ")}</dd></div>
          <div><dt>{t("link.pages")}</dt><dd>{on}</dd></div>
        </dl>
      </section>
    </div>
  );
}
