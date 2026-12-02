"use server";

import { cookies, headers } from "next/headers";
import { redirect as nextRedirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { localizedPath, stripLocale } from "@/i18n/locales";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "./redirect";
import { OTP_EMAIL_COOKIE, type FormState } from "./state";
import { verifyTurnstile } from "./turnstile";
import { emailSchema, otpSchema } from "./validation";
import { trackFunnel } from "@/lib/admin/funnel";

function clientIp(h: Headers): string | null {
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

function isRateLimited(error: { status?: number; code?: string }): boolean {
  return error.status === 429 || (error.code ?? "").includes("rate_limit");
}

async function sendCode(email: string): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) {
    if (isRateLimited(error)) return { error: "tooMany" };
    // Non diciamo se l'indirizzo esiste: risposta generica.
    return { error: "generic" };
  }
  return undefined;
}

/** Passo 1: email → codice di 6 cifre via email. */
export async function requestCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const typed = String(formData.get("email") ?? "").slice(0, 254);
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "invalidEmail", email: typed };

  const h = await headers();
  const human = await verifyTurnstile(formData.get("cf-turnstile-response")?.toString() ?? null, clientIp(h));
  if (!human) return { error: "captcha", email: typed };

  const failed = await sendCode(parsed.data);
  if (failed) return { ...failed, email: typed };
  await trackFunnel("email");

  (await cookies()).set(OTP_EMAIL_COOKIE, parsed.data, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  const next = safeNextPath(formData.get("next")?.toString());
  const locale = await getLocale();
  redirect({ href: { pathname: "/accedi/codice", query: { next } }, locale });
}

/** Passo 2: codice → sessione. */
export async function verifyCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const jar = await cookies();
  const email = jar.get(OTP_EMAIL_COOKIE)?.value;
  if (!email) return { error: "missingEmail" };

  const code = otpSchema.safeParse(formData.get("code") ?? "");
  if (!code.success) return { error: "invalidCode" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token: code.data, type: "email" });
  if (error) return { error: isRateLimited(error) ? "tooMany" : "wrongCode" };
  await trackFunnel("code");

  jar.delete(OTP_EMAIL_COOKIE);
  const locale = await getLocale();
  const target = safeNextPath(formData.get("next")?.toString(), localizedPath("/area", locale));
  // Il backoffice chiede sempre il secondo passaggio: ci si va direttamente.
  const bare = stripLocale(target.split("?")[0], locale);
  if (bare === "/admin" || bare.startsWith("/admin/")) {
    redirect({ href: "/admin/verifica", locale });
  }
  nextRedirect(target);
}

export async function resendCode(_prev: FormState): Promise<FormState> {
  const email = (await cookies()).get(OTP_EMAIL_COOKIE)?.value;
  if (!email) return { error: "missingEmail" };
  return (await sendCode(email)) ?? { info: "resent" };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const locale = await getLocale();
  redirect({ href: "/", locale });
}
