"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", en: "BATTLE", ko: "대결" },
  { href: "/ranking", en: "RANK", ko: "랭킹" },
  { href: "/me", en: "ME", ko: "내 기록" },
];

export default function BottomTabs() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 left-1/2 z-40 grid w-full max-w-[430px] -translate-x-1/2 grid-cols-3 border-t-[3px] border-ink bg-cream pb-[env(safe-area-inset-bottom)]">
      {tabs.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`flex flex-col items-center py-2 ${active ? "bg-yolk" : ""} border-r-[3px] border-ink last:border-r-0`}
          >
            <span className="font-display text-lg leading-none">{t.en}</span>
            <span className="text-[10px] font-bold">{t.ko}</span>
          </Link>
        );
      })}
    </nav>
  );
}
