"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button, Switch, type ButtonVariant } from "@/components/ui";
import type { AdminResult } from "@/lib/admin/actions";
import { cn } from "@/lib/cn";
import styles from "./Panel.module.css";

const OFFLINE: AdminResult = { ok: false, message: "Rete assente: riprovate." };

function useAction() {
  const [result, setResult] = useState<AdminResult | null>(null);
  const [pending, start] = useTransition();
  const run = (action: () => Promise<AdminResult>) =>
    start(async () => {
      setResult(null);
      setResult(await action().catch(() => OFFLINE));
    });
  const status = (
    <span role="status" className={cn(styles.status, result && !result.ok && styles.bad)}>
      {result?.message}
    </span>
  );
  return { run, pending, status, result };
}

/** Pulsante che esegue un'azione e ne mostra l'esito; con `confirm` chiede un secondo tocco. */
export function ActionButton({ action, children, confirm, variant = "secondary" }: { action: () => Promise<AdminResult>; children: ReactNode; confirm?: string; variant?: ButtonVariant }) {
  const { run, pending, status } = useAction();
  const [asking, setAsking] = useState(false);
  return (
    <span className={styles.action}>
      <Button
        size="sm"
        variant={variant}
        loading={pending}
        onBlur={() => setAsking(false)}
        onClick={() => {
          if (confirm && !asking) return setAsking(true);
          setAsking(false);
          run(action);
        }}
      >
        {asking ? confirm : children}
      </Button>
      {status}
    </span>
  );
}

/** Modulo con esito; il contenuto lo decide la pagina. */
export function ActionForm({ action, children, submit, className }: { action: (form: FormData) => Promise<AdminResult>; children: ReactNode; submit: string; className?: string }) {
  const { run, pending, status } = useAction();
  return (
    <form
      className={cn(styles.form, className)}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        run(() => action(data));
      }}
    >
      {children}
      <Button type="submit" loading={pending}>
        {submit}
      </Button>
      {status}
    </form>
  );
}

/** "Assegna N posti gratuiti" con quantità e conferma. */
export function AssignSeats({ action, waiting }: { action: (n: number) => Promise<AdminResult>; waiting: number }) {
  const { run, pending, status } = useAction();
  const [n, setN] = useState(Math.min(10, Math.max(1, waiting)));
  const [asking, setAsking] = useState(false);
  return (
    <span className={styles.action}>
      <label className={styles.count}>
        <span className="sr-only">Posti da assegnare</span>
        <input type="number" min={1} max={20} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <Button
        loading={pending}
        disabled={!waiting}
        onBlur={() => setAsking(false)}
        onClick={() => {
          if (!asking) return setAsking(true);
          setAsking(false);
          run(() => action(n));
        }}
      >
        {asking ? `Conferma: invia ${n} email` : `Assegna ${n} posti gratuiti`}
      </Button>
      {status}
    </span>
  );
}

export function ActionSwitch({ checked, label, action }: { checked: boolean; label: string; action: (on: boolean) => Promise<AdminResult> }) {
  const { run, pending, status, result } = useAction();
  return (
    <span className={styles.action}>
      <Switch checked={checked} label={label} disabled={pending} onChange={(on) => run(() => action(on))} />
      {result && !result.ok && status}
    </span>
  );
}
