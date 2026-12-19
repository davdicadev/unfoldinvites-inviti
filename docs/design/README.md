# Design della piattaforma

Schermate approvate dal canvas "Unfold — Piattaforma"
(https://claude.ai/code/artifact/82be24e3-d40e-4063-b068-01d6b29f55c5), pagina
"Direzione 4 · come la landing". Esportate il 19/12/2026.

Per ogni schermata:
- `<nome>.html`: istantanea statica, si apre direttamente nel browser (stato iniziale, senza interazioni);
- `<nome>.png`: screenshot a piena altezza;
- `sorgenti/<nome>.dc.html`: sorgente del canvas, con gli stati interattivi (passi, interruttori, errori) nello script finale.

Se il canvas cambia, il canvas prevale: rigenerare l'esportazione.

| Cartella | Schermate |
|---|---|
| `scenario-1-sposi/` | D4-Accesso, D4-Inizia, D4-Editor, D4-Anteprima, D4-Pubblica, D4-Pubblicato, D4-Dashboard, D4-RSVP, D4-Desktop-Editor |
| `scenario-2-planner/` | WP-Benvenuto, WP-Studio, WP-Nuovo, WP-Matrimonio, WP-Approva, WP-Mobile |
| `backoffice/` | D4-Admin (stile D4); D3-Admin-Codici, -Candidature, -Inviti, -Template-Musica, -Recensioni (base funzionale della Direzione 3, da rifare nello stile D4) |
