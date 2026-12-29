"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Field, Segmented, useToast } from "@/components/ui";
import { cancelInvite, inviteMember, removeMember, setMemberRole, type ProResult } from "@/lib/pro/actions";
import { initials } from "@/lib/pro/rules";
import styles from "./Pro.module.css";

type Role = "owner" | "editor" | "viewer";
type Member = { id: string; name: string | null; email: string; role: Role };

export function TeamList({ owner, me, members, invites }: { owner: boolean; me: string; members: Member[]; invites: Array<{ email: string; role: Role }> }) {
  const t = useTranslations("pro");
  const toast = useToast();
  const [pending, start] = useTransition();
  const [role, setRole] = useState<"editor" | "viewer">("editor");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);

  const run = (action: () => Promise<ProResult>, then?: () => void) =>
    start(async () => {
      const res = await action().catch(() => null);
      setError(res?.ok ? null : (res?.error ?? "generic"));
      if (res?.ok) then?.();
    });
  const invite = (e: FormEvent) => {
    e.preventDefault();
    const form = new FormData();
    form.set("email", email);
    form.set("role", role);
    run(
      () => inviteMember(form),
      () => {
        setEmail("");
        toast.show(t("team.sent"));
      },
    );
  };
  const roles = [
    { value: "editor" as const, label: t("team.editor") },
    { value: "viewer" as const, label: t("team.viewer") },
  ];
  return (
    <div className={styles.columns}>
      <section className={styles.card}>
        <ul className={styles.people}>
          {members.map((m) => (
            <li key={m.id}>
              <span className={styles.avatar} aria-hidden="true">
                {initials(m.name || m.email)}
              </span>
              <span className={styles.who}>
                <strong>
                  {m.name || m.email} {m.id === me && <small>({t("team.you")})</small>}
                </strong>
                <small>{m.name ? `${m.email} · ` : ""}{t(`team.${m.role}`)}</small>
              </span>
              {owner && m.role !== "owner" && (
                <span className={styles.row}>
                  <Segmented fit mode="radio" label={t("team.role")} options={roles} value={m.role as "editor" | "viewer"} onChange={(v) => run(() => setMemberRole(m.id, v))} />
                  <button type="button" className={styles.dangerButton} onBlur={() => setAsking(null)} onClick={() => (asking === m.id ? run(() => removeMember(m.id)) : setAsking(m.id))}>
                    {t(asking === m.id ? "team.confirm" : "team.remove")}
                  </button>
                </span>
              )}
            </li>
          ))}
          {invites.map((i) => (
            <li key={i.email}>
              <span className={styles.avatar} aria-hidden="true">
                {initials(i.email)}
              </span>
              <span className={styles.who}>
                <strong>{i.email}</strong>
                <small>
                  {t("team.invited")} · {t(`team.${i.role}`)}
                </small>
              </span>
              <button type="button" className={styles.textButton} onClick={() => run(() => cancelInvite(i.email))}>
                {t("team.cancel")}
              </button>
            </li>
          ))}
        </ul>
      </section>
      {owner ? (
        <form className={`${styles.card} ${styles.form}`} onSubmit={invite} noValidate>
          <Field label={t("team.email")} type="email" value={email} maxLength={254} autoComplete="off" onChange={(e) => setEmail(e.target.value)} error={error ? t(`errors.${error}`) : undefined} />
          <div className={styles.group}>
            <span className={styles.label}>{t("team.role")}</span>
            <Segmented fit mode="radio" label={t("team.role")} options={roles} value={role} onChange={setRole} />
          </div>
          <Button type="submit" loading={pending} block>
            {t("team.invite")}
          </Button>
        </form>
      ) : (
        <p className={styles.note}>{t("team.ownerOnly")}</p>
      )}
    </div>
  );
}
