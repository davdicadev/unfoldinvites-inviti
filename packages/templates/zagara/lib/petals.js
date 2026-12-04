// Pioggia di petali di zagara (8–16 petali, ≈2–4 s): solo transform e opacity, poi si tolgono.
// Chi chiama controlla il movimento ridotto.
import { PETAL } from './ornaments.js';

export function petals(host, n = 10) {
  if (!host || typeof host.animate !== 'function') return;
  const w = host.clientWidth || 320;
  const h = Math.max(host.clientHeight, 260);
  for (let i = 0; i < n; i += 1) {
    const p = document.createElement('span');
    p.className = 'petal';
    p.innerHTML = PETAL;
    const x = Math.random() * w;
    const size = 12 + Math.random() * 10;
    p.style.left = `${x}px`;
    p.style.width = `${size}px`;
    p.style.height = `${size}px`;
    host.append(p);
    const drift = (Math.random() - 0.5) * 120;
    const spin = (Math.random() - 0.5) * 540;
    const a = p.animate([
      { transform: 'translate(0,-30px) rotate(0deg)', opacity: 0 },
      { opacity: 1, offset: 0.12 },
      { opacity: 1, offset: 0.75 },
      { transform: `translate(${drift}px, ${h}px) rotate(${spin}deg)`, opacity: 0 },
    ], { duration: 2600 + Math.random() * 1800, delay: Math.random() * 600, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'both' });
    a.onfinish = () => p.remove();
    a.oncancel = () => p.remove();
  }
}
