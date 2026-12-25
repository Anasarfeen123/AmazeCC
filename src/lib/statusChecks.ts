/** What the status page checked, and what it means for the student. */
export type CheckState = "checking" | "up" | "slow" | "down";
export interface Check {
  state: CheckState;
  ms?: number;
}

export interface StatusChecks {
  online: boolean;
  main: Check;
  backup: Check;
  vtop: Check;
}

export interface Verdict {
  level: "checking" | "good" | "partly" | "bad";
  title: string;
  text: string;
  /** What to do about it. Empty when there is nothing to do. */
  steps: string[];
}

const SAVED = "Your saved timetable, attendance and marks still open.";

/** The first problem that matters, in the order it would stop a sync. */
export function statusVerdict({ online, main, backup, vtop }: StatusChecks): Verdict {
  if (!online)
    return {
      level: "bad",
      title: "You're offline",
      text: `This device has no internet. ${SAVED}`,
      steps: [
        "Check your Wi-Fi or mobile data.",
        "On campus Wi-Fi, open any website to see if it asks you to sign in.",
      ],
    };
  // Wait for all three, so the headline never flips from bad to good while you read it.
  if ([main, backup, vtop].some((c) => c.state === "checking"))
    return { level: "checking", title: "Checking…", text: "This takes a few seconds.", steps: [] };

  const serversDown = main.state === "down" && backup.state === "down";
  if (serversDown && vtop.state === "down")
    return {
      level: "bad",
      title: "Nothing is answering",
      text: `AmazeCC and VTOP both didn't answer, so the problem may be your connection. ${SAVED}`,
      steps: ["Open another website to test your internet.", "Switch between Wi-Fi and mobile data, then check again."],
    };
  if (vtop.state === "down")
    return {
      level: "bad",
      title: "VTOP isn't answering",
      text: `Nothing can sync until VIT's site is back. ${SAVED}`,
      steps: [
        "Try again in a while. VTOP is often busy around results and course registration.",
        "You don't need to sign out or change your password.",
      ],
    };
  if (serversDown)
    return {
      level: "bad",
      title: "AmazeCC's servers aren't answering",
      text: `Syncing has to wait. ${SAVED}`,
      steps: [
        "Try again in a few minutes.",
        "If you need something right now, open VTOP itself.",
        "Still down after an hour? Tell us in the WhatsApp community.",
      ],
    };
  if (main.state === "down")
    return {
      level: "partly",
      title: "Working on the backup server",
      text: "The main server isn't answering. AmazeCC uses the backup by itself, so syncing may only be slower.",
      steps: ["You don't need to change anything."],
    };
  if (main.state === "slow" || vtop.state === "slow")
    return {
      level: "partly",
      title: main.state === "slow" ? "Working, but slow" : "VTOP is slow",
      text: "Syncing works. It may take longer than usual.",
      steps: ["If a sync stops, wait a minute and try once more."],
    };
  // The backup alone being down changes nothing for the student.
  return {
    level: "good",
    title: "Everything is working",
    text:
      backup.state === "down"
        ? "You can sync as usual. Only the spare server isn't answering, and nobody needs it right now."
        : "You can sync as usual.",
    steps: [],
  };
}

/** "480 ms", "2.4 s". */
export const formatPing = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
