import raw from "@/data/timetable.json";

export type Lang = "ko" | "en";

type LocalizedFields = {
  title?: string;
  affiliation?: string;
  fields?: string;
  summary?: string;
  description?: string;
  level?: string;
  pending?: string;
};

export type RawSession = (typeof raw.sessions)[number];

export type Room = { id: string; color: string };

export type Session = {
  id: string;
  room: string;
  start: string;
  duration: number;
  /** 행사 당일 00:00 기준 분 */
  startMin: number;
  endMin: number;
  title: string;
  name: string | null;
  affiliation: string | null;
  level: string | null;
  fields: string[];
  summary: string | null;
  description: string | null;
  photo: string | null;
  pending: string | null;
};

export const EVENT_DATE = "2026-12-12";
/** 키노트와 오프닝 시작 시각 (분). 첫 세션의 예정 카드는 이때부터 채워짐 */
export const EVENT_OPEN_MIN = 13 * 60;
export const EVENT_TZ_OFFSET = "+09:00";
export const SOURCE_URL = raw.source;
export const REPO_URL = "https://github.com/4anghyeon/gdg-2026-timetable";
export const UPDATED_AT = raw.updatedAt;
export const ROOMS: Room[] = raw.rooms;

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function formatMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function localize(s: RawSession, lang: Lang): Session {
  const en: LocalizedFields = lang === "en" ? s.en : {};
  const startMin = toMinutes(s.start);
  const fields = en.fields ?? s.fields;
  return {
    id: s.id,
    room: s.room,
    start: s.start,
    duration: s.duration,
    startMin,
    endMin: startMin + s.duration,
    title: en.title ?? s.title,
    name: s.name,
    affiliation: en.affiliation ?? s.affiliation,
    level: en.level ?? s.level,
    fields: fields
      ? fields
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean)
      : [],
    summary: en.summary ?? s.summary,
    description: en.description ?? s.description,
    photo: s.photo,
    pending: en.pending ?? s.pending,
  };
}

const cache: Partial<Record<Lang, Session[]>> = {};

export function getSessions(lang: Lang): Session[] {
  cache[lang] ??= raw.sessions
    .map((s) => localize(s, lang))
    .sort(
      (a, b) =>
        a.startMin - b.startMin || roomIndex(a.room) - roomIndex(b.room),
    );
  return cache[lang];
}

export const SESSION_IDS = new Set(raw.sessions.map((s) => s.id));

export function roomIndex(roomId: string) {
  return ROOMS.findIndex((r) => r.id === roomId);
}

export function roomColor(roomId: string) {
  return ROOMS.find((r) => r.id === roomId)?.color ?? "#5f6368";
}

/** "104-105-106" -> "104-106" */
export function roomShort(roomId: string) {
  const parts = roomId.split("-");
  return parts.length > 1 ? `${parts[0]}-${parts.at(-1)}` : roomId;
}

export function roomLabel(roomId: string, lang: Lang) {
  const short = roomShort(roomId);
  return lang === "ko" ? `${short}호` : `Room ${short}`;
}

/** 호수 첫 자리로 층을 추정합니다 (1xx는 1층, 2xx는 2층). */
export function roomFloor(roomId: string) {
  return Number(roomId[0]);
}

/** 시작 시각 목록 (시간표의 행) */
export function getSlots(sessions: Session[]) {
  return [...new Set(sessions.map((s) => s.startMin))].sort((a, b) => a - b);
}

export function overlaps(a: Session, b: Session) {
  return a.startMin < b.endMin && b.startMin < a.endMin;
}

/** 선택한 세션 중 시간이 겹치는 세션 id별 겹치는 상대 세션 목록 */
export function findConflicts(selected: Session[]) {
  const map = new Map<string, Session[]>();
  for (const a of selected) {
    for (const b of selected) {
      if (a.id !== b.id && overlaps(a, b)) {
        map.set(a.id, [...(map.get(a.id) ?? []), b]);
      }
    }
  }
  return map;
}

export function eventDate(min: number) {
  return new Date(`${EVENT_DATE}T${formatMinutes(min)}:00${EVENT_TZ_OFFSET}`);
}
