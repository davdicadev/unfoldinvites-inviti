// Registro delle sezioni di Zagara (stessi tipi e stessi contenuti di Madreperla e Santorini).
import * as cover from './cover.js';
import * as scratch from './scratch.js';
import * as countdown from './countdown.js';
import * as ceremony from './ceremony.js';
import * as schedule from './schedule.js';
import * as welcome from './welcome.js';
import * as dresscode from './dresscode.js';
import * as story from './story.js';
import * as gallery from './gallery.js';
import * as travel from './travel.js';
import * as gifts from './gifts.js';
import * as faq from './faq.js';
import * as rsvp from './rsvp.js';
import * as free from './free.js';
import * as closing from './closing.js';
import * as std from './std.js';

export const registry = { cover, scratch, countdown, ceremony, schedule, welcome, dresscode, story, gallery, travel, gifts, faq, rsvp, free, closing };

/** Save the Date e Pop-Up: copertina, conto alla rovescia, "dove", sezione libera, chiusura. */
export const registryStd = { cover: std.cover, countdown: std.countdown, story: std.story, free, closing: std.closing };
