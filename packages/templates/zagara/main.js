// Invito Zagara nel browser: si apre con la busta dipinta sulla baia.
import { boot } from './lib/boot.js';
import { renderSections } from './render.js';
import { mountEnvelope } from './effects/envelope.js';

boot({ renderSections, mountOpening: mountEnvelope });
