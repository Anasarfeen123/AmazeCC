import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import AppLockGate from "../components/custom/app/AppLockGate";

vi.mock("@/lib/appLock", () => ({
  AppLockError: class extends Error {},
  getAppLockState: () => "locked",
  subscribeAppLock: () => () => {},
  unlockApp: async () => {
    throw new Error("cancelled");
  },
  watchForAway: () => () => {},
}));
afterEach(cleanup);
it("keeps the app content hidden while the latest app lock is locked", () => {
  render(
    <AppLockGate>
      <p>private app content</p>
    </AppLockGate>,
  );
  expect(screen.getByText("AmazeCC is locked")).toBeTruthy();
  expect(screen.queryByText("private app content")).toBeNull();
});
