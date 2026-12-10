"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  castVote,
  getBattle,
  getLiveBattle,
  judgeBattle,
  phaseAt,
  sendReaction,
  subscribeBattle,
  subscribeBattleStarted,
  type Battle,
  type JudgeResult,
  type Phase,
  type Side,
  type VoteCount,
  TIMELINE,
} from "@/lib/api";
import { safe, safeSub } from "@/components/safe";
import { ensureMe } from "@/components/session";
import Caption from "@/components/Caption";
import Photo from "@/components/Photo";
import FaceHeader from "@/components/FaceHeader";
import VsSticker from "@/components/VsSticker";
import { faceToPngBase64 } from "@/components/faces";

const REACTIONS = ["🔥", "😂", "😱", "👏"];
type Fly = { id: number; e: string; x: number; dx: number; rot: number };

function LiveView({ initial, onEnd }: { initial: Battle; onEnd: () => void }) {
  const [b, setB] = useState(initial);
  const [phase, setPhase] = useState<Phase>(phaseAt(initial.startsAt));
  const [now, setNow] = useState(initial.startsAt);
  const [photos, setPhotos] = useState<Record<Side, string | null>>({ a: initial.a.selfieUrl, b: initial.b.selfieUrl });
  const [votes, setVotes] = useState<VoteCount | null>(null);
  const [voted, setVoted] = useState<Side | null>(null);
  const [result, setResult] = useState<JudgeResult | null>(initial.result);
  const [winner, setWinner] = useState<Side | null>(initial.outcome?.winner ?? null);
  const [flies, setFlies] = useState<Fly[]>([]);
  const idRef = useRef(0);
  const judgedRef = useRef(false);

  const react = (e: string) => {
    const id = ++idRef.current;
    setFlies((f) => [...f, { id, e, x: 15 + Math.random() * 70, dx: Math.random() * 80 - 40, rot: Math.random() * 60 - 30 }]);
    setTimeout(() => setFlies((f) => f.filter((v) => v.id !== id)), 1900);
  };

  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      setPhase(phaseAt(b.startsAt));
    }, 250);
    const unsub = safeSub(() =>
      subscribeBattle(b.id, {
        selfie: (p) => setPhotos((ph) => ({ ...ph, [p.side]: p.url })),
        vote: (v) => setVotes(v),
        reaction: (p) => react(p.emoji),
        result: (r) => {
          setResult(r.result);
          setWinner(r.outcome?.winner ?? r.result.aiWinner);
        },
      }),
    );
    return () => {
      clearInterval(t);
      unsub?.();
    };
  }, [b.id, b.startsAt]);

  // 공개 시점에 사진 다시 받기, 판정 뒤 결과 폴링
  useEffect(() => {
    if (phase === "vote" && (!photos.a || !photos.b)) {
      safe(() => getBattle(b.id), null).then(({ v }) => {
        if (!v) return;
        setB(v);
        setPhotos({ a: v.a.selfieUrl, b: v.b.selfieUrl });
      });
    }
    if (phase === "judge" && !result) {
      // 판정은 멱등 — 선수가 나가도 관중 화면이 판정을 띄운다
      if (!judgedRef.current) {
        judgedRef.current = true;
        safe(async () => judgeBattle(b.id, await faceToPngBase64(b.expression.id)), null, 25000).then(({ v }) => {
          if (v?.status === "judged" && v.result) {
            setResult(v.result);
            setWinner(v.outcome?.winner ?? v.result.aiWinner);
          }
        });
      }
      const t = setInterval(() => {
        safe(() => getBattle(b.id), null).then(({ v }) => {
          if (v?.result) {
            setResult(v.result);
            setWinner(v.outcome?.winner ?? v.result.aiWinner);
          }
        });
      }, 2000);
      return () => clearInterval(t);
    }
  }, [phase, b.id, b.expression.id, photos.a, photos.b, result]);

  const vote = async (s: Side) => {
    if (voted || phase !== "vote") return;
    setVoted(s);
    await safe(ensureMe, null);
    const { v } = await safe(() => castVote(b.id, s), null);
    if (v) setVotes(v);
  };

  const revealed = phase === "vote" || phase === "judge";
  const secs = Math.max(0, Math.ceil((b.startsAt + TIMELINE.revealAt * 1000 - now) / 1000));

  const sides = (["a", "b"] as Side[]).map((s) => ({
    s,
    p: b[s],
    name: b.vsCreator && s === "b" && !b.b.id ? "Creator" : b[s].nickname || "???",
    bg: s === "a" ? "bg-hong" : "bg-chung",
    corner: s === "a" ? "RED" : "BLUE",
  }));

  return (
    <div className="relative flex flex-col">
      <div className="flex items-center justify-between border-b-[3px] border-ink bg-ink px-3 py-2">
        <span className="box flex items-center gap-1.5 bg-hong px-2 py-0.5 font-display text-lg text-cream !shadow-none">
          <span className="animate-blink h-2.5 w-2.5 rounded-full bg-cream" /> LIVE
        </span>
        <span className="font-display text-cream">SPECTATOR · 관전 중</span>
      </div>

      <div className="px-4 pt-3">
        <div className="box bg-cream px-3 py-2">
          <FaceHeader id={b.expression.id} label="TARGET FACE" ko="기준 표정" />
        </div>

        <div className="mt-3 text-center">
          {phase === "before" || phase === "countdown" || phase === "capture" ? (
            <Caption en={`REVEAL IN ${secs}…`} ko="곧 공개합니다" size="text-4xl" small />
          ) : phase === "vote" ? (
            <Caption en="VOTE NOW!" ko="더 닮은 쪽에 투표!" size="text-4xl" color="text-hong" small />
          ) : result ? (
            <Caption en={`${winner === "a" ? "RED" : "BLUE"} WINS!`} ko="판정 완료" size="text-4xl" color={winner === "a" ? "text-hong" : "text-chung"} small />
          ) : (
            <Caption en="VAR CHECK…" ko="VAR 판독 중" size="text-4xl" small />
          )}
        </div>

        <div className="relative mt-3 grid grid-cols-2 gap-3">
          {sides.map(({ s, p, name, bg, corner }) => (
            <button key={s} onClick={() => vote(s)} disabled={phase !== "vote" || !!voted} className={`box relative overflow-hidden ${bg}`}>
              <span className="block border-b-[3px] border-ink py-0.5 font-display text-xs text-cream">{corner} CORNER</span>
              <div className="relative aspect-[3/4]">
                <Photo src={photos[s]} fallback={p.emoji || "😎"} className={`transition-[filter] duration-1000 ${revealed ? "" : "blur-xl"}`} />
                {winner === s && result && (
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="animate-stamp rounded-md border-4 border-hong bg-cream/80 px-2 font-display text-3xl text-hong">WINNER</span>
                  </span>
                )}
                {voted === s && (
                  <span className="animate-stamp absolute right-2 top-2 border-[3px] border-ink bg-yolk px-1 font-display">MY PICK</span>
                )}
              </div>
              <div className="border-t-[3px] border-ink bg-cream py-1">
                <span className="block truncate px-1 font-display text-lg leading-none">{name}</span>
                {result ? (
                  <span className="num text-3xl">{result.scores[s]?.total ?? 0}</span>
                ) : (
                  <span className="num text-xl">{votes ? `${votes[s]} VOTES` : "—"}</span>
                )}
              </div>
            </button>
          ))}
          <VsSticker className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
        </div>

        {result && (
          <div className="box mt-3 bg-ink p-3 text-center">
            <span className="font-display text-xs text-yolk">CASTER&apos;S CALL</span>
            <p className="mt-1 font-bold text-cream">&ldquo;{result.comment}&rdquo;</p>
          </div>
        )}

        <div className="mt-4 flex justify-center gap-3">
          {REACTIONS.map((e) => (
            <button
              key={e}
              onClick={() => safe(() => sendReaction(b.id, e), undefined).then(({ ok }) => !ok && react(e))}
              className="btn grid h-12 w-12 place-items-center bg-cream text-2xl"
            >
              {e}
            </button>
          ))}
        </div>

        {result && (
          <div className="mt-4 flex gap-3 pb-4">
            <button onClick={onEnd} className="btn flex-1 bg-cream py-2.5 text-xl leading-none">
              NEXT FIGHT
              <span className="block font-sans text-[10px] font-bold">다음 대결 보기</span>
            </button>
            <Link href="/match" className="btn flex-1 bg-yolk py-2.5 text-center text-xl leading-none">
              BATTLE
              <span className="block font-sans text-[10px] font-bold">나도 대결하기</span>
            </Link>
          </div>
        )}
      </div>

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

export default function LivePage() {
  const [battle, setBattle] = useState<Battle | null | undefined>(undefined);

  const load = useCallback(() => {
    safe(getLiveBattle, null).then(({ v }) => setBattle(v));
  }, []);

  useEffect(() => {
    load();
    // 관전 대기 중 새 대결이 시작되면 자동 입장
    const unsub = safeSub(() =>
      subscribeBattleStarted(({ battleId }) => {
        setBattle((cur) => {
          if (cur) return cur;
          safe(() => getBattle(battleId), null).then(({ v }) => v && setBattle(v));
          return cur;
        });
      }),
    );
    return () => unsub?.();
  }, [load]);

  if (battle === undefined) return <p className="p-10 text-center font-display text-2xl">TUNING IN…</p>;

  if (!battle)
    return (
      <div className="flex min-h-[75dvh] flex-col items-center justify-center gap-5 px-6 text-center">
        <span className="box flex items-center gap-1.5 bg-cream px-3 py-1 font-display text-lg">
          <span className="h-2.5 w-2.5 rounded-full bg-ink/40" /> OFF AIR
        </span>
        <Caption en="NO LIVE FIGHTS RIGHT NOW" ko="지금 진행 중인 대결이 없어요" size="text-4xl" />
        <p className="font-bold">Start one yourself — spectators will drop in here.</p>
        <Link href="/match" className="btn bg-yolk px-10 py-3 text-5xl leading-none">
          BATTLE
          <span className="mt-1 block font-sans text-xs font-bold">대결하기</span>
        </Link>
        <p className="text-xs font-bold">This page auto-joins when a fight starts · 대결이 시작되면 자동으로 연결돼요</p>
      </div>
    );

  return <LiveView key={battle.id} initial={battle} onEnd={() => { setBattle(undefined); load(); }} />;
}
