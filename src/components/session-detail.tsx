"use client";

import { ExternalIcon, WarnIcon } from "@/components/icons";
import { useSchedule } from "@/components/schedule-context";
import { FriendBadge, RoomBadge, StatusBadge } from "@/components/session-card";
import { Sheet } from "@/components/sheet";
import {
  formatMinutes,
  roomFloor,
  roomLabel,
  type Session,
  SOURCE_URL,
} from "@/lib/timetable";

export function SessionDetail({
  session,
  onClose,
}: {
  session: Session | null;
  onClose: () => void;
}) {
  const { d, lang, mine, shared, conflicts, toggle } = useSchedule();
  const picked = session ? mine.has(session.id) : false;
  const conflict = session && picked ? conflicts.get(session.id) : undefined;

  return (
    <Sheet
      open={session !== null}
      onClose={onClose}
      closeLabel={d.close}
      title={
        session && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <RoomBadge room={session.room} />
              <span className="text-sm font-semibold tabular-nums text-zinc-700">
                {session.start}~{formatMinutes(session.endMin)}
              </span>
              <span className="text-sm text-zinc-500">
                {d.minutes(session.duration)}
              </span>
              <span className="text-xs text-zinc-400">
                {lang === "ko"
                  ? `${roomFloor(session.room)}층`
                  : `Floor ${roomFloor(session.room)}`}
              </span>
              <StatusBadge session={session} />
              {shared?.has(session.id) && <FriendBadge />}
            </div>
            <h2 className="text-lg leading-snug font-bold break-keep">
              {session.title}
            </h2>
          </div>
        )
      }
      footer={
        session && (
          <button
            type="button"
            onClick={() => toggle(session.id)}
            className={`w-full rounded-xl py-3 text-sm font-bold transition ${
              picked
                ? "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                : "bg-blue-600 text-white hover:bg-blue-700"
            }`}
          >
            {picked ? d.removeFromMine : d.addToMine}
          </button>
        )
      }
    >
      {session && (
        <div className="flex flex-col gap-5 text-sm leading-relaxed">
          {conflict && (
            <p className="flex items-start gap-1.5 rounded-lg bg-orange-50 px-3 py-2 text-orange-800">
              <WarnIcon className="mt-0.5 size-4" />
              {d.conflictWith(
                [...new Set(conflict.map((c) => roomLabel(c.room, lang)))].join(
                  ", ",
                ),
              )}
            </p>
          )}

          {session.name && (
            <div className="flex items-center gap-3">
              {session.photo && (
                // biome-ignore lint/performance/noImgElement: 원본 서버 이미지를 그대로 표시
                <img
                  src={session.photo}
                  alt=""
                  width={48}
                  height={48}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="size-12 shrink-0 rounded-full bg-zinc-100 object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="font-semibold">{session.name}</p>
                {session.affiliation && (
                  <p className="text-xs text-zinc-500">{session.affiliation}</p>
                )}
              </div>
            </div>
          )}

          {(session.level || session.fields.length > 0) && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">
              {session.level && (
                <>
                  <dt className="text-zinc-400">{d.level}</dt>
                  <dd className="font-medium">{session.level}</dd>
                </>
              )}
              {session.fields.length > 0 && (
                <>
                  <dt className="text-zinc-400">{d.fields}</dt>
                  <dd className="flex flex-wrap gap-1">
                    {session.fields.map((f) => (
                      <span
                        key={f}
                        className="rounded bg-zinc-100 px-1.5 py-0.5"
                      >
                        {f}
                      </span>
                    ))}
                  </dd>
                </>
              )}
            </dl>
          )}

          {session.summary && (
            <p className="font-medium break-keep text-zinc-800">
              {session.summary}
            </p>
          )}

          {session.description && (
            <section>
              <h3 className="mb-1 text-xs font-bold text-zinc-400">
                {d.description}
              </h3>
              <p className="whitespace-pre-line break-keep text-zinc-700">
                {session.description}
              </p>
            </section>
          )}

          <a
            href={SOURCE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 self-start text-xs text-blue-600 underline underline-offset-2"
          >
            {d.source}
            <ExternalIcon />
          </a>
        </div>
      )}
    </Sheet>
  );
}
