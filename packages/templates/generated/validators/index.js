// File generato da tools/build-validators.mjs: non modificarlo a mano.
import { validatorFromCompiled } from '../../core/schema.js';
import * as madreperla from './madreperla.js';
import * as madreperla_std from './madreperla-std.js';
import * as madreperla_popup from './madreperla-popup.js';
import * as santorini from './santorini.js';
import * as santorini_std from './santorini-std.js';
import * as santorini_popup from './santorini-popup.js';
import * as zagara from './zagara.js';
import * as zagara_std from './zagara-std.js';
import * as zagara_popup from './zagara-popup.js';

const compiled = {
  "madreperla": { root: madreperla.root, sections: { "cover": madreperla.section_cover, "countdown": madreperla.section_countdown, "ceremony": madreperla.section_ceremony, "schedule": madreperla.section_schedule, "dresscode": madreperla.section_dresscode, "story": madreperla.section_story, "free": madreperla.section_free, "rsvp": madreperla.section_rsvp, "gallery": madreperla.section_gallery, "gifts": madreperla.section_gifts, "travel": madreperla.section_travel, "welcome": madreperla.section_welcome, "faq": madreperla.section_faq, "scratch": madreperla.section_scratch, "closing": madreperla.section_closing } },
  "madreperla-std": { root: madreperla_std.root, sections: { "cover": madreperla_std.section_cover, "countdown": madreperla_std.section_countdown, "story": madreperla_std.section_story, "free": madreperla_std.section_free, "closing": madreperla_std.section_closing } },
  "madreperla-popup": { root: madreperla_popup.root, sections: { "cover": madreperla_popup.section_cover, "countdown": madreperla_popup.section_countdown, "story": madreperla_popup.section_story, "free": madreperla_popup.section_free, "closing": madreperla_popup.section_closing } },
  "santorini": { root: santorini.root, sections: { "cover": santorini.section_cover, "countdown": santorini.section_countdown, "ceremony": santorini.section_ceremony, "schedule": santorini.section_schedule, "dresscode": santorini.section_dresscode, "story": santorini.section_story, "free": santorini.section_free, "rsvp": santorini.section_rsvp, "gallery": santorini.section_gallery, "gifts": santorini.section_gifts, "travel": santorini.section_travel, "welcome": santorini.section_welcome, "faq": santorini.section_faq, "scratch": santorini.section_scratch, "closing": santorini.section_closing } },
  "santorini-std": { root: santorini_std.root, sections: { "cover": santorini_std.section_cover, "countdown": santorini_std.section_countdown, "story": santorini_std.section_story, "free": santorini_std.section_free, "closing": santorini_std.section_closing } },
  "santorini-popup": { root: santorini_popup.root, sections: { "cover": santorini_popup.section_cover, "countdown": santorini_popup.section_countdown, "story": santorini_popup.section_story, "free": santorini_popup.section_free, "closing": santorini_popup.section_closing } },
  "zagara": { root: zagara.root, sections: { "cover": zagara.section_cover, "countdown": zagara.section_countdown, "ceremony": zagara.section_ceremony, "schedule": zagara.section_schedule, "dresscode": zagara.section_dresscode, "story": zagara.section_story, "free": zagara.section_free, "rsvp": zagara.section_rsvp, "gallery": zagara.section_gallery, "gifts": zagara.section_gifts, "travel": zagara.section_travel, "welcome": zagara.section_welcome, "faq": zagara.section_faq, "scratch": zagara.section_scratch, "closing": zagara.section_closing } },
  "zagara-std": { root: zagara_std.root, sections: { "cover": zagara_std.section_cover, "countdown": zagara_std.section_countdown, "story": zagara_std.section_story, "free": zagara_std.section_free, "closing": zagara_std.section_closing } },
  "zagara-popup": { root: zagara_popup.root, sections: { "cover": zagara_popup.section_cover, "countdown": zagara_popup.section_countdown, "story": zagara_popup.section_story, "free": zagara_popup.section_free, "closing": zagara_popup.section_closing } },
};
const cache = new Map();

/** Validatore di un template, con il codice generato in anticipo (funziona anche su Cloudflare Workers). */
export function validatorFor(template) {
  let v = cache.get(template.id);
  if (!v) {
    const c = compiled[template.id];
    if (!c) throw new Error(`Validatori del template ${template.id} mancanti: npm run validators -w packages/templates`);
    v = validatorFromCompiled(template.schema, c);
    cache.set(template.id, v);
  }
  return v;
}
