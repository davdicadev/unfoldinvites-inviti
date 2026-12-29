"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, ButtonLink, useToast } from "@/components/ui";
import { reviewLinkOf, sendToCouple } from "@/lib/pro/actions";
import type { WeddingState } from "@/lib/pro/rules";
import { publishInvitation } from "@/lib/publish/actions";
import styles from "./Pro.module.css";

type Props = {
  id: string;
  canEdit: boolean;
  state: WeddingState;
  online: boolean;
  url: string | null;
  hasCouple: boolean;
  sent: boolean;
  approved: boolean;
  /** Modificato dopo l'approvazione. */
  changed: boolean;
  /** L'invito partner è già stato usato. */
  paid: boolean;
  credits: number;
};

const REASONS = ["notApproved", "noCredits", "notPartner", "noSlug", "invalid", "upload", "slugChanged"];

/** Azioni della fascia verde: la prossima cosa da fare è il pulsante pieno. */
export function WeddingActions({ id, canEdit, state, online, url, hasCouple, sent, approved, changed, paid, credits }: Props) {
  const t = useTranslations("pro");
  const toast = useToast();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [pending, start] = useTransition();

  const send = (again: boolean) =>
    start(async () => {
      const res = await sendToCouple(id, again).catch(() => null);
      setError(res?.ok ? null : (res?.error ?? "generic"));
      if (res?.ok) toast.show(t("wedding.sent"));
    });
  const copy = () =>
    start(async () => {
      const link = await reviewLinkOf(id).catch(() => null);
      if (!link) return setError("generic");
      await navigator.clipboard?.writeText(link).then(
        () => toast.show(t("wedding.linkCopied")),
        () => setError("generic"),
      );
    });
  const publish = () => {
    if (!paid && credits < 1) return setError("noCredits");
    // La prima volta usa un invito partner: si chiede conferma.
    if (!paid && !asking) return setAsking(true);
    setAsking(false);
    start(async () => {
      const res = await publishInvitation(id, null).catch(() => null);
      if (res?.ok) {
        setError(null);
        router.refresh();
        return toast.show(t("wedding.published"));
      }
      setError(res && REASONS.includes(res.reason) ? res.reason : "generic");
    });
  };
  const primary = "light" as const;
  const other = "ghostLight" as const;
  return (
    <div className={styles.bandActions}>
      <div className={styles.row}>
        {canEdit && (
          <ButtonLink href={`/app/inviti/${id}/modifica/giorni`} variant={other}>
            {t("wedding.edit")}
          </ButtonLink>
        )}
        {url ? (
          <a className={styles.ghostLink} href={url} target="_blank" rel="noopener">
            {t("wedding.open")}
          </a>
        ) : (
          <ButtonLink href={`/app/inviti/${id}/anteprima`} variant={other}>
            {t("wedding.preview")}
          </ButtonLink>
        )}
        {canEdit && !approved && !online && (
          <Button variant={primary} loading={pending} disabled={!hasCouple} onClick={() => send(false)}>
            {t(sent ? "wedding.remind" : "wedding.send")}
          </Button>
        )}
        {canEdit && approved && changed && !online && (
          <Button variant={other} loading={pending} onClick={() => send(true)}>
            {t("wedding.again")}
          </Button>
        )}
        {canEdit && (approved || online) && state !== "done" && (
          <Button variant={primary} loading={pending} onBlur={() => setAsking(false)} onClick={publish}>
            {t(online ? "wedding.republish" : "wedding.publish")}
          </Button>
        )}
      </div>
      {canEdit && sent && !approved && !online && (
        <button type="button" className={styles.lightButton} disabled={pending} onClick={copy}>
          {t("wedding.copyLink")}
        </button>
      )}
      <p role="status" className={styles.bandNote}>
        {error ? t(`errors.${error}`) : asking ? t("wedding.creditNote", { n: credits }) : ""}
      </p>
    </div>
  );
}
