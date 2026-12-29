// Etichette e note dell'editor nella lingua dell'interfaccia. Gli schemi sono scritti in italiano;
// qui c'è l'inglese di ogni x-label, x-note e x-place. Un test controlla che non ne manchi nessuna.

const EN = {
  'Fuso orario': 'Time zone',
  "Titolo dell'anteprima (WhatsApp)": 'Preview title (WhatsApp)',
  "Descrizione dell'anteprima": 'Preview description',
  'Gli sposi': 'The couple',
  'Primo nome': 'First name',
  'Secondo nome': 'Second name',
  'Monogramma del sigillo': 'Seal monogram',
  'Il matrimonio': 'The wedding',
  'Data e ora della cerimonia': 'Ceremony date and time',
  'Luogo (riga sotto la data)': 'Place (line below the date)',
  'Città (firma finale)': 'City (closing signature)',
  'Titolo nel calendario degli ospiti': "Title in guests' calendars",
  Busta: 'Envelope',
  'Scritta sulla busta': 'Words on the envelope',
  'Invito a toccare il sigillo': 'Prompt to tap the seal',
  Musica: 'Music',
  Brano: 'Track',
  'Rispondere entro': 'Reply by',
  'Accompagnatori massimi per invitato (adulti e bambini)': 'Maximum companions per guest (adults and children)',
  Sezioni: 'Sections',
  "Lingue dell'invito": 'Invitation languages',
  'I giorni di festa': 'The days of celebration',
  Data: 'Date',
  'Nome del giorno': 'Name of the day',
  'Il grande giorno': 'The big day',
  Foto: 'Photo',
  'Descrizione della foto (per chi non vede)': 'Photo description (for people who cannot see it)',
  Giorno: 'Day',
  'Copertina e countdown': 'Cover and countdown',
  'Frase sopra i nomi': 'Line above the names',
  'Frase sotto i nomi': 'Line below the names',
  'Mostra il conto alla rovescia': 'Show the countdown',
  Countdown: 'Countdown',
  'Piccola scritta sopra il titolo': 'Small line above the title',
  Titolo: 'Title',
  'Frase dopo il conto alla rovescia': 'Line after the countdown',
  'Messaggio dopo il matrimonio': 'Message after the wedding',
  'Cerimonia e ricevimento': 'Ceremony and reception',
  'Nome del momento': 'Name of the moment',
  'Data e ora': 'Date and time',
  'Durata (minuti)': 'Length (minutes)',
  Luogo: 'Venue',
  Indirizzo: 'Address',
  'Ricerca su Maps (se diversa da luogo e indirizzo)': 'Maps search (if different from venue and address)',
  'Momenti della giornata': 'Moments of the day',
  'Programma della giornata': 'Schedule of the day',
  Sottotitolo: 'Subtitle',
  Ora: 'Time',
  Programma: 'Schedule',
  'Dress code': 'Dress code',
  Stile: 'Style',
  Testo: 'Text',
  'Nome del colore': 'Colour name',
  Colore: 'Colour',
  'Colori consigliati': 'Suggested colours',
  "Mostra i colori nell'invito": 'Show the colours in the invitation',
  'Da evitare': 'To avoid',
  'La nostra storia': 'Our story',
  'Sezione libera': 'Free section',
  'Conferma la presenza (RSVP)': 'RSVP',
  'Galleria foto': 'Photo gallery',
  Regali: 'Gifts',
  "Frase d'apertura": 'Opening line',
  'Intestatario del conto': 'Account holder',
  IBAN: 'IBAN',
  'Link alla lista nozze': 'Gift registry link',
  'Testo del link alla lista nozze': 'Text of the gift registry link',
  'Viaggio e alloggi': 'Travel and stays',
  Icona: 'Icon',
  'Luogo su Maps': 'Place on Maps',
  Informazioni: 'Information',
  'Welcome party': 'Welcome party',
  'Domande frequenti': 'Questions and answers',
  Domanda: 'Question',
  Risposta: 'Answer',
  Domande: 'Questions',
  'Gratta e scopri': 'Scratch and reveal',
  Suggerimento: 'Hint',
  'Suggerimento a metà': 'Hint halfway through',
  'Messaggio finale': 'Final message',
  'Messaggio da scoprire': 'Message to reveal',
  'Pulsante dopo la sorpresa: porta a "Conferma la presenza"': 'Button after the surprise: goes to the RSVP',
  'Chiusura e firma': 'Closing and signature',
  Saluto: 'Sign-off',
  Porta: 'Door',
  'Invito a toccare la porta': 'Prompt to tap the door',
  'Invito a toccare la busta': 'Prompt to tap the envelope',
  Copertina: 'Cover',
  'Frase in fondo (senza foto)': 'Line at the bottom (without a photo)',
  'Foto della coppia': 'Photo of the couple',
  'I colori che ci piacerebbe vedere': "Colours we'd love to see",
  'Frase sotto il titolo': 'Line below the title',
  'Titolo dopo lo svelamento': 'Title after the reveal',
  'Frase dopo lo svelamento': 'Line after the reveal',
  'Pulsante dopo la sorpresa: aggiunge la data al calendario': 'Button after the surprise: adds the date to the calendar',
  'La data del matrimonio': 'The wedding date',
  'Una foto e due parole': 'A photo and a few words',
  'Biglietto chiuso': 'Closed card',
  'Cartolina chiusa': 'Closed card',
  'Invito a toccare la cartolina': 'Prompt to tap the card',
  'Invito a toccare il biglietto': 'Prompt to tap the card',
  // Note sotto i campi
  "Scrivete il nome del posto o la via e sceglietelo dai suggerimenti. Nell'invito, la parte prima della virgola diventa il titolo.": 'Type the name of the place or the street and choose it from the suggestions. In the invitation, the part before the comma becomes the title.',
  'Solo brani della libreria Unfold: gli utenti non caricano audio. Tutta la libreria.': 'Tracks from the whole Unfold library.',
  'Se vuoto: i nomi degli sposi': "If empty: the couple's names",
  'Solo brani della libreria Unfold: gli utenti non caricano audio. Essential: 1 brano base; Complete: tutta la libreria.': 'Tracks from the Unfold library. Essential: the basic tracks; Complete: the whole library.',
  'La prima è la lingua principale. Essential: 1 lingua; Complete: fino a 3.': 'The first one is the main language. Essential: 1 language; Complete: up to 3.',
  'Calligrafia: oltre 12 caratteri il nome va a capo': 'Script lettering: names over 12 letters wrap to a new line',
  'Etichetta in maiuscoletto': 'Shown in small capitals',
  'Titolo in calligrafia: solo testi brevi': 'Script title: short texts only',
  'Ricodificata in WebP/AVIF, max 200 KB, senza EXIF/GPS': 'Optimised for phones, with location data removed',
  'Identificativo Google del luogo scelto dai suggerimenti: porta Apri in Maps al punto esatto': 'Place chosen from the suggestions: "Open in Maps" goes to the exact spot',
  "Spento: nell'invito restano solo i nomi dei colori": 'When off, the invitation shows only the colour names',
  '1 ovale + 2 ad arco': '1 oval and 2 arched',
  'Da 1 a 8 righe; gli a capo vengono mantenuti': '1 to 8 lines; line breaks are kept',
  "Calligrafia 56 px dentro l'arco: massimo 16 caratteri": 'Script lettering inside the arch: 16 characters at most',
  'Fino a 8 lettere il nome è grande; oltre le 10 si rimpicciolisce e può andare a capo': 'Names up to 8 letters are large; over 10 they get smaller and may wrap',
  'Titolo: solo testi brevi': 'Title: short texts only',
  'Facoltativa: con la foto la copertina mostra una cornice ad arco come la porta': 'Optional: with a photo, the cover shows an arched frame like the door',
  "Una foto ad arco; senza foto compare l'illustrazione della barca a vela": 'One arched photo; without it, a sailing boat illustration appears',
  'Sotto la maiolica compare la data del grande giorno': 'The date of the big day appears under the tile',
  'Corsivo Bodoni: oltre 10 lettere il nome si rimpicciolisce': 'Names over 10 letters get smaller',
  'Titolo in corsivo: solo testi brevi': 'Italic title: short texts only',
  "Facoltativa: senza foto, nella cornice ad arco c'è la baia dipinta": 'Optional: without a photo, the arched frame shows the painted bay',
  'Una foto ad arco; senza foto compare un ramo di limone': 'One arched photo; without it, a lemon branch appears',
  'Sotto i tre limoni compaiono giorno, mese e anno del grande giorno': 'Day, month and year of the big day appear under the three lemons',
};

const TEXT_KEYS = new Set(['x-label', 'x-note']);

/** Copia dello schema con etichette e note passate da `fn`. */
function mapTexts(node, fn) {
  if (Array.isArray(node)) return node.map((v) => mapTexts(v, fn));
  if (!node || typeof node !== 'object') return node;
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (TEXT_KEYS.has(k) && typeof v === 'string') out[k] = fn(v);
    else if (k === 'x-place' && v) out[k] = { ...v, ...(v.label && { label: fn(v.label) }), ...(v.note && { note: fn(v.note) }) };
    else out[k] = mapTexts(v, fn);
  }
  return out;
}

/** Lo schema come lo vede l'editor nella lingua dell'interfaccia. Il contenuto degli inviti non c'entra. */
export function localizeSchema(schema, locale) {
  return locale === 'en' ? mapTexts(schema, (s) => EN[s] ?? s) : schema;
}

/** Testi dello schema ancora senza inglese (per i test). */
export function untranslatedLabels(schema) {
  const missing = new Set();
  mapTexts(schema, (s) => { if (!Object.hasOwn(EN, s)) missing.add(s); return s; });
  return [...missing];
}
