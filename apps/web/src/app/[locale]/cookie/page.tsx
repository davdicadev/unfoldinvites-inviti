import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { CookieSettingsButton } from "@/components/CookieBanner";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { legalEntity } from "@/lib/legal/entity";
import { Field } from "@/lib/legal/LegalText";

export const metadata: Metadata = { title: "Cookie policy" };

/** Elenco dei cookie e degli archivi del browser usati davvero dal sito e dagli inviti. */
export default async function CookiePage({ params }: PageProps<"/[locale]/cookie">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const e = legalEntity();
  return (
    <>
      <SiteHeader signedIn={!!(await getCurrentUser())} />
      <main id="main" className="main legal" lang="it">
        <p className="caps">Cookie e archivi del browser</p>
        <h1 className="title">Cookie policy</h1>
        <p className="small">Ultimo aggiornamento: 2 dicembre 2026</p>

        <p>Il sito di <Field value={e.name} placeholder="RAGIONE SOCIALE O NOME" /> usa oggi <b>solo cookie tecnici</b>: servono a farlo funzionare e non richiedono il vostro consenso. Non usiamo cookie di analisi o di pubblicità. Se un giorno li aggiungeremo, partiranno solo dopo il vostro consenso, che potete dare o togliere da qui:</p>
        <p><CookieSettingsButton /></p>

        <h2>Cookie tecnici del sito</h2>
        <table className="legal-table">
          <thead><tr><th>Nome</th><th>A cosa serve</th><th>Durata</th></tr></thead>
          <tbody>
            <tr><td className="mono">sb-…-auth-token</td><td>Tiene aperto l&apos;accesso all&apos;area clienti</td><td>La sessione: al massimo 24 ore, 8 ore se non usate il sito</td></tr>
            <tr><td className="mono">unfold_otp_email</td><td>Ricorda l&apos;email mentre inserite il codice di accesso</td><td>10 minuti</td></tr>
            <tr><td className="mono">NEXT_LOCALE</td><td>Ricorda la lingua del sito</td><td>Fino alla chiusura del browser</td></tr>
            <tr><td className="mono">unfold_consent</td><td>Ricorda le vostre scelte su questi cookie</td><td>6 mesi</td></tr>
          </tbody>
        </table>

        <h2>Negli inviti</h2>
        <table className="legal-table">
          <thead><tr><th>Nome</th><th>A cosa serve</th><th>Durata</th></tr></thead>
          <tbody>
            <tr><td className="mono">unfold_pin_…</td><td>Se l&apos;invito ha un PIN, ricorda che lo avete già inserito</td><td>Fino alla scadenza dell&apos;invito</td></tr>
            <tr><td className="mono">unfold-rsvp:… (archivio del browser)</td><td>Ricorda la vostra risposta, così potete modificarla dallo stesso telefono</td><td>Finché non cancellate i dati del browser</td></tr>
            <tr><td className="mono">unfold:music (archivio della sessione)</td><td>Ricorda se avete spento la musica</td><td>Fino alla chiusura della scheda</td></tr>
          </tbody>
        </table>

        <h2>Servizi di terze parti</h2>
        <p>La verifica anti-bot <b>Cloudflare Turnstile</b>, nelle pagine di accesso e di candidatura, può usare cookie tecnici per riconoscere il traffico automatico. Trovate i dettagli nell&apos;<a href="https://www.cloudflare.com/privacypolicy/" rel="noopener" target="_blank">informativa di Cloudflare</a>.</p>

        <p>Per tutto il resto leggete la <Link href="/privacy">privacy policy</Link>.</p>
      </main>
    </>
  );
}
