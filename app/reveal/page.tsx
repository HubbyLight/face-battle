"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Photo from "@/components/Photo";
import { creator, me } from "@/components/mock";
import FaceHeader from "@/components/FaceHeader";
import { battle, setBattle } from "@/components/store";

const VOTE_MS = 5000;
const REACTIONS = ["🔥", "😂", "😱", "👏"];
type Fly = { id: number; e: string; x: number; dx: number; rot: number };

export default function RevealPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<"blur" | "reveal" | "vote">("blur");
  const [voted, setVoted] = useState<"me" | "opp" | null>(null);
  const [flies, setFlies] = useState<Fly[]>([]);
  const idRef = useRef(0);

  const react = (e: string, x = 15 + Math.random() * 70) => {
    const id = ++idRef.current;
    setFlies((f) => [...f, { id, e, x, dx: Math.random() * 80 - 40, rot: Math.random() * 60 - 30 }]);
    setTimeout(() => setFlies((f) => f.filter((v) => v.id !== id)), 1900);
  };

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("reveal"), 400);
    const t2 = setTimeout(() => setPhase("vote"), 1400);
    const t3 = setTimeout(() => router.push("/judging"), 1400 + VOTE_MS);
    // 다른 관객 반응 (가짜)
    const t4 = setInterval(() => react(REACTIONS[Math.floor(Math.random() * 4)]), 650);
    return () => {
      [t1, t2, t3].forEach(clearTimeout);
      clearInterval(t4);
    };
  }, [router]);

  const vote = (v: "me" | "opp") => {
    if (voted) return;
    setVoted(v);
    setBattle({ vote: v });
    react("👍");
  };

  const sides = [
    { key: "me" as const, name: me.nickname, src: battle.myPhoto, fb: me.emoji },
    { key: "opp" as const, name: battle.oppName, src: battle.oppPhoto ?? creator.photoUrl, fb: creator.emoji },
  ];

  return (
    <div className="relative flex min-h-[85dvh] flex-col px-4 pt-4">
      <div className="flex flex-col items-center text-center">
        <FaceHeader id={battle.faceId} label="기준 표정" />
        <h1 className="mt-2 text-2xl font-black">누가 더 닮았나요?</h1>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {sides.map((s) => (
          <button
            key={s.key}
            onClick={() => vote(s.key)}
            disabled={phase !== "vote" || !!voted}
            className={`relative aspect-[3/4] overflow-hidden rounded-2xl ring-4 transition ${
              voted === s.key ? "scale-[1.03] ring-yellow-400" : "ring-white/10"
            }`}
          >
            <Photo
              src={s.src}
              fallback={s.fb}
              className={`transition-[filter] duration-1000 ${phase === "blur" ? "blur-xl" : "blur-0"}`}
            />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-sm font-bold">
              {s.name}
            </span>
            {voted === s.key && <span className="animate-pop absolute right-2 top-2 text-3xl">👍</span>}
          </button>
        ))}
      </div>

      {/* 시간바 */}
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        {phase === "vote" && (
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 to-yellow-400"
            style={{ animation: `shrink ${VOTE_MS}ms linear forwards` }}
          />
        )}
      </div>
      <p className="mt-2 text-center text-sm text-white/60">
        {phase !== "vote" ? "공개합니다…" : voted ? "투표 완료! 판정을 기다려요" : "더 닮은 쪽을 눌러 투표하세요"}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {sides.map((s) => (
          <button
            key={s.key}
            onClick={() => vote(s.key)}
            disabled={phase !== "vote" || !!voted}
            className={`rounded-xl py-3 font-black transition active:scale-95 disabled:opacity-40 ${
              s.key === "me" ? "bg-pink-500" : "bg-purple-600"
            }`}
          >
            {s.name} 👍
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-center gap-3">
        {REACTIONS.map((e) => (
          <button
            key={e}
            onClick={() => react(e, 20 + REACTIONS.indexOf(e) * 20)}
            className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-2xl active:scale-90"
          >
            {e}
          </button>
        ))}
      </div>

      {/* 날아가는 이모지 */}
      <div className="pointer-events-none fixed inset-0 z-50 mx-auto max-w-[430px] overflow-hidden">
        {flies.map((f) => (
          <span
            key={f.id}
            className="animate-fly absolute bottom-24 text-4xl"
            style={{ left: `${f.x}%`, ["--dx" as string]: `${f.dx}px`, ["--rot" as string]: `${f.rot}deg` }}
          >
            {f.e}
          </span>
        ))}
      </div>
    </div>
  );
}
