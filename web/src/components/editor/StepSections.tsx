"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import type { InvitationContent, SectionInfo } from "@unfold/templates";
import { initials } from "@unfold/templates/client";
import { Icon, Segmented, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { previewAnchor } from "@/lib/editor/preview-anchor";
import { useEditor } from "./EditorContext";
import { IconButton, ObjectFields, primaryText } from "./SchemaFields";
import { photoSlots, SectionPhotos } from "./SectionPhotos";
import styles from "./Steps.module.css";
import { WritingHelp, type WritingUsage } from "./WritingHelp";
import { clearableFields, clearTexts, writableFields } from "@/lib/editor/writing";

const LONG_PRESS_MS = 450;
const LONG_PRESS_SLOP = 8;

const capitalize = (v: string) => v.charAt(0).toLocaleUpperCase() + v.slice(1);

type Section = { type: string; enabled?: boolean; day?: string; [k: string]: unknown };
type Row = { s: Section; i: number };

/** Passo 2 (D4-Editor): sezioni per giorno, con interruttori, riordino e campi. */
export function StepSections({ writing }: { writing: WritingUsage }) {
  const t = useTranslations("editor.sections");
  const tStart = useTranslations("start");
  const format = useFormatter();
  const now = useNow();
  const { content, update, schema, catalog, sectionDefaults, requireComplete, setPreviewFocus, examples } = useEditor();
  const primary = content.languages[0];
  const info: Record<string, SectionInfo> = Object.fromEntries(catalog.map((c) => [c.type, c]));
  const sections = content.sections as Section[];
  const days = content.days;
  const mainId = (days.find((d) => d.main) ?? days[0])?.id;
  const [dayTab, setDayTab] = useState<string>(mainId ?? "d1");
  const activeDay = days.some((d) => d.id === dayTab) ? dayTab : mainId;
  const [open, setOpen] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpFor, setHelpFor] = useState<number | null>(null);
  // Cresce solo con "Chiedi aiuto per i testi": è l'unico caso in cui la card dell'aiuto si porta in vista.
  const [helpRequest, setHelpRequest] = useState(0);
  const essential = content.tier === "essential";
  // "Cancella testi segnaposto": la sezione com'era, per poter annullare subito.
  const [undo, setUndo] = useState<{ i: number; section: Section } | null>(null);

  const setSections = (fn: (s: Section[]) => Section[]) => update((c) => ({ ...c, sections: fn(c.sections as Section[]) as InvitationContent["sections"] }));
  const patch = (i: number, v: Partial<Section>) => setSections((all) => all.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const nameOf = (type: string) => info[type]?.label ?? type;
  const locked = (type: string) => essential && info[type]?.tier === "complete";

  // Le sezioni del giorno scelto: quelle legate a quel giorno; le generali stanno nel grande giorno.
  const rows: Row[] = sections
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => info[s.type] && (days.length < 2 || (info[s.type].dayBound ? s.day === activeDay : activeDay === mainId)));

  // Sull'editor da computer il telefono a destra scorre alla sezione aperta (o al giorno scelto).
  const focus = open !== null ? previewAnchor(sections, open, locked) : days.length > 1 && activeDay ? `giorno-${activeDay}` : null;
  useEffect(() => {
    setPreviewFocus(focus);
  }, [focus, setPreviewFocus]);

  const movable = (r: Row) => !info[r.s.type]?.fixed;
  /** Sposta la sezione r al posto della riga `to` (indici nella lista visibile). */
  const moveTo = (from: number, to: number) => {
    const a = rows[from];
    const b = rows[to];
    if (!a || !b || from === to || !movable(a) || !movable(b)) return;
    setSections((all) => {
      const next = [...all];
      const [item] = next.splice(a.i, 1);
      const target = next.indexOf(all[b.i]);
      next.splice(from < to ? target + 1 : target, 0, item);
      return next;
    });
    setOpen(null);
  };

  const toggle = (r: Row, on: boolean) => {
    if (on && locked(r.s.type)) {
      requireComplete({ kind: "section", name: nameOf(r.s.type) }, (c) => ({
        ...c,
        sections: c.sections.map((x, j) => (j === r.i ? { ...x, enabled: true } : x)),
      }));
      return;
    }
    patch(r.i, { enabled: on });
  };

  // --- Aggiungi una sezione -------------------------------------------------
  const onDay = (type: string) => sections.some((s) => s.type === type && (!info[type]?.dayBound || s.day === activeDay));
  const addable = catalog.filter(
    (c) =>
      !c.fixed &&
      sectionDefaults[c.type] &&
      (days.length < 2 || c.dayBound || activeDay === mainId) &&
      (c.repeatable || !onDay(c.type)),
  );
  const add = (type: string) => {
    const base: Section = { ...structuredClone(sectionDefaults[type]), enabled: true };
    if (info[type]?.dayBound) base.day = activeDay;
    const insert = (c: InvitationContent) => {
      const all = c.sections as Section[];
      const closing = all.findIndex((s) => s.type === "closing");
      const at = closing === -1 ? all.length : closing;
      return { ...c, sections: [...all.slice(0, at), base, ...all.slice(at)] as InvitationContent["sections"] };
    };
    setAdding(false);
    if (locked(type)) requireComplete({ kind: "section", name: nameOf(type) }, insert);
    else update(insert);
  };

  // --- Trascina per riordinare ---------------------------------------------
  const list = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const dragStart = useRef<{ y: number; mids: number[] } | null>(null);
  const draggingRef = useRef(false);
  const beginDrag = (el: HTMLElement, pointerId: number, y: number, index: number) => {
    if (!movable(rows[index])) return;
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // Il puntatore potrebbe essere già stato rilasciato.
    }
    const items = Array.from(list.current?.children ?? []) as HTMLElement[];
    dragStart.current = { y, mids: items.map((it) => it.getBoundingClientRect().top + it.offsetHeight / 2) };
    draggingRef.current = true;
    setDrag({ from: index, to: index });
  };
  const onGripDown = (e: ReactPointerEvent, index: number) => {
    if (!movable(rows[index])) return;
    e.preventDefault();
    beginDrag(e.currentTarget as HTMLElement, e.pointerId, e.clientY, index);
  };
  const onGripMove = (e: ReactPointerEvent) => {
    if (!drag || !dragStart.current) return;
    const dy = e.clientY - dragStart.current.y;
    const y = dragStart.current.mids[drag.from] + dy;
    let to = drag.from;
    dragStart.current.mids.forEach((m, j) => {
      if (j < drag.from && y < m) to = Math.min(to, j);
      if (j > drag.from && y > m) to = Math.max(to, j);
    });
    // Mai sopra la copertina né sotto la chiusura.
    while (to !== drag.from && !movable(rows[to])) to += to < drag.from ? 1 : -1;
    setDrag({ ...drag, to });
  };
  const onGripUp = () => {
    if (drag) moveTo(drag.from, drag.to);
    setDrag(null);
    dragStart.current = null;
    draggingRef.current = false;
  };

  // Tenendo premuto su una riga (circa mezzo secondo, senza muovere il dito) la riga
  // si sblocca e si trascina come con la maniglia. Se il dito si muove prima, è uno scroll.
  const press = useRef<{ timer: number; x: number; y: number; index: number; id: number; el: HTMLElement } | null>(null);
  const suppressClick = useRef(false);
  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
  };
  const onRowDown = (e: ReactPointerEvent, index: number) => {
    if (!movable(rows[index]) || (e.pointerType === "mouse" && e.button !== 0)) return;
    cancelPress();
    const el = e.currentTarget as HTMLElement;
    const { clientX: x, clientY: y, pointerId: id } = e;
    const timer = window.setTimeout(() => {
      press.current = null;
      suppressClick.current = true;
      navigator.vibrate?.(10);
      beginDrag(el, id, y, index);
    }, LONG_PRESS_MS);
    press.current = { timer, x, y, index, id, el };
  };
  const onRowMove = (e: ReactPointerEvent) => {
    if (draggingRef.current) return onGripMove(e);
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > LONG_PRESS_SLOP) cancelPress();
  };
  const onRowUp = () => {
    cancelPress();
    if (!draggingRef.current) return;
    onGripUp();
    // Il click che segue il rilascio non deve aprire la sezione; dopo si torna normali.
    window.setTimeout(() => (suppressClick.current = false), 0);
  };
  // Aprendo una sezione, quella aperta sopra si chiude e la pagina si accorcia: senza correzione la riga
  // toccata scapperebbe in alto e si finirebbe in fondo, su "Dubbi su cosa scrivere?".
  const anchor = useRef<{ el: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    if (!a?.el.isConnected) return;
    const moved = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: "instant" });
  }, [open]);
  const onRowClick = (el: HTMLElement, i: number, isOpen: boolean) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    anchor.current = { el, top: el.getBoundingClientRect().top };
    setOpen(isOpen ? null : i);
    setUndo(null);
  };
  // Durante il trascinamento la pagina non deve scorrere (serve un listener non passivo).
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const block = (ev: TouchEvent) => {
      if (draggingRef.current) ev.preventDefault();
    };
    el.addEventListener("touchmove", block, { passive: false });
    return () => el.removeEventListener("touchmove", block);
  }, []);
  useEffect(() => cancelPress, []);

  // --- Riassunto di una sezione ---------------------------------------------
  const time = (iso: unknown) => (typeof iso === "string" && iso.length >= 16 ? iso.slice(11, 16) : "");
  const summary = (s: Section): string => {
    const txt = (v: unknown) => primaryText(v, primary);
    const join = (parts: string[]) => parts.filter(Boolean).join(" · ");
    switch (s.type) {
      case "cover":
        return join([txt((content.event as Record<string, unknown> | undefined)?.place)]);
      case "schedule":
        return join(((s.items as Array<Record<string, unknown>>) ?? []).map((it) => `${txt(it.title)} ${it.time ?? ""}`.trim()));
      case "ceremony":
        return join(((s.events as Array<Record<string, unknown>>) ?? []).map((ev) => `${txt(ev.label)} ${time(ev.start)}`.trim()));
      case "welcome":
        return join([txt(s.venue), time(s.start)]);
      case "countdown": {
        const start = (content.event as Record<string, unknown> | undefined)?.start;
        const ms = typeof start === "string" ? Date.parse(start) - now.getTime() : NaN;
        return Number.isFinite(ms) && ms > 0 ? t("daysLeft", { n: Math.ceil(ms / 86400000) }) : "";
      }
      case "rsvp": {
        const deadline = (content.rsvp as Record<string, unknown> | undefined)?.deadline;
        return typeof deadline === "string" ? t("deadline", { date: format.dateTime(new Date(`${deadline}T12:00:00`), { day: "numeric", month: "long", year: "numeric" }) }) : "";
      }
      case "dresscode":
        return join([txt(s.style), txt(s.title)].slice(0, 1));
      default:
        return txt(s.title) || txt(s.eyebrow) || txt(s.message) || txt(s.text).slice(0, 80);
    }
  };

  /** Il riassunto non ripete il nome della sezione. */
  const rowSummary = (s: Section, name: string) => {
    const text = summary(s);
    return text.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase() ? "" : text;
  };

  // --- Campi della sezione aperta -------------------------------------------
  const fieldsFor = (r: Row) => {
    const s = r.s;
    const meta = info[s.type];
    const visibleIndex = rows.indexOf(r);
    const prevMovable = visibleIndex > 0 && movable(rows[visibleIndex - 1]);
    const nextMovable = visibleIndex < rows.length - 1 && movable(rows[visibleIndex + 1]);
    const clearable = clearableFields(content, schema, r.i, examples);
    // Con poche foto (la storia, la copertina) si parte da quelle; la galleria resta sotto i testi.
    const photosFirst = photoSlots(schema, s, r.i).some((slot) => slot.max <= 3);
    return (
      <div id={`sezione-${r.i}`} className={styles.panel}>
        {(clearable.length > 0 || undo?.i === r.i) && (
          <div className={styles.clearRow}>
            {undo?.i === r.i ? (
              <p role="status" className={styles.clearDone}>
                {t("cleared")}{" "}
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => {
                    setSections((all) => all.map((x, j) => (j === undo.i && x.type === undo.section.type ? undo.section : x)));
                    setUndo(null);
                  }}
                >
                  {t("undoClear")}
                </button>
              </p>
            ) : (
              <>
              <p className={styles.exampleNote}>{t("examplesNote")}</p>
              <button
                type="button"
                className={styles.smallButton}
                onClick={() => {
                  setUndo({ i: r.i, section: structuredClone(s) });
                  update((c) => clearTexts(c, clearable.map((f) => f.path)));
                }}
              >
                {t("clearTexts")}
              </button>
              </>
            )}
          </div>
        )}
        {photosFirst && <SectionPhotos index={r.i} />}
        {s.type === "cover" && (
          <>
            <ObjectFields
              node={schema.properties.couple}
              value={content.couple as unknown as Record<string, unknown>}
              path="/couple"
              onChange={(v) =>
                update((c) => ({
                  ...c,
                  couple: { ...(v as InvitationContent["couple"]), monogram: initials(String(v.partner1 ?? ""), String(v.partner2 ?? "")) },
                }))
              }
            />
            <ObjectFields
              node={schema.properties.event}
              value={content.event as Record<string, unknown>}
              path="/event"
              skip={["start"]}
              onChange={(v) => update((c) => ({ ...c, event: { ...(c.event as object), ...v } }))}
            />
            {schema.properties.envelope && (
              <ObjectFields
                node={schema.properties.envelope}
                value={content.envelope as Record<string, unknown>}
                path="/envelope"
                onChange={(v) => update((c) => ({ ...c, envelope: v }))}
              />
            )}
          </>
        )}
        {s.type === "rsvp" && schema.properties.rsvp && (
          // Impostazioni delle risposte: valgono per tutto l'invito.
          <ObjectFields
            node={schema.properties.rsvp}
            value={content.rsvp as Record<string, unknown>}
            path="/rsvp"
            skip={essential ? ["endpoint", "maxCompanions"] : ["endpoint"]}
            onChange={(v) => update((c) => ({ ...c, rsvp: { ...(c.rsvp as object | undefined), ...v, endpoint: null } }))}
          />
        )}
        {s.type === "rsvp" && essential && (
          // Risposta semplice: si dice cosa chiede e cosa c'è in più nel Complete, senza bloccare niente.
          <div className={styles.inComplete}>
            <p>{t("rsvpSimple")}</p>
            <p className={styles.inCompleteTitle}>
              <span className={styles.badgeSmall}>{t("inComplete")}</span> {t("rsvpFull")}
            </p>
            <button type="button" className={styles.compareLink} onClick={() => requireComplete({ kind: "rsvp" }, (c) => c)}>
              {t("rsvpCompare")}
            </button>
          </div>
        )}
        {meta?.dayBound && days.length > 1 && (
          <Segmented
            mode="radio"
            label={t("dayOf")}
            value={s.day ?? mainId ?? "d1"}
            onChange={(day) => {
              patch(r.i, { day });
              setDayTab(day);
              setOpen(null);
            }}
            options={days.map((d) => ({ value: d.id, label: capitalize(format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "short", day: "numeric" })) }))}
          />
        )}
        <ObjectFields
          node={schema.$defs[s.type]}
          value={s}
          path={`/sections/${r.i}`}
          onChange={(v) => setSections((all) => all.map((x, j) => (j === r.i ? ({ ...x, ...v, type: x.type, enabled: x.enabled, day: x.day } as Section) : x)))}
        />
        {!photosFirst && <SectionPhotos index={r.i} />}
        <div className={styles.panelTools}>
          {movable(r) && (
            <>
              <IconButton label={t("moveUp", { name: nameOf(s.type) })} icon="chevronUp" disabled={!prevMovable} onClick={() => moveTo(visibleIndex, visibleIndex - 1)} />
              <IconButton label={t("moveDown", { name: nameOf(s.type) })} icon="chevronDown" disabled={!nextMovable} onClick={() => moveTo(visibleIndex, visibleIndex + 1)} />
            </>
          )}
          {writableFields(content, schema, r.i).length > 0 && (
            <button
              type="button"
              className={styles.helpTool}
              onClick={() => {
                setHelpFor(r.i);
                setHelpOpen(true);
                setHelpRequest((n) => n + 1);
              }}
            >
              {t("askHelp")}
            </button>
          )}
          {meta?.repeatable && (
            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                setSections((all) => all.filter((_, j) => j !== r.i));
                setOpen(null);
              }}
            >
              {t("remove")}
            </button>
          )}
        </div>
      </div>
    );
  };

  const dayLabel = (d: (typeof days)[number]) => {
    const short = capitalize(format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "short", day: "numeric" }));
    return d.main ? `${short} · ${t("theYes")}` : short;
  };

  return (
    <div className={styles.stack}>
      {days.length > 1 && (
        <Segmented
          mode="tabs"
          label={t("daysTabs")}
          idPrefix="giorno"
          value={activeDay ?? "d1"}
          onChange={(v) => {
            setDayTab(v);
            setOpen(null);
            setAdding(false);
          }}
          options={days.map((d) => ({ value: d.id, label: dayLabel(d) }))}
        />
      )}

      <div role={days.length > 1 ? "tabpanel" : undefined} id={days.length > 1 ? `giorno-${activeDay}` : undefined} aria-labelledby={days.length > 1 ? `giorno-tab-${activeDay}` : undefined}>
        {rows.length === 0 && <p className={styles.empty}>{t("emptyDay")}</p>}
        <ol className={styles.sections} ref={list}>
          {rows.map((r, index) => {
            const meta = info[r.s.type];
            const name = nameOf(r.s.type);
            const on = r.s.enabled !== false;
            const isOpen = open === r.i;
            const isDragged = drag?.from === index;
            const dropHere = drag && drag.to === index && drag.from !== index;
            return (
              <li
                key={r.i}
                className={cn(styles.section, isOpen && styles.sectionOpen, !on && styles.sectionOff, isDragged && styles.dragging, dropHere && (drag.from < index ? styles.dropBelow : styles.dropAbove))}
              >
                <div className={styles.row}>
                  {movable(r) ? (
                    <span
                      className={styles.grip}
                      aria-hidden="true"
                      onPointerDown={(e) => onGripDown(e, index)}
                      onPointerMove={onGripMove}
                      onPointerUp={onGripUp}
                      onPointerCancel={onGripUp}
                    >
                      <Icon name="grip" size={18} />
                    </span>
                  ) : (
                    <span className={styles.gripSpace} aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    className={styles.rowMain}
                    aria-expanded={isOpen}
                    aria-controls={`sezione-${r.i}`}
                    onClick={(e) => onRowClick(e.currentTarget, r.i, isOpen)}
                    onPointerDown={(e) => onRowDown(e, index)}
                    onPointerMove={onRowMove}
                    onPointerUp={onRowUp}
                    onPointerCancel={onRowUp}
                    onContextMenu={(e) => movable(r) && e.preventDefault()}
                  >
                    <span className={styles.rowTitle}>
                      {name}
                      {locked(r.s.type) && <span className={styles.badgeSmall}>{tStart("completeBadge")}</span>}
                    </span>
                    <span className={styles.rowSummary}>{rowSummary(r.s, name) || (meta?.fixed ? t("always") : "")}</span>
                  </button>
                  <Switch label={t("show", { name })} checked={on} disabled={!!meta?.fixed} onChange={(v) => toggle(r, v)} />
                </div>
                {isOpen && fieldsFor(r)}
              </li>
            );
          })}
        </ol>
      </div>

      {addable.length > 0 && (
        <div className={styles.addWrap}>
          <button type="button" className={styles.addButton} aria-expanded={adding} aria-controls="aggiungi-sezione" onClick={() => setAdding((v) => !v)}>
            <Icon name="plus" size={16} /> {t("add")}
          </button>
          {adding && (
            <ul id="aggiungi-sezione" className={styles.addList}>
              {addable.map((c) => (
                <li key={c.type}>
                  <button type="button" className={styles.addItem} onClick={() => add(c.type)}>
                    {c.label}
                    {locked(c.type) && <span className={styles.badgeSmall}>{tStart("completeBadge")}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <WritingHelp
        usage={writing}
        open={helpOpen}
        onOpen={setHelpOpen}
        target={helpFor ?? open}
        request={helpRequest}
        onTarget={setHelpFor}
        options={rows.filter((r) => r.s.enabled !== false && writableFields(content, schema, r.i).length > 0).map((r) => ({ index: r.i, name: nameOf(r.s.type) }))}
      />
    </div>
  );
}
