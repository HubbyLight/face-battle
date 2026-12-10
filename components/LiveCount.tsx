"use client";
import { useEffect, useState } from "react";
import { liveCountBase } from "./mock";
import { subscribeLiveCount } from "@/lib/api";
import { safeSub } from "./safe";

export default function LiveCount() {
  const [n, setN] = useState(liveCountBase);
  useEffect(() => {
    const unsub = safeSub(() => subscribeLiveCount((c) => setN(Math.max(1, c))));
    if (unsub) return unsub;
    const t = setInterval(() => setN((v) => Math.max(3, v + Math.round(Math.random() * 4 - 2))), 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex items-center justify-center gap-2">
      <span className="box flex items-center gap-1.5 bg-hong px-2 py-0.5 font-display text-sm text-cream !shadow-[2px_2px_0_#111]">
        <span className="animate-blink h-2 w-2 rounded-full bg-cream" /> LIVE
      </span>
      <span className="font-display text-lg">
        <span key={n} className="num animate-pop inline-block text-hong">{n}</span> FIGHTING NOW
      </span>
      <span className="ko !text-[10px]">지금 {n}명 대결 중</span>
    </div>
  );
}
