"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AllView } from "@/components/all-view";
import { ExternalIcon, WarnIcon } from "@/components/icons";
import { MineView } from "@/components/mine-view";
import { NextUp } from "@/components/next-up";
import { PickedCarousel } from "@/components/picked-carousel";
import {
  ScheduleContext,
  type ScheduleContextValue,
} from "@/components/schedule-context";
import { SessionDetail } from "@/components/session-detail";
import { ShareDialog } from "@/components/share-dialog";
import { parseLang, t } from "@/lib/i18n";
import {
  decodeSelection,
  encodeSelection,
  sameSelection,
  sanitizeName,
} from "@/lib/selection";
import {
  findConflicts,
  getSessions,
  SOURCE_URL,
  UPDATED_AT,
} from "@/lib/timetable";
import { useEventClock } from "@/lib/use-event-clock";
import { readStorage, useLocalStorage } from "@/lib/use-local-storage";

const SELECTION_KEY = "devfest2026:selection";
const LANG_KEY = "devfest2026:lang";

/** 현재 URL의 searchParams를 바꿉니다 (히스토리 항목은 추가하지 않음) */
function updateUrl(mutate: (p: URLSearchParams) => void) {
  const p = new URLSearchParams(window.location.search);
  mutate(p);
  const q = p.toString();
  window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
}

/** searchParams를 바꾸면서 히스토리 항목을 추가합니다 (뒤로가기로 되돌릴 수 있음) */
function pushUrl(mutate: (p: URLSearchParams) => void) {
  const p = new URLSearchParams(window.location.search);
  mutate(p);
  window.history.pushState(null, "", `?${p}`);
}

/** 모달 열림 상태를 담는 searchParams 키 */
const MODAL_KEYS = ["session", "share"] as const;
type ModalKey = (typeof MODAL_KEYS)[number];

type Shared = { ids: string[]; name: string | null };

export function TimetableApp() {
  const params = useSearchParams();
  const [stored, setStored] = useLocalStorage(SELECTION_KEY);
  const [storedLang, setStoredLang] = useLocalStorage(LANG_KEY);
  const hydrated = stored !== undefined;

  const lang = parseLang(params.get("lang") ?? storedLang);
  const d = t(lang);
  const view = params.get("view") === "mine" ? "mine" : "all";
  const clock = useEventClock(params.get("now"));

  const mineIds = useMemo(() => decodeSelection(stored), [stored]);
  const mine = useMemo(() => new Set(mineIds), [mineIds]);

  // 공유 링크로 들어왔는지는 첫 로드 때 한 번만 판단합니다.
  const [shared, setShared] = useState<Shared | null>(null);
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (!hydrated || initialized) return;
    setInitialized(true);
    const urlIds = decodeSelection(params.get("s"));
    if (urlIds.length > 0 && !sameSelection(urlIds, mineIds)) {
      setShared({ ids: urlIds, name: sanitizeName(params.get("n")) });
      return;
    }
    updateUrl((p) => {
      p.delete("n");
      if (mineIds.length > 0) p.set("s", encodeSelection(mineIds));
      else p.delete("s");
      if (!p.has("lang") && storedLang === "en") p.set("lang", "en");
    });
  }, [hydrated, initialized, params, mineIds, storedLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = d.appName;
  }, [lang, d]);

  const setMine = useCallback(
    (ids: string[]) => {
      const encoded = encodeSelection(ids);
      setStored(encoded || null);
      // 공유받은 시간표를 보는 중에는 URL(상대 시간표)을 건드리지 않음
      if (!shared) {
        updateUrl((p) => {
          if (encoded) p.set("s", encoded);
          else p.delete("s");
        });
      }
    },
    [setStored, shared],
  );

  const toggle = useCallback(
    (id: string) => {
      // 연속 클릭에도 안전하도록 저장소의 최신 값을 기준으로 계산
      const current = decodeSelection(readStorage(SELECTION_KEY));
      setMine(
        current.includes(id)
          ? current.filter((x) => x !== id)
          : [...current, id],
      );
    },
    [setMine],
  );

  const leaveShared = useCallback(
    (ids: string[]) => {
      setStored(encodeSelection(ids) || null);
      setShared(null);
      updateUrl((p) => {
        p.delete("n");
        if (ids.length > 0) p.set("s", encodeSelection(ids));
        else p.delete("s");
      });
    },
    [setStored],
  );

  const setLang = (next: "ko" | "en") => {
    setStoredLang(next);
    updateUrl((p) => {
      if (next === "en") p.set("lang", "en");
      else p.delete("lang");
    });
  };

  const setView = (next: "all" | "mine") => {
    updateUrl((p) => {
      if (next === "mine") p.set("view", "mine");
      else p.delete("view");
    });
    window.scrollTo({ top: 0 });
  };

  const sessions = getSessions(lang);
  const conflicts = useMemo(
    () => findConflicts(sessions.filter((s) => mine.has(s.id))),
    [sessions, mine],
  );
  // 모달 열림 상태는 URL(?session=12, ?share=1)로 관리해 뒤로가기로 닫힘
  const sessionParam = params.get("session");
  const detailId =
    sessionParam && /^\d+$/.test(sessionParam)
      ? `s${Number(sessionParam)}`
      : null;
  const shareOpen = params.get("share") === "1" && mine.size > 0;

  // 이 앱에서 pushState로 연 모달이면 닫을 때 history.back(),
  // 링크로 바로 들어와 열린 모달이면 replaceState로 파라미터만 제거
  const modalPushed = useRef(false);
  const anyModalOpen = MODAL_KEYS.some((k) => params.has(k));
  useEffect(() => {
    if (!anyModalOpen) modalPushed.current = false;
  }, [anyModalOpen]);

  const openModal = useCallback((key: ModalKey, value: string) => {
    const current = new URLSearchParams(window.location.search);
    if (current.get(key) === value) return;
    const alreadyOpen = MODAL_KEYS.some((k) => current.has(k));
    const mutate = (p: URLSearchParams) => {
      for (const k of MODAL_KEYS) p.delete(k);
      p.set(key, value);
    };
    // 모달 위에서 다른 모달로 바꿀 때는 히스토리를 쌓지 않음
    if (alreadyOpen) updateUrl(mutate);
    else {
      pushUrl(mutate);
      modalPushed.current = true;
    }
  }, []);

  const closeModal = useCallback((key: ModalKey) => {
    if (!new URLSearchParams(window.location.search).has(key)) return;
    if (modalPushed.current) {
      modalPushed.current = false;
      window.history.back();
    } else {
      updateUrl((p) => p.delete(key));
    }
  }, []);

  const openDetail = useCallback(
    (id: string) => openModal("session", id.slice(1)),
    [openModal],
  );
  const openShare = useCallback(() => openModal("share", "1"), [openModal]);

  const ctx: ScheduleContextValue = {
    lang,
    d,
    sessions,
    mine,
    shared: shared ? new Set(shared.ids) : null,
    sharedName: shared?.name ?? null,
    conflicts,
    clock,
    toggle,
    setMine,
    openDetail,
  };

  const conflictCount = conflicts.size;

  return (
    <ScheduleContext.Provider value={ctx}>
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 bg-zinc-900 px-4 py-1.5 text-[11px] text-zinc-200">
        <span className="rounded bg-amber-400 px-1 py-px font-bold text-zinc-900">
          {d.unofficial}
        </span>
        <span>{d.topNotice}</span>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-0.5 font-semibold text-white underline underline-offset-2"
        >
          {d.source}
          <ExternalIcon />
        </a>
      </div>
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-black sm:text-base">
              <span className="text-blue-600">DevFest</span> Incheon 2026
              {/* 모바일에서는 공간이 부족해 아래 줄로 이동 */}
              <span className="ml-1.5 hidden font-semibold text-zinc-500 sm:inline">
                {d.appShort}
              </span>
            </h1>
            <p className="truncate text-[11px] text-zinc-500">
              <span className="mr-1.5 font-semibold text-zinc-700 sm:hidden">
                {d.appShort}
              </span>
              {d.eventInfo}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === "ko" ? "en" : "ko")}
            aria-label={d.language}
            className="h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap text-zinc-600 hover:bg-zinc-100"
          >
            <span className="sm:hidden">{lang === "ko" ? "EN" : "KO"}</span>
            <span className="hidden sm:inline">{d.language}</span>
          </button>
          <button
            type="button"
            onClick={openShare}
            disabled={mine.size === 0}
            className="h-9 shrink-0 rounded-lg bg-zinc-900 px-3 text-xs font-bold whitespace-nowrap text-white hover:bg-zinc-700 disabled:opacity-30"
          >
            {d.share}
          </button>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1" aria-label={d.appShort}>
          <Tab active={view === "all"} onClick={() => setView("all")}>
            {d.tabAll}
          </Tab>
          <Tab active={view === "mine"} onClick={() => setView("mine")}>
            {shared ? d.compareTitle : d.tabMine}
            <span
              className={`ml-1.5 rounded-full px-1.5 text-xs tabular-nums ${
                conflictCount > 0
                  ? "bg-orange-100 text-orange-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {mine.size}
              {conflictCount > 0 && <WarnIcon className="ml-0.5 size-3" />}
            </span>
          </Tab>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 [--header-h:6.25rem]">
        {shared && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm sm:flex-row sm:items-center">
            <p className="flex-1 text-amber-900">
              <strong className="block">{d.sharedBy(shared.name)}</strong>
              {d.sharedBanner(shared.name, shared.ids.length)}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (mineIds.length === 0 || window.confirm(d.replaceConfirm))
                    leaveShared(shared.ids);
                }}
                className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
              >
                {d.saveAsMine}
              </button>
              {mineIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => leaveShared([...mineIds, ...shared.ids])}
                  className="rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  {d.merge}
                </button>
              )}
              <button
                type="button"
                onClick={() => leaveShared(mineIds)}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                {d.backToMine}
              </button>
            </div>
          </div>
        )}

        <NextUp />

        {!hydrated ? (
          <div className="py-20" />
        ) : view === "mine" ? (
          <MineView onBrowse={() => setView("all")} onShare={openShare} />
        ) : (
          <AllView />
        )}
      </main>

      <footer className="mt-8 border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-zinc-500">
          <p className="font-semibold text-zinc-700">{d.disclaimer}</p>
          <p>
            {d.disclaimerData(
              `${UPDATED_AT.slice(0, 10)} ${UPDATED_AT.slice(11, 16)} KST`,
            )}
          </p>
          <p>{d.storage}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5">
            <span className="font-semibold text-zinc-700">{d.dataSource}</span>
            <a
              href={SOURCE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 text-blue-600 underline underline-offset-2"
            >
              {d.dataSourceName}
              <ExternalIcon />
            </a>
            <span className="text-zinc-400">({SOURCE_URL})</span>
          </p>
          <p className="text-zinc-400">{d.dataSourceNote}</p>
        </div>
      </footer>

      {/* 하단 고정 카드에 본문이 가려지지 않도록 여백 확보 */}
      {hydrated && mine.size > 0 && (
        <>
          <div aria-hidden="true" className="h-44 shrink-0" />
          <PickedCarousel />
        </>
      )}

      <SessionDetail
        session={sessions.find((s) => s.id === detailId) ?? null}
        onClose={() => closeModal("session")}
      />
      <ShareDialog open={shareOpen} onClose={() => closeModal("share")} />
    </ScheduleContext.Provider>
  );
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-11 items-center px-3 text-sm font-semibold transition-colors ${
        active ? "text-blue-600" : "text-zinc-500 hover:text-zinc-800"
      }`}
    >
      {children}
      {active && (
        <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-blue-600" />
      )}
    </button>
  );
}
