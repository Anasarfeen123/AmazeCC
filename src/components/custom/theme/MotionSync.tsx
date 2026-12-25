"use client";

import { useEffect } from "react";
import { useAtomValue } from "jotai";
import { settingsAtom } from "@/store/settingsAtoms";

/** "Reduce animations" → `data-motion="reduced"` on <html> (rules in brand.css). */
export default function MotionSync() {
  const reduce = useAtomValue(settingsAtom)?.reduceMotion === true;
  useEffect(() => {
    if (reduce) document.documentElement.dataset.motion = "reduced";
    else delete document.documentElement.dataset.motion;
  }, [reduce]);
  return null;
}
