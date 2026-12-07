"use client";

import { Fragment } from "react";
import { useSchedule } from "@/components/schedule-context";
import { SessionCard } from "@/components/session-card";
import { track } from "@/lib/analytics";
import { downloadIcs } from "@/lib/ics";
import { roomFloor, type Session } from "@/lib/timetable";
import { sessionStatus } from "@/lib/use-event-clock";

export function MineView({
  onBrowse,
  onShare,
}: {
  onBrowse: () => void;
  onShare: () => void;
}) {
  const { d, lang, sessions, mine, setMine } = useSchedule();
  const picked = sessions.filter((s) => mine.has(s.id));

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
          onClick={() => {
            track("calendar_export", { session_count: picked.length });
            downloadIcs(picked, lang);
          }}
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
            if (window.confirm(d.clearAllConfirm)) {
              track("schedule_clear", { session_count: picked.length });
              setMine([]);
            }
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
            <li className="flex gap-2">
              <TimeColumn session={s} />
              <Rail
                session={s}
                first={i === 0}
                last={i === picked.length - 1}
              />
              <SessionCard
                session={s}
                highlight={false}
                showFriends
                className="flex-1"
              />
            </li>
          </Fragment>
        ))}
      </ol>
    </div>
  );
}

/**
 * 시간 열 옆의 세로 선: 세션마다 상태 색 점을 찍고 선으로 이어 타임라인처럼 표시
 * (카드 테두리가 아니라 별도 요소)
 */
function Rail({
  session,
  first = false,
  last = false,
}: {
  session?: Session;
  first?: boolean;
  last?: boolean;
}) {
  const { clock } = useSchedule();
  const line = "absolute left-1/2 w-0.5 -translate-x-1/2 bg-zinc-300";
  if (!session) {
    return (
      <div aria-hidden="true" className="relative w-3 shrink-0">
        <span className={`${line} inset-y-0`} />
      </div>
    );
  }
  const status = sessionStatus(clock, session.startMin, session.endMin);
  const dot =
    status === "live"
      ? "bg-emerald-600"
      : status === "ended" && clock?.daysUntil === 0
        ? "bg-zinc-300"
        : "bg-slate-800";
  return (
    <div aria-hidden="true" className="relative w-3 shrink-0">
      {!first && <span className={`${line} top-0 h-[18px]`} />}
      {!last && <span className={`${line} top-[18px] bottom-0`} />}
      <span
        className={`absolute top-[13px] left-1/2 size-2.5 -translate-x-1/2 rounded-full ring-4 ring-zinc-50 ${dot}`}
      />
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

/** 두 세션 사이: 쉬는 시간, 층 이동 안내 */
function Transition({ from, to }: { from: Session; to: Session }) {
  const { d } = useSchedule();
  const gap = to.startMin - from.endMin;
  if (gap < 0)
    return (
      <li aria-hidden="true" className="flex h-2 gap-2">
        <div className="w-12 shrink-0" />
        <Rail />
      </li>
    );
  const fromFloor = roomFloor(from.room);
  const toFloor = roomFloor(to.room);
  const move = fromFloor !== toFloor;
  return (
    <li className="flex gap-2" aria-hidden={!move}>
      <div className="w-12 shrink-0" />
      <Rail />
      <div className="flex items-center gap-2 py-2 text-xs text-zinc-500">
        {gap > 0 && <span>{d.breakMinutes(gap)}</span>}
        {move && (
          <span className="rounded-md bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-700">
            {d.floorMove(fromFloor, toFloor)}
          </span>
        )}
      </div>
    </li>
  );
}
