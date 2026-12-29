"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useEditor } from "./EditorContext";
import styles from "./SchemaFields.module.css";

/**
 * Scelta di un'icona (x-widget "icon"): un menu a tendina con l'anteprima di ogni icona
 * disegnata come nell'invito (stesso tratto del template). Dentro, una griglia di radio
 * native: frecce, Tab e Spazio funzionano come in ogni gruppo di radio.
 */
export function IconPicker(p: { label: string; path: string; options: string[]; value: string | undefined; onChange: (v: string) => void }) {
  const t = useTranslations("editor.icons");
  const { icons } = useEditor();
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = p.value && p.options.includes(p.value) ? p.value : undefined;
  // La scelta all'apertura: con Esc si torna a questa (le frecce cambiano subito la scelta).
  const before = useRef<string | undefined>(undefined);
  const { onChange } = p;
  const name = (o: string) => (t.has(o) ? t(o) : o);

  // Chiusura con Esc o con un clic fuori dal menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (before.current !== undefined) onChange(before.current);
      setOpen(false);
      trigger.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, onChange]);

  // All'apertura il fuoco va sull'icona scelta (o sulla prima).
  useEffect(() => {
    if (!open) return;
    const input = box.current?.querySelector<HTMLInputElement>("input:checked") ?? box.current?.querySelector<HTMLInputElement>("input");
    input?.focus();
  }, [open]);

  const preview = (o: string) =>
    icons[o] ? <span className={styles.iconSvg} aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[o] }} /> : <span className={styles.iconSvg} aria-hidden="true" />;

  return (
    <div className={styles.field} ref={box}>
      <span className={styles.label} id={`${id}-label`}>
        {p.label}
      </span>
      <button
        ref={trigger}
        type="button"
        className={styles.iconTrigger}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-labelledby={`${id}-label ${id}-value`}
        data-path={p.path}
        onClick={() => {
          before.current = current;
          setOpen((v) => !v);
        }}
      >
        {current && preview(current)}
        <span id={`${id}-value`} className={styles.iconValue}>
          {current ? name(current) : t("choose")}
        </span>
        <Icon name="chevronDown" size={16} />
      </button>
      {open && (
        <div id={`${id}-menu`} className={styles.iconMenu} role="radiogroup" aria-labelledby={`${id}-label`}>
          {p.options.map((o) => (
            <label key={o} className={cn(styles.iconOption, o === current && styles.iconOptionOn)}>
              <input
                type="radio"
                name={`${id}-icon`}
                value={o}
                checked={o === current}
                className={styles.iconRadio}
                onChange={() => p.onChange(o)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  p.onChange(o);
                  setOpen(false);
                  trigger.current?.focus();
                }}
                onClick={(e) => {
                  // Un clic (non le frecce, che cambiano solo la scelta) chiude il menu.
                  if (e.detail === 0) return;
                  setOpen(false);
                  trigger.current?.focus();
                }}
              />
              {preview(o)}
              <span className={styles.iconName}>{name(o)}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
