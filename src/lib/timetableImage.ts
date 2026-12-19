/**
 * The week's timetable as a clean PNG for WhatsApp / Instagram (owner:
 * "share timetable as an image"). Drawn on a canvas rather than screenshotted,
 * so the picture is the same in every theme and on every screen: one column
 * per day, one card per class (time, course, room), the brand frame and a
 * small "amazecc.com" footer.
 */
import { getAttendanceTimeRange } from "./attendanceTimetable";
import { shortCourseName } from "./displayNames";

// Canvas art, not UI: the brand palette as literal colours (brand.css values),
// one set per theme so the picture matches the app the student shares from.
interface Palette {
  ink: string;
  edge: string;
  shadow: string;
  paper: string;
  card: string;
  band: string;
  bandText: string;
  bandSub: string;
  accent: string;
  time: string;
  muted: string;
  dot: string;
}
const LIGHT: Palette = {
  ink: "#001E1D",
  edge: "#001E1D",
  shadow: "#001E1D",
  paper: "#F7F1E6",
  card: "#FFFDF8",
  band: "#004643",
  bandText: "#F7F1E6",
  bandSub: "#ABD1C6",
  accent: "#F9BC60",
  time: "#004643",
  muted: "#4A5F5C",
  dot: "rgba(0,30,29,0.10)",
};
const DARK: Palette = {
  ink: "#F7F1E6",
  edge: "#4F8F86",
  shadow: "#000A0A",
  paper: "#001E1D",
  card: "#002B29",
  band: "#F9BC60",
  bandText: "#001E1D",
  bandSub: "#004643",
  accent: "#ABD1C6",
  time: "#F9BC60",
  muted: "#8FB5AA",
  dot: "rgba(171,209,198,0.10)",
};
let INK = LIGHT.ink;
let EDGE = LIGHT.edge;
let SHADOW = LIGHT.shadow;
let PAPER = LIGHT.paper;
let CARD = LIGHT.card;
let TEAL = LIGHT.band;
let OCHRE = LIGHT.accent;
let SAGE = LIGHT.bandSub;
let MUTED = LIGHT.muted;
let TIME = LIGHT.time;
let BAND_TEXT = LIGHT.bandText;
let DOT = LIGHT.dot;
function usePalette(p: Palette) {
  INK = p.ink;
  EDGE = p.edge;
  SHADOW = p.shadow;
  PAPER = p.paper;
  CARD = p.card;
  TEAL = p.band;
  OCHRE = p.accent;
  SAGE = p.bandSub;
  MUTED = p.muted;
  TIME = p.time;
  BAND_TEXT = p.bandText;
  DOT = p.dot;
}
const DAY_ORDER = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const DAY_NAME: Record<string, string> = {
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
  SUN: "Sunday",
};

/** The real family name next/font gave a font role (e.g. font-title). */
function family(cls: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const probe = document.createElement("span");
  probe.className = cls;
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const f = getComputedStyle(probe).fontFamily || fallback;
  probe.remove();
  return f;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Card with an ink border and a hard offset shadow (the brand look). */
function brutalCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string) {
  roundRect(ctx, x + 6, y + 6, w, h, 18);
  ctx.fillStyle = SHADOW;
  ctx.fill();
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = EDGE;
  ctx.stroke();
}

/** Word-wrap into at most `max` lines that fit `width`. */
function lines(ctx: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= width) cur = next;
    else {
      if (cur) out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  if (out.length > max) {
    out.length = max;
    out[max - 1] = out[max - 1].replace(/\s*\S*$/, "") + "…";
  }
  return out;
}

export interface ImageClass {
  courseCode?: string;
  courseTitle?: string;
  slotVenue?: string;
  venue?: string;
  time: string;
}

export interface TimetableImageOptions {
  title?: string;
  subtitle?: string;
  /** wide: one column per day. phone: days stacked, 1080px wide (status, chats). */
  layout?: "wide" | "phone";
  theme?: "light" | "dark";
  /** Show each class's room (off for a cleaner picture). */
  rooms?: boolean;
  /** Only these days (e.g. just today); default the whole week. */
  days?: string[];
}

export async function drawTimetablePng(
  map: Record<string, ImageClass[]>,
  opts: TimetableImageOptions = {},
): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts?.ready) await document.fonts.ready;
  usePalette(opts.theme === "dark" ? DARK : LIGHT);
  if (opts.layout === "phone") return drawPhone(map, opts);
  const fTitle = family("font-title", "system-ui");
  const fMono = family("font-mono", "monospace");
  const fBody = family("font-label", "system-ui");

  const days = opts.days?.length
    ? DAY_ORDER.filter((d) => opts.days!.includes(d))
    : DAY_ORDER.filter((d, i) => i < 5 || (map[d]?.length ?? 0) > 0);
  const maxClasses = Math.max(1, ...days.map((d) => map[d]?.length ?? 0));
  const COL = 300;
  const GAP = 22;
  const PAD = 56;
  const CARD_H = 150;
  const HEAD = 230;
  const W = PAD * 2 + days.length * COL + (days.length - 1) * GAP;
  const H = HEAD + 70 + maxClasses * (CARD_H + 20) + 120;

  const scale = 1.5;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  // Paper + dot grid.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = DOT;
  for (let y = 20; y < H; y += 28) for (let x = 20; x < W; x += 28) ctx.fillRect(x, y, 2.4, 2.4);

  // Header band.
  brutalCard(ctx, PAD, 40, W - PAD * 2 - 6, 150, TEAL);
  ctx.fillStyle = BAND_TEXT;
  ctx.font = `800 64px ${fTitle}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(opts.title ?? "My timetable", PAD + 36, 128);
  ctx.font = `500 26px ${fBody}`;
  ctx.fillStyle = SAGE;
  if (opts.subtitle) ctx.fillText(opts.subtitle, PAD + 38, 168);
  // Brand sticker.
  ctx.font = `700 26px ${fMono}`;
  const brand = "AmazeCC";
  const bw = ctx.measureText(brand).width + 40;
  const bx = W - PAD - 36 - bw;
  roundRect(ctx, bx, 84, bw, 54, 12);
  ctx.fillStyle = OCHRE;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = EDGE;
  ctx.stroke();
  ctx.fillStyle = LIGHT.ink;
  ctx.fillText(brand, bx + 20, 120);

  // Columns.
  days.forEach((day, di) => {
    const x = PAD + di * (COL + GAP);
    ctx.fillStyle = INK;
    ctx.font = `800 34px ${fTitle}`;
    ctx.fillText(DAY_NAME[day], x + 4, HEAD + 44);
    const classes = [...(map[day] ?? [])].sort(
      (a, b) => getAttendanceTimeRange(a.time).start - getAttendanceTimeRange(b.time).start,
    );
    if (!classes.length) {
      ctx.font = `700 26px ${fMono}`;
      ctx.fillStyle = MUTED;
      ctx.fillText("Free day", x + 4, HEAD + 100);
    }
    classes.forEach((c, ci) => {
      const y = HEAD + 70 + ci * (CARD_H + 20);
      brutalCard(ctx, x, y, COL - 6, CARD_H, CARD);
      ctx.fillStyle = TIME;
      ctx.font = `700 24px ${fMono}`;
      ctx.fillText(c.time.replace("-", "–"), x + 20, y + 40);
      ctx.fillStyle = INK;
      ctx.font = `800 26px ${fTitle}`;
      const name = shortCourseName(c.courseTitle || c.courseCode || "", 40);
      lines(ctx, name, COL - 46, 2).forEach((l, li) => ctx.fillText(l, x + 20, y + 76 + li * 30));
      const room = opts.rooms === false ? "" : c.slotVenue || c.venue;
      if (room) {
        ctx.fillStyle = MUTED;
        ctx.font = `600 21px ${fBody}`;
        ctx.fillText(room, x + 20, y + CARD_H - 18);
      }
    });
  });

  // Footer.
  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${fBody}`;
  ctx.fillText("Made with AmazeCC · amazecc.com", PAD, H - 44);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the timetable"))), "image/png"),
  );
}

/** Days stacked, one row per class: made for a phone screen and WhatsApp. */
function drawPhone(map: Record<string, ImageClass[]>, opts: TimetableImageOptions): Promise<Blob> {
  const fTitle = family("font-title", "system-ui");
  const fMono = family("font-mono", "monospace");
  const fBody = family("font-label", "system-ui");
  const days = opts.days?.length
    ? DAY_ORDER.filter((d) => opts.days!.includes(d))
    : DAY_ORDER.filter((d, i) => i < 5 || (map[d]?.length ?? 0) > 0);
  const W = 1080;
  const PAD = 56;
  const ROW = 112;
  const sorted = (d: string) =>
    [...(map[d] ?? [])].sort((a, b) => getAttendanceTimeRange(a.time).start - getAttendanceTimeRange(b.time).start);
  const blockH = (d: string) => 70 + Math.max(1, sorted(d).length) * (ROW + 14) + 26;
  const H = 40 + 170 + 40 + days.reduce((sum, d) => sum + blockH(d), 0) + 90;

  const scale = 1.25;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = DOT;
  for (let y = 20; y < H; y += 28) for (let x = 20; x < W; x += 28) ctx.fillRect(x, y, 2.4, 2.4);

  brutalCard(ctx, PAD, 40, W - PAD * 2 - 6, 170, TEAL);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = BAND_TEXT;
  ctx.font = `800 62px ${fTitle}`;
  ctx.fillText(opts.title ?? "My timetable", PAD + 36, 128);
  if (opts.subtitle) {
    ctx.font = `500 28px ${fBody}`;
    ctx.fillStyle = SAGE;
    ctx.fillText(opts.subtitle, PAD + 38, 174);
  }

  let y = 40 + 170 + 50;
  for (const day of days) {
    const classes = sorted(day);
    ctx.fillStyle = INK;
    ctx.font = `800 38px ${fTitle}`;
    ctx.fillText(DAY_NAME[day].toUpperCase(), PAD + 4, y + 40);
    ctx.font = `700 24px ${fMono}`;
    ctx.fillStyle = MUTED;
    const n = classes.length ? `${classes.length} ${classes.length === 1 ? "class" : "classes"}` : "Free day";
    ctx.fillText(n, W - PAD - ctx.measureText(n).width, y + 38);
    let ry = y + 70;
    if (!classes.length) ry += ROW + 14;
    for (const c of classes) {
      brutalCard(ctx, PAD, ry, W - PAD * 2 - 6, ROW, CARD);
      const { start, end } = getAttendanceTimeRange(c.time);
      const hm = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")}`;
      ctx.fillStyle = TIME;
      ctx.font = `700 30px ${fMono}`;
      ctx.fillText(Number.isFinite(start) ? hm(start) : c.time, PAD + 28, ry + 50);
      ctx.fillStyle = MUTED;
      ctx.font = `600 22px ${fMono}`;
      if (Number.isFinite(end)) ctx.fillText(hm(end), PAD + 28, ry + 84);
      ctx.fillStyle = INK;
      ctx.font = `800 30px ${fTitle}`;
      const textX = PAD + 170;
      const room = opts.rooms === false ? "" : c.slotVenue || c.venue || "";
      const name = lines(
        ctx,
        shortCourseName(c.courseTitle || c.courseCode || "", 48),
        W - PAD * 2 - 210,
        room ? 1 : 2,
      );
      name.forEach((l, li) => ctx.fillText(l, textX, ry + (room ? 50 : 50) + li * 36));
      if (room) {
        ctx.fillStyle = MUTED;
        ctx.font = `600 24px ${fBody}`;
        ctx.fillText(room, textX, ry + 86);
      }
      ry += ROW + 14;
    }
    y += blockH(day);
  }

  ctx.fillStyle = MUTED;
  ctx.font = `600 22px ${fBody}`;
  ctx.fillText("Made with AmazeCC · amazecc.com", PAD, H - 44);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not draw the timetable"))), "image/png"),
  );
}

/** Share sheet on phones (straight into WhatsApp), download elsewhere. */
export async function shareTimetablePng(blob: Blob, filename = "AmazeCC-timetable.png"): Promise<void> {
  const file = new File([blob], filename, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "My timetable" });
      return;
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Save the picture as a file (the share sheet's alternative). */
export function downloadTimetablePng(blob: Blob, filename = "AmazeCC-timetable.png"): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
