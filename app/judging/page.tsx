"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Photo from "@/components/Photo";
import { me } from "@/components/mock";
import { battle, setBattle } from "@/components/store";
import { judgeBattle, type JudgeResponse } from "@/lib/api";
import { faceToPngBase64 } from "@/components/faces";
import { safe } from "@/components/safe";
import Link from "next/link";

const JUDGE_MS = 3500;
const STEPS = [
  ["MEASURING EYEBROWS", "눈썹 각도 측정"],
  ["COMPARING EYES", "눈 모양 비교"],
  ["ANALYZING MOUTH", "입꼬리 분석"],
  ["CHECKING HEAD TILT", "고개 기울기 확인"],
  ["READING THE VIBE", "분위기 판독"],
];
const TICKER =
  "BREAKING: AI REFEREE REVIEWING EVERY EYEBROW PIXEL ✦ CROWD HOLDS ITS BREATH ✦ 속보: AI 심판 눈썹 픽셀 단위 판독 중 ✦ THE CREATOR IS NERVOUS ✦ 제작자 긴장 ✦ ";

export default function JudgingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [retake, setRetake] = useState(false);

  useEffect(() => {
    let alive = true;
    const iv = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), JUDGE_MS / STEPS.length);
    const minWait = new Promise((r) => setTimeout(r, JUDGE_MS));
    const real = battle.real;

    (async () => {
      let res: JudgeResponse | null = null;
      if (real) {
        await battle.upload; // 내 셀카 업로드 끝난 뒤 판정
        ({ v: res } = await safe(
          async () => judgeBattle(real.id, await faceToPngBase64(battle.faceId)),
          null,
          25_000,
        ));
      }
      await minWait;
      if (!alive) return;
      if (res?.status === "retake" && res.result.retake.includes(battle.mySide)) {
        setRetake(true);
        return;
      }
      setBattle({ judge: res }); // null이면 결과 화면이 가짜 데이터 사용
      router.push("/result");
    })();

    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [router]);

  if (retake)
    return (
      <div className="flex min-h-[85dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="caption animate-pop-in text-5xl text-hong">NO FACE DETECTED!</span>
        <span className="ko">얼굴이 안 보여요!</span>
        <p className="font-bold">The VAR couldn&apos;t find your face. Fit it in the oval and try again.</p>
        <Link href={battle.mode === "solo" ? "/shoot?mode=solo" : "/match"} className="btn bg-yolk px-8 py-3 text-3xl">
          RETAKE
          <span className="block font-sans text-xs font-bold">다시 찍기</span>
        </Link>
      </div>
    );

  return (
    <div className="relative flex min-h-[85dvh] flex-col">
      {/* 방송 상단 바 */}
      <div className="flex items-center justify-between border-b-[3px] border-ink bg-ink px-3 py-2">
        <span className="box flex items-center gap-1.5 bg-hong px-2 py-0.5 font-display text-lg text-cream !shadow-none">
          <span className="animate-blink h-2.5 w-2.5 rounded-full bg-cream" /> LIVE
        </span>
        <span className="font-display text-cream">FACE BATTLE · VAR ROOM</span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        <div className="box relative h-60 w-48 overflow-hidden bg-ink">
          <Photo src={battle.myPhoto} fallback={me.emoji} className="grayscale" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,212,0,0.25)_1px,transparent_1px),linear-gradient(90deg,rgba(255,212,0,0.25)_1px,transparent_1px)] bg-[size:16px_16px]" />
          <div className="animate-scan absolute inset-x-0 h-1.5 bg-yolk" />
          <span className="absolute left-2 top-2 border-2 border-ink bg-yolk px-1 font-display text-xs">REC ●</span>
        </div>

        <div className="flex flex-col items-center">
          <span className="caption animate-pop-in text-5xl">
            VAR CHECK<span className="animate-blink">…</span>
          </span>
          <span className="ko mt-1">VAR 판독 중</span>
        </div>

        <div key={step} className="animate-pop flex flex-col items-center">
          <span className="font-display text-xl text-hong">▶ {STEPS[step][0]}</span>
          <span className="text-xs font-bold">{STEPS[step][1]}</span>
        </div>

        <div className="flex gap-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-3 w-9 border-2 border-ink ${i <= step ? "bg-yolk" : "bg-cream"}`} />
          ))}
        </div>
      </div>

      {/* 하단 뉴스 자막 띠 */}
      <div className="flex border-y-[3px] border-ink bg-yolk">
        <span className="z-10 shrink-0 border-r-[3px] border-ink bg-hong px-2 py-1.5 font-display text-cream">BREAKING</span>
        <div className="overflow-hidden py-1.5">
          <div className="animate-ticker flex w-max whitespace-nowrap font-display">
            <span className="pr-4">{TICKER}</span>
            <span className="pr-4">{TICKER}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
