import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ViewportLookSync from "../components/custom/theme/ViewportLookSync";

let look = "neobrutalism";
vi.mock("@/lib/designSystem/useDesignSystem", () => ({ useDesignSystemId: () => look }));
afterEach(() => {
  cleanup();
  document.querySelector('meta[name="viewport"]')?.remove();
});
it("uses the original redesign scale and preserves the Classic scale when switching", () => {
  const meta = document.createElement("meta");
  meta.name = "viewport";
  document.head.appendChild(meta);
  const { rerender } = render(<ViewportLookSync />);
  expect(meta.content).toContain("initial-scale=1");
  look = "classic";
  rerender(<ViewportLookSync />);
  expect(meta.content).toContain("initial-scale=0.85");
});
