"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { findMatch } from "@/lib/api";
import { MATCH_WAIT_MS, creator, me as mockMe } from "@/components/mock";
import { applyBattle, resetBattle, setBattle } from "@/components/store";
import { randomFace } from "@/components/faces";
import { ensureMe } from "@/components/session";

export default function MatchPage() {
  const router = useRouter();
  const [found, setFound] = useState<{ name: string; emoji: string; creator: boolean } | null>(null);
  const [sec, setSec] = useState(0);
  const [me, setMe] = useState({ nickname: mockMe.nickname, emoji: mockMe.emoji });

  useEffect(() => {
    resetBattle("battle", randomFace().id);
    const ac = new AbortController();
    let alive = true;
    const tick = setInterval(() => setSec((s) => s + 1), 1000);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const go = () => timers.push(setTimeout(() => alive && router.push("/shoot"), 1800));

    const fallback = () => {
      // 가짜 모드: 남은 대기 시간 후 제작자 등장
      timers.push(
        setTimeout(() => {
          if (!alive) return;
          setBattle({ oppName: creator.name, oppEmoji: creator.emoji, oppPhoto: creator.photoUrl });
          setFound({ name: creator.name, emoji: creator.emoji, creator: true });
          go();
        }, Math.max(0, MATCH_WAIT_MS - (Date.now() - t0))),
      );
    };

    const t0 = Date.now();
    (async () => {
      try {
        const p = await ensureMe();
        if (!alive) return;
        setMe({ nickname: p.nickname, emoji: p.emoji });
        const b = await findMatch({ timeoutMs: MATCH_WAIT_MS, signal: ac.signal });
        if (!alive) return;
        applyBattle(b);
        const opp = b.mySide === "b" ? b.a : b.b;
        setFound({ name: opp.nickname || creator.name, emoji: opp.emoji || creator.emoji, creator: b.vsCreator });
        go();
      } catch (e) {
        if (!alive) return;
        console.warn("[api fallback] findMatch", e);
        fallback();
      }
    })();

    return () => {
      alive = false;
      ac.abort();
      clearInterval(tick);
      timers.forEach(clearTimeout);
    };
  }, [router]);

  return (
    <div className="flex min-h-[80dvh] flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="flex items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-pink-500/20 text-5xl ring-4 ring-pink-500">{me.emoji}</span>
          <span className="max-w-24 truncate text-sm font-semibold">{me.nickname}</span>
        </div>
        <span className="animate-pulse text-3xl font-black text-pink-400">VS</span>
        <div className="flex flex-col items-center gap-2">
          {found ? (
            <span className="animate-pop grid h-24 w-24 place-items-center rounded-full bg-yellow-400/20 text-5xl ring-4 ring-yellow-400">{found.emoji}</span>
          ) : (
            <span className="relative grid h-24 w-24 place-items-center rounded-full bg-white/5 text-4xl ring-4 ring-white/20">
              <span className="absolute inset-0 animate-ping rounded-full ring-4 ring-purple-400/60" />
              <span className="animate-spin [animation-duration:2s]">🔍</span>
            </span>
          )}
          <span className="max-w-24 truncate text-sm font-semibold">{found ? found.name : "???"}</span>
        </div>
      </div>

      {found ? (
        <p className="animate-pop text-xl font-black text-yellow-300">
          {found.creator ? "🎬 제작자가 도전을 받아들였습니다!" : `⚔️ ${found.name} 님과 매칭!`}
        </p>
      ) : (
        <div>
          <p className="text-xl font-bold">
            상대 찾는 중<span className="animate-pulse">…</span>
          </p>
          <p className="mt-1 text-sm tabular-nums text-white/50">{sec}초</p>
        </div>
      )}

      <button onClick={() => router.push("/")} className="text-sm text-white/40 underline">
        취소
      </button>
    </div>
  );
}
