# Cookie e strumenti di tracciamento della landing — fonti ufficiali

Ricerca del 17 dicembre 2026. Non c'è una revisione legale: le scelte sotto si basano solo su queste fonti.
Citazioni testuali dalle fonti ufficiali, con il link.

## Cosa usa il sito

| Strumento | Chi | Salva qualcosa nel browser? | Finalità |
|---|---|---|---|
| Codice dell'amico (`?ref=`) | Unfold (prima parte) | No: resta solo nell'indirizzo della pagina durante la visita (il cookie `unfold_ref` è stato tolto) | Collegare l'iscrizione al link dell'amico |
| Cloudflare Turnstile | Cloudflare (terza parte, in un iframe) | Sì, cookie della "Challenge Platform" (`cf_clearance`, `cf_chl_rc_i`, `cf_chl_rc_ni`, `cf_chl_rc_m`) | Sicurezza del modulo (anti-robot) |
| Cloudflare Web Analytics | Cloudflare (terza parte) | No: script che invia i dati della pagina vista. **Si carica solo dopo "Accetta" sul banner** | Statistiche aggregate delle visite |
| Scelta sul banner (`unfold_consent`) | Unfold (prima parte) | Sì, in localStorage per 6 mesi | Ricordare la scelta (strumento tecnico) |
| Eventi anonimi | Unfold (prima parte, Worker) | No: script che invia totali per evento | Statistiche aggregate (pagine viste, click sulle demo, form, condivisioni) |

## Fonti

**Garante privacy — Linee guida cookie e altri strumenti di tracciamento, 10 giugno 2021** (doc. web 9677876)
https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876
- Cookie tecnici: quelli usati "nella misura strettamente necessaria al fornitore di un servizio della società dell'informazione esplicitamente richiesto dal contraente o dall'utente a erogare tale servizio" (art. 122, comma 1, Codice privacy).
- Banner: "Nell'eventualità in cui sia prevista la sola presenza di cookie tecnici o altri strumenti analoghi, di essi potrà essere data informazione nella homepage o nell'informativa generale senza l'esigenza di apporre specifici banner da rimuovere a cura dell'utente." (par. 7.1)
- Analytics equiparati ai tecnici (par. 7.2), se: non permettono di individuare il singolo (per le terze parti, "mascheramento almeno della quarta componente dell'indirizzo" IP), solo "statistiche aggregate", un solo sito, e il fornitore non combina i dati con altre elaborazioni né li trasmette a terzi.
- Gli "altri strumenti di tracciamento" (anche passivi, come il fingerprinting) rientrano nelle linee guida (par. 3).

**EDPB — Guidelines 2/2023 on Technical Scope of Art. 5(3) of ePrivacy Directive, versione 2.0 (ottobre 2024)**
https://www.edpb.europa.eu/system/files/documents/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf
- Par. 33: anche senza cookie, rientra nell'art. 5(3) il "JavaScript code, where the accessing entity instructs the browser of the user to send asynchronous requests with the targeted information". Quindi lo script di Web Analytics e quello degli eventi sono nell'ambito della norma; il consenso serve **solo se non si applica un'esenzione** (le linee guida non analizzano le esenzioni).

**Cloudflare — Cloudflare Cookies** (documentazione ufficiale)
https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/
- "all the cookies listed below are strictly necessary to provide the services requested by our customers, unless otherwise stated."
- "Cloudflare encourages our customers to disclose the use of these cookies to their end users."
- Cookie della Challenge Platform: `cf_clearance` ("stores the proof of challenge passed"), `cf_chl_rc_i`, `cf_chl_rc_ni`, `cf_chl_rc_m` ("for internal use which allows Cloudflare to identify production issues on clients").

**Cloudflare — Turnstile Privacy Addendum** (aggiornato al 18 giugno 2025)
https://www.cloudflare.com/turnstile-privacy-policy/
- "This Addendum also applies to the personal data processed using Cloudflare's Challenge Platform".
- Segnali trattati: "client IP address, TLS Fingerprint, User-Agent Header and Sitekey and associated origin".
- "The Signals collected by Turnstile are strictly necessary for the purpose of detecting and blocking bots".
- Cloudflare è responsabile del trattamento (processor) per la protezione del sito, e titolare (controller) per migliorare il rilevamento dei bot, su base di legittimo interesse.

**Cloudflare — Turnstile, integrazione mobile** (documentazione ufficiale)
https://developers.cloudflare.com/turnstile/get-started/mobile-implementation/
- Turnstile "relies on these mechanisms [cookies and local storage] to maintain state and track visitor behavior".

**Cloudflare — Web Analytics**
https://developers.cloudflare.com/web-analytics/data-metrics/core-web-vitals/
- "It does not use any client-side state, such as cookies or `localStorage`, to collect usage metrics. Vitals Explorer also does not fingerprint individuals via their IP address, User Agent string, or any other data."
https://blog.cloudflare.com/privacy-first-web-analytics/
- "We don't use any client-side state (like cookies or localStorage) for analytics purposes. Cloudflare also doesn't track users over time via their IP address, User Agent string, or any other immutable attributes".

## Decisioni e punti aperti

1. **`unfold_ref` (deciso: tolto)**: non era certo che il visitatore che apre il link di un amico "richieda esplicitamente" il collegamento al referral, quindi il cookie poteva non essere tecnico. Ora il codice resta solo nell'indirizzo della pagina e passa al cambio lingua; si perde solo chi torna giorni dopo da un'altra strada.
2. **Turnstile**: i cookie della Challenge Platform si possono considerare tecnici (sicurezza del modulo richiesto dall'utente)? Cloudflare li dichiara strettamente necessari.
3. **Web Analytics (deciso: banner di consenso)**: per cautela si carica solo dopo "Accetta". Il banner segue il par. 5 delle linee guida del Garante: X = rifiuto, nessun consenso con lo scorrimento, scelta ricordata 6 mesi, "Preferenze cookie" nel footer e nella cookie policy per cambiarla. Le pagine viste si contano comunque con gli eventi di prima parte. Motivo: Cloudflare dichiara niente cookie, niente fingerprinting e niente tracciamento nel tempo, ma nelle fonti trovate non dichiara esplicitamente il mascheramento dell'IP né il divieto di combinare i dati, cioè due condizioni del par. 7.2 del Garante. Valutare se basta, oppure contare le visite solo con gli eventi di prima parte del Worker.
4. **Eventi di prima parte**: totali giornalieri anonimi, senza IP né identificativi, usati solo da Unfold: in linea con gli analytics di prima parte del par. 7.2?
5. **Al lancio**: se unfoldinvites.com passa dal proxy di Cloudflare, non attivare Bot Fight Mode o funzioni simili senza aggiornare la cookie policy (impostano `__cf_bm` su tutto il sito).
