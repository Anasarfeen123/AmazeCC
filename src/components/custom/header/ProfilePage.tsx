"use client";

import { resetSyncedData } from "@/lib/storageRepair";
import { clearStorageKeepingPrivateSignIn } from "@/lib/privateSignIn/preference";
import { syncEngine } from "@/lib/sync-engine";
import { type ApiHostChoice } from "@/lib/fetch-utils";
import { KeyRound } from "lucide-react";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useAtomValue } from "jotai";
import { demoModeAtom, unifiedIdentityAtom } from "@/store";
import { hostelDataAtom } from "@/store/dataAtoms";
import type { UnifiedUserIdentity } from "@/types";
import { useOverlayBack } from "@/lib/overlayStack";
import { useForgetCredentialsAction } from "../app/useForgetCredentialsAction";
import { PageShell, SubpageScreen } from "../shared/primitives";
// `TILE` was already dead here; `TILE_INTERACTIVE` went with the settings tile
// grid. `LIST_ROW` is the row shell the course overview uses for the same shape.
import { parentOf } from "@/lib/settingsNav";
import { RegistrationModalContent, BankDayStatusModal } from "./ProfileModals";
import PushNotificationManager from "./PushNotificationManager";
import LocalStorageSubpage from "../footer/LocalStorageSubpage";
import ChangelogModal from "./ChangelogModal";
import HallOfFameModal from "./HallOfFameModal";
import TeamModal from "./TeamModal";
import AboutBody from "./AboutBody";
import BottomSheet from "../shared/BottomSheet";
import { loadCustomModes, type SyncMode } from "@/lib/sync-engine/sync-modes";
import { clearApiCache } from "../exams/GenericApiView";
import { useTheme } from "next-themes";
import { privacyCategories } from "@/lib/privacyMode";

import type { Settings } from "@/store/settingsAtoms";
import { track } from "@/lib/analytics";
import { resetSettings } from "@/lib/resetSettings";
import AdvancedSettings from "./settings/AdvancedSettings";
import AppearanceSettings from "./settings/AppearanceSettings";
import HomeSettings from "./settings/HomeSettings";
import LoginSettings from "./settings/LoginSettings";
import PrivacySettings from "./settings/PrivacySettings";
import ProfileDetails from "./settings/ProfileDetails";
import ServerSettings, { readApiChoice } from "./settings/ServerSettings";
import SettingsHub from "./settings/SettingsHub";
import StudySettings from "./settings/StudySettings";
import SyncSettings, { SyncModesPage } from "./settings/SyncSettings";
import {
  DRILLDOWNS,
  SECTIONS,
  semesterLabel,
  type SectionConfig,
  type SectionId,
  type SettingsScreen,
} from "./settings/sections";
export { SECTIONS, type SectionConfig, type SectionId };

export default function ProfilePage({
  currSemesterID,
  setCurrSemesterID,
  handleLogin,
  setIsReloading,
  handleLogOutRequest,
  username,
  password,
  setPassword,
  decimalValues,
  setDecimalValues,
  isDayscholarWithBus,
  setIsDayscholarWithBus,
  residentialStatus,
  setResidentialStatus,
  calendarType,
  setCalendarType,
  reloadAllData,
  setReloadAllData,
  isLoggedIn,
  friendlyName,
  setFriendlyName,
  creds,
  refreshKey,
  onCardClick,
  onCredentialsClick,
  onReload,
  onRunSyncMode,
  settings,
  setSettings,
  mode = "settings",
  onOpenShortcutsHelp,
}: any) {
  const handleForgetCredentials = useForgetCredentialsAction();
  // One navigation state for both breakpoints. `null` is the category hub;
  // anything else is that section's page. `mode` is the profile screen's
  // history key, so it decides whether we arrive deep-linked on a section
  // (credentials, from the app library) or on the hub.
  const initialSection: SectionId | null =
    mode === "credentials" || mode === "profile" || mode === "info" ? (mode === "info" ? "profile" : mode) : null;

  /**
   * Where "back" goes from here.
   *
   * Settings is a two-level tree — hub → section → drill-down — not a linear
   * chain of siblings. It was built on `useSubpageStack` with every screen as
   * its own entry, and that primitive walks the array backwards, so opening
   * "Appearance & Theme" (third in the list) made back go to "VTOP Credentials",
   * then "Student Profile", and only then the hub: every screen in the list got
   * a back step whether or not the reader had ever visited it.
   *
   * The primitive is right for the pages that *are* linear (Grade History's
   * overview → insights → subject), so it stays untouched and this keeps the same
   * call shape — `go`, `back`, `reset`, `isRoot`, `canGoBack`, `screen` — over the
   * hierarchy the page actually has.
   */
  const [screen, setScreen] = useState<SettingsScreen>(initialSection ?? "hub");
  const activeSection: Exclude<SettingsScreen, "hub"> | null = screen === "hub" ? null : screen;

  const goBack = useCallback(() => setScreen((cur) => parentOf(cur) as SettingsScreen), []);
  const resetScreen = useCallback(() => setScreen("hub"), []);

  const screens = useMemo(
    () => ({
      screen,
      isRoot: screen === "hub",
      canGoBack: screen !== "hub",
      go: setScreen,
      back: goBack,
      reset: resetScreen,
    }),
    [screen, goBack, resetScreen],
  );

  // System back (incl. Android predictive back) walks drill-down -> section ->
  // hub, and only then falls through to Main's screen history — same order as
  // the in-app BackButton in PageShell.
  useOverlayBack("profile-section", !screens.isRoot, screens.back);

  const unifiedIdentity: UnifiedUserIdentity = useAtomValue(unifiedIdentityAtom);
  const resolvedUsername = unifiedIdentity.regNumber || username;
  const resolvedFriendlyName = friendlyName || unifiedIdentity.friendlyName;
  const resolvedDisplayName = resolvedFriendlyName || unifiedIdentity.name || resolvedUsername || "Student";

  const [selectedSemester, setSelectedSemester] = useState<string>(currSemesterID);

  const [apiChoice, setApiChoice] = useState<ApiHostChoice>(readApiChoice);

  const isDemo = useAtomValue(demoModeAtom);
  const hostelData = useAtomValue(hostelDataAtom) as any;
  const [profileData, setProfileData] = useState<any>(null);
  const [profileImages, setProfileImages] = useState<any>(null);
  const [hostelInfo, setHostelInfo] = useState<any>(null);

  // Modals & Credential States
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const closeModal = () => setActiveModal(null);
  // Destructive sign-out is confirmed explicitly: the sheet lists what goes and
  // what stays before the one-way action runs.
  const [forgetConfirmOpen, setForgetConfirmOpen] = useState(false);
  const confirmForgetCredentials = () => {
    setForgetConfirmOpen(false);
    handleForgetCredentials();
  };
  const handleCardClick = (id: string) => {
    setActiveModal(id);
    onCardClick?.(id);
  };

  const [showChangelog, setShowChangelog] = useState<boolean>(false);
  const [showHallOfFame, setShowHallOfFame] = useState<boolean>(false);
  // The About body is shared with the About tab, which offers three drill-downs.
  // Changelog and Hall of Fame were already reachable from here; the team page
  // was not, so it gets the same treatment rather than a dead row.
  const [showTeam, setShowTeam] = useState<boolean>(false);

  // Credentials Section States
  const [credData, setCredData] = useState<any>(null);
  const [, setCredLoading] = useState(true);
  const [changedUsername, setChangedUsername] = useState(username || "");
  const [changedPassword, setChangedPassword] = useState(Array.isArray(password) ? password[0] : password || "");
  const [refreshingCreds, setRefreshingCreds] = useState(false);
  const [kohaCard, setKohaCard] = useState("");
  const [kohaPassword, setKohaPassword] = useState("");
  const [lmsUsername, setLmsUsername] = useState("");
  const [lmsPassword, setLmsPassword] = useState("");
  const [customSyncModes, setCustomSyncModes] = useState<SyncMode[]>(() => loadCustomModes());

  // `resolvedTheme` is the theme actually rendered — `theme` is undefined until
  // next-themes mounts, so reading it for a summary value would flash "Light"
  // at a dark-mode user on every first paint.
  const { theme, resolvedTheme } = useTheme();

  // Which settings get used, never what they were set to. Once per visit each,
  // so dragging a slider is one change.
  const countedSettings = useRef(new Set<string>());
  const update = (patch: Partial<Settings>) => {
    setSettings((prev: Settings) => ({ ...prev, ...patch }));
    for (const key of Object.keys(patch)) {
      if (countedSettings.current.has(key)) continue;
      countedSettings.current.add(key);
      track("settings_changed", { key });
    }
  };

  const handleSaveSemester = async () => {
    if (!selectedSemester) return;
    setIsReloading(true);
    await handleLogin(selectedSemester);
    setCurrSemesterID(selectedSemester);
  };

  const reloadMyData = () => {
    resetSyncedData();
    window.location.reload();
  };
  const clearEverything = () => {
    clearStorageKeepingPrivateSignIn();
    window.location.reload();
  };

  useEffect(() => {
    setKohaCard(localStorage.getItem("koha_card") || "");
    setKohaPassword(localStorage.getItem("koha_password") || "");
    try {
      setLmsUsername(localStorage.getItem("moodle_username") || "");
      setLmsPassword(localStorage.getItem("moodle_password") || "");
    } catch {}
  }, []);

  const saveKoha = () => {
    localStorage.setItem("koha_card", kohaCard);
    localStorage.setItem("koha_password", kohaPassword);
  };

  // Same persistence contract as `MoodleDisplay` and the Koha form above: the IDs
  // bucket plus the two dedicated keys the boot path reads. This page holds no IDs
  // state of its own, so — like `MoodleDisplay` — it reloads after saving rather
  // than leaving the app's in-memory credentials stale.
  const saveLms = () => {
    try {
      const raw = localStorage.getItem("IDs");
      const ids = raw ? JSON.parse(raw) : {};
      localStorage.setItem("IDs", JSON.stringify({ ...ids, MoodleUsername: lmsUsername, MoodlePassword: lmsPassword }));
      localStorage.setItem("moodle_username", lmsUsername);
      localStorage.setItem("moodle_password", lmsPassword);
    } catch {}
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  const handleRefreshCreds = async () => {
    setRefreshingCreds(true);
    clearApiCache();
    if (!creds || !creds.cookies) {
      setRefreshingCreds(false);
      return;
    }
    const { authorizedID } = creds;
    if (authorizedID === "DEMO123" || username === "demo") {
      await new Promise((resolve) => setTimeout(resolve, 300));
      setCredData({
        credentials: [
          {
            account: "VTOP Student Portal",
            username: "22BCE1234",
            defaultCredentials: "demo-password-vtop",
            url: "https://vtopcc.vit.ac.in",
            venueDate: "Active Session",
            seatLocation: "N/A",
          },
          {
            account: "Koha Library Card",
            username: "22BCE1234",
            defaultCredentials: "demo-password-koha",
            url: "http://opac.vit.ac.in",
            venueDate: "N/A",
            seatLocation: "N/A",
          },
        ],
      });
      setRefreshingCreds(false);
      return;
    }
    try {
      const w = (await syncEngine.sync("whoami")) as any;
      if (w && !w.error) {
        localStorage.setItem("cache_whoami", JSON.stringify(w));
        setCredData({ credentials: w.credentials || [], ranks: w.ranks || [] });
      }
    } catch (e) {
      console.error("Refresh failed", e);
    } finally {
      setRefreshingCreds(false);
    }
  };

  useEffect(() => {
    setCredLoading(true);
    setChangedUsername(username);
    setChangedPassword(Array.isArray(password) ? password[0] : password || "");

    const applyWhoami = (w: any) => {
      if (w?.credentials || w?.ranks) {
        setCredData({ credentials: w.credentials || [], ranks: w.ranks || [] });
      }
    };

    const showSaved = () => {
      try {
        const copy = JSON.parse(
          localStorage.getItem("cache_whoami") || localStorage.getItem("cache_credentials") || "null",
        );
        if (!copy?.credentials && !copy?.ranks) return false;
        applyWhoami(copy);
        return true;
      } catch {
        return false;
      }
    };
    // The copy on this device first, so the page isn't empty while VTOP answers or when it can't.
    const saved = showSaved();

    if (!creds || !creds.cookies) {
      setCredLoading(false);
      return;
    }

    const { authorizedID } = creds;
    if (authorizedID === "DEMO123" || username === "demo") {
      setCredData({
        credentials: [
          {
            account: "VTOP Student Portal",
            username: "22BCE1234",
            defaultCredentials: "demo-password-vtop",
            url: "https://vtopcc.vit.ac.in",
            venueDate: "Active Session",
            seatLocation: "N/A",
          },
          {
            account: "Koha Library Card",
            username: "22BCE1234",
            defaultCredentials: "demo-password-koha",
            url: "http://opac.vit.ac.in",
            venueDate: "N/A",
            seatLocation: "N/A",
          },
        ],
      });
      setCredLoading(false);
      return;
    }

    if (saved && refreshKey === 0) {
      setCredLoading(false);
      return;
    }

    (async () => {
      try {
        const w = (await syncEngine.sync("whoami")) as any;
        if (w && !w.error) {
          localStorage.setItem("cache_whoami", JSON.stringify(w));
          applyWhoami(w);
          return;
        }
      } catch (e) {
        console.error("Credentials fetch error:", e);
      } finally {
        setCredLoading(false);
      }
      setCredLoading(false);
    })();
  }, [refreshKey, creds, username, password]);

  useEffect(() => {
    setSelectedSemester(currSemesterID);

    if (username === "demo") {
      setProfileData({
        name: "Demo Student",
        branch: "B.Tech Computer Science & Engineering",
        isHosteller: true,
        nativeLanguage: "English",
        nativeState: "Tamil Nadu",
        nationality: "Indian",
        community: "General",
        religion: "None",
        caste: "General",
        physicallyChallenged: "No",
        mobileNumber: "+91 99999 99999",
        friendMobileNumber: "+91 88888 88888",
        aadharNumber: "XXXX-XXXX-XXXX",
        bloodGroup: "O+",
        currentAddress: {
          line1: "VIT Chennai Campus",
          line2: "Vandalur-Kelambakkam Road",
          city: "Chennai",
          pincode: "600127",
        },
        permanentAddress: {
          line1: "VIT Chennai Campus",
          line2: "Vandalur-Kelambakkam Road",
          city: "Chennai",
          pincode: "600127",
        },
      });
      setHostelInfo({ blockName: "B4", roomNo: "217", messInfo: "NON-VEG" });
      return;
    }

    const storedProfile = localStorage.getItem("profile");
    if (storedProfile) {
      try {
        setProfileData(JSON.parse(storedProfile));
      } catch (e) {
        console.error(e);
      }
    }
    const storedImages = localStorage.getItem("profileImages");
    if (storedImages) {
      try {
        setProfileImages(JSON.parse(storedImages));
      } catch (e) {
        console.error(e);
      }
    }
    const storedHostel = localStorage.getItem("hostel");
    if (storedHostel) {
      try {
        const parsed = JSON.parse(storedHostel);
        setHostelInfo(parsed.hostelInfo || parsed);
      } catch (e) {
        console.error(e);
      }
    }
  }, [currSemesterID, username]);

  useEffect(() => {
    if (!creds || !creds.cookies) return;
    (async () => {
      try {
        let w: any = null;
        try {
          w = JSON.parse(localStorage.getItem("cache_whoami") || "null");
        } catch {}
        if (!w) {
          try {
            w = await syncEngine.sync("whoami");
          } catch {
            w = null;
          }
        }
        if (w && !w.error) {
          localStorage.setItem("cache_whoami", JSON.stringify(w));
          const profile = {
            regNo: w.regNo,
            name: w.name,
            email: w.email,
            mobile: w.mobile,
            dob: w.dob,
            gender: w.gender,
            bloodGroup: w.bloodGroup,
            photoBase64: w.photoBase64,
            isHosteller: w.isHosteller,
            program: w.program,
            nationality: w.nationality,
            nativeLanguage: w.nativeLanguage,
            nativeState: w.nativeState,
            community: w.community,
            religion: w.religion,
            caste: w.caste,
            physicallyChallenged: w.physicallyChallenged,
            aadharNumber: w.aadharNumber,
            currentAddress: w.currentAddress,
            permanentAddress: w.permanentAddress,
            father: w.father,
            mother: w.mother,
            guardian: w.guardian,
            proctor: w.proctor,
            hodDean: w.hodDean,
          };
          setProfileData(profile as any);
          localStorage.setItem("profile", JSON.stringify(profile));
        }
      } catch (e) {
        console.error("Failed to fetch profile", e);
      }
    })();
  }, [creds]);

  const autoInferred = useRef(false);
  useEffect(() => {
    if (!profileData || autoInferred.current) return;
    autoInferred.current = true;
    if (profileData.isHosteller === false && residentialStatus === "hosteller") {
      setResidentialStatus("dayscholar");
    }
    try {
      const transportData = JSON.parse(localStorage.getItem("transportData") || "null");
      if (transportData?.hasRegistration === true) {
        setIsDayscholarWithBus(true);
        if (residentialStatus === "hosteller") setResidentialStatus("dayscholar");
      }
    } catch (_) {}
  }, [profileData]);

  const shownPhoto: string | undefined = settings?.showProfilePhoto
    ? unifiedIdentity.photo || profileData?.image || undefined
    : undefined;
  const themeNow = theme === "system" ? "system" : (resolvedTheme ?? theme);
  const hubValues: Partial<Record<SectionId, string>> = {
    credentials: isLoggedIn ? "Signed in" : "Signed out",
    privacy: privacyCategories(settings).length ? "CGPA hidden" : "",
    preferences: themeNow === "night" ? "Night" : themeNow === "dark" ? "Dark" : "Light",
    academic: semesterLabel(currSemesterID),
    sync: settings?.autoSyncInterval && settings.autoSyncInterval !== "off" ? "Automatic" : "When I tap",
  };

  const credAccounts =
    credData?.credentials ||
    credData?.tables?.[0]?.rows?.map((r: any) => {
      const h = credData.tables[0].headers || [];
      return {
        account: r[h[0]] || "",
        username: r[h[1]] || "",
        defaultCredentials: r[h[2]] || "",
        url: r[h[3]] || "",
        venueDate: r[h[4]] || "",
        seatLocation: r[h[5]] || "",
      };
    }) ||
    [];

  /* ─────────────────────────────────────────────────────────────
     RENDER: Category Specific Setting Blocks
  ───────────────────────────────────────────────────────────── */

  const page = { settings: settings ?? {}, update };
  const getSectionContent = (id: Exclude<SettingsScreen, "hub">) => {
    switch (id) {
      case "profile":
        return (
          <ProfileDetails
            name={resolvedDisplayName}
            setFriendlyName={setFriendlyName}
            identity={unifiedIdentity}
            regNumber={resolvedUsername}
            photo={shownPhoto}
            profile={profileData}
            images={profileImages}
            hostel={hostelInfo ?? hostelData?.hostelInfo}
            hosteller={profileData?.isHosteller ?? residentialStatus !== "dayscholar"}
            semesterId={currSemesterID}
            goal={settings?.targetAttendance ?? 75}
            creds={creds}
            refreshKey={refreshKey}
            onOpen={handleCardClick}
          />
        );
      case "credentials":
        return (
          <LoginSettings
            vtop={{
              user: changedUsername,
              setUser: setChangedUsername,
              password: changedPassword,
              setPassword: setChangedPassword,
              onSave: () => setPassword([changedUsername, changedPassword]),
            }}
            moodle={{
              user: lmsUsername,
              setUser: setLmsUsername,
              password: lmsPassword,
              setPassword: setLmsPassword,
              onSave: saveLms,
            }}
            library={{
              user: kohaCard,
              setUser: setKohaCard,
              password: kohaPassword,
              setPassword: setKohaPassword,
              onSave: saveKoha,
            }}
            accounts={credAccounts}
            refreshing={refreshingCreds}
            onRefresh={handleRefreshCreds}
            go={setScreen}
            onForget={() => setForgetConfirmOpen(true)}
            onClear={handleLogOutRequest}
          />
        );
      case "privacy":
        return <PrivacySettings {...page} go={setScreen} />;
      case "preferences":
        return <AppearanceSettings {...page} decimalValues={decimalValues} setDecimalValues={setDecimalValues} />;
      case "home":
        return <HomeSettings {...page} />;
      case "notifications":
        return <PushNotificationManager />;
      case "academic":
        return (
          <StudySettings
            {...page}
            currentSemester={currSemesterID}
            semester={selectedSemester}
            setSemester={setSelectedSemester}
            onSaveSemester={handleSaveSemester}
            calendarType={calendarType}
            setCalendarType={setCalendarType}
            residentialStatus={residentialStatus}
            setResidentialStatus={setResidentialStatus}
            withBus={isDayscholarWithBus}
            setWithBus={setIsDayscholarWithBus}
          />
        );
      case "sync":
        return (
          <SyncSettings
            {...page}
            customModes={customSyncModes}
            reloadAllData={reloadAllData}
            setReloadAllData={setReloadAllData}
            go={setScreen}
          />
        );
      case "sync-modes":
        return (
          <SyncModesPage
            {...page}
            customModes={customSyncModes}
            setCustomModes={setCustomSyncModes}
            onRun={onRunSyncMode}
          />
        );
      case "advanced":
        return (
          <AdvancedSettings
            serverName={apiChoice === "backup" ? "Backup" : apiChoice === "custom" ? "Custom" : "Main"}
            go={setScreen}
            onResetSettings={() => setSettings((prev: Settings) => resetSettings(prev))}
            onReloadData={reloadMyData}
            onClearAll={clearEverything}
          />
        );
      case "servers":
        return <ServerSettings onChanged={setApiChoice} />;
      case "storage":
        return <LocalStorageSubpage />;
      case "about":
        // The About tab shows the same body, so the two can't disagree.
        return (
          <AboutBody
            setActiveSubpage={(sub) => {
              if (sub === "changelog") setShowChangelog(true);
              else if (sub === "hallOfFame") setShowHallOfFame(true);
              else if (sub === "team") setShowTeam(true);
            }}
          />
        );
    }
  };

  /* ─────────────────────────────────────────────────────────────
     MAIN RENDER
  ───────────────────────────────────────────────────────────── */

  return (
    /*
     * This wrapper exists only to host the overlay modals below, and to clear
     * the mobile bottom nav. It deliberately carries no horizontal padding and
     * no max-width.
     *
     * It used to be `px-3 sm:px-6 md:px-8 max-w-6xl mx-auto`, wrapped around a
     * `PageShell` that is *already* `max-w-4xl mx-auto` — so the settings
     * content was inset twice: once by the wrapper's own padding, and again by
     * centring a narrower column inside a wider capped one. Every other page
     * in the app (Event Hub, Club Hub, Free Classrooms) is mounted with no
     * padding and no width cap, and lets `PageShell` own the column, so this
     * now does too.
     *
     * `pb-16 md:pb-0` is the same single-source idea vertically: `PageShell`
     * already supplies `md:pb-8`, so the wrapper only adds clearance where
     * `PageShell` has none — on a phone, where the bottom nav would otherwise
     * sit over the last row.
     */
    <div className="w-full pb-16 md:pb-0">
      {/* Footer Modals */}
      {showChangelog && <ChangelogModal handleClose={() => setShowChangelog(false)} />}
      {showHallOfFame && <HallOfFameModal handleClose={() => setShowHallOfFame(false)} />}
      {showTeam && <TeamModal handleClose={() => setShowTeam(false)} />}

      {/* Detail sheets — bottom sheets instead of the desktop Modal so the
          full list works the same on a phone (swipe-down, system back, no
          centered dialog). */}
      {activeModal === "ept" && creds && (
        <BottomSheet
          onClose={closeModal}
          overlayId="profile-ept-schedule"
          maxWidth="max-w-2xl"
          title="EPT Schedule"
          closeLabel="Close EPT schedule"
        >
          <div className="space-y-4 pb-2">
            {(() => {
              let w: any = null;
              try {
                w = JSON.parse(localStorage.getItem("cache_whoami") || "null");
              } catch {}
              const ept = w?.eptSchedule;
              if (!ept) return <p className="text-sm text-text-muted">No EPT schedule data available.</p>;
              const msg = ept.message || ept.messages?.warning || ept.messages?.success;
              const tables = Array.isArray(ept.tables) ? ept.tables : [];
              if (tables.length === 0 && msg) {
                return (
                  <div className="p-4 rounded-xl bg-warning-surface text-warning-foreground border border-border-ink text-sm font-medium">
                    {msg}
                  </div>
                );
              }
              return (
                <div className="space-y-4">
                  {msg && (
                    <div className="p-3 rounded-xl bg-warning-surface text-warning-foreground border border-border-ink text-sm">
                      {msg}
                    </div>
                  )}
                  {tables.map((t: any, ti: number) => {
                    const headers = t.headers || (t.rows?.[0] ? Object.keys(t.rows[0]) : []);
                    return (
                      <div key={ti} className="rounded-xl border-2 border-border-ink overflow-hidden">
                        {t.caption && (
                          <div className="px-3 py-2 text-xs font-semibold bg-surface-secondary border-b border-border-ink">
                            {t.caption}
                          </div>
                        )}
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-surface-secondary">
                                {headers.map((h: string, i: number) => (
                                  <th
                                    key={i}
                                    className="px-3 py-2 text-left font-bold text-text-muted uppercase tracking-wider"
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-ink ">
                              {(t.rows || []).map((row: any, ri: number) => (
                                <tr key={ri}>
                                  {headers.map((h: string, ci: number) => (
                                    <td key={ci} className="px-3 py-2 text-text-primary whitespace-nowrap">
                                      {row?.[h] ?? row?.[String(ci)] ?? "-"}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </BottomSheet>
      )}
      {activeModal === "reg" && creds && (
        <BottomSheet
          onClose={closeModal}
          overlayId="profile-reg-schedule"
          maxWidth="max-w-sm"
          title="Registration Schedule"
          closeLabel="Close registration schedule"
        >
          <div className="space-y-4 pb-2">
            <RegistrationModalContent creds={creds} onClose={closeModal} />
          </div>
        </BottomSheet>
      )}
      {activeModal === "bank" && creds && (
        <BottomSheet
          onClose={closeModal}
          overlayId="profile-bank-info"
          maxWidth="max-w-md"
          title="Bank Information"
          closeLabel="Close bank information"
        >
          <div className="space-y-4 pb-2">
            <BankDayStatusModal endpoint="bank-info" title="Bank Info" creds={creds} />
          </div>
        </BottomSheet>
      )}
      {activeModal === "day" && creds && (
        <BottomSheet
          onClose={closeModal}
          overlayId="profile-dayboarder"
          maxWidth="max-w-md"
          title="Dayboarder Information"
          closeLabel="Close dayboarder information"
        >
          <div className="space-y-4 pb-2">
            <BankDayStatusModal endpoint="dayboarder" title="Dayboarder Info" creds={creds} />
          </div>
        </BottomSheet>
      )}

      {forgetConfirmOpen && (
        <BottomSheet
          onClose={() => setForgetConfirmOpen(false)}
          overlayId="profile-forget-credentials"
          maxWidth="max-w-md"
          title="Forget logins and sign out?"
          subtitle="You will need to sign in again to sync."
          icon={<KeyRound className="w-5 h-5" />}
          accent="bg-warning-surface border-border-ink text-warning-foreground"
          closeLabel="Cancel"
        >
          <div className="space-y-4 pb-2">
            <div className="space-y-2 rounded-[10px] border-2 border-border-ink p-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-text-muted">Removed</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-text-primary">
                <li>Saved VTOP, Moodle, library and VITOL logins on this device</li>
                <li>The active VTOP and EventHub sessions</li>
              </ul>
            </div>
            <div className="space-y-2 rounded-[10px] border-2 border-border-ink p-4">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-text-muted">Kept</p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-text-primary">
                <li>Tasks, FFCS plans and friends</li>
                <li>Settings, theme and the cached timetable</li>
              </ul>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setForgetConfirmOpen(false)}
                className="min-h-11 cursor-pointer rounded-[10px] px-4 text-sm border-2 border-border-ink bg-surface font-mono font-bold uppercase tracking-[0.06em] text-text-primary shadow-brutal-sm brutal-press"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmForgetCredentials}
                className="min-h-11 cursor-pointer rounded-[10px] px-4 text-sm border-2 border-border-ink bg-coral font-mono font-bold uppercase tracking-[0.06em] text-obsidian shadow-brutal-sm brutal-press"
              >
                Forget logins and sign out
              </button>
            </div>
          </div>
        </BottomSheet>
      )}

      {/* ── Settings: one hub → section flow for every breakpoint ──────────
          One `PageShell` for the whole flow, so the header — eyebrow, title,
          subtitle, back button — is described in one place and a section is
          genuinely a subpage of this page rather than a sibling screen with a
          second copy of the same chrome. `onBack` is only passed off the hub,
          which is what makes the back button appear at all. System back walks
          the same way via the overlay stack, so the two cannot disagree. */}
      {/* The section on show, or null on the hub. Looked up once so the header
          below does not repeat the same `find` for its title and its subtitle. */}
      {(() => {
        // Sections and drill-downs both title the header, so the lookup has to
        // span both. Doing it once here is what stops the header below repeating
        // the same two `find`s.
        const sec = activeSection ? SECTIONS.find((s) => s.id === activeSection) : null;
        const drill = activeSection && !sec ? DRILLDOWNS[activeSection] : undefined;
        return (
          <PageShell
            eyebrow={activeSection ? "Settings" : undefined}
            title={sec?.label ?? drill?.label ?? "Settings"}
            subtitle={sec ? sec.subtitle : drill ? drill.subtitle : "Your account, the app and your data"}
            onBack={screens.canGoBack ? screens.back : undefined}
          >
            <SubpageScreen id={screens.screen}>
              {activeSection === null ? (
                <SettingsHub
                  name={resolvedDisplayName}
                  regNumber={resolvedUsername}
                  photo={shownPhoto}
                  isLoggedIn={!!isLoggedIn}
                  isDemo={isDemo}
                  values={hubValues}
                  go={setScreen}
                  onSync={onRunSyncMode ? () => onRunSyncMode(settings?.defaultSyncMode || "quarterly") : undefined}
                  onShortcuts={onOpenShortcutsHelp}
                  onSignOut={handleLogOutRequest}
                />
              ) : (
                getSectionContent(activeSection)
              )}
            </SubpageScreen>
          </PageShell>
        );
      })()}
    </div>
  );
}
