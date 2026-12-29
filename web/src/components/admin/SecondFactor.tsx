"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, OtpInput } from "@/components/ui";
import { qrCells } from "@/lib/client/qr";
import { createClient } from "@/lib/supabase/client";
import styles from "./Access.module.css";

type Factor = { id: string; uri?: string; secret?: string };

/** Seconda verifica: la prima volta si collega l'app (QR), poi basta il codice a 6 cifre. */
export function SecondFactor() {
  const router = useRouter();
  const [factor, setFactor] = useState<Factor | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const { mfa } = createClient().auth;
      const { data, error: err } = await mfa.listFactors();
      if (err) return setError("Verifica non disponibile. Ricaricate la pagina.");
      const ready = data.totp[0];
      if (ready) return setFactor({ id: ready.id });
      // Un collegamento lasciato a metà non si può riprendere: si toglie e si rifà.
      for (const f of data.all.filter((x) => x.status === "unverified")) await mfa.unenroll({ factorId: f.id });
      const { data: made, error: e } = await mfa.enroll({ factorType: "totp", issuer: "Unfold", friendlyName: "Backoffice" });
      if (e) return setError("Verifica non disponibile. Ricaricate la pagina.");
      setFactor({ id: made.id, uri: made.totp.uri, secret: made.totp.secret });
    })();
  }, []);

  const verify = async (value: string) => {
    if (!factor || value.length !== 6 || loading) return;
    setLoading(true);
    setError(null);
    const { error: err } = await createClient().auth.mfa.challengeAndVerify({ factorId: factor.id, code: value });
    if (err) {
      setCode("");
      setError("Codice non valido. Usate quello che vedete adesso nell'app.");
      setLoading(false);
      return;
    }
    router.replace("/admin");
    router.refresh();
  };

  const qr = factor?.uri ? qrCells(factor.uri) : null;
  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
    >
      <h1 className="title">{qr ? "Collegate l'app di verifica" : "Seconda verifica"}</h1>
      {qr && (
        <>
          <p className="text">Inquadrate il codice con Google Authenticator, 1Password o un&apos;app simile, poi scrivete le 6 cifre.</p>
          <svg className={styles.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label="QR per l'app di verifica" shapeRendering="crispEdges">
            <path d={qr.path} fill="currentColor" />
          </svg>
          <p className={styles.secret}>
            Oppure scrivete questa chiave: <code>{factor!.secret}</code>
          </p>
        </>
      )}
      {!qr && factor && <p className="text">Scrivete le 6 cifre che vedete nell&apos;app di verifica.</p>}
      {factor && <OtpInput value={code} onChange={setCode} onComplete={(v) => void verify(v)} label="Codice dell'app di verifica" invalid={!!error} disabled={loading} autoFocus />}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <Button type="submit" block loading={loading || !factor}>
        Entra
      </Button>
    </form>
  );
}
