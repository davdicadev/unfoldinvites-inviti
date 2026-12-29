"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import styles from "./PhoneFrame.module.css";

/** Larghezza del telefono per cui è disegnato l'invito: dentro la cornice si rimpicciolisce. */
const PHONE_WIDTH = 390;

type Props = { src: string; title: string; lang?: string; className?: string };

/** L'invito vero dentro la cornice di un telefono. L'altezza la dà chi lo usa. */
export function PhoneFrame({ src, title, lang, className }: Props) {
  const screen = useRef<HTMLDivElement>(null);

  // Si disegna a 390 px e si rimpicciolisce per stare nella cornice (CSSOM: niente style="").
  useEffect(() => {
    const box = screen.current;
    if (!box) return;
    const fit = () => {
      const scale = box.clientWidth / PHONE_WIDTH;
      box.style.setProperty("--scale", String(scale));
      box.style.setProperty("--frame-height", `${box.clientHeight / scale}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={cn(styles.phone, className)}>
      <div ref={screen} className={styles.screen}>
        <iframe key={src} className={styles.frame} src={src} title={title} lang={lang} />
      </div>
    </div>
  );
}
