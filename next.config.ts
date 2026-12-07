import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 공유 이미지 라우트가 읽는 스티커 파일을 배포 번들에 포함
  outputFileTracingIncludes: {
    "/api/og": ["./assets/stickers/**/*"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
