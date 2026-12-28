import { Suspense } from "react";
import type { Metadata } from "next";
import FriendFinderPageView from "./FriendFinderPageView";

export const metadata: Metadata = {
  title: "Friend Finder has closed - AmazeCC",
  description: "Friend Finder has closed. Remove your shared classes here.",
};

export default function FriendFinderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface-secondary dark:bg-[#03060F] flex items-center justify-center text-sm text-text-muted">
          Loading Friend Finder…
        </div>
      }
    >
      <FriendFinderPageView />
    </Suspense>
  );
}
