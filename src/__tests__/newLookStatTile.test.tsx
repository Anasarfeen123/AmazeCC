import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatTile } from "../components/custom/mobile/NewLookStatTile";

describe("Home attendance meter", () => {
  it("uses the student's target for the marker, color and accessible label", () => {
    const { container } = render(
      <StatTile label="Attendance" value="80%" meter={{ value: 80, target: 85 }} meterStyle="bar" />,
    );
    expect(screen.getByRole("meter").getAttribute("aria-label")).toContain("85% target");
    expect((container.querySelector('[data-target-tick="85"]') as HTMLElement).style.left).toBe("85%");
    expect(container.querySelector('[data-attendance-arc="true"]')?.className).toContain("bg-coral");
  });
});
