import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { parseLang, t } from "@/lib/i18n";
import { decodeSelection, sanitizeName } from "@/lib/selection";
import {
  findConflicts,
  formatMinutes,
  getSessions,
  roomColor,
  roomLabel,
} from "@/lib/timetable";

const MAX_ROWS = 6;

/** Google Fonts에서 필요한 글자만 담은 Noto Sans KR 서브셋을 받아옵니다. */
async function loadFont(text: string, weight: 400 | 800) {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}&text=${encodeURIComponent(text)}`,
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

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const lang = parseLang(sp.get("lang"));
  const d = t(lang);
  const ids = new Set(decodeSelection(sp.get("s")));
  const name = sanitizeName(sp.get("n"));
  const picked = getSessions(lang).filter((s) => ids.has(s.id));
  const conflicts = findConflicts(picked);
  const rows = picked.slice(0, MAX_ROWS);
  const rest = picked.length - rows.length;

  const heading = picked.length > 0 ? d.sharedBy(name) : d.appName;
  const sub =
    picked.length > 0
      ? `${d.eventInfo} · ${d.sessionsCount(picked.length)}`
      : d.disclaimer;
  const rowTexts = rows.map((s) => ({
    s,
    time: `${s.start}–${formatMinutes(s.endMin)}`,
    room: roomLabel(s.room, lang),
    title: clip(s.title, 34),
  }));
  const more = rest > 0 ? `+${rest}` : "";
  const footer =
    lang === "ko" ? "GDG 공식 사이트가 아닙니다" : "Not an official GDG site";

  const boldText = [
    "DevFest Incheon 2026",
    heading,
    ...rowTexts.flatMap((r) => [r.time, r.room, r.title]),
    more,
  ].join("");
  const regularText = [sub, footer, d.conflict, "⚠"].join("");
  const [bold, regular] = await Promise.all([
    loadFont(boldText, 800),
    loadFont(regularText, 400),
  ]);

  const fonts = [
    ...(bold
      ? [
          {
            name: "Noto Sans KR",
            data: bold,
            weight: 800 as const,
            style: "normal" as const,
          },
        ]
      : []),
    ...(regular
      ? [
          {
            name: "Noto Sans KR",
            data: regular,
            weight: 400 as const,
            style: "normal" as const,
          },
        ]
      : []),
  ];

  return new ImageResponse(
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
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {["#4285f4", "#ea4335", "#f9ab00", "#34a853"].map((c) => (
          <div
            key={c}
            style={{ width: 14, height: 14, borderRadius: 7, background: c }}
          />
        ))}
        <div
          style={{
            marginLeft: 8,
            fontSize: 26,
            fontWeight: 800,
            color: "#1a73e8",
          }}
        >
          DevFest Incheon 2026
        </div>
      </div>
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
        {rowTexts.map(({ s, time, room, title }) => (
          <div
            key={s.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              background: "white",
              borderRadius: 14,
              padding: "10px 18px",
              borderLeft: `8px solid ${roomColor(s.room)}`,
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
              {time}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 20,
                fontWeight: 800,
                color: "white",
                background: roomColor(s.room),
                borderRadius: 8,
                padding: "2px 10px",
              }}
            >
              {room}
            </div>
            <div
              style={{
                display: "flex",
                flex: 1,
                fontSize: 24,
                fontWeight: 800,
                color: "#1f2937",
              }}
            >
              {title}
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
                ⚠ {d.conflict}
              </div>
            )}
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

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          fontSize: 18,
          fontWeight: 400,
          color: "#9ca3af",
        }}
      >
        {footer}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: { "Cache-Control": "public, max-age=86400, immutable" },
    },
  );
}
