import type { MetadataRoute } from "next";

/** 홈 화면에 추가했을 때 쓰이는 앱 정보 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DevFest Incheon 2026 내 시간표",
    short_name: "DevFest 시간표",
    description:
      "DevFest Incheon 2026에서 보고 싶은 세션을 골라두고 호수와 시간을 바로 확인합니다. GDG 공식 사이트가 아닙니다.",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
