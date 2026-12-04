// Save the Date 3D Pop-Up Zagara nel browser: in cima alla pagina il biglietto che si apre.
// La pagina resta scorrevole (niente sigillo): il biglietto è la prima "sezione".
import { boot } from './lib/boot.js';
import { renderSectionsStd } from './render.js';
import { mountPopup } from './effects/popup.js';

boot({ renderSections: renderSectionsStd, mountOpening: mountPopup, sealed: false });
