import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import BottomTabs from "@/components/BottomTabs";
import SiteQR from "@/components/SiteQR";

const bhs = Black_Han_Sans({ weight: "400", subsets: ["latin"], variable: "--font-bhs", display: "swap" });
const noto = Noto_Sans_KR({ weight: ["400", "700", "900"], subsets: ["latin"], variable: "--font-noto", display: "swap" });

export const metadata: Metadata = {
  title: "Face Battle — Copy the face, beat the creator",
  description: "1v1 facial expression battle. Copy the face, the crowd votes, AI judges.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF6E5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bhs.variable} ${noto.variable} h-full antialiased`}>
      <body className="min-h-dvh bg-ink">
        <aside className="fixed left-[calc(50%+250px)] top-1/2 hidden -translate-y-1/2 xl:block">
          <SiteQR size={160} dark />
        </aside>
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-cream text-ink">
          <main className="flex-1 pb-20">{children}</main>
          <BottomTabs />
        </div>
      </body>
    </html>
  );
}
