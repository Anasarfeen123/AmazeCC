"use client";

import { useEffect } from "react";
import { useDesignSystemId } from "@/lib/designSystem/useDesignSystem";

/** Match the original redesign and UniCC mobile scale without changing the Classic look. */
export default function ViewportLookSync() {
  const designSystem = useDesignSystemId();
  useEffect(() => {
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (viewport)
      viewport.content = `width=device-width, initial-scale=${designSystem === "neobrutalism" || designSystem === "minimalist" ? "1" : "0.85"}, viewport-fit=cover`;
  }, [designSystem]);
  return null;
}
