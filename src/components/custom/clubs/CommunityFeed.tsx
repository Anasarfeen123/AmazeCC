"use client";

import { plainErrorMessage } from "@/lib/plainError";
import { useState, useEffect, type CSSProperties } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { activeTabAtom, unifiedIdentityAtom } from "@/store";
import { api } from "@/lib/sync-engine";
import { cn } from "@amazecontinuityprojects/amazeui";
import { m } from "framer-motion";
import {
  ThumbsUp,
  Calendar,
  MapPin,
  IndianRupee,
  ExternalLink,
  Rss,
  RefreshCcw,
  Building,
  WifiOff,
} from "lucide-react";
import { TILE_CARD, TONE_BADGE, CHIP } from "@/lib/uiTokens";
import { EmptyPanel, GhostButton, ListSkeleton, PageShell, ReloadButton } from "../shared/primitives";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** The server sends the club's own name, often already ending in "Club". */
const clubName = (id: unknown) => (/\bclub\b/i.test(String(id)) ? String(id) : `Club ${id}`);

/** The site a link goes to, or null for anything that is not a web page. */
function webHost(url: unknown): string | null {
  try {
    const { protocol, hostname } = new URL(String(url));
    return /^https?:$/.test(protocol) ? hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
}

/** A feed can be long; keep every post focusable while skipping off-screen paint. */
const LAZY_POST: CSSProperties = { contentVisibility: "auto", containIntrinsicSize: "240px" };

/**
 * Club announcements.
 *
 * A feed is a different shape from a directory, so the page borrows only the
 * chrome and the surfaces: same `PageShell`, same `TILE_CARD` for a post. No
 * number tiles: they pushed the posts down to say "1 post". The body of a post is prose written by club representatives, so it
 * keeps real Markdown rendering — `prose-zinc` for the palette, with the first
 * and last paragraph's margins flattened so a short post does not sit in a
 * column of empty space.
 */
const MARKDOWN =
  "prose prose-sm prose-zinc dark:prose-invert max-w-none text-text-primary prose-headings:font-outfit prose-p:leading-relaxed prose-a:text-primary hover:prose-a:text-primary dark:prose-a:text-primary prose-img:rounded-xl [&>p:first-child]:mt-0 [&>p:last-child]:mb-0";

export default function CommunityFeed({ IDs, onBack }: { IDs?: any; onBack?: () => void }) {
  const [feed, setFeed] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const setActiveTab = useSetAtom(activeTabAtom);
  // The server files a like under the register number, which can differ from the sign-in name.
  const myId = useAtomValue(unifiedIdentityAtom)?.regNumber || IDs?.VtopUsername;

  const fetchFeed = async (currentVtopId?: string) => {
    try {
      setError("");
      const vtopIdParam = currentVtopId ? `?vtop_id=${currentVtopId}` : "";
      const [feedRes, eventsRes] = await Promise.all([
        (api(`club-admin/feed${vtopIdParam}`, { parse: "raw" }) as Promise<Response>).then((res) =>
          res.ok ? res.json() : Promise.reject(new Error(`API Error: ${res.status}`)),
        ),
        (api("events", { parse: "raw" }) as Promise<Response>)
          .then((res) => (res.ok ? res.json() : []))
          .catch(() => []),
      ]);

      if (feedRes.success) {
        setFeed(feedRes.feed || []);
      } else {
        setError(feedRes.error || "Couldn't load the feed.");
      }
      if (Array.isArray(eventsRes)) {
        setEvents(eventsRes);
      }
    } catch (err: any) {
      setError(plainErrorMessage(err, "Couldn't load the feed."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed(myId);
  }, [myId]);

  const handlePromote = async (postId: string) => {
    setActionLoading(postId);
    try {
      const data = (await api("club-admin/feed/promote", {
        method: "POST",
        // The VTOP session proves who is liking; servers not updated yet still read vtop_id.
        auth: "vtop",
        body: { post_id: postId, vtop_id: myId },
      })) as any;
      if (data.success) {
        setFeed((prev) =>
          prev.map((p) => {
            if (p.id === postId) {
              return {
                ...p,
                has_promoted: data.promoted,
                promote_count: data.promoted ? Number(p.promote_count) + 1 : Number(p.promote_count) - 1,
              };
            }
            return p;
          }),
        );
      } else {
        alert(data.error || "Couldn't save your like. Please try again.");
      }
    } catch (e) {
      alert(plainErrorMessage(e, "Couldn't save your like. Please try again."));
    } finally {
      setActionLoading(null);
    }
  };

  const clubs = new Set(feed.map((p) => p.club_id).filter(Boolean)).size;
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <PageShell
      onBack={onBack}
      eyebrow="Clubs and chapters"
      title="Announcements"
      subtitle={
        feed.length > 0
          ? `${count(feed.length, "post")} from ${count(clubs, "club")}, newest first.`
          : "What clubs and chapters post shows up here."
      }
      actions={
        <ReloadButton
          title="Reload feed"
          loading={loading}
          onClick={() => {
            setLoading(true);
            fetchFeed(myId);
          }}
        />
      }
      selectable
    >
      {loading ? (
        <ListSkeleton rows={3} />
      ) : error ? (
        <EmptyPanel
          tone="red"
          icon={<WifiOff className="w-7 h-7" />}
          title="Couldn't load the feed"
          description={error}
          action={
            <GhostButton
              onClick={() => {
                setLoading(true);
                fetchFeed(myId);
              }}
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              Try again
            </GhostButton>
          }
        />
      ) : feed.length === 0 ? (
        <EmptyPanel
          icon={<Rss className="w-7 h-7" />}
          title="Nothing posted yet"
          description="Announcements from clubs and chapters will show up here as soon as their representatives publish one."
        />
      ) : (
        <div className="space-y-4">
          {feed.map((post) => {
            const eventDetails = post.event_id ? events.find((e) => e.eid === post.event_id) : null;
            return (
              <m.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={post.id}
                style={LAZY_POST}
                className={cn(TILE_CARD, "space-y-4")}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-title text-lg font-extrabold leading-tight text-text-heading">
                      {clubName(post.club_id)}
                    </h3>
                    <p className="text-xs text-text-muted font-medium mt-0.5">
                      {new Date(post.created_at).toLocaleDateString("en-GB", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                    </p>
                  </div>
                  {post.event_id && <span className={cn(CHIP, TONE_BADGE.violet, "shrink-0")}>Event</span>}
                </div>

                <div className={MARKDOWN}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
                </div>

                {post.image_urls?.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {post.image_urls.map((url: string, i: number) => (
                      <a
                        key={i}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="block h-36 rounded-2xl overflow-hidden border-2 border-border-ink group"
                      >
                        <img
                          src={url}
                          alt="Attached"
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-300"
                        />
                      </a>
                    ))}
                  </div>
                )}

                {eventDetails && (
                  <div className="rounded-2xl bg-secondary border-2 border-border-ink p-4 flex flex-col sm:flex-row gap-4 items-center">
                    <div className="flex-1 w-full min-w-0">
                      <span className={cn(CHIP, TONE_BADGE.indigo, "mb-2 inline-block")}>Featured Event</span>
                      <h4 className="text-base font-bold text-text-heading font-outfit leading-snug">
                        {eventDetails.title}
                      </h4>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 text-xs text-text-muted font-medium">
                        {eventDetails.date && (
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-primary" />
                            {eventDetails.date}
                          </span>
                        )}
                        {eventDetails.location && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-primary" />
                            {eventDetails.location}
                          </span>
                        )}
                        {eventDetails.price && (
                          <span className="flex items-center gap-1.5">
                            <IndianRupee className="w-3.5 h-3.5 text-primary" />
                            {eventDetails.price}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        // Event Hub reads this on mount and opens the event
                        // straight away, so the tab has to be switched after
                        // the key is written, not before.
                        sessionStorage.setItem("pendingEventOpen", eventDetails.title);
                        setActiveTab("events");
                      }}
                      className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-primary hover:brightness-110 text-primary-foreground font-bold text-xs transition-all cursor-pointer"
                    >
                      <Building className="w-3.5 h-3.5" />
                      View in Event Hub
                    </button>
                  </div>
                )}

                {post.links?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.links
                      .filter((link: any) => webHost(link?.url))
                      .map((link: any, i: number) => (
                        <a
                          key={i}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="brutal-press inline-flex min-h-11 items-center gap-2 rounded-[10px] border-2 !border-border-ink bg-secondary px-3.5 text-sm font-bold text-secondary-foreground"
                        >
                          {link.title?.trim() || webHost(link.url)}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ))}
                  </div>
                )}

                <div className="border-t-2 border-border-muted pt-3">
                  <button
                    type="button"
                    onClick={() => handlePromote(post.id)}
                    disabled={actionLoading === post.id}
                    aria-pressed={Boolean(post.has_promoted)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border-2 !border-border-ink px-3.5 text-sm font-bold transition-colors disabled:opacity-50",
                      post.has_promoted
                        ? "bg-secondary text-secondary-foreground"
                        : "bg-surface text-text-primary hover:bg-surface-secondary",
                    )}
                  >
                    <ThumbsUp aria-hidden className={cn("w-4 h-4", post.has_promoted && "fill-current")} />
                    <span className="tabular-nums">{count(Number(post.promote_count) || 0, "like")}</span>
                  </button>
                </div>
              </m.div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
