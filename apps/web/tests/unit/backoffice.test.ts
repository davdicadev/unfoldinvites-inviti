import { afterEach, describe, expect, it, vi } from "vitest";
import { describeAudit } from "@/lib/admin/audit";
import { csvCell } from "@/lib/admin/csv";
import { applicationApprovedEmail, sendEmail } from "@/lib/email";

vi.mock("server-only", () => ({}));

describe("email", () => {
  afterEach(() => vi.unstubAllEnvs());
  const mail = { to: "sara@esempio.test", subject: "Ciao", text: "t", html: "<p>t</p>" };

  it("con la chiave Resend usa Resend", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_prova");
    const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}", { status: 200 }));
    await sendEmail(mail, { fetcher: fetcher as unknown as typeof fetch });
    expect(fetcher.mock.calls[0][0]).toBe("https://api.resend.com/emails");
    expect(JSON.parse(fetcher.mock.calls[0][1]!.body as string).to).toEqual(["sara@esempio.test"]);
  });
  it("in locale, senza chiave, va su Mailpit", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("NODE_ENV", "development");
    const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}", { status: 200 }));
    await sendEmail(mail, { fetcher: fetcher as unknown as typeof fetch });
    expect(String(fetcher.mock.calls[0][0])).toContain("/api/v1/send");
  });
  it("in produzione, senza chiave, non finge l'invio", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("UNFOLD_ENV", "production");
    await expect(sendEmail(mail, { fetcher: vi.fn() })).rejects.toThrow("RESEND_API_KEY");
  });
  it("l'email dei codici li contiene e non lascia passare HTML nei nomi", () => {
    const m = applicationApprovedEmail({ names: "<b>Bea</b> e Nico", invitationCode: "UNF-AAAA-BBBB", stdCode: "UNF-CCCC-DDDD", siteUrl: "https://unfoldinvites.com/" });
    expect(m.text).toContain("UNF-AAAA-BBBB");
    expect(m.text).toContain("https://unfoldinvites.com/catalogo");
    expect(m.html).toContain("&lt;b&gt;Bea&lt;/b&gt;");
    expect(m.html).not.toContain("<b>Bea");
  });
});

describe("registro e CSV", () => {
  const t = Object.assign((k: string, v?: Record<string, unknown>) => `${k}:${JSON.stringify(v)}`, { has: (k: string) => k === "audit.application_approved" });
  it("frase leggibile per le azioni note, il codice per le altre", () => {
    expect(describeAudit(t as never, "application.approved", { names: "Bea e Nico" })).toContain('"names":"Bea e Nico"');
    expect(describeAudit(t as never, "sconosciuta.azione", null)).toBe("sconosciuta.azione");
  });
  it("niente formule nelle celle", () => {
    expect(csvCell("=SOMMA(A1)")).toBe(`"'=SOMMA(A1)"`);
    expect(csvCell('a"b')).toBe('"a""b"');
  });
});
