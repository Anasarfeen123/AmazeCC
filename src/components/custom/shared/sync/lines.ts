export type LineStatus = "success" | "error" | "pending" | "info" | "loading";

/** Split one log line into its words and what its mark means. */
export function parseLogLine(line: string, isLast: boolean): { text: string; status: LineStatus } {
  const status: LineStatus = line.includes("✅")
    ? "success"
    : line.includes("❌")
      ? "error"
      : line.includes("⏳")
        ? "pending"
        : line.includes("📝")
          ? "info"
          : isLast
            ? "loading"
            : "info";
  return { text: cleanLogLine(line), status };
}

export function cleanLogLine(line: string): string {
  return line
    .replace(/✅|✔️|❌|⏳|📝|☐/g, "")
    .trim()
    .replace(/^[-•*]\s*/, "")
    .trim();
}

export type StepStatus = "done" | "active" | "waiting" | "error";

export interface SyncStep {
  label: string;
  status: StepStatus;
}

/** The four parts of a sync, worked out from how far the run is. */
export function syncSteps(progress: number, message: string, signInFailed: boolean, finished: boolean): SyncStep[] {
  const signedIn = progress >= 20 || /logged in|captcha/i.test(message);
  const classes = progress >= 60 || /(attendance|timetable).*complete/i.test(message);
  const marks = progress >= 85 || /(marks|grades).*complete/i.test(message);
  const saved = progress >= 100 || finished;
  const step = (label: string, done: boolean, started: boolean): SyncStep => ({
    label,
    status: done ? "done" : started ? "active" : "waiting",
  });
  return [
    signInFailed ? { label: "Sign in to VTOP", status: "error" } : step("Sign in to VTOP", signedIn, true),
    step("Attendance and timetable", classes, progress >= 20),
    step("Marks and grades", marks, progress >= 60),
    step("Save on this device", saved, progress >= 85),
  ];
}
