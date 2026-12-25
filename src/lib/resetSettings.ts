import { defaultSettings, type Settings } from "@/store/settingsAtoms";

/** Who you are and what you study: a settings reset must not change these. */
const KEEP: (keyof Settings)[] = [
  "currSemesterID",
  "calendarType",
  "residentialStatus",
  "isDayscholarWithBus",
  "friendlyName",
  "interfaceChosen",
  "pushNotificationsEnabled",
  "customVapidKey",
];

/** Every setting back to its first value, except the ones that describe the student. */
export function resetSettings(current: Settings): Settings {
  const kept = Object.fromEntries(KEEP.filter((k) => current[k] !== undefined).map((k) => [k, current[k]]));
  return { ...defaultSettings, ...kept };
}
