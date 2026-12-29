// Assistente di "Aiuto" con un finto servizio Claude (vedi writing.test.mjs) e accesso con Turnstile.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { BASE, chromium, newPage, signIn, sql } from "./helpers.mjs";

let browser, fake, fail = false;
const calls = [];
before(async () => {
  browser = await chromium.launch();
  fake = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const json = JSON.parse(body || "{}");
      calls.push(json);
      if (fail) return res.writeHead(400, { "content-type": "application/json" }).end('{"type":"error","error":{"type":"invalid_request_error","message":"no"}}');
      const q = JSON.parse(json.messages[0].content).question;
      const text = JSON.stringify(/prezzo/i.test(q) ? { answer: "Questo ve lo diciamo noi via email.", email: true } : { answer: "Dalla pagina dell'invito pubblicato, con il pulsante WhatsApp.", email: false });
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id: "msg", type: "message", role: "assistant", model: json.model, content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
    });
  });
  await new Promise((r) => fake.listen(54399, "127.0.0.1", r));
});
after(async () => {
  await browser?.close();
  fake.closeAllConnections();
  await new Promise((r) => fake.close(r));
});

test("l'assistente risponde, ricorda gli scambi e passa all'email", async () => {
  const { page, problems, context } = await newPage(browser);
  const email = `aiuto-${Date.now()}@unfold.test`;
  await signIn(page, email, "/app/aiuto");
  await page.getByRole("button", { name: "Come mandiamo l'invito su WhatsApp?" }).click();
  await page.getByText("con il pulsante WhatsApp.").waitFor();
  assert.equal(await page.getByRole("link", { name: "Scriveteci un'email" }).count(), 0);

  await page.getByLabel("La vostra domanda").fill("Che prezzo ha?");
  await page.keyboard.press("Enter");
  await page.getByText("Questo ve lo diciamo noi via email.").waitFor();
  assert.match(await page.getByRole("link", { name: "Scriveteci un'email" }).getAttribute("href"), /^mailto:ciao@unfoldinvites\.com\?.*body=Che%20prezzo/);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/aiuto.png`, fullPage: true });
  const sent = JSON.parse(calls[1].messages[0].content);
  assert.equal(sent.history.length, 1);
  assert.equal(sent.lang, "it");
  assert.ok(!JSON.stringify(calls).includes(email), "l'email degli sposi non parte");

  fail = true;
  await page.getByLabel("La vostra domanda").fill("E poi?");
  await page.getByRole("button", { name: "Chiedi" }).click();
  await page.getByText("L'assistente non risponde in questo momento.").waitFor();
  fail = false;

  // Tetto al giorno: oltre, nessuna richiesta parte
  sql(`update private.ai_attempts set attempts = 60 where user_id = (select id from auth.users where email = '${email}')`);
  const before = calls.length;
  await page.getByLabel("La vostra domanda").fill("Ancora?");
  await page.getByRole("button", { name: "Chiedi" }).click();
  await page.locator("text=L'assistente non risponde in questo momento.").nth(1).waitFor();
  assert.equal(calls.length, before);
  if (process.env.SHOT) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: `${process.env.SHOT}/aiuto-desktop.png`, fullPage: true });
  }
  assert.deepEqual(problems, []);
  await context.close();
});

// Serve l'app avviata con OTP_TURNSTILE_SITEKEY: E2E_TURNSTILE=1 E2E_BASE=http://localhost:3001
test("accesso con Turnstile: il codice parte con la prova anti-robot", { skip: !process.env.E2E_TURNSTILE }, async () => {
  const { page, problems, context } = await newPage(browser);
  const stub = (body) => page.route("https://challenges.cloudflare.com/**", (r) => (body ? r.fulfill({ contentType: "text/javascript", body }) : r.abort()));
  await stub(null);
  await page.goto(`${BASE}/app/accesso`);
  await page.getByLabel("La vostra email").fill("robot@unfold.test");
  await page.getByRole("button", { name: "Ricevi il codice" }).click();
  await page.getByText("Il controllo anti-robot non è riuscito.").waitFor();

  await page.unroute("https://challenges.cloudflare.com/**");
  await stub("let n=0;window.turnstile={render:(el,o)=>{el.textContent='x';setTimeout(()=>o.callback('prova-'+o.sitekey+'-'+(++n)),50);return 'w'},remove(){}}");
  const [req] = await Promise.all([page.waitForRequest(/\/auth\/v1\/otp/), page.getByRole("button", { name: "Ricevi il codice" }).click()]);
  assert.equal(req.postDataJSON().gotrue_meta_security.captcha_token, "prova-chiave-1");
  await page.getByRole("heading", { name: "Controllate la posta" }).waitFor();
  assert.deepEqual(problems, []);
  await context.close();
});
