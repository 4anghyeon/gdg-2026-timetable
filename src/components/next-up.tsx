"use client";

import { useSchedule } from "@/components/schedule-context";
import { RoomBadge } from "@/components/session-card";
import { roomFloor, type Session } from "@/lib/timetable";

/** 내 시간표 기준 "지금 / 다음 세션" 안내 */
export function NextUp() {
  const { d, sessions, mine, clock, openDetail } = useSchedule();
  if (!clock || clock.daysUntil < 0) return null;
  const picked = sessions.filter((s) => mine.has(s.id));
  if (picked.length === 0) return null;

  if (clock.daysUntil > 0) {
    const first = picked[0];
    return (
      <Banner>
        <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-black">
          {d.dDay(clock.daysUntil)}
        </span>
        <Row label={d.firstSession} session={first} onOpen={openDetail} />
      </Banner>
    );
  }

  const now = clock.minute;
  const live = picked.find((s) => s.startMin <= now && now < s.endMin);
  const next = picked.find((s) => s.startMin > now);

  if (!live && !next) {
    return <Banner>{d.allDone}</Banner>;
  }

  return (
    <Banner>
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:gap-6">
        {live && (
          <Row
            label={d.nowLive}
            session={live}
            hint={d.endsIn(live.endMin - now)}
            onOpen={openDetail}
          />
        )}
        {next && (
          <Row
            label={d.upNext}
            session={next}
            hint={d.startsIn(next.startMin - now)}
            move={
              live && roomFloor(live.room) !== roomFloor(next.room)
                ? d.floorMove(roomFloor(live.room), roomFloor(next.room))
                : undefined
            }
            onOpen={openDetail}
          />
        )}
      </div>
    </Banner>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3 text-sm text-white shadow-sm">
      {children}
    </div>
  );
}

function Row({
  label,
  session,
  hint,
  move,
  onOpen,
}: {
  label: string;
  session: Session;
  hint?: string;
  move?: string;
  onOpen: (id: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(session.id)}
      className="flex min-w-0 flex-1 flex-col items-start gap-1 text-left"
    >
      <span className="flex flex-wrap items-center gap-1.5 text-xs text-blue-100">
        <span className="font-bold text-white">{label}</span>
        <span className="tabular-nums">{session.start}</span>
        {hint && <span>· {hint}</span>}
        {move && (
          <span className="rounded bg-white/20 px-1 font-semibold text-white">
            🚶 {move}
          </span>
        )}
      </span>
      <span className="flex w-full min-w-0 items-center gap-2">
        <RoomBadge room={session.room} className="ring-1 ring-white/60" />
        <span className="truncate font-semibold">{session.title}</span>
      </span>
    </button>
  );
}
