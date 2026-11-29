"use client";

import { useTranslations } from "next-intl";
import { useWizard } from "./WizardContext";

/** IT / EN: la lingua in cui si stanno scrivendo i testi. Compare solo con più lingue. */
export function LangSwitch() {
  const t = useTranslations("wizard");
  const { content, activeLang, setActiveLang } = useWizard();
  if (content.languages.length < 2) return null;
  return (
    <div className="lang-switch">
      <span id="lang-switch" className="small">{t("writing")}</span>
      <div role="radiogroup" aria-labelledby="lang-switch" className="segs segs--sm">
        {content.languages.map((l) => (
          <button key={l} type="button" role="radio" aria-checked={activeLang === l} className="seg" lang={l} onClick={() => setActiveLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}
