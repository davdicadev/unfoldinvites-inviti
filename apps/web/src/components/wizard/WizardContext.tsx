"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { InvitationContent, JsonSchema, Locale, SectionInfo } from "@unfold/templates";
import { saveContent } from "@/lib/wizard/actions";

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "conflict";

type WizardValue = {
  id: string;
  templateName: string;
  /** Prodotto: "invitation" (con Essential/Complete e più giorni) o un Save the Date ("save_the_date", "save_the_date_popup"). */
  product: string;
  schema: JsonSchema;
  catalog: SectionInfo[];
  assetBase: string;
  content: InvitationContent;
  update: (fn: (c: InvitationContent) => InvitationContent) => void;
  status: SaveStatus;
  invalidPaths: string[];
  savedVersion: number;
  activeLang: Locale;
  setActiveLang: (l: Locale) => void;
};

const Ctx = createContext<WizardValue | null>(null);

export function useWizard(): WizardValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWizard fuori da WizardProvider");
  return v;
}

const DEBOUNCE_MS = 700;

export function WizardProvider(props: {
  id: string;
  templateName: string;
  /** Prodotto: "invitation" (con Essential/Complete e più giorni) o un Save the Date ("save_the_date", "save_the_date_popup"). */
  product: string;
  schema: JsonSchema;
  catalog: SectionInfo[];
  assetBase: string;
  initialContent: InvitationContent;
  initialUpdatedAt: string;
  children: ReactNode;
}) {
  const [content, setContent] = useState(props.initialContent);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [invalidPaths, setInvalidPaths] = useState<string[]>([]);
  const [savedVersion, setSavedVersion] = useState(0);
  const [activeLang, setActiveLang] = useState<Locale>(props.initialContent.languages?.[0] ?? "it");
  const updatedAt = useRef(props.initialUpdatedAt);
  const lastSaved = useRef(JSON.stringify(props.initialContent));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const latest = useRef(content);
  const scheduleRef = useRef<() => void>(() => {});
  useEffect(() => { latest.current = content; }, [content]);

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

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), DEBOUNCE_MS);
  }, [flush]);

  useEffect(() => { scheduleRef.current = schedule; }, [schedule]);

  const update = useCallback((fn: (c: InvitationContent) => InvitationContent) => {
    setContent((c) => {
      const next = fn(c);
      latest.current = next;
      return next;
    });
    schedule();
  }, [schedule]);

  // Prima di lasciare la pagina si salva quello che manca.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  // Se le lingue cambiano, la lingua attiva resta tra quelle dell'invito.
  const lang: Locale = content.languages.includes(activeLang) ? activeLang : content.languages[0];

  const value = useMemo<WizardValue>(() => ({
    id: props.id, templateName: props.templateName, product: props.product, schema: props.schema, catalog: props.catalog, assetBase: props.assetBase,
    content, update, status, invalidPaths, savedVersion, activeLang: lang, setActiveLang,
  }), [props.id, props.templateName, props.product, props.schema, props.catalog, props.assetBase, content, update, status, invalidPaths, savedVersion, lang]);

  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}
