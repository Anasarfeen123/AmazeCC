"use client";

import { useMemo, useState } from "react";
import { useAtomValue } from "jotai";
import { BedDouble, Check, Copy, Eye, EyeOff, IdCard, MapPin, Pencil, Phone, UsersRound } from "lucide-react";
import { summariseAttendance } from "@/lib/attendanceSummary";
import { totalCreditsEarned } from "@/lib/credits";
import { FIELD_INPUT } from "@/lib/uiTokens";
import { attendanceDataAtom, marksDataAtom } from "@/store/dataAtoms";
import { unifiedAcademicsAtom } from "@/store/unifiedAtoms";
import type { UnifiedUserIdentity } from "@/types";
import AcknowledgementCards from "../../profile/AcknowledgementCards";
import ProfileStatusCards from "../../profile/ProfileStatusCards";
import ProfilePicture from "./ProfilePicture";
import { MiniBar } from "../../shared/primitives";
import { ACTION_BUTTON, SettingBox } from "./SettingBox";
import { semesterLabel } from "./sections";

const clean = (v: unknown) => {
  const text = String(v ?? "").trim();
  return /^(-|n\/?a|null|undefined|none)$/i.test(text) ? "" : text;
};
/** "blockName" → "Block name". */
const wordsOf = (key: string) => {
  const text = key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .trim()
    .toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** The top of the profile: a student card you can read at a glance. */
function IdCardPanel({
  name,
  setFriendlyName,
  identity,
  regNumber,
  photo,
  programme,
  semesterId,
  goal,
}: {
  name: string;
  setFriendlyName: (name: string) => void;
  identity: UnifiedUserIdentity;
  regNumber: string;
  photo?: string;
  programme: string;
  semesterId: string;
  goal: number;
}) {
  const attendance = useAtomValue(attendanceDataAtom) as any;
  const marks = useAtomValue(marksDataAtom) as any;
  const academics = useAtomValue(unifiedAcademicsAtom) as any;
  const [draft, setDraft] = useState<string | null>(null);

  const summary = useMemo(() => summariseAttendance(attendance?.attendance ?? [], goal), [attendance, goal]);
  const cgpa = Number.parseFloat(String(marks?.cgpa?.cgpa ?? academics?.cgpa ?? ""));
  const credits = totalCreditsEarned(marks?.cgpa ?? academics?.grades?.cgpa);
  const needed = Number(marks?.cgpa?.creditsRequired ?? academics?.grades?.cgpa?.creditsRequired);
  const degree = credits !== null && needed > 0 ? Math.min(100, Math.floor((credits / needed) * 100)) : null;
  const stats = [
    { label: "CGPA", value: cgpa > 0 ? cgpa.toFixed(2) : "–", hide: "cgpa" },
    { label: "Credits", value: credits !== null ? String(credits) : "–", hide: "credits" },
    { label: "Attendance", value: summary.total > 0 ? `${Math.floor(summary.percentage)}%` : "–", hide: "attendance" },
  ];
  const facts = [programme, clean(identity.school), semesterId ? semesterLabel(semesterId) : ""].filter(Boolean);

  const save = () => {
    if (draft !== null) setFriendlyName(draft.trim());
    setDraft(null);
  };

  return (
    // The zone lets Privacy mode cover the CGPA here too.
    <section
      aria-label="Student card"
      data-privacy-zone
      className="overflow-hidden rounded-[18px] border-[3px] border-border-ink bg-surface shadow-brutal-lg"
    >
      <div className="flex items-center justify-between gap-3 border-b-[3px] border-border-ink bg-primary px-4 py-2 text-primary-foreground">
        <span className="font-title text-base font-extrabold">Student card</span>
        <span className="font-mono text-xs font-semibold">{clean(identity.campus) || "VIT Chennai"}</span>
      </div>
      <div className="flex items-start gap-4 p-4 sm:p-5">
        <ProfilePicture name={name} photo={photo} large />
        <div className="min-w-0 flex-1">
          {draft === null ? (
            <div className="flex items-start gap-1">
              <h2 className="min-w-0 break-words font-title text-2xl font-extrabold leading-tight text-text-heading">
                {name}
              </h2>
              <button
                type="button"
                onClick={() => setDraft(name)}
                aria-label="Change the name the app calls you"
                className="-my-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-text-muted hover:text-text-heading"
              >
                <Pencil className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <input
                autoFocus
                aria-label="Name the app calls you"
                value={draft}
                maxLength={40}
                onChange={(e) => setDraft(e.target.value)}
                className={FIELD_INPUT}
              />
              <div className="flex gap-2.5">
                <button type="submit" className={`${ACTION_BUTTON} bg-primary text-primary-foreground`}>
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className={`${ACTION_BUTTON} bg-surface text-text-primary`}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          <p className="mt-1 font-mono text-base font-bold text-text-heading">{regNumber || "No register number"}</p>
          {facts.map((fact) => (
            <p key={fact} className="mt-1 text-sm leading-snug text-text-primary">
              {fact}
            </p>
          ))}
        </div>
      </div>
      <dl className="grid grid-cols-3 divide-x-2 divide-border-ink border-t-2 border-border-ink bg-highlight text-highlight-foreground">
        {stats.map((s) => (
          <div key={s.label} className="flex min-w-0 flex-col-reverse px-3 py-2.5">
            <dt className="text-xs font-semibold">{s.label}</dt>
            <dd className="font-display text-2xl font-bold leading-tight">
              <span data-private={s.hide}>{s.value}</span>
            </dd>
          </div>
        ))}
      </dl>
      {degree !== null ? (
        <div className="border-t-2 border-border-ink px-4 py-3">
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm text-text-primary">
            <span className="font-bold text-text-heading">Degree progress</span>
            <span data-private="credits">
              {credits} of {needed} credits
            </span>
          </p>
          <div role="img" aria-label={`${degree}% of your degree's credits`} className="mt-2">
            <MiniBar pct={degree} tone="bg-primary" />
          </div>
        </div>
      ) : null}
    </section>
  );
}

function CopyLine({ label, value }: { label: string; value: string }) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState(""), 1800);
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label.toLowerCase()} ${value}`}
      className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-secondary focus-visible:-outline-offset-[3px]"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-text-muted">{label}</span>
        <span className="block text-base font-bold text-text-heading [overflow-wrap:anywhere]">{value}</span>
      </span>
      <span role="status" className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-text-primary">
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : ""}
        {state === "copied" ? (
          <Check className="h-4 w-4 text-success-foreground" aria-hidden />
        ) : (
          <Copy className="h-4 w-4 text-text-muted" aria-hidden />
        )}
      </span>
    </button>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-3.5 p-4">
      {rows.map(([label, value]) => (
        // Short facts sit in pairs; addresses and long names get the full width.
        <div key={label} className={`min-w-0 ${value.length > 18 ? "col-span-2" : ""}`}>
          <dt className="text-sm text-text-muted">{label}</dt>
          <dd className="break-words text-base font-bold text-text-heading">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const filled = (rows: [string, unknown][]) =>
  rows.map(([label, v]) => [label, clean(v)] as [string, string]).filter(([, v]) => v);

const address = (a: Record<string, unknown> | undefined) =>
  a ? [...new Set(Object.values(a).map(clean).filter(Boolean))].join(", ") : "";

export default function ProfileDetails({
  name,
  setFriendlyName,
  identity,
  regNumber,
  photo,
  profile,
  images,
  hostel,
  hosteller,
  semesterId,
  goal,
  creds,
  refreshKey,
  onOpen,
}: {
  name: string;
  setFriendlyName: (name: string) => void;
  identity: UnifiedUserIdentity;
  regNumber: string;
  photo?: string;
  profile: any;
  images: any;
  hostel: any;
  hosteller: boolean;
  semesterId: string;
  goal: number;
  creds: any;
  refreshKey: number;
  onOpen: (id: string) => void;
}) {
  const [showPrivate, setShowPrivate] = useState(false);
  const programme = clean(identity.programme || profile?.branch || profile?.program);
  const contact = filled([
    ["Register number", regNumber],
    ["Email", identity.email || profile?.email],
    ["Phone", identity.phone || profile?.mobileNumber],
  ]);
  const room = filled([
    ["Block", hostel?.blockName],
    ["Room", hostel?.roomNo],
    ["Mess", hostel?.messInfo],
  ]);
  const personal = filled([
    ["Blood group", identity.bloodGroup || profile?.bloodGroup],
    ["Date of birth", profile?.dob],
    ["Native language", profile?.nativeLanguage],
    ["Native state", profile?.nativeState],
    ["Nationality", profile?.nationality],
    ["Friend's phone", profile?.friendMobileNumber],
  ]);
  const sensitive = filled([
    ["Aadhaar number", profile?.aadharNumber],
    ["Community", profile?.community],
    ["Religion", profile?.religion],
    ["Caste", profile?.caste],
    ["Physically challenged", profile?.physicallyChallenged],
    ["Current address", address(profile?.currentAddress)],
    ["Permanent address", address(profile?.permanentAddress)],
  ]);
  const people = [
    ...(images?.proctor
      ? [{ role: "Proctor", photo: images.proctor.photoBase64, details: images.proctor.details || {} }]
      : profile?.proctor?.name
        ? [{ role: "Proctor", photo: undefined, details: profile.proctor }]
        : []),
    ...(images?.hodDean?.people ?? []).map((p: any) => ({
      role: p.role,
      photo: p.photoBase64,
      details: p.details || {},
    })),
  ];

  return (
    <div className="space-y-5">
      <IdCardPanel
        name={name}
        setFriendlyName={setFriendlyName}
        identity={identity}
        regNumber={regNumber}
        photo={photo}
        programme={programme}
        semesterId={semesterId}
        goal={goal}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          {contact.length > 0 ? (
            <SettingBox name="Contact" icon={Phone} tone="sky" note="Tap one to copy it.">
              {contact.map(([label, value]) => (
                <CopyLine key={label} label={label} value={value} />
              ))}
            </SettingBox>
          ) : null}

          {people.length > 0 ? (
            <SettingBox name="Proctor and heads" icon={UsersRound} tone="emerald">
              {people.map((p, i) => (
                <div key={i} className="flex items-start gap-3.5 p-4">
                  <ProfilePicture
                    name={clean(p.details.name) || p.role}
                    photo={p.photo}
                    alt={p.details.name || p.role}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text-muted">{p.role}</p>
                    <p className="break-words text-base font-bold text-text-heading">
                      {clean(p.details.name) || "Name not given"}
                    </p>
                    {filled(Object.entries(p.details).filter(([k]) => k !== "name" && !/photo|image/i.test(k))).map(
                      ([k, v]) => (
                        <p key={k} className="mt-0.5 break-words text-sm text-text-primary">
                          <span className="text-text-muted">{wordsOf(k)}: </span>
                          {v}
                        </p>
                      ),
                    )}
                  </div>
                </div>
              ))}
            </SettingBox>
          ) : null}

          {hosteller && room.length > 0 ? (
            <SettingBox name="Hostel" icon={BedDouble} tone="rose">
              <Facts rows={room} />
            </SettingBox>
          ) : null}
        </div>
        <div className="space-y-5">
          {creds ? (
            <ProfileStatusCards creds={creds} refreshKey={refreshKey} hosteller={hosteller} onCardClick={onOpen} />
          ) : null}

          {personal.length + sensitive.length > 0 ? (
            <SettingBox
              name="Personal"
              icon={IdCard}
              tone="violet"
              note="From VTOP. To change something, change it there."
            >
              {personal.length > 0 ? <Facts rows={personal} /> : null}
              {sensitive.length > 0 ? (
                <div>
                  <button
                    type="button"
                    aria-expanded={showPrivate}
                    onClick={() => setShowPrivate((v) => !v)}
                    className="flex min-h-14 w-full cursor-pointer items-center gap-2.5 px-4 text-left text-base font-bold text-text-heading transition-colors hover:bg-surface-secondary focus-visible:-outline-offset-[3px]"
                  >
                    {showPrivate ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                    {showPrivate ? "Hide private details" : "Show private details"}
                  </button>
                  {showPrivate ? (
                    <Facts rows={sensitive} />
                  ) : (
                    <p className="flex items-center gap-1.5 px-4 pb-4 text-sm text-text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      Aadhaar, community and addresses
                    </p>
                  )}
                </div>
              ) : null}
            </SettingBox>
          ) : null}
        </div>
      </div>

      {creds ? <AcknowledgementCards creds={creds} refreshKey={refreshKey} /> : null}
    </div>
  );
}
