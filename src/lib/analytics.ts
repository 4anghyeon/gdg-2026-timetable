/**
 * 사용 지표 이벤트를 GTM dataLayer로 보냅니다.
 * GTM이 로드되기 전에 생긴 이벤트도 쌓아 두었다가 로드되면 처리됩니다.
 * 이름, 친구 이름, 검색어처럼 개인을 알아볼 수 있는 값은 보내지 않습니다.
 */
type Params = Record<string, string | number | boolean | undefined>;

type Events = {
  session_toggle: {
    session_id: string;
    action: "add" | "remove";
    room: string;
    start: string;
  };
  session_detail_open: { session_id: string };
  tab_change: { tab: "all" | "mine" | "friends" };
  filter_change: { filter: "room" | "level"; value: string };
  language_change: { lang: "ko" | "en" };
  share_open: { session_count: number };
  share_link_copy: Params;
  share_link_native: Params;
  share_image_style: { style: "pop" | "list" };
  share_image_save: { style: "pop" | "list" };
  share_image_share: { style: "pop" | "list" };
  calendar_export: { session_count: number };
  schedule_clear: { session_count: number };
  friend_import: {
    action: "add" | "update" | "skip";
    session_count: number;
    overlap_count: number;
  };
  friend_rename: Params;
  friend_remove: Params;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function track<E extends keyof Events>(event: E, params?: Events[E]) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({ event, ...params });
}
