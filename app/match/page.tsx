"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MATCH_WAIT_MS, creator, me } from "@/components/mock";
import { setBattle } from "@/components/store";
import { randomFace } from "@/components/faces";

export default function MatchPage() {
  const router = useRouter();
  const [found, setFound] = useState(false);
  const [sec, setSec] = useState(0);

  useEffect(() => {
    setBattle({ mode: "battle", faceId: randomFace().id });
    const tick = setInterval(() => setSec((s) => s + 1), 1000);
    const t1 = setTimeout(() => {
      setBattle({ oppName: creator.name, oppPhoto: creator.photoUrl });
      setFound(true);
    }, MATCH_WAIT_MS);
    const t2 = setTimeout(() => router.push("/shoot"), MATCH_WAIT_MS + 2200);
    return () => {
      clearInterval(tick);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [router]);

  return (
    <div className="flex min-h-[80dvh] flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="flex items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <span className="grid h-24 w-24 place-items-center rounded-full bg-pink-500/20 text-5xl ring-4 ring-pink-500">{me.emoji}</span>
          <span className="text-sm font-semibold">{me.nickname}</span>
        </div>
        <span className="animate-pulse text-3xl font-black text-pink-400">VS</span>
        <div className="flex flex-col items-center gap-2">
          {found ? (
            <span className="animate-pop grid h-24 w-24 place-items-center rounded-full bg-yellow-400/20 text-5xl ring-4 ring-yellow-400">{creator.emoji}</span>
          ) : (
            <span className="relative grid h-24 w-24 place-items-center rounded-full bg-white/5 text-4xl ring-4 ring-white/20">
              <span className="absolute inset-0 animate-ping rounded-full ring-4 ring-purple-400/60" />
              <span className="animate-spin [animation-duration:2s]">🔍</span>
            </span>
          )}
          <span className="text-sm font-semibold">{found ? creator.name : "???"}</span>
        </div>
      </div>

      {found ? (
        <p className="animate-pop text-xl font-black text-yellow-300">🎬 제작자가 도전을 받아들였습니다!</p>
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
