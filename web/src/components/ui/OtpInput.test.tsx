import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { OtpInput } from "./OtpInput";

function Harness({ onComplete }: { onComplete?: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <>
      <OtpInput value={v} onChange={setV} onComplete={onComplete} />
      <output data-testid="value">{v}</output>
    </>
  );
}

const boxes = () => screen.getAllByRole("textbox");

describe("OtpInput", () => {
  it("ha 6 caselle etichettate", () => {
    render(<Harness />);
    expect(boxes()).toHaveLength(6);
    expect(screen.getByLabelText("Cifra 1 di 6")).toHaveAttribute("autocomplete", "one-time-code");
  });

  it("avanza da solo e chiama onComplete alla sesta cifra", async () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    await userEvent.click(boxes()[0]);
    await userEvent.keyboard("481203");
    expect(screen.getByTestId("value")).toHaveTextContent("481203");
    expect(onComplete).toHaveBeenCalledWith("481203");
  });

  it("ignora le lettere", async () => {
    render(<Harness />);
    await userEvent.click(boxes()[0]);
    await userEvent.keyboard("4a8");
    expect(screen.getByTestId("value")).toHaveTextContent("48");
  });

  it("incolla il codice intero", async () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    await userEvent.click(boxes()[0]);
    await userEvent.paste("Codice: 123 456");
    expect(onComplete).toHaveBeenCalledWith("123456");
  });

  it("Backspace su casella vuota cancella la precedente", async () => {
    render(<Harness />);
    await userEvent.click(boxes()[0]);
    await userEvent.keyboard("12");
    await userEvent.keyboard("{Backspace}");
    expect(screen.getByTestId("value")).toHaveTextContent(/^1$/);
    expect(boxes()[1]).toHaveFocus();
  });
});
