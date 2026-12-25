import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AboutTab from "../components/custom/AboutTab";

vi.mock("../components/custom/dashboard/DashboardNavigator", () => ({
  useDashboardNavigator: () => ({ setActiveTab: vi.fn() }),
}));

beforeEach(() => {
  window.scrollTo = vi.fn() as never;
});

describe("About", () => {
  it("opens How AmazeCC works in place of About, and comes back", () => {
    render(<AboutTab />);
    fireEvent.click(screen.getByRole("button", { name: /How AmazeCC works/ }));
    expect(screen.getByRole("heading", { name: "How AmazeCC works" })).toBeTruthy();
    expect(screen.queryByText("Help and feedback")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /back/i }));
    expect(screen.getByText("Help and feedback")).toBeTruthy();
  });
});
