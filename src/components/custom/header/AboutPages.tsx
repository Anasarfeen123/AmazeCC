"use client";

import { useEffect } from "react";
import { useOverlayBack } from "@/lib/overlayStack";
import type { AboutSubpage } from "./AboutBody";
import ChangelogModal from "./ChangelogModal";
import HallOfFameModal from "./HallOfFameModal";
import HowItWorks from "./HowItWorks";
import TeamModal from "./TeamModal";

const PAGES = { howItWorks: HowItWorks, changelog: ChangelogModal, team: TeamModal, hallOfFame: HallOfFameModal };

/**
 * A page opened from About. The About tab and Settings → About both show it in
 * place of themselves, and the phone's back button closes it.
 */
export default function AboutPages({ page, onClose }: { page: Exclude<AboutSubpage, "main">; onClose: () => void }) {
  useOverlayBack("about-page", true, onClose);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);
  const Page = PAGES[page];
  return <Page handleClose={onClose} />;
}
