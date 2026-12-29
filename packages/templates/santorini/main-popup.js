// Save the Date 3D Pop-Up Santorini nel browser: in cima alla pagina la cartolina che si apre.
// La pagina resta scorrevole: la cartolina è la prima "sezione" (da computer, il lato sinistro).
import { boot } from './lib/boot.js';
import { mountPopup } from './effects/popup.js';

boot({ mountOpening: mountPopup });
