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
    // 실패 시 가짜 숫자
    const t = setInterval(() => {
      setN((v) => Math.max(3, v + Math.round(Math.random() * 4 - 2)));
    }, 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-sm font-semibold">
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
      </span>
      지금 <span key={n} className="animate-pop inline-block tabular-nums text-red-300">{n}</span>명 대결 중
    </div>
  );
}
