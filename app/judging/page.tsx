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
const STEPS = ["눈썹 각도 측정", "눈 모양 비교", "입꼬리 분석", "고개 기울기 확인", "분위기 판독"];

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
        <span className="text-6xl">🙈</span>
        <p className="text-2xl font-black">얼굴이 안 보여요!</p>
        <p className="text-white/60">VAR이 얼굴을 찾지 못했어요. 타원 안에 얼굴을 맞추고 다시 찍어 주세요.</p>
        <Link href={battle.mode === "solo" ? "/shoot?mode=solo" : "/match"} className="rounded-2xl bg-pink-500 px-6 py-3 font-black">
          📸 다시 찍기
        </Link>
      </div>
    );

  return (
    <div className="flex min-h-[85dvh] flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="relative h-56 w-44 overflow-hidden rounded-2xl ring-4 ring-green-400/70">
        <Photo src={battle.myPhoto} fallback={me.emoji} className="grayscale" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(74,222,128,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(74,222,128,0.12)_1px,transparent_1px)] bg-[size:16px_16px]" />
        <div className="animate-scan absolute inset-x-0 h-1 bg-green-400 shadow-[0_0_20px_6px_rgba(74,222,128,0.7)]" />
      </div>

      <div>
        <p className="flex items-center justify-center gap-2 text-2xl font-black">
          <span className="animate-pulse">📺</span> VAR 판독 중<span className="animate-pulse">…</span>
        </p>
        <p key={step} className="animate-pop mt-2 font-mono text-sm text-green-300">
          ▶ {STEPS[step]}
        </p>
      </div>

      <div className="flex gap-1.5">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-2 w-8 rounded-full transition ${i <= step ? "bg-green-400" : "bg-white/15"}`} />
        ))}
      </div>
    </div>
  );
}
