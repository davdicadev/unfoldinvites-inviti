/**
 * Informativa su dati e cookie della piattaforma (area sposi e inviti pubblicati).
 * Quella del sito e della lista d'attesa è nella landing (/privacy).
 * Ogni durata e ogni fornitore qui sotto corrisponde a quello che fa il codice: se cambia uno, cambia l'altro.
 * Bozza da far rivedere prima del lancio (docs/DECISIONI.md).
 */
export type LegalSection = { id: string; h: string; p?: string[]; list?: string[]; after?: string[] };
export type LegalDoc = { title: string; updated: string; intro: string; index: string; sections: LegalSection[] };

export const platformPrivacy: Record<"it" | "en", LegalDoc> = {
  it: {
    title: "I dati nella piattaforma",
    updated: "Ultimo aggiornamento: 29 dicembre 2026",
    intro: "Qui spieghiamo quali dati usa Unfold per creare e pubblicare gli inviti e per raccogliere le risposte degli ospiti, per quanto tempo li tiene e come cancellarli. È scritta per gli sposi e per i loro ospiti.",
    index: "In questa pagina",
    sections: [
      { id: "titolare", h: "Chi tratta i dati", p: ["Per l'account e per l'invito il titolare è Alchemist Lab di Davide Di Cataldo, P.IVA 12018140967, Via Fedor Dostoevskij 5, 20098 San Giuliano Milanese (MI), {email}.", "Per la lista invitati e le risposte degli ospiti decidono gli sposi: Unfold le conserva e le mostra per loro conto, come responsabile del trattamento, e non le usa per altro."] },
      { id: "sposi", h: "I dati degli sposi", list: [
        "Email, per entrare con un codice e ricevere le comunicazioni sull'invito.",
        "Contenuti dell'invito: nomi, date, luoghi, testi, foto e, se li inserite, i dati per i regali. Quando pubblicate li vede chi ha il link. Dalle foto togliamo posizione e dati della fotocamera prima di salvarle.",
        "Uso dell'editor: i passi completati, per capire dove migliorare. Nessun dato va a servizi di pubblicità.",
        "Il parere su Unfold, solo se ce lo mandate e ne permettete la pubblicazione.",
      ], after: ["La base giuridica è il servizio che ci chiedete (art. 6.1.b GDPR); per il parere il vostro consenso; per la sicurezza e i miglioramenti il nostro legittimo interesse."] },
      { id: "ospiti", h: "I dati degli ospiti", list: [
        "Lista invitati scritta dagli sposi: nome della famiglia, numero di persone, giorni e tavolo.",
        "Risposta all'invito: nome, giorni, numero di adulti e bambini, menù vegetariani e note.",
        "Allergie e intolleranze: sono dati sulla salute. Si inviano solo con il consenso esplicito e servono solo a preparare il menù.",
        "Numero di aperture dell'invito: un semplice conteggio, senza dati sul dispositivo.",
      ], after: ["Queste informazioni le vedono solo gli sposi (e chi organizza il matrimonio per loro). Il personale di Unfold che gestisce la piattaforma non le vede.", "Gli ospiti possono correggere la risposta dallo stesso telefono o dal loro link personale. Per cancellarla possono chiedere agli sposi o scrivere a {email}."] },
      { id: "planner", h: "Se c'è un wedding planner", list: [
        "Dello studio conserviamo nome, email di lavoro, zona, logo, firma, sito, collaboratori e movimenti degli inviti partner.",
        "Quando un planner prepara l'invito ci dà lui nomi, data, luogo ed email degli sposi: li usiamo per mandare il link di approvazione e gli avvisi di quel matrimonio.",
        "Studio e sposi vedono lista invitati e risposte, salvo che gli sposi abbiano lasciato le risposte solo al planner. Delle allergie lo studio vede solo i totali per la cucina, mai il nome di chi le ha scritte.",
        "Il link di approvazione è personale e scade dopo 30 giorni. Commenti e approvazione restano collegati all'invito.",
      ] },
      { id: "fornitori", h: "A chi li affidiamo", p: ["Usiamo fornitori che trattano i dati per nostro conto:"], list: [
        "Supabase: accessi, bozze, lista invitati e foto.",
        "Cloudflare: ospita la piattaforma e gli inviti pubblicati, e conserva le risposte degli ospiti in un archivio nell'Unione Europea.",
        "Brevo: invia i codici d'accesso e gli avvisi via email.",
        "Anthropic: solo quando usate l'aiuto per scrivere, la traduzione automatica o l'assistente di Aiuto. Per i testi riceve la sezione, i nomi degli sposi e le date; per l'assistente la vostra domanda, il livello dell'invito e la data. Mai le foto, né i dati degli ospiti.",
        "Google Maps: solo quando cercate un indirizzo. Riceve dal nostro server il testo che scrivete, senza sapere chi siete.",
      ], after: ["Alcuni possono trattare dati fuori dall'Unione Europea, con le garanzie previste dal GDPR (Data Privacy Framework o clausole contrattuali standard)."] },
      { id: "durata", h: "Per quanto tempo", list: [
        "Invito online: fino a 12 mesi dopo l'evento. Poi resta solo una pagina di saluto.",
        "Lista invitati, risposte e aperture: cancellate 90 giorni dopo l'ultimo giorno di festa.",
        "Foto tolte dall'invito: cancellate subito dalla bozza e, alla prima ripubblicazione, dall'invito online.",
        "Account e contenuti dell'invito: finché tenete l'account. Potete cancellare un invito (da \"Inviti\") o tutto l'account (da \"Aiuto\") quando volete: è immediato.",
        "Inviti online: 12 mesi dopo l'evento. Un mese dopo la scadenza cancelliamo pagine e foto pubblicate; resta solo una pagina di saluto con i nomi e la data.",
        "Controlli contro gli abusi: un'impronta cifrata dell'indirizzo di rete, cancellata entro un giorno.",
      ] },
      { id: "cookie", h: "Cookie e memoria del browser", p: ["Usiamo solo strumenti tecnici, necessari al funzionamento: per questo non trovate un banner. Niente pubblicità e niente statistiche di terzi."], list: [
        "Accesso: i cookie che vi tengono collegati alla vostra area (nomi che iniziano con \"sb-\"), fino a 30 giorni.",
        "Lingua: ricorda se preferite italiano o inglese (un anno).",
        "PIN dell'invito: ricorda che l'avete già scritto (sei mesi). Si crea solo se gli sposi hanno acceso il PIN.",
        "Memoria del browser: la bozza che state iniziando e, per gli ospiti, la risposta inviata, così si può correggere.",
      ] },
      { id: "diritti", h: "I vostri diritti", p: ["Potete chiedere di vedere, correggere, cancellare o ricevere i vostri dati, limitarne l'uso, opporvi o ritirare un consenso: scrivete a {email}, rispondiamo entro un mese. Potete anche rivolgervi al Garante per la protezione dei dati personali (www.garanteprivacy.it).", "Per il sito e la lista d'attesa vale la {site}."] },
    ],
  },
  en: {
    title: "Your data on the platform",
    updated: "Last updated: 29 December 2026",
    intro: "This page explains which data Unfold uses to create and publish invitations and to collect guests' replies, how long it keeps them and how to have them deleted. It is written for couples and for their guests.",
    index: "On this page",
    sections: [
      { id: "titolare", h: "Who handles the data", p: ["For your account and invitation, the controller is Alchemist Lab di Davide Di Cataldo, VAT no. IT12018140967, Via Fedor Dostoevskij 5, 20098 San Giuliano Milanese (MI), Italy, {email}.", "The guest list and guests' replies belong to the couple: Unfold stores and shows them on the couple's behalf, as processor, and uses them for nothing else."] },
      { id: "sposi", h: "The couple's data", list: [
        "Email, to sign in with a code and receive messages about the invitation.",
        "Invitation contents: names, dates, places, texts, photos and, if you add them, gift details. Once published, anyone with the link can see them. We remove location and camera data from photos before saving them.",
        "Use of the editor: the steps you complete, so we know what to improve. No data goes to advertising services.",
        "Your review of Unfold, only if you send one and allow us to publish it.",
      ], after: ["The legal basis is the service you ask us for (art. 6.1.b GDPR); for reviews, your consent; for security and improvements, our legitimate interest."] },
      { id: "ospiti", h: "Guests' data", list: [
        "The guest list written by the couple: family name, number of people, days and table.",
        "The reply: name, days, number of adults and children, vegetarian menus and notes.",
        "Allergies and intolerances: this is health data. It is sent only with explicit consent and used only to prepare the menu.",
        "How many times the invitation was opened: a simple count, with no data about the device.",
      ], after: ["Only the couple (and whoever is organising the wedding for them) can see this information. Unfold staff who run the platform cannot.", "Guests can correct their reply from the same phone or from their personal link. To delete it, they can ask the couple or write to {email}."] },
      { id: "planner", h: "If there is a wedding planner", list: [
        "For the studio we keep its name, work email, area, logo, signature, website, team members and partner invitation movements.",
        "When a planner prepares the invitation, they give us the couple's names, date, place and email: we use them to send the approval link and that wedding's notices.",
        "Both studio and couple see the guest list and replies, unless the couple left the replies to the planner only. For allergies the studio only sees totals for the kitchen, never the name of who wrote them.",
        "The approval link is personal and expires after 30 days. Comments and approval stay with the invitation.",
      ] },
      { id: "fornitori", h: "Who we rely on", p: ["We use suppliers who process data on our behalf:"], list: [
        "Supabase: sign-in, drafts, guest list and photos.",
        "Cloudflare: hosts the platform and published invitations, and stores guests' replies in a database in the European Union.",
        "Brevo: sends sign-in codes and email notices.",
        "Anthropic: only when you use writing help, automatic translation or the Help assistant. For texts it receives the section, the couple's names and the dates; for the assistant, your question, the invitation's level and its date. Never photos or guests' data.",
        "Google Maps: only when you search for an address. It receives the text you type from our server, without knowing who you are.",
      ], after: ["Some may process data outside the European Union, with the safeguards required by the GDPR (Data Privacy Framework or standard contractual clauses)."] },
      { id: "durata", h: "How long we keep it", list: [
        "Invitation online: up to 12 months after the event. After that, only a farewell page remains.",
        "Guest list, replies and opens: deleted 90 days after the last day of celebration.",
        "Photos removed from the invitation: deleted from the draft straight away and from the online invitation the next time you republish.",
        "Account and invitation contents: for as long as you keep your account. You can delete an invitation (from \"Invitations\") or your whole account (from \"Help\") at any time: it takes effect right away.",
        "Online invitations: 12 months after the event. A month after they expire we delete the published pages and photos; only a farewell page with the names and the date remains.",
        "Abuse checks: an encrypted fingerprint of the network address, deleted within a day.",
      ] },
      { id: "cookie", h: "Cookies and browser storage", p: ["We only use technical tools the service needs, which is why there is no cookie banner. No advertising and no third-party statistics."], list: [
        "Sign-in: the cookies that keep you signed in (names starting with \"sb-\"), up to 30 days.",
        "Language: remembers whether you prefer Italian or English (one year).",
        "Invitation PIN: remembers that you have already typed it (six months). Created only if the couple turned the PIN on.",
        "Browser storage: the draft you are starting and, for guests, the reply they sent, so it can be corrected.",
      ] },
      { id: "diritti", h: "Your rights", p: ["You can ask to see, correct, delete or receive your data, limit its use, object or withdraw consent: write to {email} and we will reply within a month. You can also contact the Italian data protection authority (www.garanteprivacy.it).", "The website and waiting list are covered by the {site}."] },
    ],
  },
};
