"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import type { InvitationContent } from "@unfold/templates";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useEditor } from "./EditorContext";
import styles from "./Steps.module.css";

export type LibraryTrack = { id: string; title: string; mood: string | null; duration: number | null; isBasic: boolean; filePath: string; url: string };
type Music = { trackId?: string; src?: string; title?: string } | null | undefined;

const NONE = "none";
const TEMPLATE = "template";
const clock = (s: number | null) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "");

/** Passo 4 (D4-Editor): un brano dalla libreria Unfold, ascoltabile prima di sceglierlo. */
export function StepMusic({ tracks }: { tracks: LibraryTrack[] }) {
  const t = useTranslations("editor.music");
  const tStart = useTranslations("start");
  const { content, update, requireComplete, assetBase } = useEditor();
  const essential = content.tier === "essential";
  const music = content.music as Music;
  const fromLibrary = !!music?.trackId && tracks.some((x) => x.id === music.trackId);
  const templateTrack = music && !fromLibrary && music.src?.startsWith("assets/") ? music : null;
  const selected = !music ? NONE : fromLibrary ? music.trackId! : templateTrack ? TEMPLATE : NONE;

  // Ascolto: un solo lettore per tutta la pagina.
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const listen = (key: string, url: string) => {
    const el = audio.current;
    if (!el) return;
    if (playing === key) {
      el.pause();
      setPlaying(null);
      return;
    }
    el.src = url;
    el.currentTime = 0;
    void el.play().then(
      () => setPlaying(key),
      () => setPlaying(null),
    );
  };
  useEffect(() => () => audio.current?.pause(), []);

  const choose = (key: string) => {
    if (key === selected) return;
    if (key === NONE) return update((c) => ({ ...c, music: null }) as InvitationContent);
    if (key === TEMPLATE) return;
    const track = tracks.find((x) => x.id === key);
    if (!track) return;
    const apply = (c: InvitationContent) => ({ ...c, music: { trackId: track.id, src: `library://${track.filePath}`, title: track.title } }) as InvitationContent;
    if (essential && !track.isBasic) requireComplete({ kind: "music" }, apply);
    else update(apply);
  };

  type Option = { key: string; title: string; meta: string; url?: string; locked?: boolean; basic?: boolean };
  const options: Option[] = [
    ...(templateTrack ? [{ key: TEMPLATE, title: t("templateTrack"), meta: t("templateHint"), url: `${assetBase}${templateTrack.src}` }] : []),
    ...tracks.map((x) => ({
      key: x.id,
      title: x.title,
      meta: [x.mood ? x.mood.charAt(0).toLocaleUpperCase() + x.mood.slice(1) : "", clock(x.duration)].filter(Boolean).join(" · "),
      url: x.url,
      locked: essential && !x.isBasic,
      basic: x.isBasic,
    })),
    { key: NONE, title: t("none"), meta: t("noneHint") },
  ];

  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + options.length) % options.length;
    radios.current[next]?.focus();
    choose(options[next].key);
  };

  return (
    <div className={styles.stack}>
      <p className={styles.privacy}>
        <Icon name="music" size={18} /> {t("note")}
      </p>
      <section className={styles.card} aria-labelledby="musica-titolo">
        <div className={styles.cardHead}>
          <h2 id="musica-titolo" className={styles.cardTitle}>
            {t("library")}
          </h2>
        </div>
        {essential && <p className={styles.hint}>{t("essentialHint")}</p>}
        {tracks.length === 0 && <p className={styles.empty}>{t("empty")}</p>}
        <div role="radiogroup" aria-labelledby="musica-titolo" className={styles.tracks}>
          {options.map((o, i) => {
            const checked = o.key === selected;
            return (
              <div key={o.key} className={cn(styles.track, checked && styles.trackOn)}>
                <button
                  ref={(el) => {
                    radios.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  tabIndex={checked || (!options.some((x) => x.key === selected) && i === 0) ? 0 : -1}
                  className={styles.trackMain}
                  onClick={() => choose(o.key)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  <span className={styles.radioDot} aria-hidden="true" />
                  <span className={styles.trackText}>
                    <span className={styles.trackTitle}>
                      {o.title}
                      {o.locked && <span className={styles.badgeSmall}>{tStart("completeBadge")}</span>}
                      {essential && o.basic && <span className={cn(styles.badgeSmall, styles.badgeBasic)}>{t("basic")}</span>}
                    </span>
                    <span className={styles.trackMeta}>{o.meta}</span>
                  </span>
                </button>
                {o.url && (
                  <button type="button" className={styles.playButton} aria-pressed={playing === o.key} aria-label={playing === o.key ? t("pause", { title: o.title }) : t("listen", { title: o.title })} onClick={() => listen(o.key, o.url!)}>
                    <Icon name={playing === o.key ? "pause" : "play"} size={18} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
      <audio ref={audio} preload="none" onEnded={() => setPlaying(null)} onPause={() => setPlaying((p) => (audio.current?.ended ? null : p))} />
    </div>
  );
}
