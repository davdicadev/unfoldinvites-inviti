export type AuthErrorKey =
  | "invalidEmail"
  | "invalidCode"
  | "wrongCode"
  | "tooMany"
  | "captcha"
  | "missingEmail"
  | "generic";

export type FormState = { error?: AuthErrorKey; info?: "resent" } | undefined;

export const OTP_EMAIL_COOKIE = "unfold_otp_email";
