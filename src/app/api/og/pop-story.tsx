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
/** Google 4색 */
const G = {
  blue: "#4285f4",
  red: "#ea4335",
  yellow: "#fbbc04",
  green: "#34a853",
};
/** 큰 색 덩어리 (모서리에 일부만 걸쳐 Google 4색을 드러냄) */
const BLOBS = [
  { color: G.red, size: 560, top: -230, left: 640 },
  { color: G.yellow, size: 300, top: 980, left: -190 },
  { color: G.green, size: 680, top: 1560, left: -240 },
];
/** 3dicons 스티커 (assets/stickers, CC0) */
export const STICKER_FILES = [
  "rocket",
  "fire",
  "star",
  "heart",
  "flash",
  "map-pin",
  "chat-bubble",
] as const;
export type StickerName = (typeof STICKER_FILES)[number];

const STICKERS: {
  name: StickerName;
  size: number;
  top: number;
  left: number;
  rotate: number;
}[] = [
  { name: "star", size: 160, top: 120, left: 880, rotate: 14 },
  { name: "heart", size: 110, top: 200, left: 660, rotate: -10 },
  { name: "rocket", size: 210, top: 360, left: 850, rotate: 12 },
  { name: "fire", size: 140, top: 560, left: 890, rotate: -10 },
  { name: "flash", size: 120, top: 1740, left: 90, rotate: -14 },
  { name: "map-pin", size: 150, top: 1710, left: 470, rotate: 6 },
  { name: "chat-bubble", size: 140, top: 1735, left: 850, rotate: 10 },
];

const DISPLAY = "Black Han Sans";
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
  stickers,
}: {
  name: string | null;
  rows: Session[];
  more: number;
  lang: Lang;
  /** 스티커 이름별 이미지 data URI */
  stickers: Partial<Record<StickerName, string>>;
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
          "linear-gradient(165deg, #1a73e8 0%, #4285f4 55%, #7baaf7 100%)",
      }}
    >
      {BLOBS.map((b) => (
        <div
          key={b.color}
          style={{
            position: "absolute",
            top: b.top,
            left: b.left,
            width: b.size,
            height: b.size,
            borderRadius: b.size,
            background: b.color,
          }}
        />
      ))}

      {STICKERS.map((st) =>
        stickers[st.name] ? (
          <div
            key={st.name}
            style={{
              position: "absolute",
              top: st.top,
              left: st.left,
              width: st.size,
              height: st.size,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: st.size,
              background: "#ffffff",
              border: `5px solid ${INK}`,
              boxShadow: `7px 7px 0 ${INK}`,
              transform: `rotate(${st.rotate}deg)`,
            }}
          >
            {/* biome-ignore lint/performance/noImgElement: Satori 이미지 */}
            <img
              src={stickers[st.name]}
              alt=""
              width={Math.round(st.size * 0.82)}
              height={Math.round(st.size * 0.82)}
              style={{ borderRadius: st.size }}
            />
          </div>
        ) : null,
      )}

      {/* 상단 태그 */}
      <div style={{ display: "flex", gap: 14 }}>
        <Tag bg="#ffffff">INCHEON 2026</Tag>
        <Tag bg={G.yellow}>2026.12.12 SAT</Tag>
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
            fontSize: 72,
            fontFamily: DISPLAY,
            color: G.yellow,
            transform: "rotate(-3deg)",
            marginBottom: 48,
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
              fontSize: 40,
              fontFamily: DISPLAY,
              background: G.yellow,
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
          color: G.yellow,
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

/** 기본 주소(세션 선택 없음)의 링크 미리보기 카드 (1200x630), 스타일 A와 같은 디자인 */
export function HomeCard({
  tagline,
  stickers,
}: {
  tagline: string;
  stickers: Partial<Record<StickerName, string>>;
}) {
  const homeBlobs = [
    { color: G.red, size: 400, top: -190, left: 930 },
    { color: G.yellow, size: 220, top: 470, left: -90 },
    { color: G.green, size: 460, top: 420, left: 960 },
  ];
  const homeStickers: {
    name: StickerName;
    size: number;
    top: number;
    left: number;
    rotate: number;
  }[] = [
    { name: "star", size: 130, top: 40, left: 1020, rotate: 14 },
    { name: "rocket", size: 220, top: 150, left: 860, rotate: 12 },
    { name: "heart", size: 100, top: 70, left: 780, rotate: -10 },
    { name: "map-pin", size: 130, top: 420, left: 830, rotate: 6 },
    { name: "chat-bubble", size: 120, top: 440, left: 1010, rotate: 10 },
  ];
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        padding: "56px 64px",
        fontFamily: "Noto Sans KR",
        color: INK,
        background:
          "linear-gradient(165deg, #1a73e8 0%, #4285f4 55%, #7baaf7 100%)",
      }}
    >
      {homeBlobs.map((b) => (
        <div
          key={b.color}
          style={{
            position: "absolute",
            top: b.top,
            left: b.left,
            width: b.size,
            height: b.size,
            borderRadius: b.size,
            background: b.color,
          }}
        />
      ))}
      {homeStickers.map((st) =>
        stickers[st.name] ? (
          <div
            key={st.name}
            style={{
              position: "absolute",
              top: st.top,
              left: st.left,
              width: st.size,
              height: st.size,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: st.size,
              background: "#ffffff",
              border: `5px solid ${INK}`,
              boxShadow: `6px 6px 0 ${INK}`,
              transform: `rotate(${st.rotate}deg)`,
            }}
          >
            {/* biome-ignore lint/performance/noImgElement: Satori 이미지 */}
            <img
              src={stickers[st.name]}
              alt=""
              width={Math.round(st.size * 0.82)}
              height={Math.round(st.size * 0.82)}
              style={{ borderRadius: st.size }}
            />
          </div>
        ) : null,
      )}

      <div style={{ display: "flex", gap: 14 }}>
        <Tag bg="#ffffff">INCHEON 2026</Tag>
        <Tag bg={G.yellow}>2026.12.12 SAT</Tag>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 28,
          color: "#ffffff",
          lineHeight: 0.95,
        }}
      >
        <Headline size={128}>DEVFEST</Headline>
        <Headline size={128}>PICKS</Headline>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 30,
          maxWidth: 660,
          fontSize: 30,
          fontWeight: 800,
          lineHeight: 1.4,
          color: "#ffffff",
          wordBreak: "keep-all",
        }}
      >
        {tagline}
      </div>
    </div>
  );
}

function Headline({
  children,
  size = 150,
}: {
  children: string;
  size?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        fontSize: size,
        fontFamily: DISPLAY,
        letterSpacing: -2,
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
