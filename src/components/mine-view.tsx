"use client";

import { Fragment } from "react";
import { useSchedule } from "@/components/schedule-context";
import { SessionCard } from "@/components/session-card";
import { downloadIcs } from "@/lib/ics";
import { roomFloor, type Session } from "@/lib/timetable";

export function MineView({
  onBrowse,
  onShare,
}: {
  onBrowse: () => void;
  onShare: () => void;
}) {
  const { d, lang, sessions, mine, shared, setMine } = useSchedule();
  const picked = sessions.filter((s) => mine.has(s.id));

  if (shared) return <CompareView />;

  if (picked.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="font-semibold text-zinc-800">{d.mineEmpty}</p>
        <p className="text-sm text-zinc-500">{d.mineEmptyHint}</p>
        <button
          type="button"
          onClick={onBrowse}
          className="mt-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          {d.goToAll}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => downloadIcs(picked, lang)}
          title={d.calendarHint}
          className="flex h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700"
        >
          <svg
            viewBox="0 0 20 20"
            className="size-4"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="3"
              y="4"
              width="14"
              height="13"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M3 8h14M7 2.5v3M13 2.5v3"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          {d.calendar}
        </button>
        <button
          type="button"
          onClick={onShare}
          className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-semibold hover:bg-zinc-50"
        >
          {d.share}
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(d.clearAllConfirm)) setMine([]);
          }}
          className="ml-auto h-10 px-2 text-sm text-zinc-500 hover:text-red-600"
        >
          {d.clearAll}
        </button>
      </div>
      <p className="-mt-2 text-xs text-zinc-500">{d.calendarHint}</p>

      <ol className="flex flex-col">
        {picked.map((s, i) => (
          <Fragment key={s.id}>
            {i > 0 && <Transition from={picked[i - 1]} to={s} />}
            <li className="flex gap-3">
              <TimeColumn session={s} />
              <SessionCard session={s} className="flex-1" />
            </li>
          </Fragment>
        ))}
      </ol>
    </div>
  );
}

function TimeColumn({ session }: { session: Session }) {
  return (
    <div className="w-12 shrink-0 pt-3 text-right text-sm font-bold tabular-nums text-zinc-800">
      {session.start}
    </div>
  );
}

/** 두 세션 사이: 쉬는 시간·층 이동 안내 */
function Transition({ from, to }: { from: Session; to: Session }) {
  const { d } = useSchedule();
  const gap = to.startMin - from.endMin;
  if (gap < 0) return <div className="h-2" />;
  const fromFloor = roomFloor(from.room);
  const toFloor = roomFloor(to.room);
  const move = fromFloor !== toFloor;
  return (
    <li className="flex gap-3" aria-hidden={!move}>
      <div className="w-12 shrink-0" />
      <div className="flex items-center gap-2 border-l-2 border-dashed border-zinc-200 py-2 pl-4 text-xs text-zinc-500">
        {gap > 0 && <span>{d.breakMinutes(gap)}</span>}
        {move && (
          <span className="rounded-md bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-700">
            🚶 {d.floorMove(fromFloor, toFloor)}
          </span>
        )}
      </div>
    </li>
  );
}

function CompareView() {
  const { d, sessions, mine, shared, sharedName } = useSchedule();
  const items = sessions.filter((s) => mine.has(s.id) || shared?.has(s.id));
  const together = items.filter(
    (s) => mine.has(s.id) && shared?.has(s.id),
  ).length;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap gap-2 text-xs">
        <Legend
          className="bg-emerald-100 text-emerald-800"
          label={`${d.together} ${together}`}
        />
        <Legend className="bg-blue-100 text-blue-800" label={d.onlyMe} />
        <Legend
          className="bg-amber-100 text-amber-800"
          label={d.onlyFriend(sharedName)}
        />
      </div>
      {items.length === 0 ? (
        <p className="py-16 text-center text-sm text-zinc-500">{d.mineEmpty}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {items.map((s) => {
            const me = mine.has(s.id);
            const them = shared?.has(s.id);
            const tag =
              me && them
                ? {
                    label: d.together,
                    className: "bg-emerald-100 text-emerald-800",
                  }
                : me
                  ? { label: d.onlyMe, className: "bg-blue-100 text-blue-800" }
                  : {
                      label: d.onlyFriend(sharedName),
                      className: "bg-amber-100 text-amber-800",
                    };
            return (
              <li key={s.id} className="flex gap-3">
                <div className="flex w-14 shrink-0 flex-col items-end gap-1 pt-3">
                  <span className="text-sm font-bold tabular-nums">
                    {s.start}
                  </span>
                  <span
                    className={`rounded px-1 py-0.5 text-[10px] font-bold ${tag.className}`}
                  >
                    {tag.label}
                  </span>
                </div>
                <SessionCard session={s} className="flex-1" />
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className={`rounded-md px-2 py-1 font-semibold ${className}`}>
      {label}
    </span>
  );
}
