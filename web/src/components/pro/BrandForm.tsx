"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, useToast } from "@/components/ui";
import { removeLogo, saveBrand } from "@/lib/pro/actions";
import { SIGNATURE_MAX } from "@/lib/pro/rules";
import styles from "./Pro.module.css";

const MAX = 4 * 1024 * 1024;

/** Logo, firma e sito dello studio, con l'esempio di come li vedono gli ospiti. */
export function BrandForm({ studio, logo, signature, website, submit, next }: { studio: string; logo: string | null; signature: string; website: string; submit: string; next?: string }) {
  const t = useTranslations("pro");
  const router = useRouter();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [line, setLine] = useState(signature);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);

  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX) return setError("too_big");
    setError(null);
    setUploading(true);
    const body = new FormData();
    body.set("file", f);
    const res = await fetch("/api/pro/logo", { method: "POST", body }).catch(() => null);
    const out = res && !res.ok ? ((await res.json().catch(() => null)) as { error?: string } | null) : null;
    setUploading(false);
    if (file.current) file.current.value = "";
    if (!res?.ok) return setError(["format", "too_big", "damaged"].includes(out?.error ?? "") ? out!.error! : "generic");
    router.refresh();
  };
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    start(async () => {
      const res = await saveBrand(form).catch(() => null);
      if (!res?.ok) return setError(res?.error ?? "generic");
      setError(null);
      if (next) router.push(next);
      else toast.show(t("brand.saved"));
    });
  };
  const text = line.trim() || t("brand.curated", { studio });
  // eslint-disable-next-line @next/next/no-img-element -- logo già ridotto, servito dallo storage
  const image = logo && <img src={logo} alt="" />;
  return (
    <div className={styles.brandGrid}>
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.group}>
          <span className={styles.label}>{t("brand.logo")}</span>
          <p className={styles.note}>{t("brand.logoHint")}</p>
          <div className={styles.row}>
            <input ref={file} id="logo-file" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-label={t("brand.upload")} onChange={(e) => void upload(e.target.files?.[0])} />
            <Button variant="secondary" size="sm" loading={uploading} onClick={() => file.current?.click()}>
              {t(logo ? "brand.replace" : "brand.upload")}
            </Button>
            {logo && (
              <button type="button" className={styles.textButton} onClick={() => start(async () => void ((await removeLogo().catch(() => null))?.ok ?? setError("generic")))}>
                {t("brand.remove")}
              </button>
            )}
          </div>
        </div>
        <Field name="signature" label={t("brand.signature")} hint={t("brand.signatureHint", { studio })} value={line} onChange={(e) => setLine(e.target.value)} maxLength={SIGNATURE_MAX} autoComplete="off" />
        <Field name="website" type="url" inputMode="url" label={t("brand.website")} hint={t("brand.websiteHint")} placeholder="https://" defaultValue={website} maxLength={200} autoComplete="url" error={error === "website" ? t("errors.website") : undefined} />
        {error && error !== "website" && (
          <p role="alert" className={styles.error}>
            {t(`errors.${error}`)}
          </p>
        )}
        <Button type="submit" loading={pending} block>
          {submit}
        </Button>
      </form>
      <figure className={styles.brandPreview} aria-label={t("brand.preview")}>
        <figcaption>{t("brand.preview")}</figcaption>
        <div className={styles.brandEnvelope}>
          <span className={styles.brandSeal}>{image || studio}</span>
          <svg viewBox="0 0 172 116" fill="none" aria-hidden="true">
            <rect x=".5" y=".5" width="171" height="115" fill="#fbf8f2" stroke="#d9cfc0" />
            <path d="M1 1l85 64L171 1" stroke="#d9cfc0" />
            <circle cx="86" cy="62" r="17" fill="#4f6b5a" />
          </svg>
          <small>{t("brand.onEnvelope")}</small>
        </div>
        <div className={styles.brandClosing}>
          {image}
          <p>{text}</p>
          <small>{t("brand.inClosing")}</small>
        </div>
      </figure>
    </div>
  );
}
