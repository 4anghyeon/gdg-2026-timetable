import { dict } from "@/lib/i18n";
import { formatMinutes, getSessions, roomLabel } from "@/lib/timetable";
import { popTexts } from "./pop-story";

type Weight = 400 | 800 | 900;
export type FontSpec = {
  family: "Noto Sans KR" | "Black Han Sans";
  weight: Weight;
  /** 고정 글자 세트에 없을 수 있는 글자 (예: 입력한 이름) */
  extra?: string;
};

const ASCII = Array.from({ length: 95 }, (_, i) =>
  String.fromCharCode(32 + i),
).join("");

function unique(text: string) {
  return [...new Set(text)].sort().join("");
}

/**
 * 이미지에 쓰일 수 있는 고정 글자 (세션 데이터, 문구, ASCII).
 * 이 세트로 받은 폰트는 서버 메모리에 두고 재사용합니다.
 */
const BODY_TEXT = unique(
  [
    ASCII,
    ...(["ko", "en"] as const).flatMap((lang) => {
      const d = dict[lang];
      const sessions = getSessions(lang);
      return [
        d.appName,
        d.eventInfo,
        d.disclaimer,
        d.conflict,
        d.imageTitle(null),
        d.imageTitle("A"),
        ...Array.from({ length: 40 }, (_, n) => d.sessionsCount(n)),
        d.ogTagline,
        ...Array.from({ length: 40 }, (_, n) => d.moreCount(n)),
        d.minutes(40),
        d.minutes(90),
        ...sessions.flatMap((s) => [
          s.title,
          s.name ?? "",
          roomLabel(s.room, lang),
          `${s.start}~${formatMinutes(s.endMin)}`,
        ]),
      ];
    }),
  ].join(""),
);

/** 스타일 A의 굵은 장식 문구용 (900, Black Han Sans) */
const DISPLAY_TEXT = unique(
  [ASCII, ...popTexts(null, 0), ...popTexts("A", 9)].join(""),
);

const cache = new Map<string, Promise<ArrayBuffer | null>>();

/** Google Fonts에서 지정한 글자만 담은 폰트 서브셋을 받아옵니다 (같은 요청은 캐시). */
function fetchFont(family: FontSpec["family"], weight: Weight, text: string) {
  const key = `${family}|${weight}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const promise = (async () => {
    try {
      const query =
        family === "Noto Sans KR"
          ? `family=Noto+Sans+KR:wght@${weight}`
          : `family=${family.replaceAll(" ", "+")}`;
      const css = await fetch(
        `https://fonts.googleapis.com/css2?${query}&text=${encodeURIComponent(text)}`,
      ).then((r) => r.text());
      const url = css.match(
        /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/,
      )?.[1];
      if (!url) return null;
      return await fetch(url).then((r) => r.arrayBuffer());
    } catch {
      return null;
    }
  })();
  cache.set(key, promise);
  // 실패한 결과는 캐시하지 않음
  promise.then((data) => {
    if (!data) cache.delete(key);
  });
  return promise;
}

/**
 * 고정 세트 폰트와, 고정 세트에 없는 글자만 담은 보조 폰트를 함께 돌려줍니다.
 * 같은 이름과 굵기의 폰트가 여러 개면 렌더러가 글자마다 있는 쪽을 씁니다.
 */
export async function loadFonts(specs: FontSpec[]) {
  const jobs = specs.flatMap((spec) => {
    const base =
      spec.family === "Black Han Sans" || spec.weight === 900
        ? DISPLAY_TEXT
        : BODY_TEXT;
    const missing = unique(spec.extra ?? "")
      .split("")
      .filter((ch) => !base.includes(ch))
      .join("");
    return [base, missing].filter(Boolean).map(async (text) => {
      const data = await fetchFont(spec.family, spec.weight, text);
      return data
        ? {
            name: spec.family,
            data,
            weight: spec.weight,
            style: "normal" as const,
          }
        : null;
    });
  });
  return (await Promise.all(jobs)).filter((f) => f !== null);
}
