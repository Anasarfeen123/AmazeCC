import { KeyRound, Landmark, LockKeyhole, Server, Smartphone, type LucideIcon } from "lucide-react";

type Stop = { icon: LucideIcon; name: string; badge: string; good?: boolean; text: string };

/*
 * Checked against the code on 2026-12-24 (credentialVault.ts, privateSignIn,
 * the API's login route and relay). Keep it in step with /privacy.
 */
const USUAL: Stop[] = [
  {
    icon: Smartphone,
    name: "Your device",
    badge: "Saved encrypted",
    good: true,
    text: "So you don't type it every time.",
  },
  {
    icon: Server,
    name: "AmazeCC server",
    badge: "Never saved",
    good: true,
    text: "Uses it to sign in to VTOP for you.",
  },
  { icon: Landmark, name: "VTOP", badge: "Checks it", text: "Your records come back to your device." },
];

const PRIVATE: Stop[] = [
  { icon: Smartphone, name: "Your device", badge: "Locks it", good: true, text: "Encrypted here before it leaves." },
  {
    icon: Server,
    name: "AmazeCC server",
    badge: "Can't read it",
    good: true,
    text: "Only carries the locked password.",
  },
  { icon: Landmark, name: "VTOP", badge: "Opens it", text: "Your records come back to your device." },
];

/** Where the VTOP password goes, stop by stop, for the usual or Private sign-in. */
export default function PasswordPath({ isPrivate }: { isPrivate: boolean }) {
  const Traveller = isPrivate ? LockKeyhole : KeyRound;
  return (
    <div className="relative">
      <div aria-hidden className="absolute bottom-9 left-[18px] top-5 border-l-2 border-dashed border-border-ink">
        <span
          key={String(isPrivate)}
          className="password-path-dot absolute -left-[12px] flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-border-ink bg-highlight text-highlight-foreground"
        >
          <Traveller size={12} strokeWidth={2.5} />
        </span>
      </div>
      <ol className="space-y-7" aria-label="Where your password goes">
        {(isPrivate ? PRIVATE : USUAL).map(({ icon: Icon, name, badge, good, text }) => (
          <li key={name} className="flex items-start gap-3">
            <span
              aria-hidden
              className="relative flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] border-2 border-border-ink bg-secondary text-secondary-foreground"
            >
              <Icon size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-bold text-text-heading">{name}</span>
                <span
                  key={badge}
                  className={`password-path-badge rounded-[6px] border-2 border-border-ink px-1.5 font-mono text-xs font-bold ${
                    good ? "bg-success-surface text-success-foreground" : "bg-surface-secondary text-text-primary"
                  }`}
                >
                  {badge}
                </span>
              </span>
              <span className="block text-sm leading-snug text-text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
