import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { StatTile } from "../components/custom/shared/primitives/Surfaces";

afterEach(cleanup);

describe("attendance meter", () => {
  it("announces the current percentage and target, including zero", () => {
    const view = render(<StatTile label="Attendance" value="0%" sub="0/5 attended" meter={{ value: 0, target: 75 }} />);
    expect(
      screen.getByRole("meter", { name: "0% of classes attended, target 75%" }).getAttribute("aria-valuenow"),
    ).toBe("0");
    expect(screen.getByRole("meter").querySelectorAll("circle")[1].getAttribute("stroke-opacity")).toBe("0");
    view.rerender(<StatTile label="Attendance" value="80%" sub="4/5 attended" meter={{ value: 80, target: 75 }} />);
    expect(
      screen.getByRole("meter", { name: "80% of classes attended, target 75%" }).getAttribute("aria-valuenow"),
    ).toBe("80");
  });
});
