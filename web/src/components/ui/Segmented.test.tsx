import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Segmented } from "./Segmented";

const days = [
  { value: "1", label: "Ven 11" },
  { value: "2", label: "Sab 12" },
  { value: "3", label: "Dom 13" },
] as const;

function Harness({ mode }: { mode: "tabs" | "radio" }) {
  const [v, setV] = useState<"1" | "2" | "3">("2");
  return <Segmented mode={mode} label="Giorno" options={days} value={v} onChange={setV} />;
}

describe("Segmented", () => {
  it("come tab: ruoli e selezione corretti", () => {
    render(<Harness mode="tabs" />);
    expect(screen.getByRole("tablist", { name: "Giorno" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Sab 12" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Ven 11" })).toHaveAttribute("tabindex", "-1");
  });

  it("come radio: le frecce cambiano scelta e spostano il focus", async () => {
    render(<Harness mode="radio" />);
    screen.getByRole("radio", { name: "Sab 12" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Dom 13" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Dom 13" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Ven 11" })).toHaveAttribute("aria-checked", "true");
  });
});
