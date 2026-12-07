import {
  formatMinutes,
  type Lang,
  roomColor,
  roomLabel,
  type Session,
} from "@/lib/timetable";

/** MZ 스타일 스토리에 넣는 최대 세션 수 (나머지는 +N MORE) */
export const POP_MAX_ROWS = 3;

const INK = "#111111";
const STICKERS = [
  { color: "#4285f4", size: 120, top: 150, left: 840 },
  { color: "#34a853", size: 70, top: 300, left: 960 },
  { color: "#f9ab00", size: 90, top: 1730, left: 110 },
  { color: "#ea4335", size: 56, top: 1760, left: 900 },
];
const TILTS = [-2.5, 2, -1.5];

/** 이미지에 쓰이는 장식 문구 (폰트 서브셋에 포함) */
export function popTexts(name: string | null, more: number) {
  return [
    name ? `${name}'s` : "my",
    "DEVFEST",
    "PICKS",
    "INCHEON 2026",
    "2026.12.12 SAT",
    "SEE YOU AT SONGDO CONVENSIA",
    more > 0 ? `+${more} MORE` : "",
  ];
}

/**
 * MZ 스타일 인스타그램 스토리 (1080x1920)
 * 굵은 타이포그래피, 기울어진 스티커 카드, 강한 그라데이션.
 * 상단과 하단 약 250px은 스토리 UI에 가려지므로 핵심 내용은 그 안쪽에 둠
 */
export function PopStory({
  name,
  rows,
  more,
  lang,
}: {
  name: string | null;
  rows: Session[];
  more: number;
  lang: Lang;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        padding: "230px 72px 250px",
        fontFamily: "Noto Sans KR",
        color: INK,
        background:
          "linear-gradient(160deg, #3b2bff 0%, #a52bff 48%, #ff4fa3 100%)",
      }}
    >
      {STICKERS.map((s) => (
        <div
          key={s.color}
          style={{
            position: "absolute",
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            borderRadius: s.size,
            background: s.color,
            border: `5px solid ${INK}`,
          }}
        />
      ))}

      {/* 상단 태그 */}
      <div style={{ display: "flex", gap: 14 }}>
        <Tag bg="#ffffff">INCHEON 2026</Tag>
        <Tag bg="#d7ff3a">2026.12.12 SAT</Tag>
      </div>

      {/* 헤드라인 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 30,
          color: "#ffffff",
          lineHeight: 0.92,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 64,
            fontWeight: 800,
            color: "#d7ff3a",
            transform: "rotate(-3deg)",
            marginBottom: 14,
          }}
        >
          {name ? `${name}'s` : "my"}
        </div>
        <Headline>DEVFEST</Headline>
        <Headline>PICKS</Headline>
      </div>

      {/* 세션 스티커 카드 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "relative",
          gap: 30,
          marginTop: 48,
        }}
      >
        {rows.map((s, i) => (
          <div
            key={s.id}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              padding: "22px 30px",
              borderRadius: 34,
              background: "#ffffff",
              border: `5px solid ${INK}`,
              boxShadow: `10px 10px 0 ${INK}`,
              transform: `rotate(${TILTS[i % TILTS.length]}deg)`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div style={{ display: "flex", fontSize: 54, fontWeight: 900 }}>
                {s.start}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 30,
                  fontWeight: 800,
                  color: "#ffffff",
                  background: roomColor(s.room),
                  border: `4px solid ${INK}`,
                  borderRadius: 999,
                  padding: "4px 18px",
                }}
              >
                {roomLabel(s.room, lang)}
              </div>
              <div
                style={{
                  display: "flex",
                  marginLeft: "auto",
                  fontSize: 26,
                  fontWeight: 800,
                  color: "#6b7280",
                }}
              >
                {`~${formatMinutes(s.endMin)}`}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 34,
                fontWeight: 800,
                lineHeight: 1.28,
                wordBreak: "keep-all",
              }}
            >
              {s.title}
            </div>
          </div>
        ))}
        {more > 0 && (
          <div
            style={{
              position: "absolute",
              right: -18,
              bottom: -46,
              display: "flex",
              fontSize: 38,
              fontWeight: 900,
              background: "#d7ff3a",
              border: `5px solid ${INK}`,
              borderRadius: 999,
              padding: "6px 28px",
              boxShadow: `8px 8px 0 ${INK}`,
              transform: "rotate(5deg)",
            }}
          >
            {`+${more} MORE`}
          </div>
        )}
      </div>

      {/* 하단 띠 */}
      <div
        style={{
          display: "flex",
          marginTop: "auto",
          marginLeft: -112,
          marginRight: -112,
          justifyContent: "center",
          padding: "18px 0",
          background: INK,
          color: "#d7ff3a",
          fontSize: 34,
          fontWeight: 900,
          letterSpacing: 4,
          transform: "rotate(-3deg)",
        }}
      >
        SEE YOU AT SONGDO CONVENSIA
      </div>
    </div>
  );
}

function Headline({ children }: { children: string }) {
  return (
    <div
      style={{
        display: "flex",
        fontSize: 156,
        fontWeight: 900,
        letterSpacing: -5,
        textShadow: `8px 8px 0 ${INK}`,
      }}
    >
      {children}
    </div>
  );
}

function Tag({ bg, children }: { bg: string; children: string }) {
  return (
    <div
      style={{
        display: "flex",
        fontSize: 28,
        fontWeight: 900,
        background: bg,
        border: `4px solid ${INK}`,
        borderRadius: 999,
        padding: "6px 22px",
      }}
    >
      {children}
    </div>
  );
}
