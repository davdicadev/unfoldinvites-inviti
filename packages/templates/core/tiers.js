// Limiti di prodotto per livello (CLAUDE.md, tabella dei livelli).
export const TIER_LIMITS = {
  essential: { languages: 1 },
  complete: { languages: 3 },
};

/**
 * Conferma di presenza per livello. Essential: semplice (nome, sì o no, numero di persone, una sola
 * risposta per tutta la festa). Complete: per giorno, con bambini, menù, allergie e messaggio.
 * Lo stesso limite vale nel Worker (web/src/lib/publish/rsvp.ts).
 */
export const SIMPLE_RSVP_PEOPLE = 10;
export const isSimpleRsvp = (content) => content?.tier === 'essential';
