"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { useTranslations } from "next-intl";
import { cropRules } from "@unfold/templates/client";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { panCrop, type Crop } from "@/lib/editor/crop";
import styles from "./PhotoCrop.module.css";

export type Frame = { w: number; h: number; shape: "rect" | "arch" | "oval" };
const CENTER: Crop = { x: 50, y: 50, zoom: 1 };
const PROPS = ["object-position", "transform-origin", "scale"];

/** Una foto con il suo ritaglio, come nell'invito (gli stili passano da JavaScript: la CSP non ammette style=""). */
export function CroppedPhoto({ src, crop, className, onSize }: { src: string; crop?: Crop | null; className?: string; onSize?: (w: number, h: number) => void }) {
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const rules = cropRules(crop) ?? {};
    for (const p of PROPS) {
      if (rules[p]) img.current?.style.setProperty(p, rules[p]);
      else img.current?.style.removeProperty(p);
    }
  }, [crop]);
  // eslint-disable-next-line @next/next/no-img-element -- foto privata servita dal nostro dominio
  return <img ref={img} className={className} src={src} alt="" draggable={false} decoding="async" onLoad={(e) => onSize?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)} />;
}

/**
 * Ritaglio e posizione della foto dentro la cornice del design. Si trascina con il dito o il mouse,
 * si ingrandisce con il cursore, la rotella o due dita; da tastiera, con le frecce.
 */
export function PhotoCrop({ src, frame, initial, onDone, onClose }: { src: string; frame: Frame; initial?: Crop | null; onDone: (crop: Crop | null) => void; onClose: () => void }) {
  const t = useTranslations("editor.photos.crop");
  const [crop, setCrop] = useState<Crop>(initial ?? CENTER);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);
  // Cornice senza misure sue (mosaico): prende le proporzioni della foto.
  const w = frame.w || size?.w || 1;
  const h = frame.h || size?.h || 1;
  useEffect(() => {
    box.current?.style.setProperty("--frame-w", String(w));
    box.current?.style.setProperty("--frame-h", String(h));
  }, [w, h]);

  const pan = (dx: number, dy: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (rect && size) setCrop((c) => panCrop(c, dx, dy, { w: rect.width, h: rect.height }, size));
  };
  const zoomBy = (factor: number) => setCrop((c) => ({ ...c, zoom: Math.min(3, Math.max(1, Math.round(c.zoom * factor * 100) / 100)) }));

  const onMove = (e: PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      const from = Math.hypot(before.x - other.x, before.y - other.y);
      if (from > 0) zoomBy(Math.hypot(now.x - other.x, now.y - other.y) / from);
    } else pan(now.x - before.x, now.y - before.y);
    pointers.current.set(e.pointerId, now);
  };
  const release = (e: PointerEvent) => pointers.current.delete(e.pointerId);
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 30 : 10;
    const move = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (move) pan(move[0], move[1]);
    else if (e.key === "+" || e.key === "=") zoomBy(1.1);
    else if (e.key === "-") zoomBy(1 / 1.1);
    else return;
    e.preventDefault();
  };
  const onWheel = (e: WheelEvent) => zoomBy(e.deltaY < 0 ? 1.06 : 1 / 1.06);

  const centered = crop.x === 50 && crop.y === 50 && crop.zoom === 1;
  return (
    <dialog ref={dialog} className={styles.dialog} aria-label={t("title")} onClose={onClose}>
      <h2 className={styles.title}>{t("title")}</h2>
      <p className={styles.text}>{t("hint")}</p>
      <div
        ref={box}
        className={cn(styles.frame, styles[frame.shape])}
        role="group"
        aria-label={t("area")}
        tabIndex={0}
        onKeyDown={onKey}
        onWheel={onWheel}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerMove={onMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <CroppedPhoto src={src} crop={crop} className={styles.photo} onSize={(iw, ih) => setSize({ w: iw || 1, h: ih || 1 })} />
      </div>
      <label className={styles.zoom}>
        <span>{t("zoom")}</span>
        <input type="range" min={1} max={3} step={0.01} value={crop.zoom} onChange={(e) => setCrop((c) => ({ ...c, zoom: Number(e.target.value) }))} />
      </label>
      <div className={styles.actions}>
        <Button variant="secondary" size="sm" disabled={centered} onClick={() => setCrop(CENTER)}>
          {t("reset")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => dialog.current?.close()}>
          {t("cancel")}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            onDone(centered ? null : crop);
            dialog.current?.close();
          }}
        >
          {t("save")}
        </Button>
      </div>
    </dialog>
  );
}
