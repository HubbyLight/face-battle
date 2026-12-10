import type { Metadata, Viewport } from "next";
import "./globals.css";
import BottomTabs from "@/components/BottomTabs";
import SiteQR from "@/components/SiteQR";

export const metadata: Metadata = {
  title: "Face Battle — 표정 따라하기 대결",
  description: "제시된 표정을 1:1로 따라 하고 AI가 판정합니다",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0614",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-dvh bg-[#05030a] text-white">
        <aside className="fixed left-[calc(50%+250px)] top-1/2 hidden -translate-y-1/2 xl:block">
          <SiteQR size={160} />
        </aside>
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-gradient-to-b from-[#1a0b2e] via-[#0f0820] to-[#0b0614] shadow-[0_0_60px_rgba(168,85,247,0.15)]">
          <main className="flex-1 pb-20">{children}</main>
          <BottomTabs />
        </div>
      </body>
    </html>
  );
}
