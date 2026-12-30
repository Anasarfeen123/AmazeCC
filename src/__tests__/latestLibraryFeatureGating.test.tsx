import { cleanup, render, screen } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, expect, it, vi } from "vitest";
import LatestAppLibraryPortal from "../components/custom/header/LatestAppLibraryPortal";

const testState = vi.hoisted(() => ({ decisions: {} as Record<string, { enabled: boolean }> }));
vi.mock("@/lib/designSystem/useDesignSystem", () => ({
  useDesignSystemId: () => "neobrutalism",
  useFeatureDecisions: () => testState.decisions,
}));
afterEach(() => {
  cleanup();
  testState.decisions = {};
});
it("removes a disabled feature from the redesign app library", async () => {
  const props = {
    open: true,
    onClose: vi.fn(),
    settings: {},
    selectTab: vi.fn(),
    isHosteller: true,
    residentialStatus: "hosteller",
  };
  const { rerender } = render(
    <Provider>
      <LatestAppLibraryPortal {...props} />
    </Provider>,
  );
  expect(await screen.findByText("Mess Menu")).toBeTruthy();
  testState.decisions = { "mess-menu": { enabled: false } };
  rerender(
    <Provider>
      <LatestAppLibraryPortal {...props} settings={{}} />
    </Provider>,
  );
  expect(screen.queryByText("Mess Menu")).toBeNull();
});
