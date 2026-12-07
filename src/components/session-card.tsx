"use client";

import { WarnIcon } from "@/components/icons";
import { useSchedule } from "@/components/schedule-context";
import {
  formatMinutes,
  roomColor,
  roomLabel,
  type Session,
} from "@/lib/timetable";
import { sessionStatus } from "@/lib/use-event-clock";

export function CheckButton({
  session,
  size = "md",
}: {
  session: Session;
  size?: "md" | "lg";
}) {
  const { mine, toggle, d } = useSchedule();
  const picked = mine.has(session.id);
  const dim = size === "lg" ? "size-9" : "size-7";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggle(session.id);
      }}
      aria-pressed={picked}
      aria-label={`${picked ? d.removeFromMine : d.addToMine}: ${session.title}`}
      className={`${dim} grid shrink-0 place-items-center rounded-full border-2 transition-colors ${
        picked
          ? "border-blue-600 bg-blue-600 text-white"
          : "border-zinc-300 bg-white text-transparent hover:border-blue-400 hover:text-blue-300"
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="size-4"
        aria-hidden="true"
      >
        <path
          d="M4.5 10.5l3.5 3.5 7.5-8"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function RoomBadge({
  room,
  className = "",
}: {
  room: string;
  className?: string;
}) {
  const { lang } = useSchedule();
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-bold text-white ${className}`}
      style={{ backgroundColor: roomColor(room) }}
    >
      {roomLabel(room, lang)}
    </span>
  );
}

export function StatusBadge({ session }: { session: Session }) {
  const { clock, d } = useSchedule();
  const status = sessionStatus(clock, session.startMin, session.endMin);
  if (status === "live")
    return (
      <span className="inline-flex items-center gap-1 py-0.5 text-xs font-bold text-emerald-600">
        <span className="size-1.5 animate-pulse rounded-full bg-emerald-600" />
        {d.live}
      </span>
    );
  if (status === "ended" && clock?.daysUntil === 0)
    return (
      <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-500">
        {d.ended}
      </span>
    );
  return null;
}

/** 이 세션을 고른 공유받은 시간표의 이름 ("민수님", "민수님 외 +1명") */
export function FriendsLabel({ sessionId }: { sessionId: string }) {
  const { friendNames, d } = useSchedule();
  const names = friendNames.get(sessionId);
  if (!names || names.length === 0) return null;
  return (
    <span
      title={names.join(", ")}
      className="inline-flex max-w-40 items-center gap-1 truncate text-xs font-semibold text-amber-700"
    >
      <svg
        viewBox="0 0 16 16"
        className="size-3 shrink-0"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 6a5 5 0 0 1 10 0H3z" />
      </svg>
      {d.friendsLabel(names)}
    </span>
  );
}

type Props = {
  session: Session;
  /** 시간, 룸 표시 (그리드에서는 룸이 열 머리글에 있으므로 숨김) */
  showRoom?: boolean;
  showTime?: boolean;
  /** 선택/공유 상태 테두리 강조 (내 시간표처럼 전부 선택된 목록에서는 끔) */
  highlight?: boolean;
  /** 이 세션을 고른 공유받은 시간표 이름 표시 */
  showFriends?: boolean;
  className?: string;
};

export function SessionCard({
  session,
  showRoom = true,
  showTime = false,
  highlight = true,
  showFriends = false,
  className = "",
}: Props) {
  const { mine, conflicts, clock, openDetail, d } = useSchedule();
  const picked = mine.has(session.id);
  const conflict = picked && conflicts.has(session.id);
  const status = sessionStatus(clock, session.startMin, session.endMin);
  const faded = status === "ended" && clock?.daysUntil === 0;

  return (
    // biome-ignore lint/a11y/useSemanticElements: 카드 안에 체크 버튼이 있어 button 중첩 불가
    <div
      role="button"
      tabIndex={0}
      onClick={() => openDetail(session.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openDetail(session.id);
        }
      }}
      aria-label={`${d.detail}: ${session.title}`}
      className={`group relative flex min-w-0 cursor-pointer gap-3 rounded-xl border bg-white p-3 text-left transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-blue-600 ${
        highlight && picked
          ? "border-blue-500 ring-1 ring-blue-500"
          : "border-zinc-200"
      } ${faded ? "opacity-50" : ""} ${className}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {showRoom && <RoomBadge room={session.room} />}
          {showTime && (
            <span className="text-xs font-semibold text-zinc-700 tabular-nums">
              {session.start}~{formatMinutes(session.endMin)}
            </span>
          )}
          {session.duration !== 40 && (
            <span className="rounded-md bg-violet-50 px-1.5 py-0.5 text-xs font-semibold text-violet-700">
              {d.minutes(session.duration)}
            </span>
          )}
          <StatusBadge session={session} />
          {showFriends && <FriendsLabel sessionId={session.id} />}
          {conflict && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-orange-100 px-1.5 py-0.5 text-xs font-bold text-orange-700">
              <WarnIcon className="size-3" />
              {d.conflict}
            </span>
          )}
        </div>
        <p className="line-clamp-3 text-sm leading-snug font-semibold break-keep text-zinc-900">
          {session.title}
          {session.pending && (
            <span className="ml-1 text-xs font-normal text-zinc-400">
              ({session.pending})
            </span>
          )}
        </p>
        {session.name && (
          <p className="truncate text-xs text-zinc-500">
            {session.name}
            {session.affiliation && (
              <span className="ml-1.5 text-zinc-400">
                {session.affiliation}
              </span>
            )}
          </p>
        )}
        {session.level && (
          <p className="text-[11px] text-zinc-400">{session.level}</p>
        )}
      </div>
      <CheckButton session={session} />
    </div>
  );
}
