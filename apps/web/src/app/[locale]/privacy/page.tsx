import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/SiteHeader";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { legalEntity } from "@/lib/legal/entity";
import { Field } from "@/lib/legal/LegalText";

export const metadata: Metadata = { title: "Privacy policy" };

/** Bozza del 2 dicembre 2026: da far rivedere a un consulente prima del lancio. */
export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const e = legalEntity();
  return (
    <>
      <SiteHeader signedIn={!!(await getCurrentUser())} />
      <main id="main" className="main legal" lang="it">
        <p className="caps">Informativa ai sensi del Regolamento (UE) 2016/679 (GDPR)</p>
        <h1 className="title">Privacy policy</h1>
        <p className="small">Ultimo aggiornamento: 2 dicembre 2026</p>

        <h2>1. Chi tratta i dati</h2>
        <p>Il titolare del trattamento è <Field value={e.name} placeholder="RAGIONE SOCIALE O NOME" />, <Field value={e.address} placeholder="INDIRIZZO" />, P. IVA <Field value={e.vat} placeholder="P. IVA" />. Per ogni domanda sulla privacy scrivete a <Field value={e.email} placeholder="EMAIL PER LA PRIVACY" />.</p>

        <h2>2. Quali dati trattiamo e perché</h2>
        <table className="legal-table">
          <thead><tr><th>Dati</th><th>Perché</th><th>Base giuridica</th></tr></thead>
          <tbody>
            <tr><td>Email dell&apos;account</td><td>Accedere con il codice via email, ricevere avvisi sul vostro invito</td><td>Contratto (art. 6.1.b)</td></tr>
            <tr><td>Contenuti dell&apos;invito: nomi, date, luoghi, testi, foto, musica scelta, IBAN per i regali</td><td>Creare l&apos;invito, mostrarvi l&apos;anteprima e pubblicarlo al link scelto</td><td>Contratto (art. 6.1.b)</td></tr>
            <tr><td>Risposte degli ospiti: nome, presenza, accompagnatori, note</td><td>Mostrare agli sposi chi viene alla festa</td><td>Contratto con gli sposi (art. 6.1.b); vedi punto 3</td></tr>
            <tr><td>Allergie e intolleranze degli ospiti</td><td>Permettere agli sposi di preparare il menu</td><td>Consenso esplicito dell&apos;ospite (art. 9.2.a), chiesto nel modulo</td></tr>
            <tr><td>Candidature alla prova gratuita: nomi, email e, se li indicate, data, luogo, ospiti, busta preferita, messaggio</td><td>Valutare la candidatura e mandarvi i codici regalo</td><td>Consenso (art. 6.1.a), chiesto nel modulo</td></tr>
            <tr><td>Recensioni: testo, stelle, firma, video facoltativo</td><td>Pubblicare sul sito, dopo la nostra approvazione, le recensioni che scegliamo</td><td>Consenso (art. 6.1.a), dato inviando la recensione</td></tr>
            <tr><td>Dati tecnici: indirizzo IP (salvato solo come impronta cifrata per i limiti anti-abuso), registri di sicurezza</td><td>Proteggere il servizio da abusi e attacchi</td><td>Legittimo interesse (art. 6.1.f)</td></tr>
          </tbody>
        </table>
        <p>Le statistiche sul percorso di creazione dell&apos;invito sono solo contatori anonimi: non sono legate a voi.</p>

        <h2>3. I dati degli ospiti</h2>
        <p>Le risposte arrivano dal modulo dell&apos;invito e le vedono solo gli sposi che lo hanno pubblicato. Per questi dati Unfold agisce per conto degli sposi. <mark className="legal-todo">[DA VERIFICARE CON IL CONSULENTE: ruolo di Unfold (responsabile del trattamento) e condizioni per gli sposi]</mark></p>

        <h2>4. Per quanto tempo</h2>
        <ul>
          <li><b>Bozze mai pubblicate:</b> cancellate dopo 12 mesi senza modifiche, con un&apos;email di avviso 30 giorni prima.</li>
          <li><b>Inviti pubblicati:</b> completi fino a 12 mesi dopo l&apos;ultimo giorno di festa. Poi resta online solo una pagina ricordo con nomi e data: foto, luoghi e IBAN vengono cancellati.</li>
          <li><b>Save the Date:</b> completo fino al giorno delle nozze, poi solo la pagina ricordo.</li>
          <li><b>Risposte degli ospiti:</b> cancellate 90 giorni dopo l&apos;ultimo giorno di festa.</li>
          <li><b>Candidature:</b> quelle non accettate vengono cancellate 6 mesi dopo l&apos;invio; quelle accettate restano finché esiste l&apos;account della coppia, e al massimo 24 mesi.</li>
          <li><b>Recensioni:</b> finché non chiedete di toglierle o non chiudete l&apos;account.</li>
          <li><b>Account:</b> finché non lo chiudete. Potete farlo voi in qualsiasi momento dall&apos;area clienti.</li>
        </ul>

        <h2>5. A chi li affidiamo</h2>
        <p>Usiamo fornitori che trattano i dati per nostro conto, con contratti conformi al GDPR:</p>
        <ul>
          <li><b>Supabase</b>: database, accesso e archivio delle foto.</li>
          <li><b>Vercel</b>: il sito e l&apos;area clienti.</li>
          <li><b>Cloudflare</b>: rete, sicurezza (anche la verifica anti-bot Turnstile), inviti pubblicati e risposte degli ospiti.</li>
          <li><b>Resend</b>: invio delle email.</li>
        </ul>
        <p>Alcuni di questi fornitori hanno sede negli Stati Uniti. I trasferimenti avvengono con le garanzie previste dal GDPR (Data Privacy Framework o clausole contrattuali standard). <mark className="legal-todo">[DA COMPLETARE: regioni dei server scelte per Supabase e Vercel]</mark></p>
        <p>Non vendiamo i dati e non li usiamo per pubblicità.</p>

        <h2>6. I vostri diritti</h2>
        <p>Potete chiedere di accedere ai vostri dati, correggerli, cancellarli, limitarne o opporvi al trattamento, e riceverne una copia in un formato leggibile. Dall&apos;area clienti, in &quot;Il vostro account&quot;, potete scaricare i vostri dati ed eliminare l&apos;account da soli. Potete ritirare un consenso in qualsiasi momento. Se pensate che i vostri dati siano trattati in modo scorretto potete rivolgervi al <a href="https://www.garanteprivacy.it" rel="noopener" target="_blank">Garante per la protezione dei dati personali</a>.</p>

        <h2>7. Cookie</h2>
        <p>Usiamo solo cookie tecnici, necessari al funzionamento del sito. Trovate l&apos;elenco nella <Link href="/cookie">cookie policy</Link>.</p>
      </main>
    </>
  );
}
