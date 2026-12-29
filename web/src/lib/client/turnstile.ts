/**
 * Controllo anti-robot di Cloudflare prima di chiedere il codice di accesso. Di solito non si vede;
 * se serve un gesto, compare in `box`. Ogni prova vale una volta sola: se ne chiede una per invio.
 */
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
const SCRIPT = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`;
const TIMEOUT_MS = 60_000;

type Api = { render: (el: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
const api = () => (window as unknown as { turnstile?: Api }).turnstile;

let loading: Promise<Api> | null = null;
function load(): Promise<Api> {
  loading ??= new Promise<Api>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => {
      const ready = api();
      if (ready) resolve(ready);
      else reject(new Error("turnstile"));
    };
    s.onerror = () => reject(new Error("turnstile"));
    document.head.append(s);
  }).catch((e) => {
    loading = null; // al prossimo tentativo si riprova
    throw e;
  });
  return loading;
}

export async function turnstileToken(box: HTMLElement, sitekey: string, language: string): Promise<string> {
  const turnstile = await load();
  const el = document.createElement("div");
  box.replaceChildren(el);
  let id: string | undefined;
  let timer: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = window.setTimeout(() => reject(new Error("turnstile")), TIMEOUT_MS);
      id = turnstile.render(el, { sitekey, language, action: "otp", appearance: "interaction-only", callback: resolve, "error-callback": () => reject(new Error("turnstile")) });
    });
  } finally {
    window.clearTimeout(timer);
    if (id) turnstile.remove(id);
    box.replaceChildren();
  }
}
