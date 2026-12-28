// Comportamenti della landing: menu mobile, filtri delle collezioni, carosello,
// tab delle funzioni, barra fissa in basso e invio del form.

import { track, trackDemoClicks } from './track';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduceMotion = () => motionQuery.matches;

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
        a.dataset.demoP = p;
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
  const list = $('[role="tablist"]');
  const panel = $('#tab-panel');
  const title = $('[data-tab-title]');
  const text = $('[data-tab-text]');
  const section = $('#funzioni');
  if (!tabs.length || !list || !panel || !title || !text || !section) return;
  const shots = $$('[data-tab-shot]');
  let current = 0;
  let swapTimer = 0;

  const select = (i: number, focus = false) => {
    if (focus) tabs[i].focus();
    if (i === current) return;
    current = i;
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    const tab = tabs[i];
    const id = tab.id.replace('tab-', '');
    // Dissolvenza incrociata di screenshot e testo (300 ms).
    shots.forEach((s) => s.classList.toggle('is-active', s.getAttribute('data-tab-shot') === id));
    window.clearTimeout(swapTimer);
    if (reduceMotion()) {
      title.textContent = tab.dataset.label ?? '';
      text.textContent = tab.dataset.text ?? '';
    } else {
      panel.classList.add('is-switching');
      swapTimer = window.setTimeout(() => {
        title.textContent = tab.dataset.label ?? '';
        text.textContent = tab.dataset.text ?? '';
        panel.classList.remove('is-switching');
      }, 150);
    }
    panel.setAttribute('aria-labelledby', tab.id);
    // Su mobile i tab scorrono in orizzontale: centra quello scelto senza muovere la pagina.
    if (list.scrollWidth > list.clientWidth) {
      const left = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
      list.scrollTo({ left, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
  };

  // Rotazione automatica ogni 4 s, solo con la sezione sullo schermo,
  // in pausa con il focus dentro, e ferma per sempre quando l'utente tocca un tab.
  let auto = true;
  let inView = false;
  let paused = false;
  let timer = 0;
  const schedule = () => {
    window.clearInterval(timer);
    if (auto && inView && !paused && !reduceMotion()) {
      timer = window.setInterval(() => select((current + 1) % tabs.length), 4000);
    }
  };
  const stopAuto = () => { auto = false; window.clearInterval(timer); };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => { stopAuto(); select(i); });
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) { e.preventDefault(); stopAuto(); select(next, true); }
    });
  });
  list.addEventListener('touchstart', stopAuto, { passive: true });
  // Pausa mentre si naviga con la tastiera dentro la sezione.
  section.addEventListener('focusin', () => { paused = true; schedule(); });
  section.addEventListener('focusout', () => { paused = false; schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; schedule(); }, { rootMargin: '-30% 0px -30% 0px' }).observe(section);
  }
  motionQuery.addEventListener('change', schedule);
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

/* ---------- Referral: ?ref= letto solo dall'indirizzo (nessun cookie) ---------- */
function readRef(): string {
  const ref = new URLSearchParams(location.search).get('ref') ?? '';
  return /^[a-z0-9]{4,20}$/i.test(ref) ? ref.toLowerCase() : '';
}
// Il cambio lingua porta con sé il codice dell'amico, così non si perde.
function keepRef() {
  const ref = readRef();
  if (!ref) return;
  document.querySelectorAll<HTMLAnchorElement>('.lang a, a.lang-m').forEach((a) => {
    const u = new URL(a.href, location.href);
    u.searchParams.set('ref', ref);
    a.href = u.pathname + u.search + u.hash;
  });
}

/* ---------- Lingua scelta con IT · EN: cookie tecnico di 1 anno, lo stesso della piattaforma ---------- */
function rememberLang() {
  document.querySelectorAll<HTMLAnchorElement>('.lang a, a.lang-m').forEach((a) => {
    a.addEventListener('click', () => {
      const lang = a.lang || a.hreflang;
      if (lang !== 'it' && lang !== 'en') return;
      const secure = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `NEXT_LOCALE=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    });
  });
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
  const api = (d.api ?? '').replace(/\/$/, '');
  const turnstile = api && d.sitekey ? initTurnstile(form, d.sitekey) : null;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.hidden = true;
    if (!validate()) return;
    if (!api) { showStatus(d.errNotOpen!); return; }

    submit.disabled = true;
    submit.textContent = d.verifying!;
    const restore = () => { submit.disabled = false; submit.textContent = submitLabel; };
    try {
      const token = turnstile ? await turnstile.token() : '';
      if (turnstile && !token) { showStatus(d.errTurnstile!); restore(); return; }
      submit.textContent = d.sending!;
      const fd = new FormData(form);
      const res = await fetch(`${api}/api/waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: String(fd.get('nome') ?? '').trim(),
          email: String(fd.get('email') ?? '').trim(),
          mese: String(fd.get('mese') ?? ''),
          anno: String(fd.get('anno') ?? ''),
          ref: readRef(),
          lingua: document.documentElement.lang || 'it',
          turnstile: token,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { status?: string; code?: string; error?: string };
      if (res.ok && data.status === 'ok') {
        const q = new URLSearchParams({ n: nome.value.trim() });
        if (data.code) q.set('code', data.code);
        location.href = `${d.thanks}?${q}`;
        return;
      }
      // Ogni token Turnstile vale una volta sola: ne serve uno nuovo per riprovare.
      turnstile?.reset();
      restore();
      if (res.ok && data.status === 'exists') return showStatus(d.exists!);
      if (data.error === 'nome') { setError(nome, 'nome-err', d.errName!); nome.focus(); return; }
      if (data.error === 'email') { setError(email, 'email-err', d.errEmail!); email.focus(); return; }
      if (data.error === 'email_disposable') { setError(email, 'email-err', d.errDisposable!); email.focus(); return; }
      if (data.error === 'turnstile') return showStatus(d.errTurnstile!);
      if (res.status === 429) return showStatus(d.errRate!);
      showStatus(d.errGeneric!);
    } catch {
      turnstile?.reset();
      showStatus(d.errGeneric!);
      restore();
    }
  });
}

/* ---------- Cloudflare Turnstile (controllo anti-robot) ----------
   Lo script si carica solo quando il form si avvicina o riceve il focus.
   In modalità "interaction-only" il riquadro compare solo se serve una verifica. */
interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id?: string): void;
}
const ts = () => (window as Window & { turnstile?: TurnstileApi }).turnstile;

function initTurnstile(form: HTMLFormElement, sitekey: string) {
  const box = $<HTMLElement>('[data-turnstile]', form)!;
  let token = '';
  let failed = false;
  let widget: string | null = null;
  let waiters: ((t: string) => void)[] = [];
  let loading: Promise<void> | null = null;

  const settle = (t: string) => { token = t; failed = !t; waiters.forEach((w) => w(t)); waiters = []; };
  const load = () => {
    if (loading) return loading;
    loading = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = () => {
        const api = ts();
        if (!api) return reject(new Error('turnstile'));
        widget = api.render(box, {
          sitekey,
          action: 'waitlist',
          appearance: 'interaction-only',
          language: document.documentElement.lang || 'it',
          size: box.clientWidth >= 300 || form.clientWidth >= 340 ? 'flexible' : 'compact',
          callback: (t: string) => settle(t),
          'expired-callback': () => { token = ''; },
          'error-callback': (code: string) => { console.warn('Turnstile: errore', code); settle(''); return true; },
        });
        resolve();
      };
      s.onerror = () => { loading = null; settle(''); reject(new Error('turnstile')); };
      document.head.appendChild(s);
    });
    loading.catch(() => {});
    return loading;
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { io.disconnect(); load(); }
    }, { rootMargin: '400px 0px' });
    io.observe(form);
  }
  form.addEventListener('focusin', () => load(), { once: true });
  form.addEventListener('focusin', () => track('form_open'), { once: true });

  return {
    /** Il token, aspettando al massimo 15 secondi che la verifica finisca. */
    async token(): Promise<string> {
      if (token) return token;
      try { await load(); } catch { return ''; }
      if (token) return token;
      // Verifica già fallita: si riprova al prossimo invio, senza far aspettare.
      if (failed) { this.reset(); return ''; }
      return new Promise<string>((resolve) => {
        const timer = setTimeout(() => resolve(''), 15000);
        waiters.push((t) => { clearTimeout(timer); resolve(t); });
      });
    },
    reset() {
      token = '';
      failed = false;
      if (widget !== null) ts()?.reset(widget);
    },
  };
}

/* ---------- Comparsa allo scorrere (una volta sola) ---------- */
function initReveal() {
  if (!('IntersectionObserver' in window)) return;
  // [selettore, in sequenza a 100 ms]
  const groups: [string, boolean][] = [
    ['.section-head', false], ['.collections .chips', false], ['.card', true], ['.dots', false],
    ['.step', true], ['.chips--tabs', false], ['.tabpanel', false], ['.features__phone', false],
    ['.craft .slot--photo', false], ['.craft__copy', false],
    ['.signup__copy > *', true], ['.form', false],
    ['.faq__head', false], ['.faq__item', true], ['.footer__cols', false],
  ];
  const vh = window.innerHeight;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      el.classList.add('rv-in');
      io.unobserve(el);
      // A comparsa finita si tolgono le classi, così hover e altre transizioni restano pulite.
      const delay = parseFloat(el.style.getPropertyValue('--rv-delay')) || 0;
      window.setTimeout(() => { el.classList.remove('rv', 'rv-in'); el.style.removeProperty('--rv-delay'); }, 750 + delay);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  groups.forEach(([sel, stagger]) => {
    $$(sel).forEach((el, i) => {
      // Solo ciò che è sotto la piega: quello già visibile non viene mai nascosto.
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add('rv');
      if (stagger) el.style.setProperty('--rv-delay', `${(i % 4) * 100}ms`);
      io.observe(el);
    });
  });
}

/* ---------- Numeri che contano da 0 (800 ms) ---------- */
function initCountUp() {
  const els = $$('[data-count-up]');
  if (!els.length || !('IntersectionObserver' in window) || reduceMotion()) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      const m = (el.textContent ?? '').match(/^(\d+)(.*)$/);
      if (!m || !Number(m[1])) return;
      const target = Number(m[1]);
      const suffix = m[2];
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / 800);
        el.textContent = `${Math.round(target * (1 - Math.pow(1 - p, 3)))}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = `0${suffix}`;
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

/* ---------- Un link, tre emozioni: messaggio → busta → "Ci sarò" ---------- */
function initSequence() {
  const section = $('[data-seq]');
  if (!section) return;
  const video = $<HTMLVideoElement>('[data-seq-video]', section);
  const yes = $('[data-seq-yes]', section);
  const playVideo = () => {
    if (!video || reduceMotion()) return;
    video.preload = 'auto';
    video.play().catch(() => {});
  };
  if (!('IntersectionObserver' in window)) { playVideo(); return; }

  const reduce = reduceMotion();
  if (!reduce) section.classList.add('seq-ready');
  let started = false;
  new IntersectionObserver(([e]) => {
    // Il video gira solo con la sezione sullo schermo.
    if (video && !e.isIntersecting) video.pause();
    if (!e.isIntersecting) return;
    if (started) { playVideo(); return; }
    started = true;
    if (reduce) { playVideo(); return; }
    section.classList.add('seq-play');
    window.setTimeout(playVideo, 1100);
    window.setTimeout(() => yes?.classList.add('is-on'), 1100 + 3800);
  }, { rootMargin: '-25% 0px -25% 0px' }).observe(section);
}

/* ---------- Card collezioni: anteprima della pagina intera al passaggio del mouse ---------- */
function initCardPreview() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  $$<HTMLElement>('.card[data-long]').forEach((card) => {
    const slot = $('.phone--card .slot', card);
    if (!slot) return;
    let img: HTMLImageElement | null = null;
    const measure = () => {
      if (!img || !img.naturalWidth) return;
      const h = (slot.clientWidth / img.naturalWidth) * img.naturalHeight;
      card.style.setProperty('--dist', `${-(h - slot.clientHeight)}px`);
    };
    card.addEventListener('mouseenter', () => {
      if (reduceMotion()) return;
      if (!img) {
        // Caricata solo al primo passaggio, per non pesare su chi non la vede.
        img = new Image();
        img.className = 'long';
        img.alt = '';
        img.decoding = 'async';
        img.addEventListener('load', () => { measure(); img!.classList.add('is-loaded'); });
        img.src = card.dataset.long!;
        slot.appendChild(img);
      } else measure();
      card.classList.add('is-previewing');
    });
    card.addEventListener('mouseleave', () => card.classList.remove('is-previewing'));
  });
}

/* ---------- Barra dei posti: si riempie quando entra nello schermo ---------- */
/* ---------- "Già N coppie in lista" (solo da countThreshold in su) ---------- */
function initCount() {
  const item = $('[data-count-item]');
  const api = (item?.dataset.api ?? '').replace(/\/$/, '');
  if (!item || !api) return;
  const threshold = Number(item.dataset.threshold) || 50;
  fetch(`${api}/api/count`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d: { count?: number | null }) => {
      if (typeof d.count !== 'number' || d.count < threshold) return;
      const text = $('[data-count-text]', item)!;
      text.textContent = (text.dataset.template ?? '').replace('{n}', d.count.toLocaleString(document.documentElement.lang || 'it'));
      item.hidden = false;
    })
    .catch(() => {});
}

function initSeats() {
  const seats = $('.seats');
  if (!seats || !('IntersectionObserver' in window) || reduceMotion()) return;
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { seats.classList.add('is-filled'); io.disconnect(); }
  }, { threshold: 0.5 });
  io.observe(seats);
}

keepRef();
rememberLang();
initMenu();
initProductFilter();
initCarousel();
initTabs();
initStickyBar();
initForm();
initReveal();
initCountUp();
initSequence();
initCardPreview();
initSeats();
initCount();
trackDemoClicks();
