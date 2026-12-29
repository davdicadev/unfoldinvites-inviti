"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { resolveComment } from "@/lib/pro/actions";
import { initials } from "@/lib/pro/rules";
import styles from "./Pro.module.css";

type Comment = { id: string; author: string; on: string; body: string; open: boolean };

export function CommentList({ comments, editable }: { comments: Comment[]; editable: boolean }) {
  const t = useTranslations("pro");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const set = (c: Comment) => {
    setBusy(c.id);
    start(async () => {
      const res = await resolveComment(c.id, c.open).catch(() => null);
      setFailed(!res?.ok);
      setBusy(null);
    });
  };
  return (
    <>
      <ul className={styles.comments}>
        {comments.map((c) => (
          <li key={c.id} data-open={c.open || undefined}>
            <span className={styles.avatar} aria-hidden="true">
              {initials(c.author)}
            </span>
            <div>
              <small>{c.on}</small>
              <p>{c.body}</p>
            </div>
            {editable && (
              <Button size="sm" variant="secondary" loading={busy === c.id} onClick={() => set(c)}>
                {t(c.open ? "wedding.resolve" : "wedding.reopen")}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {failed && (
        <p role="alert" className={styles.error}>
          {t("errors.generic")}
        </p>
      )}
    </>
  );
}
