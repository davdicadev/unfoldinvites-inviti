import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import styles from "./Field.module.css";

export type FieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: string;
  error?: string;
  /** Nasconde l'etichetta alla vista (resta per gli screen reader). */
  hideLabel?: boolean;
};

/** Campo a pillola con etichetta, suggerimento ed errore collegati via ARIA. */
export function Field({ label, hint, error, hideLabel, id, className, ...rest }: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={inputId} className={cn(styles.label, hideLabel && "sr-only")}>
        {label}
      </label>
      <input
        id={inputId}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
