import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const DOTS = ["#4285f4", "#ea4335", "#f9ab00", "#34a853"];

/** iOS 홈 화면 아이콘 (icon.svg와 같은 디자인, 투명 배경 없이 흰 바탕) */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexWrap: "wrap",
        alignContent: "center",
        justifyContent: "center",
        gap: 16,
        padding: 34,
        background: "#ffffff",
      }}
    >
      {DOTS.map((c) => (
        <div
          key={c}
          style={{ width: 48, height: 48, borderRadius: 24, background: c }}
        />
      ))}
    </div>,
    size,
  );
}
