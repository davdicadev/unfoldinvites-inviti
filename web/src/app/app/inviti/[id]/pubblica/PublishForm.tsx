"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { InviteStage } from "@/components/invite/InviteStage";
import { Button, Field, Icon, Segmented } from "@/components/ui";
import { checkGiftCode, publishInvitation, type GiftCodeCheck, type PublishResult } from "@/lib/publish/actions";
import { WaitlistForm } from "./WaitlistForm";
import styles from "./PublishForm.module.css";

type Props = {
  id: string;
  product: "invitation" | "save_the_date" | "save_the_date_popup";
  tier: "essential" | "complete";
  url: string | null;
  /** locked: serve un codice. unlocked: sbloccato ma mai pubblicato. published: già online (Ripubblica). */
  state: "locked" | "unlocked" | "published";
  termsUrl: string;
  /** Sezioni con testi o foto ancora d'esempio. */
  examples: string[];
  waitlist: { email: string; joined: boolean; privacyUrl: string };
};

const CODE = /^UNFOLD-[A-Z0-9]{4,12}$/;
type ErrorReason = Exclude<PublishResult, { ok: true }>["reason"];

export function PublishForm({ id, product, tier, url, state, termsUrl, examples, waitlist }: Props) {
  const t = useTranslations("publish");
  const router = useRouter();
  const [tab, setTab] = useState<"code" | "none">("code");
  const [code, setCode] = useState("");
  const [check, setCheck] = useState<GiftCodeCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<ErrorReason | null>(null);
  const [publishing, startPublish] = useTransition();
  const latest = useRef("");

  const needsCode = state === "locked";
  const normalized = code.trim().toUpperCase();

  // Verifica immediata: solo quando il codice ha il formato giusto (ogni verifica conta come tentativo).
  useEffect(() => {
    latest.current = normalized;
    if (!needsCode || !CODE.test(normalized)) return;
    const timer = setTimeout(async () => {
      setChecking(true);
      const result = await checkGiftCode(id, normalized);
      if (latest.current !== normalized) return;
      setCheck(result);
      setChecking(false);
      if (result.status === "unlocked") router.refresh();
    }, 400);
    return () => clearTimeout(timer);
  }, [id, needsCode, normalized, router]);

  const onCode = (value: string) => {
    setCode(value);
    setCheck(null);
    setChecking(false);
    setError(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needsCode && !CODE.test(normalized)) {
      setCheck({ status: "format", tier: null, source: null });
      return;
    }
    startPublish(async () => {
      const result = await publishInvitation(id, needsCode ? normalized : null);
      if (result.ok) {
        router.push(`/app/inviti/${id}/pubblicato`);
        return;
      }
      if (result.reason === "code") setCheck(result.code);
      else setError(result.reason);
    });
  };

  // Save the Date e Pop-Up: già sbloccati con il Complete, cambiano solo i testi.
  const extra = product === "invitation" ? null : { product: t(`products.${product}`) };
  const valid = check?.status === "valid";
  const codeMessage = check && check.status !== "valid" ? t(`codeStatus.${check.status}`) : undefined;
  const intro = state === "published" ? "introRepublish" : state === "unlocked" ? "introUnlocked" : "intro";

  return (
    <div className={styles.page}>
      <form className={styles.column} onSubmit={submit} noValidate>
        <header className={styles.topbar}>
          <Link href={`/app/inviti/${id}/anteprima`} className={styles.back} aria-label={t("back")}>
            <Icon name="arrowLeft" size={18} />
          </Link>
        </header>

        <div className={styles.hero}>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 className={`title ${styles.title}`}>
            {t("titleStart")} <em>{t("titleEmphasis")}</em>
          </h1>
          {url && <p className={styles.intro}>{extra ? t(`extra.${intro}`, { ...extra, url }) : t(intro, { url })}</p>}
        </div>

        {examples.length > 0 && (
          <div className={styles.examples}>
            <p>
              <strong>{t("examplesTitle")}</strong> {t("examplesText", { list: examples.join(", ") })}
            </p>
            <Link href={`/app/inviti/${id}/modifica/sezioni`}>{t("examplesCta")}</Link>
          </div>
        )}

        {needsCode && (
          <>
            <Segmented
              mode="tabs"
              label={t("how")}
              idPrefix="pubblica"
              value={tab}
              onChange={setTab}
              options={[
                { value: "code", label: t("haveCode") },
                { value: "none", label: t("noCode") },
              ]}
            />

            {tab === "code" ? (
              <section id="pubblica-code" role="tabpanel" aria-labelledby="pubblica-tab-code" className={styles.card}>
                <Field
                  label={t("codeLabel")}
                  hint={t("codeHint")}
                  value={code}
                  onChange={(e) => onCode(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={24}
                  className={styles.codeField}
                  error={codeMessage}
                />
                <div role="status" className={styles.statusSlot}>
                  {checking && <p className={styles.checking}>{t("checking")}</p>}
                  {valid && check.tier && check.source && (
                    <p className={styles.valid}>
                      <Icon name="check" size={16} />
                      <span>
                        <strong>{t("valid")}</strong> {t("validText", { tier: t(`tier.${check.tier}`), source: t(`source.${check.source}`) })}
                        {check.tier === "complete" && tier === "essential" && <> {t("upgrade")}</>}
                      </span>
                    </p>
                  )}
                </div>
                <ul className={styles.perks}>
                  <li>
                    <Icon name="check" size={14} /> {t("perks.online")}
                  </li>
                  {(tier === "complete" || check?.tier === "complete") && (
                    <li>
                      <Icon name="check" size={14} /> {t("perks.rsvp")}
                    </li>
                  )}
                  {(tier === "complete" || check?.tier === "complete") && (
                    <li>
                      <Icon name="check" size={14} /> {t("perks.bundle")}
                    </li>
                  )}
                  <li>
                    <Icon name="check" size={14} /> {t("perks.offline")}
                  </li>
                </ul>
              </section>
            ) : (
              <section id="pubblica-none" role="tabpanel" aria-labelledby="pubblica-tab-none" className={styles.card}>
                <h2 className={styles.cardTitle}>{t("noCodeTitle")}</h2>
                <p className={styles.cardText}>{t("noCodeText")}</p>
                <WaitlistForm id={id} email={waitlist.email} joined={waitlist.joined} privacyUrl={waitlist.privacyUrl} termsUrl={termsUrl} />
              </section>
            )}
          </>
        )}

        <p className={styles.note}>
          <Icon name="lock" size={16} />
          <span>{t("privacy")}</span>
        </p>

        {error && (
          <div role="alert" className={styles.error}>
            <p>{t(`errors.${error}`)}</p>
            {error === "noSlug" && <Link href={`/app/inviti/${id}/modifica/link`}>{t("errors.noSlugLink")}</Link>}
            {error === "invalid" && <Link href={`/app/inviti/${id}/modifica/sezioni`}>{t("errors.invalidLink")}</Link>}
          </div>
        )}

        {(!needsCode || tab === "code") && (
          <div className={styles.actions}>
            <Button type="submit" block loading={publishing}>
              {publishing ? t("publishing") : state === "published" ? t("republish") : extra ? t("extra.submit", extra) : t("submit")}
            </Button>
            {needsCode && (
              <p className={styles.foot}>
                {t("footStart")} <a href={termsUrl}>{t("terms")}</a>.
              </p>
            )}
          </div>
        )}
      </form>
      <InviteStage id={id} />
    </div>
  );
}
