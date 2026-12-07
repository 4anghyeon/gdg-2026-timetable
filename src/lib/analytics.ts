/** GA4 측정 ID */
export const GA_ID = "G-CEJCNDJW2L";

/**
 * 사용 지표 이벤트를 GA4로 보냅니다 (gtag 이벤트, 매개변수 그대로 전달).
 * GA 스크립트가 로드되기 전에 생긴 이벤트도 dataLayer에 쌓였다가 처리됩니다.
 * 이름, 친구 이름, 검색어처럼 개인을 알아볼 수 있는 값은 보내지 않습니다.
 *
 * 매개변수 이름 주의: session_id는 gtag 예약어라 전달되지 않고,
 * value는 GA4에서 금액 값으로 쓰이므로 talk_id, filter_value를 씁니다.
 */
type Params = Record<string, string | number | boolean | undefined>;

type Events = {
  session_toggle: {
    talk_id: string;
    action: "add" | "remove";
    room: string;
    start: string;
  };
  session_detail_open: { talk_id: string };
  tab_change: { tab: "all" | "mine" | "friends" };
  filter_change: { filter: "room" | "level"; filter_value: string };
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
  schedule_import: { session_count: number; replaced_count: number };
  friend_rename: Params;
  friend_remove: Params;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/** gtag 호출 형식: dataLayer에 arguments 객체를 그대로 넣어야 GA가 처리함 */
function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer ?? [];
  // biome-ignore lint/complexity/noArguments: gtag는 arguments 객체를 요구함
  window.dataLayer.push(arguments);
}

/**
 * GA4에 보내는 페이지 주소에서 쿼리를 뺍니다.
 * 쿼리는 앱 상태(선택한 세션, 모달 등)라 페이지 구분에 필요 없고,
 * s 파라미터가 사이트 검색어로 잘못 집계되는 것도 막습니다.
 * GA 설정(config)보다 먼저 호출해야 합니다.
 */
export function initAnalytics() {
  if (typeof window === "undefined") return;
  gtag("set", {
    page_location: `${window.location.origin}${window.location.pathname}`,
  });
}

export function track<E extends keyof Events>(event: E, params?: Events[E]) {
  if (typeof window === "undefined") return;
  gtag("event", event, params ?? {});
}
