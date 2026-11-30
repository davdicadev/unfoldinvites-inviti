-- Risposte degli ospiti (RSVP). Database D1 del Worker: indipendente dalla piattaforma.
-- Dati minimi: nome, presenza per giorno, accompagnatori, allergie (dato sanitario,
-- solo con consenso), note. Si cancellano 90 giorni dopo l'ultimo giorno di festa.

CREATE TABLE rsvp_responses (
  id TEXT PRIMARY KEY,
  invitation_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  days TEXT NOT NULL,                 -- JSON: { "d1": true, "d2": false }
  attending INTEGER NOT NULL CHECK (attending IN (0, 1)),
  companions INTEGER NOT NULL DEFAULT 0 CHECK (companions BETWEEN 0 AND 10),
  allergies TEXT CHECK (allergies IS NULL OR length(allergies) <= 200),
  notes TEXT CHECK (notes IS NULL OR length(notes) <= 500),
  lang TEXT NOT NULL DEFAULT 'it',
  late INTEGER NOT NULL DEFAULT 0,    -- arrivata dopo la data indicata dagli sposi
  edit_token_hash TEXT NOT NULL,      -- per modificare la risposta dallo stesso telefono
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX rsvp_responses_invitation ON rsvp_responses (invitation_id, created_at);

-- Limite di invii per indirizzo (hash giornaliero, mai l'IP in chiaro).
CREATE TABLE rsvp_rate (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
