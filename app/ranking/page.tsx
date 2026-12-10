"use client";
import { useEffect, useState } from "react";
import { getCreatorRecord, getLeaderboard, getMe, type CreatorRecord, type Player } from "@/lib/api";
import { mockCreatorRecord, mockLeaderboard } from "@/components/mock";
import { safe } from "@/components/safe";
import Caption from "@/components/Caption";

export default function RankingPage() {
  const [list, setList] = useState<Player[] | null>(null);
  const [rec, setRec] = useState<CreatorRecord>(mockCreatorRecord);
  const [myId, setMyId] = useState<string | null>(null);

  useEffect(() => {
    safe(() => getLeaderboard(20), null).then(({ v }) => setList(v && v.length ? v : mockLeaderboard));
    safe(getCreatorRecord, mockCreatorRecord).then(({ v }) => setRec(v));
    safe(getMe, null).then(({ v }) => setMyId(v?.id ?? null));
  }, []);

  return (
    <div className="px-4 pt-5">
      <Caption en="RANKING" ko="랭킹" size="text-5xl" />

      {/* 제작자 전적 */}
      <div className="box mt-5 flex items-center gap-3 bg-ink p-3 text-cream">
        <span className="box grid h-14 w-14 shrink-0 place-items-center bg-yolk text-3xl !shadow-none">😎</span>
        <div className="flex-1">
          <p className="font-display text-xl leading-none text-yolk">THE CREATOR</p>
          <p className="text-[11px] font-bold">제작자 전적 · Beat the creator to get here!</p>
        </div>
        <div className="text-right font-display leading-none">
          <span className="num text-3xl text-yolk">{rec.wins}W</span>{" "}
          <span className="num text-3xl text-hong">{rec.losses}L</span>
        </div>
      </div>

      <div className="box mt-5 overflow-hidden bg-cream">
        <div className="grid grid-cols-[2.5rem_1fr_4rem_4rem] border-b-[3px] border-ink bg-yolk px-2 py-1 font-display text-sm">
          <span>#</span>
          <span>PLAYER</span>
          <span className="text-right">W-L</span>
          <span className="text-right">PTS</span>
        </div>
        {!list && <p className="p-4 text-center font-display text-lg">LOADING…</p>}
        {list?.map((p, i) => (
          <div
            key={p.id}
            className={`grid grid-cols-[2.5rem_1fr_4rem_4rem] items-center border-b-2 border-ink px-2 py-2 last:border-b-0 ${
              p.id === myId ? "bg-yolk" : ""
            }`}
          >
            <span className={`num text-2xl ${i === 0 ? "text-hong" : i < 3 ? "text-chung" : ""}`}>{i + 1}</span>
            <span className="flex min-w-0 items-center gap-2">
              <span className="text-xl">{p.emoji}</span>
              <span className="truncate font-bold">{p.nickname}</span>
              {p.id === myId && <span className="ko !text-[10px]">ME</span>}
            </span>
            <span className="num text-right text-lg">
              {p.wins}-{p.losses}
            </span>
            <span className="num text-right text-2xl">{p.rating}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
