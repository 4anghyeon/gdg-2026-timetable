import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TimetableApp } from "@/components/timetable-app";
import { parseLang, t } from "@/lib/i18n";
import {
  decodeSelection,
  encodeSelection,
  sanitizeName,
} from "@/lib/selection";
import { SHARE_IMAGE_VERSION } from "@/lib/share-image";
import { getSessions } from "@/lib/timetable";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({
  searchParams,
}: PageProps<"/">): Promise<Metadata> {
  const sp = await searchParams;
  const lang = parseLang(first(sp.lang));
  const d = t(lang);
  const ids = decodeSelection(first(sp.s));
  const name = sanitizeName(first(sp.n));

  const og = new URLSearchParams();
  if (ids.length > 0) og.set("s", encodeSelection(ids));
  if (name) og.set("n", name);
  og.set("v", SHARE_IMAGE_VERSION);
  if (lang === "en") og.set("lang", "en");
  const image = `/api/og${og.size > 0 ? `?${og}` : ""}`;

  const picked = getSessions(lang).filter((s) => ids.includes(s.id));
  const title =
    picked.length > 0
      ? `${d.imageTitle(name)} (${d.sessionsCount(picked.length)})`
      : d.appName;
  const description =
    picked.length > 0
      ? picked
          .slice(0, 4)
          .map((s) => `${s.start} ${s.title}`)
          .join(", ")
      : d.metaDescription;

  return {
    title,
    description,
    // openGraph는 레이아웃 값과 병합되지 않으므로 사이트 정보도 함께 지정
    openGraph: {
      type: "website",
      siteName: d.appName,
      locale: lang === "ko" ? "ko_KR" : "en_US",
      title,
      description,
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/** generateMetadata가 searchParams를 읽으므로, 페이지에 동적 구간이 있음을 표시합니다. */
async function DynamicMarker() {
  await connection();
  return null;
}

export default function Page() {
  return (
    <>
      <Suspense fallback={<Fallback />}>
        <TimetableApp />
      </Suspense>
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
    </>
  );
}

function Fallback() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="h-[6.25rem] border-b border-zinc-200 bg-white" />
      <div className="py-20" />
    </div>
  );
}
