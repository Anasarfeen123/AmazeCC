import type { Settings } from "@/store/settingsAtoms";

export interface SettingsPageProps {
  settings: Partial<Settings>;
  /** Saves the given settings and leaves the rest alone. */
  update: (patch: Partial<Settings>) => void;
}
