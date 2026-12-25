"use client";

import { Database, EyeOff, FileText, Fingerprint, KeyRound, ShieldCheck } from "lucide-react";
import { privacyCategories, setPrivacyMode } from "@/lib/privacyMode";
import type { Settings } from "@/store/settingsAtoms";
import AppLockOption from "../../shared/AppLockOption";
import PrivateSignInOption from "../../shared/PrivateSignInOption";
import { SegmentedControl } from "../../shared/primitives";
import { SettingBox, SettingLine, SettingLink, SettingSwitch } from "./SettingBox";
import type { SettingsScreen } from "./sections";
import type { SettingsPageProps } from "./types";

export default function PrivacySettings({
  settings,
  update,
  go,
}: SettingsPageProps & { go: (screen: SettingsScreen) => void }) {
  const on = privacyCategories(settings).length > 0;
  return (
    <div className="space-y-5">
      <SettingBox name="When others can see your screen" icon={EyeOff} tone="violet">
        <SettingSwitch
          title="Privacy mode"
          hint="Covers your CGPA and GPA on Home, the sidebar and your profile card. Tap one to peek. On a keyboard: Alt + P."
          checked={on}
          onChange={(next) => update(setPrivacyMode(settings as Settings, next))}
        />
        {on ? (
          <>
            <SettingSwitch
              title="Take the CGPA card off Home"
              hint="Leaves the card out instead of covering it."
              checked={settings.privacyRemoveCgpaCard !== false}
              onChange={(next) => update({ privacyRemoveCgpaCard: next })}
            />
            <SettingLine wide title="Cover style" hint="What sits on top of a hidden number.">
              <SegmentedControl
                grow
                value={settings.privacyCoverStyle ?? "comic"}
                onChange={(v) => update({ privacyCoverStyle: v as "comic" | "marker" })}
                options={[
                  { value: "comic", label: "#@%!", title: "Comic" },
                  { value: "marker", label: "Marker" },
                ]}
              />
            </SettingLine>
          </>
        ) : null}
        <SettingSwitch
          title="Show my VTOP photo"
          hint="On Home, the sidebar and your profile. Off shows the logo or your initials."
          checked={settings.showProfilePhoto ?? false}
          onChange={(next) => update({ showProfilePhoto: next, profilePhotoChosen: true })}
        />
      </SettingBox>

      <SettingBox name="Locks" icon={Fingerprint} tone="emerald">
        <div className="space-y-3 p-4">
          <AppLockOption />
          <PrivateSignInOption />
        </div>
      </SettingBox>

      <SettingBox name="Your data" icon={ShieldCheck} tone="sky">
        <SettingLink
          title="Data on this device"
          hint="See everything AmazeCC has saved in this browser."
          icon={Database}
          tone="sky"
          onClick={() => go("storage")}
        />
        <SettingLink
          title="Saved logins"
          hint="Change or remove your VTOP, Moodle and library logins."
          icon={KeyRound}
          tone="amber"
          onClick={() => go("credentials")}
        />
        <SettingLink
          title="Privacy policy"
          hint="What we store, where, and what we never see."
          icon={FileText}
          tone="emerald"
          href="/privacy"
        />
      </SettingBox>
    </div>
  );
}
