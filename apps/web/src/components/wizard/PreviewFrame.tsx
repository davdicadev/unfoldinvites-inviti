"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type Day = { id: string; date: string };

/** Anteprima a schermo intero: l'invito vero (busta compresa) con filigrana, e una barra per lingua e giorni. */
export function PreviewFrame({ id, languages, days }: { id: string; languages: string[]; days: Day[] }) {
  const t = useTranslations("wizard");
  const format = useFormatter();
  const [lang, setLang] = useState(languages[0]);
  const [hash, setHash] = useState("");
  const [open, setOpen] = useState(false);
  const src = `/frame/invito/${id}?lang=${lang}${open ? "&open=1" : ""}${hash}`;
  return (
    <>
      <iframe className="preview-page__frame" title={t("previewTitle")} src={src} />
      <div className="preview-bar">
        <Link href={`/area/inviti/${id}/modifica/giorni`} className="preview-bar__back" aria-label={t("editBack")}>‹</Link>
        {days.length > 1 ? (
          <div role="group" aria-label={t("dayJump")} className="preview-bar__days">
            {days.map((d) => (
              <button key={d.id} type="button" className="preview-bar__btn" onClick={() => { setOpen(true); setHash(`#giorno-${d.id}`); }}>
                {format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "short", day: "numeric" })}
              </button>
            ))}
          </div>
        ) : <span className="preview-bar__note">{t("previewNote")}</span>}
        {languages.length > 1 ? (
          <div role="radiogroup" aria-label={t("langSwitch")} className="preview-bar__langs">
            {languages.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={l === lang} className="preview-bar__btn" lang={l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
