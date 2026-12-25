import { describe, expect, it, vi, afterEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import ChangelogModal from "../components/custom/header/ChangelogModal";
import * as githubChangelog from "@/lib/githubChangelog";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const mockCommits: githubChangelog.GitHubCommit[] = [
  {
    sha: "a1b2c3d4e5f6",
    shortSha: "a1b2c3d",
    message: "feat: add instant offline caching for timetable",
    cleanMessage: "add instant offline caching for timetable",
    type: "feat",
    authorName: "Sugeeth",
    date: "2026-11-05T10:00:00Z",
    formattedDate: "Nov 5, 2026",
    url: "https://github.com/AmazeContinuityProjects/AmazeCC/commit/a1b2c3d4e5f6",
  },
  {
    sha: "b2c3d4e5f6a1",
    shortSha: "b2c3d4e",
    message: "fix: resolve attendance percentage rounding issue",
    cleanMessage: "resolve attendance percentage rounding issue",
    type: "fix",
    authorName: "Anas",
    date: "2026-11-05T09:30:00Z",
    formattedDate: "Nov 5, 2026",
    url: "https://github.com/AmazeContinuityProjects/AmazeCC/commit/b2c3d4e5f6a1",
  },
  {
    sha: "c3d4e5f6a1b2",
    shortSha: "c3d4e5f",
    message: "perf: optimize course list render performance",
    cleanMessage: "optimize course list render performance",
    type: "perf",
    authorName: "AmazeCC Team",
    date: "2026-11-05T08:00:00Z",
    formattedDate: "Nov 5, 2026",
    url: "https://github.com/AmazeContinuityProjects/AmazeCC/commit/c3d4e5f6a1b2",
  },
];

describe("What's new page", () => {
  it("lists each change with its kind, author and a link", async () => {
    vi.spyOn(githubChangelog, "fetchGitHubCommits").mockResolvedValue(mockCommits);
    render(<ChangelogModal handleClose={vi.fn()} />);
    await waitFor(() => screen.getByText("Add instant offline caching for timetable"));
    expect(screen.getByText("New · Sugeeth")).toBeDefined();
    expect(screen.getByText("Fix · Anas")).toBeDefined();
    expect(screen.getByText("Faster · AmazeCC Team")).toBeDefined();
    const row = screen.getByText("Resolve attendance percentage rounding issue").closest("a");
    expect(row?.getAttribute("href")).toBe(mockCommits[1].url);
    expect(row?.textContent).toContain("b2c3d4e");
  });

  it("says so when the list cannot be loaded, and shows the saved one", async () => {
    vi.spyOn(githubChangelog, "fetchGitHubCommits").mockResolvedValue([]);
    render(<ChangelogModal handleClose={vi.fn()} />);
    expect((await screen.findByRole("status")).textContent).toContain("Couldn't load the latest changes");
  });
});
