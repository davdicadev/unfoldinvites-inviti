// Invito Madreperla nel browser: si apre con la busta.
import { boot } from './lib/boot.js';
import { mountEnvelope } from './effects/envelope.js';

boot({ mountOpening: mountEnvelope });
