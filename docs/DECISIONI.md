# Decisioni prese durante lo sviluppo

Decisioni non coperte da CLAUDE.md o dal documento di progetto, approvate dal titolare.

| Data | Tema | Decisione |
|---|---|---|
| 19/12/2026 | Lingua nella piattaforma | Niente `/en/` negli indirizzi di `/app`, `/pro`, `/admin`: la lingua si sceglie con `?lang=en` o con il selettore IT/EN e resta memorizzata (cookie, poi profilo). Dalla landing inglese i link puntano a `/app?lang=en`. Motivo: Cloudflare manda alla piattaforma solo i percorsi che iniziano con `/app`, `/pro`, `/admin`, `/api`, e le pagine della piattaforma non sono indicizzate. |
| 19/12/2026 | CSP | CSP con nonce per richiesta: tutte le pagine della piattaforma sono renderizzate a ogni richiesta (niente prerendering parziale). |
| 19/12/2026 | Colore di errore | Rosso mattone `#A3402F` (sfondo tenue `#F6E4DF`) per errori di campo e messaggi: il design non prevedeva un colore di errore. |
| 19/12/2026 | Durata delle sessioni | Sposi e planner: uscita dopo 7 giorni di inattività e comunque dopo 30 giorni. Admin: uscita dopo 8 ore, con nuova verifica in due passaggi ogni volta. |
| 19/12/2026 | Fornitore email | Brevo anche per le email transazionali (OTP, notifiche, promemoria), come per la lista d'attesa. Supabase Auth invierà tramite l'SMTP di Brevo (smtp-relay.brevo.com). |
| 19/12/2026 | Template degli inviti | Si riusa il codice delle demo approvate (`packages/templates`, dal ramo `claude/zagara-template`) invece di riscriverlo in React: schema JSON, HTML generato come testo, effetti in JavaScript semplice. React solo per l'editor. Il repository diventa un workspace npm (`web` + `packages/templates`). Identificativi dei template uguali a quelli della cartella (`madreperla`, `madreperla-std`, …). |
| 19/12/2026 | Scelta della versione | Gli sposi scelgono Essential o Complete in "Si comincia", prima di personalizzare (preselezionata Complete, il livello dei codici regalo). Con Essential le funzioni Complete restano visibili con l'etichetta "Complete"; sceglierne una apre una schermata dedicata (non un popup) con "Passa a Complete" o "Resto su Essential". La versione si cambia finché l'invito è in bozza. |
| 19/12/2026 | Prezzi nell'app | La schermata della versione Complete mostra il confronto delle funzioni con i prezzi (Essential 59 €, Complete 119 €), per una scelta consapevole. Eccezione voluta a "prezzi non mostrati al pubblico" (CLAUDE.md §1): i prezzi si vedono solo dentro l'app, dopo l'accesso, non sulla landing. Valori in `web/src/lib/pricing.ts`. |
