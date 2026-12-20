"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { PUBLIC_HOST } from "@/lib/editor/slug";
import { useEditor } from "./EditorContext";
import styles from "./LivePreview.module.css";

/** Larghezza del telefono per cui è disegnato l'invito: dentro la cornice si rimpicciolisce. */
const PHONE_WIDTH = 390;
const LANG_NAMES: Record<string, string> = { it: "Italiano", en: "English" };

/** keepScroll: la nuova versione si apre alla stessa altezza della precedente (stessa lingua). */
type Frame = { key: number; src: string; lang: string; keepScroll?: boolean };

/**
 * Anteprima dal vivo dell'editor da computer (D4-Desktop-Editor).
 * Dopo ogni salvataggio l'invito si ricarica in un secondo iframe nascosto; quando è pronto
 * prende il posto del primo alla stessa altezza di scorrimento, così non lampeggia.
 */
export function LivePreview() {
  const t = useTranslations("editor.desktop");
  const { id, content, slug, savedVersion, previewFocus } = useEditor();
  const languages = content.languages.length ? content.languages : ["it"];
  const [choice, setChoice] = useState(languages[0]);
  const lang = languages.includes(choice) ? choice : languages[0];
  const src = `/frame/invito/${id}?open=1&lang=${lang}&v=${savedVersion}`;

  const [shown, setShown] = useState<Frame>({ key: 0, src, lang });
  const [loading, setLoading] = useState<Frame | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const frames = useRef(new Map<number, HTMLIFrameElement>());
  const focus = useRef(previewFocus);

  // Un salvataggio (o un'altra lingua) carica una nuova versione dietro quella visibile.
  const latest = loading ?? shown;
  if (latest.src !== src) {
    setLoading({ key: latest.key + 1, src, lang, keepScroll: shown.lang === lang });
  }

  // L'invito si disegna a 390 px e si rimpicciolisce per stare nella cornice (CSSOM: niente style="").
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

  const windowOf = (key: number) => {
    try {
      return frames.current.get(key)?.contentWindow ?? null;
    } catch {
      return null;
    }
  };

  const scrollTo = (win: Window | null, anchor: string | null, smooth: boolean) => {
    const el = anchor ? win?.document.getElementById(anchor) : null;
    if (!win || !el) return false;
    const top = el.getBoundingClientRect().top + win.scrollY - 12;
    win.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    return true;
  };

  // La sezione aperta nell'editor si porta in vista.
  useEffect(() => {
    if (focus.current === previewFocus) return;
    focus.current = previewFocus;
    scrollTo(windowOf(shown.key), previewFocus, true);
  }, [previewFocus, shown.key]);

  const onLoad = (frame: Frame) => {
    if (frame.key !== loading?.key) return;
    const next = windowOf(frame.key);
    const prev = windowOf(shown.key);
    // Stessa lingua: si resta dove si era. Altra lingua: si va alla sezione aperta, se c'è.
    if (next && prev && frame.keepScroll) next.scrollTo({ top: prev.scrollY, behavior: "instant" });
    else scrollTo(next, focus.current, false);
    setShown(frame);
    setLoading(null);
  };

  const list = loading ? [shown, loading] : [shown];

  return (
    <aside className={styles.panel} aria-label={t("live")}>
      <div className={styles.rings} aria-hidden="true" />
      {languages.length > 1 && (
        <div role="group" aria-label={t("language")} className={styles.langs}>
          {languages.map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} className={cn(styles.lang, lang === l && styles.langOn)} onClick={() => setChoice(l)}>
              {LANG_NAMES[l] ?? l.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      <div className={styles.phone}>
        <div ref={screen} className={styles.screen}>
          {list.map((f) => (
            <iframe
              key={f.key}
              ref={(el) => {
                if (el) frames.current.set(f.key, el);
                else frames.current.delete(f.key);
              }}
              className={cn(styles.frame, f.key !== shown.key && styles.frameLoading)}
              src={f.src}
              title={t("frameTitle")}
              lang={lang}
              tabIndex={f.key === shown.key ? undefined : -1}
              aria-hidden={f.key === shown.key ? undefined : true}
              data-live-preview={f.key === shown.key ? "shown" : "loading"}
              onLoad={() => onLoad(f)}
            />
          ))}
        </div>
      </div>
      <p className={styles.caption}>
        {t("live")}
        {slug ? ` · ${PUBLIC_HOST}/${slug}` : ""}
      </p>
    </aside>
  );
}
