"use client";

import { useEffect, useState } from "react";
import { EVENT_DATE, toMinutes } from "@/lib/timetable";

export type EventClock = {
  /** 행사일까지 남은 날짜 (0 = 당일, 음수 = 지남) */
  daysUntil: number;
  /** 행사일 기준 현재 시각 (분). 당일이 아니면 의미 없음 */
  minute: number;
};

const DAY = 24 * 60 * 60 * 1000;
const KST = 9 * 60 * 60 * 1000;

function compute(preview: string | null): EventClock {
  if (preview && /^\d{1,2}:\d{2}$/.test(preview)) {
    return { daysUntil: 0, minute: toMinutes(preview) };
  }
  const kst = new Date(Date.now() + KST);
  const today = Date.UTC(
    kst.getUTCFullYear(),
    kst.getUTCMonth(),
    kst.getUTCDate(),
  );
  const event = Date.parse(`${EVENT_DATE}T00:00:00Z`);
  return {
    daysUntil: Math.round((event - today) / DAY),
    minute: kst.getUTCHours() * 60 + kst.getUTCMinutes(),
  };
}

/**
 * 행사 기준 현재 시각. `?now=15:20` 으로 당일 시각을 미리 볼 수 있습니다.
 * 서버 렌더링과 첫 렌더에서는 null (하이드레이션 불일치 방지).
 */
export function useEventClock(preview: string | null) {
  const [clock, setClock] = useState<EventClock | null>(null);
  useEffect(() => {
    const tick = () => setClock(compute(preview));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, [preview]);
  return clock;
}

export function sessionStatus(
  clock: EventClock | null,
  startMin: number,
  endMin: number,
): "upcoming" | "live" | "ended" {
  if (!clock || clock.daysUntil > 0) return "upcoming";
  if (clock.daysUntil < 0) return "ended";
  if (clock.minute >= endMin) return "ended";
  if (clock.minute >= startMin) return "live";
  return "upcoming";
}
