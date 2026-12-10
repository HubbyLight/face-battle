"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Photo from "@/components/Photo";
import { me } from "@/components/mock";
import FaceHeader from "@/components/FaceHeader";
import { battle, setBattle } from "@/components/store";
import { castVote, getBattle, sendReaction, subscribeBattle, TIMELINE, type Side, type VoteCount } from "@/lib/api";
import { safe, safeSub } from "@/components/safe";

const REACTIONS = ["🔥", "😂", "😱", "👏"];
type Fly = { id: number; e: string; x: number; dx: number; rot: number };

export default function RevealPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<"blur" | "reveal" | "vote">("blur");
  const [voteMs, setVoteMs] = useState(5000);
  const [voted, setVoted] = useState<"me" | "opp" | null>(null);
  const [votes, setVotes] = useState<VoteCount | null>(null);
  const [oppPhoto, setOppPhoto] = useState(battle.oppPhoto);
  const [flies, setFlies] = useState<Fly[]>([]);
  const idRef = useRef(0);
  const real = battle.real;
  const mySide = battle.mySide;
  const oppSide: Side = mySide === "a" ? "b" : "a";

  const react = (e: string, x = 15 + Math.random() * 70) => {
    const id = ++idRef.current;
    setFlies((f) => [...f, { id, e, x, dx: Math.random() * 80 - 40, rot: Math.random() * 60 - 30 }]);
    setTimeout(() => setFlies((f) => f.filter((v) => v.id !== id)), 1900);
  };

  useEffect(() => {
    const now = Date.now();
    // 실제 대결이면 서버 타임라인(startsAt 기준)에 맞춘다
    const revealT = real ? Math.max(real.startsAt + TIMELINE.revealAt * 1000, now + 400) : now + 400;
    const voteStart = revealT + 1000;
    const voteEnd = real ? Math.max(real.startsAt + (TIMELINE.voteEnd + 1) * 1000, voteStart + 4000) : voteStart + 5000;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVoteMs(voteEnd - voteStart);

    const timers = [
      setTimeout(() => {
        setPhase("reveal");
        if (real && !battle.oppPhoto) {
          safe(() => getBattle(real.id), null).then(({ v }) => {
            const url = v?.[oppSide].selfieUrl;
            if (url) setOppPhoto(url);
          });
        }
      }, revealT - now),
      setTimeout(() => setPhase("vote"), voteStart - now),
      setTimeout(() => router.push("/judging"), voteEnd - now),
    ];

    let unsub: (() => void) | null = null;
    let fake: ReturnType<typeof setInterval> | null = null;
    if (real) {
      unsub = safeSub(() =>
        subscribeBattle(real.id, {
          selfie: (p) => p.side === oppSide && (setOppPhoto(p.url), setBattle({ oppPhoto: p.url })),
          reaction: (p) => react(p.emoji),
          vote: (v) => setVotes(v),
        }),
      );
    }
    if (!unsub) fake = setInterval(() => react(REACTIONS[Math.floor(Math.random() * 4)]), 650); // 가짜 관객 반응
    return () => {
      timers.forEach(clearTimeout);
      if (fake) clearInterval(fake);
      unsub?.();
    };
  }, [router, real, oppSide]);

  const vote = (v: "me" | "opp") => {
    if (voted) return;
    setVoted(v);
    setBattle({ vote: v });
    if (real) safe(() => castVote(real.id, v === "me" ? mySide : oppSide), null).then(({ v: c }) => c && setVotes(c));
    react("👍");
  };

  const sendEmoji = (e: string) => {
    if (real) {
      safe(() => sendReaction(real.id, e), undefined).then(({ ok }) => !ok && react(e));
    } else react(e, 20 + REACTIONS.indexOf(e) * 20);
  };

  const sides = [
    { key: "me" as const, side: mySide, name: real?.[mySide].nickname || me.nickname, src: battle.myPhoto, fb: real?.[mySide].emoji || me.emoji },
    { key: "opp" as const, side: oppSide, name: battle.oppName, src: oppPhoto, fb: battle.oppEmoji },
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
            <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent p-2 text-sm font-bold">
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
            style={{ animation: `shrink ${voteMs}ms linear forwards` }}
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
            className={`truncate rounded-xl px-2 py-3 font-black transition active:scale-95 disabled:opacity-40 ${
              s.key === "me" ? "bg-pink-500" : "bg-purple-600"
            }`}
          >
            {s.name} 👍{votes ? ` ${votes[s.side]}` : ""}
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-center gap-3">
        {REACTIONS.map((e) => (
          <button
            key={e}
            onClick={() => sendEmoji(e)}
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
