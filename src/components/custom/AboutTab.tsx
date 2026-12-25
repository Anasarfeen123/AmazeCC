"use client";
import { useState } from "react";
import { PageShell } from "./shared/primitives";
import AboutBody, { type AboutSubpage } from "./header/AboutBody";
import AboutPages from "./header/AboutPages";

/** About & Resources. The body is shared with Settings → About; see `AboutBody`. */
export default function AboutTab() {
  const [page, setPage] = useState<AboutSubpage>("main");
  if (page !== "main") return <AboutPages page={page} onClose={() => setPage("main")} />;

  return (
    <PageShell
      eyebrow="AmazeCC"
      title="About & Resources"
      subtitle="How it works, help, privacy and the people behind it"
    >
      <AboutBody setActiveSubpage={setPage} />
    </PageShell>
  );
}
