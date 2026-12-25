"use client";
import { useEffect, useState } from "react";
import { Loader2, RefreshCcw } from "lucide-react";
import buildInfo from "@/data/buildInfo.json";
import BrandLogo from "../shared/BrandLogo";
import { ACTION_BUTTON } from "./settings/SettingBox";

/**
 * Version and updates, at the top of About.
 *
 * The version is the commit id the running copy was cut from, from the
 * generated `buildInfo.json` (`scripts/generate-build-info.js`), the same id
 * the changelog and the commit chips use.
 */
const buildDate = new Date(`${buildInfo.date}T00:00:00`);

type Check = "" | "checking" | "latest" | "found" | "failed" | "none";

const CHECK_TEXT: Record<Exclude<Check, "" | "checking">, string> = {
  latest: "You have the latest version.",
  found: "New version found. Reload when it asks you to.",
  failed: "Couldn't check. See if you are online, then try again.",
  none: "This browser gets the newest version each time you open AmazeCC.",
};

export function AboutSection() {
  const [check, setCheck] = useState<Check>("");

  const checkForUpdates = async () => {
    setCheck("checking");
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (!reg) return setCheck("none");
      await reg.update();
      setCheck(reg.installing || reg.waiting ? "found" : "latest");
    } catch {
      setCheck("failed");
    }
  };

  useEffect(() => {
    if (check === "" || check === "checking" || check === "found") return;
    const id = window.setTimeout(() => setCheck(""), 6000);
    return () => window.clearTimeout(id);
  }, [check]);

  return (
    <section
      aria-label="AmazeCC"
      className="rounded-[18px] border-[3px] border-border-ink bg-surface p-5 shadow-brutal-lg sm:p-6"
    >
      <BrandLogo size="xl" />
      <p className="mt-3 max-w-lg text-base leading-relaxed text-text-primary">
        Your VIT Chennai attendance, marks, timetable and campus tools in one place. Free, open source and made by
        students.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="text-sm text-text-muted">
          Version <span className="font-mono font-bold text-text-primary">#{buildInfo.commitHash}</span>
          <span className="block">
            from {buildDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </span>
        </p>
        <button
          type="button"
          onClick={checkForUpdates}
          disabled={check === "checking"}
          className={`${ACTION_BUTTON} bg-primary text-primary-foreground`}
        >
          {check === "checking" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <RefreshCcw className="h-4 w-4" aria-hidden />
          )}
          {check === "checking" ? "Checking" : "Check for updates"}
        </button>
      </div>
      <p role="status" className="mt-3 text-sm font-semibold text-text-primary empty:hidden">
        {check && check !== "checking" ? CHECK_TEXT[check] : ""}
      </p>
    </section>
  );
}
