"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon, Segmented } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dateLabel, whenLabel } from "@/lib/pro/format";
import type { Wedding } from "@/lib/pro/weddings";
import styles from "./Pro.module.css";

type Filter = "all" | "draft" | "online" | "done";
const matches = (w: Wedding, f: Filter) => f === "all" || (f === "draft" ? ["draft", "review", "approved"].includes(w.state) : w.state === f);

/** Schede dei matrimoni con filtri e ricerca (WP-Studio). */
export function WeddingGrid({ weddings }: { weddings: Wedding[] }) {
  const t = useTranslations("pro");
  const locale = useLocale();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase(locale);
  const shown = weddings.filter((w) => matches(w, filter) && `${w.names} ${w.place}`.toLocaleLowerCase(locale).includes(q));
  if (!weddings.length) return <p className={styles.empty}>{t("home.empty")}</p>;

  const note = (w: Wedding) => {
    if (w.state === "online" || w.state === "done") return t("card.replies", { n: w.replies, people: w.people });
    if (w.openComments) return t("card.comments", { n: w.openComments });
    if (w.state === "approved") return t("card.approved");
    if (w.state === "review") return t("card.sent", { when: whenLabel(w.sentAt!, locale) });
    return w.missing.length ? t(`card.missing_${w.missing.join("")}` as "card.missing_photos") : t("card.ready");
  };
  const cta = (w: Wedding): [string, string] => {
    const page = `/pro/matrimoni/${w.id}`;
    if (w.state === "online" || w.state === "done") return [`${page}/ospiti`, t("card.ctaOnline")];
    if (w.openComments) return [`${page}#commenti`, t("card.ctaComments")];
    if (w.state === "approved") return [page, t("card.ctaApproved")];
    if (w.state === "review") return [page, t("card.ctaReview")];
    return [w.missing.length ? `/app/inviti/${w.id}/modifica/${w.missing[0] === "photos" ? "foto" : "musica"}` : page, t("card.ctaDraft")];
  };
  return (
    <>
      <div className={styles.filters}>
        <Segmented
          fit
          mode="radio"
          label={t("home.filters.label")}
          options={(["all", "draft", "online", "done"] as const).map((v) => ({ value: v, label: v === "all" ? `${t("home.filters.all")} · ${weddings.length}` : t(`home.filters.${v}`) }))}
          value={filter}
          onChange={setFilter}
        />
        <label className={styles.search}>
          <Icon name="search" size={18} />
          <span className="sr-only">{t("home.search")}</span>
          <input type="search" value={query} placeholder={t("home.search")} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      <ul className={styles.grid}>
        {shown.map((w) => {
          const [href, label] = cta(w);
          return (
            <li key={w.id} className={styles.wedding}>
              <span className={cn(styles.stage, styles[`stage_${w.collection}`])} aria-hidden="true">
                <svg viewBox="0 0 86 58" fill="none">
                  <rect x=".5" y=".5" width="85" height="57" />
                  <path d="M1 1l42 32L85 1" />
                  <circle cx="43" cy="30" r="10" />
                </svg>
              </span>
              <span className={cn(styles.chip, styles[`chip_${w.state}`])}>{t(`state.${w.state}`)}</span>
              <div className={styles.weddingBody}>
                <h2>
                  <Link href={`/pro/matrimoni/${w.id}`}>{w.names}</Link>
                </h2>
                <p>
                  {[w.date && dateLabel(w.date, locale), w.place, w.languages.length > 1 && w.languages.join("/").toUpperCase()].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className={styles.weddingFoot}>
                <span>{note(w)}</span>
                <Link href={href} aria-label={`${label}: ${w.names}`}>
                  {label} <Icon name="arrowRight" size={14} />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className={styles.empty}>{t("home.nothing")}</p>}
    </>
  );
}
