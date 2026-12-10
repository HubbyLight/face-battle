"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getMe, type Player } from "@/lib/api";
import { safe } from "@/components/safe";
import Caption from "@/components/Caption";
import { loadHistory, type HistoryItem } from "@/components/history";
import { FaceSvg, getFace } from "@/components/faces";

export default function MePage() {
  const [me, setMe] = useState<Player | null | undefined>(undefined);
  const [hist, setHist] = useState<HistoryItem[]>([]);

  useEffect(() => {
    safe(getMe, null).then(({ v }) => setMe(v));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHist(loadHistory());
  }, []);

  if (me === undefined) return <p className="p-10 text-center font-display text-2xl">LOADING…</p>;

  if (!me && hist.length === 0)
    return (
      <div className="flex min-h-[75dvh] flex-col items-center justify-center gap-5 px-6 text-center">
        <Caption en="NO RECORD YET" ko="아직 기록이 없어요" size="text-5xl" />
        <p className="font-bold">Your stats show up after your first fight.</p>
        <Link href="/match" className="btn bg-yolk px-6 py-3 text-3xl leading-none">
          PLAY YOUR FIRST BATTLE
          <span className="mt-1 block font-sans text-xs font-bold">첫 대결 하러 가기</span>
        </Link>
      </div>
    );

  return (
    <div className="px-4 pt-5">
      <Caption en="MY RECORD" ko="내 기록" size="text-5xl" />

      <div className="box mt-5 bg-cream p-4">
        <div className="flex items-center gap-3">
          <span className="box grid h-16 w-16 place-items-center bg-yolk text-4xl">{me?.emoji ?? "🙂"}</span>
          <div className="min-w-0">
            <p className="truncate font-display text-3xl leading-none">{me?.nickname ?? "Guest"}</p>
            <span className="ko mt-1 !text-[10px]">닉네임</span>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            ["PTS", "점수", me?.rating ?? 1000, "bg-yolk"],
            ["WINS", "승", me?.wins ?? 0, "bg-hong text-cream"],
            ["LOSSES", "패", me?.losses ?? 0, "bg-chung text-cream"],
          ].map(([en, ko, v, c]) => (
            <div key={en as string} className={`box py-2 !shadow-[3px_3px_0_#111] ${c}`}>
              <span className="num block text-3xl leading-none">{v}</span>
              <span className="font-display text-xs">{en}</span> <span className="text-[10px] font-bold">{ko}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-2 mt-6 flex items-center gap-2">
        <span className="font-display text-xl">RECENT FIGHTS</span>
        <span className="ko">최근 대결</span>
      </div>
      {hist.length === 0 ? (
        <div className="box bg-cream p-4 text-center">
          <p className="font-bold">No fights on this device yet.</p>
          <Link href="/match" className="btn mt-3 inline-block bg-yolk px-5 py-2 text-2xl">
            BATTLE
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2 pb-4">
          {hist.map((h) => (
            <div key={h.id} className="box flex items-center gap-3 bg-cream px-3 py-2 !shadow-[3px_3px_0_#111]">
              <FaceSvg id={h.faceId} className="h-10 w-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-display leading-none">{getFace(h.faceId).name}</p>
                <p className="truncate text-xs font-bold">{h.solo ? "Solo practice · 혼자하기" : `vs ${h.oppName}`}</p>
              </div>
              <span className="num text-xl">
                {h.my}
                {!h.solo && <span className="text-ink/50"> : {h.opp}</span>}
              </span>
              {!h.solo && (
                <span className={`border-2 border-ink px-1.5 font-display text-sm text-cream ${h.win ? "bg-hong" : "bg-chung"}`}>
                  {h.win ? "WIN" : "LOSE"}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
