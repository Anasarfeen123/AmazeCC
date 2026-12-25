/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import LaundryDisplay from "@/components/custom/hostel/LaundryDisplay";
import LeaveDisplay from "@/components/custom/hostel/LeaveDisplay";
import MessDisplay from "@/components/custom/hostel/MessDisplay";

const host = (over = {}) => ({
  hostelInfo: { isHosteller: true, gender: "Male", blockName: "A BLOCK", roomNo: "405", messInfo: "Non-Veg", ...over },
});

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 10, 12) });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => ({
      json: async () =>
        String(url).includes("-L.json")
          ? {
              list: [
                { Date: "3", RoomNumber: "401-420" },
                { Date: "12", RoomNumber: "501-520" },
                { Date: "18", RoomNumber: "401-420" },
              ],
            }
          : { list: [] },
    })),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("laundry", () => {
  it("says the next day for the student's room, and what a tapped day is for", async () => {
    render(<LaundryDisplay hostelData={host()} />);
    expect(await screen.findByText("Next: 18 Dec")).toBeTruthy();
    expect(screen.getByText(/This month: 3, 18 Dec/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "12 Dec" }));
    expect(screen.getByText("Rooms 501-520")).toBeTruthy();
  });

  it("asks for the block when VTOP's block has no list", () => {
    render(<LaundryDisplay hostelData={host({ blockName: "B4 BLOCK" })} />);
    expect(screen.getByText("Pick your block above to see your days.")).toBeTruthy();
  });
});

describe("mess menu", () => {
  it("opens on non-veg however VTOP spells it", async () => {
    render(<MessDisplay hostelData={host()} />);
    await waitFor(() =>
      expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes("VITC-M-N.json"))).toBe(true),
    );
    expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes("VITC-M-V.json"))).toBe(false);
  });
});

describe("leave and outings", () => {
  const leave = (over = {}) => ({
    leaveId: "L1",
    leaveType: "HOME TOWN",
    visitPlace: "Lakeview",
    reason: "Family",
    from: "06-SEP-2026 15:00",
    to: "23-SEP-2026 21:00",
    status: "REQUEST APPROVED",
    ...over,
  });

  it("splits what is coming up, waiting and past, with readable dates", () => {
    render(
      <LeaveDisplay
        handleHostelDetailsFetch={() => {}}
        leaveData={[leave(), leave({ leaveId: "L2", from: "10-DEC-2026", to: "10-DEC-2026", leaveType: "OUTING" })]}
      />,
    );
    expect(screen.getByText("6 Sep, 3:00 PM to 23 Sep, 9:00 PM")).toBeTruthy();
    expect(screen.getByText("10 Dec to 10 Dec")).toBeTruthy();
    expect(screen.queryByText("No leave or outing coming up.")).toBeNull();
    expect(screen.getByText("Earlier")).toBeTruthy();
  });

  it("lets a student with no leave yet apply for one", () => {
    render(<LeaveDisplay handleHostelDetailsFetch={() => {}} leaveData={[]} />);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByText("Apply for leave or outing")).toBeTruthy();
  });
});
