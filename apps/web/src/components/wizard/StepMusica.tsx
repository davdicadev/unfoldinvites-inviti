"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { tierAllowsClient } from "./tiers";
import { useWizard } from "./WizardContext";

export type Track = { id: string; title: string; mood: string; duration: number; minTier: "essential" | "complete"; url: string };
type Music = { trackId: string; src: string; title: string } | null;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function StepMusica({ tracks }: { tracks: Track[] }) {
  const t = useTranslations("wizard.music");
  const { content, update } = useWizard();
  const tier = content.tier ?? "complete";
  const music = (content.music as Music) ?? null;
  const [playing, setPlaying] = useState<string | null>(null);
  const [last, setLast] = useState<Music>(music);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = (tr: Track) => {
    if (playing === tr.id) { audio.current?.pause(); setPlaying(null); return; }
    audio.current?.pause();
    const a = new Audio(tr.url);
    a.onended = () => setPlaying(null);
    audio.current = a;
    void a.play().then(() => setPlaying(tr.id)).catch(() => setPlaying(null));
  };
  const choose = (tr: Track) => update((c) => ({ ...c, music: { trackId: tr.id, src: tr.url, title: tr.title } }));
  const on = music !== null;

  return (
    <div className="step">
      <section className="panel panel--sage">
        <div className="field field--row">
          <span><span className="field__label">{t("on")}</span><span className="small block">{t("onHint")}</span></span>
          <button type="button" role="switch" aria-checked={on} aria-label={t("on")} className="switch"
            onClick={() => {
              if (on) { setLast(music); update((c) => ({ ...c, music: null })); }
              else {
                const first = tracks.find((tr) => tierAllowsClient(tier, tr.minTier));
                const pick = last ?? (first ? { trackId: first.id, src: first.url, title: first.title } : null);
                if (pick) update((c) => ({ ...c, music: pick }));
              }
            }} />
        </div>
        <p className="small">{t("tierHint")}</p>
      </section>
      <ul role="radiogroup" aria-label={t("on")} className="tracks">
        {tracks.map((tr) => {
          const allowed = tierAllowsClient(tier, tr.minTier);
          const selected = on && music?.trackId === tr.id;
          return (
            <li key={tr.id} className={`track${selected ? " is-selected" : ""}`}>
              <button type="button" className={`icon-btn icon-btn--round${playing === tr.id ? " is-playing" : ""}`}
                aria-label={playing === tr.id ? t("pause") : t("play", { title: tr.title })} onClick={() => toggle(tr)}>
                {playing === tr.id ? "❚❚" : "▶"}
              </button>
              <div className="track__info">
                <p className="track__title">{tr.title}{!allowed ? <span className="tag tag-draft">{t("onlyComplete")}</span> : null}</p>
                <p className="small">{tr.mood} · {mmss(tr.duration)}</p>
              </div>
              <button type="button" role="radio" aria-checked={selected} aria-label={t("choose", { title: tr.title })}
                className="radio-dot" disabled={!allowed || !on} onClick={() => choose(tr)} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
