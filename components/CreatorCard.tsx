"use client";
import { useEffect, useState } from "react";
import { getCreatorRecord, listCreatorSlayers, type CreatorRecord, type CreatorSlayer } from "@/lib/api";
import { safe } from "./safe";
import { mockCreatorRecord } from "./mock";

export default function CreatorCard() {
  const [rec, setRec] = useState<CreatorRecord | null>(null);
  const [slayers, setSlayers] = useState<CreatorSlayer[] | null>(null);

  useEffect(() => {
    safe(getCreatorRecord, mockCreatorRecord).then((r) => setRec(r.v));
    safe(() => listCreatorSlayers(5), [] as CreatorSlayer[]).then((r) => setSlayers(r.v));
  }, []);

  return (
    <section className="mx-4 mt-6">
      <div className="box animate-pop-in bg-ink px-4 py-3 text-cream">
        <div className="flex items-center justify-between">
          <span className="whitespace-nowrap font-display text-[22px] leading-none">
            😎 CREATOR{" "}
            <span className="num text-yolk">{rec ? rec.wins : "-"}W</span>{" "}
            <span className="num text-hong">{rec ? rec.losses : "-"}L</span>
          </span>
          <span className="ko whitespace-nowrap">제작자 전적</span>
        </div>
        <p className="mt-1 font-sans text-sm font-black">Can you beat the creator?</p>
      </div>

      <div className="box mt-3 bg-cream px-4 py-3">
        <div className="flex items-center justify-between">
          <span className="whitespace-nowrap font-display text-lg leading-none">⚔️ CREATOR SLAYERS</span>
          <span className="ko whitespace-nowrap">제작자 격파</span>
        </div>
        {slayers && slayers.length === 0 && (
          <p className="mt-2 font-sans text-sm font-black text-hong">Be the first to beat the creator!</p>
        )}
        {slayers && slayers.length > 0 && (
          <ul className="mt-2 flex flex-col gap-1.5">
            {slayers.map((s) => (
              <li key={s.battleId} className="flex items-center justify-between border-b-2 border-dashed border-ink/30 pb-1 font-sans text-sm font-bold">
                <span>{s.emoji} {s.nickname}</span>
                <span className="num font-display text-base">{s.score} PTS</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
