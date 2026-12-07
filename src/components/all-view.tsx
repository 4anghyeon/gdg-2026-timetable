"use client";

import { useMemo, useState } from "react";
import { useSchedule } from "@/components/schedule-context";
import { SessionCard } from "@/components/session-card";
import {
  formatMinutes,
  getSlots,
  ROOMS,
  roomColor,
  roomLabel,
  type Session,
} from "@/lib/timetable";
import { sessionStatus } from "@/lib/use-event-clock";

export function AllView() {
  const { d, lang, sessions, mine, shared, clock } = useSchedule();
  const [query, setQuery] = useState("");
  const [room, setRoom] = useState("all");
  const [level, setLevel] = useState("all");
  const [pickedOnly, setPickedOnly] = useState(false);

  const levels = useMemo(
    () => [
      ...new Set(sessions.map((s) => s.level).filter((l): l is string => !!l)),
    ],
    [sessions],
  );
  const slots = useMemo(() => getSlots(sessions), [sessions]);

  const q = query.trim().toLocaleLowerCase();
  const visible = sessions.filter((s) => {
    if (room !== "all" && s.room !== room) return false;
    if (level !== "all" && s.level !== level) return false;
    if (pickedOnly && !mine.has(s.id) && !shared?.has(s.id)) return false;
    if (!q) return true;
    return [s.title, s.name, s.affiliation, s.summary, ...s.fields].some((v) =>
      v?.toLocaleLowerCase().includes(q),
    );
  });
  const filtered = q !== "" || room !== "all" || level !== "all" || pickedOnly;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={d.search}
          aria-label={d.search}
          className="h-10 min-w-0 flex-1 basis-full rounded-lg border border-zinc-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none sm:basis-60"
        />
        <Select value={room} onChange={setRoom} label={d.room}>
          <option value="all">{d.allRooms}</option>
          {ROOMS.map((r) => (
            <option key={r.id} value={r.id}>
              {roomLabel(r.id, lang)}
            </option>
          ))}
        </Select>
        <Select value={level} onChange={setLevel} label={d.level}>
          <option value="all">{d.allLevels}</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </Select>
        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm select-none">
          <input
            type="checkbox"
            checked={pickedOnly}
            onChange={(e) => setPickedOnly(e.target.checked)}
            className="size-4 accent-blue-600"
          />
          {d.selectedOnly}
        </label>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setRoom("all");
              setLevel("all");
              setPickedOnly(false);
            }}
            className="h-10 px-2 text-sm text-blue-600"
          >
            {d.clearFilters}
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-sm text-zinc-500">{d.noResults}</p>
      ) : (
        <>
          {/* 모바일, 태블릿: 시간대별 목록 */}
          <div className="flex flex-col gap-6 lg:hidden">
            {slots.map((slot) => {
              const items = visible.filter((s) => s.startMin === slot);
              if (items.length === 0) return null;
              const live = sessionStatus(clock, slot, slot + 40) === "live";
              return (
                <section key={slot} aria-labelledby={`slot-${slot}`}>
                  <h2
                    id={`slot-${slot}`}
                    className="sticky top-[var(--header-h)] z-10 -mx-4 mb-2 flex items-center gap-2 bg-zinc-50/95 px-4 py-2 text-base font-bold tabular-nums backdrop-blur"
                  >
                    {formatMinutes(slot)}
                    {live && (
                      <span className="size-2 animate-pulse rounded-full bg-emerald-600" />
                    )}
                    <span className="text-xs font-normal text-zinc-400">
                      {d.sessionsCount(items.length)}
                    </span>
                  </h2>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((s) => (
                      <SessionCard key={s.id} session={s} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          {/* 데스크톱: 룸 x 시간 그리드 */}
          <Grid sessions={visible} slots={slots} roomFilter={room} />
        </>
      )}
    </div>
  );
}

function Grid({
  sessions,
  slots,
  roomFilter,
}: {
  sessions: Session[];
  slots: number[];
  roomFilter: string;
}) {
  const { lang, clock } = useSchedule();
  const rooms = ROOMS.filter(
    (r) => roomFilter === "all" || r.id === roomFilter,
  );

  return (
    <div
      className="hidden gap-2 lg:grid"
      style={{
        gridTemplateColumns: `64px repeat(${rooms.length}, minmax(0, 1fr))`,
        gridTemplateRows: `auto repeat(${slots.length}, minmax(120px, auto))`,
      }}
    >
      <div />
      {rooms.map((r, i) => (
        <div
          key={r.id}
          className="sticky top-[var(--header-h)] z-10 rounded-lg py-2 text-center text-sm font-bold text-white"
          style={{
            gridColumn: i + 2,
            gridRow: 1,
            backgroundColor: roomColor(r.id),
          }}
        >
          {roomLabel(r.id, lang)}
        </div>
      ))}
      {slots.map((slot, i) => {
        const live = sessionStatus(clock, slot, slot + 40) === "live";
        return (
          <div
            key={slot}
            className={`pt-2 text-sm font-bold tabular-nums ${live ? "text-emerald-600" : "text-zinc-700"}`}
            style={{ gridColumn: 1, gridRow: i + 2 }}
          >
            {formatMinutes(slot)}
          </div>
        );
      })}
      {sessions.map((s) => {
        const col = rooms.findIndex((r) => r.id === s.room);
        const row = slots.indexOf(s.startMin);
        if (col < 0 || row < 0) return null;
        const span = slots.filter(
          (t) => t >= s.startMin && t < s.endMin,
        ).length;
        return (
          <div
            key={s.id}
            style={{
              gridColumn: col + 2,
              gridRow: `${row + 2} / span ${Math.max(span, 1)}`,
            }}
          >
            <SessionCard session={s} showRoom={false} className="h-full" />
          </div>
        );
      })}
    </div>
  );
}

/** 네이티브 화살표 대신 직접 그린 아이콘을 써서 브라우저마다 다른 위치와 여백을 통일 */
function Select({
  value,
  onChange,
  label,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <span className="relative flex min-w-0 flex-1 sm:flex-none">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="h-10 w-full min-w-0 appearance-none rounded-lg border border-zinc-200 bg-white pr-9 pl-3 text-sm text-zinc-800 focus:border-blue-500 focus:outline-none"
      >
        {children}
      </select>
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-zinc-500"
      >
        <path
          d="M5.5 7.5 10 12l4.5-4.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
