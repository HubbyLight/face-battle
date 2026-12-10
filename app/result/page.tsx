"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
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
    return () => clearTimeout(t);
  }, []);

  const share = async () => {
    const url = window.location.origin;
    const text = `Face Battle "${face.name}" 따라하기 ${j.me.total}점! 너도 도전해봐`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Face Battle", text, url });
        return;
      }
    } catch {
      return; // 사용자가 취소
    }
    await navigator.clipboard?.writeText(`${text} ${url}`);
    setToast("링크를 복사했어요 📋");
    setTimeout(() => setToast(""), 1800);
  };

  return (
    <div className="px-4 pt-4">
      <div className="animate-pop rounded-3xl border border-white/10 bg-gradient-to-br from-purple-700/40 to-pink-600/30 p-5">
        <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-pink-300">
          <FaceSvg id={face.id} className="h-6 w-6" /> {face.name} · 판정 결과
        </p>
        <h1 className="mt-1 text-center text-3xl font-black">
          {solo ? "🎯 내 점수" : iWin ? "🏆 승리!" : `😭 ${battle.oppName} 승`}
        </h1>

        <div className={`mt-4 grid gap-3 ${solo ? "grid-cols-1 justify-items-center" : "grid-cols-2"}`}>
          {[
            { name: battle.real?.[battle.mySide].nickname || me.nickname, src: battle.myPhoto, fb: battle.real?.[battle.mySide].emoji || me.emoji, total: j.me.total, win: iWin },
            ...(solo ? [] : [{ name: battle.oppName, src: battle.oppPhoto ?? creator.photoUrl, fb: battle.oppEmoji, total: j.opp.total, win: !iWin }]),
          ].map((p) => (
            <div key={p.name} className="flex w-full max-w-44 flex-col items-center gap-1">
              <div className={`relative aspect-[3/4] w-full overflow-hidden rounded-2xl ring-4 ${p.win ? "ring-yellow-400" : "ring-white/10"}`}>
                <Photo src={p.src} fallback={p.fb} />
                {p.win && !solo && <span className="absolute left-2 top-2 text-2xl">👑</span>}
              </div>
              <span className="text-sm font-semibold">{p.name}</span>
              <span className={`text-4xl font-black tabular-nums ${p.win ? "text-yellow-300" : "text-white/60"}`}>{p.total}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-2.5">
          {Object.entries(j.me.parts).map(([k, v]) => {
            const o = j.opp.parts[k as keyof typeof j.opp.parts];
            return (
              <div key={k} className="grid grid-cols-[3.5rem_1fr_2rem] items-center gap-2 text-sm">
                <span className="text-white/70">{k}</span>
                <div className="space-y-1">
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-pink-500 to-yellow-400 transition-[width] duration-1000" style={{ width: grow ? `${v}%` : 0 }} />
                  </div>
                  {!solo && (
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-purple-400/70 transition-[width] delay-200 duration-1000" style={{ width: grow ? `${o}%` : 0 }} />
                    </div>
                  )}
                </div>
                <span className="text-right font-bold tabular-nums">{v}</span>
              </div>
            );
          })}
          {!solo && (
            <p className="text-right text-[11px] text-white/40">
              <span className="text-pink-400">■</span> 나 <span className="ml-2 text-purple-400">■</span> {battle.oppName}
            </p>
          )}
        </div>

        {j.outcome && !solo && (
          <p className="mt-4 text-center text-sm text-white/70">
            관중 투표 {j.outcome.votes[battle.mySide]} : {j.outcome.votes[battle.mySide === "a" ? "b" : "a"]} · {j.outcome.verdict}
            {j.outcome.delta ? ` · 점수 ${iWin ? "+" : "-"}${j.outcome.delta}` : ""}
          </p>
        )}

        <p className="mt-4 rounded-xl bg-black/30 p-3 text-center text-sm">🤖 &ldquo;{j.comment}&rdquo;</p>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <button onClick={share} className="rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 py-4 text-lg font-black active:scale-95">
          📤 결과 공유하기
        </button>
        <div className="flex gap-3">
          <Link href={solo ? "/shoot?mode=solo" : "/match"} className="flex-1 rounded-xl border border-white/15 bg-white/5 py-3 text-center font-semibold active:scale-95">
            🔁 재대결
          </Link>
          <Link href="/" className="flex-1 rounded-xl border border-white/15 bg-white/5 py-3 text-center font-semibold active:scale-95">
            🏠 홈으로
          </Link>
        </div>
      </div>

      {toast && (
        <div className="animate-pop fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-bold text-black">{toast}</div>
      )}
    </div>
  );
}

const PARTS = [
  ["brows", "눈썹"],
  ["eyes", "눈"],
  ["mouth", "입꼬리"],
  ["head", "고개"],
  ["vibe", "분위기"],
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
