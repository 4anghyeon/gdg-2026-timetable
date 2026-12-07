"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** 주소의 쿼리(선택한 세션, 공유 링크의 이름 등)를 빼고 보냅니다. */
function stripQuery(event: BeforeSendEvent) {
  const url = new URL(event.url);
  url.search = "";
  return { ...event, url: url.toString() };
}

/** Vercel Web Analytics */
export function VercelAnalytics() {
  return <Analytics beforeSend={stripQuery} />;
}
