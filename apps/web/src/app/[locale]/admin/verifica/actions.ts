"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, isStaff } from "@/lib/auth/session";
import { otpSchema } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export type VerifyState = { error?: "wrong" | "generic" } | undefined;

/** Verifica il codice TOTP: la sessione passa a "aal2" e l'accesso finisce nel registro. */
export async function verifyTotp(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return { error: "generic" };

  const factorId = formData.get("factorId")?.toString() ?? "";
  const code = otpSchema.safeParse(formData.get("code") ?? "");
  if (!factorId || !code.success) return { error: "wrong" };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.data });
  if (error) return { error: "wrong" };

  await supabase.rpc("log_staff_sign_in");
  redirect({ href: "/admin", locale: await getLocale() });
}
