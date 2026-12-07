"use client";

import { useState } from "react";
import { useSchedule } from "@/components/schedule-context";
import { SessionCard } from "@/components/session-card";
import { track } from "@/lib/analytics";
import type { Friend } from "@/lib/friends";
import { sanitizeName } from "@/lib/selection";

/** 공유받은 시간표 관리: 사람별로 펼쳐 보고, 겹치는 세션 확인, 이름 바꾸기, 삭제 */
export function FriendsView({
  onChange,
}: {
  onChange: (next: Friend[]) => void;
}) {
  const { d, friends, sessions, mine } = useSchedule();
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(friends[0] ? [friends[0].id] : []),
  );

  if (friends.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-20 text-center">
        <p className="font-semibold text-zinc-800">{d.friendsEmpty}</p>
        <p className="text-sm text-zinc-500">{d.friendsEmptyHint}</p>
      </div>
    );
  }

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const rename = (friend: Friend) => {
    const name = sanitizeName(window.prompt(d.renamePrompt, friend.name));
    if (!name || name === friend.name) return;
    track("friend_rename");
    onChange(friends.map((f) => (f.id === friend.id ? { ...f, name } : f)));
  };

  const remove = (friend: Friend) => {
    if (!window.confirm(d.removeConfirm(friend.name))) return;
    track("friend_remove");
    onChange(friends.filter((f) => f.id !== friend.id));
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      {friends.map((friend) => {
        const ids = new Set(friend.ids);
        const items = sessions.filter((s) => ids.has(s.id));
        const overlap = items.filter((s) => mine.has(s.id)).length;
        const expanded = open.has(friend.id);
        return (
          <section
            key={friend.id}
            className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"
          >
            <div className="flex items-center gap-2 p-3">
              <button
                type="button"
                onClick={() => toggleOpen(friend.id)}
                aria-expanded={expanded}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">
                  {friend.name.slice(0, 1)}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-bold text-zinc-900">
                    {friend.name}
                  </span>
                  <span className="flex flex-wrap gap-x-2 text-xs text-zinc-500">
                    <span className="whitespace-nowrap">
                      {d.friendSessions(items.length)}
                    </span>
                    <span className="font-semibold whitespace-nowrap text-emerald-700">
                      {d.friendOverlap(overlap)}
                    </span>
                  </span>
                </span>
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className={`ml-auto size-4 shrink-0 text-zinc-400 transition-transform ${expanded ? "rotate-180" : ""}`}
                >
                  <path
                    d="M5.5 7.5 10 12l4.5-4.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => rename(friend)}
                className="h-8 shrink-0 rounded-lg px-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
              >
                {d.rename}
              </button>
              <button
                type="button"
                onClick={() => remove(friend)}
                className="h-8 shrink-0 rounded-lg px-2 text-xs font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-red-600"
              >
                {d.remove}
              </button>
            </div>

            {expanded && (
              <ol className="flex flex-col gap-2 border-t border-zinc-100 bg-zinc-50 p-3">
                {items.map((s) => (
                  <li key={s.id} className="flex gap-3">
                    <div className="flex w-14 shrink-0 flex-col items-end gap-1 pt-3">
                      <span className="text-sm font-bold tabular-nums">
                        {s.start}
                      </span>
                      {mine.has(s.id) && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {d.withMe}
                        </span>
                      )}
                    </div>
                    <SessionCard session={s} className="flex-1" />
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
