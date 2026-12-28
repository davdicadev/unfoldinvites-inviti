"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { cmykToHex, hexToCmyk, parseHex, type Cmyk } from "@/lib/editor/color";
import styles from "./SchemaFields.module.css";

const KEYS = ["c", "m", "y", "k"] as const;

/**
 * Colore (x-widget "color"): selettore del sistema, esadecimale e quadricromia (CMYK).
 * Si salva sempre l'esadecimale; i campi mostrano il valore in corso di scrittura
 * finché non è valido.
 */
export function ColorField(p: { label: string; path: string; value: string | undefined; onChange: (v: string) => void; error?: string }) {
  const t = useTranslations("editor.color");
  const id = useId();
  const hex = parseHex(p.value ?? "") ?? "#FFFFFF";
  // Testo in scrittura: null = mostra il valore salvato.
  const [hexText, setHexText] = useState<string | null>(null);
  const [cmykText, setCmykText] = useState<Record<(typeof KEYS)[number], string> | null>(null);
  const cmyk = hexToCmyk(hex);
  const shownCmyk = cmykText ?? (Object.fromEntries(KEYS.map((k) => [k, String(cmyk[k])])) as Record<(typeof KEYS)[number], string>);
  const hexInvalid = hexText !== null && parseHex(hexText) === null;

  const setCmyk = (key: (typeof KEYS)[number], text: string) => {
    const next = { ...shownCmyk, [key]: text };
    setCmykText(next);
    const nums = KEYS.map((k) => (next[k].trim() === "" ? NaN : Number(next[k])));
    if (nums.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) {
      const [c, m, y, k] = nums;
      p.onChange(cmykToHex({ c, m, y, k } as Cmyk));
    }
  };

  return (
    <fieldset className={styles.colorField} data-path={p.path}>
      <legend className={styles.label}>{p.label}</legend>
      <div className={styles.colorRow}>
        <input
          type="color"
          className={styles.colorSwatch}
          aria-label={t("picker")}
          value={hex.toLowerCase()}
          onChange={(e) => {
            setHexText(null);
            setCmykText(null);
            p.onChange(e.target.value.toUpperCase());
          }}
        />
        <div className={styles.colorHex}>
          <label htmlFor={`${id}-hex`} className={styles.colorSub}>
            {t("hex")}
          </label>
          <input
            id={`${id}-hex`}
            className={styles.colorInput}
            value={hexText ?? hex}
            maxLength={7}
            spellCheck={false}
            autoCapitalize="characters"
            aria-invalid={hexInvalid || undefined}
            aria-describedby={hexInvalid ? `${id}-hex-error` : undefined}
            onChange={(e) => {
              setHexText(e.target.value);
              setCmykText(null);
              const v = parseHex(e.target.value);
              if (v) p.onChange(v);
            }}
            onBlur={() => setHexText(null)}
          />
        </div>
      </div>
      {hexInvalid && (
        <p id={`${id}-hex-error`} className={styles.error}>
          {t("hexError")}
        </p>
      )}
      <div className={styles.colorCmyk} role="group" aria-labelledby={`${id}-cmyk`}>
        <span id={`${id}-cmyk`} className={styles.colorSub}>
          {t("cmyk")}
        </span>
        <div className={styles.colorCmykRow}>
          {KEYS.map((k) => (
            <label key={k} className={styles.colorCmykItem}>
              <span className={styles.colorCmykKey}>{t(`keys.${k}`)}</span>
              <input
                className={styles.colorInput}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                value={shownCmyk[k]}
                aria-label={t(`names.${k}`)}
                onChange={(e) => setCmyk(k, e.target.value)}
                onBlur={() => setCmykText(null)}
              />
            </label>
          ))}
        </div>
        <p className={styles.hint}>{t("cmykHint")}</p>
      </div>
      {p.error && <p className={styles.error}>{p.error}</p>}
    </fieldset>
  );
}
