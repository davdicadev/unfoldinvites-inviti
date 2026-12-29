"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { InvitationContent, JsonSchema, SectionInfo } from "@unfold/templates";
import { saveContent } from "@/lib/editor/actions";
import type { UpgradeReason } from "./UpgradeScreen";

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "conflict";
export type SectionDefault = { type: string; [key: string]: unknown };

type PendingUpgrade = { reason: UpgradeReason; apply: (c: InvitationContent) => InvitationContent };

type EditorValue = {
  id: string;
  /** URL della cartella del template (foto di esempio, font…). */
  assetBase: string;
  templateName: string;
  product: string;
  /** Invito già sbloccato: la versione non si cambia più dall'editor. */
  unlocked: boolean;
  schema: JsonSchema;
  catalog: SectionInfo[];
  sectionDefaults: Record<string, SectionDefault>;
  /** Icone a scelta (id → SVG) disegnate come nell'invito. */
  icons: Record<string, string>;
  /** Testi d'esempio del modello: nei campi si vedono in grigio. */
  examples: Set<string>;
  content: InvitationContent;
  update: (fn: (c: InvitationContent) => InvitationContent) => void;
  status: SaveStatus;
  savedAt: Date | null;
  invalidPaths: string[];
  /** Con l'Essential, una funzione Complete passa prima dalla schermata che la spiega. */
  requireComplete: (reason: UpgradeReason, apply: (c: InvitationContent) => InvitationContent) => void;
  pendingUpgrade: PendingUpgrade | null;
  resolveUpgrade: (accept: boolean) => void;
  /** Salva subito quello che manca; restituisce la versione salvata (null se non è riuscito). */
  saveNow: () => Promise<string | null>;
  /**
   * Per le scritture fuori dai contenuti (es. l'indirizzo): salva prima quello che manca,
   * poi esegue op con la versione corrente; op restituisce la nuova versione o null.
   */
  withVersion: (op: (version: string) => Promise<string | null>) => Promise<boolean>;
  /** Indirizzo dell'invito (unfoldinvites.com/<slug>), null finché non è scelto. */
  slug: string | null;
  setSlug: (slug: string | null) => void;
  /** Dove si torna uscendo, e dove si pubblica (null: lo fa lo studio, non gli sposi). */
  exitHref: string;
  publishHref: string | null;
  /** Cresce a ogni salvataggio riuscito: l'anteprima dal vivo si ricarica. */
  savedVersion: number;
  /** Sezione su cui sta lavorando chi modifica (id nell'HTML dell'invito): l'anteprima ci scorre. */
  previewFocus: string | null;
  setPreviewFocus: (id: string | null) => void;
};

const Ctx = createContext<EditorValue | null>(null);

export function useEditor(): EditorValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useEditor fuori da EditorProvider");
  return v;
}

const DEBOUNCE_MS = 800;

export function EditorProvider(props: {
  id: string;
  assetBase: string;
  templateName: string;
  product: string;
  unlocked?: boolean;
  schema: JsonSchema;
  catalog: SectionInfo[];
  sectionDefaults: Record<string, SectionDefault>;
  icons?: Record<string, string>;
  examples?: string[];
  initialContent: InvitationContent;
  initialUpdatedAt: string;
  initialSlug: string | null;
  exitHref: string;
  publishHref: string | null;
  children: ReactNode;
}) {
  const [content, setContent] = useState(props.initialContent);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [invalidPaths, setInvalidPaths] = useState<string[]>([]);
  const [pendingUpgrade, setPendingUpgrade] = useState<PendingUpgrade | null>(null);
  const [slug, setSlug] = useState(props.initialSlug);
  const [savedVersion, setSavedVersion] = useState(0);
  const [previewFocus, setPreviewFocus] = useState<string | null>(null);
  const updatedAt = useRef(props.initialUpdatedAt);
  const lastSaved = useRef(JSON.stringify(props.initialContent));
  const latest = useRef(props.initialContent);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const scheduleRef = useRef<() => void>(() => {});

  const flush = useCallback(async () => {
    if (inFlight.current) return;
    const snapshot = latest.current;
    const json = JSON.stringify(snapshot);
    if (json === lastSaved.current) return;
    inFlight.current = true;
    setStatus("saving");
    try {
      const res = await saveContent(props.id, snapshot, updatedAt.current);
      if (res.ok) {
        updatedAt.current = res.updatedAt;
        lastSaved.current = json;
        setInvalidPaths([]);
        setStatus("saved");
        setSavedAt(new Date());
        setSavedVersion((v) => v + 1);
      } else if (res.reason === "invalid") {
        setInvalidPaths(res.errors.map((e) => e.path));
        setStatus("error");
      } else {
        setStatus(res.reason === "conflict" ? "conflict" : "error");
      }
    } catch {
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
    // Modifiche arrivate durante il salvataggio: si salvano subito dopo.
    if (JSON.stringify(latest.current) !== lastSaved.current) scheduleRef.current();
  }, [props.id]);

  const saveNow = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    const idle = async () => {
      for (let i = 0; i < 100 && inFlight.current; i++) await new Promise((r) => setTimeout(r, 100));
    };
    await idle();
    await flush();
    await idle();
    return JSON.stringify(latest.current) === lastSaved.current ? updatedAt.current : null;
  }, [flush]);

  const withVersion = useCallback(
    async (op: (version: string) => Promise<string | null>) => {
      if ((await saveNow()) === null) return false;
      inFlight.current = true;
      let ok = false;
      try {
        const next = await op(updatedAt.current);
        if (next) {
          updatedAt.current = next;
          ok = true;
          setSavedVersion((v) => v + 1);
        }
      } finally {
        inFlight.current = false;
      }
      if (JSON.stringify(latest.current) !== lastSaved.current) scheduleRef.current();
      return ok;
    },
    [saveNow],
  );

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
  }, [flush]);

  useEffect(() => {
    scheduleRef.current = schedule;
  }, [schedule]);

  const update = useCallback(
    (fn: (c: InvitationContent) => InvitationContent) => {
      const next = fn(latest.current);
      latest.current = next;
      setContent(next);
      // Dal primo tasto premuto la bozza è "in salvataggio", finché il server non conferma.
      setStatus("saving");
      schedule();
    },
    [schedule],
  );

  // Prima di lasciare la pagina (o passare a un'altra app) si salva quello che manca.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const requireComplete = useCallback(
    (reason: UpgradeReason, apply: (c: InvitationContent) => InvitationContent) => {
      if ((latest.current.tier ?? "complete") === "complete") update(apply);
      else setPendingUpgrade({ reason, apply });
    },
    [update],
  );

  const resolveUpgrade = useCallback(
    (accept: boolean) => {
      if (accept && pendingUpgrade) {
        const apply = pendingUpgrade.apply;
        update((c) => apply({ ...c, tier: "complete" }));
      }
      setPendingUpgrade(null);
    },
    [pendingUpgrade, update],
  );

  const examples = useMemo(() => new Set(props.examples), [props.examples]);
  const value = useMemo<EditorValue>(
    () => ({
      id: props.id,
      assetBase: props.assetBase,
      templateName: props.templateName,
      product: props.product,
      unlocked: !!props.unlocked,
      schema: props.schema,
      catalog: props.catalog,
      sectionDefaults: props.sectionDefaults,
      icons: props.icons ?? {},
      examples,
      content,
      update,
      status,
      savedAt,
      invalidPaths,
      requireComplete,
      pendingUpgrade,
      resolveUpgrade,
      saveNow,
      withVersion,
      slug,
      setSlug,
      exitHref: props.exitHref,
      publishHref: props.publishHref,
      savedVersion,
      previewFocus,
      setPreviewFocus,
    }),
    [props.id, props.assetBase, props.templateName, props.product, props.unlocked, props.schema, props.catalog, props.sectionDefaults, props.icons, examples, content, update, status, savedAt, invalidPaths, requireComplete, pendingUpgrade, resolveUpgrade, saveNow, withVersion, slug, props.exitHref, props.publishHref, savedVersion, previewFocus],
  );

  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}
