"use client";

import { getAssetPath } from "@/lib/utils";

import { useState, useEffect } from "react";
import { useAtom } from "jotai";
import { settingsAtom } from "@/store";
import { AlertTriangle, Bell, CheckCircle, ListChecks, Moon, Send } from "lucide-react";
import { REMINDERS_STATE } from "@/lib/reminders";
import { FIELD_INPUT } from "@/lib/uiTokens";
import { SegmentedControl } from "../shared/primitives";
import { ACTION_BUTTON, SettingBox, SettingLine, SettingSwitch } from "./settings/SettingBox";

// Cryptographically valid uncompressed NIST P-256 ECDSA VAPID Public Key (65 bytes starting with 0x04)
const DEFAULT_VAPID_PUBLIC_KEY =
  "BPWVsRBGW3upzaJFeMS2vd-U8YheUIu7_d1h4zQKqPv7KH-s27CnpGlZHKnjy0aVqTQmQUjCMIk3LITlQsBZuy8";

function urlBase64ToUint8Array(base64String: string) {
  if (!base64String) return new Uint8Array(0);
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  try {
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  } catch (e) {
    console.error("Invalid VAPID Base64 key:", e);
    return new Uint8Array(0);
  }
}

export default function PushNotificationManager() {
  const [settings, setSettings] = useAtom(settingsAtom);
  const [isSupported, setIsSupported] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [fetchStatus, setFetchStatus] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [sentByServer, setSentByServer] = useState(false);

  useEffect(() => setSentByServer(localStorage.getItem(REMINDERS_STATE) === "sent"), []);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true);
      registerServiceWorker();
    }
  }, []);

  async function registerServiceWorker() {
    try {
      const registration = await navigator.serviceWorker.register(getAssetPath("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.getSubscription();
      setSubscription(sub);
    } catch (e) {
      console.warn("Service worker registration error:", e);
    }
  }

  const updateSettingField = (key: keyof typeof settings, value: any) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      return next;
    });
  };

  async function subscribeToPush() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setFetchStatus(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setFetchStatus("Permission denied. Allow notifications for AmazeCC in your browser settings, then try again.");
        return;
      }

      const rawVapidKey =
        settings?.customVapidKey?.trim() ||
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ||
        DEFAULT_VAPID_PUBLIC_KEY;

      const registration = await navigator.serviceWorker.ready;
      let sub = await registration.pushManager.getSubscription();

      if (sub) {
        try {
          await sub.unsubscribe();
        } catch {}
      }

      const keyArray = urlBase64ToUint8Array(rawVapidKey);
      try {
        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyArray,
        });
      } catch (vapidErr: any) {
        console.warn("Uint8Array applicationServerKey failed, trying raw string key:", vapidErr);
        try {
          sub = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: rawVapidKey,
          });
        } catch (stringErr) {
          throw vapidErr;
        }
      }

      setSubscription(sub);
      updateSettingField("pushNotificationsEnabled", true);

      // Trigger local welcome alert via ServiceWorker to ensure click event opens PWA
      const notificationData = { url: window.location.origin };
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification("AmazeCC notifications are on", {
          body: "Notifications are ready. Tap to open AmazeCC.",
          icon: "/favicon.ico",
          data: notificationData,
        });
      } else {
        new Notification("AmazeCC notifications are on", {
          body: "Notifications are ready. Tap to open AmazeCC.",
          icon: "/favicon.ico",
          data: notificationData,
        });
      }

      // Backend subscription registration (/api/notifications/subscribe) was
      // retired with the API alignment; the browser subscription above is the
      // single source of truth now.

      setFetchStatus("Notifications are on.");
      setTimeout(() => setFetchStatus(null), 4000);
    } catch (error: any) {
      console.error("Push subscription failed:", error);
      setFetchStatus("Could not enable notifications on this device. Try again after reloading.");
    }
  }

  async function unsubscribeFromPush() {
    if (!subscription) return;
    try {
      await subscription.unsubscribe();
      // /api/notifications/unsubscribe was retired; unsubscribing the browser
      // subscription above is all that is needed.
      setSubscription(null);
      updateSettingField("pushNotificationsEnabled", false);
      setFetchStatus("Notifications are off.");
      setTimeout(() => setFetchStatus(null), 3000);
    } catch (error: any) {
      console.error("Unsubscribe error:", error);
      setFetchStatus("Could not turn notifications off. Try again.");
    }
  }

  const sendTestNotification = async () => {
    setIsTesting(true);
    setFetchStatus(null);

    try {
      if (typeof window === "undefined" || !("Notification" in window)) {
        throw new Error("Notifications not supported");
      }

      if (Notification.permission !== "granted") {
        const p = await Notification.requestPermission();
        if (p !== "granted") throw new Error("Permission denied");
      }

      const options = {
        body: "Your test notification works. Tap to open AmazeCC.",
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        vibrate: settings?.pushVibrationEnabled !== false ? [100, 50, 100] : undefined,
        data: { url: window.location.origin },
        silent: settings?.pushSoundEnabled === false,
      };

      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification("It works", options);
      } else {
        new Notification("It works", options);
      }

      setFetchStatus("Test sent. Check your notifications.");
    } catch (err: any) {
      console.error("Push test failed:", err);
      setFetchStatus("The test notification could not be sent.");
    } finally {
      setIsTesting(false);
      setTimeout(() => setFetchStatus(null), 4000);
    }
  };

  const isEnabled = !!subscription && settings?.pushNotificationsEnabled !== false;
  const isErrorStatus = fetchStatus && /error|failed|denied|invalid|could not/i.test(fetchStatus);

  if (!isSupported) {
    return (
      <SettingBox name="Notifications" icon={Bell} tone="amber">
        <p className="p-4 text-base text-text-primary">
          This browser can&apos;t show notifications. On an iPhone, add AmazeCC to your home screen first and open it
          from there.
        </p>
      </SettingBox>
    );
  }

  return (
    <div className="space-y-5">
      <SettingBox name="Notifications" icon={Bell} tone="amber">
        <SettingSwitch
          title="Notifications on this device"
          hint={isEnabled ? undefined : "Classes, exams and low attendance. You choose which after turning it on."}
          checked={isEnabled}
          onChange={(on) => void (on ? subscribeToPush() : unsubscribeFromPush())}
        />
        {isEnabled ? (
          <SettingLine title="Try it" hint="Sends one to this device now.">
            <button
              type="button"
              onClick={sendTestNotification}
              disabled={isTesting}
              className={`${ACTION_BUTTON} bg-surface text-text-primary`}
            >
              <Send className="h-4 w-4" aria-hidden />
              {isTesting ? "Sending" : "Send a test"}
            </button>
          </SettingLine>
        ) : null}
        {fetchStatus ? (
          <p
            role="status"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold ${
              isErrorStatus ? "bg-danger-surface text-danger-foreground" : "bg-success-surface text-success-foreground"
            }`}
          >
            {isErrorStatus ? (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <CheckCircle className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {fetchStatus}
          </p>
        ) : null}
      </SettingBox>

      {isEnabled ? (
        <>
          <SettingBox
            name="What to tell you about"
            icon={ListChecks}
            tone="sky"
            note={
              sentByServer
                ? undefined
                : "For now, class and exam reminders arrive only while AmazeCC is open on this device."
            }
          >
            <SettingSwitch
              title="Classes"
              hint="Before each class starts, with the room."
              checked={settings.notifyClassReminders !== false}
              onChange={(on) => updateSettingField("notifyClassReminders", on)}
            />
            {settings.notifyClassReminders !== false ? (
              <SettingLine wide title="How early">
                <SegmentedControl
                  grow
                  value={String(settings.classReminderLeadMinutes || 15)}
                  onChange={(v) => updateSettingField("classReminderLeadMinutes", Number(v))}
                  options={["5", "10", "15", "30"].map((m) => ({ value: m, label: `${m} min` }))}
                />
              </SettingLine>
            ) : null}
            <SettingSwitch
              title="Exams"
              hint="Date, time and seat before each exam."
              checked={settings.notifyExamAlerts !== false}
              onChange={(on) => updateSettingField("notifyExamAlerts", on)}
            />
            <SettingSwitch
              title="Attendance below your goal"
              hint={`When a sync shows a course under ${settings.targetAttendance ?? 75}%.`}
              checked={settings.notifyAttendanceDrop !== false}
              onChange={(on) => updateSettingField("notifyAttendanceDrop", on)}
            />
          </SettingBox>

          <SettingBox name="Sound and quiet hours" icon={Moon} tone="violet">
            <SettingSwitch
              title="Sound"
              hint="Off shows them silently."
              checked={settings.pushSoundEnabled !== false}
              onChange={(on) => updateSettingField("pushSoundEnabled", on)}
            />
            <SettingSwitch
              title="Quiet hours"
              hint="No class, exam or task reminders between these times."
              checked={settings.pushQuietHoursEnabled === true}
              onChange={(on) => updateSettingField("pushQuietHoursEnabled", on)}
            />
            {settings.pushQuietHoursEnabled ? (
              <SettingLine wide title="From and to">
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    aria-label="Quiet hours start"
                    value={settings.pushQuietHoursStart || "22:00"}
                    onChange={(e) => e.target.value && updateSettingField("pushQuietHoursStart", e.target.value)}
                    className={`${FIELD_INPUT} min-w-0 !px-2.5`}
                  />
                  <span className="text-sm text-text-muted">to</span>
                  <input
                    type="time"
                    aria-label="Quiet hours end"
                    value={settings.pushQuietHoursEnd || "07:00"}
                    onChange={(e) => e.target.value && updateSettingField("pushQuietHoursEnd", e.target.value)}
                    className={`${FIELD_INPUT} min-w-0 !px-2.5`}
                  />
                </div>
              </SettingLine>
            ) : null}
          </SettingBox>

          <details className="rounded-[14px] border-2 border-border-ink bg-surface px-4">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-text-primary">
              Custom notification key (only if you run your own server)
            </summary>
            <input
              type="text"
              aria-label="Custom notification key"
              placeholder="Leave empty to use ours"
              value={settings.customVapidKey || ""}
              onChange={(e) => updateSettingField("customVapidKey", e.target.value)}
              className={`${FIELD_INPUT} mb-4 font-mono`}
            />
          </details>
        </>
      ) : null}
    </div>
  );
}
