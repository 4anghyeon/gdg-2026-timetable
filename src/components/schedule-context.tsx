"use client";

import { createContext, useContext } from "react";
import type { Friend } from "@/lib/friends";
import type { Dict } from "@/lib/i18n";
import type { Lang, Session } from "@/lib/timetable";
import type { EventClock } from "@/lib/use-event-clock";

export type ScheduleContextValue = {
  lang: Lang;
  d: Dict;
  sessions: Session[];
  /** 내가 고른 세션 id */
  mine: Set<string>;
  /** 공유받은 시간표 목록 */
  friends: Friend[];
  /** 세션 id별로 그 세션을 고른 친구 이름 */
  friendNames: Map<string, string[]>;
  /** 내 시간표 안에서 시간이 겹치는 세션 */
  conflicts: Map<string, Session[]>;
  clock: EventClock | null;
  toggle: (id: string) => void;
  setMine: (ids: string[]) => void;
  openDetail: (id: string) => void;
};

export const ScheduleContext = createContext<ScheduleContextValue | null>(null);

export function useSchedule() {
  const ctx = useContext(ScheduleContext);
  if (!ctx) throw new Error("ScheduleContext가 없습니다.");
  return ctx;
}
