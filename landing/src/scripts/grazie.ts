// Pagina /grazie: nome, link personale, copia, WhatsApp e amici confermati.
import { track } from './track';

const root = document.querySelector<HTMLElement>('[data-thanks]');
if (root) {
  const q = new URLSearchParams(location.search);
  const name = (q.get('n') ?? '').trim().slice(0, 40);
  const code = (q.get('code') ?? '').trim().toLowerCase();

  // Arrivo dal link dell'email di conferma (Brevo, double opt-in).
  if (q.get('confermato') === '1') {
    root.querySelector('.thanks__title')!.textContent = root.dataset.confirmedTitle ?? '';
    root.querySelector('.thanks__text')!.textContent = root.dataset.confirmedText ?? '';
  } else if (name) {
    root.querySelector('[data-name]')!.textContent = name;
    root.querySelector<HTMLElement>('[data-name-wrap]')!.hidden = false;
  }

  if (/^[a-z0-9]{4,20}$/.test(code)) {
    const base = (root.dataset.publicUrl ?? '').replace(/\/$/, '');
    const link = `${base}/?ref=${code}`;
    const input = root.querySelector<HTMLInputElement>('#reflink')!;
    input.value = link.replace(/^https?:\/\//, '');
    root.querySelector<HTMLElement>('[data-share]')!.hidden = false;
    root.querySelector<HTMLElement>('[data-nocode]')!.hidden = true;

    const msg = (root.dataset.wa ?? '').replace('{link}', link);
    const wa = root.querySelector<HTMLAnchorElement>('[data-wa-link]')!;
    wa.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    wa.addEventListener('click', () => track('share_whatsapp'));

    const copied = root.querySelector<HTMLElement>('.share__copied')!;
    root.querySelector('[data-copy]')!.addEventListener('click', async () => {
      track('share_copy');
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        input.select();
        document.execCommand('copy');
      }
      copied.textContent = root.dataset.copied ?? '';
      setTimeout(() => (copied.textContent = ''), 2500);
    });

    // Amici confermati (fase 4: endpoint del Worker).
    const api = root.dataset.api;
    if (api) {
      fetch(`${api.replace(/\/$/, '')}/api/referrals?code=${encodeURIComponent(code)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d: { count?: number }) => {
          if (typeof d.count === 'number') {
            root.querySelector('[data-friends-n]')!.textContent = String(d.count);
            root.querySelector<HTMLElement>('[data-friends]')!.hidden = false;
          }
        })
        .catch(() => {});
    }
  }
}
