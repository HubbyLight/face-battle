"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import CountUp from "@/components/CountUp";
import { saveHistory } from "@/components/history";
import VsSticker from "@/components/VsSticker";
import Photo from "@/components/Photo";
import { creator, me, mockJudge } from "@/components/mock";
import { FaceSvg, getFace } from "@/components/faces";
import { battle } from "@/components/store";
import type { JudgeResponse, PartScores, Side } from "@/lib/api";

export default function ResultPage() {
  const [grow, setGrow] = useState(false);
  const [toast, setToast] = useState("");
  const solo = battle.mode === "solo";
  const j = toView(battle.judge, battle.mySide);
  const face = getFace(battle.faceId);
  const iWin = solo || (j.winnerIsMe ?? j.me.total >= j.opp.total);

  useEffect(() => {
    const t = setTimeout(() => setGrow(true), 150);
    if (battle.myPhoto) {
      saveHistory({
        id: battle.real?.id ?? `local-${battle.myPhoto.length}-${j.me.total}`,
        at: Date.now(),
        faceId: battle.faceId,
        solo,
        my: j.me.total,
        oppName: battle.oppName,
        opp: j.opp.total,
        win: iWin,
      });
    }
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const share = async () => {
    const url = window.location.origin;
    const text = `I scored ${j.me.total} copying "${face.name}" on Face Battle! Can you beat me?`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Face Battle", text, url });
        return;
      }
    } catch {
      return; // 사용자가 취소
    }
    await navigator.clipboard?.writeText(`${text} ${url}`);
    setToast("LINK COPIED!");
    setTimeout(() => setToast(""), 1800);
  };

  const players = [
    { key: "me", name: battle.real?.[battle.mySide].nickname || me.nickname, src: battle.myPhoto, fb: battle.real?.[battle.mySide].emoji || me.emoji, total: j.me.total, win: iWin, bg: "bg-hong", corner: "RED" },
    ...(solo
      ? []
      : [{ key: "opp", name: battle.oppName, src: battle.oppPhoto ?? creator.photoUrl, fb: battle.oppEmoji, total: j.opp.total, win: !iWin, bg: "bg-chung", corner: "BLUE" }]),
  ];

  return (
    <div className="px-4 pt-4">
      <div className="flex flex-col items-center">
        <span className="flex items-center gap-1.5 font-display text-sm">
          <FaceSvg id={face.id} className="h-7 w-7" /> {face.name} · OFFICIAL RESULT
        </span>
        <span className={`caption animate-pop-in mt-1 text-5xl ${solo ? "text-ink" : iWin ? "text-hong" : "text-chung"}`}>
          {solo ? "YOUR SCORE" : iWin ? "YOU WIN!" : "YOU LOSE…"}
        </span>
        <span className="ko mt-1">{solo ? "내 점수" : iWin ? "승리!" : `${battle.oppName} 승`}</span>
      </div>

      <div className={`relative mt-4 grid gap-3 ${solo ? "mx-auto w-1/2 grid-cols-1" : "grid-cols-2"}`}>
        {players.map((p, idx) => (
          <div key={p.key} className={`box relative overflow-hidden ${p.bg}`}>
            <span className="block border-b-[3px] border-ink py-0.5 text-center font-display text-xs text-cream">{p.corner} CORNER</span>
            <div className="relative aspect-[3/4] w-full">
              <Photo src={p.src} fallback={p.fb} />
              {p.win && !solo && (
                <span className="pointer-events-none absolute inset-0 grid place-items-center">
                  <span
                    className="animate-stamp rounded-md border-4 border-hong bg-cream/80 px-2 font-display text-4xl text-hong"
                    style={{ animationDelay: "1.1s" }}
                  >
                    WINNER
                  </span>
                </span>
              )}
            </div>
            <div className="border-t-[3px] border-ink bg-cream py-1 text-center">
              <span className="block truncate px-1 text-xs font-bold">{p.name}</span>
              <CountUp to={p.total} delay={idx * 150} className={`block text-5xl leading-none ${p.win ? "text-hong" : "text-ink/50"}`} />
            </div>
          </div>
        ))}
        {!solo && <VsSticker className="pointer-events-none absolute bottom-9 left-1/2 h-14 w-14 -translate-x-1/2 text-2xl" />}
      </div>

      <div className="box mt-4 space-y-2.5 bg-cream p-3">
        <div className="flex items-center justify-between">
          <span className="font-display text-lg">SCORE BREAKDOWN</span>
          <span className="ko !text-[10px]">부위별 점수</span>
        </div>
        {PARTS.map(([, label, en]) => {
          const v = j.me.parts[label];
          const o = j.opp.parts[label];
          return (
            <div key={label} className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2">
              <span className="leading-none">
                <span className="block font-display text-sm">{en}</span>
                <span className="text-[10px] font-bold">{label}</span>
              </span>
              <div className="space-y-1">
                <div className="h-3 border-2 border-ink bg-cream">
                  <div className="h-full bg-hong transition-[width] duration-1000" style={{ width: grow ? `${v}%` : 0 }} />
                </div>
                {!solo && (
                  <div className="h-3 border-2 border-ink bg-cream">
                    <div className="h-full bg-chung transition-[width] delay-200 duration-1000" style={{ width: grow ? `${o}%` : 0 }} />
                  </div>
                )}
              </div>
              <CountUp to={v} className="text-right text-lg" />
            </div>
          );
        })}
        {!solo && (
          <p className="text-right text-[11px] font-bold">
            <span className="text-hong">■</span> RED (YOU) <span className="ml-2 text-chung">■</span> BLUE
          </p>
        )}
      </div>

      {j.outcome && !solo && (
        <p className="mt-3 text-center font-display text-lg">
          CROWD {j.outcome.votes[battle.mySide]} : {j.outcome.votes[battle.mySide === "a" ? "b" : "a"]} · {j.outcome.verdict}
          {j.outcome.delta ? ` · ${iWin ? "+" : "-"}${j.outcome.delta} PTS` : ""}
        </p>
      )}

      <div className="box mt-3 bg-ink p-3 text-center">
        <span className="font-display text-xs text-yolk">CASTER&apos;S CALL</span>
        <p className="mt-1 font-bold text-cream">&ldquo;{j.comment}&rdquo;</p>
      </div>

      <div className="mt-5 flex flex-col gap-3 pb-4">
        <button onClick={share} className="btn bg-yolk py-3 text-3xl leading-none">
          SHARE
          <span className="block font-sans text-xs font-bold">결과 공유하기</span>
        </button>
        <div className="flex gap-3">
          <Link href={solo ? "/shoot?mode=solo" : "/match"} className="btn flex-1 bg-hong py-2.5 text-center text-xl leading-none text-cream">
            REMATCH
            <span className="block font-sans text-[10px] font-bold">재대결</span>
          </Link>
          <Link href="/" className="btn flex-1 bg-cream py-2.5 text-center text-xl leading-none">
            HOME
            <span className="block font-sans text-[10px] font-bold">홈으로</span>
          </Link>
        </div>
      </div>

      {toast && (
        <div className="box animate-pop fixed bottom-24 left-1/2 z-50 -translate-x-1/2 bg-yolk px-4 py-2 font-display">{toast}</div>
      )}
    </div>
  );
}

const PARTS = [
  ["brows", "눈썹", "BROWS"],
  ["eyes", "눈", "EYES"],
  ["mouth", "입꼬리", "MOUTH"],
  ["head", "고개", "HEAD"],
  ["vibe", "분위기", "VIBE"],
] as const;

/** JudgeResponse → 화면용. 없으면 가짜 판정 */
function toView(r: JudgeResponse | null, mySide: Side) {
  if (!r) return { ...mockJudge, winnerIsMe: null as boolean | null, outcome: null };
  const opp: Side = mySide === "a" ? "b" : "a";
  const conv = (p: PartScores | null) => ({
    total: p?.total ?? 0,
    parts: Object.fromEntries(PARTS.map(([k, label]) => [label, p?.[k] ?? 0])) as typeof mockJudge.me.parts,
  });
  const winner = r.outcome?.winner ?? r.result.aiWinner;
  return {
    me: conv(r.result.scores[mySide]),
    opp: conv(r.result.scores[opp]),
    comment: r.result.comment,
    winnerIsMe: winner === mySide,
    outcome: r.outcome,
  };
}
