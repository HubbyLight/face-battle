"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", icon: "⚔️", label: "대결" },
  { href: "/ranking", icon: "🏆", label: "랭킹" },
  { href: "/me", icon: "👤", label: "내 기록" },
];

export default function BottomTabs() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 left-1/2 z-40 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-3 border-t border-white/10 bg-[#0b0614]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {tabs.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`flex flex-col items-center gap-0.5 py-2.5 text-xs transition ${
              active ? "text-pink-400" : "text-white/50"
            }`}
          >
            <span className={`text-xl ${active ? "scale-110" : ""}`}>{t.icon}</span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
