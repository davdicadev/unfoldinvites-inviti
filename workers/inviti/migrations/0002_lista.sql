-- Lista invitati: un nucleo può avere fino a 30 persone, quindi limiti più larghi sulle quantità.
-- I giorni si salvano per posizione ("before", "main", "after"), non per identificativo: così
-- restano giusti se gli sposi passano da uno a più giorni e ripubblicano.
CREATE TABLE rsvp_new (
  id TEXT PRIMARY KEY,
  invitation_id TEXT NOT NULL,
  guest_id TEXT,                      -- nucleo della lista invitati (link personale); null = risposta libera
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 160),
  days TEXT NOT NULL,                 -- JSON: { "before": true, "main": false }
  attending INTEGER NOT NULL CHECK (attending IN (0, 1)),
  companions INTEGER NOT NULL DEFAULT 0 CHECK (companions BETWEEN 0 AND 29),   -- altri adulti
  children INTEGER NOT NULL DEFAULT 0 CHECK (children BETWEEN 0 AND 29),
  vegetarians INTEGER NOT NULL DEFAULT 0 CHECK (vegetarians BETWEEN 0 AND 30),
  allergies TEXT CHECK (allergies IS NULL OR length(allergies) <= 200),
  notes TEXT CHECK (notes IS NULL OR length(notes) <= 500),
  lang TEXT NOT NULL DEFAULT 'it',
  late INTEGER NOT NULL DEFAULT 0,
  edit_token_hash TEXT NOT NULL,
  delete_after TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
DROP TABLE rsvp_responses;
ALTER TABLE rsvp_new RENAME TO rsvp_responses;
CREATE INDEX rsvp_responses_invitation ON rsvp_responses (invitation_id, created_at);
CREATE INDEX rsvp_responses_delete ON rsvp_responses (delete_after);
-- Una sola risposta per nucleo: chi risponde dopo la aggiorna.
CREATE UNIQUE INDEX rsvp_responses_guest ON rsvp_responses (invitation_id, guest_id) WHERE guest_id IS NOT NULL;

-- Quante volte è stato aperto un invito (guest_id '' = link generale). Nessun dato sul dispositivo.
CREATE TABLE invite_opens (
  invitation_id TEXT NOT NULL,
  guest_id TEXT NOT NULL DEFAULT '',
  count INTEGER NOT NULL,
  last_at TEXT NOT NULL,
  delete_after TEXT NOT NULL,
  PRIMARY KEY (invitation_id, guest_id)
);
CREATE INDEX invite_opens_delete ON invite_opens (delete_after);
