"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { InviteStage } from "@/components/invite/InviteStage";
import { Button, Field, Icon } from "@/components/ui";
import { checkGiftCode, unlockInvitation, type GiftCodeCheck } from "@/lib/publish/actions";
import styles from "../pubblica/PublishForm.module.css";

const CODE = /^UNFOLD-[A-Z0-9]{4,12}$/;

/**
 * Codice regalo prima della pubblicazione (decisione del 28/12/2026). Stessa verifica
 * immediata di "Pubblica"; usandolo l'invito si sblocca e si torna all'area sposi, dove
 * con il Complete ci sono già il Save the Date e il 3D Pop-Up.
 */
export function UnlockForm({ id, tier }: { id: string; tier: "essential" | "complete" }) {
  const t = useTranslations("unlock");
  const tp = useTranslations("publish");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [check, setCheck] = useState<GiftCodeCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const latest = useRef("");
  const normalized = code.trim().toUpperCase();

  useEffect(() => {
    latest.current = normalized;
    if (!CODE.test(normalized)) return;
    const timer = setTimeout(async () => {
      setChecking(true);
      const result = await checkGiftCode(id, normalized);
      if (latest.current !== normalized) return;
      setCheck(result);
      setChecking(false);
      if (result.status === "unlocked") router.push("/app");
    }, 400);
    return () => clearTimeout(timer);
  }, [id, normalized, router]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFailed(false);
    if (!CODE.test(normalized)) {
      setCheck({ status: "format", tier: null, source: null });
      return;
    }
    start(async () => {
      const result = await unlockInvitation(id, normalized);
      if (result.ok) {
        router.push(`/app?sbloccato=${id}`);
        return;
      }
      if (result.reason === "code") setCheck(result.code);
      else setFailed(true);
    });
  };

  const valid = check?.status === "valid";
  const willBeComplete = tier === "complete" || (valid && check.tier === "complete");
  const codeMessage = check && check.status !== "valid" ? tp(`codeStatus.${check.status}`) : undefined;

  return (
    <div className={styles.page}>
      <form className={styles.column} onSubmit={submit} noValidate>
        <header className={styles.topbar}>
          <Link href="/app" className={styles.back} aria-label={t("back")}>
            <Icon name="arrowLeft" size={18} />
          </Link>
        </header>

        <div className={styles.hero}>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 className={`title ${styles.title}`}>
            {t("titleStart")} <em>{t("titleEmphasis")}</em>
          </h1>
          <p className={styles.intro}>{t("intro")}</p>
        </div>

        <section className={styles.card}>
          <Field
            label={tp("codeLabel")}
            hint={tp("codeHint")}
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
            {valid && check.tier && check.source && (
              <p className={styles.valid}>
                <Icon name="check" size={16} />
                <span>
                  <strong>{tp("valid")}</strong> {tp("validText", { tier: tp(`tier.${check.tier}`), source: tp(`source.${check.source}`) })}
                  {check.tier === "complete" && tier === "essential" && <> {tp("upgrade")}</>}
                </span>
              </p>
            )}
          </div>
          <ul className={styles.perks}>
            {willBeComplete ? (
              <li>
                <Icon name="check" size={14} /> {t("included")}
              </li>
            ) : (
              <li>
                <Icon name="check" size={14} /> {t("essentialNote")}
              </li>
            )}
            <li>
              <Icon name="check" size={14} /> {t("publishLater")}
            </li>
          </ul>
        </section>

        {failed && (
          <div role="alert" className={styles.error}>
            <p>{t("failed")}</p>
          </div>
        )}

        <div className={styles.actions}>
          <Button type="submit" block loading={pending}>
            {pending ? t("submitting") : t("submit")}
          </Button>
        </div>
      </form>
      <InviteStage id={id} />
    </div>
  );
}
