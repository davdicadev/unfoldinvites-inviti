"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { moveTemplate, setTemplateVisible, updateTrack } from "./actions";

export function TemplateControls({ id, name, visible, canUp, canDown, available }: { id: string; name: string; visible: boolean; canUp: boolean; canDown: boolean; available: boolean }) {
  const t = useTranslations("adminCatalog");
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<boolean>) => start(async () => { await fn(); router.refresh(); });
  return (
    <span className="cat-list__tools">
      <button type="button" className="icon-btn" aria-label={t("moveUp", { name })} disabled={!canUp || pending} onClick={() => run(() => moveTemplate(id, -1))}>↑</button>
      <button type="button" className="icon-btn" aria-label={t("moveDown", { name })} disabled={!canDown || pending} onClick={() => run(() => moveTemplate(id, 1))}>↓</button>
      <span className="small">{visible ? t("visible") : t("hidden")}</span>
      <button type="button" role="switch" className="switch" aria-checked={visible} aria-label={t("showInCatalog", { name })}
        disabled={pending || (!available && !visible)} onClick={() => run(() => setTemplateVisible(id, !visible))} />
    </span>
  );
}

export function TrackControls({ id, title, active, minTier }: { id: string; title: string; active: boolean; minTier: "essential" | "complete" }) {
  const t = useTranslations("adminCatalog");
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<boolean>) => start(async () => { await fn(); router.refresh(); });
  return (
    <span className="cat-list__tools">
      <select className="input input-sm" aria-label={t("tierOf", { title })} value={minTier} disabled={pending}
        onChange={(e) => run(() => updateTrack(id, { min_tier: e.target.value as "essential" | "complete" }))}>
        <option value="essential">Essential</option>
        <option value="complete">Complete</option>
      </select>
      <button type="button" role="switch" className="switch" aria-checked={active} aria-label={t("trackActive", { title })} disabled={pending}
        onClick={() => run(() => updateTrack(id, { is_active: !active }))} />
    </span>
  );
}
