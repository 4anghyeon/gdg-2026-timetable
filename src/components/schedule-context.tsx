"use client";

import { createContext, useContext } from "react";
import type { Dict } from "@/lib/i18n";
import type { Lang, Session } from "@/lib/timetable";
import type { EventClock } from "@/lib/use-event-clock";

export type ScheduleContextValue = {
  lang: Lang;
  d: Dict;
  sessions: Session[];
  /** 내가 고른 세션 id */
  mine: Set<string>;
  /** 공유받은 시간표를 보는 중이면 그 세션 id, 아니면 null */
  shared: Set<string> | null;
  sharedName: string | null;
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
