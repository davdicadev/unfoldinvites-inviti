import { afterEach, describe, expect, it, vi } from "vitest";

const create = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@anthropic-ai/sdk", () => ({ default: class { static APIError = class extends Error {}; beta = { messages: { create } }; } }));
const { answerHelp } = await import("./help");

const req = { question: "Come cambio la busta?", history: [], lang: "it" as const, invitation: { level: "complete", state: "online", eventDate: "2027-09-18" } };
const reply = (text: string, stop_reason = "end_turn") => create.mockResolvedValueOnce({ stop_reason, content: [{ type: "text", text }] });

afterEach(() => vi.unstubAllEnvs());

describe("answerHelp", () => {
  it("senza chiave non chiama nessuno", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expect(answerHelp(req)).rejects.toMatchObject({ code: "unavailable" });
    expect(create).not.toHaveBeenCalled();
  });
  it("restituisce la risposta e se conviene scrivere", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "x");
    reply(JSON.stringify({ answer: " Da \"Inviti\". ", email: false }));
    await expect(answerHelp(req)).resolves.toEqual({ answer: 'Da "Inviti".', email: false });
    expect(JSON.parse(create.mock.calls[0][0].messages[0].content)).toEqual(req);
  });
  it("rifiuto, risposta tagliata o illeggibile: errore, mai testo a metà", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "x");
    reply("", "refusal");
    await expect(answerHelp(req)).rejects.toMatchObject({ code: "refused" });
    reply('{"answer":"a', "max_tokens");
    await expect(answerHelp(req)).rejects.toMatchObject({ code: "failed" });
    reply("ciao");
    await expect(answerHelp(req)).rejects.toMatchObject({ code: "failed" });
  });
});
