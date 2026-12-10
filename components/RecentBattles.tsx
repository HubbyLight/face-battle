"use client";
import { useEffect, useState } from "react";
import { listRecentBattles, type RecentBattle } from "@/lib/api";
import { recentBattles } from "./mock";
import { safe } from "./safe";

function Card({ b }: { b: RecentBattle }) {
  const aWin = b.a.score >= b.b.score;
  const side = (p: RecentBattle["a"], win: boolean, color: string) => (
    <div className={`flex flex-1 flex-col items-center py-2 ${color}`}>
      <span className="text-2xl leading-none">{p.emoji}</span>
      <span className="max-w-16 truncate text-[11px] font-bold text-cream">{p.name}</span>
      <span className={`num text-xl leading-none ${win ? "text-yolk" : "text-cream/70"}`}>{p.score}</span>
    </div>
  );
  return (
    <div className="box relative flex w-44 shrink-0 overflow-hidden">
      {side(b.a, aWin, "bg-hong")}
      {side(b.b, !aWin, "bg-chung")}
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-8deg] border-2 border-ink bg-yolk px-1 font-display text-xs">
        VS
      </span>
    </div>
  );
}

export default function RecentBattles() {
  const [items, setItems] = useState<RecentBattle[] | null>(null);
  useEffect(() => {
    // 실제 0개면 섹션 숨김, API 실패면 가짜 데이터
    safe(() => listRecentBattles(10), null).then(({ v }) => setItems(v ?? recentBattles));
  }, []);
  if (!items || items.length === 0) return null;
  const list = items.length < 4 ? [...items, ...items, ...items, ...items] : [...items, ...items];
  return (
    <section className="mt-7">
      <div className="mb-2 flex items-center gap-2 px-4">
        <span className="font-display text-xl">RECENT FIGHTS</span>
        <span className="ko">최근 대결</span>
      </div>
      <div className="overflow-hidden py-1">
        <div className="animate-marquee flex w-max gap-3 px-2">
          {list.map((b, i) => (
            <Card key={i} b={b} />
          ))}
        </div>
      </div>
    </section>
  );
}
