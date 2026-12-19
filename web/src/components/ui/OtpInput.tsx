"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import styles from "./OtpInput.module.css";

export type OtpInputProps = {
  /** Cifre inserite finora (al massimo `length`). */
  value: string;
  onChange: (value: string) => void;
  /** Chiamato quando tutte le cifre sono inserite. */
  onComplete?: (value: string) => void;
  length?: number;
  label?: string;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
};

const onlyDigits = (s: string) => s.replace(/\D/g, "");

/**
 * Codice OTP a caselle: avanza da solo, Backspace torna indietro,
 * incolla l'intero codice, e accetta il riempimento automatico dagli SMS/email (one-time-code).
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  label = "Codice di accesso",
  invalid,
  disabled,
  autoFocus,
}: OtpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const commit = (next: string) => {
    const clean = onlyDigits(next).slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  const setAt = (i: number, raw: string) => {
    const typed = onlyDigits(raw);
    if (!typed) return;
    if (typed.length > 1) {
      // Riempimento automatico o incolla su una casella: distribuisce le cifre da qui in poi.
      const next = (value.slice(0, i) + typed).slice(0, length);
      commit(next);
      focus(next.length);
      return;
    }
    const arr = digits.slice();
    arr[i] = typed;
    const next = arr.join("").slice(0, length);
    commit(next);
    if (i < length - 1) focus(i + 1);
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[i]) {
        commit(value.slice(0, i) + value.slice(i + 1));
      } else if (i > 0) {
        commit(value.slice(0, i - 1) + value.slice(i));
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = onlyDigits(e.clipboardData.getData("text")).slice(0, length);
    if (!pasted) return;
    commit(pasted);
    focus(pasted.length);
  };

  return (
    <fieldset className={cn(styles.group, invalid && styles.invalid)} aria-invalid={invalid || undefined}>
      <legend className="sr-only">{label}</legend>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={styles.digit}
          value={d}
          onChange={(e) => setAt(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={i === 0 ? length : 1}
          aria-label={`Cifra ${i + 1} di ${length}`}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
        />
      ))}
    </fieldset>
  );
}
