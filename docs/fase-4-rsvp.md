# Fase 4 · RSVP

## Decisioni

- **Solo Complete**, con la sezione RSVP accesa.
- **Più giorni:** l'ospite risponde giorno per giorno (Sì/No per ciascun giorno). Con un giorno solo c'è un'unica domanda.
- **Scadenza:** le risposte arrivate dopo la data scelta dagli sposi sono accettate e segnate "in ritardo".
- **Allergie:** sono dati sanitari. Si salvano solo se l'ospite spunta il consenso.
- **Cancellazione:** le risposte si cancellano 90 giorni dopo l'ultimo giorno di festa (pulizia notturna del Worker).

## Come funziona

1. Nel wizard, aprendo la sezione RSVP, gli sposi scelgono la scadenza e il numero massimo di accompagnatori.
2. Alla pubblicazione la piattaforma passa al Worker la configurazione: giorni, scadenza, accompagnatori e data di cancellazione. La pagina dell'invito invia le risposte a `/r/<invito>`, sullo stesso dominio.
3. Il Worker controlla la risposta e la salva in **D1** (`rsvp_responses`). Funziona anche se Vercel e Supabase sono spenti.
   - Controlla: una risposta per ogni giorno, accompagnatori entro il massimo, testi limitati, consenso per le allergie, PIN se c'è.
   - Limiti: 20 invii all'ora per ospite e invito (IP salvato solo come hash) e 2000 risposte per invito.
4. L'ospite riceve un token per modificare la sua risposta, conservato solo nel suo browser. Nel database il token è salvato come hash. Ricaricando la pagina, l'ospite rivede la risposta e può cambiarla.
5. Nell'area cliente, **Le risposte** mostra:
   - i conteggi per giorno, accompagnatori compresi;
   - i filtri (Tutti, Allergie, Non vengono, In ritardo) e la ricerca per nome;
   - l'eliminazione di una risposta;
   - l'export CSV per Excel (separatore `;`, BOM, celle protette dalle formule).

   La piattaforma legge le risposte dal Worker tramite l'API interna e controlla prima che l'invito sia dell'utente.
6. Se l'invito viene ritirato, le sue risposte vengono cancellate.

## Versioni dei file del template

I file del template (CSS e JS) vanno su R2 in una cartella con l'impronta del contenuto (`t/<template>/v2-<hash>/`).
- Ogni modifica al template crea una cartella nuova.
- Gli inviti già pubblicati restano invariati.
- Quelli ripubblicati usano il codice nuovo.

## Rimandato

- **Notifica email agli sposi per ogni risposta** e promemoria di scadenza: servono Resend e il dominio.
- **Turnstile sul modulo RSVP:** fase 7, insieme alla revisione della CSP.
- **Staging:** servono gli account Cloudflare (R2, D1), Supabase e Vercel.

## Test

- Worker: 29 test, con D1 simulato su SQLite (validazione, limiti, modifica, ritardo, pulizia).
- Template: rendering del modulo con uno o più giorni.
- E2E (`tests/e2e/rsvp.spec.ts`):
  - un ospite risponde su tre giorni, con errori di validazione e consenso;
  - poi modifica la risposta;
  - la coppia vede i conteggi, esporta il CSV ed elimina la risposta;
  - un'altra coppia riceve 404;
  - una formula nel nome viene neutralizzata nel CSV.
