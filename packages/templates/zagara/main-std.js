// Save the Date Zagara nel browser: si apre con la stessa busta dell'invito.
import { boot } from './lib/boot.js';
import { renderSectionsStd } from './render.js';
import { mountEnvelope } from './effects/envelope.js';

boot({ renderSections: renderSectionsStd, mountOpening: mountEnvelope });
