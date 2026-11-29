"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { deletePhoto, uploadPhoto } from "@/lib/wizard/photos";
import { Field, isPhotoNode, resolveNode } from "./fields";
import { LangSwitch } from "./LangSwitch";
import { photoUrl } from "./media";
import { useWizard } from "./WizardContext";

type Photo = { src: string; alt?: unknown; width?: number; height?: number };
type Section = { type: string; enabled?: boolean; [k: string]: unknown };

const ACCEPT = "image/jpeg,image/png,image/webp";

export function StepFoto() {
  const t = useTranslations("wizard.photos");
  const { content, update, schema, catalog, id, assetBase } = useWizard();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Le foto delle pagine accese, lette dallo schema: un campo foto o un elenco di foto.
  const slots: { i: number; key: string; list: boolean; min: number; max: number; label: string; section: string }[] = [];
  (content.sections as Section[]).forEach((s, i) => {
    if (s.enabled === false) return;
    const def = resolveNode(schema, schema.$defs[s.type]);
    for (const [key, raw] of Object.entries<Record<string, unknown>>(def.properties ?? {})) {
      const n = resolveNode(schema, raw);
      const section = catalog.find((c) => c.type === s.type)?.label ?? s.type;
      const label = (n["x-label"] as string) ?? key;
      if (n.type === "array" && isPhotoNode(schema, n.items)) slots.push({ i, key, list: true, min: n.minItems ?? 0, max: n.maxItems ?? 12, label, section });
      else if (isPhotoNode(schema, n)) slots.push({ i, key, list: false, min: 0, max: 1, label, section });
    }
  });

  const setValue = (i: number, key: string, v: unknown) =>
    update((c) => ({ ...c, sections: (c.sections as Section[]).map((s, j) => (j === i ? { ...s, [key]: v } : s)) }));

  async function upload(file: File, slotKey: string): Promise<Photo | null> {
    setError(null);
    if (file.size > 15 * 1024 * 1024) { setError(t("tooBig")); return null; }
    setBusy(slotKey);
    const fd = new FormData();
    fd.set("file", file);
    const r = await uploadPhoto(id, fd);
    setBusy(null);
    if (!r.ok) { setError(t(r.error)); return null; }
    // Senza descrizione: va scritta (è obbligatoria per pubblicare, serve a chi non vede).
    return { src: r.src, width: r.width, height: r.height };
  }

  if (!slots.length) return <div className="step"><p className="panel panel--sage">{t("none")}</p></div>;

  return (
    <div className="step">
      <LangSwitch />
      {error ? <p role="alert" className="error">{error}</p> : null}
      {slots.map((slot) => {
        const sec = (content.sections as Section[])[slot.i];
        const value = sec[slot.key];
        const photos: Photo[] = slot.list ? ((value as Photo[]) ?? []) : value ? [value as Photo] : [];
        const slotKey = `${slot.i}-${slot.key}`;
        const replace = (k: number, p: Photo | null) => {
          const old = photos[k];
          if (old?.src?.startsWith("upload://") && (!p || p.src !== old.src)) void deletePhoto(old.src);
          if (!slot.list) return setValue(slot.i, slot.key, p);
          // Foto nuova, descrizione nuova: quella vecchia parlava di un'altra foto.
          const next = p ? photos.map((x, j) => (j === k ? p : x)) : photos.filter((_, j) => j !== k);
          setValue(slot.i, slot.key, next);
        };
        return (
          <section key={slotKey} className="panel" aria-labelledby={`ph-${slotKey}`}>
            <div className="row-between">
              <h2 id={`ph-${slotKey}`} className="caps">{slot.section} · {slot.label}</h2>
              {slot.list ? <span className="small">{t("count", { n: photos.length, max: slot.max })}</span> : null}
            </div>
            <ul className="photo-grid">
              {photos.map((p, k) => (
                <li key={`${p.src}-${k}`} className="photo-card">
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto degli sposi o di esempio */}
                  <img src={photoUrl(p.src, assetBase)} alt="" className="photo-card__img" />
                  <div className="photo-card__tools">
                    <PickButton label={t("replace")} busy={busy === `${slotKey}-${k}`} onFile={async (f) => { const r = await upload(f, `${slotKey}-${k}`); if (r) replace(k, r); }} />
                    <button type="button" className="link-serif" disabled={slot.list && photos.length <= slot.min} onClick={() => replace(k, null)}>{t("remove")}</button>
                  </div>
                  <Field name="alt" raw={resolveNode(schema, schema.$defs.photo).properties.alt} value={p.alt} path={`/sections/${slot.i}/${slot.key}${slot.list ? `/${k}` : ""}/alt`}
                    onChange={(v) => {
                      if (!slot.list) return setValue(slot.i, slot.key, { ...p, alt: v });
                      setValue(slot.i, slot.key, photos.map((x, j) => (j === k ? { ...x, alt: v } : x)));
                    }} />
                </li>
              ))}
            </ul>
            {photos.length < slot.max ? (
              <PickButton label={slot.list ? t("add") : t("upload")} primary busy={busy === slotKey} onFile={async (f) => {
                const r = await upload(f, slotKey);
                if (!r) return;
                setValue(slot.i, slot.key, slot.list ? [...photos, r] : r);
              }} />
            ) : null}
            {slot.list && photos.length < slot.min ? <p className="small">{t("atLeast", { min: slot.min })}</p> : null}
          </section>
        );
      })}
      <p className="notice">{t("privacy")}</p>
    </div>
  );
}

function PickButton({ label, onFile, busy, primary }: { label: string; onFile: (f: File) => void; busy?: boolean; primary?: boolean }) {
  const t = useTranslations("wizard.photos");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={primary ? "pill" : "link-serif"} disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? t("uploading") : label}
      </button>
      <input ref={ref} type="file" accept={ACCEPT} className="visually-hidden" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
    </>
  );
}
