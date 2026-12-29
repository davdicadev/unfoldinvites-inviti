"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui";
import { EnvelopePicker } from "@/app/app/inizia/StartForm";
import { changeEnvelope } from "@/lib/invitations/envelope-actions";
import type { CatalogItem } from "@/lib/templates/catalog";
import styles from "../privacy/page.module.css";

export function EnvelopeForm({ id, current, catalog, online }: { id: string; current: string; catalog: CatalogItem[]; online: boolean }) {
  const t = useTranslations("envelope");
  const start = useTranslations("start");
  const [saved, setSaved] = useState(current);
  const [value, setValue] = useState(current);
  const [adjusted, setAdjusted] = useState<string[] | null>(null);
  const [error, setError] = useState<"closed" | "failed" | null>(null);
  const [pending, run] = useTransition();

  const change = () =>
    run(async () => {
      setError(null);
      const res = await changeEnvelope(id, value).catch(() => null);
      if (!res?.ok) return setError(res?.reason ?? "failed");
      setSaved(value);
      setAdjusted(res.adjusted);
    });

  const name = catalog.find((c) => c.id === saved)?.name ?? "";
  return (
    <>
      <EnvelopePicker
        label={start("envelopeGroup")}
        items={catalog}
        value={value}
        onChange={(v) => {
          setValue(v);
          setAdjusted(null);
        }}
        tagline={(c) => (start.has(`collections.${c}`) ? start(`collections.${c}`) : "")}
      />
      {error && (
        <p role="alert" className={styles.alert}>
          {t(`errors.${error}`)}
        </p>
      )}
      <div role="status" className={styles.form}>
        {adjusted && (
          <>
            <p className={styles.text}>{t(online ? "doneOnline" : "done", { name })}</p>
            {adjusted.length > 0 && <p className={styles.text}>{t("adjusted", { list: adjusted.join(", ") })}</p>}
          </>
        )}
      </div>
      {adjusted ? (
        <>
          <ButtonLink href={`/app/inviti/${id}/anteprima`} block>
            {t("preview")}
          </ButtonLink>
          <ButtonLink href={online ? `/app/inviti/${id}/pubblica` : `/app/inviti/${id}/modifica/sezioni`} block variant="secondary">
            {t(online ? "republish" : "edit")}
          </ButtonLink>
        </>
      ) : (
        <Button block disabled={value === saved} loading={pending} onClick={change}>
          {t("cta")}
        </Button>
      )}
    </>
  );
}
