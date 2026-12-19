import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "./Field";

describe("Field", () => {
  it("collega etichetta, suggerimento ed errore", () => {
    render(<Field label="La vostra email" hint="Niente password" error="Email non valida" type="email" />);
    const input = screen.getByLabelText("La vostra email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Niente password Email non valida");
  });
});
