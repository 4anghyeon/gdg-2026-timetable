import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { VercelAnalytics } from "@/components/vercel-analytics";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const APP_NAME = "DevFest Incheon 2026 내 시간표";
const DESCRIPTION =
  "DevFest Incheon 2026에서 보고 싶은 세션을 골라두고 호수와 시간을 바로 확인합니다. GDG 공식 사이트가 아닙니다.";

export const metadata: Metadata = {
  title: APP_NAME,
  description: DESCRIPTION,
  applicationName: APP_NAME,
  keywords: ["DevFest", "DevFest Incheon", "GDG Incheon", "시간표", "세션"],
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    locale: "ko_KR",
    alternateLocale: ["en_US"],
  },
  appleWebApp: { title: "DevFest 시간표", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // 비공식 사이트라 검색 노출은 막고, 공유 링크로만 쓰임
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        {children}
        <VercelAnalytics />
      </body>
    </html>
  );
}
