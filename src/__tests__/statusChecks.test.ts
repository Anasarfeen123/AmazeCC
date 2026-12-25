import { describe, expect, it } from "vitest";
import { formatPing, statusVerdict, type CheckState, type StatusChecks } from "@/lib/statusChecks";

const all = (main: CheckState, backup: CheckState, vtop: CheckState, online = true): StatusChecks => ({
  online,
  main: { state: main },
  backup: { state: backup },
  vtop: { state: vtop },
});

describe("statusVerdict", () => {
  it.each([
    [all("up", "up", "up"), "good", "Everything is working"],
    [all("up", "down", "up"), "good", "Everything is working"],
    [all("down", "up", "up"), "partly", "Working on the backup server"],
    [all("slow", "up", "up"), "partly", "Working, but slow"],
    [all("up", "up", "slow"), "partly", "VTOP is slow"],
    [all("down", "down", "up"), "bad", "AmazeCC's servers aren't answering"],
    [all("up", "up", "down"), "bad", "VTOP isn't answering"],
    [all("down", "down", "down"), "bad", "Nothing is answering"],
    [all("up", "up", "up", false), "bad", "You're offline"],
    [all("down", "checking", "up"), "checking", "Checking…"],
  ] as const)("%o is %s: %s", (checks, level, title) => {
    expect(statusVerdict(checks)).toMatchObject({ level, title });
  });

  it("gives something to do whenever something is wrong", () => {
    for (const bad of [all("down", "down", "up"), all("up", "up", "down"), all("up", "up", "up", false)])
      expect(statusVerdict(bad).steps.length).toBeGreaterThan(0);
  });
});

it("writes long waits in seconds", () => {
  expect(formatPing(480)).toBe("480 ms");
  expect(formatPing(2430)).toBe("2.4 s");
});
