import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./same-origin";

const h = (o: Record<string, string>) => new Headers(o);

describe("isSameOrigin", () => {
  it("accetta richieste dalla stessa origine", () => {
    expect(isSameOrigin(h({ origin: "https://unfoldinvites.com", host: "unfoldinvites.com", "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(h({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
  });
  it("rifiuta altri siti, origini mancanti o strane", () => {
    expect(isSameOrigin(h({ origin: "https://evil.example", host: "unfoldinvites.com" }))).toBe(false);
    expect(isSameOrigin(h({ origin: "https://unfoldinvites.com", host: "unfoldinvites.com", "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(h({ host: "unfoldinvites.com" }))).toBe(false);
    expect(isSameOrigin(h({ origin: "null", host: "unfoldinvites.com" }))).toBe(false);
  });
});
