// Impostazioni di accesso (Supabase Auth) per un progetto ospitato, con la Management API.
// Le stesse del locale (supabase/config.jsonc), più indirizzi e SMTP del progetto.
// Serve solo il permesso "Auth config" del token: `supabase config push` vorrebbe leggere
// tutta la configurazione del progetto.
//
// Uso (dal workflow Staging): node scripts/staging-auth.mjs
// Variabili: SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF, SITE_ORIGIN, BREVO_SMTP_LOGIN, BREVO_SMTP_KEY
import { readFileSync } from "node:fs";

const env = (k) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variabile mancante: ${k}`);
  return v;
};
const origin = env("SITE_ORIGIN");
const template = readFileSync(new URL("../supabase/templates/otp.html", import.meta.url), "utf8");
const subject = "Il vostro codice Unfold: {{ .Token }}";

const config = {
  site_url: origin,
  uri_allow_list: `${origin}/**`,
  disable_signup: false,
  external_email_enabled: true,
  external_anonymous_users_enabled: false,
  security_manual_linking_enabled: false,
  // Un account si apre solo dopo aver verificato l'indirizzo con il codice.
  mailer_autoconfirm: false,
  mailer_secure_email_change_enabled: true,
  mailer_otp_length: 6,
  mailer_otp_exp: 600,
  smtp_max_frequency: 30,
  mailer_subjects_magic_link: subject,
  mailer_templates_magic_link_content: template,
  mailer_subjects_confirmation: subject,
  mailer_templates_confirmation_content: template,
  // Seconda verifica del backoffice (app TOTP)
  mfa_totp_enroll_enabled: true,
  mfa_totp_verify_enabled: true,
  rate_limit_email_sent: 30,
  rate_limit_otp: 30,
  rate_limit_verify: 30,
  rate_limit_token_refresh: 150,
  smtp_host: "smtp-relay.brevo.com",
  smtp_port: "587",
  smtp_user: env("BREVO_SMTP_LOGIN"),
  smtp_pass: env("BREVO_SMTP_KEY"),
  smtp_admin_email: "ciao@unfoldinvites.com",
  smtp_sender_name: "Unfold",
};

const res = await fetch(`https://api.supabase.com/v1/projects/${env("SUPABASE_PROJECT_REF")}/config/auth`, {
  method: "PATCH",
  headers: { Authorization: `Bearer ${env("SUPABASE_ACCESS_TOKEN")}`, "Content-Type": "application/json" },
  body: JSON.stringify(config),
});
if (!res.ok) {
  // Solo il messaggio del server: niente intestazioni né valori inviati.
  console.error(`Impostazioni di accesso non aggiornate: ${res.status} ${(await res.text()).slice(0, 500)}`);
  process.exit(1);
}
const saved = await res.json();
const check = ["site_url", "uri_allow_list", "mailer_otp_length", "mailer_otp_exp", "smtp_host", "smtp_admin_email", "rate_limit_email_sent", "mfa_totp_verify_enabled", "mailer_autoconfirm"];
for (const k of check) console.log(`${k}: ${saved[k]}`);
