// Ogni pagina degli sposi a cinque larghezze: niente sbordi, e da computer la composizione da computer.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { BASE, chromium, newPage, sql } from "./helpers.mjs";
import { publishInvite, serveInvites } from "./inviti.mjs";

let browser, invites, state, id, std;

before(async () => {
  browser = await chromium.launch();
  invites = await serveInvites(54391);
  const { page, context } = await newPage(browser);
  ({ id } = await publishInvite(page, "Madreperla", /^(3|Tre)/));
  sql(`insert into guests (invitation_id, household_name, people_count, invited_days, table_label) values ('${id}', 'Famiglia Montecuccoli degli Erri di Sant''Agata', 4, '{0,1,2}', 'Tavolo 1'), ('${id}', 'Zia Carla', 1, '{1}', null)`);
  await page.goto(`${BASE}/app/inviti`);
  std = sql(`select id from invitations where parent_invitation_id = '${id}' and product = 'save_the_date'`);
  state = await context.storageState();
  await context.close();
});
after(async () => {
  await browser?.close();
  invites?.close();
});

const PAGES = () => ({
  home: "/app",
  inviti: "/app/inviti",
  aiuto: "/app/aiuto",
  inizia: "/app/inizia",
  ospiti: `/app/inviti/${id}/ospiti`,
  busta: `/app/inviti/${id}/busta`,
  scarica: `/app/inviti/${id}/scarica`,
  parere: `/app/inviti/${id}/parere`,
  privacy: `/app/inviti/${id}/privacy`,
  anteprima: `/app/inviti/${id}/anteprima`,
  pubblica: `/app/inviti/${std}/pubblica`,
  pubblicato: `/app/inviti/${id}/pubblicato`,
  giorni: `/app/inviti/${id}/modifica/giorni`,
  sezioni: `/app/inviti/${id}/modifica/sezioni`,
  musica: `/app/inviti/${id}/modifica/musica`,
  lingue: `/app/inviti/${id}/modifica/lingue`,
  link: `/app/inviti/${id}/modifica/link`,
  informativa: "/app/informativa",
  nonTrovata: "/app/non-esiste",
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`area sposi a ${width}px`, async () => {
    const wide = [];
    const visit = async (pages, storageState) => {
      const context = await browser.newContext({ viewport: { width, height: 900 }, locale: "it-IT", storageState });
      const page = await context.newPage();
      for (const [name, url] of Object.entries(pages)) {
        await page.goto(BASE + url);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (over > 0) wide.push(`${name}: ${over}px di troppo`);
        if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, `r-${name}-${width}.png`), fullPage: true });
      }
      return { page, context };
    };
    const { page, context } = await visit(PAGES(), state);
    await (await visit({ accesso: "/app/accesso", adminAccesso: "/admin/accesso" }, undefined)).context.close();
    assert.deepEqual(wide, []);

    // La barra: in basso da telefono, in alto da computer, dove accanto c'è anche l'invito vero.
    await page.goto(`${BASE}/app`);
    const bar = await page.getByRole("navigation", { name: "Area sposi" }).boundingBox();
    const desktop = width >= 960;
    assert.equal(bar.y === 0, desktop);
    assert.equal(await page.locator('iframe[src^="/frame/invito/"]').count(), desktop ? 1 : 0, "da telefono l'invito non si carica");
    await context.close();
  });
}
