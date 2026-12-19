"use client";

import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import styles from "./Segmented.module.css";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  /** Piccola etichetta sotto il testo (es. "Complete" per le funzioni della versione superiore). */
  badge?: string;
};

export type SegmentedProps<T extends string> = {
  /** "tabs": cambia la vista (role=tablist). "radio": sceglie un valore (role=radiogroup). */
  mode: "tabs" | "radio";
  label: string;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Larghezza sul contenuto invece che piena. */
  fit?: boolean;
  /** Per mode="tabs": prefisso degli id dei pannelli, collegati con aria-controls (`${idPrefix}-${value}`). */
  idPrefix?: string;
  className?: string;
};

/** Pillole a scelta singola, navigabili con le frecce (roving tabindex). */
export function Segmented<T extends string>({
  mode,
  label,
  options,
  value,
  onChange,
  fit,
  idPrefix,
  className,
}: SegmentedProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  const move = (e: KeyboardEvent, i: number) => {
    const last = options.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i === last ? 0 : i + 1)
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i === 0 ? last : i - 1)
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role={mode === "tabs" ? "tablist" : "radiogroup"}
      aria-label={label}
      className={cn(styles.group, fit && styles.fit, className)}
    >
      {options.map((o, i) => {
        const selected = i === current;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            className={styles.option}
            role={mode === "tabs" ? "tab" : "radio"}
            aria-selected={mode === "tabs" ? selected : undefined}
            aria-checked={mode === "radio" ? selected : undefined}
            aria-controls={mode === "tabs" && idPrefix ? `${idPrefix}-${o.value}` : undefined}
            id={mode === "tabs" && idPrefix ? `${idPrefix}-tab-${o.value}` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => move(e, i)}
          >
            {o.label}
            {o.badge && <span className={styles.badge}>{o.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}
