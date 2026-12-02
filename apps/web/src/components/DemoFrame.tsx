"use client";

import { useEffect, useState } from "react";

/**
 * Demo di un template in un iframe, caricata dopo la pagina: su un telefono lento la demo
 * (font, immagini e script dell'invito) non toglie rete e processore al resto della pagina.
 */
export function DemoFrame({ src, title, className, hidden = false }: { src: string; title: string; className?: string; hidden?: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const go = () => {
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(() => setReady(true), { timeout: 1500 });
      else setTimeout(() => setReady(true), 300);
    };
    if (document.readyState === "complete") go();
    else {
      window.addEventListener("load", go, { once: true });
      return () => window.removeEventListener("load", go);
    }
  }, []);
  return (
    <iframe
      className={className}
      title={title}
      src={ready ? src : undefined}
      loading="lazy"
      {...(hidden ? { tabIndex: -1, "aria-hidden": true } : {})}
    />
  );
}
