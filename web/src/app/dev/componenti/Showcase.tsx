"use client";

import { useState } from "react";
import {
  BottomNav,
  Button,
  Card,
  Field,
  Icon,
  Logo,
  OtpInput,
  Segmented,
  Stepper,
  Switch,
  ToastProvider,
  useToast,
} from "@/components/ui";
import styles from "./Showcase.module.css";

const STEPS = ["Giorni", "Sezioni", "Foto", "Musica", "Lingue", "Link"];
const DAYS = [
  { value: "ven", label: "Ven 11" },
  { value: "sab", label: "Sab 12 · il sì" },
  { value: "dom", label: "Dom 13" },
] as const;
const COUNT = [
  { value: "1", label: "1 giorno" },
  { value: "2", label: "2 giorni" },
  { value: "3", label: "3 giorni" },
] as const;

function Demo() {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [day, setDay] = useState<(typeof DAYS)[number]["value"]>("sab");
  const [count, setCount] = useState<(typeof COUNT)[number]["value"]>("3");
  const [otp, setOtp] = useState("481");
  const [sections, setSections] = useState({ programma: true, lista: false });

  return (
    <div className={styles.page}>
      <header className={styles.band}>
        <div className={styles.bandTop}>
          <Logo onDark />
          <Logo onDark pro />
        </div>
        <p className="eyebrow eyebrow-light">Componenti base</p>
        <h1 className={`title ${styles.bandTitle}`}>
          Il vostro invito <em>vi aspetta</em>
        </h1>
        <Stepper steps={STEPS} current={step} onSelect={setStep} />
      </header>

      <div className={styles.grid}>
        <Card className={styles.stack}>
          <p className="eyebrow">Bottoni</p>
          <Button block>
            Ricevi il codice <Icon name="arrowRight" size={16} />
          </Button>
          <div className={styles.row}>
            <Button variant="secondary">Indietro</Button>
            <Button loading>Pubblico…</Button>
            <Button size="sm" variant="secondary">
              Piccolo
            </Button>
          </div>
          <div className={styles.darkBox}>
            <Button variant="ghostLight">Invia a me</Button>
            <Button variant="light">Mi piace, pubblica</Button>
          </div>
        </Card>

        <Card variant="raised" className={styles.stack}>
          <h2 className="title">Accedi o crea la bozza</h2>
          <Field label="La vostra email" type="email" placeholder="giulia.rossi@email.it" autoComplete="email" />
          <Field label="Codice regalo" defaultValue="UNFOLD-0000" error="Questo codice non è valido o è già stato usato." />
          <OtpInput value={otp} onChange={setOtp} onComplete={() => toast.show("Codice completo")} />
        </Card>

        <Card className={styles.stack}>
          <p className="eyebrow">Tab e scelte</p>
          <Segmented mode="tabs" label="Giorno" options={DAYS} value={day} onChange={setDay} />
          <Segmented mode="radio" label="Giorni di festa" options={COUNT} value={count} onChange={setCount} />
          <Card variant="row">
            <span className={styles.grip}>
              <Icon name="grip" />
            </span>
            <div className={styles.rowTitle}>
              <p className={styles.rowName}>Il programma</p>
              <p className={styles.rowSub}>Cerimonia 16:00 · Aperitivo 18:00 · Cena 20:00</p>
            </div>
            <Switch
              label="Mostra Il programma"
              checked={sections.programma}
              onChange={(v) => setSections((s) => ({ ...s, programma: v }))}
            />
          </Card>
          <Card variant="row">
            <span className={styles.grip}>
              <Icon name="grip" />
            </span>
            <div className={styles.rowTitle}>
              <p className={styles.rowName}>Lista nozze</p>
              <p className={styles.rowSub}>IBAN o link al vostro negozio</p>
            </div>
            <Switch
              label="Mostra Lista nozze"
              checked={sections.lista}
              onChange={(v) => setSections((s) => ({ ...s, lista: v }))}
            />
          </Card>
        </Card>

        <Card className={styles.stack}>
          <p className="eyebrow">Stepper desktop e toast</p>
          <Stepper steps={STEPS} current={step} onSelect={setStep} tone="light" />
          <div className={styles.row}>
            <Button variant="secondary" onClick={() => toast.show("Link copiato")}>
              Toast
            </Button>
            <Button variant="secondary" onClick={() => toast.show("Connessione assente, riprovate", { tone: "error" })}>
              Toast errore
            </Button>
          </div>
        </Card>
      </div>

      <BottomNav
        items={[
          { href: "/dev/componenti", label: "Home", icon: "home" },
          { href: "/dev/ospiti", label: "Ospiti", icon: "guests" },
          { href: "/dev/inviti", label: "Inviti", icon: "envelope" },
          { href: "/dev/aiuto", label: "Aiuto", icon: "help" },
        ]}
      />
    </div>
  );
}

export function Showcase() {
  return (
    <ToastProvider>
      <Demo />
    </ToastProvider>
  );
}
