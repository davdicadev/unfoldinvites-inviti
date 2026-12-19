import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Switch } from "./Switch";

function Harness() {
  const [on, setOn] = useState(false);
  return <Switch checked={on} onChange={setOn} label="Mostra Lista nozze" />;
}

describe("Switch", () => {
  it("si accende con clic e tastiera", async () => {
    render(<Harness />);
    const sw = screen.getByRole("switch", { name: "Mostra Lista nozze" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await userEvent.click(sw);
    expect(sw).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard(" ");
    expect(sw).toHaveAttribute("aria-checked", "false");
  });
});
