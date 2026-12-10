"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Photo from "@/components/Photo";
import { me } from "@/components/mock";
import FaceHeader from "@/components/FaceHeader";
import { battle, setBattle } from "@/components/store";
import { castVote, getBattle, sendReaction, subscribeBattle, TIMELINE, type Side, type VoteCount } from "@/lib/api";
import { safe, safeSub } from "@/components/safe";
import VsSticker from "@/components/VsSticker";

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
    <div className={`relative flex min-h-[85dvh] flex-col px-4 pt-3 ${phase === "reveal" ? "animate-shake" : ""}`}>
      <div className="box bg-cream px-3 py-2">
        <FaceHeader id={battle.faceId} label="TARGET FACE" ko="기준 표정" />
      </div>
      <div className="mt-3 flex flex-col items-center">
        <span className="caption animate-pop-in text-4xl">WHO COPIED IT BETTER?</span>
        <span className="ko mt-1">누가 더 닮았나요?</span>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-3">
        {sides.map((s) => (
          <button
            key={s.key}
            onClick={() => vote(s.key)}
            disabled={phase !== "vote" || !!voted}
            className={`box relative aspect-[3/4] overflow-hidden transition ${s.key === "me" ? "bg-hong" : "bg-chung"} ${
              voted === s.key ? "outline-4 outline-offset-2 outline-yolk" : ""
            }`}
          >
            <Photo
              src={s.src}
              fallback={s.fb}
              className={`transition-[filter] duration-1000 ${phase === "blur" ? "blur-xl" : "blur-0"}`}
            />
            <span
              className={`absolute inset-x-0 top-0 border-b-[3px] border-ink py-0.5 font-display text-xs text-cream ${
                s.key === "me" ? "bg-hong" : "bg-chung"
              }`}
            >
              {s.key === "me" ? "RED CORNER" : "BLUE CORNER"}
            </span>
            <span className="absolute inset-x-0 bottom-0 truncate border-t-[3px] border-ink bg-cream px-1 py-0.5 font-display text-lg">
              {s.name}
            </span>
            {voted === s.key && (
              <span className="animate-stamp absolute right-2 top-8 border-[3px] border-ink bg-yolk px-1.5 font-display text-lg">
                MY PICK
              </span>
            )}
          </button>
        ))}
        <VsSticker className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
        {phase === "reveal" && (
          <span className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <span className="caption animate-stamp text-7xl text-yolk">REVEAL!</span>
          </span>
        )}
      </div>

      {/* 시간바 */}
      <div className="box mt-4 h-5 overflow-hidden bg-cream !shadow-[3px_3px_0_#111]">
        {phase === "vote" && (
          <div className="h-full bg-yolk" style={{ animation: `shrink ${voteMs}ms linear forwards` }} />
        )}
      </div>
      <div className="mt-2 flex flex-col items-center">
        <span className="font-display text-lg">
          {phase !== "vote" ? "REVEALING…" : voted ? "VOTED! WAITING FOR THE JUDGE" : "TAP TO VOTE!"}
        </span>
        <span className="ko !text-[10px]">
          {phase !== "vote" ? "공개합니다" : voted ? "투표 완료! 판정을 기다려요" : "더 닮은 쪽에 투표하세요"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {sides.map((s) => (
          <button
            key={s.key}
            onClick={() => vote(s.key)}
            disabled={phase !== "vote" || !!voted}
            className={`btn truncate px-2 py-2.5 text-2xl text-cream ${s.key === "me" ? "bg-hong" : "bg-chung"}`}
          >
            VOTE {s.key === "me" ? "RED" : "BLUE"}
            {votes ? <span className="num ml-1 text-yolk">{votes[s.side]}</span> : null}
          </button>
        ))}
      </div>

      <div className="mt-4 flex justify-center gap-3">
        {REACTIONS.map((e) => (
          <button key={e} onClick={() => sendEmoji(e)} className="btn grid h-12 w-12 place-items-center bg-cream text-2xl">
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
