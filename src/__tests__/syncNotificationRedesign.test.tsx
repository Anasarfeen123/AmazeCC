import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import SyncNotification from "../components/custom/shared/SyncNotification";
import type { SyncMode } from "@/lib/sync-engine/sync-modes";
import * as vtopHealth from "@/lib/vtopHealth";
import * as syncSession from "@/lib/sync-engine/sync-session";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.style.overflow = "";
});

const sampleModes: SyncMode[] = [
  {
    id: "quick",
    label: "Quick Sync",
    description: "Attendance and marks",
    builtIn: true,
    steps: [{ op: "attendanceMarks" }],
  },
  {
    id: "full",
    label: "Full Sync",
    description: "Everything",
    builtIn: true,
    steps: [{ op: "attendanceMarks" }, { op: "core" }],
  },
];

describe("SyncNotification Redesign", () => {
  // The minimized bar is the default now — expand before asserting on the
  // sheet's contents.
  const expand = () => {
    fireEvent.click(screen.getByTitle(/show sync details/i));
  };

  it("renders active session with hero progress and milestones", () => {
    const onDismiss = vi.fn();
    render(
      <SyncNotification
        active={true}
        progress={45}
        message={"Logging in to VTOP...\nFetching attendance records..."}
        onDismiss={onDismiss}
        modeId="quick"
        defaultModeId="quick"
        modes={sampleModes}
      />,
    );
    expand();

    // Headline derived from latest log line
    expect(screen.getAllByText(/Fetching attendance records/i).length).toBeGreaterThan(0);
    // The percentage shows in the hero and in the minimized bar behind it.
    expect(screen.getAllByText("45%").length).toBeGreaterThan(0);

    // Mode Chip (the exiting minimized pill can linger in the DOM)
    expect(screen.getAllByText("Quick Sync").length).toBeGreaterThan(0);

    // Milestones
    expect(screen.getByText("Sign in to VTOP")).toBeDefined();
    expect(screen.getByText("Attendance and timetable")).toBeDefined();
    expect(screen.getByText("Marks and grades")).toBeDefined();
    expect(screen.getByText("Save on this device")).toBeDefined();

    // Cancel (the pill and the sheet both carry one; the sheet's is last).
    // Colour classes changed with the brand redesign, so assert behaviour.
    const cancelBtns = screen.getAllByRole("button", { name: /cancel sync/i });
    const cancelBtn = cancelBtns.at(-1)!;
    fireEvent.click(cancelBtn);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("runs in the background from a big button", () => {
    render(<SyncNotification active={true} progress={25} message="Running sync..." onDismiss={vi.fn()} />);
    expand();
    expect(screen.getByRole("button", { name: /keep using the app/i })).toBeDefined();
  });

  it("says how far the run is to screen readers", () => {
    render(<SyncNotification active={true} progress={45} message="Running sync..." onDismiss={vi.fn()} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("45");
  });

  it("toggles the diagnostics console log drawer", () => {
    render(
      <SyncNotification
        active={true}
        progress={50}
        message={"✅ Captcha validated\n⏳ Fetching timetable..."}
        onDismiss={vi.fn()}
      />,
    );
    expand();

    const diagnosticsBtn = screen.getByRole("button", { name: /^details$/i });
    expect(diagnosticsBtn).toBeDefined();

    // Initially console is collapsed; first line is not rendered
    expect(screen.queryByText(/Captcha validated/i)).toBeNull();

    // Click to expand
    fireEvent.click(diagnosticsBtn);
    expect(screen.getByText(/Captcha validated/i)).toBeDefined();
    expect(screen.getAllByText(/Fetching timetable/i).length).toBeGreaterThanOrEqual(1);
  });

  it("allows switching mode from header mode chip", () => {
    const onSelectMode = vi.fn();
    render(
      <SyncNotification
        active={true}
        progress={10}
        message="Starting sync..."
        onDismiss={vi.fn()}
        modeId="quick"
        modes={sampleModes}
        onSelectMode={onSelectMode}
      />,
    );
    expand();

    fireEvent.click(screen.getByRole("button", { name: /sync mode/i }));

    // Dropdown reveals other modes
    fireEvent.click(screen.getByRole("option", { name: /full sync/i }));
    expect(onSelectMode).toHaveBeenCalledWith("full");
  });

  it("supports minimize to mobile capsule dock and expand", () => {
    render(
      <SyncNotification
        active={true}
        progress={30}
        message="Running checks..."
        onDismiss={vi.fn()}
        modeLabel="VTOP Sync"
      />,
    );

    expand();

    const minimizeBtn = screen.getByTitle(/run in background/i);
    fireEvent.click(minimizeBtn);

    // Minimized pill expand button appears
    const expandBtn = screen.getByTitle(/show sync details/i);
    expect(expandBtn).toBeDefined();

    // Click expand — the exiting pill may linger in the DOM during its exit
    // animation, so target the expanded sheet's Cancel Sync button by text.
    fireEvent.click(expandBtn);
    expect(screen.getByText("Cancel sync")).toBeDefined();
  });

  it("occupies full screen of the bottom sheet modal on error like offline notice", async () => {
    render(
      <SyncNotification
        active={true}
        progress={100}
        outcome="error"
        message="Connection failed\nServer timed out"
        onDismiss={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    // Full screen error takeover title once reachability completes
    await waitFor(() => {
      expect(screen.getByText("Sync failed")).toBeDefined();
    });
    expect(screen.getByRole("button", { name: /try again/i })).toBeDefined();
    // The minimized bar can still be fading out with its own Close.
    expect(screen.getAllByRole("button", { name: /^close$/i }).length).toBeGreaterThan(0);

    // Mode chip and progress bar are NOT rendered in full-screen error takeover
    expect(screen.queryByTitle(/run in background/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /sync mode/i })).toBeNull();
  });

  it("pings vtopcc.vit.ac.in directly and reports 'VTOP is Down' when all APIs fail and ping fails", async () => {
    // Mock pingVtopDirectly to resolve false (VTOP unreachable)
    const pingSpy = vi.spyOn(vtopHealth, "pingVtopDirectly").mockResolvedValue(false);

    render(
      <SyncNotification
        active={true}
        progress={100}
        outcome="error"
        message="AmazeCC API failed\nUniCC fallback also failed\nFailed to fetch"
        onDismiss={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(pingSpy).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(screen.getByText("VTOP is down")).toBeDefined();
    });

    expect(screen.getByText(/did not respond/i)).toBeDefined();
    expect(screen.getByRole("link", { name: /check vtop/i })).toBeDefined();
  });

  it("cancels sync mid-flight and displays full-screen VTOP is Down when vtopcc is detected down", async () => {
    const pingSpy = vi.spyOn(vtopHealth, "pingVtopDirectly").mockResolvedValue(false);
    const closeSpy = vi.spyOn(syncSession, "closeSyncSession");

    render(
      <SyncNotification
        active={true}
        progress={35}
        outcome={null}
        message="Connecting...\nAmazeCC API failed\nFailed to fetch"
        onDismiss={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(pingSpy).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(closeSpy).toHaveBeenCalledWith(4000, "error");
    });

    await waitFor(() => {
      expect(screen.getByText("VTOP is down")).toBeDefined();
    });

    // Verify it occupies full screen: Retry Sync and Check VTOP buttons present
    expect(screen.getByRole("link", { name: /check vtop/i })).toBeDefined();
    expect(screen.getByRole("button", { name: /try again/i })).toBeDefined();
  });

  it("directly displays bold 'VTOP is Down' without diagnostics chevron and allows user dismissal", async () => {
    const onDismiss = vi.fn();
    render(
      <SyncNotification
        active={true}
        progress={0}
        outcome="error"
        message="VTOP is down (vtopcc.vit.ac.in unreachable) — sync cancelled"
        onDismiss={onDismiss}
      />,
    );

    // Directly shows bold VTOP is Down
    expect(screen.getByText("VTOP is down")).toBeDefined();

    // Diagnostics chevron and log accordion are completely omitted
    expect(screen.queryByRole("button", { name: /^details$/i })).toBeNull();

    // User can dismiss the error directly
    const dismissBtn = screen.getByRole("button", { name: /^close$/i });
    expect(dismissBtn).toBeDefined();
    fireEvent.click(dismissBtn);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("keeps the log closed after a failure, and lets it be opened and closed", async () => {
    vi.spyOn(vtopHealth, "pingVtopDirectly").mockResolvedValue(true);
    render(<SyncNotification active progress={40} outcome="error" message="❌ Server timed out" onDismiss={vi.fn()} />);
    await waitFor(() => expect(screen.getByText("Sync failed")).toBeDefined());
    const details = screen.getByRole("button", { name: /^details$/i });
    expect(screen.queryByText("Server timed out")).toBeNull();
    fireEvent.click(details);
    expect(screen.getByText("Server timed out")).toBeDefined();
    fireEvent.click(details);
    expect(screen.queryByText("Server timed out")).toBeNull();
  });

  it("offers a password update only for a wrong password", async () => {
    vi.spyOn(vtopHealth, "pingVtopDirectly").mockResolvedValue(true);
    const onChangePassword = vi.fn();
    render(
      <SyncNotification
        active
        progress={10}
        outcome="error"
        message="❌ Invalid username or password"
        onDismiss={vi.fn()}
        onChangePassword={onChangePassword}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: /update my password/i }));
    expect(onChangePassword).toHaveBeenCalledTimes(1);
  });
});
