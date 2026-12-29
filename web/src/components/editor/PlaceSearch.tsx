"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pickPlace, searchPlaces } from "@/lib/editor/place-actions";
import type { PlaceSuggestion } from "@/lib/places/google";
import { useEditor } from "./EditorContext";
import fieldStyles from "@/components/ui/Field.module.css";
import styles from "./SchemaFields.module.css";

const DEBOUNCE_MS = 400;
const MIN_CHARS = 3;

type Status = "idle" | "limit" | "daily" | "failed" | "unavailable";

function newToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

/**
 * Campo con i suggerimenti di Google Maps (x-place nello schema): combobox ARIA.
 * Si cerca solo mentre si scrive, dopo una pausa e con almeno 3 lettere; ogni ricerca
 * scala dai tetti dell'invito e della giornata. Senza chiave o a tetto pieno resta un
 * campo di testo normale.
 */
export function PlaceSearch(p: {
  label: string;
  path: string;
  value: string;
  /** Il valore è ancora quello d'esempio del modello: si mostra in grigio. */
  example?: boolean;
  maxLength?: number;
  linked: boolean;
  error?: string;
  hint?: string;
  onType: (v: string) => void;
  onPick: (s: PlaceSuggestion) => void;
}) {
  const t = useTranslations("editor.place");
  const { id: invitationId } = useEditor();
  const ids = useId();
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState<Status>("idle");
  const [query, setQuery] = useState<string | null>(null);
  // Il testo come lo scrivono gli sposi, finché sono nel campo (virgole e spazi compresi):
  // i dati salvati possono essere divisi in due righe.
  const [draft, setDraft] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const example = !!p.example && !touched;
  const token = useRef(newToken());
  const seq = useRef(0);

  // Ricerca solo dopo che gli sposi hanno scritto (query), mai all'apertura del campo.
  useEffect(() => {
    if (query === null || status === "unavailable" || status === "limit" || status === "daily") return;
    if (query.trim().length < MIN_CHARS) return;
    const n = ++seq.current;
    const timer = setTimeout(async () => {
      const res = await searchPlaces(invitationId, query, token.current, document.documentElement.lang || "it").catch(() => ({ ok: false as const, reason: "failed" as const }));
      if (n !== seq.current) return;
      if (res.ok) {
        setSuggestions(res.suggestions);
        setActive(-1);
        setOpen(true);
        setStatus("idle");
      } else {
        setSuggestions([]);
        setStatus(res.reason === "notFound" ? "failed" : res.reason);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, invitationId, status]);

  const choose = (s: PlaceSuggestion) => {
    seq.current++;
    setOpen(false);
    setSuggestions([]);
    setQuery(null);
    setDraft(null);
    setTouched(true);
    // Nome, indirizzo e id arrivano dal suggerimento: i campi si compilano subito.
    p.onPick(s);
    // Poi si chiude la sessione di Google (così i suggerimenti non si pagano uno per uno).
    const session = token.current;
    token.current = newToken();
    void pickPlace(invitationId, s.placeId, session)
      .then((res) => {
        if (!res.ok && (res.reason === "limit" || res.reason === "daily")) setStatus(res.reason);
      })
      .catch(() => {});
  };

  const listId = `${ids}-list`;
  const expanded = open && suggestions.length > 0;
  const message = status === "limit" || status === "daily" || status === "failed" ? t(status) : null;
  const describedBy = [p.hint && `${ids}-hint`, message && `${ids}-msg`, p.error && `${ids}-err`].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn(fieldStyles.field, styles.place)}>
      <label htmlFor={`${ids}-input`} className={fieldStyles.label}>
        {p.label}
      </label>
      <input
        id={`${ids}-input`}
        className={fieldStyles.input}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? `${ids}-opt-${active}` : undefined}
        aria-invalid={p.error ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        data-path={p.path}
        value={draft ?? (example ? "" : p.value)}
        placeholder={example ? p.value : undefined}
        maxLength={p.maxLength}
        onChange={(e) => {
          setTouched(true);
          p.onType(e.target.value);
          setDraft(e.target.value);
          setQuery(e.target.value);
          if (e.target.value.trim().length < MIN_CHARS) {
            seq.current++;
            setSuggestions([]);
          }
        }}
        onKeyDown={(e) => {
          if (!expanded) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const last = suggestions.length - 1;
            setActive((a) => (e.key === "ArrowDown" ? (a >= last ? 0 : a + 1) : a <= 0 ? last : a - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            choose(suggestions[active]);
          } else if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
          }
        }}
        onBlur={() => {
          setOpen(false);
          setDraft(null);
        }}
      />
      <div className={styles.placeBox}>
        <ul id={listId} role="listbox" aria-label={t("suggestions")} className={styles.placeList} hidden={!expanded}>
          {suggestions.map((s, i) => (
            <li
              key={s.placeId}
              id={`${ids}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={styles.placeOption}
              // Il clic non deve togliere il fuoco al campo prima della scelta.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s)}
            >
              <span className={styles.placeName}>{s.name}</span>
              {s.address && <span className={styles.placeAddress}>{s.address}</span>}
            </li>
          ))}
          <li role="presentation" className={styles.placeAttribution}>
            {t("attribution")}
          </li>
        </ul>
      </div>
      <p className="sr-only" aria-live="polite">
        {open && query !== null ? t("count", { count: suggestions.length }) : ""}
      </p>
      {p.linked && (
        <p className={styles.placeLinked}>
          <Icon name="check" size={14} />
          {t("linked")}
        </p>
      )}
      {p.hint && (
        <p id={`${ids}-hint`} className={fieldStyles.hint}>
          {p.hint}
        </p>
      )}
      {message && (
        <p id={`${ids}-msg`} className={fieldStyles.hint}>
          {message}
        </p>
      )}
      {p.error && (
        <p id={`${ids}-err`} className={fieldStyles.error} role="alert">
          {p.error}
        </p>
      )}
    </div>
  );
}
