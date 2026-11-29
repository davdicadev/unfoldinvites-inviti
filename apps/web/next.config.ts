import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Header di sicurezza validi per tutte le risposte. La CSP, che cambia a ogni
// richiesta (nonce), la imposta src/proxy.ts.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@unfold/templates"],
  serverExternalPackages: ["sharp"],
  experimental: {
    // Le foto arrivano alle server action: fino a 15 MB più il resto del modulo.
    serverActions: { bodySizeLimit: "16mb" },
    proxyClientMaxBodySize: "16mb",
  },
  reactStrictMode: true,
  async headers() {
    return [
      // Le pagine /frame (anteprima dell'invito) impostano i propri header: si
      // possono incorporare nel sito stesso, quindi niente X-Frame-Options DENY.
      { source: "/((?!frame/).*)", headers: securityHeaders },
      { source: "/frame/:path*", headers: securityHeaders.filter((h) => h.key !== "X-Frame-Options" && h.key !== "Cross-Origin-Opener-Policy") },
    ];
  },
};

export default withNextIntl(nextConfig);
