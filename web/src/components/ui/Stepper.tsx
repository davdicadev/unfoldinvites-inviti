"use client";

import { cn } from "@/lib/cn";
import { Icon } from "./Icon";
import styles from "./Stepper.module.css";

export type StepperProps = {
  steps: ReadonlyArray<string>;
  /** Indice del passo corrente (da 0). */
  current: number;
  onSelect: (index: number) => void;
  /** "dark": pillole orizzontali su fascia verde (mobile). "light": colonna su fondo chiaro (desktop). */
  tone?: "dark" | "light";
  label?: string;
};

/** Passi dell'editor: i precedenti hanno la spunta, il corrente è evidenziato (aria-current="step"). */
export function Stepper({ steps, current, onSelect, tone = "dark", label = "Passi" }: StepperProps) {
  const vertical = tone === "light";
  return (
    <nav aria-label={label}>
      <ol className={cn(styles.list, vertical ? styles.vertical : styles.horizontal, styles[tone])}>
        {steps.map((name, i) => {
          const done = i < current;
          return (
            <li key={name} className={cn(done && styles.done)}>
              <button
                type="button"
                className={styles.step}
                aria-current={i === current ? "step" : undefined}
                onClick={() => onSelect(i)}
              >
                <span className={styles.mark} aria-hidden="true">
                  {done ? <Icon name="check" size={12} strokeWidth={2.5} /> : i + 1}
                </span>
                {name}
                {done && <span className="sr-only">, completato</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
