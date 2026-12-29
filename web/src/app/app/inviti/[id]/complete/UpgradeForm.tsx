"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { InviteStage } from "@/components/invite/InviteStage";
import { Button, ButtonLink, Field, Icon } from "@/components/ui";
import { checkUpgradeCode, upgradeInvitation, type GiftCodeCheck } from "@/lib/publish/actions";
import { COMPLETE_ONLY } from "@/lib/pricing";
import styles from "../pubblica/PublishForm.module.css";

const CODE = /^UNFOLD-[A-Z0-9]{4,12}$/;

/** "Passate a Complete": cosa si aggiunge, la differenza da pagare, il codice Complete (Stripe dopo). */
export function UpgradeForm({ id, price, published }: { id: string; price: string; published: boolean }) {
  const t = useTranslations("toComplete");
  const tp = useTranslations("publish");
  const [code, setCode] = useState("");
  const [check, setCheck] = useState<GiftCodeCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const latest = useRef("");
  const normalized = code.trim().toUpperCase();

  useEffect(() => {
    latest.current = normalized;
    if (!CODE.test(normalized)) return;
    const timer = setTimeout(async () => {
      setChecking(true);
      const result = await checkUpgradeCode(id, normalized);
      if (latest.current !== normalized) return;
      setCheck(result);
      setChecking(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [id, normalized]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFailed(false);
    if (!CODE.test(normalized)) {
      setCheck({ status: "format", tier: null, source: null });
      return;
    }
    start(async () => {
      const result = await upgradeInvitation(id, normalized);
      if (result.ok) setDone(true);
      else if (result.reason === "code") setCheck(result.code);
      else setFailed(true);
    });
  };

  const codeMessage =
    check && check.status !== "valid" ? (check.status === "tier_too_low" ? t("essentialCode") : tp(`codeStatus.${check.status}`)) : undefined;
  const tPlans = useTranslations("plans");
  // "Giorni di festa: Fino a 3", "Galleria, lista nozze e IBAN": dallo stesso elenco del confronto.
  const features = COMPLETE_ONLY.map((f) => [tPlans(`${f.key}.label` as never), f.complete === "text" && tPlans(`${f.key}.complete` as never)].filter(Boolean).join(": "));

  if (done) {
    return (
      <div className={styles.page}>
        <div className={styles.column}>
          <div className={styles.hero}>
            <p className="eyebrow">{t("eyebrow")}</p>
            <h1 className={`title ${styles.title}`}>
              {t("doneStart")} <em>{t("doneEmphasis")}</em>
            </h1>
            <p className={styles.intro} role="status">
              {published ? t("doneTextPublished") : t("doneText")}
            </p>
          </div>
          <div className={styles.actions}>
            <ButtonLink href={`/app/inviti/${id}/modifica/sezioni`} block>
              {t("doneEditor")}
            </ButtonLink>
            <ButtonLink href="/app" variant="secondary" block>
              {t("doneHome")}
            </ButtonLink>
          </div>
        </div>
        <InviteStage id={id} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <form className={styles.column} onSubmit={submit} noValidate>
        <header className={styles.topbar}>
          <Link href={`/app/inviti/${id}/modifica/giorni`} className={styles.back} aria-label={t("back")}>
            <Icon name="arrowLeft" size={18} />
          </Link>
        </header>

        <div className={styles.hero}>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 className={`title ${styles.title}`}>
            {t("titleStart")} <em>{t("titleEmphasis")}</em>
          </h1>
          <p className={styles.intro}>{t("intro", { price })}</p>
        </div>

        <section className={styles.card} aria-labelledby="complete-features">
          <h2 id="complete-features" className={styles.cardTitle}>
            {t("featuresTitle")}
          </h2>
          <ul className={styles.perks}>
            {features.map((f) => (
              <li key={f}>
                <Icon name="check" size={14} /> {f}
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{t("codeTitle", { price })}</h2>
          <Field
            label={tp("codeLabel")}
            hint={t("codeHint", { price })}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setCheck(null);
              setChecking(false);
              setFailed(false);
            }}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={24}
            className={styles.codeField}
            error={codeMessage}
          />
          <div role="status" className={styles.statusSlot}>
            {checking && <p className={styles.checking}>{tp("checking")}</p>}
            {check?.status === "valid" && (
              <p className={styles.valid}>
                <Icon name="check" size={16} />
                <span>
                  <strong>{tp("valid")}</strong> {t("validText")}
                </span>
              </p>
            )}
          </div>
        </section>

        {failed && (
          <div role="alert" className={styles.error}>
            <p>{t("failed")}</p>
          </div>
        )}

        <div className={styles.actions}>
          <Button type="submit" block loading={pending}>
            {pending ? t("submitting") : t("submit", { price })}
          </Button>
          <p className={styles.foot}>{t("foot")}</p>
        </div>
      </form>
      <InviteStage id={id} />
    </div>
  );
}
