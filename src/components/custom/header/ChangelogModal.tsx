"use client";
import { useState, useEffect } from "react";
import {
  Bug,
  Code2,
  FileText,
  GitBranch,
  GitCommit,
  History,
  Palette,
  RefreshCcw,
  Sparkles,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { fetchGitHubCommits, groupCommitsByDate, type GitHubCommit } from "@/lib/githubChangelog";
import buildInfo from "@/data/buildInfo.json";
import changelogData from "@/data/changelog.json";
import { IconButton, IconLink, ListSkeleton, PageShell } from "../shared/primitives";
import { SettingBox, SettingLine, SettingLink } from "./settings/SettingBox";

const REPO = "https://github.com/AmazeContinuityProjects/AmazeCC";

const TYPES: Record<string, { icon: LucideIcon; label: string; tone: string }> = {
  feat: { icon: Sparkles, label: "New", tone: "emerald" },
  fix: { icon: Bug, label: "Fix", tone: "red" },
  perf: { icon: Zap, label: "Faster", tone: "amber" },
  style: { icon: Palette, label: "Design", tone: "violet" },
  refactor: { icon: Code2, label: "Clean-up", tone: "sky" },
  docs: { icon: FileText, label: "Docs", tone: "sky" },
  chore: { icon: Wrench, label: "Upkeep", tone: "zinc" },
};
const OTHER = { icon: GitCommit, label: "Update", tone: "zinc" };

/** "Today", "Yesterday" or "5 November". */
function dayName(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const midnight = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((midnight(now) - midnight(d)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  const year = d.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year });
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default function ChangelogModal({ handleClose }: { handleClose: () => void }) {
  const [commits, setCommits] = useState<GitHubCommit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const loadCommits = async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const data = await fetchGitHubCommits(forceRefresh);
      if (data && data.length > 0) {
        setCommits(data);
        setError(false);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCommits();
  }, []);

  return (
    <PageShell
      eyebrow="About"
      title="What's new"
      subtitle="Every change to AmazeCC, newest first"
      onBack={handleClose}
      actions={
        <>
          <IconLink href={`${REPO}/commits`} title="All changes on GitHub" ariaLabel="Open all changes on GitHub">
            <GitBranch className="h-4 w-4" />
          </IconLink>
          <IconButton onClick={() => void loadCommits(true)} title="Check again" disabled={refreshing || loading}>
            <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`} />
          </IconButton>
        </>
      }
    >
      <div className="space-y-5">
        {/* From the build itself, so it shows without internet too. */}
        <SettingBox
          name="This version"
          icon={Sparkles}
          tone="amber"
          note={`Built ${dayName(buildInfo.date).replace(/^[TY]/, (c) => c.toLowerCase())}.`}
        >
          {buildInfo.changes.map((change) => (
            <SettingLine key={change} title={sentence(change)} />
          ))}
        </SettingBox>

        {loading ? (
          <ListSkeleton rows={6} leading="dot" trailing />
        ) : commits.length > 0 ? (
          groupCommitsByDate(commits).map((group) => (
            <SettingBox key={group.date} name={dayName(group.commits[0]?.date ?? group.date)} icon={History} tone="sky">
              {group.commits.map((commit) => {
                const type = TYPES[commit.type] ?? OTHER;
                return (
                  <SettingLink
                    key={commit.sha}
                    icon={type.icon}
                    tone={type.tone}
                    title={sentence(commit.cleanMessage)}
                    hint={`${type.label} · ${commit.authorName}`}
                    value={commit.shortSha}
                    href={commit.url}
                  />
                );
              })}
            </SettingBox>
          ))
        ) : (
          <>
            {error ? (
              <p
                role="status"
                className="rounded-[14px] border-2 border-border-ink bg-warning-surface px-4 py-3 text-sm font-semibold text-warning-foreground"
              >
                Couldn&apos;t load the latest changes. These are the ones saved in the app.
              </p>
            ) : null}
            {changelogData.map((release) => (
              <SettingBox
                key={release.version}
                name={release.version}
                icon={History}
                tone="sky"
                note={dayName(release.date)}
              >
                {release.changes.map((change) => (
                  <SettingLine key={change} title={sentence(change)} />
                ))}
              </SettingBox>
            ))}
          </>
        )}
      </div>
    </PageShell>
  );
}
