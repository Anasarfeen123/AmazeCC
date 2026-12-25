"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles,
  LayoutGrid,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  GraduationCap,
  Bus,
  Loader2,
  User,
  CalendarCheck,
  Car,
  CreditCard,
  Key,
  Download,
  Home,
  Share,
  Plus,
  Clock,
  AlertTriangle,
  MapPin,
  Smartphone,
  WifiOff,
  BellDot,
  Sun,
  Moon,
  MoonStar,
} from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { getAssetPath } from "@/lib/utils";
import { formatSemesterName } from "@/lib/formatSemesterName";
import { DEFAULT_SEMESTER_ID } from "@/store";
import { usePwaInstall } from "@/lib/pwaInstall";
import config from "../../../../config.json";
import SimplifiedMobileHome from "../mobile/SimplifiedMobileHome";
import AppLockOption from "../shared/AppLockOption";
import { useOverlayBack } from "@/lib/overlayStack";
import { shownPins, useShownFeatures } from "@/lib/featureSwitches";
import { getRailLabel } from "@/lib/navigation/registry";
import SelectField from "../shared/primitives/SelectField";
import Switch from "../shared/primitives/Switch";
import OnboardingIntro, { type IntroPhase } from "./OnboardingIntro";
import OnboardingBackdrop from "./OnboardingBackdrop";
import BrandLogo from "../shared/BrandLogo";
import { useTheme } from "next-themes";
import { animateThemeCircularExpansion } from "../ThemeToggle";
import {
  dismissSyncSession,
  isSyncSessionOpen,
  setSyncPresentation,
  useSyncSession,
} from "@/lib/sync-engine/sync-session";
import { setTypedStorageItem, storage } from "@/lib/storage";

export type InterfaceOptionId = "simplified";

const INTERFACES: Array<{
  id: InterfaceOptionId;
  title: string;
  icon: any;
}> = [
  {
    id: "simplified",
    title: "Minimal Dashboard",
    icon: Sparkles,
  },
];

/** Heading of each numbered step, by step id (1 is the interface picker). */
const STEP_TEXT: Record<number, { label: string; title: string; desc: string }> = {
  0: {
    label: "About you",
    title: "Welcome to AmazeCC",
    desc: "A few quick choices. You can change any of them later.",
  },
  2: { label: "Goals and look", title: "Your goals", desc: "Your attendance target and how the app looks." },
  3: { label: "Bottom bar", title: "Your bottom bar", desc: "Pin the pages you open most." },
  4: { label: "Alerts", title: "Notifications", desc: "Hear about a problem before it becomes one." },
  5: { label: "Install", title: "Install AmazeCC", desc: "Add it to your home screen so it opens like an app." },
};

/** The bottom bar shows this many pins; a fourth is under More (NavigationTabs). */
const VISIBLE_PINS = 3;

const AVAILABLE_NAV_TABS: Array<{ id: string; label: string; icon: any; desc: string }> = [
  { id: "attendance", label: "Calendar", icon: CalendarCheck, desc: "Classes, attendance" },
  { id: "academics", label: "Academics", icon: GraduationCap, desc: "Marks and CGPA" },
  { id: "cabshare", label: "Cab Share", icon: Car, desc: "Share a ride" },
  { id: "transport", label: "Transport", icon: Bus, desc: "College buses" },
  { id: "payments", label: "Payments", icon: CreditCard, desc: "Fees and receipts" },
  { id: "credentials", label: "Credentials", icon: Key, desc: "Saved logins" },
];

interface AmazeOnboardingFlowProps {
  initialStep?: number;
  isStandaloneInterfacePicker?: boolean;
  /**
   * First-run entry: sign-in → full-sync progress → welcome, drawn in this
   * hero's own design language before the numbered steps. Absent for the
   * standalone interface picker (Dashboard), which has nothing to sign in to.
   */
  intro?: {
    initialPhase: Exclude<IntroPhase, "sync">;
    login: import("./OnboardingIntro").IntroLogin;
    onBack?: () => void;
    onTryDemo?: () => void;
    isDemo?: boolean;
  };
  settings: any;
  setSettings: (fn: any) => void;
  username?: string;
  onComplete: (semesterId?: string) => void;
  // Dashboard Live Props for Live Preview
  attendanceData?: any;
  marksData?: any;
  hostelData?: any;
  registeredEvents?: any;
  moodleData?: any;
  IDs?: any;
  profileData?: any;
  ODhoursData?: any;
  calendarData?: any;
  ScheduleData?: any;
  setGradesDisplayIsOpen?: (val: boolean) => void;
  setODhoursIsOpen?: (val: boolean) => void;
  handleReloadRequest?: (semId?: string) => Promise<any>;
  onOpenCommandPalette?: () => void;
  // Fresher Data
  eptData?: any;
  acknowledgementData?: any;
}

// iOS Safari never fires `beforeinstallprompt`, so there the install step
// falls back to the manual Share → Add to Home Screen instructions instead.
function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    !!window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function urlBase64ToUint8Array(base64String: string) {
  if (!base64String) return new Uint8Array(0);
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

export default function AmazeOnboardingFlow({
  initialStep = 0,
  isStandaloneInterfacePicker = false,
  intro,
  settings,
  setSettings,
  username = "",
  onComplete,
  attendanceData,
  marksData,
  hostelData,
  registeredEvents,
  moodleData,
  IDs,
  profileData,
  ODhoursData,
  calendarData,
  ScheduleData,
  setGradesDisplayIsOpen,
  setODhoursIsOpen,
  handleReloadRequest,
  onOpenCommandPalette,
  eptData,
  acknowledgementData,
}: AmazeOnboardingFlowProps) {
  const { theme, setTheme } = useTheme();
  const hasMultipleInterfaces = INTERFACES.length > 1;
  const [step, setStep] = useState(() =>
    initialStep === 1 && !isStandaloneInterfacePicker && !hasMultipleInterfaces ? 2 : initialStep,
  );
  // Sign-in + the first full sync + the welcome beat live in front of the
  // numbered steps; the standalone interface picker has none of them.
  const [introDone, setIntroDone] = useState(!intro);
  const syncSession = useSyncSession();
  // Residency comes from the VTOP profile when it is known (it reports
  // isHosteller), so the student only confirms it instead of guessing.
  const vtopIsHosteller = (() => {
    try {
      const flag = (storage.profile.get() as any)?.isHosteller;
      return typeof flag === "boolean" ? flag : null;
    } catch {
      return null;
    }
  })();
  const [temp, setTemp] = useState({
    ...settings,
    residentialStatus:
      settings?.residentialStatus ??
      (vtopIsHosteller === null ? undefined : vtopIsHosteller ? "hosteller" : "dayscholar"),
    pinnedNavTabs: settings?.pinnedNavTabs || ["attendance", "academics"],
    showProfilePhoto: settings?.showProfilePhoto ?? true,
    isDayscholarWithBus: settings?.isDayscholarWithBus ?? false,
  });
  // Which way the steps slide: 1 forward, -1 back.
  const [direction, setDirection] = useState(1);
  // Each step starts at its title, even if the last one was scrolled down.
  const stepScrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (stepScrollRef.current) stepScrollRef.current.scrollTop = 0;
  }, [step]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(() => {
    return typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted";
  });

  // Install-as-web step: reads the globally captured `beforeinstallprompt`
  // (see lib/pwaInstall) so the hero itself is the only install surface.
  const { canInstall, promptInstall } = usePwaInstall();
  const [installLoading, setInstallLoading] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  // Dynamic Viewport Dimensions & Aspect Ratio for responsive horizontal dual-pane layout
  const [viewportDimensions, setViewportDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [isMounted, setIsMounted] = useState(false);

  const [viewportRatio, setViewportRatio] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const w = window.innerWidth;
      const h = window.innerHeight;
      return Math.min(0.75, Math.max(0.42, w / Math.max(1, h)));
    }
    return 9 / 19;
  });

  useEffect(() => {
    setIsMounted(true);
    const updateDimensionsAndRatio = () => {
      if (typeof window !== "undefined") {
        const w = window.innerWidth;
        const h = window.innerHeight;
        setViewportDimensions({ width: w, height: h });
        setViewportRatio(Math.min(0.75, Math.max(0.42, w / Math.max(1, h))));
      }
    };
    updateDimensionsAndRatio();
    window.addEventListener("resize", updateDimensionsAndRatio);
    return () => window.removeEventListener("resize", updateDimensionsAndRatio);
  }, []);

  // The first login must not pop the sync sheet over this hero — the intro
  // draws the run itself from the same session store. Restoring "sheet" on
  // unmount puts every later sync back behind the normal floating notification.
  useEffect(() => {
    if (isStandaloneInterfacePicker) return;
    setSyncPresentation("inline");
    return () => setSyncPresentation("sheet");
  }, [isStandaloneInterfacePicker]);

  const isHorizontal = isMounted && viewportDimensions.width > viewportDimensions.height;

  const interfaces = INTERFACES;

  const [activeInterfaceIdx, setActiveInterfaceIdx] = useState(0);

  const currentOption = interfaces[activeInterfaceIdx];
  const shouldAutoSelectInterface = isStandaloneInterfacePicker && interfaces.length <= 1;
  const hasAutoSelectedInterface = useRef(false);

  const update = (key: string, val: any) => {
    setTemp((prev: any) => ({ ...prev, [key]: val }));
  };

  const shownFeatures = useShownFeatures();
  const togglePinnedTab = (tabId: string) => {
    const current: string[] = shownPins(temp.pinnedNavTabs || [], shownFeatures);
    const isPinned = current.includes(tabId);
    if (!isPinned && current.length >= 4) return;
    const next = isPinned ? current.filter((id: string) => id !== tabId) : [...current, tabId];
    update("pinnedNavTabs", next);
  };

  const nextStep = () => {
    setDirection(1);
    if (isStandaloneInterfacePicker) {
      finish();
      return;
    }

    if (step === 0 && !hasMultipleInterfaces) {
      setStep(2);
      return;
    }

    if (step < 5) setStep(step + 1);
    else finish();
  };

  const prevStep = () => {
    setDirection(-1);
    if (!hasMultipleInterfaces && step === 2) setStep(0);
    else if (step > 0) setStep(step - 1);
  };

  // The phone's Back button goes one step back; `true` keeps it armed while
  // there are earlier steps left.
  const firstBackStep = hasMultipleInterfaces ? 1 : 2;
  useOverlayBack("setup-step", introDone && !isStandaloneInterfacePicker && step > 0, () => {
    prevStep();
    return step > firstBackStep;
  });

  const finish = useCallback(() => {
    const finalSettings = {
      ...temp,
      interfaceChosen: true,
    };
    try {
      setTypedStorageItem("has_selected_interface", "true");
      setTypedStorageItem("introDone", "true");
      setTypedStorageItem("hasSeenPushPrompt", "true");
      setTypedStorageItem("push_prompt_dismissed", "true");
      setTypedStorageItem("busPromptDismissed", "true");
    } catch {}

    // Launch is not the moment for a progress modal: if the first full sync is
    // still sweeping in the background, let it finish silently instead of
    // opening the sheet the intro deliberately avoided.
    setSyncPresentation("sheet");
    if (isSyncSessionOpen()) dismissSyncSession();

    setSettings(() => finalSettings);
    onComplete(finalSettings.currSemesterID);
  }, [temp, setSettings, onComplete]);

  // The wizard is optional: every step can launch right away with the defaults
  // already in `temp`, so value is never gated behind five screens.
  const skipSetup = () => finish();

  // Present on every step of both layouts. It calls finish(), which applies the
  // current defaults and launches, so "Launch AmazeCC" is one tap from step 1.
  const renderSkipButton = () =>
    !isStandaloneInterfacePicker && step < 5 ? (
      <button
        type="button"
        onClick={skipSetup}
        className="relative min-h-11 cursor-pointer rounded-[10px] px-3 text-sm font-bold text-text-primary underline underline-offset-4"
      >
        Skip setup
      </button>
    ) : null;

  useEffect(() => {
    if (!shouldAutoSelectInterface || hasAutoSelectedInterface.current) return;
    hasAutoSelectedInterface.current = true;
    finish();
  }, [finish, shouldAutoSelectInterface]);

  const enableNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setNotifLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        setNotifEnabled(true);
        setTypedStorageItem("hasSeenPushPrompt", "true");
        setTypedStorageItem("push_prompt_dismissed", "true");

        const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
        if (vapidPublicKey && (username || IDs?.VtopUsername) && "serviceWorker" in navigator) {
          const registration = await navigator.serviceWorker.register(getAssetPath("/sw.js"));
          await navigator.serviceWorker.ready;
          // The browser subscription is the whole flow now: the backend
          // /api/notifications/subscribe endpoint was retired to match Hono.
          await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
          });
        }
      } else {
        setNotifEnabled(false);
      }
    } catch (err) {
      console.error("Failed to enable push notifications", err);
    } finally {
      setNotifLoading(false);
    }
  };

  // Already-installed windows (installed PWA opened from the home screen)
  // don't need an install offer — say so instead of showing a dead button.
  useEffect(() => {
    setIsInstalled(isRunningStandalone());
  }, []);

  const installApp = async () => {
    setInstallLoading(true);
    try {
      const accepted = await promptInstall();
      if (accepted) setIsInstalled(true);
    } finally {
      setInstallLoading(false);
    }
  };

  // Preview settings proxy for live dashboard render
  const previewSettings = {
    ...temp,
    timetablePillStyle: temp.timetablePillStyle || "compact",
  };

  const totalSteps = hasMultipleInterfaces ? 6 : 5;
  const visibleStep = hasMultipleInterfaces || step === 0 ? step : step - 1;
  const stepLabels = [
    STEP_TEXT[0].label,
    ...(hasMultipleInterfaces ? ["Interface"] : []),
    STEP_TEXT[2].label,
    STEP_TEXT[3].label,
    STEP_TEXT[4].label,
    STEP_TEXT[5].label,
  ];

  // On PC the choices sit inside the setup window, so they need no frame of their own.
  const cardFrame = isHorizontal ? "" : "rounded-[16px] border-[3px] border-border-ink bg-surface p-5 shadow-brutal-md";

  // Render Helpers for shared cards across vertical & horizontal dual-pane layouts
  const renderProfileCard = () => (
    <div className={`${cardFrame} space-y-4 text-left`}>
      {/* Friendly Name */}
      <div className="space-y-1.5">
        <label htmlFor="friendly-name" className="font-label text-sm font-bold text-text-heading">
          What should we call you?
        </label>
        <input
          id="friendly-name"
          type="text"
          value={temp.friendlyName || ""}
          onChange={(e) => update("friendlyName", e.target.value)}
          placeholder={username || IDs?.VtopUsername || "Your Name"}
          className="min-h-12 w-full rounded-[10px] border-2 border-border-ink bg-background px-4 text-base font-bold text-text-heading placeholder:text-text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ochre"
        />
      </div>

      {/* Current Semester Selector */}
      <div className="space-y-1.5">
        <p className="font-label text-sm font-bold text-text-heading">Semester</p>
        <div>
          <SelectField
            value={temp.currSemesterID || DEFAULT_SEMESTER_ID}
            onChange={(val) => update("currSemesterID", val)}
            options={[...config.semesterIDs].reverse().map((semId: string) => ({
              value: semId,
              label: formatSemesterName(semId),
            }))}
            stacked
            searchable
            role="group"
            aria-label="Current semester"
            className=""
            triggerClassName="[&>button:first-child]:border-border-ink [&>button:first-child]:bg-background [&>button:first-child]:text-white"
          />
        </div>
      </div>

      {/* Campus Residency & Bus Mode */}
      <div className="space-y-2">
        <p className="font-label text-sm font-bold text-text-heading">Where do you stay?</p>
        {vtopIsHosteller !== null ? (
          <p className="text-xs text-text-muted">
            Detected from VTOP: {vtopIsHosteller ? "hosteller" : "day scholar"}. Change it if that is wrong.
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { id: "hosteller", label: "Hosteller", desc: "In a hostel", icon: GraduationCap },
            { id: "dayscholar", label: "Day scholar", desc: "From home", icon: Bus },
          ].map((opt) => {
            const isSelected = temp.residentialStatus === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  update("residentialStatus", opt.id);
                  if (opt.id === "hosteller") update("isDayscholarWithBus", false);
                }}
                className={`p-3 rounded-[12px] border-2 text-left transition-all flex min-h-16 flex-col justify-center cursor-pointer ${
                  isSelected
                    ? "bg-secondary border-border-ink text-secondary-foreground shadow-brutal-sm"
                    : "bg-surface border-border-ink text-text-primary hover:bg-surface-secondary"
                }`}
              >
                <div>
                  <p className="text-sm font-bold">{opt.label}</p>
                  <p className="text-xs opacity-85">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* College bus: day scholars only (user: a hosteller was asked if
            they use the college bus). */}
        {temp.residentialStatus === "dayscholar" ? (
          <div className="p-3 rounded-[12px] bg-surface-secondary border-2 border-border-ink flex items-center justify-between mt-1">
            <div className="flex items-center gap-2">
              <div>
                <p className="text-sm font-bold text-text-heading">College bus user?</p>
                <p className="text-xs text-text-muted">Show bus routes and stops</p>
              </div>
            </div>
            <Switch
              checked={!!temp.isDayscholarWithBus}
              onCheckedChange={(v) => update("isDayscholarWithBus", v)}
              label="College bus user"
            />
          </div>
        ) : null}
      </div>
    </div>
  );

  const renderPreviewIsland = (isLandscapeMode = false) => (
    <div
      style={{
        aspectRatio: isLandscapeMode ? "9 / 19" : `${viewportRatio}`,
      }}
      className={`${
        isLandscapeMode ? "h-[76vh] max-h-[660px] max-w-[85%]" : "h-[52vh] sm:h-[58vh] max-h-[600px] max-w-[88vw]"
      } rounded-[34px] sm:rounded-[42px] border-2 border-border-ink bg-surface shadow-2xl overflow-hidden flex flex-col relative text-left ring-1 ring-white/10`}
    >
      {/* Top Island Notch / Camera Pill */}
      <div className="w-20 h-3.5 sm:h-4 bg-background rounded-full mx-auto my-1.5 shrink-0 border border-border-ink flex items-center justify-center">
        <div className="w-2 h-2 rounded-full bg-secondary" />
      </div>

      {/* Scaled Preview Inner Body */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 select-none">
        <div
          style={{
            width: "153.85%",
            transform: "scale(0.65)",
            transformOrigin: "top left",
            marginBottom: "-53.85%",
            marginRight: "-53.85%",
          }}
        >
          <AnimatePresence mode="wait">
            <m.div
              key={currentOption.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.15 }}
            >
              {currentOption.id === "simplified" && (
                <SimplifiedMobileHome
                  attendanceData={attendanceData}
                  marksData={marksData}
                  hostelData={hostelData}
                  registeredEvents={registeredEvents}
                  moodleData={moodleData}
                  settings={previewSettings}
                  setSettings={setSettings}
                  IDs={IDs}
                  setActiveTab={() => {}}
                  setActiveSubTab={() => {}}
                  setHostelActiveSubTab={() => {}}
                  setActiveAttendanceSubTab={() => {}}
                  setActiveProfileSubTab={() => {}}
                  handleReloadRequest={handleReloadRequest}
                  onOpenCommandPalette={onOpenCommandPalette}
                  profileData={profileData}
                  ODhoursData={ODhoursData}
                  calendarData={calendarData}
                  ScheduleData={ScheduleData}
                  setGradesDisplayIsOpen={setGradesDisplayIsOpen}
                  setODhoursIsOpen={setODhoursIsOpen}
                />
              )}
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  const renderDisplayCard = () => (
    <div className={`${cardFrame} space-y-4 text-left`}>
      {/* Dashboard Avatar Option */}
      <div className="space-y-1.5">
        <p className="font-label text-sm font-bold text-text-heading">Picture on Home</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            aria-pressed={temp.showProfilePhoto !== false}
            onClick={() => update("showProfilePhoto", true)}
            className={`p-3 rounded-[12px] border-2 text-left transition-all flex items-center gap-2.5 cursor-pointer ${
              temp.showProfilePhoto !== false
                ? "bg-secondary border-border-ink text-secondary-foreground shadow-brutal-sm"
                : "bg-surface border-border-ink text-text-primary hover:bg-surface-secondary"
            }`}
          >
            <div className="w-7 h-7 rounded-xl bg-surface-secondary flex items-center justify-center text-primary shrink-0 font-bold text-xs">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold">VTOP photo</p>
              <p className="text-xs opacity-85">Your own</p>
            </div>
          </button>

          <button
            type="button"
            aria-pressed={temp.showProfilePhoto === false}
            onClick={() => update("showProfilePhoto", false)}
            className={`p-3 rounded-[12px] border-2 text-left transition-all flex items-center gap-2.5 cursor-pointer ${
              temp.showProfilePhoto === false
                ? "bg-secondary border-border-ink text-secondary-foreground shadow-brutal-sm"
                : "bg-surface border-border-ink text-text-primary hover:bg-surface-secondary"
            }`}
          >
            <img
              loading="lazy"
              src={getAssetPath("/brand/icon-app.svg")}
              alt="AmazeCC"
              decoding="async"
              className="w-7 h-7 rounded-xl object-contain border border-border-ink p-0.5 bg-surface shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold">Logo</p>
              <p className="text-xs opacity-85">AmazeCC</p>
            </div>
          </button>
        </div>
      </div>

      {/* Theme (first-run setup, owner review item 11): applies at once. */}
      <div className="space-y-1.5">
        <p className="font-label text-sm font-bold text-text-heading">Theme</p>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["light", "Light", Sun],
              ["dark", "Dark", Moon],
              ["night", "Night", MoonStar],
            ] as const
          ).map(([id, label, Icon]) => {
            const on = theme === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={(e) => animateThemeCircularExpansion(e, id, setTheme)}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border-2 border-border-ink text-sm font-semibold transition-all cursor-pointer ${
                  on
                    ? "bg-secondary text-secondary-foreground shadow-brutal-sm"
                    : "bg-surface text-text-primary hover:bg-surface-secondary"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Attendance Goal */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <p className="font-label text-sm font-bold text-text-heading">Attendance target</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[75, 80, 85].map((pct) => {
            const isSelected = Number(temp.targetAttendance || 75) === pct;
            return (
              <button
                key={pct}
                type="button"
                aria-pressed={isSelected}
                onClick={() => update("targetAttendance", pct)}
                className={`min-h-11 rounded-[10px] border-2 border-border-ink font-mono text-sm font-bold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-secondary text-secondary-foreground shadow-brutal-sm"
                    : "bg-surface text-text-primary hover:bg-surface-secondary"
                }`}
              >
                {pct}%
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggle GPA */}
      <div className="pt-2 border-t border-border-ink flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-text-heading">Show GPA on Home</p>
          <p className="text-xs text-text-muted">Off keeps it out of sight</p>
        </div>
        <Switch checked={!!temp.showGpa} onCheckedChange={(v) => update("showGpa", v)} label="Show GPA on Home" />
      </div>
    </div>
  );

  const tabs = shownPins(AVAILABLE_NAV_TABS, shownFeatures);
  const pinned: string[] = shownPins(temp.pinnedNavTabs || [], shownFeatures);

  const renderBottomNavCard = () => (
    <div className={`${cardFrame} space-y-3.5 text-left`}>
      {/* Live Dock Preview */}
      <div
        role="img"
        aria-label="Preview of your bottom bar"
        className="brand-sidebar grid auto-cols-fr grid-flow-col rounded-[12px] border-2 border-border-ink py-2.5 text-cream"
      >
        {[
          { id: "home", Icon: Home },
          ...pinned
            .slice(0, VISIBLE_PINS)
            .flatMap((id) => AVAILABLE_NAV_TABS.filter((t) => t.id === id).map((t) => ({ id, Icon: t.icon }))),
          { id: "modules", Icon: LayoutGrid },
        ].map(({ id, Icon }) => (
          <span key={id} className="entry-rise flex min-w-0 flex-col items-center gap-1">
            <Icon className="h-4 w-4" />
            <span className="text-xs font-semibold">{getRailLabel(id)}</span>
          </span>
        ))}
      </div>
      <p className="text-xs text-text-muted">
        {pinned.length > VISIBLE_PINS
          ? "The bar shows your first three. The rest are under More."
          : "Tap to add or remove. You can pin up to three on the bar."}
      </p>

      {/* Tab choices: the two most students use first; the rest are optional
          and sit lower, smaller (user: keep rarely used things deeper). */}
      {[tabs.slice(0, 2), tabs.slice(2)].map((list, li) => (
        <div key={li} className={li === 0 ? "grid grid-cols-2 gap-2" : "space-y-2 pt-1"}>
          {li === 1 && <p className="font-label text-xs font-semibold text-text-muted">More pages</p>}
          <div className={li === 1 ? "grid grid-cols-2 gap-2 opacity-90" : "contents"}>
            {list.map((tab) => {
              const isPinned = (temp.pinnedNavTabs || []).includes(tab.id);
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isPinned}
                  onClick={() => togglePinnedTab(tab.id)}
                  className={`p-2.5 rounded-[12px] border-2 text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                    isPinned
                      ? "bg-secondary border-border-ink text-secondary-foreground shadow-brutal-sm"
                      : "bg-surface border-border-ink text-text-primary hover:bg-surface-secondary"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                      isPinned ? "bg-primary text-primary-foreground" : "bg-surface-secondary text-text-muted"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight">{tab.label}</p>
                    <p className="text-xs leading-tight opacity-85">{tab.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const renderNotificationsCard = () => (
    <div className={`${cardFrame} space-y-3 text-left`}>
      {[
        // Reminders are not live yet (they need a server change); say so
        // instead of promising them (owner review, 2026-11-28).
        { title: "Class reminders", desc: "Before each class, with the room", icon: Clock, soon: true },
        { title: "Below-target alerts", desc: "When a course drops under your goal", icon: AlertTriangle, soon: false },
        { title: "Exam seat and venue", desc: "The day before each exam", icon: MapPin, soon: true },
      ].map((perk, i) => (
        <div
          key={i}
          className="flex items-center gap-3 p-2.5 rounded-[12px] bg-surface-secondary border-2 border-border-ink"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-border-ink bg-surface text-primary">
            <perk.icon className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-text-heading">{perk.title}</p>
            <p className="text-xs text-text-muted">{perk.desc}</p>
          </div>
          {perk.soon ? (
            <span className="shrink-0 rounded-[6px] border-2 border-border-ink bg-highlight px-1.5 py-0.5 font-mono text-xs font-bold uppercase text-highlight-foreground">
              Soon
            </span>
          ) : null}
        </div>
      ))}

      <button
        type="button"
        onClick={enableNotifications}
        disabled={notifLoading || notifEnabled}
        className={`min-h-12 w-full rounded-[10px] text-sm font-bold transition-all flex items-center justify-center gap-2 mt-2 ${
          notifEnabled
            ? "bg-success-surface text-success-foreground border-2 border-border-ink"
            : "bg-primary hover:brightness-110 text-primary-foreground shadow-brutal-sm border-2 border-border-ink cursor-pointer"
        }`}
      >
        {notifEnabled ? (
          <>
            <Check className="w-4 h-4" />
            <span>Notifications on</span>
          </>
        ) : notifLoading ? (
          <span>Turning on…</span>
        ) : (
          <span>Turn on notifications</span>
        )}
      </button>

      {/* Fresher Specific Callout if detected */}
      {eptData?.tables?.[0]?.rows?.length > 0 && (
        <div className="p-3 rounded-[12px] bg-surface-secondary border-2 border-border-ink space-y-0.5 mt-2">
          <span className="text-xs font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-secondary text-secondary-foreground">
            Fresher Schedule Active
          </span>
          <p className="text-xs font-bold text-text-secondary">
            EPT & Orientation Schedule integrated into your calendar.
          </p>
        </div>
      )}
    </div>
  );

  const renderInstallCard = () => {
    const showManualSteps = !canInstall && !isInstalled && isIosSafari();
    return (
      <div className={`${cardFrame} space-y-3 text-left`}>
        {[
          { title: "Full screen", desc: "Opens like an app, no browser bars", icon: Smartphone, soon: false },
          {
            title: "Works offline",
            desc: "Your timetable and marks load on patchy campus wifi",
            icon: WifiOff,
            soon: false,
          },
          {
            title: "Icon badge",
            desc: "A number on the icon for courses below target and exams tomorrow",
            icon: BellDot,
            soon: false,
          },
        ].map((perk, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-2.5 rounded-[12px] bg-surface-secondary border-2 border-border-ink"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-border-ink bg-surface text-primary">
              <perk.icon className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-text-heading">{perk.title}</p>
              <p className="text-xs text-text-muted">{perk.desc}</p>
            </div>
            {perk.soon ? (
              <span className="shrink-0 rounded-[6px] border-2 border-border-ink bg-highlight px-1.5 py-0.5 font-mono text-xs font-bold uppercase text-highlight-foreground">
                Soon
              </span>
            ) : null}
          </div>
        ))}

        {isInstalled ? (
          <button
            type="button"
            disabled
            className="min-h-12 w-full rounded-[10px] text-sm font-bold transition-all flex items-center justify-center gap-2 mt-2 bg-success-surface text-success-foreground border-2 border-border-ink"
          >
            <Check className="w-4 h-4" />
            <span>AmazeCC is installed</span>
          </button>
        ) : canInstall ? (
          <button
            type="button"
            onClick={installApp}
            disabled={installLoading}
            className="min-h-12 w-full rounded-[10px] text-sm font-bold transition-all flex items-center justify-center gap-2 mt-2 bg-primary hover:brightness-110 text-primary-foreground shadow-brutal-sm border-2 border-border-ink cursor-pointer disabled:opacity-70"
          >
            {installLoading ? (
              <span>Opening…</span>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Install AmazeCC</span>
              </>
            )}
          </button>
        ) : showManualSteps ? (
          <ol className="space-y-2.5 text-xs font-medium text-text-secondary pt-1">
            <li className="flex items-start gap-2.5">
              <Share className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
              <span>
                Tap the <strong className="text-text-heading">Share</strong> button in Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Plus className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
              <span>
                Choose <strong className="text-text-heading">Add to Home Screen</strong>, then confirm.
              </span>
            </li>
          </ol>
        ) : (
          <p className="text-sm text-text-muted leading-relaxed pt-1">
            Open your browser&apos;s menu and choose Install or Add to home screen.
          </p>
        )}
        <AppLockOption hideIfUnavailable />
      </div>
    );
  };

  const renderStepCard = () =>
    step === 0
      ? renderProfileCard()
      : step === 2
        ? renderDisplayCard()
        : step === 3
          ? renderBottomNavCard()
          : step === 4
            ? renderNotificationsCard()
            : renderInstallCard();

  if (!introDone && intro) {
    return (
      <OnboardingIntro
        initialPhase={intro.initialPhase}
        login={intro.login}
        onBack={intro.onBack}
        onTryDemo={intro.onTryDemo}
        isDemo={intro.isDemo}
        onDone={() => setIntroDone(true)}
        onSkipSetup={finish}
      />
    );
  }

  if (shouldAutoSelectInterface) return null;

  return (
    <div className="entry-touch fixed inset-0 z-50 bg-background text-text-primary flex flex-col justify-between overflow-hidden select-none px-5 sm:px-8 pt-[calc(env(safe-area-inset-top,0px)+1rem)] pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] sm:pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] animate-in fade-in duration-300">
      {/* Brand backdrop: dot grid, flat shapes that shift per step, campus art. */}
      <OnboardingBackdrop step={visibleStep + 1} />

      {/* First-login sync still sweeping? Keep the percentage visible in the
          hero instead of opening the sheet it was deliberately suppressed for. */}
      {!isStandaloneInterfacePicker && syncSession.open && (
        <div
          role="status"
          className="relative z-30 mb-2 flex min-h-9 shrink-0 items-center gap-2 self-center rounded-[10px] border-2 border-border-ink bg-surface px-3 text-sm font-bold text-text-primary"
        >
          <Loader2 size={12} className="animate-spin text-primary" />
          Still getting your records, {Math.round(syncSession.progress)}%
        </div>
      )}

      {/* ── RESPONSIVE DUAL PANE LAYOUT (WHEN VIEWPORT IS HORIZONTAL > VERTICAL) ── */}
      {isHorizontal && step !== 1 && !isStandaloneInterfacePicker ? (
        <div className="relative z-20 mx-auto flex min-h-0 w-full max-w-4xl flex-1 items-center justify-center pb-1.5 pr-1.5">
          <div className="grid h-full max-h-[620px] w-full overflow-hidden rounded-[20px] border-[3px] border-border-ink bg-surface shadow-brutal-lg lg:grid-cols-[270px_1fr]">
            <aside className="brand-sidebar hidden flex-col gap-8 border-r-[3px] border-border-ink p-6 lg:flex">
              <BrandLogo size="md" wordClassName="text-cream" />
              <ol className="space-y-1" aria-label="Setup steps">
                {stepLabels.map((label, i) => {
                  const done = i < visibleStep;
                  const now = i === visibleStep;
                  return (
                    <li key={label} aria-current={now ? "step" : undefined}>
                      <button
                        type="button"
                        disabled={!done}
                        onClick={() => {
                          setDirection(-1);
                          setStep(hasMultipleInterfaces || i === 0 ? i : i + 1);
                        }}
                        className={`flex min-h-11 w-full items-center gap-3 rounded-[10px] border-2 px-2.5 text-left text-sm font-bold ${
                          now
                            ? "border-obsidian bg-ochre text-obsidian"
                            : done
                              ? "cursor-pointer border-transparent text-cream hover:border-cream/40"
                              : "border-transparent text-text-muted"
                        }`}
                      >
                        <span
                          aria-hidden
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border-2 font-mono text-xs ${
                            now
                              ? "border-obsidian bg-cream text-obsidian"
                              : done
                                ? "border-obsidian bg-mint text-obsidian"
                                : "border-current"
                          }`}
                        >
                          {done ? <Check size={14} strokeWidth={3} /> : i + 1}
                        </span>
                        {label}
                        {done ? <span className="sr-only">, done. Go back to it</span> : null}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-auto text-sm text-text-muted">You can change all of this later in Settings.</p>
            </aside>

            <div className="flex min-h-0 flex-col">
              <div key={step} className="entry-rise min-h-0 flex-1 space-y-5 overflow-y-auto p-5 lg:p-8">
                <div className="space-y-1.5">
                  <p className="font-label text-sm font-semibold text-text-muted">
                    Step {visibleStep + 1} of {totalSteps}
                  </p>
                  <h1 className="font-title text-[28px] font-extrabold leading-[1.05] text-text-heading lg:text-[32px]">
                    {STEP_TEXT[step].title}
                  </h1>
                  <p className="text-base text-text-muted">{STEP_TEXT[step].desc}</p>
                </div>
                {renderStepCard()}
              </div>
              <footer className="flex shrink-0 items-center gap-2 border-t-2 border-border-ink bg-surface-secondary px-5 py-3 lg:px-8">
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-border-ink bg-surface px-4 text-sm font-bold text-text-primary brutal-press"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                    Back
                  </button>
                ) : null}
                <span className="flex-1" />
                {renderSkipButton()}
                <button
                  type="button"
                  onClick={nextStep}
                  className="inline-flex min-h-11 min-w-40 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 border-border-ink bg-primary px-5 font-mono text-sm font-bold uppercase tracking-[0.06em] text-primary-foreground shadow-brutal-sm brutal-press"
                >
                  <span>{step === 5 ? "Open AmazeCC" : "Continue"}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                </button>
              </footer>
            </div>
          </div>
        </div>
      ) : isHorizontal ? (
        <div className="relative z-20 w-full max-w-6xl mx-auto flex-1 flex flex-row items-center justify-between gap-8 lg:gap-14 h-full min-h-0 py-2">
          {/* LEFT PANE: Little bit smaller than right pane (~40-42%) */}
          <div className="w-[42%] max-w-md shrink-0 flex flex-col justify-between h-full max-h-[640px] py-1 select-none">
            {/* Top: Back Button, Progress Bar & Step Indicator */}
            <div className="flex items-center justify-between gap-3 shrink-0">
              {step > 0 && !isStandaloneInterfacePicker ? (
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-border-ink bg-surface px-3 font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-primary shadow-brutal-sm brutal-press"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <div className="w-16" />
              )}

              {/* Step Indicator Pills */}
              {!isStandaloneInterfacePicker && (
                <div className="flex items-center gap-1.5" aria-hidden>
                  {Array.from({ length: totalSteps }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-2.5 rounded-[3px] border-2 border-border-ink transition-all duration-200 ${
                        i === visibleStep ? "w-8 bg-ochre" : i < visibleStep ? "w-4 bg-secondary" : "w-4 bg-surface"
                      }`}
                    />
                  ))}
                </div>
              )}

              {!isStandaloneInterfacePicker ? (
                <span className="font-label text-xs font-bold text-text-muted">
                  Step {visibleStep + 1} of {totalSteps}
                </span>
              ) : (
                <div className="w-16" />
              )}
            </div>

            {/* Center: Heading, Header, Icon, Description.
                min-h-0 + overflow-y-auto lets this middle section scroll when the
                viewport is short (landscape phones get ~350px of height, less than
                one step's content) — the shell is overflow-hidden, so without a
                scroll container here the Continue button gets clipped and the step
                becomes un-completable. Header and actions above/below stay pinned. */}
            <div className="flex flex-col items-start text-left space-y-4 my-auto min-h-0 overflow-y-auto py-2">
              {step === 1 || isStandaloneInterfacePicker ? (
                <>
                  <div className="flex items-center gap-3">
                    <div>
                      <span className="font-label text-[13px] font-semibold text-text-muted">Workspace Layout</span>
                      <h2 className="mt-2 font-title text-[28px] font-extrabold leading-[1.05] text-text-heading lg:text-[36px]">
                        Choose your interface
                      </h2>
                    </div>
                  </div>
                  <p className="text-base leading-relaxed text-text-muted">
                    A preview of your home screen with your own data.
                  </p>

                  {/* Icon-Only Option Bar */}
                  <div className="space-y-2 pt-1 w-full">
                    <label className="font-label text-xs font-bold text-text-muted">Select Mode</label>
                    <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-surface border border-border-ink shadow-lg">
                      {interfaces.map((item, idx) => {
                        const isCurrent = activeInterfaceIdx === idx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveInterfaceIdx(idx)}
                            title={item.title}
                            aria-pressed={isCurrent}
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
                              isCurrent
                                ? "bg-primary text-primary-foreground shadow-brutal-sm border-2 border-border-ink scale-105"
                                : "text-text-muted hover:text-text-secondary hover:bg-surface-secondary"
                            }`}
                          >
                            <item.icon className="w-4.5 h-4.5" />
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Mode Summary Card */}
                    <div className="p-3.5 rounded-[12px] bg-surface border-2 border-border-ink shadow-sm space-y-1 mt-2">
                      <p className="text-xs font-bold text-text-heading flex items-center gap-2 font-outfit">
                        <currentOption.icon className="w-4 h-4 text-primary" />
                        <span>{currentOption.title}</span>
                      </p>
                      <p className="text-xs text-text-muted leading-relaxed">
                        Clean, focused single-page view with essential widgets, quick timetable glance, and simplified
                        cards.
                      </p>
                    </div>
                  </div>
                </>
              ) : null}
            </div>

            {/* Bottom: Action Buttons on the Left */}
            <div className="flex items-center gap-2.5 shrink-0 pt-2 w-full">
              {interfaces.length > 1 && (step === 1 || isStandaloneInterfacePicker) && (
                <button
                  type="button"
                  onClick={() => setActiveInterfaceIdx((prev) => (prev - 1 + interfaces.length) % interfaces.length)}
                  aria-label="Previous Interface"
                  className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-2 border-border-ink bg-surface text-text-heading shadow-brutal-sm brutal-press"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={nextStep}
                className="flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 truncate rounded-[12px] border-2 border-border-ink bg-primary px-5 font-mono text-sm font-bold uppercase tracking-[0.06em] text-primary-foreground shadow-brutal-md brutal-press"
              >
                <span className="truncate">
                  {isStandaloneInterfacePicker
                    ? `Select ${currentOption.title}`
                    : step === 5
                      ? "Open AmazeCC"
                      : step === 1
                        ? `Continue with ${currentOption.title}`
                        : "Continue"}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              {interfaces.length > 1 && (step === 1 || isStandaloneInterfacePicker) && (
                <button
                  type="button"
                  onClick={() => setActiveInterfaceIdx((prev) => (prev + 1) % interfaces.length)}
                  aria-label="Next Interface"
                  className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-2 border-border-ink bg-surface text-text-heading shadow-brutal-sm brutal-press"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="flex justify-center">{renderSkipButton()}</div>
          </div>

          {/* RIGHT PANE: Big island view on the right (~58%) */}
          <div className="w-[58%] flex-1 flex items-center justify-center h-full min-h-0 pl-2 lg:pl-6 overflow-y-auto">
            {renderPreviewIsland(true)}
          </div>
        </div>
      ) : (
        /* ── ORIGINAL VERTICAL LAYOUT (PORTRAIT / MOBILE SCREENS) ── */
        <>
          {/* ── TOP BAR: BACK BUTTON, PROGRESS PILLS & STEP TITLE ── */}
          <header className="relative z-20 w-full max-w-md sm:max-w-lg mx-auto flex items-center justify-between shrink-0 pt-1">
            {step > 0 && !isStandaloneInterfacePicker ? (
              <button
                type="button"
                onClick={prevStep}
                className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-border-ink bg-surface px-3 font-mono text-xs font-bold uppercase tracking-[0.06em] text-text-primary shadow-brutal-sm brutal-press"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            ) : (
              <div className="w-16" />
            )}

            {/* Step Indicator Pills */}
            {!isStandaloneInterfacePicker && (
              <div className="flex items-center gap-1.5" aria-hidden>
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-2.5 rounded-[3px] border-2 border-border-ink transition-all duration-200 ${
                      i === visibleStep ? "w-8 bg-ochre" : i < visibleStep ? "w-4 bg-secondary" : "w-4 bg-surface"
                    }`}
                  />
                ))}
              </div>
            )}

            {!isStandaloneInterfacePicker ? (
              <span className="font-label text-xs font-bold text-text-muted">
                Step {visibleStep + 1} of {totalSteps}
              </span>
            ) : (
              <div className="w-16" />
            )}
          </header>

          {/* ── MAIN STEP CONTENT (SPACIOUS & CENTERED) ──
              overflow-y-auto: on short viewports (or when the keyboard eats half
              the screen) a step's card can exceed the space between the top bar
              and the footer actions; without a scroll container the shell's
              overflow-hidden would clip it with no way to reach the rest.
              Each step child carries `my-auto` so overflowing content anchors to
              the top (auto margins collapse to 0 in negative free space) instead
              of being centred — centred overflow leaves the top unreachable. */}
          <main
            ref={stepScrollRef}
            className="relative z-20 mx-auto my-auto flex min-h-0 w-full max-w-md flex-1 flex-col items-center overflow-y-auto overflow-x-hidden pb-2 pt-6 sm:max-w-lg"
          >
            <AnimatePresence mode="wait">
              {/* ──── STEP 1: CHOOSE YOUR INTERFACE (ISLAND CAROUSEL WITH DYNAMIC ASPECT RATIO) ──── */}
              {(step === 1 || isStandaloneInterfacePicker) && (
                <m.div
                  key="step-interface"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="w-full shrink-0 flex flex-col items-center justify-center my-auto space-y-3"
                >
                  {/* Header inside interface picker */}
                  <div className="flex flex-col items-center text-center space-y-2 shrink-0">
                    <h2 className="font-title text-[24px] font-extrabold leading-[1.05] text-text-heading sm:text-[30px]">
                      Choose your interface
                    </h2>

                    {/* Icon-Only Option Bar */}
                    <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-surface border border-border-ink shadow-lg">
                      {interfaces.map((item, idx) => {
                        const isCurrent = activeInterfaceIdx === idx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveInterfaceIdx(idx)}
                            title={item.title}
                            aria-pressed={isCurrent}
                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${
                              isCurrent
                                ? "bg-primary text-primary-foreground shadow-brutal-sm border-2 border-border-ink scale-105"
                                : "text-text-muted hover:text-text-secondary hover:bg-surface-secondary"
                            }`}
                          >
                            <item.icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dynamic Aspect Ratio Preview Island */}
                  {renderPreviewIsland(false)}
                </m.div>
              )}

              {step !== 1 && !isStandaloneInterfacePicker && (
                <m.div
                  key={`step-${step}`}
                  initial={{ opacity: 0, x: 16 * direction }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 * direction }}
                  transition={{ duration: 0.16 }}
                  className="w-full shrink-0 space-y-4 pr-1 text-left sm:my-auto"
                >
                  <div className="space-y-1.5">
                    <h1 className="font-title text-[28px] font-extrabold leading-[1.05] text-text-heading">
                      {STEP_TEXT[step].title}
                    </h1>
                    <p className="text-base text-text-muted">{STEP_TEXT[step].desc}</p>
                  </div>
                  {renderStepCard()}
                </m.div>
              )}
            </AnimatePresence>
          </main>

          {/* ── BOTTOM ACTION BAR (GENEROUS SPACING & DUAL ARROWS) ── */}
          <footer className="relative z-20 w-full max-w-sm sm:max-w-md mx-auto flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 shrink-0 pr-1 pt-3">
            {/* If on interface step, provide left & right carousel arrows */}
            {interfaces.length > 1 && (step === 1 || isStandaloneInterfacePicker) && (
              <button
                type="button"
                onClick={() => setActiveInterfaceIdx((prev) => (prev - 1 + interfaces.length) % interfaces.length)}
                aria-label="Previous Interface"
                className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-2 border-border-ink bg-surface text-text-heading shadow-brutal-sm brutal-press"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {/* Main CTA Button */}
            <button
              type="button"
              onClick={nextStep}
              className="flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 truncate rounded-[12px] border-2 border-border-ink bg-primary px-5 font-mono text-sm font-bold uppercase tracking-[0.06em] text-primary-foreground shadow-brutal-md brutal-press"
            >
              <span className="truncate">
                {isStandaloneInterfacePicker
                  ? `Select ${currentOption.title}`
                  : step === 5
                    ? "Open AmazeCC"
                    : step === 1
                      ? `Continue with ${currentOption.title}`
                      : "Continue"}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            {/* If on interface step, provide right arrow */}
            {interfaces.length > 1 && (step === 1 || isStandaloneInterfacePicker) && (
              <button
                type="button"
                onClick={() => setActiveInterfaceIdx((prev) => (prev + 1) % interfaces.length)}
                aria-label="Next Interface"
                className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-2 border-border-ink bg-surface text-text-heading shadow-brutal-sm brutal-press"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
            <div className="flex w-full justify-center">{renderSkipButton()}</div>
          </footer>
        </>
      )}
    </div>
  );
}
