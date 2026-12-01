"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { savePin } from "@/lib/publish/actions";
import { checkSlug, saveSlug, type SlugCheck } from "@/lib/wizard/actions";
import { useWizard } from "./WizardContext";

function suggest(p1: string, p2: string): string {
  const clean = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [clean(p1), "e", clean(p2)].filter(Boolean).join("-").slice(0, 50);
}

export function StepLink({ initialSlug, initialPin, slugChangesLeft }: { initialSlug: string | null; initialPin: string | null; slugChangesLeft: number | null }) {
  const t = useTranslations("wizard");
  const tl = useTranslations("languages");
  const tp = useTranslations("pin");
  const [pinOn, setPinOn] = useState(!!initialPin);
  const [pin, setPin] = useState(initialPin ?? "");
  const [pinState, setPinState] = useState<"saved" | "invalid" | null>(null);
  const storePin = async (on: boolean, value: string) => {
    if (on && !/^\d{4,6}$/.test(value)) { setPinState("invalid"); return; }
    setPinState((await savePin(id, on ? value : null)) ? "saved" : "invalid");
  };
  const format = useFormatter();
  const { id, content, templateName, product } = useWizard();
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
        {slugChangesLeft !== null ? <p className="small">{`Cambi del link rimasti: ${slugChangesLeft} di 5`}</p> : null}
        <p className="small">{t("link.noindex")}</p>
      </section>
      <section className="panel" aria-labelledby="pin-title">
        <div className="field field--row">
          <span><span id="pin-title" className="field__label">{tp("label")}</span><span className="small block">{tp("hint")}</span></span>
          <button type="button" role="switch" aria-checked={pinOn} aria-labelledby="pin-title" className="switch"
            onClick={() => { const on = !pinOn; setPinOn(on); if (!on) void storePin(false, ""); }} />
        </div>
        {pinOn ? (
          <div className="row">
            <label className="field field--narrow"><span className="field__label">{tp("field")}</span>
              <input className="input mono" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                onBlur={() => void storePin(true, pin)} aria-invalid={pinState === "invalid" || undefined} /></label>
            <span className="small" role="status">{pinState === "saved" ? tp("saved") : pinState === "invalid" ? tp("invalid") : ""}</span>
          </div>
        ) : null}
      </section>
      <section className="panel panel--sage" aria-labelledby="riepilogo">
        <h2 id="riepilogo" className="caps">{t("link.summary")}</h2>
        <dl className="summary">
          <div><dt>{t("link.template")}</dt><dd>{templateName}{product === "invitation" ? ` · ${content.tier === "essential" ? "Essential" : "Complete"}` : ""}</dd></div>
          <div><dt>{t("link.days")}</dt><dd>{content.days.map((d) => format.dateTime(new Date(`${d.date}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })).join(" · ")}</dd></div>
          <div><dt>{t("link.languages")}</dt><dd>{content.languages.map((l) => tl(l)).join(", ")}</dd></div>
          <div><dt>{t("link.pages")}</dt><dd>{on}</dd></div>
        </dl>
      </section>
    </div>
  );
}
