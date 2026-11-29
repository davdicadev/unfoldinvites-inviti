"use client";
import Script from "next/script";

/** Widget anti-bot Cloudflare. Senza chiave del sito (in locale) non mostra nulla. */
export function Turnstile({ siteKey }: { siteKey?: string }) {
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <div className="cf-turnstile" data-sitekey={siteKey} data-language="auto" />
    </>
  );
}
