# Decisioni prese durante lo sviluppo

Decisioni non coperte da CLAUDE.md o dal documento di progetto, approvate dal titolare.

| Data | Tema | Decisione |
|---|---|---|
| 19/12/2026 | Lingua nella piattaforma | Niente `/en/` negli indirizzi di `/app`, `/pro`, `/admin`: la lingua si sceglie con `?lang=en` o con il selettore IT/EN e resta memorizzata (cookie, poi profilo). Dalla landing inglese i link puntano a `/app?lang=en`. Motivo: Cloudflare manda alla piattaforma solo i percorsi che iniziano con `/app`, `/pro`, `/admin`, `/api`, e le pagine della piattaforma non sono indicizzate. |
| 19/12/2026 | CSP | CSP con nonce per richiesta: tutte le pagine della piattaforma sono renderizzate a ogni richiesta (niente prerendering parziale). |
| 19/12/2026 | Colore di errore | Rosso mattone `#A3402F` (sfondo tenue `#F6E4DF`) per errori di campo e messaggi: il design non prevedeva un colore di errore. |
| 19/12/2026 | Durata delle sessioni | Sposi e planner: uscita dopo 7 giorni di inattività e comunque dopo 30 giorni. Admin: uscita dopo 8 ore, con nuova verifica in due passaggi ogni volta. |
| 19/12/2026 | Fornitore email | Brevo anche per le email transazionali (OTP, notifiche, promemoria), come per la lista d'attesa. Supabase Auth invierà tramite l'SMTP di Brevo (smtp-relay.brevo.com). |
