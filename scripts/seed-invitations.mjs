// Rigenera i contenuti degli inviti di prova in supabase/seed.sql con createDraft,
// così restano validi quando cambia lo schema del template.
// Uso: node scripts/seed-invitations.mjs
// Nel seed, ogni contenuto è preceduto da una riga "-- contenuti:<CHIAVE>".
import { readFileSync, writeFileSync } from "node:fs";
import { createDraft, createValidator, madreperla, sectionCatalog } from "../packages/templates/index.js";

const completeOnly = sectionCatalog(madreperla.schema).filter((s) => s.tier === "complete").map((s) => s.type);
const drafts = {
  GIULIA: createDraft(madreperla, {
    partner1: "Giulia", partner2: "Marco", mainDate: "2027-06-12", dayCount: 2, languages: ["it", "en"], tier: "complete",
    labels: { before: { it: "Welcome party", en: "Welcome party" }, main: { it: "Il grande giorno", en: "The big day" } },
  }),
  ANNA: createDraft(madreperla, {
    partner1: "Anna", partner2: "Luca", mainDate: "2027-07-03", dayCount: 1, languages: ["it"], tier: "essential", completeOnly,
    labels: { main: "Il grande giorno" },
  }),
};

const validate = createValidator(madreperla.schema);
let sql = readFileSync("supabase/seed.sql", "utf8");
for (const [key, content] of Object.entries(drafts)) {
  const { errors } = validate(content);
  if (errors.length) throw new Error(`${key}: ${JSON.stringify(errors)}`);
  const literal = `'${JSON.stringify(content).replace(/'/g, "''")}'`;
  // Una stringa SQL tra apici: dentro, gli apici sono raddoppiati.
  const re = new RegExp(`(-- contenuti:${key}\\n\\s*)'(?:[^']|'')*'`);
  if (!re.test(sql)) throw new Error(`segnaposto "-- contenuti:${key}" non trovato`);
  sql = sql.replace(re, (_, before) => before + literal);
}
writeFileSync("supabase/seed.sql", sql);
console.log("seed.sql aggiornato");
