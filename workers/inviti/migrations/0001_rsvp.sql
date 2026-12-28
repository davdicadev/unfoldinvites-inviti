-- Risposte degli ospiti (RSVP). Database D1 del Worker degli inviti, indipendente
-- dall'app e da Supabase. Una riga per risposta; la presenza per giorno è in "days".
-- Dati minimi: le esigenze alimentari sono dati sanitari, solo con consenso.
-- Tutto si cancella 90 giorni dopo l'ultimo giorno di festa (delete_after).
CREATE TABLE rsvp_responses (
  id TEXT PRIMARY KEY,
  invitation_id TEXT NOT NULL,
  guest_id TEXT,                      -- nucleo della lista invitati (link personale); null = risposta libera
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  days TEXT NOT NULL,                 -- JSON: { "d1": true, "d2": false }
  attending INTEGER NOT NULL CHECK (attending IN (0, 1)),
  companions INTEGER NOT NULL DEFAULT 0 CHECK (companions BETWEEN 0 AND 10),   -- altri adulti
  children INTEGER NOT NULL DEFAULT 0 CHECK (children BETWEEN 0 AND 10),
  vegetarians INTEGER NOT NULL DEFAULT 0 CHECK (vegetarians BETWEEN 0 AND 11),
  allergies TEXT CHECK (allergies IS NULL OR length(allergies) <= 200),
  notes TEXT CHECK (notes IS NULL OR length(notes) <= 500),
  lang TEXT NOT NULL DEFAULT 'it',
  late INTEGER NOT NULL DEFAULT 0,    -- arrivata dopo la data indicata dagli sposi
  edit_token_hash TEXT NOT NULL,      -- per correggere la risposta dallo stesso telefono
  delete_after TEXT NOT NULL,         -- AAAA-MM-GG
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX rsvp_responses_invitation ON rsvp_responses (invitation_id, created_at);
CREATE INDEX rsvp_responses_delete ON rsvp_responses (delete_after);

-- Invii per indirizzo e ora: solo un'impronta con un segreto, mai l'IP.
CREATE TABLE rsvp_rate (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  hour INTEGER NOT NULL
);
