"use client";

import { useEffect, useState } from "react";
import { getTypedStorageItem, setTypedStorageItem } from "@/lib/storage";
import { RefreshCcw, Shirt, CalendarDays } from "lucide-react";
import { cn } from "@amazecontinuityprojects/amazeui";
import { SegmentedControl } from "../shared/primitives";
import { SettingBox } from "../header/settings/SettingBox";
import { WORKER_BASE } from "@/lib/workerBase";
import { FIELD_INPUT, FOCUS_RING } from "@/lib/uiTokens";

/**
 * Laundry slots, served by the AmazeCC worker instead of unmessify's GitHub
 * Pages. Same reason as the mess menus: the worker caches each file for six
 * hours, so one upstream fetch covers the campus.
 */
const LaundryLinks: Record<string, Record<string, string>> = {
  Male: {
    A: `${WORKER_BASE}/unmessify/VITC-A-L.json`,
    C: `${WORKER_BASE}/unmessify/VITC-CB-L.json`,
    D1: `${WORKER_BASE}/unmessify/VITC-D1-L.json`,
    D2: `${WORKER_BASE}/unmessify/VITC-D2-L.json`,
    E: `${WORKER_BASE}/unmessify/VITC-E-L.json`,
  },
  Female: {
    B: `${WORKER_BASE}/unmessify/VITC-B-L.json`,
    C: `${WORKER_BASE}/unmessify/VITC-CG-L.json`,
  },
};

export default function LaundrySchedule({ hostelData, handleHostelDetailsFetch }: any) {
  if (!hostelData?.hostelInfo?.isHosteller) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center text-text-muted">
        <p className="text-sm font-medium">You are not registered as a Hosteller.</p>
        <button
          onClick={handleHostelDetailsFetch}
          className="mt-4 px-4 py-2 rounded-xl bg-primary hover:brightness-110 text-primary-foreground font-semibold transition-colors flex items-center gap-2"
        >
          <RefreshCcw className="w-4 h-4" /> Reload Data
        </button>
      </div>
    );
  }

  const [gender, setGender] = useState("");
  const [hostel, setHostel] = useState("");
  const [schedule, setSchedule] = useState<any[]>([]);
  const [searchRoom, setSearchRoom] = useState("");

  // Interactive calendar selection state
  const today = new Date().getDate();
  const [selectedDay, setSelectedDay] = useState<number | null>(today);

  const hostelOptions: Record<string, string[]> = {
    Male: ["A", "C", "D1", "D2", "E"],
    Female: ["B", "C"],
  };

  useEffect(() => {
    if (!hostelData.hostelInfo) return;

    const normalizedGender = hostelData.hostelInfo.gender?.toLowerCase() === "female" ? "Female" : "Male";
    // A block with no published list leaves the choice open instead of showing
    // an empty page for a block that is not in the picker.
    const block = String(hostelData.hostelInfo.blockName || "")
      .trim()
      .split(/[\s-]+/)[0]
      .toUpperCase();
    const blockName = hostelOptions[normalizedGender].includes(block) ? block : "";
    const roomNo = hostelData.hostelInfo.roomNo || "";

    setGender(normalizedGender);
    setHostel(blockName);
    setSearchRoom(roomNo);
  }, [hostelData.hostelInfo]);

  async function fetchLaundryWithCache(g: string, h: string) {
    if (!LaundryLinks[g] || !LaundryLinks[g][h]) return;

    const fileName = `VITC-${h}-${g[0]}-L.json`;
    const remoteUrl = LaundryLinks[g][h];

    try {
      const cached = getTypedStorageItem(fileName) as { list?: any[] } | null;
      if (cached?.list) setSchedule(cached.list);
    } catch (err) {
      console.warn("Storage read failed:", err);
    }

    fetch(remoteUrl, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setSchedule(data.list || []);
        setTypedStorageItem(fileName, data);
      })
      .catch((err) => {
        console.warn("Remote fetch failed, keeping cached:", err);
      });
  }

  useEffect(() => {
    setSchedule([]);
    if (!gender || !hostel) return;
    fetchLaundryWithCache(gender, hostel);
  }, [gender, hostel]);

  const cleanSearchRoomNum =
    searchRoom && typeof searchRoom === "string"
      ? searchRoom.match(/\d+/)
        ? parseInt(searchRoom.match(/\d+/)![0], 10)
        : null
      : null;

  const isRoomInSlotRange = (roomRangeStr: any) => {
    if (!cleanSearchRoomNum || !roomRangeStr || typeof roomRangeStr !== "string") return false;
    const matches = roomRangeStr.match(/\d+/g);
    if (matches && matches.length >= 2) {
      const start = parseInt(matches[0], 10);
      const end = parseInt(matches[1], 10);
      return cleanSearchRoomNum >= start && cleanSearchRoomNum <= end;
    }
    return false;
  };

  const matchingSlots = schedule.filter((item) => isRoomInSlotRange(item.RoomNumber));
  const slotDays = matchingSlots.map((slot) => parseInt(slot.Date, 10)).filter(Boolean);
  const nextDay = slotDays.find((d) => d >= today);
  const monthName = new Date().toLocaleDateString("en-GB", { month: "short" });

  // Calendar calculations
  const getDaysInMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const rawFirstDay = new Date(year, month, 1).getDay();
    const firstDay = rawFirstDay === 0 ? 6 : rawFirstDay - 1; // Monday start
    const totalDays = new Date(year, month + 1, 0).getDate();

    return { firstDay, totalDays };
  };

  const { firstDay, totalDays } = getDaysInMonth();
  const dayPads = Array(firstDay).fill(null);
  const dayNumbers = Array.from({ length: totalDays }, (_, i) => i + 1);
  const calendarCells = [...dayPads, ...dayNumbers];
  const weekDays = ["M", "T", "W", "T", "F", "S", "S"];

  const getDaySchedule = (dayNum: number) => {
    return schedule.find((item) => parseInt(item.Date, 10) === dayNum);
  };

  // Details for currently clicked calendar day
  const selectedSlot = selectedDay ? getDaySchedule(selectedDay) : null;
  const isSelectedUserSlot = selectedSlot ? isRoomInSlotRange(selectedSlot.RoomNumber) : false;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h1 className="font-title text-[28px] sm:text-[36px] font-extrabold text-text-heading leading-[1.05]">
            Laundry
          </h1>
          <p className="mt-1 text-sm text-text-muted">The days your room can drop off clothes.</p>
        </div>
        {gender ? (
          <div className="flex flex-col gap-3">
            <SegmentedControl
              grow
              value={gender}
              onChange={(g: string) => {
                setGender(g);
                setHostel("");
              }}
              options={[
                { value: "Male", label: "Men's" },
                { value: "Female", label: "Women's" },
              ]}
            />
            <SegmentedControl
              grow
              value={hostel}
              onChange={setHostel}
              options={hostelOptions[gender].map((h) => ({ value: h, label: h }))}
            />
          </div>
        ) : null}
      </div>

      <SettingBox name="Your laundry days" icon={Shirt} tone="emerald">
        <label className="block px-4 py-3.5">
          <span className="block text-base font-bold text-text-heading">Room number</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="For example 405"
            value={searchRoom}
            onChange={(e) => setSearchRoom(e.target.value)}
            className={`${FIELD_INPUT} mt-2`}
          />
        </label>
        <div className="px-4 py-3.5" role="status">
          {!hostel ? (
            <p className="text-base text-text-primary">Pick your block above to see your days.</p>
          ) : schedule.length === 0 ? (
            <p className="text-base text-text-primary">There is no laundry list for {hostel} Block yet.</p>
          ) : slotDays.length === 0 ? (
            <p className="text-base text-text-primary">
              {cleanSearchRoomNum
                ? `Room ${cleanSearchRoomNum} is not on the ${hostel} Block list.`
                : "Type your room number to see your days."}
            </p>
          ) : (
            <>
              <p className="text-lg font-bold text-text-heading">
                {nextDay === today
                  ? "Today is your laundry day"
                  : nextDay
                    ? `Next: ${nextDay} ${monthName}`
                    : "No more days this month"}
              </p>
              <p className="mt-0.5 text-sm text-text-muted">
                This month: {slotDays.join(", ")} {monthName}. Drop your bag at the counter before 5 PM.
              </p>
            </>
          )}
        </div>
      </SettingBox>

      {schedule.length > 0 ? (
        <SettingBox name="This month" icon={CalendarDays} tone="sky" note="Tap a day to see which rooms it is for.">
          <div className="px-3 py-3.5">
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {weekDays.map((wd, i) => (
                <span key={i} className="pb-1 text-sm font-semibold text-text-muted">
                  {wd}
                </span>
              ))}
              {calendarCells.map((day, i) => {
                if (day === null) return <span key={`pad-${i}`} />;
                const slot = getDaySchedule(day);
                const mine = slot ? isRoomInSlotRange(slot.RoomNumber) : false;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    aria-pressed={day === selectedDay}
                    aria-label={`${day} ${monthName}${mine ? ", your day" : ""}${day === today ? ", today" : ""}`}
                    className={cn(
                      "relative flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] border-2 text-base",
                      FOCUS_RING,
                      mine
                        ? "border-border-ink bg-secondary font-bold text-secondary-foreground"
                        : slot
                          ? "border-border-muted bg-surface text-text-primary"
                          : "border-transparent text-text-muted",
                      day === selectedDay && "border-border-ink shadow-brutal-sm",
                      day === today && "font-bold underline underline-offset-4",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
          {selectedDay ? (
            <div className="px-4 py-3.5" role="status">
              <p className="text-base font-bold text-text-heading">
                {selectedDay} {monthName}
                {selectedDay === today ? ", today" : ""}
              </p>
              <p className="mt-0.5 text-sm text-text-muted">
                {selectedSlot
                  ? `Rooms ${selectedSlot.RoomNumber}${isSelectedUserSlot ? ", including yours" : ""}`
                  : "No laundry on this day."}
              </p>
            </div>
          ) : null}
        </SettingBox>
      ) : null}

      <p className="px-1 text-sm text-text-muted">The lists come from unmessify, a student project.</p>
    </div>
  );
}
