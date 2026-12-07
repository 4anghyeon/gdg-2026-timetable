import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { type Dict, parseLang, t } from "@/lib/i18n";
import { decodeSelection, sanitizeName } from "@/lib/selection";
import {
  findConflicts,
  formatMinutes,
  getSessions,
  type Lang,
  roomColor,
  roomLabel,
  type Session,
} from "@/lib/timetable";
import {
  POP_MAX_ROWS,
  PopStory,
  popTexts,
  STICKER_FILES,
  type StickerName,
} from "./pop-story";

/**
 * 공유 이미지
 * - 기본: 링크 미리보기(OG)용 1200x630
 * - `format=story`: 인스타그램 스토리 등 세로 9:16 (1080x1920), 제목을 자르지 않음
 * - `format=pop`: MZ 스타일 스토리 (1080x1920), 앞의 세션 몇 개만 크게 보여 줌
 */
const FORMATS = {
  og: { width: 1200, height: 630, maxRows: 6 },
  story: { width: 1080, height: 1920, maxRows: 6 },
  pop: { width: 1080, height: 1920, maxRows: POP_MAX_ROWS },
} as const;
type Format = keyof typeof FORMATS;

function parseFormat(value: string | null): Format {
  return value === "story" || value === "pop" ? value : "og";
}

const GOOGLE_COLORS = ["#4285f4", "#ea4335", "#f9ab00", "#34a853"];

/** Google Fonts에서 필요한 글자만 담은 폰트 서브셋을 받아옵니다. */
async function loadFont(
  text: string,
  weight: 400 | 800 | 900,
  family = "Noto Sans KR",
) {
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
}

/** 스타일 B 스티커 이미지를 data URI로 읽어 옵니다 (없는 파일은 건너뜀) */
async function loadStickers() {
  const entries = await Promise.all(
    STICKER_FILES.map(async (name) => {
      try {
        const data = await readFile(
          join(process.cwd(), "assets/stickers", `${name}.jpg`),
          "base64",
        );
        return [name, `data:image/jpeg;base64,${data}`] as const;
      } catch {
        return null;
      }
    }),
  );
  return Object.fromEntries(entries.filter((e) => e !== null)) as Partial<
    Record<StickerName, string>
  >;
}

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

type Content = {
  d: Dict;
  lang: Lang;
  heading: string;
  sub: string;
  rows: Session[];
  more: string;
  conflicts: Map<string, Session[]>;
};

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const format = parseFormat(sp.get("format"));
  const { width, height, maxRows } = FORMATS[format];
  const lang = parseLang(sp.get("lang"));
  const d = t(lang);
  const ids = new Set(decodeSelection(sp.get("s")));
  const name = sanitizeName(sp.get("n"));
  const picked = getSessions(lang).filter((s) => ids.has(s.id));
  const rows = picked.slice(0, maxRows);
  const rest = picked.length - rows.length;

  const content: Content = {
    d,
    lang,
    heading: picked.length > 0 ? d.imageTitle(name) : d.appName,
    sub:
      picked.length > 0
        ? `${d.eventInfo}, ${d.sessionsCount(picked.length)}`
        : d.disclaimer,
    rows,
    more: rest > 0 ? `+${rest}` : "",
    conflicts: findConflicts(picked),
  };

  // 이미지에 쓰이는 글자만 폰트 서브셋으로 받음 (번들 크기 제한 회피)
  const boldText = [
    "DevFest Incheon 2026",
    content.heading,
    ...rows.flatMap((s) => [
      `${s.start}~${formatMinutes(s.endMin)}`,
      roomLabel(s.room, lang),
      s.title,
      d.minutes(s.duration),
    ]),
    content.more,
    "0123456789",
  ].join("");
  const blackText =
    format === "pop" ? [...popTexts(name, rest), "0123456789:~"].join("") : "";
  const regularText = [
    content.sub,
    d.conflict,
    ...rows.map((s) => s.name ?? ""),
  ].join("");
  const [bold, regular, black, display, stickers] = await Promise.all([
    loadFont(boldText + blackText, 800),
    loadFont(regularText, 400),
    blackText ? loadFont(blackText, 900) : null,
    blackText ? loadFont(blackText, 400, "Black Han Sans") : null,
    format === "pop" ? loadStickers() : {},
  ]);
  const fonts = [
    bold && { name: "Noto Sans KR", data: bold, weight: 800 as const },
    regular && { name: "Noto Sans KR", data: regular, weight: 400 as const },
    black && { name: "Noto Sans KR", data: black, weight: 900 as const },
    display && { name: "Black Han Sans", data: display, weight: 400 as const },
  ].filter((f) => !!f);

  return new ImageResponse(
    format === "pop" ? (
      <PopStory
        name={name}
        rows={rows}
        more={rest}
        lang={lang}
        stickers={stickers}
      />
    ) : format === "story" ? (
      <Story {...content} />
    ) : (
      <OgCard {...content} />
    ),
    {
      width,
      height,
      fonts: fonts.length > 0 ? fonts : undefined,
      // 브라우저는 매번 확인하고 CDN만 캐시 (배포하면 CDN 캐시도 갱신됨)
      headers: {
        "Cache-Control": "public, max-age=0, must-revalidate, s-maxage=86400",
      },
    },
  );
}

function Brand({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.45 }}>
      {GOOGLE_COLORS.map((c) => (
        <div
          key={c}
          style={{
            width: size * 0.55,
            height: size * 0.55,
            borderRadius: size,
            background: c,
          }}
        />
      ))}
      <div
        style={{
          marginLeft: size * 0.3,
          fontSize: size,
          fontWeight: 800,
          color: "#1a73e8",
        }}
      >
        DevFest Incheon 2026
      </div>
    </div>
  );
}

/** 링크 미리보기용 가로 카드 (공간이 좁아 제목은 한 줄로 자름) */
function OgCard({ d, lang, heading, sub, rows, more, conflicts }: Content) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#f8fafc",
        padding: "48px 56px",
        fontFamily: "Noto Sans KR",
      }}
    >
      <Brand size={26} />
      <div
        style={{
          display: "flex",
          marginTop: 14,
          fontSize: 52,
          fontWeight: 800,
          color: "#111827",
        }}
      >
        {heading}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 4,
          fontSize: 24,
          fontWeight: 400,
          color: "#6b7280",
        }}
      >
        {sub}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          marginTop: 28,
          flex: 1,
        }}
      >
        {rows.map((s) => (
          <div
            key={s.id}
            style={{
              display: "flex",
              background: "white",
              borderRadius: 14,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                flex: 1,
                alignItems: "center",
                gap: 16,
                padding: "10px 18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 150,
                  fontSize: 24,
                  fontWeight: 800,
                  color: "#111827",
                }}
              >
                {`${s.start}~${formatMinutes(s.endMin)}`}
              </div>
              <RoomTag room={s.room} lang={lang} size={20} />
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  fontSize: 24,
                  fontWeight: 800,
                  color: "#1f2937",
                }}
              >
                {clip(s.title, 34)}
              </div>
              {conflicts.has(s.id) && (
                <div
                  style={{
                    display: "flex",
                    fontSize: 18,
                    fontWeight: 400,
                    color: "#c2410c",
                  }}
                >
                  {d.conflict}
                </div>
              )}
            </div>
          </div>
        ))}
        {more && (
          <div
            style={{
              display: "flex",
              fontSize: 24,
              fontWeight: 800,
              color: "#6b7280",
            }}
          >
            {more}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 인스타그램 스토리용 세로 이미지 (1080x1920)
 * 상단과 하단 약 250px은 스토리 UI(프로필, 답장창)에 가려지므로 여백으로 둠
 */
function Story({ d, lang, heading, sub, rows, more, conflicts }: Content) {
  // 세션이 많으면 글자를 줄여 한 화면에 들어가게
  const compact = rows.length > 5;
  const titleSize = compact ? 30 : 38;
  const metaSize = compact ? 28 : 32;
  const gap = compact ? 14 : 24;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "linear-gradient(180deg, #e8f0fe 0%, #f8fafc 45%)",
        padding: "230px 72px 250px",
        fontFamily: "Noto Sans KR",
      }}
    >
      <Brand size={40} />
      <div
        style={{
          display: "flex",
          marginTop: 24,
          fontSize: 76,
          fontWeight: 800,
          lineHeight: 1.2,
          color: "#111827",
          wordBreak: "keep-all",
        }}
      >
        {heading}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 12,
          fontSize: 32,
          fontWeight: 400,
          color: "#4b5563",
        }}
      >
        {sub}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap,
          marginTop: 56,
          flex: 1,
          overflow: "hidden",
        }}
      >
        {rows.map((s) => (
          <div
            key={s.id}
            style={{
              display: "flex",
              flexShrink: 0,
              background: "white",
              borderRadius: 28,
              overflow: "hidden",
              boxShadow: "0 2px 10px rgba(15, 23, 42, 0.06)",
            }}
          >
            <div
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                gap: compact ? 8 : 12,
                padding: compact ? "18px 28px" : "28px 34px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div
                  style={{
                    display: "flex",
                    fontSize: metaSize,
                    fontWeight: 800,
                    color: "#111827",
                  }}
                >
                  {`${s.start}~${formatMinutes(s.endMin)}`}
                </div>
                <RoomTag room={s.room} lang={lang} size={metaSize - 4} />
                {s.duration !== 40 && (
                  <div
                    style={{
                      display: "flex",
                      fontSize: metaSize - 6,
                      fontWeight: 800,
                      color: "#6d28d9",
                    }}
                  >
                    {d.minutes(s.duration)}
                  </div>
                )}
                {conflicts.has(s.id) && (
                  <div
                    style={{
                      display: "flex",
                      marginLeft: "auto",
                      fontSize: metaSize - 6,
                      fontWeight: 400,
                      color: "#c2410c",
                    }}
                  >
                    {d.conflict}
                  </div>
                )}
              </div>
              {/* 제목은 자르지 않고 줄바꿈 */}
              <div
                style={{
                  display: "flex",
                  fontSize: titleSize,
                  fontWeight: 800,
                  lineHeight: compact ? 1.3 : 1.35,
                  color: "#1f2937",
                  wordBreak: "keep-all",
                }}
              >
                {s.title}
              </div>
            </div>
          </div>
        ))}
        {more && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 800,
              color: "#6b7280",
            }}
          >
            {more}
          </div>
        )}
      </div>
    </div>
  );
}

function RoomTag({
  room,
  lang,
  size,
}: {
  room: string;
  lang: Lang;
  size: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        fontSize: size,
        fontWeight: 800,
        color: "white",
        background: roomColor(room),
        borderRadius: size * 0.4,
        padding: `${size * 0.1}px ${size * 0.5}px`,
      }}
    >
      {roomLabel(room, lang)}
    </div>
  );
}
