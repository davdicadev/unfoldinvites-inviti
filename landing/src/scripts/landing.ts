// Comportamenti della landing: menu mobile, filtri delle collezioni, carosello,
// tab delle funzioni, barra fissa in basso e invio del form.

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));

/* ---------- Menu a tutto schermo (mobile) ---------- */
function initMenu() {
  const menu = $('#menu-m');
  const openBtn = $<HTMLButtonElement>('[data-menu-open]');
  const closeBtn = $<HTMLButtonElement>('[data-menu-close]');
  if (!menu || !openBtn || !closeBtn) return;

  const open = () => {
    menu.hidden = false;
    document.body.classList.add('menu-open');
    openBtn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
  };
  const close = (returnFocus = true) => {
    menu.hidden = true;
    document.body.classList.remove('menu-open');
    openBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) openBtn.focus();
  };
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  $$('[data-menu-link]', menu).forEach((a) => a.addEventListener('click', () => close(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) close();
  });
  // Tiene il focus dentro il menu aperto.
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = $$<HTMLElement>('a, button', menu);
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', (e) => { if (e.matches && !menu.hidden) close(false); });
}

/* ---------- Filtro per prodotto (Inviti / Save the Date / 3D) ---------- */
function initProductFilter() {
  const chips = $$<HTMLButtonElement>('[data-product]');
  const links = $$<HTMLAnchorElement>('[data-primary]');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const p = chip.dataset.product!;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      links.forEach((a) => {
        const href = a.getAttribute(`data-href-${p}`);
        const label = a.getAttribute(`data-label-${p}`);
        if (href) a.href = href;
        if (label) a.textContent = label;
      });
    });
  });
}

/* ---------- Carosello collezioni: pallini di posizione ---------- */
function initCarousel() {
  const track = $('[data-carousel]');
  const dots = $$('[data-dots] .dot');
  if (!track || !dots.length) return;
  const cards = $$('.card', track);
  let raf = 0;
  const update = () => {
    raf = 0;
    const left = track.scrollLeft;
    let idx = 0;
    let best = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.offsetLeft - track.offsetLeft - left - parseFloat(getComputedStyle(track).paddingLeft || '0'));
      if (d < best) { best = d; idx = i; }
    });
    // In fondo al carosello si attiva l'ultimo pallino.
    if (left + track.clientWidth >= track.scrollWidth - 4) idx = cards.length - 1;
    dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
  };
  track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
}

/* ---------- Tab "Tutto incluso" ---------- */
function initTabs() {
  const tabs = $$<HTMLButtonElement>('[role="tab"][data-tab]');
  const panel = $('#tab-panel');
  const title = $('[data-tab-title]');
  const text = $('[data-tab-text]');
  if (!tabs.length || !panel || !title || !text) return;

  const select = (i: number, focus = false) => {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    const tab = tabs[i];
    title.textContent = tab.dataset.label ?? '';
    text.textContent = tab.dataset.text ?? '';
    panel.setAttribute('aria-labelledby', tab.id);
    if (focus) tab.focus();
    // Su mobile i tab scorrono in orizzontale: porta in vista quello scelto.
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) { e.preventDefault(); select(next, true); }
    });
  });
}

/* ---------- Barra fissa in basso (mobile) ---------- */
function initStickyBar() {
  const bar = $('[data-sticky]');
  const hero = $('#apertura');
  const form = $('[data-signup]');
  if (!bar || !hero || !form || !('IntersectionObserver' in window)) return;
  const link = $<HTMLAnchorElement>('a', bar)!;
  let heroVisible = true;
  let formVisible = false;
  const render = () => {
    const show = !heroVisible && !formVisible;
    bar.classList.toggle('is-visible', show);
    bar.setAttribute('aria-hidden', String(!show));
    link.tabIndex = show ? 0 : -1;
  };
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; render(); }).observe(hero);
  new IntersectionObserver(([e]) => { formVisible = e.isIntersecting; render(); }, { threshold: 0.1 }).observe(form);
}

/* ---------- Referral: ?ref= salvato per 30 giorni ---------- */
const REF_COOKIE = 'unfold_ref';
function saveRef() {
  const ref = new URLSearchParams(location.search).get('ref');
  if (ref && /^[a-z0-9]{4,20}$/i.test(ref)) {
    document.cookie = `${REF_COOKIE}=${encodeURIComponent(ref.toLowerCase())}; Max-Age=${60 * 60 * 24 * 30}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  }
}
function readRef(): string {
  const m = document.cookie.match(new RegExp(`(?:^|; )${REF_COOKIE}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : '';
}

/* ---------- Form di iscrizione ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function initForm() {
  const form = $<HTMLFormElement>('[data-signup]');
  if (!form) return;
  const d = form.dataset;
  const nome = $<HTMLInputElement>('#nome', form)!;
  const email = $<HTMLInputElement>('#email', form)!;
  const consent = $<HTMLInputElement>('input[name="consenso"]', form)!;
  const submit = $<HTMLButtonElement>('button[type="submit"]', form)!;
  const status = $('.form__status', form)!;
  const submitLabel = submit.textContent;

  const setError = (input: HTMLInputElement, errId: string, msg: string) => {
    const el = document.getElementById(errId)!;
    el.textContent = msg;
    el.hidden = !msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const validate = () => {
    const errs: [HTMLInputElement, string, string][] = [
      [nome, 'nome-err', nome.value.trim() ? '' : d.errName!],
      [email, 'email-err', EMAIL_RE.test(email.value.trim()) ? '' : d.errEmail!],
      [consent, 'consent-err', consent.checked ? '' : d.errConsent!],
    ];
    errs.forEach(([i, id, m]) => setError(i, id, m));
    const first = errs.find(([, , m]) => m);
    if (first) first[0].focus();
    return !first;
  };
  [nome, email].forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') validate(); }));
  consent.addEventListener('change', () => { if (consent.getAttribute('aria-invalid') === 'true') validate(); });

  const showStatus = (msg: string) => { status.textContent = msg; status.hidden = false; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.hidden = true;
    if (!validate()) return;

    const api = d.api;
    if (!api) { showStatus(d.errNotOpen!); return; }

    submit.disabled = true;
    submit.textContent = d.sending!;
    try {
      const fd = new FormData(form);
      const res = await fetch(`${api.replace(/\/$/, '')}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: String(fd.get('nome') ?? '').trim(),
          email: String(fd.get('email') ?? '').trim(),
          mese: String(fd.get('mese') ?? ''),
          anno: String(fd.get('anno') ?? ''),
          ref: readRef(),
          lingua: document.documentElement.lang || 'it',
          turnstile: String(fd.get('cf-turnstile-response') ?? ''),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { code?: string };
      const q = new URLSearchParams({ n: nome.value.trim() });
      if (data.code) q.set('code', data.code);
      location.href = `${d.thanks}?${q}`;
    } catch {
      showStatus(d.errGeneric!);
      submit.disabled = false;
      submit.textContent = submitLabel;
    }
  });
}

saveRef();
initMenu();
initProductFilter();
initCarousel();
initTabs();
initStickyBar();
initForm();
