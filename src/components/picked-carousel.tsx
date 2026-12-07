"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WarnIcon } from "@/components/icons";
import { useSchedule } from "@/components/schedule-context";
import { RoomBadge } from "@/components/session-card";
import {
  EVENT_OPEN_MIN,
  formatMinutes,
  roomFloor,
  type Session,
} from "@/lib/timetable";
import { type EventClock, sessionStatus } from "@/lib/use-event-clock";

/**
 * 처음 보여 줄 카드
 * - 진행 중인 세션이 있으면 그 세션
 * - 쉬는 시간이면 다음 세션
 * - 행사 전이면 첫 세션, 모두 끝났으면 마지막 세션
 */
function focusIndex(picked: Session[], clock: EventClock | null) {
  if (!clock || clock.daysUntil > 0) return 0;
  if (clock.daysUntil < 0) return picked.length - 1;
  const live = picked.findIndex(
    (s) => s.startMin <= clock.minute && clock.minute < s.endMin,
  );
  if (live >= 0) return live;
  const next = picked.findIndex((s) => s.startMin > clock.minute);
  return next >= 0 ? next : picked.length - 1;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 화면 하단에 고정되는 내 세션 카드 (스와이프, 터치, 클릭으로 탐색) */
export function PickedCarousel() {
  const { d, sessions, mine, clock, openDetail } = useSchedule();
  const picked = useMemo(
    () => sessions.filter((s) => mine.has(s.id)),
    [sessions, mine],
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const scrollToIndex = useCallback((index: number, smooth = true) => {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    track.scrollTo({
      left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2,
      behavior: smooth && !prefersReducedMotion() ? "smooth" : "instant",
    });
  }, []);

  // 진행 중/다음 세션이 바뀔 때만 자동 이동 (사용자가 넘겨 보는 중에는 끼어들지 않음)
  const target = focusIndex(picked, clock);
  const targetKey = `${picked[target]?.id}:${clock !== null}`;
  const lastTarget = useRef<string | null>(null);
  useEffect(() => {
    if (picked.length === 0 || lastTarget.current === targetKey) return;
    const first = lastTarget.current === null;
    lastTarget.current = targetKey;
    scrollToIndex(target, !first);
    setActive(target);
  }, [picked.length, target, targetKey, scrollToIndex]);

  // 스크롤 위치에서 가운데에 가장 가까운 카드를 현재 카드로
  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    Array.from(track.children).forEach((el, i) => {
      const card = el as HTMLElement;
      const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setActive(best);
  }, []);

  if (picked.length === 0) return null;
  const go = (i: number) =>
    scrollToIndex(Math.max(0, Math.min(picked.length - 1, i)));

  return (
    <section
      aria-roledescription="carousel"
      aria-label={d.carouselLabel}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-200 bg-white/95 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur"
    >
      <div className="relative mx-auto max-w-xl">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-[12%] [mask-image:linear-gradient(to_right,rgba(0,0,0,0.25),black_12%,black_88%,rgba(0,0,0,0.25))] sm:px-[16%] sm:[mask-image:linear-gradient(to_right,rgba(0,0,0,0.25),black_16%,black_84%,rgba(0,0,0,0.25))]"
        >
          {picked.map((s, i) => (
            <CarouselCard
              key={s.id}
              session={s}
              fillFrom={fillStart(picked, s)}
              active={i === active}
              label={d.goToSession(i + 1, picked.length)}
              onClick={() => (i === active ? openDetail(s.id) : go(i))}
            />
          ))}
        </div>

        <ArrowButton
          side="left"
          label={d.prevSession}
          disabled={active === 0}
          onClick={() => go(active - 1)}
        />
        <ArrowButton
          side="right"
          label={d.nextSession}
          disabled={active === picked.length - 1}
          onClick={() => go(active + 1)}
        />
      </div>

      <div className="mx-auto mt-2 flex max-w-xl flex-wrap justify-center gap-1 px-4">
        {picked.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => go(i)}
            aria-label={d.goToSession(i + 1, picked.length)}
            aria-current={i === active ? "true" : undefined}
            className="grid size-4 place-items-center"
          >
            <span
              className={`block rounded-full transition-all ${
                i === active ? "h-1.5 w-4 bg-blue-600" : "size-1.5 bg-zinc-300"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * 예정 카드가 차오르기 시작하는 시각: 직전에 고른 세션이 끝난 시각,
 * 없으면 키노트와 오프닝이 시작하는 13:00
 */
function fillStart(picked: Session[], session: Session) {
  const before = picked
    .filter((s) => s.id !== session.id && s.endMin <= session.startMin)
    .map((s) => s.endMin);
  return before.length > 0 ? Math.max(...before) : EVENT_OPEN_MIN;
}

function CarouselCard({
  session,
  fillFrom,
  active,
  label,
  onClick,
}: {
  session: Session;
  fillFrom: number;
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  const { d, lang, clock, conflicts } = useSchedule();
  const status = sessionStatus(clock, session.startMin, session.endMin);
  const today = clock?.daysUntil === 0;

  // 행사 당일, 직전 쉬는 시간부터 시작 시각까지 초록이 서서히 차오름
  const fill =
    clock && today && status === "upcoming"
      ? Math.min(
          1,
          Math.max(
            0,
            (clock.minute - fillFrom) /
              Math.max(1, session.startMin - fillFrom),
          ),
        )
      : 0;

  const statusLabel =
    status === "live" ? d.live : status === "ended" ? d.ended : d.upcoming;
  const hint =
    clock && today
      ? status === "live"
        ? d.endsIn(session.endMin - clock.minute)
        : status === "upcoming"
          ? d.startsIn(session.startMin - clock.minute)
          : null
      : null;

  // 상태별 그라데이션 배경
  // 진행 중, 종료는 그라데이션 배경으로 채우고, 예정은 배경 없이 테두리만
  const filled = status !== "upcoming";
  const tone =
    status === "live"
      ? "bg-gradient-to-r from-emerald-600 to-green-500 text-white"
      : status === "ended"
        ? "bg-gradient-to-r from-zinc-500 to-zinc-400 text-white"
        : "border-2 border-slate-300 bg-white text-zinc-900";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={active ? "true" : undefined}
      className={`relative isolate flex w-full shrink-0 snap-center flex-col gap-1.5 overflow-hidden rounded-2xl p-3 text-left transition ${tone} ${
        active ? "shadow-md" : "scale-[0.97] opacity-60 blur-[2px]"
      }`}
    >
      {fill > 0 && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 -z-10 bg-gradient-to-r from-emerald-100 to-emerald-200 transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
          style={{ width: `${fill * 100}%` }}
        />
      )}
      <span className="flex items-center gap-1.5 text-xs">
        <span
          className={`inline-flex items-center gap-1 font-bold ${filled ? "" : "text-slate-600"}`}
        >
          {status === "live" && (
            <span className="size-1.5 animate-pulse rounded-full bg-white" />
          )}
          {statusLabel}
        </span>
        <span className="font-semibold tabular-nums">
          {session.start}~{formatMinutes(session.endMin)}
        </span>
        {hint && (
          <span className={filled ? "text-white/80" : "text-zinc-500"}>
            {hint}
          </span>
        )}
        {conflicts.has(session.id) && (
          <WarnIcon
            className={`ml-auto size-3.5 ${filled ? "text-amber-200" : "text-orange-600"}`}
          />
        )}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <RoomBadge
          room={session.room}
          className={filled ? "text-sm ring-1 ring-white/60" : "text-sm"}
        />
        <span
          className={`text-xs ${filled ? "text-white/70" : "text-zinc-400"}`}
        >
          {lang === "ko"
            ? `${roomFloor(session.room)}층`
            : `Floor ${roomFloor(session.room)}`}
        </span>
      </span>
      <span className="line-clamp-2 text-sm leading-snug font-semibold break-keep">
        {session.title}
      </span>
    </button>
  );
}

function ArrowButton({
  side,
  label,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`absolute top-1/2 hidden size-8 -translate-y-1/2 place-items-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm hover:bg-zinc-50 disabled:opacity-0 sm:grid ${
        side === "left" ? "left-1" : "right-1"
      }`}
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="size-4"
      >
        <path
          d={side === "left" ? "M12 5l-5 5 5 5" : "M8 5l5 5-5 5"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
