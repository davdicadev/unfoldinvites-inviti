-- Ultimo avviso via email agli sposi per le nuove risposte: al massimo uno al giorno per invito.
CREATE TABLE rsvp_notices (
  invitation_id TEXT PRIMARY KEY,
  sent_at TEXT NOT NULL
);
