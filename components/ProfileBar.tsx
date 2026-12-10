"use client";
import { useEffect, useState } from "react";
import { getMe } from "@/lib/api";
import { me as mockMe } from "./mock";
import { safe } from "./safe";

export default function ProfileBar() {
  const [me, setMe] = useState<{ nickname: string; emoji: string; wins: number; losses: number }>(mockMe);
  useEffect(() => {
    safe(getMe, null).then(({ v }) => v && setMe(v));
  }, []);
  return (
    <div className="flex items-center justify-between px-4 py-2 text-sm">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white/10">{me.emoji}</span>
        <span className="font-semibold">{me.nickname}</span>
      </div>
      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70">
        🏆 {me.wins}승 {me.losses}패
      </span>
    </div>
  );
}
