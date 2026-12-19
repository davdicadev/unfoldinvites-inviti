// Save the Date 3D Pop-Up nel browser: si apre come un biglietto che si alza dalla pagina.
import { boot } from './lib/boot.js';
import { mountPopup } from './effects/popup.js';

boot({ mountOpening: mountPopup });
