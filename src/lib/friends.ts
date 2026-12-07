import {
  decodeSelection,
  encodeSelection,
  sanitizeName,
} from "@/lib/selection";

/** 공유받은 시간표 한 개 (이 기기의 localStorage에만 저장) */
export type Friend = {
  id: string;
  name: string;
  /** 세션 id 목록 (예: ["s1", "s17"]) */
  ids: string[];
  addedAt: string;
};

export const FRIENDS_KEY = "devfest2026:friends";

type StoredFriend = { id: string; name: string; s: string; addedAt: string };

export function parseFriends(raw: string | null | undefined): Friend[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as StoredFriend[];
    if (!Array.isArray(list)) return [];
    return list
      .filter((f) => f && typeof f.id === "string")
      .map((f) => ({
        id: f.id,
        name: sanitizeName(f.name) ?? "",
        ids: decodeSelection(f.s),
        addedAt: f.addedAt,
      }));
  } catch {
    return [];
  }
}

export function serializeFriends(friends: Friend[]) {
  const list: StoredFriend[] = friends.map((f) => ({
    id: f.id,
    name: f.name,
    s: encodeSelection(f.ids),
    addedAt: f.addedAt,
  }));
  return JSON.stringify(list);
}

/** 같은 이름이 있으면 세션만 바꾸고, 없으면 새로 추가 */
export function upsertFriend(friends: Friend[], name: string, ids: string[]) {
  const existing = friends.find((f) => f.name === name);
  if (existing) {
    return friends.map((f) => (f.id === existing.id ? { ...f, ids } : f));
  }
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : String(Date.now());
  return [...friends, { id, name, ids, addedAt: new Date().toISOString() }];
}

/** 세션 id별로 그 세션을 고른 친구 이름 목록 */
export function friendsBySession(friends: Friend[]) {
  const map = new Map<string, string[]>();
  for (const f of friends) {
    for (const id of f.ids) map.set(id, [...(map.get(id) ?? []), f.name]);
  }
  return map;
}
