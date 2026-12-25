"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2, LogIn } from "lucide-react";
import { confirmItsYou } from "@/lib/appLock";
import { FIELD_INPUT, TONE_ICON_TILE } from "@/lib/uiTokens";
import PrivateSignInOption, { usePrivateSignIn } from "../PrivateSignInOption";
import { SYNC_PLAIN, SYNC_PRIMARY } from "./SyncMessage";

/** Sign in without leaving the page that asked for it. */
export default function SyncLoginForm({
  username,
  password,
  savedPassword,
  error,
  busy,
  firstTime,
  onUsername,
  onPassword,
  onSubmit,
  onClose,
}: {
  username: string;
  password: string;
  /** The box holds a password saved earlier, so App lock guards showing it. */
  savedPassword: boolean;
  error: string | null;
  busy: boolean;
  firstTime: boolean;
  onUsername: (v: string) => void;
  onPassword: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(false);
  const privateSignIn = usePrivateSignIn();
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 pb-1">
      <div className="flex items-center gap-3.5">
        <span
          aria-hidden
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] border-2 !border-border-ink tone-fill ${TONE_ICON_TILE.amber}`}
        >
          <KeyRound className="h-7 w-7" strokeWidth={2.4} />
        </span>
        <div className="min-w-0">
          <h2 className="font-title text-2xl font-extrabold leading-tight text-text-heading">Sign in with VTOP</h2>
          <p className="mt-1 text-sm leading-snug text-text-primary">
            {firstTime
              ? "The first sync fetches everything, so it takes a little longer."
              : "Then we fetch what's new."}
          </p>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border-2 !border-border-ink bg-danger-surface p-3 text-sm font-semibold leading-snug text-danger-foreground"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}

      <label className="block space-y-1.5">
        <span className="block text-sm font-bold text-text-heading">VTOP username</span>
        <input
          type="text"
          autoComplete="username"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Usually your register number"
          value={username}
          onChange={(e) => onUsername(e.target.value.toUpperCase())}
          disabled={busy}
          className={`${FIELD_INPUT} !text-base`}
        />
      </label>

      <div className="space-y-1.5">
        <label htmlFor="sync-login-password" className="block text-sm font-bold text-text-heading">
          VTOP password
        </label>
        <div className="relative">
          <input
            id="sync-login-password"
            type={shown ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => onPassword(e.target.value)}
            disabled={busy}
            className={`${FIELD_INPUT} !pr-12 !text-base`}
          />
          <button
            type="button"
            aria-label={shown ? "Hide password" : "Show password"}
            onClick={async () => {
              if (shown || !savedPassword || (await confirmItsYou())) setShown(!shown);
            }}
            className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:text-text-heading"
          >
            {shown ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>

      <PrivateSignInOption disabled={busy} />

      <p className="text-sm leading-relaxed text-text-muted">
        {privateSignIn
          ? "Your login is saved encrypted on this device."
          : "Your login is saved encrypted on this device. It goes to VTOP through our server, which doesn't keep it."}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <button type="submit" disabled={busy} className={`${SYNC_PRIMARY} sm:order-2`}>
          {busy ? (
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden />
          ) : (
            <LogIn className="h-5 w-5" aria-hidden />
          )}
          {busy ? "Signing in" : "Sign in and sync"}
        </button>
        <button type="button" onClick={onClose} disabled={busy} className={SYNC_PLAIN}>
          Not now
        </button>
      </div>
    </form>
  );
}
