"use client";

import { useState } from "react";
import Link from "next/link";
import { useAtomValue } from "jotai";
import { isLoggedInAtom } from "@/store";
import AppHousing from "@/components/custom/app/AppHousing";
import { callClassmates, classmatesSemester, ClassmatesError } from "@/lib/ffcsClassmates";
import { PRIMARY_BUTTON } from "@/lib/uiTokens";

const SEMESTER = classmatesSemester("winter-2026-2027")!;

/**
 * Friend Finder has closed (owner, 2026-12-28). This page stays while the
 * server still holds listings, so people can delete theirs.
 */
export default function FriendFinderPageView() {
  const isLoggedIn = useAtomValue(isLoggedInAtom);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setState("busy");
    setError(null);
    try {
      await callClassmates(SEMESTER, { op: "leave" });
      setState("done");
    } catch (err) {
      setError(err instanceof ClassmatesError ? err.message : "Couldn't remove your listing. Try again.");
      setState("idle");
    }
  };

  return (
    <AppHousing route="friend_finder" semester={SEMESTER}>
      <main className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center gap-4 px-4 py-8">
        <h1 className="font-display text-2xl font-bold text-text-heading">Friend Finder has closed</h1>
        <p className="text-sm text-text-primary">
          You can no longer share or look up classes. If you shared yours, delete them from our server here.
        </p>
        {state === "done" ? (
          <p role="status" className="text-sm font-semibold text-success-foreground">
            Your listing is removed.
          </p>
        ) : isLoggedIn ? (
          <button
            type="button"
            onClick={() => void remove()}
            disabled={state === "busy"}
            className={`justify-center ${PRIMARY_BUTTON}`}
          >
            {state === "busy" ? "Removing…" : "Remove my listing"}
          </button>
        ) : (
          <Link href="/?signin=1&open=friend-finder" className={`justify-center ${PRIMARY_BUTTON}`}>
            Sign in to remove my listing
          </Link>
        )}
        {error ? (
          <p role="alert" className="text-sm text-danger-foreground">
            {error}
          </p>
        ) : null}
        <Link href="/" className="text-sm font-semibold text-primary underline">
          Back to AmazeCC
        </Link>
      </main>
    </AppHousing>
  );
}
