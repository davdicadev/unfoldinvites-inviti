import type { Metadata } from "next";
import { connection } from "next/server";
import "@fontsource/playfair-display/latin-400.css";
import "@fontsource/playfair-display/latin-400-italic.css";
import "@fontsource/montserrat/latin-400.css";
import "@fontsource/montserrat/latin-500.css";
import "@fontsource/montserrat/latin-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Unfold", template: "%s · Unfold" },
  description: "Inviti digitali di matrimonio che si aprono come una busta vera.",
  // La piattaforma non va indicizzata: le pagine pubbliche sono sulla landing.
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Rendering a ogni richiesta: serve al nonce della CSP (vedi src/proxy.ts).
  await connection();
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
