import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Stepper } from "./Stepper";

const steps = ["Giorni", "Sezioni", "Foto", "Musica", "Lingue", "Link"];

describe("Stepper", () => {
  it("segna il passo corrente e quelli completati", async () => {
    const onSelect = vi.fn();
    render(<Stepper steps={steps} current={1} onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: /Sezioni/ })).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("button", { name: /Giorni.*completato/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Foto/ }));
    expect(onSelect).toHaveBeenCalledWith(2);
  });
});
