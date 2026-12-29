"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { UpgradeScreen, type UpgradeReason } from "@/components/editor/UpgradeScreen";
import { Button, Field, Icon, Segmented } from "@/components/ui";
import { cacheKey, clearDeviceCache, readDeviceCache, writeDeviceCache } from "@/lib/client/device-cache";
import { cn } from "@/lib/cn";
import { createDraftAction, type StartState } from "@/lib/invitations/actions";
import { formatPrice, PRICES } from "@/lib/pricing";
import { NAME_MAX, PLACE_MAX, todayInRome, type StartField } from "@/lib/invitations/start-rules";
import type { CatalogItem } from "@/lib/templates/catalog";
import styles from "./StartForm.module.css";

/** preview: foto della busta chiusa del template (null: si disegna una busta semplice). */

type Tier = "essential" | "complete";
type DayCount = "1" | "2" | "3";
type FormValues = {
  templateId: string;
  tier: Tier;
  partner1: string;
  partner2: string;
  date: string;
  place: string;
  dayCount: DayCount;
  english: boolean;
};

type Pending = { reason: UpgradeReason; apply: (v: FormValues) => FormValues; returnFocus: HTMLElement | null };

export function StartForm({ catalog, userId }: { catalog: CatalogItem[]; userId: string }) {
  const t = useTranslations("start");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<StartState, FormData>(createDraftAction, { errors: {} });
  const [values, setValues] = useState<FormValues>(() => ({
    templateId: catalog[0]?.id ?? "",
    tier: "complete",
    partner1: "",
    partner2: "",
    date: "",
    place: "",
    dayCount: "1",
    english: false,
  }));
  const [upgrade, setUpgrade] = useState<Pending | null>(null);

  const loaded = useRef(false);
  const storageKey = cacheKey("inizia.v2", userId);

  // Le scelte si ricordano sul dispositivo, solo per questo account, finché la bozza non è creata.
  // Si cancellano a ogni accesso e qui si tolgono quelle di altri account o di versioni precedenti.
  useEffect(() => {
    clearDeviceCache(storageKey);
    const saved = readDeviceCache<Partial<FormValues>>(storageKey);
    if (saved && typeof saved === "object") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lettura una tantum dal dispositivo
      setValues((v) => {
        const next = { ...v, ...saved };
        if (!catalog.some((c) => c.id === next.templateId)) next.templateId = v.templateId;
        return next;
      });
    }
    loaded.current = true;
  }, [catalog, storageKey]);

  useEffect(() => {
    if (loaded.current) writeDeviceCache(storageKey, values);
  }, [values, storageKey]);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  /** Con l'Essential, una scelta Complete apre prima la schermata che la spiega. */
  const chooseComplete = (reason: UpgradeReason, apply: (v: FormValues) => FormValues) => {
    if (values.tier === "complete") {
      setValues(apply);
      return;
    }
    setUpgrade({ reason, apply, returnFocus: document.activeElement as HTMLElement | null });
  };

  const closeUpgrade = useCallback(
    (accept: boolean) => {
      if (!upgrade) return;
      if (accept) setValues((v) => upgrade.apply({ ...v, tier: "complete" }));
      const target = upgrade.returnFocus;
      setUpgrade(null);
      requestAnimationFrame(() => target?.focus());
    },
    [upgrade],
  );
  const stay = useCallback(() => closeUpgrade(false), [closeUpgrade]);

  const setTier = (tier: Tier) =>
    // Tornando all'Essential, giorni e lingue tornano a quelli inclusi.
    setValues((v) => (tier === "essential" ? { ...v, tier, dayCount: "1", english: false } : { ...v, tier }));

  const errors = state.errors;
  const errorText = (field: StartField) => {
    const code = errors[field];
    if (!code) return undefined;
    if (field === "templateId") return t("errors.templateId");
    return t(`errors.${code}`, { max: field === "place" ? PLACE_MAX : NAME_MAX });
  };
  const hasErrors = Object.keys(errors).length > 0;
  const selected = catalog.find((c) => c.id === values.templateId);
  const essential = values.tier === "essential";
  const completeBadge = essential ? t("completeBadge") : undefined;

  return (
    <>
      {upgrade && <UpgradeScreen reason={upgrade.reason} onUpgrade={() => closeUpgrade(true)} onStay={stay} />}

      <form action={formAction} className={styles.page} hidden={!!upgrade} noValidate>
        <input type="hidden" name="templateId" value={values.templateId} />
        <input type="hidden" name="tier" value={values.tier} />
        <input type="hidden" name="dayCount" value={values.dayCount} />
        <input type="hidden" name="languages" value="it" />
        {values.english && <input type="hidden" name="languages" value="en" />}

        <div className={styles.column}>
          <header className={styles.topbar}>
            <Link href="/app" className={styles.back} aria-label={t("back")}>
              <Icon name="arrowLeft" size={18} />
            </Link>
            <p className={styles.autosave}>{t("autosave")}</p>
          </header>

          <div className={styles.choose}>
          <div className={styles.hero}>
            <p className="eyebrow">{t("eyebrow")}</p>
            <h1 className={`title ${styles.title}`}>
              {t("titleStart")} <em>{t("titleEmphasis")}</em>
            </h1>
            <p className="text">{t("intro")}</p>
          </div>

          <section className={styles.envelopes} aria-labelledby="start-envelope">
            <h2 id="start-envelope" className={styles.sectionTitle}>
              {t("envelopeTitle")}
            </h2>
            <EnvelopePicker
              label={t("envelopeGroup")}
              items={catalog}
              value={values.templateId}
              onChange={(id) => set("templateId", id)}
              tagline={(c) => (t.has(`collections.${c}`) ? t(`collections.${c}`) : "")}
            />
            {errors.templateId && (
              <p className={styles.error} role="alert">
                {errorText("templateId")}
              </p>
            )}
            {selected && (
              <a className={styles.demo} href={`/frame/demo/${selected.id}`} target="_blank" rel="noopener">
                {t("openDemo", { name: selected.name })} <Icon name="arrowRight" size={14} />
              </a>
            )}
          </section>
          </div>

          <div className={styles.details}>

          <section className={styles.card} aria-labelledby="start-couple">
            <h2 id="start-couple" className={styles.cardTitle}>
              {t("coupleTitle")}
            </h2>
            <div className={styles.names}>
              <Field
                label={t("partner1")}
                name="partner1"
                placeholder={t("partner1Placeholder")}
                autoComplete="off"
                maxLength={NAME_MAX}
                value={values.partner1}
                onChange={(e) => set("partner1", e.target.value)}
                error={errorText("partner1")}
                required
              />
              <Field
                label={t("partner2")}
                name="partner2"
                placeholder={t("partner2Placeholder")}
                autoComplete="off"
                maxLength={NAME_MAX}
                value={values.partner2}
                onChange={(e) => set("partner2", e.target.value)}
                error={errorText("partner2")}
                required
              />
            </div>
            <Field
              label={t("date")}
              name="date"
              type="date"
              min={todayInRome()}
              value={values.date}
              onChange={(e) => set("date", e.target.value)}
              error={errorText("date")}
              required
            />
            <Field
              label={t("place")}
              name="place"
              placeholder={t("placePlaceholder")}
              autoComplete="off"
              maxLength={PLACE_MAX}
              value={values.place}
              onChange={(e) => set("place", e.target.value)}
              error={errorText("place")}
              required
            />
          </section>

          <section className={styles.card} aria-labelledby="start-tier">
            <h2 id="start-tier" className={styles.cardTitle}>
              {t("tierTitle")}
            </h2>
            <TierPicker
              label={t("tierGroup")}
              value={values.tier}
              onChange={setTier}
              options={[
                { value: "essential", title: t("essential"), text: t("essentialText"), extra: { text: t("essentialExtra"), included: false }, price: formatPrice(PRICES.invitation.essential, locale) },
                { value: "complete", title: t("complete"), text: t("completeText"), extra: { text: t("completeExtra"), included: true }, price: formatPrice(PRICES.invitation.complete, locale) },
              ]}
            />
            <p className={styles.hint}>{t("tierHint")}</p>
          </section>

          <section className={styles.card} aria-labelledby="start-days">
            <h2 id="start-days" className={styles.cardTitle}>
              {t("daysTitle")}
            </h2>
            <Segmented
              mode="radio"
              label={t("daysGroup")}
              value={values.dayCount}
              onChange={(v) =>
                v === "1"
                  ? set("dayCount", v)
                  : chooseComplete({ kind: "days" }, (s) => ({ ...s, dayCount: v }))
              }
              options={[
                { value: "1", label: t("days1") },
                { value: "2", label: t("days2"), badge: completeBadge },
                { value: "3", label: t("days3"), badge: completeBadge },
              ]}
            />
            <p className={styles.hint}>{t("daysHint")}</p>
            {errors.dayCount && (
              <p className={styles.error} role="alert">
                {errorText("dayCount")}
              </p>
            )}

            <h3 className={styles.subTitle} id="start-languages">
              {t("languagesTitle")}
            </h3>
            <div className={styles.chips} role="group" aria-labelledby="start-languages">
              <button type="button" className={styles.chip} aria-pressed="true" aria-disabled="true" title={t("italianFixed")}>
                {t("italian")}
              </button>
              <button
                type="button"
                className={styles.chip}
                aria-pressed={values.english}
                onClick={() =>
                  values.english
                    ? set("english", false)
                    : chooseComplete({ kind: "languages" }, (s) => ({ ...s, english: true }))
                }
              >
                {t("english")}
                {completeBadge && <span className={styles.chipBadge}>{completeBadge}</span>}
              </button>
            </div>
            <p className={styles.hint}>{t("languagesHint")}</p>
            {errors.languages && (
              <p className={styles.error} role="alert">
                {errorText("languages")}
              </p>
            )}
          </section>
          </div>
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerInner}>
            {(hasErrors || state.failed) && (
              <p className={styles.error} role="alert">
                {state.failed ? t("errors.generic") : t("errors.summary")}
              </p>
            )}
            <Button type="submit" block loading={pending}>
              {t("submit")} <Icon name="arrowRight" size={16} />
            </Button>
            <p className={styles.payNote}>{t("payNote")}</p>
          </div>
        </footer>
      </form>
    </>
  );
}

/** Scelta della busta: card orizzontali scorrevoli, radiogroup con le frecce. */
export function EnvelopePicker({
  label,
  items,
  value,
  onChange,
  tagline,
}: {
  label: string;
  items: CatalogItem[];
  value: string;
  onChange: (id: string) => void;
  tagline: (collection: string) => string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const last = items.length - 1;
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i === last ? 0 : i + 1) : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i === 0 ? last : i - 1) : null;
    if (next === null) return;
    e.preventDefault();
    onChange(items[next].id);
    refs.current[next]?.focus();
    refs.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const current = Math.max(0, items.findIndex((c) => c.id === value));
  return (
    <div className={styles.scroller} role="radiogroup" aria-label={label}>
      {items.map((c, i) => {
        const checked = c.id === value;
        return (
          <button
            key={c.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={i === current ? 0 : -1}
            className={styles.envelope}
            onClick={() => onChange(c.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className={cn(styles.swatch, styles[`swatch_${c.collection}`])} aria-hidden="true">
              {c.preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- immagine statica del template, già alla misura giusta
                <img className={styles.preview} src={c.preview} alt="" width={150} height={210} decoding="async" />
              ) : (
                <span className={styles.mini}>
                  <svg width="92" height="62" viewBox="0 0 92 62" fill="none">
                    <path d="M0 0 L46 34 L92 0" stroke="#D9CFC0" />
                  </svg>
                  <span className={styles.seal} />
                </span>
              )}
              {checked && (
                <span className={styles.tick}>
                  <Icon name="check" size={14} />
                </span>
              )}
            </span>
            <span className={styles.envName}>{c.name}</span>
            <span className={styles.envTag}>{tagline(c.collection)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Essential o Complete: due card a scelta singola. */
function TierPicker({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: Tier;
  onChange: (t: Tier) => void;
  options: Array<{ value: Tier; title: string; text: string; price: string; extra?: { text: string; included: boolean } }>;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const next = i === 0 ? 1 : 0;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className={styles.tiers} role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className={styles.tier}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className={styles.radio} aria-hidden="true" />
            <span className={styles.tierBody}>
              <span className={styles.tierHead}>
                <span className={styles.tierTitle}>{o.title}</span>
                <span className={styles.tierPrice}>{o.price}</span>
              </span>
              <span className={styles.tierText}>{o.text}</span>
              {o.extra && (
                <span className={cn(styles.tierExtra, o.extra.included && styles.tierExtraIncluded)}>
                  {o.extra.included && <Icon name="check" size={14} />}
                  {o.extra.text}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
