"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Field, Icon, OtpInput } from "@/components/ui";
import { isPlausibleEmail, loginErrorKey, type LoginErrorKey } from "@/lib/auth/errors";
import { clearDeviceCache } from "@/lib/client/device-cache";
import { turnstileToken } from "@/lib/client/turnstile";
import { createClient } from "@/lib/supabase/client";
import styles from "./LoginForm.module.css";

const RESEND_SECONDS = 30;
const CODE_LENGTH = 6;

type Props = {
  /** Dove andare dopo l'accesso (già validato dal server). */
  next: string;
  /** false nel backoffice: niente account nuovi da qui. */
  createUser?: boolean;
  /** Titolo del primo passo, se non è quello degli sposi. */
  title?: string;
  /** Chiave pubblica di Turnstile: senza, nessun controllo anti-robot. */
  sitekey?: string;
};

/** Accesso senza password: email → codice OTP a 6 cifre (D4-Accesso). */
export function LoginForm({ next, createUser = true, title, sitekey }: Props) {
  const locale = useLocale();
  const captcha = useRef<HTMLDivElement>(null);
  const t = useTranslations("login");
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<LoginErrorKey | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const verifying = useRef(false);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [secondsLeft]);

  async function sendCode(target: string) {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      let captchaToken: string | undefined;
      if (sitekey && captcha.current) {
        try {
          captchaToken = await turnstileToken(captcha.current, sitekey, locale);
        } catch {
          setError("captcha");
          return false;
        }
      }
      const { error: err } = await createClient().auth.signInWithOtp({
        email: target,
        options: { shouldCreateUser: createUser, captchaToken },
      });
      // Senza creazione, un indirizzo sconosciuto dà "otp_disabled": non lo riveliamo.
      if (err && !(err.code === "otp_disabled" && !createUser)) {
        setError(loginErrorKey(err));
        return false;
      }
      setSecondsLeft(RESEND_SECONDS);
      return true;
    } catch {
      setError("network");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function onSubmitEmail(e: FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!isPlausibleEmail(clean)) {
      setError("emailInvalid");
      return;
    }
    setEmail(clean);
    if (await sendCode(clean)) {
      setCode("");
      setStep("code");
    }
  }

  async function verify(token: string) {
    if (verifying.current) return;
    if (token.length !== CODE_LENGTH) {
      setError("codeIncomplete");
      return;
    }
    verifying.current = true;
    setError(null);
    setLoading(true);
    try {
      const { error: err } = await createClient().auth.verifyOtp({ email, token, type: "email" });
      if (err) {
        setError(loginErrorKey(err));
        setCode("");
        return;
      }
      // Nuovo accesso: si riparte senza i promemoria lasciati sul dispositivo.
      clearDeviceCache();
      router.replace(next);
      router.refresh();
    } catch {
      setError("network");
    } finally {
      verifying.current = false;
      setLoading(false);
    }
  }

  async function onResend() {
    if (await sendCode(email)) {
      setCode("");
      setNotice(t("resent"));
    }
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");

  if (step === "email") {
    return (
      <form className={styles.form} onSubmit={onSubmitEmail} noValidate>
        <h2 className={`title ${styles.title}`}>{title ?? t("emailTitle")}</h2>
        <Field
          label={t("emailLabel")}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t("emailPlaceholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error ? t(`errors.${error}`) : undefined}
          required
        />
        <div ref={captcha} className={styles.captcha} />
        <Button type="submit" block loading={loading}>
          {t("sendCode")} <Icon name="arrowRight" size={16} />
        </Button>
        <p className={`text ${styles.small}`}>{t("noPassword")}</p>
      </form>
    );
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
      noValidate
    >
      <h2 className={`title ${styles.title}`}>{t("codeTitle")}</h2>
      <p className={`text ${styles.sentTo}`}>{t.rich("codeSent", { email, strong: (c) => <strong>{c}</strong> })}</p>
      <OtpInput
        value={code}
        onChange={(v) => {
          setCode(v);
          if (error) setError(null);
        }}
        onComplete={(v) => void verify(v)}
        label={t("codeLabel")}
        invalid={!!error}
        disabled={loading}
        autoFocus
      />
      {error && (
        <p className={styles.error} role="alert">
          {t(`errors.${error}`)}
        </p>
      )}
      {notice && !error && (
        <p className={`text ${styles.small}`} role="status">
          {notice}
        </p>
      )}
      <div ref={captcha} className={styles.captcha} />
      <Button type="submit" block loading={loading}>
        {t("enter")}
      </Button>
      <div className={styles.footer}>
        {secondsLeft > 0 ? (
          <span className={styles.countdown} aria-live="off">
            {t("resendIn", { time: `${minutes}:${seconds}` })}
          </span>
        ) : (
          <button type="button" className={styles.link} onClick={onResend} disabled={loading}>
            {t("resend")}
          </button>
        )}
        <button
          type="button"
          className={styles.link}
          onClick={() => {
            setStep("email");
            setError(null);
            setNotice(null);
          }}
        >
          {t("changeEmail")}
        </button>
      </div>
    </form>
  );
}
