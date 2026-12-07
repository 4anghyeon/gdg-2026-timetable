import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const BAND = ["#4285f4", "#ea4335", "#fbbc04", "#34a853"];

/** iOS 홈 화면 아이콘 (icon.svg와 같은 달력과 체크 디자인, 투명 배경 없이 흰 바탕) */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#ffffff",
      }}
    >
      <div style={{ display: "flex", height: 44 }}>
        {BAND.map((c) => (
          <div key={c} style={{ display: "flex", flex: 1, background: c }} />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="96" height="96" viewBox="0 0 64 64" aria-hidden="true">
          <path
            d="M12 33l13 13 27-28"
            fill="none"
            stroke="#1a73e8"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>,
    size,
  );
}
