"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { mainDay } from "@unfold/templates";
import { PinCard } from "@/app/app/inviti/[id]/privacy/PinCard";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { checkSlugs, saveSlug } from "@/lib/editor/link-actions";
import { isValidSlug, PUBLIC_HOST, SLUG_MIN, slugify, suggestExtraSlugs, suggestSlugs, typingSlug, type SlugStatus } from "@/lib/editor/slug";
import { setPin, type PinResult } from "@/lib/invitations/pin-actions";
import { useEditor } from "./EditorContext";
import styles from "./Steps.module.css";

type Check = { slug: string; status: SlugStatus | "checking" | "short" | "unknown" };
type Save = { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "error"; reason: string };

const CHECK_DELAY_MS = 400;

/** Ultimo passo (D4-Editor, "Il vostro indirizzo"): unfoldinvites.com/<slug>, unico e non riservato, e il PIN. */
export function StepLink({ pin }: { pin: string | null }) {
  const t = useTranslations("editor.link");
  const { id, product, content, slug, setSlug, withVersion } = useEditor();
  const couple = content.couple ?? { partner1: "", partner2: "" };
  const date = mainDay(content)?.date ?? null;
  const ideas = useMemo(
    () => (product === "invitation" ? suggestSlugs(couple.partner1, couple.partner2, date) : suggestExtraSlugs(product, couple.partner1, couple.partner2, date)),
    [product, couple.partner1, couple.partner2, date],
  );

  const [value, setValue] = useState(slug ?? "");
  // Risposte del server, per indirizzo (le altre verifiche si fanno qui, senza chiedere).
  const [results, setResults] = useState<Record<string, SlugStatus | "unknown">>({});
  const [free, setFree] = useState<string[] | null>(null);
  const [save, setSave] = useState<Save>({ kind: "idle" });
  const touched = useRef(false);

  // Proposte dai nomi: si mostrano solo quelle libere. Senza indirizzo, la prima diventa la bozza del campo.
  useEffect(() => {
    if (!ideas.length) return;
    let live = true;
    // Al massimo 8 per richiesta: le proposte di riserva si controllano solo se le prime sono prese.
    const look = async () => {
      const first = await checkSlugs(id, ideas.slice(0, 8));
      if (!first || ideas.slice(0, 8).some((x) => first[x] === "available") || ideas.length <= 8) return first;
      const more = await checkSlugs(id, ideas.slice(8, 16));
      return more ? { ...first, ...more } : first;
    };
    void look().then((res) => {
      if (!live) return;
      if (res) setResults((r) => ({ ...r, ...res }));
      const list = res ? ideas.filter((s) => res[s] === "available") : [];
      setFree(list);
      if (!slug && !touched.current && list[0]) setValue(list[0]);
    });
    return () => {
      live = false;
    };
  }, [id, ideas, slug]);

  const candidate = slugify(value);
  const local: Check["status"] | null =
    candidate.length < SLUG_MIN ? "short" : !isValidSlug(candidate) ? "invalid" : candidate === slug ? "current" : null;
  const check: Check = { slug: candidate, status: local ?? results[candidate] ?? "checking" };
  const needsServer = !local && !(candidate in results);

  // Disponibilità di quello che si scrive, poco dopo l'ultimo tasto.
  useEffect(() => {
    if (!needsServer) return;
    let live = true;
    const timer = setTimeout(() => {
      void checkSlugs(id, [candidate]).then((res) => {
        if (live) setResults((r) => ({ ...r, [candidate]: res?.[candidate] ?? "unknown" }));
      });
    }, CHECK_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [candidate, id, needsServer]);

  const pick = (s: string) => {
    touched.current = true;
    setValue(s);
    setSave({ kind: "idle" });
  };

  const canSave = check.status === "available" && save.kind !== "saving";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    const chosen = candidate;
    setSave({ kind: "saving" });
    let reason = "error";
    const ok = await withVersion(async (version) => {
      const res = await saveSlug(id, chosen, version);
      if (res.ok) return res.updatedAt;
      reason = res.reason;
      return null;
    }).catch(() => false);
    if (ok) {
      setSlug(chosen);
      setValue(chosen);
      setFree((list) => list?.filter((s) => s !== chosen) ?? list);
      setSave({ kind: "saved" });
    } else {
      if (reason === "taken" || reason === "reserved") setResults((r) => ({ ...r, [chosen]: reason as SlugStatus }));
      setSave({ kind: "error", reason });
    }
  };

  // Il PIN sta fuori dai contenuti ma cambia la versione della bozza: passa dalla stessa coda.
  const applyPin = async (mode: "new" | "off") => {
    let result: PinResult | null = null;
    await withVersion(async () => {
      result = await setPin(id, mode);
      return result.ok ? result.updatedAt : null;
    });
    return result;
  };

  const statusText = (() => {
    switch (check.status) {
      case "checking":
        return t("status.checking");
      case "available":
        return t("status.available");
      case "current":
        return t("status.current");
      case "taken":
        return t("status.taken");
      case "reserved":
        return t("status.reserved");
      case "invalid":
        return t("status.invalid");
      case "short":
        return value ? t("status.short", { min: SLUG_MIN }) : "";
      default:
        return t("status.unknown");
    }
  })();
  const good = check.status === "available" || check.status === "current";
  const bad = check.status === "taken" || check.status === "reserved" || check.status === "invalid" || (check.status === "short" && !!value);
  const others = (ideas.length ? (free ?? []) : []).filter((s) => s !== candidate && s !== slug);

  return (
    <div className={styles.stack}>
      <section className={cn(styles.card, styles.linkCard)} aria-labelledby="link-attuale">
        <div className={styles.cardHead}>
          <h2 id="link-attuale" className={styles.cardTitle}>
            {t("currentTitle")}
          </h2>
          <span className={styles.badge}>{slug ? t("held") : t("notChosen")}</span>
        </div>
        <p className={styles.linkUrl}>
          <Icon name="link" size={18} />
          <span>
            {PUBLIC_HOST}/<strong>{slug ?? t("placeholder")}</strong>
          </span>
        </p>
        <p className={styles.autoText}>{slug ? t("heldText") : t("notChosenText")}</p>
      </section>

      <form className={styles.card} onSubmit={(e) => void submit(e)} aria-labelledby="link-scegli">
        <h2 id="link-scegli" className={styles.cardTitle}>
          {slug ? t("changeTitle") : t("chooseTitle")}
        </h2>
        <label htmlFor="link-slug" className="sr-only">
          {t("fieldLabel")}
        </label>
        <div className={cn(styles.slugField, bad && styles.slugFieldBad, good && styles.slugFieldGood)}>
          <span className={styles.slugHost} aria-hidden="true">
            {PUBLIC_HOST}/
          </span>
          <input
            id="link-slug"
            className={styles.slugInput}
            value={value}
            onChange={(e) => {
              touched.current = true;
              setValue(typingSlug(e.target.value));
              setSave({ kind: "idle" });
            }}
            onBlur={() => setValue((v) => slugify(v))}
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            maxLength={60}
            aria-describedby="link-stato link-regole"
            aria-invalid={bad || undefined}
          />
        </div>
        <p id="link-stato" role="status" aria-live="polite" className={cn(styles.slugStatus, good && styles.slugStatusGood, bad && styles.slugStatusBad)}>
          {check.status === "checking" && <span className={styles.spinner} aria-hidden="true" />}
          {good && <Icon name="check" size={14} />}
          {statusText}
        </p>
        <p id="link-regole" className={styles.hint}>
          {t("rules")}
        </p>

        {others.length > 0 && (
          <div className={styles.slugIdeas}>
            <p className="eyebrow">{t("ideas")}</p>
            <div className={styles.langChips}>
              {others.map((s) => (
                <button key={s} type="button" className={styles.langChip} onClick={() => pick(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <button type="submit" className={styles.autoButtonSage} disabled={!canSave}>
          {save.kind === "saving" ? <span className={styles.spinner} aria-hidden="true" /> : <Icon name="check" size={16} />}
          {slug ? t("saveChange") : t("save")}
        </button>
        <p role="status" aria-live="polite" className={cn(styles.slugStatus, save.kind === "saved" && styles.slugStatusGood)}>
          {save.kind === "saved" ? t("saved") : ""}
        </p>
        {save.kind === "error" && (
          <p role="alert" className={styles.photoError}>
            {t(`errors.${["taken", "reserved", "invalid", "published", "conflict"].includes(save.reason) ? save.reason : "error"}`)}
          </p>
        )}
      </form>

      {product === "invitation" && <PinCard id={id} initial={pin} apply={applyPin} />}

      <p className={styles.privacy}>{t("privacy")}</p>
    </div>
  );
}
