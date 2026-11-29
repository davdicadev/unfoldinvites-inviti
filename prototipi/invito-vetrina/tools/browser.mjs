// Avvio di Chromium condiviso da test e strumenti.
// Se il browser della build di Playwright installata non c'è, usa quello
// già presente nell'ambiente (PW_CHROMIUM o /opt/pw-browsers/chromium).
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

export async function launch() {
  try {
    return await chromium.launch();
  } catch (err) {
    const executablePath = process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium';
    return chromium.launch({ executablePath, args: ['--no-sandbox'] }).catch(() => { throw err; });
  }
}
