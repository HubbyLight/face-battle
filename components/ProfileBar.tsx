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
    <div className="flex items-center justify-between border-b-[3px] border-ink bg-ink px-3 py-1.5 text-sm text-cream">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-sm bg-cream text-sm">{me.emoji}</span>
        <span className="font-bold">{me.nickname}</span>
      </div>
      <span className="num text-base">
        <span className="text-yolk">{me.wins}W</span> <span className="text-hong">{me.losses}L</span>
      </span>
    </div>
  );
}
