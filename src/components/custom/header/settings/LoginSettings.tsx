"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Library,
  LogOut,
  RefreshCcw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { confirmItsYou } from "@/lib/appLock";
import { FIELD_INPUT } from "@/lib/uiTokens";
import { usePrivateSignIn } from "../../shared/PrivateSignInOption";
import { ACTION_BUTTON, SettingBox, SettingLink } from "./SettingBox";
import type { SettingsScreen } from "./sections";

export interface LoginFields {
  user: string;
  setUser: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  onSave: () => void;
}

export interface PortalAccount {
  account?: string;
  username?: string;
  password?: string;
  defaultCredentials?: string;
  url?: string;
}

const SQUARE =
  "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-text-muted transition-colors hover:bg-surface-secondary hover:text-text-heading";

/** One saved login: name, password, save. With App lock on, showing a password asks first. */
function LoginForm({
  name,
  userLabel,
  placeholder,
  note,
  fields,
  required = false,
}: {
  name: string;
  userLabel: string;
  placeholder: string;
  note?: ReactNode;
  fields: LoginFields;
  required?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const [saved, setSaved] = useState(false);
  const empty = !fields.user || !fields.password;
  return (
    <form
      className="space-y-3.5 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        fields.onSave();
        setSaved(true);
        window.setTimeout(() => setSaved(false), 2500);
      }}
    >
      <div className="grid gap-3.5 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="block text-sm font-bold text-text-heading">{userLabel}</span>
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={fields.user}
            placeholder={placeholder}
            onChange={(e) => fields.setUser(e.target.value)}
            className={FIELD_INPUT}
          />
        </label>
        <div className="space-y-1.5">
          <label htmlFor={`${name}-password`} className="block text-sm font-bold text-text-heading">
            Password
          </label>
          <div className="relative">
            <input
              id={`${name}-password`}
              type={shown ? "text" : "password"}
              autoComplete="off"
              value={fields.password}
              onChange={(e) => fields.setPassword(e.target.value)}
              className={`${FIELD_INPUT} !pr-12`}
            />
            <button
              type="button"
              aria-label={shown ? "Hide password" : "Show password"}
              onClick={async () => {
                if (shown || (await confirmItsYou())) setShown(!shown);
              }}
              className={`absolute right-0 top-1/2 -translate-y-1/2 ${SQUARE}`}
            >
              {shown ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </div>
      {note ? <p className="text-sm text-text-muted">{note}</p> : null}
      <button
        type="submit"
        disabled={required && empty}
        className={`${ACTION_BUTTON} bg-primary text-primary-foreground`}
      >
        {saved ? <Check className="h-4 w-4" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
        <span role="status">{saved ? "Saved" : "Save login"}</span>
      </button>
    </form>
  );
}

function AccountLine({ row }: { row: PortalAccount }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState("");
  const password = row.password || row.defaultCredentials || "";
  const copy = async (what: "username" | "password", text: string) => {
    if (what === "password" && !(await confirmItsYou())) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {}
  };
  const icon = (what: string) =>
    copied === what ? (
      <Check className="h-4 w-4 text-success-foreground" aria-hidden />
    ) : (
      <Copy className="h-4 w-4" aria-hidden />
    );
  return (
    <div className="px-4 py-3.5">
      <p className="text-base font-bold text-text-heading">{row.account || "Portal account"}</p>
      {row.url && row.url !== "-" ? (
        <a
          href={row.url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-sm font-medium text-primary underline underline-offset-2"
        >
          {row.url}
        </a>
      ) : null}
      {row.username ? (
        <div className="mt-1 flex items-center gap-2">
          <p className="min-w-0 flex-1 break-all text-sm text-text-primary">
            <span className="text-text-muted">Username: </span>
            {row.username}
          </p>
          <button
            type="button"
            aria-label="Copy username"
            onClick={() => copy("username", row.username!)}
            className={SQUARE}
          >
            {icon("username")}
          </button>
        </div>
      ) : null}
      {password ? (
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 break-all text-sm text-text-primary">
            <span className="text-text-muted">Password: </span>
            <span className="font-mono">{shown ? password : "••••••••"}</span>
          </p>
          <button
            type="button"
            aria-label={shown ? "Hide password" : "Show password"}
            onClick={async () => {
              if (shown || (await confirmItsYou())) setShown(!shown);
            }}
            className={SQUARE}
          >
            {shown ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
          <button
            type="button"
            aria-label="Copy password"
            onClick={() => copy("password", password)}
            className={SQUARE}
          >
            {icon("password")}
          </button>
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {copied ? `Copied ${copied}` : ""}
      </span>
    </div>
  );
}

/** The student's saved logins, the ones VTOP lists for them, and signing out. */
export default function LoginSettings({
  vtop,
  moodle,
  library,
  accounts,
  refreshing,
  onRefresh,
  go,
  onForget,
  onClear,
}: {
  vtop: LoginFields;
  moodle: LoginFields;
  library: LoginFields;
  accounts: PortalAccount[];
  refreshing: boolean;
  onRefresh: () => void;
  go: (screen: SettingsScreen) => void;
  onForget: () => void;
  onClear: () => void;
}) {
  const privateSignIn = usePrivateSignIn();
  return (
    <div className="space-y-5">
      <p className="px-1 text-base leading-relaxed text-text-primary">
        {privateSignIn
          ? "Your logins are saved encrypted on this device. When you sign in, your password is encrypted here and only VIT can open it."
          : "Your logins are saved encrypted on this device. When you sign in or sync, they go to VTOP through the AmazeCC server, which doesn't keep them."}
      </p>

      <SettingBox name="VTOP" icon={GraduationCap} tone="sky">
        <LoginForm name="vtop" userLabel="Username" placeholder="Your VTOP username" fields={vtop} required />
        <SettingLink
          title="App lock and Private sign-in"
          hint="Extra protection for these logins."
          icon={ShieldCheck}
          tone="emerald"
          onClick={() => go("privacy")}
        />
      </SettingBox>

      <SettingBox name="Moodle (LMS)" icon={BookOpen} tone="emerald">
        <LoginForm
          name="moodle"
          userLabel="Username"
          placeholder="Your LMS username"
          note="For course material and deadlines. The app reloads once after you save."
          fields={moodle}
        />
      </SettingBox>

      <SettingBox name="Library (Koha)" icon={Library} tone="amber">
        <LoginForm name="library" userLabel="Card number" placeholder="Usually your register number" fields={library} />
      </SettingBox>

      <SettingBox
        name="Other VIT logins"
        icon={KeyRound}
        tone="violet"
        note="VTOP lists these for your account with their default passwords. If you still use a default password, change it."
      >
        {accounts.map((row, i) => (
          <AccountLine key={i} row={row} />
        ))}
        <div className="p-4">
          {accounts.length === 0 ? (
            <p className="mb-3 text-sm text-text-primary">None here yet. Get them from VTOP.</p>
          ) : null}
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className={`${ACTION_BUTTON} bg-surface text-text-primary`}
          >
            <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden />
            {refreshing ? "Getting them" : accounts.length === 0 ? "Get from VTOP" : "Refresh"}
          </button>
        </div>
      </SettingBox>

      <SettingBox name="Sign out" icon={LogOut} tone="red">
        <SettingLink
          title="Forget my logins"
          hint="Signs you out. Tasks, FFCS plans, friends and settings stay for next time."
          icon={KeyRound}
          tone="amber"
          onClick={onForget}
        />
        <SettingLink
          danger
          title="Sign out and clear everything"
          hint="Also removes tasks, plans and all saved data. Only your theme stays."
          icon={Trash2}
          tone="red"
          onClick={onClear}
        />
      </SettingBox>
    </div>
  );
}
