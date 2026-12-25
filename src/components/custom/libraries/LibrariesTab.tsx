"use client";

import type { Loan } from "@/lib/libraries/koha";
import { daysUntil, dueWords } from "./BorrowedBooks";
import AccountScreen from "./AccountScreen";
import { LOANS_EVENT, libraryCheckedAt, savedLoans, signInToLibrary, signOutOfLibrary } from "@/lib/libraries/account";
import { plainErrorMessage } from "@/lib/plainError";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ChevronRight, Layers, Library, Receipt, RefreshCcw, Search } from "lucide-react";
import { runPageSync } from "@/lib/sync-engine/single-sync";
import { getTypedStorageItem, storage } from "@/lib/storage";
import BottomSheet from "../shared/BottomSheet";
import {
  IconButton,
  InsightCarousel,
  ListRowText,
  PageShell,
  useCarousel,
  type InsightSlide,
} from "../shared/primitives";
import CatalogSearch from "./CatalogSearch";
import DuesView from "./DuesView";
import { useCarouselAutoplayPolicy } from "../tasks/useCarouselAutoplayPolicy";
import { DEMO_DUES, demoLoans, DEMO_PATRON_PAGES } from "@/lib/libraries/demo";
import {
  computeDuesTotals,
  hasPatronData,
  type PatronPage,
  type PatronPages,
  vtopDues,
  type LibraryDueResponse,
} from "@/lib/libraries/koha";
import {
  CHIP,
  FOCUS_RING,
  ICON_WELL,
  LIST_ROW,
  LIST_SHELL,
  SECTION_CHIP,
  TILE,
  TONE_BADGE,
  TONE_ICON_TILE,
  TONE_TEXT,
} from "@/lib/libraries/ui";

interface Creds {
  cookies: string[];
  authorizedID: string;
  csrf: string;
}

interface LibrariesTabProps {
  loginToVTOP: () => Promise<Creds>;
  onBack?: () => void;
}

type Screen = "landing" | "account" | "dues";

/** Catalog lives in a sheet, not a screen, but it still appears in the list. */
type SectionId = Exclude<Screen, "landing"> | "catalog";

interface SectionMeta {
  id: SectionId;
  title: string;
  desc: string;
  icon: React.ElementType;
}

// Destinations, not states: a uniform neutral well and a monochrome glyph.
const SECTIONS: SectionMeta[] = [
  {
    id: "catalog",
    title: "Search books",
    desc: "By title, author, subject or ISBN",
    icon: Search,
  },
  {
    id: "account",
    title: "Your account",
    desc: "Books you have, due dates, charges and history",
    icon: Library,
  },
  {
    id: "dues",
    title: "Library dues",
    desc: "Late books and money owed, from VTOP",
    icon: Receipt,
  },
];

// ── shared bits ───────────────────────────────────────────────────────
function countRows(page?: PatronPage): number {
  return (page?.tables || []).reduce((s, t) => s + (t.rows?.length || 0), 0);
}

// ── main component ────────────────────────────────────────────────────
export default function LibrariesTab({ loginToVTOP, onBack }: LibrariesTabProps) {
  const [creds, setCreds] = useState<Creds | null>(null);
  const [screen, setScreen] = useState<Screen>("landing");
  const [refreshKey, setRefreshKey] = useState(0);

  // Catalog is a bottom sheet rather than a screen: it is a focused task, and
  // the sheet is portalled above the nav bar so no nav clearance is reserved.
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogSeed, setCatalogSeed] = useState("");

  // Catalog facts surfaced on the landing
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogQuery, setCatalogQuery] = useState("");

  // Dues headline
  // Null until VTOP has told us, so the page never says "Clear" without knowing.
  const [dues, setDues] = useState<{ owed: number; late: number } | null>(null);

  // Patron account
  const [patronPages, setPatronPages] = useState<PatronPages | null>(null);
  const [patronInfo, setPatronInfo] = useState<Record<string, string> | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loans, setLoans] = useState<Loan[] | null>(null);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  useEffect(() => {
    const read = () => {
      setLoans(savedLoans());
      setCheckedAt(libraryCheckedAt());
    };
    window.addEventListener(LOANS_EVENT, read);
    return () => window.removeEventListener(LOANS_EVENT, read);
  }, []);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [card, setCard] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    loginToVTOP()
      .then(setCreds)
      .catch(() => {});
  }, [loginToVTOP]);

  const isDemo = creds?.authorizedID === "DEMO123";

  // Cached patron snapshot so the landing has something to show before login
  useEffect(() => {
    if (isDemo) {
      setPatronPages(DEMO_PATRON_PAGES);
      setLoans(demoLoans());
      setCheckedAt(Date.now());
      return;
    }
    try {
      setLoans(savedLoans());
      setCheckedAt(libraryCheckedAt());
      const savedPages = getTypedStorageItem("koha_patron_pages");
      if (savedPages) setPatronPages(savedPages);
      const savedCard = getTypedStorageItem("koha_card");
      if (savedCard) setCard(savedCard);
      const savedPass = getTypedStorageItem("koha_password");
      if (savedPass) setPassword(savedPass);
    } catch {}
  }, [isDemo]);

  const login = useCallback(async () => {
    if (!isDemo && (!card.trim() || !password.trim())) return;
    setLoginBusy(true);
    setLoginError(null);
    try {
      if (isDemo) {
        await new Promise((r) => setTimeout(r, 300));
        setPatronPages(DEMO_PATRON_PAGES);
        setLoans(demoLoans());
        setCheckedAt(Date.now());
        setPatronInfo({
          name: "Demo Student",
          cardnumber: "22BCE1234",
          category: "Undergraduate",
          library: "Central Library",
        });
        setLoggedIn(true);
        return;
      }

      const account = await signInToLibrary({ card: card.trim(), password });
      setPatronPages(account.pages);
      setPatronInfo(account.info);
      setLoggedIn(true);
    } catch (e: any) {
      setLoginError(plainErrorMessage(e, "Could not reach the library system."));
    } finally {
      setLoginBusy(false);
    }
  }, [card, password, isDemo]);

  const logout = useCallback(() => {
    setLoggedIn(false);
    setPatronInfo(null);
    setPatronPages(null);
    setLoans(null);
    setLoginError(null);
    if (isDemo) return;
    signOutOfLibrary();
    setPassword("");
  }, [isDemo]);

  const openCatalog = useCallback(
    (reuseLastQuery = false) => {
      setCatalogSeed(reuseLastQuery ? catalogQuery : "");
      setCatalogOpen(true);
    },
    [catalogQuery],
  );

  // ── derived headline figures ───────────────────────────────────────
  const chargeTotals = useMemo(() => computeDuesTotals(patronPages?.charges), [patronPages]);
  const chargeCount = countRows(patronPages?.charges);
  const checkoutCount = countRows(patronPages?.checkouts);
  const historyCount = countRows(patronPages?.history);
  const accountConnected = hasPatronData(patronPages);

  const slides = useMemo(() => {
    const list: {
      id: string;
      title: string;
      headline: string;
      subline: string;
      badge: string;
      tone: string;
      onClick: () => void;
    }[] = [];

    list.push({
      id: "account",
      title: "Library account",
      headline: accountConnected ? "Linked" : "Not linked",
      subline: accountConnected
        ? `${chargeCount} ${chargeCount === 1 ? "charge" : "charges"} · ${checkoutCount} ${checkoutCount === 1 ? "checkout" : "checkouts"}`
        : "Sign in to sync charges and history",
      badge: accountConnected ? "Synced" : "Sign in",
      tone: accountConnected ? "emerald" : "zinc",
      onClick: () => setScreen("account"),
    });

    if (loans && loans.length > 0) {
      const days = daysUntil(loans[0].due);
      list.push({
        id: "loans",
        title: "Books you have",
        headline: String(loans.length),
        subline: `${loans[0].title}: ${dueWords(days).toLowerCase() || "no due date"}`,
        badge: days !== null && days < 0 ? "Late" : "Borrowed",
        tone: days !== null && days < 0 ? "red" : days !== null && days <= 2 ? "amber" : "emerald",
        onClick: () => setScreen("account"),
      });
    }

    if (chargeCount > 0) {
      list.push({
        id: "charges",
        title: "Outstanding",
        headline: `₹${chargeTotals.outstanding.toLocaleString("en-IN")}`,
        subline:
          chargeTotals.outstanding > 0
            ? `${chargeTotals.chargeCount - chargeTotals.paidCount} unpaid of ${chargeTotals.chargeCount}`
            : "all charges settled",
        badge: "Charges",
        tone: chargeTotals.outstanding > 0 ? "red" : "emerald",
        onClick: () => setScreen("account"),
      });
    }

    if (checkoutCount > 0) {
      list.push({
        id: "checkouts",
        title: "Checkouts",
        headline: String(checkoutCount),
        subline: "in your checkout history",
        badge: "History",
        tone: "sky",
        onClick: () => setScreen("account"),
      });
    }

    if (historyCount > 0) {
      list.push({
        id: "history",
        title: "Searches",
        headline: String(historyCount),
        subline: "catalog searches logged",
        badge: "History",
        tone: "violet",
        onClick: () => setScreen("account"),
      });
    }

    if (catalogTotal > 0) {
      list.push({
        id: "catalog",
        title: "Last search",
        headline: String(catalogTotal),
        subline: catalogQuery ? `results for “${catalogQuery}”` : "catalog results",
        badge: "OPAC",
        tone: "sky",
        onClick: () => openCatalog(true),
      });
    }

    return list;
  }, [
    accountConnected,
    loans,
    chargeCount,
    chargeTotals,
    checkoutCount,
    historyCount,
    catalogTotal,
    catalogQuery,
    openCatalog,
  ]);

  const autoplayMs = useCarouselAutoplayPolicy();
  const carousel = useCarousel(slides.length, autoplayMs);
  const insightSlides = useMemo<InsightSlide[]>(
    () =>
      slides.map((s) => ({
        id: s.id,
        label: s.title,
        value: s.headline,
        sub: s.subline,
        badge: s.badge,
        tone: s.tone || "indigo",
        onClick: s.onClick,
      })),
    [slides],
  );
  useEffect(() => {
    if (isDemo) setDues(vtopDues(DEMO_DUES));
    else setDues(vtopDues(storage.cache.get("library-due") as LibraryDueResponse | null));
  }, [isDemo, refreshKey]);
  const owes = !!dues && (dues.late > 0 || dues.owed > 0);
  const duesTone = !dues ? "zinc" : owes ? "red" : "emerald";

  const onCatalogSearched = useCallback((total: number, query: string) => {
    setCatalogTotal(total);
    setCatalogQuery(query);
  }, []);

  const reload = useCallback(() => {
    void (async () => {
      if (isDemo) {
        setRefreshKey((k) => k + 1);
        return;
      }
      // Drop stale generic caches (as before), then refresh exactly this
      // screen's endpoint through the engine and nudge DuesView to re-read
      // the freshly written cache.
      try {
        const keys: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith("cache_") || k.startsWith("uni_cc_generic_"))) keys.push(k);
        }
        for (const k of keys) {
          try {
            localStorage.removeItem(k);
          } catch {}
        }
      } catch {}
      try {
        await runPageSync({
          title: "Library Dues",
          steps: [{ op: "bulk", args: { only: ["library-due"] } }],
          doneLine: "Library dues reloaded successfully",
        });
      } catch {
        /* error already logged in the sheet */
      } finally {
        setRefreshKey((k) => k + 1);
      }
    })();
  }, [isDemo]);

  const sectionCount = (id: SectionId): number => {
    if (id === "catalog") return catalogTotal;
    if (id === "account") return chargeCount + checkoutCount + historyCount;
    return dues?.late ?? 0;
  };

  const sectionSuffix = (id: SectionId): string => {
    if (id === "catalog") return "results";
    if (id === "account") return "items";
    return "overdue";
  };

  // ── chrome ─────────────────────────────────────────────────────────

  // ── landing ────────────────────────────────────────────────────────
  const landing = (
    <>
      <div className="summary-row grid grid-cols-2 gap-3 sm:gap-4 px-1">
        {/* Dues */}
        <button
          type="button"
          onClick={() => setScreen("dues")}
          className={`${TILE} h-32 sm:h-36 transition-all cursor-pointer`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-label text-xs sm:text-xs font-bold text-text-muted truncate">Dues</span>
            <span
              className={`text-xs sm:text-xs font-bold uppercase px-2 py-0.5 rounded-md shrink-0 border ${TONE_BADGE[duesTone]}`}
            >
              {!dues ? "Not checked" : dues.late > 0 ? `${dues.late} late` : owes ? "To pay" : "Clear"}
            </span>
          </div>
          <div className="my-auto min-w-0">
            <span
              className={`text-3xl sm:text-4xl font-bold font-outfit tracking-tight leading-none block truncate ${
                !dues ? "text-text-muted" : owes ? TONE_TEXT.red : TONE_TEXT.emerald
              }`}
            >
              {dues ? `₹${dues.owed.toLocaleString("en-IN")}` : "?"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-xs text-text-muted font-medium truncate">
              {dues ? "to pay" : "Open to check"}
            </p>
            <ChevronRight className="w-3.5 h-3.5 text-text-muted shrink-0" />
          </div>
        </button>

        {/* Carousel */}
        <InsightCarousel slides={insightSlides} carousel={carousel} />
      </div>

      {/* Sections */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold text-text-heading font-outfit tracking-tight">Sections</h2>
            <span className={SECTION_CHIP}>{SECTIONS.length}</span>
          </div>
        </div>
        <div className={LIST_SHELL}>
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const count = sectionCount(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => (s.id === "catalog" ? openCatalog() : setScreen(s.id))}
                className={`${LIST_ROW} cursor-pointer`}
              >
                <span className={`${ICON_WELL} ${TONE_ICON_TILE.zinc}`}>
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <ListRowText title={s.title} subtitle={s.desc} />

                {count > 0 && (
                  <span className={`tabular-nums ${CHIP} shrink-0`}>
                    {count} {sectionSuffix(s.id)}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-text-muted shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      <p className="px-1 -mt-3 text-xs leading-relaxed text-text-muted font-medium">
        Library keys, scanning and book recommendations are not supported.
      </p>
    </>
  );

  // ── subpages ───────────────────────────────────────────────────────
  const accountSubpage = (
    <AccountScreen
      connected={loggedIn || accountConnected}
      name={patronInfo?.name ?? ""}
      card={patronInfo?.cardnumber || card}
      password={password}
      setCard={setCard}
      setPassword={setPassword}
      busy={loginBusy}
      error={loginError}
      loans={loans}
      pages={patronPages}
      checkedAt={checkedAt}
      onLogin={() => void login()}
      onLogout={logout}
    />
  );

  const subpage =
    screen === "account" ? (
      accountSubpage
    ) : (
      <DuesView creds={creds} isDemo={isDemo} refreshKey={refreshKey} onTotals={setDues} />
    );

  const catalogSheet = (
    <BottomSheet
      overlayId="library-catalog"
      maxWidth="max-w-2xl"
      avoidKeyboard
      contentClassName="pb-0"
      onClose={() => setCatalogOpen(false)}
    >
      <CatalogSearch variant="sheet" isDemo={isDemo} initialQuery={catalogSeed} onSearched={onCatalogSearched} />
    </BottomSheet>
  );

  return (
    <PageShell
      syncedOps={["bulk"]}
      eyebrow="Campus"
      title="Libraries"
      onBack={() => (screen === "landing" ? onBack?.() : setScreen("landing"))}
      actions={
        <IconButton onClick={reload} title="Reload library data" className={`relative hit-expand ${FOCUS_RING}`}>
          <RefreshCcw className="w-4 h-4" />
        </IconButton>
      }
    >
      {screen === "landing" ? landing : subpage}
      <AnimatePresence>{catalogOpen && catalogSheet}</AnimatePresence>
    </PageShell>
  );
}
