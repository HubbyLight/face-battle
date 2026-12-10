"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { findMatch, type ExpressionId } from "@/lib/api";
import { MATCH_WAIT_MS, creator, me as mockMe } from "@/components/mock";
import { applyBattle, resetBattle, setBattle } from "@/components/store";
import { randomFace } from "@/components/faces";
import { ensureMe } from "@/components/session";
import Caption from "@/components/Caption";
import VsSticker from "@/components/VsSticker";

export default function MatchPage() {
  const router = useRouter();
  const [found, setFound] = useState<{ name: string; emoji: string; creator: boolean } | null>(null);
  const [sec, setSec] = useState(0);
  const [me, setMe] = useState({ nickname: mockMe.nickname, emoji: mockMe.emoji });

  useEffect(() => {
    const myFace = randomFace().id as ExpressionId;
    resetBattle("battle", myFace);
    const ac = new AbortController();
    let alive = true;
    const tick = setInterval(() => setSec((s) => s + 1), 1000);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const go = () => timers.push(setTimeout(() => alive && router.push("/shoot"), 1800));
    const t0 = Date.now();

    const fallback = () => {
      timers.push(
        setTimeout(() => {
          if (!alive) return;
          setBattle({ oppName: creator.name, oppEmoji: creator.emoji, oppPhoto: creator.photoUrl });
          setFound({ name: creator.name, emoji: creator.emoji, creator: true });
          go();
        }, Math.max(0, MATCH_WAIT_MS - (Date.now() - t0))),
      );
    };

    (async () => {
      try {
        const p = await ensureMe();
        if (!alive) return;
        setMe({ nickname: p.nickname, emoji: p.emoji });
        // 대기 대결에 합류하면 그 대결 표정을 따른다 → applyBattle이 battle.expression.id로 faceId를 덮어씀
        const b = await findMatch(myFace, { timeoutMs: MATCH_WAIT_MS, signal: ac.signal });
        if (!alive) return;
        applyBattle(b);
        const opp = b.mySide === "b" ? b.a : b.b;
        setFound({ name: b.vsCreator && !opp.id ? creator.name : opp.nickname || creator.name, emoji: opp.emoji || creator.emoji, creator: b.vsCreator });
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
    <div className="flex min-h-[85dvh] flex-col">
      {/* 홍코너 / 청코너 */}
      <div className="relative mt-6 grid grid-cols-2">
        <div className="flex flex-col items-center gap-2 border-y-[3px] border-r-[3px] border-ink bg-hong py-8 text-cream">
          <span className="font-display text-sm">RED CORNER</span>
          <span className="box grid h-24 w-24 place-items-center bg-cream text-5xl">{me.emoji}</span>
          <span className="max-w-32 truncate font-display text-xl">{me.nickname}</span>
          <span className="ko !text-[10px]">홍코너 · 나</span>
        </div>
        <div className="flex flex-col items-center gap-2 border-y-[3px] border-ink bg-chung py-8 text-cream">
          <span className="font-display text-sm">BLUE CORNER</span>
          {found ? (
            <span className="box animate-stamp grid h-24 w-24 place-items-center bg-cream text-5xl">{found.emoji}</span>
          ) : (
            <span className="box grid h-24 w-24 place-items-center bg-cream font-display text-6xl text-ink">
              <span className="animate-blink">?</span>
            </span>
          )}
          <span className="max-w-32 truncate font-display text-xl">{found ? found.name : "???"}</span>
          <span className="ko !text-[10px]">청코너</span>
        </div>
        <VsSticker className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 text-4xl" />
      </div>

      <div className="mt-8 px-4">
        {found ? (
          found.creator ? (
            <Caption en="THE CREATOR ACCEPTED YOUR CHALLENGE!" ko="제작자가 도전을 받아들였습니다" size="text-3xl" color="text-hong" />
          ) : (
            <Caption en="OPPONENT FOUND!" ko={`${found.name} 님과 매칭`} size="text-4xl" color="text-chung" />
          )
        ) : (
          <div className="flex flex-col items-center">
            <Caption en="FINDING OPPONENT…" ko="상대 찾는 중" size="text-4xl" />
            <span className="num mt-3 text-3xl">{sec}s</span>
          </div>
        )}
      </div>

      <button onClick={() => router.push("/")} className="btn mx-auto mt-8 bg-cream px-6 py-2 text-lg">
        CANCEL <span className="font-sans text-xs font-bold">취소</span>
      </button>
    </div>
  );
}
