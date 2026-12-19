"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { InvitationContent, JsonSchema, SectionInfo } from "@unfold/templates";
import { Icon } from "@/components/ui";
import { ACCEPT, uploadPhoto } from "@/lib/media/prepare";
import { useEditor } from "./EditorContext";
import { IconButton, isPhotoNode, resolveNode, SchemaField } from "./SchemaFields";
import styles from "./Steps.module.css";

type Node = JsonSchema;
type Photo = { src: string; alt?: unknown; width?: number; height?: number };
type Section = { type: string; enabled?: boolean; day?: string; [k: string]: unknown };

/** Un posto per le foto in una sezione, letto dallo schema del template. */
type Slot = {
  key: string;
  section: number;
  prop: string;
  kind: "list" | "single";
  min: number;
  max: number;
  nullable: boolean;
  photoNode: Node;
  label?: string;
  note?: string;
};

/** I posti per le foto di una sezione: elenchi di foto o una foto singola (anche facoltativa). */
export function photoSlots(schema: JsonSchema, section: Section, index: number): Slot[] {
  const def = schema.$defs?.[section.type];
  if (!def) return [];
  const props = resolveNode(schema, def).properties ?? {};
  const slots: Slot[] = [];
  for (const [prop, raw] of Object.entries(props) as [string, Node][]) {
    const n = resolveNode(schema, raw);
    const base = { key: `${index}:${prop}`, section: index, prop, label: raw["x-label"] ?? n["x-label"], note: raw["x-note"] ?? n["x-note"] };
    if (n.type === "array" && n.items && isPhotoNode(schema, n.items)) {
      slots.push({ ...base, kind: "list", min: n.minItems ?? 0, max: n.maxItems ?? 12, nullable: false, photoNode: n.items });
      continue;
    }
    const alternatives: Node[] | undefined = n.oneOf ?? n.anyOf;
    const photo = alternatives?.find((a) => isPhotoNode(schema, a));
    if (photo) slots.push({ ...base, kind: "single", min: 0, max: 1, nullable: !!alternatives?.some((a) => a.type === "null"), photoNode: photo });
    else if (isPhotoNode(schema, raw)) slots.push({ ...base, kind: "single", min: 1, max: 1, nullable: false, photoNode: raw });
  }
  return slots;
}

const isExample = (p: Photo | null | undefined) => !!p && p.src.startsWith("assets/");

/** Passo 3 (D4-Editor): le foto di ogni sezione, caricate in modo sicuro e ricodificate dal server. */
export function StepPhotos() {
  const t = useTranslations("editor.photos");
  const tStart = useTranslations("start");
  const { id, assetBase, content, update, schema, catalog, requireComplete } = useEditor();
  const info: Record<string, SectionInfo> = Object.fromEntries(catalog.map((c) => [c.type, c]));
  const sections = content.sections as Section[];
  const languages = content.languages;
  const primary = languages[0];
  const essential = content.tier === "essential";
  const [busy, setBusy] = useState<Record<string, number>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const inputs = useRef(new Map<string, HTMLInputElement>());
  const target = useRef<{ slot: Slot; index: number | null } | null>(null);

  const url = (src: string) => (src.startsWith("upload://") ? `/frame/media/${src.slice("upload://".length)}` : `${assetBase}${src}`);
  const couple = content.couple as { partner1?: string; partner2?: string } | undefined;
  const defaultAlt = (): unknown => {
    const text = t("defaultAlt", { a: couple?.partner1 ?? "", b: couple?.partner2 ?? "" });
    return languages.length === 1 ? text : { [primary]: text };
  };
  const nameOf = (type: string) => info[type]?.label ?? type;
  const locked = (type: string) => essential && info[type]?.tier === "complete";
  const dayName = (dayId?: string) => {
    const d = content.days.find((x) => x.id === dayId);
    const label = d?.title as unknown;
    return typeof label === "string" ? label : ((label as Record<string, string> | undefined)?.[primary] ?? "");
  };

  const read = (s: Section, slot: Slot): Photo[] => {
    const v = s[slot.prop];
    if (slot.kind === "list") return Array.isArray(v) ? (v as Photo[]) : [];
    return v && typeof v === "object" ? [v as Photo] : [];
  };
  const write = (slot: Slot, fn: (photos: Photo[]) => Photo[]) =>
    update((c) => ({
      ...c,
      sections: (c.sections as Section[]).map((s, i) => {
        if (i !== slot.section) return s;
        const next = fn(read(s, slot));
        return { ...s, [slot.prop]: slot.kind === "list" ? next : (next[0] ?? null) };
      }) as InvitationContent["sections"],
    }));

  const pick = (slot: Slot, index: number | null) => {
    target.current = { slot, index };
    setErrors((e) => ({ ...e, [slot.key]: "" }));
    inputs.current.get(slot.key)?.click();
  };

  const onFiles = async (slot: Slot, list: File[]) => {
    const replaceAt = target.current?.slot.key === slot.key ? target.current.index : null;
    target.current = null;
    if (!list.length) return;
    const current = read(sections[slot.section], slot);
    const own = current.filter((p) => !isExample(p)).length;
    const room = replaceAt !== null ? 1 : slot.kind === "single" ? 1 : slot.max - own;
    const files = list.slice(0, Math.max(0, room));
    if (list.length > files.length) setErrors((e) => ({ ...e, [slot.key]: t("tooMany", { n: Math.max(0, room) }) }));

    for (const file of files) {
      setBusy((b) => ({ ...b, [slot.key]: (b[slot.key] ?? 0) + 1 }));
      try {
        const up = await uploadPhoto(id, file);
        write(slot, (photos) => {
          const next = [...photos];
          const fresh = (old?: Photo): Photo => ({ src: up.src, width: up.width, height: up.height, alt: old && !isExample(old) && old.alt ? old.alt : defaultAlt() });
          if (slot.kind === "single") return [fresh(next[0])];
          if (replaceAt !== null && next[replaceAt]) {
            next[replaceAt] = fresh(next[replaceAt]);
            return next;
          }
          // Le foto nuove prendono prima il posto degli esempi, poi si aggiungono in fondo.
          const example = next.findIndex(isExample);
          if (example !== -1) next[example] = fresh();
          else if (next.length < slot.max) next.push(fresh());
          return next;
        });
      } catch (e) {
        const code = e instanceof Error ? e.message : "generic";
        setErrors((er) => ({ ...er, [slot.key]: t.has(`errors.${code}`) ? t(`errors.${code}`) : t("errors.generic") }));
      } finally {
        setBusy((b) => ({ ...b, [slot.key]: (b[slot.key] ?? 1) - 1 }));
      }
    }
  };

  const move = (slot: Slot, from: number, to: number) =>
    write(slot, (photos) => {
      const next = [...photos];
      const [p] = next.splice(from, 1);
      next.splice(to, 0, p);
      return next;
    });
  const remove = (slot: Slot, index: number) => write(slot, (photos) => photos.filter((_, j) => j !== index));
  const setAlt = (slot: Slot, index: number, alt: unknown) => write(slot, (photos) => photos.map((p, j) => (j === index ? { ...p, alt } : p)));
  const turnOn = (s: Section, index: number) => {
    const on = (c: InvitationContent) => ({ ...c, sections: c.sections.map((x, j) => (j === index ? { ...x, enabled: true } : x)) });
    if (locked(s.type)) requireComplete({ kind: "section", name: nameOf(s.type) }, on);
    else update(on);
  };

  const cards = sections
    .map((s, i) => ({ s, i, slots: photoSlots(schema, s, i) }))
    .filter((c) => c.slots.length > 0 && info[c.s.type]);

  return (
    <div className={styles.photos}>
      <p className={styles.privacy}>
        <Icon name="photo" size={18} /> {t("privacy")}
      </p>

      {cards.length === 0 && <p className={styles.empty}>{t("none")}</p>}

      {cards.map(({ s, i, slots }) => {
        const off = s.enabled === false;
        const title = nameOf(s.type);
        const day = content.days.length > 1 && s.day ? dayName(s.day) : "";
        return (
          <section key={i} className={styles.card} aria-labelledby={`foto-${i}`}>
            <div className={styles.cardHead}>
              <h2 id={`foto-${i}`} className={styles.cardTitle}>
                {title}
                {day && <span className={styles.cardDay}> · {day}</span>}
                {locked(s.type) && <span className={styles.badgeSmall}>{tStart("completeBadge")}</span>}
              </h2>
              {slots.length === 1 && slots[0].kind === "list" && (
                <span className={styles.slotCount}>{t("count", { count: read(s, slots[0]).filter((p) => !isExample(p)).length, max: slots[0].max })}</span>
              )}
            </div>
            {off && (
              <div className={styles.photoOff}>
                <p>{locked(s.type) ? t("locked") : t("off")}</p>
                <button type="button" className={styles.linkButton} onClick={() => turnOn(s, i)}>
                  {locked(s.type) ? t("unlock") : t("turnOn")}
                </button>
              </div>
            )}
            {slots.map((slot) => {
              const photos = read(s, slot);
              const own = photos.filter((p) => !isExample(p)).length;
              const examples = photos.length - own;
              const uploading = busy[slot.key] ?? 0;
              const canAdd = slot.kind === "list" ? own < slot.max : photos.length === 0 || isExample(photos[0]);
              const altNode = resolveNode(schema, slot.photoNode).properties?.alt as Node | undefined;
              const showLabel = slots.length > 1 || (slot.label && slot.label !== "Foto" && slot.label !== "Photos");
              return (
                <div key={slot.key} className={styles.slot}>
                  {showLabel && (
                    <div className={styles.slotHead}>
                      <h3 className={styles.slotTitle}>{slot.label}</h3>
                      {slot.kind === "list" && <span className={styles.slotCount}>{t("count", { count: own, max: slot.max })}</span>}
                    </div>
                  )}
                  {slot.note && <p className={styles.slotNote}>{slot.note}</p>}
                  {examples > 0 && <p className={styles.slotNote}>{t("examplesHint")}</p>}

                  {photos.length > 0 && (
                    <ol className={styles.photoList}>
                      {photos.map((p, j) => {
                        const n = j + 1;
                        return (
                          <li key={`${p.src}-${j}`} className={styles.photoItem}>
                            <div className={styles.photoRow}>
                              {/* eslint-disable-next-line @next/next/no-img-element -- foto privata servita dal nostro dominio */}
                              <img className={styles.thumb} src={url(p.src)} alt="" loading="lazy" decoding="async" />
                              <div className={styles.photoSide}>
                                <span className={styles.photoNumber}>
                                  {t("number", { n })}
                                  {isExample(p) && <span className={styles.exampleChip}>{t("example")}</span>}
                                </span>
                                <div className={styles.photoActions}>
                                  <button type="button" className={styles.smallButton} onClick={() => pick(slot, j)} aria-label={t("replaceLabel", { n })}>
                                    {t("replace")}
                                  </button>
                                  <IconButton
                                    label={t("removeLabel", { n })}
                                    icon="close"
                                    disabled={slot.kind === "list" ? photos.length <= slot.min : !slot.nullable}
                                    onClick={() => remove(slot, j)}
                                  />
                                </div>
                              </div>
                              {slot.kind === "list" && photos.length > 1 && (
                                <div className={styles.photoMove}>
                                  <IconButton label={t("up", { n })} icon="chevronUp" disabled={j === 0} onClick={() => move(slot, j, j - 1)} />
                                  <IconButton label={t("down", { n })} icon="chevronDown" disabled={j === photos.length - 1} onClick={() => move(slot, j, j + 1)} />
                                </div>
                              )}
                            </div>
                            {altNode && !isExample(p) && (
                              <SchemaField name="alt" raw={altNode} value={p.alt} onChange={(v) => setAlt(slot, j, v)} path={`/sections/${i}/${slot.prop}${slot.kind === "list" ? `/${j}` : ""}/alt`} />
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                  {slot.kind === "list" && photos.length <= slot.min && slot.min > 0 && <p className={styles.slotNote}>{t("min", { min: slot.min })}</p>}

                  <div role="status" className={styles.uploading}>
                    {uploading > 0 && (
                      <>
                        <span className={styles.spinner} aria-hidden="true" /> {t("uploading", { count: uploading })}
                      </>
                    )}
                  </div>
                  {errors[slot.key] && (
                    <p role="alert" className={styles.photoError}>
                      {errors[slot.key]}
                    </p>
                  )}

                  {canAdd && (
                    <button type="button" className={styles.addPhoto} onClick={() => pick(slot, null)} disabled={uploading > 0 && slot.kind === "single"}>
                      <Icon name="plus" size={16} /> {slot.kind === "list" ? t("add") : t("addOne")}
                    </button>
                  )}
                  <input
                    ref={(el) => {
                      if (el) inputs.current.set(slot.key, el);
                      else inputs.current.delete(slot.key);
                    }}
                    className={styles.fileInput}
                    type="file"
                    accept={ACCEPT}
                    multiple={slot.kind === "list"}
                    tabIndex={-1}
                    aria-hidden="true"
                    data-slot={slot.key}
                    onChange={(e) => {
                      void onFiles(slot, Array.from(e.currentTarget.files ?? []));
                      e.currentTarget.value = "";
                    }}
                  />
                </div>
              );
            })}
          </section>
        );
      })}

      <p className={styles.slotNote}>
        {t.rich("moreSections", { link: (chunks) => <Link href={`/app/inviti/${id}/modifica/sezioni`}>{chunks}</Link> })}
      </p>
    </div>
  );
}
