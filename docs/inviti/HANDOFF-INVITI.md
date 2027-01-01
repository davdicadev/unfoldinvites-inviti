# Handoff inviti

Per la chat che cura **l'aspetto degli inviti**: immagini, aperture, combinazioni. Verificato sul codice il 31/12/2026, ramo `claude/webapp-piattaforma`. Legenda: ✅ fatto · 🟡 a metà · ❌ non esiste.

> **Prima di iniziare**
> - Partite da `claude/webapp-piattaforma`, **non da `main`**: su `main` ci sono solo landing e documenti, la piattaforma no.
> - Le decisioni del 31/12/2026 (niente collezioni, look a cinque variabili) prevalgono su `CLAUDE.md`. Il resto di `CLAUDE.md` vale, soprattutto §5 (sicurezza).
> - `SVILUPPO-WIZARD.md` **non è nel repository**, in nessun ramo. La tecnica delle maschere CSS non è mai stata iniziata: non c'è nulla da smontare.
> - `docs/inviti/catalogo-look.json` è l'**unica fonte** di valori, colori, prompt e abbinamenti. Il catalogo che legge l'app si **genera** da lì (§8) e non si modifica a mano.

## 1. Stato del progetto

| Cosa | Stato | Dove |
|---|---|---|
| App sposi, planner, backoffice | ✅ | staging: `/app`, `/pro`, `/admin` |
| Inviti pubblicati, RSVP, PIN, link personali | ✅ | staging: `/<slug>` |
| 3 collezioni × (invito, Save the Date, Pop-Up) | ✅ da superare | `packages/templates` |
| Look a cinque variabili, catalogo, nuovo wizard | ❌ | |
| Pagamento | ❌ si pubblica solo con codice regalo | |
| Produzione della piattaforma | ❌ online c'è solo la landing | |

Staging: https://staging.unfoldinvites.com, chiuso da una password unica (la dà il titolare). Contiene solo dati di prova.
Demo delle collezioni: https://davdicadev.github.io/unfoldinvites-inviti/.

## 2. Stack e comandi

Node 22, npm workspaces (`web`, `packages/templates`, `workers/inviti`). Next.js 16.5, React 19.3, TypeScript, next-intl, Supabase, Cloudflare Workers (OpenNext), R2, D1.

```bash
npm ci                                     # dalla radice
npm test -w packages/templates             # test dei template (vitest): bastano per quasi tutto
npm run validators -w packages/templates   # dopo ogni modifica a uno schema.json
npm test -w workers/inviti
cd web
npm run db:start                           # Supabase locale (Docker), per editor e anteprima
npm run dev                                # http://localhost:3000, copia prima i file dei template
npm test && npm run lint && npm run typecheck
npm run build && npm start                 # poi, in un altro terminale: npm run test:e2e
```

Per vedere un template **senza accesso né database**: `/frame/demo/<templateId>?open=1` (`open=1` salta l'apertura). Prima di `npm run dev`: `cp .env.example .env.local`.

**Staging:** pubblica solo la chat piattaforma, con un commit su `claude/webapp-piattaforma` che contiene `[staging]` (`.github/workflows/staging.yml`).

## 3. Mappa del codice

**L'invito non è React.** È HTML scritto come testo dal server, più JavaScript semplice nel browser. React c'è solo nell'editor. Così la stessa funzione produce anteprima, pagina pubblica e ZIP.

| File | Cosa fa |
|---|---|
| `packages/templates/core/document.js` | `renderDocument()`: la pagina completa. **Punto d'ingresso unico** |
| `packages/templates/registry.js`, `index.d.ts` | elenco dei template e tipo `TemplateDefinition` |
| `packages/templates/<collezione>/schema.json`, `demo.json` | campi e contenuti d'esempio; editor e validazione nascono da qui |
| `…/render.js`, `…/sections/*.js` | HTML delle sezioni |
| `…/effects/` | aperture (`envelope.js`, `door.js`, `popup.js`), gratta e scopri, ingressi |
| `…/lib/boot.js`, `…/main*.js` | avvio nel browser |
| `…/styles/tokens.css` | colori e font come variabili CSS |
| `web/scripts/sync-templates.mjs` | copia i file in `web/public/t/<id>/<impronta>/` e crea i bundle |
| `web/src/app/frame/` | anteprima con filigrana, usata da editor (`LivePreview.tsx`) e pagina Anteprima |
| `web/src/app/app/inizia/`, `web/src/components/editor/` | "Si comincia" ed editor |

## 4. Dati dell'invito

✅ Una riga di `public.invitations`. Esempio completo, preso dal database locale con dati finti: [`esempio-invito.json`](esempio-invito.json). I campi che contano:

- `template_id` (chiave verso `templates`), `product`, `tier`, `status`, `slug`
- `content` (jsonb): `schemaVersion`, `template`, `tier`, `languages`, `couple`, `event`, `days` (1–3), `envelope` (testi della busta), `music`, `rsvp`, `sections[]`
- `published_content`, `published_slug`, `published_template`: copia dell'ultima versione online
- Un testo traducibile è una stringa oppure `{ "it": "…", "en": "…" }`. Foto caricate: `upload://…`

**Proposta per il look** (❌ da fare, chat piattaforma): dentro `content`, senza nuove colonne.

```json
"look": { "luogo": "giardino", "stile": "acquerello", "palette": "salvia", "carattere": "calligrafico", "apertura": "sigillo" }
```

Questo è anche il look predefinito. Il server accetta solo valori presenti e pronti nel catalogo. Il template diventa uno, `look`, più le varianti `look-std` e `look-popup` se confermate (§13).

## 5. Sezioni

✅ 15 tipi, uguali per nome nelle tre collezioni. Ogni sezione ha `type`, `enabled` e quasi tutte `eyebrow` e `title`.

| Sezione | Campi propri | Livello |
|---|---|---|
| `cover` (sempre prima) | intro, outro, photo (Madreperla: showCountdown) | Essential |
| `countdown` | after, doneMessage | Essential |
| `ceremony` · per giorno | events[]: label, start, durationMinutes, venue, address | Essential |
| `schedule` · per giorno | subtitle, items[]: time, title, place | Essential |
| `dresscode` | style, text, palette[], showSwatches, avoid | Essential |
| `story` / `free` (ripetibile) | text, photos[] / text, photo | Essential |
| `rsvp` | impostazioni in `content.rsvp`: deadline, maxCompanions | Essential semplice · Complete completa |
| `closing` (sempre ultima) | message, signoff | Essential |
| `welcome` · per giorno | lead, start, durationMinutes, venue, address, mapsQuery | Complete |
| `gallery` | photos[] | Complete |
| `gifts` | lead, text, ibanHolder, iban, listUrl, listLabel | Complete |
| `travel` / `faq` | items[] | Complete |
| `scratch` | hint, hintHalf, message, hintDone, cta | Complete |

Essential: un giorno, italiano, RSVP con nome, sì o no e numero di persone. Complete: 3 giorni, italiano e inglese, RSVP per giorno. Il livello sta in `x-tier` nello schema e lo ricontrolla il server.
Attenzione: `dresscode.palette` sono i colori per gli ospiti, **non** la palette del look.

## 6. Pubblicazione

✅ `web/src/lib/publish/`. "Pubblica" crea un HTML per lingua (più uno per ogni combinazione di giorni nei Complete) e scrive tutto sul bucket R2 `INVITI`:

`t/<template>/<impronta>/` file del template · `p/` foto · `m/` brani · `i/<invito>/<versione>/` pagine · `s/<slug>.json` puntatore, scritto per ultimo.

Il Worker `workers/inviti` serve `/<slug>` e i file su `/_u/…`. Un invito pubblicato resta com'era finché non si ripubblica: i file con impronta non cambiano mai.

**ZIP offline** ✅ `offline.ts` + `web/src/app/app/inviti/[id]/scarica/`: lo compone il browser degli sposi con HTML, foto, musica e file del template. Si apre con un doppio clic, senza RSVP. Oggi mette **tutti** i file del template, tranne foto e brani d'esempio non usati.

## 7. File statici, immagini e video

**Verificato oggi**
- ✅ Video nello ZIP: provato con Zagara da `file://` in Chromium (WebM). L'apertura parte, arriva in fondo e poi parte il video di copertina. **Non provato** su Safari e con MP4.
- 🟡 Video negli inviti pubblicati: due difetti. Il Worker ignora le richieste parziali (`Range`: risponde 200, non 206), che Safari richiede per audio e video; `publish.ts` salva `.mp4` e `.webm` come `application/octet-stream`. Su iPhone l'apertura può non partire. Li corregge la chat piattaforma.

**Dove metterli** (proposta, ❌ da fare). **Non** in `packages/templates/*/assets`: ogni file finirebbe in ogni pubblicazione e in ogni ZIP, e tre volte nell'app. Invece:
- R2, prefisso nuovo `l/`, serviti su `/_u/l/…`, con l'impronta nel nome: `l/apertura/sigillo-acquerello-salvia.<impronta>.mp4`
- Ogni invito usa, e mette nello ZIP, **solo i file del proprio look**.

| File | Formato | Limite proposto |
|---|---|---|
| Video di apertura (circa 4,4 s, senza audio) | solo MP4 H.264, 1080×1920 (9:16) | 1,5 MB |
| Fermo immagine dell'apertura (primo fotogramma del video) | WebP, 1080×1920 | 250 KB |
| Illustrazione | WebP trasparente | scena 150 KB, dettaglio 60 KB |

Riferimento: il video di Zagara pesa circa 730 KB. Novanta aperture da 1,5 MB fanno al massimo 135 MB: **fuori da git**. Cache: un anno, immutabile; per cambiare un file si cambia nome.
**Fuori da git:** originali, video ottimizzati, uscite di Replicate, prove. **In git:** codice, `docs/inviti/catalogo-look.json`, il catalogo generato per l'app, font, poche miniature.

## 8. Contratto tra le due chat

**File**

| Chi | Percorsi |
|---|---|
| Chat inviti, libera | `packages/templates/look/**`, `packages/templates/tests/look*.test.js`, `tools/look/**`, `docs/inviti/**` |
| Condivisi: si avvisa prima | `packages/templates/core/**`, `index.js`, `index.d.ts`, `registry.js`, `client.js`, `package.json`, `package-lock.json` |
| Solo chat piattaforma | `web/**`, `workers/**`, `.github/**`, migrazioni, `landing/**`, `CLAUDE.md`, `docs/DECISIONI.md` |
| Congelati (solo leggere o copiare) | `packages/templates/{madreperla,santorini,zagara}/**` |

**Cosa fornisce la chat inviti**

1. `packages/templates/look/index.js`: un `TemplateDefinition` con `id: "look"` (tipi in `index.d.ts`), con le stesse 15 sezioni e gli stessi campi. Si disegna sempre con:
   ```js
   renderDocument({ template: look, content, lang, assetBase, mediaBase, open, watermark, brand, offline, languageHref })
   ```
   Il look si legge da `content.look`; un look assente o non pronto usa `predefinito`, senza errori.
2. `look/files.js` → `lookFiles(look): string[]`: i percorsi dei file che quel look usa davvero. Servono a pubblicazione e ZIP.
3. `look/theme.js` → `lookTheme(look): { css, fonts, themeColor }`: variabili CSS e font. Funzione pura.
4. `look/opening.js` → `mountOpening(host, ctx, { onOpen, onMusicStart })`: la stessa interfaccia delle aperture attuali. Alla fine lancia l'evento `unfold:opened`.
5. `look/catalogo-app.json`: **generato** da `docs/inviti/catalogo-look.json` e dai file approvati, con `node tools/look/catalogo-app.mjs`. Il wizard lo legge; nessuno lo modifica a mano.

**Cosa fornisce la chat piattaforma:** l'indirizzo dei file del look (`lookBase`, che cambia tra anteprima, pagina pubblica e ZIP) passato da `renderDocument`, il prefisso `l/` sul Worker, il controllo e il salvataggio del look, il wizard.

**Obblighi dell'apertura:** parte al tocco; "Salta"; con movimento ridotto niente video; se il video non è pronto entro 1,5 s dal tocco, dissolvenza alla copertina; iniziali e testi sono HTML sopra il video; nomi fino a 18 caratteri; posto per il logo dello studio (`core/brand.js`). Niente richieste a siti esterni: la CSP le blocca. Su telefono riempie lo schermo; quando lo schermo è più largo di 9:16 si vede intera e centrata, su sfondo `ground` della palette. Le posizioni dei testi sono in percentuale dell'immagine.

**Come il wizard sa cosa è disponibile.** Dal catalogo generato (`look/catalogo-app.json`), mai da un elenco suo:

```json
{
  "versione": 1,
  "predefinito": { "luogo": "giardino", "stile": "acquerello", "palette": "salvia", "carattere": "calligrafico", "apertura": "sigillo" },
  "opzioni": { "palette": { "salvia": { "nome": { "it": "Salvia", "en": "Sage" }, "pronto": true, "colori": {} } } },
  "aperture": { "sigillo-acquerello-salvia": { "pronto": true, "mp4": "…", "poster": "…" } }
}
```

Una scelta si mostra se è `pronto` ed esiste almeno una combinazione completa con le altre scelte. Con una sola palette pronta la scheda Colori la mostra già selezionata. Un'opzione pubblicata **non torna mai** a `pronto: false` e il suo file non si cancella: potrebbe essere in un invito online. Un test della chat inviti controlla che ogni voce `pronto` abbia i suoi file.

## 9. Collezioni già sviluppate

| | Si riusa | Si elimina |
|---|---|---|
| **Tutte** | logica delle sezioni, RSVP nel browser, testi `i18n`, icone, schema | nomi e stile delle collezioni, scelta della busta |
| **Madreperla** | base comune in `lib/` ed `effects/`: contesto, formati, conto alla rovescia, nomi lunghi (`fit.js`), musica, galleria | tende di raso, ceralacca e busta disegnate via codice |
| **Santorini** | struttura delle sezioni, la più semplice | porta e archi |
| **Zagara** | **l'apertura con video** (`effects/envelope.js`, `lib/media.js`): è già il modello richiesto, con salto, attesa massima e movimento ridotto | maioliche, limoni, baia, petali |

Santorini e Zagara importano file da Madreperla: **non cancellate nulla** finché `look` non è completo. La rimozione la fa la chat piattaforma, insieme al catalogo nel database. In produzione non ci sono inviti da convertire.

## 10. Regole di lavoro

- Ramo proposto: **`claude/inviti-look`**, creato da `claude/webapp-piattaforma`. Se la nuova chat riceve un altro nome in automatico va bene, purché parta da lì.
- La chat inviti non pubblica in staging e non tocca `main`. Quando un blocco è pronto lo dice al titolare; la chat piattaforma lo unisce e pubblica.
- Ogni giorno, e prima di consegnare: `git fetch origin claude/webapp-piattaforma && git merge FETCH_HEAD`. Niente rebase né force-push su rami condivisi.
- Commit piccoli, in italiano. Non scrivere `[staging]` nei messaggi.
- **Test obbligatori:** `npm test -w packages/templates`, più controllo a occhio a 390 px e 1440 px, con nomi lunghi, in italiano e in inglese, con movimento ridotto. I controlli automatici su GitHub partono solo con una pull request.
- Vietati: `style=""` nell'app (ammesso negli inviti), emoji nell'interfaccia, font o script esterni, testi cotti nelle immagini.

## 11. Variabili d'ambiente (solo nomi)

- **Chat inviti:** `REPLICATE_API_TOKEN` ❌ da creare: solo nell'ambiente di quella chat, mai nel sito né in staging.
- **App:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `APP_ENV`, `APP_ORIGIN`, `INVITE_ORIGIN`, `MAIL_FROM`, `ANTHROPIC_API_KEY`, `BREVO_API_KEY`, `BREVO_LIST_ID`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_PLACES_BASE_URL` (prove), `GUEST_LINK_SECRET`, `OTP_TURNSTILE_SITEKEY`, `RSVP_TURNSTILE_SITEKEY`, `MAILPIT_URL` e `PUBLISH_DIR` (locale)
- **Worker inviti:** `RATE_SECRET`, `TURNSTILE_SECRET`, `BREVO_API_KEY`, `MAIL_FROM`, `STAGING_GATE`, `STAGING_PASSWORD`
- **Pubblicazione:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `BREVO_SMTP_LOGIN`, `BREVO_SMTP_KEY`

## 12. Problemi noti

1. Video e musica su iPhone: `Range` e tipo dei file (§7). Mai provati su un iPhone vero.
2. `renderDocument` ha CSS, font e `themeColor` fissi per template: vanno resi dipendenti dal look (file condiviso).
3. Il cambio busta è gratis per 7 giorni perché il database protegge `template_id`. Con il look in `content` quel limite sparisce: va deciso (§13).
4. Lo ZIP copia tutti i file del template: va ristretto con `lookFiles()`.
5. Gli esempi in `demo.json` citano Positano e altri posti: servono testi neutri. Quelli non modificati oggi vanno online, IBAN d'esempio compreso.
6. La musica è un segnaposto.
7. La landing parla ancora di collezioni.

## 13. Domande aperte per il titolare

1. **Save the Date e 3D Pop-Up:** che aspetto hanno senza collezioni? Il Pop-Up è una scena disegnata su misura per ognuna, ed entrambi sono inclusi nel Complete a 119 €.
2. ✅ **Illustrazioni:** sono 240, cioè 6 luoghi × 2 stili (acquerello, tratto) × 2 formati (scena, dettaglio) × 10 palette. Minimal non ha disegni suoi: usa i dettagli dello stile tratto.
3. **Prima palette da accendere**, e quante al lancio?
4. **Cambio del look dopo la pubblicazione:** sempre libero o gratis per 7 giorni come oggi?
5. ✅ **Le stesse aperture su telefono e computer:** sì. Sugli schermi più larghi di 9:16 l'apertura si vede intera e centrata, su sfondo `ground`.
6. **Dove tenere originali e file ottimizzati?** Proposta: un bucket R2 dedicato, con una chiave limitata a quel bucket per la chat inviti. Senza, i file si perdono alla chiusura della sessione.
7. **I quattro caratteri:** quali font, e con licenza per il web?
8. **Testi d'esempio non modificati:** online, tolti o bloccano la pubblicazione?
